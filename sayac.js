// FiveM genel sunucu listesini (resmi streamRedir uc noktasi) okur, "muto_" ile baslayan
// her kaynak adi icin KAC SUNUCUDA gectigini sayar. Hangi sunucu oldugu (hostname/endpoint/IP)
// hic tutulmaz, hic yazdirilmaz - yalniz isim basina toplam sayi uretilir.
"use strict";
const fs = require("fs");
const { master } = require("./master.js");

const URL = "https://frontend.cfx-services.net/api/servers/streamRedir/";
const ON_EK = "muto_"; // yalniz bizim kaynak adlarimiz sayilir

// Kaynak: citizenfx/fivem ext/cfx-ui frameReader.ts - protokol degistirilmeden kullanildi
// (4 bayt kucuk-endian uzunluk + o kadar bayt protobuf cercevesi, art arda)
class CerceveOkuyucu {
  constructor(stream, cerceveGeldi, bitti) {
    this.reader = stream.getReader();
    this.cerceveGeldi = cerceveGeldi;
    this.bitti = bitti;
    this.kalan = null;
    this.uzunluk = -1;
    this.konum = 0;
  }
  oku() { this._oku(); }
  async _oku() {
    const { done, value } = await this.reader.read();
    if (done || !value) return this.bitti();
    let dizi = value;
    while (dizi.length > 0) {
      const basla = 4;
      if (this.kalan) {
        const yeni = new Uint8Array(dizi.length + this.kalan.length);
        yeni.set(this.kalan);
        yeni.set(dizi, this.kalan.length);
        this.kalan = null;
        dizi = yeni;
      }
      if (this.uzunluk < 0) {
        if (dizi.length < 4) { this.kalan = dizi; this._oku(); return; }
        this.uzunluk = dizi[0] | (dizi[1] << 8) | (dizi[2] << 16) | (dizi[3] << 24);
        if (this.uzunluk > 65535) throw new Error("Cok buyuk bir cerceve geldi (protokol uyumsuzlugu).");
      }
      const son = 4 + this.uzunluk - this.konum;
      if (dizi.length < son) { this.kalan = dizi; this._oku(); return; }
      const cerceve = dilimle(dizi, basla, son);
      this.konum += (son - basla);
      if (this.konum === this.uzunluk) { this.uzunluk = -1; this.konum = 0; }
      this.cerceveGeldi(cerceve);
      if (dizi.length > son) { dizi = dilimle(dizi, son); } else { this._oku(); return; }
    }
  }
}
function dilimle(d, basla, son) { return new Uint8Array(d.buffer, d.byteOffset + basla, son && son - basla); }

async function calistir() {
  const baslangic = Date.now();
  const yanit = await fetch(URL, { headers: { "User-Agent": "muto-systems-resource-sayac/1.0 (+https://github.com/B7Kompirine)" } });
  if (!yanit.ok) throw new Error("HTTP " + yanit.status);

  let toplamSunucu = 0, cozulemeyenCerceve = 0;
  const sayimlar = Object.create(null);

  await new Promise((tamam) => {
    const okuyucu = new CerceveOkuyucu(yanit.body, (cerceve) => {
      try {
        const sunucu = master.Server.decode(cerceve);
        toplamSunucu++;
        const kaynaklar = (sunucu.Data && sunucu.Data.resources) || [];
        for (const ad of kaynaklar) {
          const adl = ad.toLowerCase();
          if (adl.startsWith(ON_EK)) sayimlar[adl] = (sayimlar[adl] || 0) + 1;
        }
      } catch (e) { cozulemeyenCerceve++; }
    }, tamam);
    okuyucu.oku();
  });

  const cikti = {
    guncellendi: new Date().toISOString(),
    toplam_sunucu: toplamSunucu,
    cozulemeyen_cerceve: cozulemeyenCerceve,
    sure_ms: Date.now() - baslangic,
    sayimlar,
  };
  fs.writeFileSync("sayim.json", JSON.stringify(cikti, null, 2) + "\n");
  console.log("toplam sunucu:", toplamSunucu, "| cozulemeyen cerceve:", cozulemeyenCerceve, "| sure(ms):", cikti.sure_ms);
  console.log("sayimlar:", JSON.stringify(sayimlar));
}

calistir().catch((e) => { console.error("HATA:", e.message || e); process.exit(1); });
