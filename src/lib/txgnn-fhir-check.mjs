// TxGNN 各站 FHIR 資源數的讀取與可信度檢查（2026-12-06 新增）
// 介紹頁的即時校正（src/pages/medical/txgnn.astro）與每日同步（scripts/sync-txgnn-counts.mjs）共用這一份，規則不會兩邊走散。
//
// 為什麼不再跟「官網記錄值」比：記錄值只在同步時更新，站群正常成長或下修也會被當成異常
// （2026-11-15 hk 下修 54%、2026-12-06 ch 從 617 長到 4,147 都踩過）。
// 改成跟同一站的公開藥物頁數比：2026-11-15 起站群只把有公開藥物頁的藥放進 FHIR，
// 所以 MedicationKnowledge 數應該約等於該站 /data/drugs.json 的藥物頁數（2026-12-06 實測 30 站最多差 2.8%）。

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

/** MedicationKnowledge 數與該站公開藥物頁數是否對得上：差 10% 或 10 筆以內都算 */
export function mkMatchesPages(mk, pages) {
  return isCount(mk) && isCount(pages) && Math.abs(mk - pages) <= Math.max(10, pages * 0.1);
}

/** /data/drugs.json 的藥物頁數（陣列或 { drugs: [] } 兩種格式都收） */
export function countDrugPages(drugsJson) {
  const arr = Array.isArray(drugsJson) ? drugsJson : drugsJson?.drugs;
  if (!Array.isArray(arr)) throw new Error('bad shape');
  return arr.length;
}
