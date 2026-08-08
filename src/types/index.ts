/** Yaş segmenti — sistem promptunun ton ayarını bu belirler. */
export type AgeGroup = 'age_6_9' | 'age_10_13';

/** AI karakterinin cinsiyeti — çocuğun seçtiği "abi" ya da "abla". */
export type CompanionKind = 'abi' | 'abla';

export interface ParentProfile {
  id: string;
  email: string;
  fullName: string | null;
  createdAt: string;
}

export interface ChildProfile {
  id: string;
  parentId: string;
  name: string;
  age: number;
  ageGroup: AgeGroup;
  interests: string[];
  companionKind: CompanionKind;
  createdAt: string;
}

export type MessageRole = 'child' | 'companion';

export interface ChatMessage {
  id: string;
  childId: string;
  role: MessageRole;
  content: string;
  createdAt: string;
  /** Moderasyondan geçmemiş yanıtların yerine güvenli metin konur. */
  wasModerated?: boolean;
}

export type AlertSeverity = 'low' | 'medium' | 'high';

/**
 * Ebeveyn panelinde gösterilen uyarı. Hem kural tabanlı hem model tabanlı
 * moderasyon aynı tabloya yazar; `source` hangisinin tetiklediğini söyler.
 */
export interface SafetyAlert {
  id: string;
  childId: string;
  messageId: string | null;
  severity: AlertSeverity;
  category: string;
  source: 'rules' | 'model';
  excerpt: string;
  acknowledgedAt: string | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  childId: string;
  summary: string;
  messageCount: number;
  periodStart: string;
  periodEnd: string;
  createdAt: string;
}

/** Karakterin yüz ifadesi. Modelin her turda seçtiği değerlerden biri. */
export type Mood = 'happy' | 'curious' | 'excited' | 'calm' | 'thinking';

/**
 * Çocuğun dokunacağı seçenek. Çocuk okuyamayabileceği için emoji süs değil,
 * anlamın taşıyıcısı — etiketle uyumlu olmak zorunda.
 */
export interface Choice {
  emoji: string;
  label: string;
  /** Doluysa bu seçenek çocuğu başka bir mekana götürür. */
  goTo?: string;
}

/** Karakterin bir turu: sesli okunacak cümle + seçenekler + ruh hali. */
export interface CompanionTurn {
  say: string;
  choices: Choice[];
  mood: Mood;
  /** Model çocuğun bir şey başardığını düşünüyorsa true. Ödülü sunucu verir. */
  rewardEarned: boolean;
}

/** Oyun ilerlemesi — yıldızlar ve bulunulan mekan. */
export interface GameProgress {
  currentPlace: string;
  placeName: string;
  stars: number;
  /** Bu turda yıldız kazanıldıysa true — kutlama animasyonunu bu tetikler. */
  starAwarded: boolean;
}

/** Edge Function `chat` fonksiyonunun istek gövdesi. */
export interface ChatRequest {
  childId: string;
  /** Çocuğun dokunduğu seçeneğin etiketi. Boş bırakılırsa açılış turu üretilir. */
  message?: string;
  /** Mekan değişikliği talebi. Sunucu kilit durumunu ayrıca doğrular. */
  goTo?: string;
}

/** Edge Function `chat` fonksiyonunun yanıt gövdesi. */
export interface ChatResponse {
  turn: CompanionTurn;
  messageId: string;
  /** Tur moderasyondan geçmediği için güvenli turla değiştirildiyse true. */
  wasModerated: boolean;
  /** Ebeveyne bildirim gidecek bir durum oluştuysa dolu gelir. */
  alert: { severity: AlertSeverity; category: string } | null;
  progress: GameProgress;
}

export function ageGroupFor(age: number): AgeGroup {
  return age <= 9 ? 'age_6_9' : 'age_10_13';
}
