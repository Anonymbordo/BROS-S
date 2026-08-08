# Karakter tasarım brief'i

Bu dosya "nasıl görünmeli" sorusunu cevaplar. Dosya adları ve teknik
gereksinimler için `README.md`'ye bak.

---

## Tasarımı belirleyen üç kısıt

Bunlar estetik tercih değil, ürünün fiziksel gerçeği. Tasarımı bunlara göre
kurmazsak güzel bir çizim ekranda kötü görünür.

**1. Karakter ekranda ~160 pt genişlikte.**
Yani bir başparmak kadar. Bu ölçekte ince detay tamamen kaybolur; ne okunursa
siluet ve büyük şekiller okunur. Saç bir kütle olarak tanınmalı, göz iri ve net
olmalı, kıyafet tek bir renk lekesi olmalı. Kırışık, doku, ince desen boşa emek.

**2. Arkasında rengi değişen bir hale var.**
Ruh haline göre sarı, yeşil, mercan, kum rengi tonlarında soluk bir daire.
Karakterin kıyafeti bu tonlardan biriyle aynı olursa o ruh halinde silinir. Bu
yüzden kıyafet renkleri **doygun** seçildi — soluk halelerin hiçbirine yakın
değiller.

**3. Altı kare aynı kameradan.**
Uygulama ifadeler arasında geçiş yapıyor. Kamera açısı ya da ölçek bir derece
kayarsa geçiş "zıplama" gibi görünür. Bu, tasarımdan çok üretim disiplini —
ama en sık yapılan hata bu.

---

## Ortak stil

| Konu | Karar |
|---|---|
| Teknik | Yumuşak hacimli 3B render; kil/oyuncak hissi, mat yüzey |
| Işık | Yumuşak stüdyo ışığı + hafif sıcak kenar ışığı |
| Oran | Baş biraz büyük (yaklaşık 1/5 boy), yumuşak çene, iri göz |
| Yaş izlenimi | 16-18 arası. Çocuk değil, yetişkin değil — "abi/abla" |
| Kadraj | Göğüs hizasından yukarısı, tam karşıdan, karede ortalanmış |
| Arka plan | Düz krem (#FFF8F0) ya da şeffaf |

**Yaş izlenimi önemli.** Çok çocuksu olursa çocuk kendinden büyük biriyle
konuştuğunu hissetmez, ürünün bütün fikri "büyük kardeş" üzerine kurulu. Çok
yetişkin olursa öğretmen ya da ebeveyn gibi durur, o da istediğimiz şey değil.

---

## Abi

- Kısa, dağınık koyu saç — tek bir kütle olarak okunmalı
- Sıcak kahverengi gözler, kalın kaş
- Sakin, güven veren gülümseme; sırıtma değil
- **Derin deniz yeşili tişört** (#2E9E8F ailesi), yakada ince mercan şerit
- Aksesuar yok — kolye, gözlük, şapka siluet karmaşıklaştırır

## Abla

Abi ile **aynı stil ve aynı oranlar** — kardeş gibi durmalılar, farklı iki
tasarım gibi değil. Ayrım yalnızca saç ve renkte.

- Omuz hizasında koyu saç, arkada toplu ya da yandan örülü — abiden farklı bir
  siluet versin
- Aynı sıcak kahverengi gözler
- Aynı sakin gülümseme
- **Hardal sarısı üst** (#F5B841 ailesi), yakada ince deniz yeşili şerit
- Aksesuar yok

---

## Altı kare

Sırayla ve **hepsi aynı kameradan**:

| Dosya | İfade |
|---|---|
| `happy.png` | Rahat, keyifli gülümseme. En sık görünen kare — temel bu. |
| `curious.png` | Bir kaş hafif kalkık, baş çok az yana eğik, ilgiyle bakıyor |
| `excited.png` | Gözler iri, geniş gülümseme, kaşlar yukarıda |
| `calm.png` | Yumuşak, şefkatli, gülümseme çok hafif. Çocuk üzgünken bu görünüyor — neşeli olmamalı. |
| `thinking.png` | Bakış hafif yukarı, bir kaş kalkık, ağız düşünürken büzülmüş |
| `talking.png` | `happy` ile aynı, sadece **ağız açık**. Konuşma animasyonu bu ikisi arasında gidip geliyor. |

---

## Üretim sırası

Aracın hangisi olursa olsun mantık aynı:

1. Önce **tek bir kare** üret (`happy`) ve beğenene kadar onun üzerinde çalış.
2. Beğendiğin kareyi **referans görsel** olarak ver, diğer beşini ondan türet.
   Her seferinde sıfırdan üretirsen karakter kare kare değişir.
3. Altısını yan yana koyup bak: kafa aynı yerde mi, aynı boyutta mı? Değilse
   kırp ve hizala — bu adımı atlama.

---

## Hazır prompt — temel kare

```
Character design for a children's app companion: a friendly Turkish teenager,
around 17 years old, warm dark brown eyes, thick eyebrows, short tousled dark
hair reading as one clean mass, gentle reassuring smile. Soft stylized 3D
character render, rounded clay-like volumes, matte surfaces, soft studio
lighting with a subtle warm rim light. Wearing a plain deep teal crew neck
t-shirt with a thin coral collar stripe. Chest-up portrait, facing camera
straight on, perfectly centered, head fully inside frame with even margin.
Plain flat cream background. Big-brother energy: trustworthy, calm, not
babyish, not an adult. Simple readable silhouette that stays legible at small
size. Square 1:1 composition.
```

Abla için: `Turkish teenager` → `Turkish teenage girl`, saç tarifini ve
`deep teal t-shirt with thin coral collar stripe` yerine
`mustard yellow top with a thin teal collar stripe` yaz. Gerisi aynı kalsın.

## Diğer kareler için

Temel kareyi referans verip yalnızca ifadeyi değiştir:

```
Same character, same camera angle, same scale, same lighting, same clothing.
Only the facial expression changes: <ifade tarifi>.
```

İfade tarifleri:

- `curious` — one eyebrow slightly raised, head tilted a few degrees, looking at the viewer with interest
- `excited` — wide bright eyes, big open smile, eyebrows raised
- `calm` — soft gentle expression, very slight smile, relaxed eyes, reassuring
- `thinking` — eyes looking slightly up, one eyebrow raised, mouth pursed in thought
- `talking` — same as the base frame but with the mouth open mid-speech

## Kaçınılacaklar

Üreticiye negatif olarak verebilirsin:

```
no text, no logo, no watermark, no busy background, no purple gradient,
no glossy plastic shine, no photorealism, no sharp teeth, no exaggerated
cartoon proportions, no accessories, no props, no hands in frame
```

Mor gradyan ve parlak plastik özellikle dışarıda: ikisi de "yapay zekâ görseli"
izlenimini anında veriyor ve ebeveynin ürüne güvenini düşürüyor.

---

## Koymadan önce kontrol listesi

- [ ] Altı kare de 1024×1024, şeffaf PNG
- [ ] Altısında da kafa aynı konumda ve aynı boyutta
- [ ] `calm` gerçekten sakin — gülen bir yüz değil
- [ ] `talking` yalnızca ağızda `happy`'den ayrılıyor
- [ ] Karakteri telefon ekranında başparmak boyutunda küçültüp bak: yüz hâlâ
      okunuyor mu?
- [ ] Abi ve abla yan yana kardeş gibi duruyor mu, iki ayrı proje gibi mi?
