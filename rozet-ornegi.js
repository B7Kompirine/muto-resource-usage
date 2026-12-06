// Tebex urun sayfasina eklenecek ornek parca. Kaynak adini kendi urununkiyle degistir.
// Esik: dusuk sayi zayif gorundugu icin EIK altinda rozet hic gosterilmez.
(async function () {
  const KAYNAK_ADI = "muto_hastane"; // bu urunun gercek FiveM kaynak adi
  const EIK = 25;
  const URL = "https://raw.githubusercontent.com/B7Kompirine/muto-resource-usage/main/sayim.json";

  try {
    const r = await fetch(URL, { cache: "no-store" });
    if (!r.ok) return;
    const veri = await r.json();
    const sayi = (veri.sayimlar || {})[KAYNAK_ADI] || 0;
    if (sayi < EIK) return;

    const rozet = document.createElement("div");
    rozet.className = "muto-sunucu-rozeti";
    rozet.textContent = sayi.toLocaleString("tr-TR") + " sunucu kullanıyor";
    document.currentScript.parentElement.appendChild(rozet);
  } catch (e) { /* rozet gosterilmezse sayfa calismaya devam eder */ }
})();
