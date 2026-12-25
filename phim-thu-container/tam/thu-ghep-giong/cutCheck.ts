import { normalizeViToken, wordMatchScore } from "./whisperAligner";

const DIGITS = ["không", "một", "hai", "ba", "bốn", "năm", "sáu", "bảy", "tám", "chín"];

function readBelowThousand(n: number, full: boolean): string[] {
  const hundreds = Math.floor(n / 100), tens = Math.floor((n % 100) / 10), units = n % 10;
  const out: string[] = [];
  if (hundreds || full) out.push(DIGITS[hundreds], "trăm");
  if (tens > 1) out.push(DIGITS[tens], "mươi");
  else if (tens === 1) out.push("mười");
  else if (units && out.length) out.push("lẻ");
  if (units) out.push(units === 5 && tens ? "lăm" : units === 1 && tens > 1 ? "mốt" : DIGITS[units]);
  return out;
}

/** Whisper hay viết "2 giờ 14 phút" trong khi kịch bản viết "hai giờ mười bốn phút". Đổi số ra chữ để so được */
export function spellOutNumbers(text: string): string {
  return text.replace(/(\d)\.(?=\d{3}(?!\d))/g, "$1").replace(/\d+/g, (raw) => {
    const n = Number(raw);
    if (raw.length > 6 || (raw.length > 1 && raw[0] === "0")) return ` ${[...raw].map((d) => DIGITS[Number(d)]).join(" ")} `;
    if (n < 10) return ` ${DIGITS[n]} `;
    const thousands = Math.floor(n / 1000);
    return ` ${[...(thousands ? [...readBelowThousand(thousands, false), "nghìn"] : []), ...readBelowThousand(n % 1000, thousands > 0 && n % 1000 > 0)].join(" ")} `;
  });
}

const wordsOf = (text: string) => spellOutNumbers(text).split(/[\s—–]+/).filter((t) => normalizeViToken(t).base);

/**
 * Nghe một đoạn bắt đầu gần chỗ cắt giữa hai cảnh rồi cho biết từ đầu đoạn tới chỗ cắt còn bao nhiêu chữ.
 * 0: đoạn bắt đầu đúng ngay câu của cảnh sau. Dương: chỗ cắt nằm sau đầu đoạn. Âm: chỗ cắt đã qua rồi.
 * null: lời nghe được không giống lời thoại quanh đó.
 */
export function wordsUntilCut(heard: string[], textBefore: string, textAfter: string): number | null {
  const CONTEXT = 40;
  const tail = wordsOf(textBefore).slice(-CONTEXT);
  const script = [...tail, ...wordsOf(textAfter).slice(0, CONTEXT)];
  const asr = heard.flatMap(wordsOf);
  const S = script.length, H = asr.length;
  if (H < 3 || S === 0) return null;

  // So khớp cả đoạn nghe được với một khúc bất kỳ của lời thoại: bỏ qua đầu và cuối lời thoại không mất điểm
  const GAP = -0.8;
  const cols = H + 1;
  const dp = new Float64Array((S + 1) * cols);
  const from = new Uint8Array((S + 1) * cols); // 1: hai chữ ứng với nhau, 2: bỏ một chữ lời thoại, 3: bỏ một chữ nghe được
  for (let h = 1; h <= H; h++) { dp[h] = dp[h - 1] + GAP; from[h] = 3; }
  for (let s = 1; s <= S; s++) {
    for (let h = 1; h <= H; h++) {
      const at = s * cols + h;
      const pair = dp[at - cols - 1] + wordMatchScore(script[s - 1], asr[h - 1]);
      const skipScript = dp[at - cols] + GAP, skipHeard = dp[at - 1] + GAP;
      dp[at] = Math.max(pair, skipScript, skipHeard);
      from[at] = dp[at] === pair ? 1 : dp[at] === skipScript ? 2 : 3;
    }
  }
  let end = 0;
  for (let s = 1; s <= S; s++) if (dp[s * cols + H] > dp[end * cols + H]) end = s;

  let s = end, h = H, matched = 0, firstScript = -1, firstHeard = -1;
  while (h > 0) {
    const dir = from[s * cols + h];
    if (dir === 1) {
      if (wordMatchScore(script[s - 1], asr[h - 1]) >= 0.8) { matched++; firstScript = s - 1; firstHeard = h - 1; }
      s--; h--;
    } else if (dir === 2) s--;
    else h--;
  }
  if (matched < 3 || matched / H < 0.4) return null;
  return tail.length - (firstScript - firstHeard);
}
