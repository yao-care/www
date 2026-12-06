#!/usr/bin/env node
// 每天把 TxGNN 30 站的線上數字同步進 src/data/txgnn-countries.json（2026-12-06 新增）
//
//   node scripts/sync-txgnn-counts.mjs           # 抓取並寫檔（數字沒變就不改檔，避免無意義 commit）
//   node scripts/sync-txgnn-counts.mjs --check   # 只比對，有差異 exit 1
//
// 由 .github/workflows/txgnn-counts.yml 每天跑；有變就 commit 並觸發網站部署。
// 為什麼要同步：介紹頁的即時校正要開 JS 才看得到，搜尋引擎、llms.txt 與各設定檔的「約 X 萬」都讀這份記錄值。
//
// 三個指標各自獨立，任一站抓失敗或不可信，該指標整批不更新（日期是全站共用的，不能一半新一半舊）：
//   drug_pages     ← https://{cc}txgnn.yao.care/data/drugs.json 的藥物頁數              → drug_pages_date＝今天
//   fhir_resources ← https://{cc}txgnn.yao.care/fhir/metadata 的 MK＋CUD（須通過 mkMatchesPages）→ fhir_date＝各站 countedAt 最早的一天
//   review_records ← github.com/yao-care/{Cc}TxGNN 的 docs/_data/drug_reviews.json records 筆數 → counts_date＝今天
import fs from 'node:fs';
import { parseFhirCounts, mkMatchesPages, countDrugPages } from '../src/lib/txgnn-fhir-check.mjs';

const FILE = 'src/data/txgnn-countries.json';
const CHECK = process.argv.includes('--check');
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Taipei' });
const site = (cc) => `https://${cc}txgnn.yao.care/`;
const repoRaw = (cc) => `https://raw.githubusercontent.com/yao-care/${cc[0].toUpperCase()}${cc.slice(1)}TxGNN/main/docs/_data/drug_reviews.json`;

const getJson = async (url) => {
  for (let i = 0; i < 3; i++) {
    try {
      const r = await fetch(url, { headers: { 'user-agent': 'yao.care-site-build' }, signal: AbortSignal.timeout(30000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      return await r.json();
    } catch (e) {
      if (i === 2) throw new Error(`${url}：${e.message}`);
      await new Promise((ok) => setTimeout(ok, 3000));
    }
  }
};
const settle = (p) => p.then((value) => ({ ok: true, value }), (err) => ({ ok: false, err: err.message }));

const raw = fs.readFileSync(FILE, 'utf8');
const countries = JSON.parse(raw);
const warnings = [];

const live = await Promise.all(
  countries.map(async (c) => ({
    cc: c.iso2,
    pages: await settle(getJson(`${site(c.iso2)}data/drugs.json`).then(countDrugPages)),
    fhir: await settle(getJson(`${site(c.iso2)}fhir/metadata`).then(parseFhirCounts)),
    reviews: await settle(
      getJson(repoRaw(c.iso2)).then((d) => {
        if (!Array.isArray(d?.records)) throw new Error('drug_reviews.json 沒有 records 陣列');
        return d.records.length;
      }),
    ),
  })),
);

// FHIR 的可信度：MK 要跟同站即時藥物頁數對得上（藥物頁抓失敗就跟記錄值比）
live.forEach((l, i) => {
  if (!l.fhir.ok) return;
  const pages = l.pages.ok ? l.pages.value : countries[i].drug_pages;
  if (!mkMatchesPages(l.fhir.value.mk, pages)) {
    l.fhir = { ok: false, err: `MedicationKnowledge ${l.fhir.value.mk} 跟藥物頁 ${pages} 對不上` };
  }
});

const changes = [];
const apply = (label, metric, field, value, dateField, date) => {
  const bad = live.filter((l) => !l[metric].ok);
  if (bad.length) {
    warnings.push(`${label}：${bad.map((l) => `${l.cc}（${l[metric].err}）`).join('、')} 抓不到或不可信，這次整批不更新`);
    return;
  }
  const diff = countries.filter((c, i) => c[field] !== value(live[i]));
  if (!diff.length) return;
  for (const c of diff) {
    const v = value(live[countries.indexOf(c)]);
    changes.push(`${label} ${c.iso2}：${c[field]} → ${v}`);
    c[field] = v;
  }
  for (const c of countries) c[dateField] = date;
};

apply('藥物頁', 'pages', 'drug_pages', (l) => l.pages.value, 'drug_pages_date', today);
apply(
  'FHIR 資源',
  'fhir',
  'fhir_resources',
  (l) => l.fhir.value.mk + l.fhir.value.cud,
  'fhir_date',
  live.every((l) => l.fhir.ok) ? live.map((l) => l.fhir.value.countedAt).sort()[0] : '',
);
apply('查核紀錄', 'reviews', 'review_records', (l) => l.reviews.value, 'counts_date', today);

for (const w of warnings) console.log(process.env.GITHUB_ACTIONS ? `::warning::${w}` : `⚠ ${w}`);

if (!changes.length) {
  console.log('TxGNN 各站數字沒有變化');
  process.exit(0);
}
console.log(changes.join('\n'));
if (CHECK) process.exit(1);
fs.writeFileSync(FILE, JSON.stringify(countries, null, 2) + '\n');
console.log(`已更新 ${FILE}（${changes.length} 項）`);
