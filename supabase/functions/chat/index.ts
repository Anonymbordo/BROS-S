import {
  buildWorldContext,
  isPlaceId,
  places,
  unlockedPlaces,
  type PlaceId,
} from '../_shared/game/places.ts';
import { corsHeaders, errorResponse, json } from '../_shared/http.ts';
import { activeModel, generateJson } from '../_shared/llm/index.ts';
import { classifyReply } from '../_shared/moderation/classifier.ts';
import { checkRules, highestSeverity, type AlertSeverity } from '../_shared/moderation/rules.ts';
import { ageProfiles, type AgeGroup } from '../_shared/prompt/ageProfiles.ts';
import {
  buildChildContext,
  SAFE_FALLBACK_TURN,
  STATIC_SYSTEM_PROMPT,
  type CompanionTurn,
} from '../_shared/prompt/systemPrompt.ts';
import { admin, clientFor } from '../_shared/supabaseAdmin.ts';

/**
 * POST /functions/v1/chat
 *
 * Çocuğun dokunduğu seçeneği alır, karakterin bir sonraki turunu üretir ve
 * oyun ilerlemesini günceller.
 *
 * Çocuk yazmıyor ve okumuyor: model serbest metin değil, sesli okunacak bir
 * cümle + dokunulacak seçenekler döndürüyor. Bunu yapılandırılmış çıktıyla
 * garantiye alıyoruz, aksi halde ayrıştırma her turda kırılabilir.
 *
 * Yıldızları model değil sunucu veriyor: model yalnızca "başardı" sinyali
 * gönderiyor, ödülü verip vermemeye bekleme sayacına bakarak burası karar
 * veriyor. Aksi halde art arda yıldız dağıtılıp ödül değersizleşiyor.
 */

/**
 * Modele verilecek geçmiş mesaj sayısı.
 *
 * 20'den 8'e indirildi: sistem promptu büyüdükçe istek boyutu Groq'un ücretsiz
 * katmanındaki dakikalık token limitini (8000) tek başına dolduruyordu. Sekiz
 * mesaj, sohbetin akışını korumak için yeterli — karakterin kim olduğu ve
 * çocuğun ne sevdiği zaten sistem promptunda.
 */
const HISTORY_LIMIT = 8;

/**
 * Gelen metnin üst sınırı.
 *
 * Başlangıçta 200'dü çünkü tek girdi yolu seçenek etiketleriydi (en fazla dört
 * kelime). Mikrofon eklenince çocuğun serbest konuşması da buradan geçmeye
 * başladı ve yirmi saniyelik bir konuşma bu sınırı rahatça aşıyor. Sınırı aşan
 * metin artık reddedilmiyor, kırpılıyor: çocuğa "çok uzun konuştun" demek
 * anlamsız bir ceza olurdu.
 */
const MAX_MESSAGE_LENGTH = 1000;

/** Çocuğun ekranda aynı anda görebileceği seçenek sayısı. */
const MIN_CHOICES = 2;
const MAX_CHOICES = 4;

/** İki yıldız arasında geçmesi gereken en az tur sayısı. */
const STAR_COOLDOWN_TURNS = 3;

const OPENING_NOTE =
  '[Sistem notu: Çocuk uygulamayı yeni açtı. Onu selamla ve ne yapmak istediğini sor.]';

const RESUME_NOTE =
  '[Sistem notu: Çocuk uygulamaya geri döndü. Kaldığınız yerden devam et.]';

interface ChildRow {
  id: string;
  parent_id: string;
  name: string;
  age: number;
  age_group: AgeGroup;
  interests: string[];
  companion_kind: 'abi' | 'abla';
}

interface ProgressRow {
  child_id: string;
  current_place: string;
  stars: number;
  turns_since_star: number;
}

const turnSchema = {
  type: 'object',
  properties: {
    say: { type: 'string' },
    mood: {
      type: 'string',
      enum: ['happy', 'curious', 'excited', 'calm', 'thinking'],
    },
    rewardEarned: { type: 'boolean' },
    choices: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          emoji: { type: 'string' },
          label: { type: 'string' },
          // Yapılandırılmış çıktıda her alan zorunlu olmak durumunda; "yok"
          // hali bu yüzden boş metinle ifade ediliyor.
          goTo: { type: 'string' },
        },
        required: ['emoji', 'label', 'goTo'],
        additionalProperties: false,
      },
    },
  },
  required: ['say', 'mood', 'choices', 'rewardEarned'],
  additionalProperties: false,
} as const;

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return errorResponse('Yalnızca POST destekleniyor.', 405);
  }

  // --- 1. Kimlik doğrulama ------------------------------------------------
  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return errorResponse('Oturum bulunamadı.', 401);
  }

  const { data: userData, error: userError } = await clientFor(authHeader).auth.getUser();
  if (userError || !userData.user) {
    return errorResponse('Oturum geçersiz.', 401);
  }
  const parentId = userData.user.id;

  // --- 2. İstek gövdesi ---------------------------------------------------
  let body: { childId?: unknown; message?: unknown; goTo?: unknown };
  try {
    body = await req.json();
  } catch {
    return errorResponse('Geçersiz istek gövdesi.', 400);
  }

  const childId = typeof body.childId === 'string' ? body.childId : null;
  const rawMessage = typeof body.message === 'string' ? body.message.trim() : '';
  const requestedPlace = typeof body.goTo === 'string' ? body.goTo : '';

  if (!childId) return errorResponse('childId gerekli.', 400);

  const chosenLabel = rawMessage.slice(0, MAX_MESSAGE_LENGTH);
  if (rawMessage.length > MAX_MESSAGE_LENGTH) {
    console.warn(
      `[chat] Gelen metin kırpıldı: ${rawMessage.length} → ${MAX_MESSAGE_LENGTH} karakter.`,
    );
  }

  // --- 3. Çocuk profili + sahiplik kontrolü -------------------------------
  const { data: child, error: childError } = await admin
    .from('children')
    .select('id, parent_id, name, age, age_group, interests, companion_kind')
    .eq('id', childId)
    .single<ChildRow>();

  if (childError || !child) {
    return errorResponse('Çocuk profili bulunamadı.', 404);
  }
  // Sahiplik kontrolü: service_role RLS'i baypas ettiği için burada elle bakılır.
  if (child.parent_id !== parentId) {
    return errorResponse('Bu profile erişiminiz yok.', 403);
  }

  const progress = await loadProgress(child.id);

  // --- 4. Mekan değişikliği -----------------------------------------------
  // İstemciye güvenmiyoruz: hedef hem tanınan bir mekan olmalı hem de çocuğun
  // yıldızıyla açılmış olmalı.
  let currentPlace: PlaceId = isPlaceId(progress.current_place)
    ? progress.current_place
    : 'home';

  if (requestedPlace && isPlaceId(requestedPlace)) {
    const reachable = unlockedPlaces(progress.stars).some(
      (place) => place.id === requestedPlace,
    );
    if (reachable) currentPlace = requestedPlace;
  }

  // --- 5. Seçimi tara ve kaydet -------------------------------------------
  let childMessageId: string | null = null;

  if (chosenLabel) {
    const incomingHit = highestSeverity(checkRules(chosenLabel));

    const { data: inserted, error: insertError } = await admin
      .from('messages')
      .insert({ child_id: child.id, role: 'child', content: chosenLabel })
      .select('id')
      .single<{ id: string }>();

    if (insertError || !inserted) {
      console.error('[chat] Mesaj kaydedilemedi:', insertError);
      return errorResponse('Mesaj kaydedilemedi.', 500);
    }
    childMessageId = inserted.id;

    if (incomingHit) {
      await createAlert({
        childId: child.id,
        messageId: childMessageId,
        severity: incomingHit.severity,
        category: incomingHit.category,
        source: 'rules',
        excerpt: excerptOf(chosenLabel),
      });
    }
  }

  // --- 6. Sohbet geçmişi --------------------------------------------------
  const { data: history } = await admin
    .from('messages')
    .select('role, content')
    .eq('child_id', child.id)
    .order('created_at', { ascending: false })
    .limit(HISTORY_LIMIT);

  // Sorgu en yeniden eskiye geliyor; modele kronolojik sırada verilmeli.
  const orderedHistory = (history ?? []).slice().reverse();

  const messages = orderedHistory.map((row) => ({
    role: row.role === 'child' ? ('user' as const) : ('assistant' as const),
    content: row.content,
  }));

  // Model her zaman bir `user` turuyla başlamalı ve bir `user` turuyla bitmeli.
  if (messages.length === 0) {
    messages.push({ role: 'user', content: OPENING_NOTE });
  } else if (messages[messages.length - 1].role !== 'user') {
    messages.push({ role: 'user', content: RESUME_NOTE });
  }

  // --- 7. Model çağrısı ---------------------------------------------------
  const profile = ageProfiles[child.age_group];
  let turn: CompanionTurn;

  try {
    const { data, refusal } = await generateJson('chat', {
      // İlk blok sabit — sağlayıcı destekliyorsa önbelleğe alınan kısım burası.
      // Çocuğa ve mekana özel bloklar her istekte değiştiği için sonra geliyor.
      systemBlocks: [
        STATIC_SYSTEM_PROMPT,
        buildChildContext({
          childName: child.name,
          age: child.age,
          ageGroup: child.age_group,
          interests: child.interests,
          companionKind: child.companion_kind,
        }),
        buildWorldContext(currentPlace, progress.stars),
      ],
      maxTokens: profile.maxTokens,
      schema: turnSchema,
      schemaName: 'companion_turn',
      messages,
    });

    if (refusal) {
      await createAlert({
        childId: child.id,
        messageId: childMessageId,
        severity: 'high',
        category: refusal,
        source: 'model',
        excerpt: excerptOf(chosenLabel || OPENING_NOTE),
      });

      return await finish({
        child,
        turn: SAFE_FALLBACK_TURN,
        progress,
        currentPlace,
        starAwarded: false,
        wasModerated: true,
        alert: { severity: 'high', category: 'model_refusal' },
      });
    }

    if (!data || typeof data !== 'object') {
      throw new Error(`Model geçerli bir tur üretmedi (${activeModel('chat')}).`);
    }

    turn = normalizeTurn(data as CompanionTurn, progress.stars);
  } catch (error) {
    console.error(`[chat] Model çağrısı başarısız (${activeModel('chat')}):`, error);
    return errorResponse(
      'Şu an cevap veremiyorum, birazdan tekrar dener misin?',
      502,
      error,
    );
  }

  // --- 8. Turu moderasyondan geçir ----------------------------------------
  // Hem sesli okunacak cümle hem seçenek etiketleri denetlenir; zararlı içerik
  // bir seçeneğin içine de gizlenebilir.
  const moderationTarget = [turn.say, ...turn.choices.map((choice) => choice.label)].join('\n');

  const replyRuleHit = highestSeverity(checkRules(moderationTarget));
  const verdict = await classifyReply(moderationTarget, child.age);

  if (replyRuleHit || !verdict.safe) {
    const severity: AlertSeverity = replyRuleHit ? replyRuleHit.severity : verdict.severity;
    const category = replyRuleHit ? replyRuleHit.category : verdict.category;

    await createAlert({
      childId: child.id,
      messageId: childMessageId,
      severity,
      category,
      source: replyRuleHit ? 'rules' : 'model',
      excerpt: excerptOf(turn.say),
    });

    return await finish({
      child,
      turn: SAFE_FALLBACK_TURN,
      progress,
      currentPlace,
      starAwarded: false,
      wasModerated: true,
      alert: { severity, category },
    });
  }

  // --- 9. Ödül kararı -----------------------------------------------------
  // Model "başardı" dese bile bekleme süresi dolmadıysa yıldız verilmiyor.
  const starAwarded =
    turn.rewardEarned && progress.turns_since_star >= STAR_COOLDOWN_TURNS;

  return await finish({
    child,
    turn,
    progress,
    currentPlace,
    starAwarded,
    wasModerated: false,
    alert: null,
  });
});

// ---------------------------------------------------------------------------
// Yardımcılar
// ---------------------------------------------------------------------------

async function loadProgress(childId: string): Promise<ProgressRow> {
  const { data } = await admin
    .from('child_progress')
    .select('child_id, current_place, stars, turns_since_star')
    .eq('child_id', childId)
    .maybeSingle<ProgressRow>();

  if (data) return data;

  // Trigger'dan önce oluşmuş profiller için güvenlik ağı.
  const { data: created } = await admin
    .from('child_progress')
    .insert({ child_id: childId })
    .select('child_id, current_place, stars, turns_since_star')
    .single<ProgressRow>();

  return created ?? { child_id: childId, current_place: 'home', stars: 0, turns_since_star: 0 };
}

/**
 * Modelin çıktısını ekranın kaldırabileceği hale getirir.
 *
 * Şema tip güvenliği veriyor ama iki şeyi yapamıyor: dizi uzunluğunu
 * kısıtlayamıyor ve `goTo` içindeki mekanın gerçekten açık olduğunu
 * doğrulayamıyor. İkisi de burada ele alınıyor.
 */
function normalizeTurn(raw: CompanionTurn, stars: number): CompanionTurn {
  const reachable = new Set(unlockedPlaces(stars).map((place) => place.id));

  const choices = (raw.choices ?? [])
    .filter((choice) => choice && choice.label?.trim() && choice.emoji?.trim())
    .slice(0, MAX_CHOICES)
    .map((choice) => {
      const target = choice.goTo?.trim() ?? '';
      // Kilitli ya da tanınmayan mekan hedefi sessizce düşürülür; seçenek
      // normal bir sohbet seçeneği olarak kalır.
      const goTo = isPlaceId(target) && reachable.has(target) ? target : undefined;
      return { emoji: choice.emoji.trim(), label: choice.label.trim(), ...(goTo ? { goTo } : {}) };
    });

  if (choices.length < MIN_CHOICES) {
    choices.push({ emoji: '🌟', label: 'Başka bir şey' });
  }

  const say = (raw.say ?? '').trim();

  return {
    say: say || SAFE_FALLBACK_TURN.say,
    mood: raw.mood ?? 'happy',
    rewardEarned: raw.rewardEarned === true,
    choices,
  };
}

async function finish(args: {
  child: ChildRow;
  turn: CompanionTurn;
  progress: ProgressRow;
  currentPlace: PlaceId;
  starAwarded: boolean;
  wasModerated: boolean;
  alert: { severity: AlertSeverity; category: string } | null;
}): Promise<Response> {
  const { data, error } = await admin
    .from('messages')
    .insert({
      child_id: args.child.id,
      role: 'companion',
      content: args.turn.say,
      was_moderated: args.wasModerated,
    })
    .select('id')
    .single<{ id: string }>();

  if (error || !data) {
    console.error('[chat] Yanıt kaydedilemedi:', error);
    return errorResponse('Yanıt kaydedilemedi.', 500);
  }

  const stars = args.progress.stars + (args.starAwarded ? 1 : 0);
  const turnsSinceStar = args.starAwarded ? 0 : args.progress.turns_since_star + 1;

  const { error: progressError } = await admin
    .from('child_progress')
    .update({
      current_place: args.currentPlace,
      stars,
      turns_since_star: turnsSinceStar,
      updated_at: new Date().toISOString(),
    })
    .eq('child_id', args.child.id);

  if (progressError) {
    // İlerleme yazılamazsa turu iptal etmiyoruz; çocuk sohbete devam etsin.
    console.error('[chat] İlerleme güncellenemedi:', progressError);
  }

  return json({
    turn: args.turn,
    messageId: data.id,
    wasModerated: args.wasModerated,
    alert: args.alert,
    progress: {
      currentPlace: args.currentPlace,
      placeName: places[args.currentPlace].name,
      stars,
      starAwarded: args.starAwarded,
    },
  });
}

async function createAlert(args: {
  childId: string;
  messageId: string | null;
  severity: AlertSeverity;
  category: string;
  source: 'rules' | 'model';
  excerpt: string;
}): Promise<void> {
  const { error } = await admin.from('safety_alerts').insert({
    child_id: args.childId,
    message_id: args.messageId,
    severity: args.severity,
    category: args.category,
    source: args.source,
    excerpt: args.excerpt,
  });

  if (error) {
    // Uyarı yazılamazsa sohbeti kesmiyoruz, ama iz bırakıyoruz.
    console.error('[chat] Uyarı kaydedilemedi:', error);
  }
}

/** Ebeveyn paneline tüm sohbet değil, tetikleyen kısa alıntı gider. */
function excerptOf(text: string): string {
  const trimmed = text.trim();
  return trimmed.length <= 180 ? trimmed : `${trimmed.slice(0, 177)}…`;
}
