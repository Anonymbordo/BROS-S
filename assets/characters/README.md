# Karakter görselleri

Buraya iki klasör gelecek:

```
assets/characters/
  abi/
    happy.png
    curious.png
    excited.png
    calm.png
    thinking.png
    talking.png     ← ağzı açık (isteğe bağlı ama çok işe yarıyor)
  abla/
    happy.png
    curious.png
    excited.png
    calm.png
    thinking.png
    talking.png
```

Dosyalar yerine konduktan sonra `src/game/characterArt.ts` içindeki yorum
satırlarını aç. Başka hiçbir yerde değişiklik gerekmiyor.

## Neden PNG, neden 3D model değil

Meshy gibi araçlar GLB/FBX üretiyor. Bunları React Native'de oynatmak
`expo-gl` + three.js gerektiriyor: Expo Go'da sorunlu çalışıyor, paket boyutunu
şişiriyor ve düşük donanımlı telefonlarda kare hızı düşüyor. Karakter sabit
duran, ifadesi değişen bir figür olduğu için 3D çalışma zamanına ihtiyaç yok —
modelden alınan PNG renderlar hem daha keskin görünüyor hem anında açılıyor.

## Dosya beklentileri

| Özellik | Değer |
|---|---|
| Boyut | 1024 × 1024 px |
| Format | PNG, **şeffaf arka plan** |
| Çerçeveleme | Göğüs hizasından yukarısı, kare içinde ortalanmış |
| Kamera | Beş ifadede de **aynı açı ve aynı ölçek** |

Son satır en kritik olanı: ifadeler arasında kamera ya da ölçek değişirse,
ruh hali değiştiğinde karakter ekranda zıplıyormuş gibi görünür. Meshy'de
render alırken kamerayı sabitleyip yalnızca yüz ifadesini değiştir.

## İfadeler ne zaman kullanılıyor

Model her turda bir ruh hali seçiyor, ekran ona göre görseli değiştiriyor:

| Dosya | Ne zaman |
|---|---|
| `happy` | Normal, keyifli sohbet — en sık görünen |
| `curious` | Çocuğa soru sorarken, bir şeyi merak ederken |
| `excited` | Çocuk bir şey başardığında, sürpriz bir öneride |
| `calm` | Çocuk üzgün ya da kaygılıyken; yumuşak, güven veren |
| `thinking` | Yanıt beklenirken (yükleme hali) |

`calm` özellikle önemli: çocuk zor bir konu açtığında ekranda gülen bir yüz
durması yanlış olur.

## `talking.png` — konuşma karesi

Ağzı açık, gülümser halde tek bir render. Karakter sesli konuşurken uygulama
mevcut ifade karesiyle bu kare arasında saniyede yaklaşık üç kez gidip geliyor;
iki kareyle bile "konuşuyor" izlenimi ikna edici oluyor.

Zorunlu değil — koymazsan yalnızca nefes animasyonu kalır, uygulama çalışmaya
devam eder. Ama tek bir dosyanın karşılığı olarak alacağın en büyük kazanç bu.

Kritik nokta yine aynı: **kamera ve ölçek diğer beş kareyle birebir aynı olmalı,
sadece ağız değişsin.** Kafa açısı bir derece kayarsa geçiş titreme gibi görünür.

## Ölçü notu

Ekranda karakter yaklaşık 180 pt genişlikte çiziliyor. 1024 px kaynak, en
yüksek yoğunluklu ekranlarda (3x) bile keskin kalıyor — daha büyüğüne gerek yok,
paket boyutunu şişirir.
