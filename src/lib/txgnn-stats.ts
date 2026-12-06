// TxGNN 站群對外數字的共用摘要（2026-12-06 新增）
// 資料由 .github/workflows/txgnn-counts.yml 每天同步到 src/data/txgnn-countries.json；
// 各設定檔、頁面的文案一律從這裡取，不要寫死「約 X 萬」或統計日期，否則同步後文字會跟數字對不上。
import countries from '../data/txgnn-countries.json';

const sum = (k: 'drug_pages' | 'fhir_resources' | 'review_records') => countries.reduce((a, c) => a + (c[k] ?? 0), 0);
/** 例：「約 1.8 萬」 */
export const wan = (n: number, digits = 1) => `約 ${(n / 10000).toFixed(digits)} 萬`;

export const TXGNN_SITE_COUNT = countries.length;

export const TXGNN_DRUG_PAGES = sum('drug_pages');
export const TXGNN_DRUG_PAGES_WAN = wan(TXGNN_DRUG_PAGES);
export const TXGNN_DRUG_PAGES_DATE = countries[0]?.drug_pages_date ?? '';

export const TXGNN_FHIR = sum('fhir_resources');
export const TXGNN_FHIR_WAN = wan(TXGNN_FHIR);
export const TXGNN_FHIR_DATE = countries[0]?.fhir_date ?? countries[0]?.counts_date ?? '';

export const TXGNN_REVIEWS = sum('review_records');
export const TXGNN_COUNTS_DATE = countries[0]?.counts_date ?? '';

/** 一句話同時提藥物頁與 FHIR 時用的統計日（兩者取較新的） */
export const TXGNN_STATS_DATE = [TXGNN_DRUG_PAGES_DATE, TXGNN_FHIR_DATE].sort().at(-1) ?? '';
