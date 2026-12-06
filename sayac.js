// FiveM genel sunucu listesinden bizim kaynaklarimizin KAC SUNUCUDA calistigini sayar.
// Liste akisi (streamRedir) kaynaklari bos gonderir; kaynaklar yalniz tekil sunucu uc noktasinda var.
// O uc nokta ~0,5 istek/sn sinirli: her calisma bir sure butcesiyle tarar, kaldigi yerden devam eder.
// Sunucu kimligi (hostname/endpoint/IP) yazilmaz; onbellekte yalniz endpoint'in tuzlu hash'i durur.
"use strict";
const fs = require("fs");
const crypto = require("crypto");
const { master } = require("./master.js");

const LISTE = "https://frontend.cfx-services.net/api/servers/streamRedir/";
const TEKIL = "https://frontend.cfx-services.net/api/servers/single/";
const BIZIM = /^(muto[_-]|snowy_)/;
const BUTCE_MS = (parseFloat(process.env.SURE_DK) || 45) * 60000;
const ARALIK_MS = 1800;
const ONBELLEK = "onbellek.json";
const UA = { "User-Agent": "muto-systems-resource-sayac/2.0 (+https://github.com/B7Kompirine/muto-resource-usage)" };

const bekle = (ms) => new Promise((r) => setTimeout(r, ms));
const hashle = (ep) => crypto.createHash("sha256").update("muto:" + ep).digest("hex").slice(0, 16);

async function oyuncuSunucular() {
  const yanit = await fetch(LISTE, { headers: UA });
  if (!yanit.ok) throw new Error("liste HTTP " + yanit.status);
  const b = new Uint8Array(await yanit.arrayBuffer());
  const liste = [];
  for (let i = 0; i + 4 <= b.length;) {
    const L = b[i] | (b[i + 1] << 8) | (b[i + 2] << 16) | (b[i + 3] << 24);
    const s = master.Server.decode(b.subarray(i + 4, i + 4 + L));
    i += 4 + L;
    if (s.EndPoint && (s.Data || {}).clients > 0) liste.push(s.EndPoint);
  }
  return liste;
}

async function kaynaklar(ep) {
  for (let d = 0; d < 5; d++) {
    const x = await fetch(TEKIL + ep, { headers: UA });
    if (x.status === 429) { await bekle(5000 * (d + 1)); continue; }
    if (!x.ok) return null;
    const j = await x.json();
    return ((j.Data || {}).resources || []).map((a) => String(a).toLowerCase()).filter((a) => BIZIM.test(a));
  }
  return null;
}

async function calistir() {
  const bas = Date.now();
  const onb = fs.existsSync(ONBELLEK) ? JSON.parse(fs.readFileSync(ONBELLEK, "utf8")) : {};
  const eps = await oyuncuSunucular();
  const canli = new Map(eps.map((ep) => [hashle(ep), ep]));

  // Listeden dusen sunucular sayimdan cikar.
  for (const h of Object.keys(onb)) if (!canli.has(h)) delete onb[h];

  // Hic taranmamislar once, sonra en eski taramalar.
  const sira = [...canli.keys()].sort((a, b) => ((onb[a] || {}).t || 0) - ((onb[b] || {}).t || 0));
  let taranan = 0;
  for (const h of sira) {
    if (Date.now() - bas > BUTCE_MS) break;
    const k = await kaynaklar(canli.get(h));
    if (k) { onb[h] = k.length ? { t: Date.now(), k } : { t: Date.now() }; taranan++; }
    await bekle(ARALIK_MS);
  }

  const sayimlar = {};
  for (const h of Object.keys(onb)) for (const a of onb[h].k || []) sayimlar[a] = (sayimlar[a] || 0) + 1;
  const sirali = Object.fromEntries(Object.entries(sayimlar).sort((a, b) => b[1] - a[1]));

  fs.writeFileSync(ONBELLEK, JSON.stringify(onb) + "\n");
  fs.writeFileSync("sayim.json", JSON.stringify({
    guncellendi: new Date().toISOString(),
    toplam_sunucu: canli.size,
    taranmis_sunucu: Object.keys(onb).length,
    bu_calismada_taranan: taranan,
    sayimlar: sirali,
  }, null, 2) + "\n");
  console.log("oyunculu:", canli.size, "| taranmis:", Object.keys(onb).length, "| bu calisma:", taranan);
  console.log("sayimlar:", JSON.stringify(sirali));
}

calistir().catch((e) => { console.error("HATA:", e.message || e); process.exit(1); });
