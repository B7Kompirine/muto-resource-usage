# muto-resource-usage

Her 12 saatte bir FiveM'in resmi genel sunucu listesini (`streamRedir`) okur, `muto_` ile
başlayan her kaynak adının kaç sunucuda yüklü olduğunu sayar, `sayim.json`'a yazar.
Hangi sunucu olduğu (hostname/IP/endpoint) hiç tutulmaz — yalnız isim başına toplam sayı.

```json
{
  "guncellendi": "2026-12-06T19:40:00.000Z",
  "toplam_sunucu": 48213,
  "sayimlar": { "muto_hastane": 42, "muto_voleybol": 17 }
}
```

Mağaza teması `sayim.json`'u (raw.githubusercontent.com üzerinden) okuyup ürün kartında rozet gösterir.

Elle çalıştırma: Actions → sayac → Run workflow.
