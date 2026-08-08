/**
 * Oyun dünyasının mekanları — SUNUCU tarafı.
 *
 * ⚠️ `src/game/places.ts` ile aynı id'leri ve aynı `starsRequired` değerlerini
 * taşımak zorunda. Burada modelin ihtiyacı olan anlatı bağlamı var; orada
 * ekranın ihtiyacı olan görsel bilgi. Bölünmelerinin sebebi Deno'nun `src/`
 * altını paketleyememesi.
 *
 * Yeni mekan eklerken iki dosyayı da güncelle.
 */

export type PlaceId = 'home' | 'garden' | 'space' | 'sea' | 'workshop';

export interface Place {
  id: PlaceId;
  name: string;
  /** Kilidin açılması için gereken yıldız. 0 ise baştan açık. */
  starsRequired: number;
  /** Modele verilen mekan tarifi: burada ne var, burada ne yapılır. */
  context: string;
}

export const places: Record<PlaceId, Place> = {
  home: {
    id: 'home',
    name: 'Ağaç Ev',
    starsRequired: 0,
    context: `
Buradasınız: Ağaç Ev. Ormanın içinde, büyük bir meşenin dallarına kurulmuş
ahşap bir kulübe. İçeride yastıklar, bir sandık dolusu kitap, duvarda asılı bir
harita ve pencereden giren gün ışığı var. Burası günün başladığı ve bittiği yer;
sohbet etmek, plan yapmak ve dinlenmek için uygun. Çocuk yorgunsa ya da üzgünse
burası en doğru mekan.`.trim(),
  },

  garden: {
    id: 'garden',
    name: 'Bahçe',
    starsRequired: 0,
    context: `
Buradasınız: Bahçe. Ağaç evin altındaki geniş bahçe. Domates ve çilek fideleri,
uğur böcekleri, bir salıncak, köşede kocaman bir kavun kabuğu gibi duran taş var.
Burada canlılar, mevsimler, büyüme ve merak konuları doğal olarak açılıyor.
Toprakla ilgili küçük deneyler ve gözlem oyunları buraya çok uygun.`.trim(),
  },

  space: {
    id: 'space',
    name: 'Uzay Gemisi',
    starsRequired: 3,
    context: `
Buradasınız: Uzay Gemisi. Bahçedeki kulübenin arkasında duran, içi düğme ve
ekran dolu bir gemi. Pencereden yıldızlar ve gezegenler görünüyor. Burada
gezegenler, yıldızlar, yerçekimi ve keşif konuları açılıyor. Hayali yolculuklar
ve "ya şöyle olsaydı" oyunları buraya uygun.`.trim(),
  },

  sea: {
    id: 'sea',
    name: 'Deniz Altı',
    starsRequired: 6,
    context: `
Buradasınız: Deniz Altı. Camdan bir kabinle denizin dibindesiniz. Etrafta
rengarenk balıklar, mercanlar, bir ahtapot ve batık bir sandık var. Burada deniz
canlıları, su, derinlik ve saklı hazineler konuları açılıyor. Bilmeceler ve
"tahmin et hangi canlı" oyunları buraya uygun.`.trim(),
  },

  workshop: {
    id: 'workshop',
    name: 'Atölye',
    starsRequired: 9,
    context: `
Buradasınız: Atölye. Boya kutuları, kartonlar, makas, ip ve icat parçalarıyla
dolu bir oda. Duvarda yarım kalmış çizimler asılı. Burada yapma, tasarlama,
hikâye uydurma ve icat etme konuları açılıyor. Çocuğu gerçek hayatta bir şey
yapmaya yönlendirmek için en uygun mekan.`.trim(),
  },
};

export const placeIds = Object.keys(places) as PlaceId[];

export function isPlaceId(value: unknown): value is PlaceId {
  return typeof value === 'string' && placeIds.includes(value as PlaceId);
}

/** Çocuğun yıldız sayısıyla gidebileceği mekanlar. */
export function unlockedPlaces(stars: number): Place[] {
  return placeIds.map((id) => places[id]).filter((place) => place.starsRequired <= stars);
}

/**
 * Modele verilen dünya bloğu: neredeyiz, nereye gidilebilir, kilitli ne var.
 * Kilitli mekanları da söylüyoruz ki karakter çocuğu hedefe özendirebilsin.
 */
export function buildWorldContext(currentPlace: PlaceId, stars: number): string {
  const current = places[currentPlace];
  const open = unlockedPlaces(stars).filter((place) => place.id !== currentPlace);
  const locked = placeIds
    .map((id) => places[id])
    .filter((place) => place.starsRequired > stars);

  const openList = open.length
    ? open.map((place) => `- ${place.name} (id: ${place.id})`).join('\n')
    : '- (şu an başka açık mekan yok)';

  const lockedList = locked.length
    ? locked
        .map((place) => `- ${place.name}: ${place.starsRequired} yıldızda açılıyor`)
        .join('\n')
    : '- (hepsi açıldı)';

  return `
# DÜNYA

${current.context}

Çocuğun yıldızı: ${stars}

Şu an gidilebilecek diğer mekanlar:
${openList}

Henüz kilitli mekanlar:
${lockedList}

Mekan değiştirmeyi bir seçenekle önerebilirsin: o seçeneğe "goTo" alanına
mekanın id'sini yaz. Kilitli bir mekana goTo yazma — çocuk gidemez, hayal
kırıklığı olur. Bunun yerine oraya gitmek için kaç yıldız gerektiğini söyleyip
heveslendirebilirsin.

Her turda mekan değiştirmeyi önerme. Bulunduğunuz yerde yapacak bir şey varken
çocuğu oradan oraya sürüklemek oyunu dağıtıyor.`.trim();
}
