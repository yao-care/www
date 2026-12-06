// TxGNN 各站 FHIR 資源數的讀取與可信度檢查（2026-12-06 新增）
// 介紹頁的即時校正（src/pages/medical/txgnn.astro）與每日同步（scripts/sync-txgnn-counts.mjs）共用這一份，規則不會兩邊走散。
//
// 為什麼不再跟「官網記錄值」比：記錄值只在同步時更新，站群正常成長或下修也會被當成異常
// （2026-11-15 hk 下修 54%、2026-12-06 ch 從 617 長到 4,147 都踩過）。
// 改成跟同一站的公開藥物頁數比：2026-11-15 起站群只把有公開藥物頁的藥放進 FHIR。
// 規則由 TxGNN 站群 2026-12-06 確認（站群的 sync_fhir_levels.py 對齊頁面，各站 gate 也擋）：
//   - MK 不會比頁多：noindex 頁、轉址頁、站上沒有頁的藥都不進 FHIR；多了就是錯（12-06 sg、th 的重複 MK 就是這樣抓到的）
//   - MK 可以比頁少一點：沒有預測、也沒有 drugbank_id 的公開頁沒有東西可發布（12-06 fr 1、in 4、kr 3、my 1）
// 站群若改變這個對應關係，會先通知官網（send_message 到藥提醒官網 session，或請使用者轉貼）。

export const FHIR_COUNTS_URL = 'https://yao.care/fhir/StructureDefinition/txgnn-resource-counts';

const isCount = (v) => Number.isInteger(v) && v >= 0;

/**
 * 從 /fhir/metadata（CapabilityStatement）取出資源數。格式不對就丟錯。
 * @returns {{ mk: number, cud: number, countedAt: string }}
 */
export function parseFhirCounts(metadata) {
  const ext = (metadata?.extension ?? []).find((e) => e?.url === FHIR_COUNTS_URL);
  if (!ext) throw new Error('no counts extension');
  const sub = (k) => (ext.extension ?? []).find((e) => e?.url === k);
  const mk = sub('MedicationKnowledge')?.valueInteger;
  const cud = sub('ClinicalUseDefinition')?.valueInteger;
  const countedAt = sub('countedAt')?.valueDate;
  if (!isCount(mk) || !isCount(cud) || typeof countedAt !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(countedAt)) {
    throw new Error('bad counts');
  }
  return { mk, cud, countedAt };
}

/** MedicationKnowledge 數與該站公開藥物頁數是否對得上：不可多於頁數；比頁少最多 max(5 筆, 頁數的 1%) */
export function mkMatchesPages(mk, pages) {
  return isCount(mk) && isCount(pages) && mk <= pages && pages - mk <= Math.max(5, pages * 0.01);
}

// 查核紀錄裡不顯示在頁面上的狀態（TxGNN 站群 2026-12-06 確認）：沒有 status 欄位算有效
//   superseded：已被程式許可證表取代；resolved_by_regeneration：報告重產後原句已不在頁面；withdrawn：撤回
export const HIDDEN_REVIEW_STATUSES = new Set(['superseded', 'resolved_by_regeneration', 'withdrawn']);

/** drug_reviews.json 裡會顯示在頁面上的有效紀錄筆數 */
export function countActiveReviews(reviewsJson) {
  const records = reviewsJson?.records;
  if (!Array.isArray(records)) throw new Error('drug_reviews.json 沒有 records 陣列');
  return records.filter((r) => !HIDDEN_REVIEW_STATUSES.has(r?.status)).length;
}

/** /data/drugs.json 的藥物頁數（陣列或 { drugs: [] } 兩種格式都收） */
export function countDrugPages(drugsJson) {
  const arr = Array.isArray(drugsJson) ? drugsJson : drugsJson?.drugs;
  if (!Array.isArray(arr)) throw new Error('bad shape');
  return arr.length;
}
