// 標題斷行：中文預設每個字之間都能換行，大字標題會斷在詞中間（例：「成｜人功能健康評估」）。
// 建置時用 Intl.Segmenter 切詞，詞與詞之間放 <wbr>，搭配 .kp 的 word-break: keep-all，只在詞界換行。
const seg = new Intl.Segmenter('zh-Hant', { granularity: 'word' });
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const HEAD = /(?:[「『（《〈([]|(?:^|[^\p{Script=Han}])?[無不未非多各每再可全跨])$/u; // 開頭括號、「無、不、跨」這類前綴要跟著後一個詞

export function phrase(text: string): string {
  const out: string[] = [];
  for (const { segment, isWordLike } of seg.segment(text)) {
    const prev = out[out.length - 1];
    // 標點、單字詞（的、在、也…）跟著前一個詞，避免行首孤字
    const glue = prev !== undefined && (HEAD.test(prev) || (!isWordLike && !HEAD.test(segment)) || (segment.length === 1 && !/^[無不未非多各每再可全跨]$/.test(segment) && !/[，。、：；？！\s]$/.test(prev)));
    if (glue) out[out.length - 1] = prev + segment;
    else out.push(segment);
  }
  return out.map(esc).join('<wbr>');
}
