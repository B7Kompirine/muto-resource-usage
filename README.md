# muto-resource-usage

Saatte bir çalışır: FiveM genel listesinden oyunculu sunucuları alır, her sunucunun kaynak listesini
tekil uç noktadan okur, `muto_` / `muto-` / `snowy_` ile başlayan her kaynağın kaç sunucuda çalıştığını
`sayim.json`'a yazar. Uç nokta ~0,5 istek/sn sınırlı; her çalışma 45 dk tarar, kaldığı yerden devam eder
(tam tur ~5-6 saat). Sunucu kimliği tutulmaz; `onbellek.json`'da yalnız tuzlu hash ve bizim kaynak adlarımız var.

```json
{
  "guncellendi": "2026-12-06T19:40:00.000Z",
  "toplam_sunucu": 8062,
  "taranmis_sunucu": 1450,
  "sayimlar": { "muto_ceset": 42, "muto_hud": 17 }
}
```

Mağaza teması `sayim.json`'u raw.githubusercontent.com üzerinden okur. Elle çalıştırma: Actions → sayac → Run workflow.
