import type { ChatMsg } from './LineChat.astro';

const pills = '/assets/images/yaocare/';

/** 09:00 兩種藥，一次提醒到回報完成（對照 public/assets/images/app/1–4.jpg） */
export const REMINDER: readonly ChatMsg[] = [
  { text: '您好：現在時間 09:00，提醒您共需服用 2 種藥物，依序提醒給您～', time: '09:00' },
  { card: { img: `${pills}pill-crestor.webp`, alt: '粉紅色圓形藥錠正反面，旁邊有公分尺', title: '第 1 種', sub: '每二日一次', actions: ['已用藥', '未用藥'] }, time: '09:00' },
  { mine: true, text: '已用藥', time: '09:00' },
  { card: { img: `${pills}pill-ctl.webp`, alt: '白色長形藥錠的鋁箔包裝正反面', title: '第 2 種', sub: '每日一次', actions: ['已用藥', '未用藥'] }, time: '09:00' },
  { mine: true, text: '已用藥', time: '09:01' },
  { text: '謝謝您完成本次用藥。', time: '09:01' },
];

/** 用藥現況調查 */
export const SURVEY: readonly ChatMsg[] = [
  { card: { title: 'Q1. 您是否有時候會忘記吃藥？', actions: ['是', '否'] } },
  { text: '若不慎回答錯誤，您可以直接重新點選回覆，更正答案。謝謝您。' },
  { mine: true, text: 'A1. 是' },
  { card: { title: 'Q2. 過去兩周內，您是否有「忘記吃藥」這原因之外的其他原因，讓您沒有按時吃藥？', actions: ['是', '否'] } },
];

/** 慢箋領藥預約（對照 app/5–7.jpg；病歷號、慢箋號、看診日期不放） */
export const REFILL: readonly ChatMsg[] = [
  { mine: true, text: '慢箋領藥預約' },
  { card: { title: '請選擇您欲預約領藥的日期', actions: ['7/28（二）', '7/29（三）', '7/30（四）', '其他時間'] } },
  { mine: true, text: '7/30（四）' },
  { card: { title: '再次確認預約領藥時間無誤', sub: '家醫科第 3 次，7/30（四）', actions: ['確定預約', '重新預約'] } },
];

/** 磁振造影檢查前的注意事項（對照 app/10–11.jpg） */
export const PRE_EXAM: readonly ChatMsg[] = [
  { card: { title: '注意事項 01', sub: '檢查當日請勿配戴飾品或使用髮夾（尤其金屬飾品）', actions: ['好的', '為什麼呢？'] } },
  { card: { title: '注意事項 03', sub: '若曾被金屬碎片或子彈所傷，或身上放置以下植入物，請主動告知醫療人員。', actions: ['我沒有植入物。', '我有心臟節律器', '我有腦部血管夾', '我有人工心臟瓣膜'] } },
];

/** 病房呼叫（對照 app/16.jpg，省略輸液數值） */
export const WARD: readonly ChatMsg[] = [
  { mine: true, text: '點滴快打完了' },
  { text: '如患者有噁心、嘔吐、頭痛、頭昏等症狀，請傳訊通報我們，謝謝您。' },
  { card: { title: '請點選患者症狀', actions: ['噁心', '嘔吐', '頭痛'] } },
];
