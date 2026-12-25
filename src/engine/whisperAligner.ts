import type { WhisperWordTimestamp } from "./whisperWorker";

/**
 * Normalizes a Vietnamese word into lowercase + accent-stripped form for fuzzy matching.
 */
const normalized = new Map<string, { exact: string; base: string }>();

export function normalizeViToken(token: string): { exact: string; base: string } {
  const known = normalized.get(token);
  if (known) return known;
  const cleaned = token
    .toLowerCase()
    .replace(/[“”"'.,!?;:()\[\]{}…–—\-]/g, "")
    .trim();
  const base = cleaned
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
  const result = { exact: cleaned, base };
  if (normalized.size > 20000) normalized.clear();
  normalized.set(token, result);
  return result;
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

/**
 * Similarity score in [-1.5 .. +2.5] between a script word and a Whisper-transcribed word.
 * Tolerates Vietnamese tone errors ("hụi" vs "hội") and minor AI word-bending.
 */
export function wordMatchScore(scriptTok: string, asrTok: string): number {
  const s = normalizeViToken(scriptTok);
  const w = normalizeViToken(asrTok);
  if (!s.base || !w.base) return -0.5;
  if (s.exact === w.exact) return 2.5;
  if (s.base === w.base) return 2.0;

  const maxLen = Math.max(s.base.length, w.base.length);
  const dist = levenshtein(s.base, w.base);
  const sim = 1 - dist / maxLen;
  if (sim >= 0.7) return 1.2 * sim;
  if (sim >= 0.5) return 0.3;
  return -1.2;
}

/**
 * Aligns N scene dialogues against Whisper's word-level timestamps using Needleman-Wunsch
 * global sequence alignment, handling mismatched/bent AI words gracefully and snapping
 * scene boundaries to the nearest detected silence gap.
 */
export function alignDialoguesToWhisperWords(
  dialogues: string[],
  whisperWords: WhisperWordTimestamp[],
  totalDurationSec: number,
  silencePointsSec: number[]
): { startSec: number; endSec: number }[] {
  const N = dialogues.length;
  if (N === 0) return [];
  if (whisperWords.length === 0) {
    // Fallback even split if ASR produced no words
    return dialogues.map((_, i) => ({
      startSec: (i / N) * totalDurationSec,
      endSec: ((i + 1) / N) * totalDurationSec,
    }));
  }

  // Flatten script words and track scene boundaries [firstWordIdx, lastWordIdx]
  const scriptWords: string[] = [];
  const sceneWordRanges: Array<{ startIdx: number; endIdx: number }> = [];

  for (const dlg of dialogues) {
    const tokens = dlg.split(/\s+/).filter((t) => normalizeViToken(t).base.length > 0);
    const startIdx = scriptWords.length;
    if (tokens.length === 0) {
      scriptWords.push("...");
    } else {
      scriptWords.push(...tokens);
    }
    sceneWordRanges.push({ startIdx, endIdx: scriptWords.length - 1 });
  }

  const S = scriptWords.length;
  const W = whisperWords.length;
  const GAP_SCRIPT = -0.9; // Whisper missed/omitted a script word
  const GAP_ASR = -0.6;    // Whisper inserted an extra/bent word

  // Needleman-Wunsch DP table (stored flat for speed)
  const cols = W + 1;
  const dp = new Float32Array((S + 1) * cols);
  const trace = new Uint8Array((S + 1) * cols); // 1=diag, 2=up(gap ASR), 3=left(gap script)

  for (let i = 1; i <= S; i++) {
    dp[i * cols] = dp[(i - 1) * cols] + GAP_SCRIPT;
    trace[i * cols] = 2;
  }
  for (let j = 1; j <= W; j++) {
    dp[j] = dp[j - 1] + GAP_ASR;
    trace[j] = 3;
  }

  // Một chữ lặp lại rất nhiều lần trong phim dài, nên mỗi cặp chữ chỉ chấm điểm một lần
  const wordIds = new Map<string, number>();
  const asrWordIds = whisperWords.map((w) => {
    if (!wordIds.has(w.text)) wordIds.set(w.text, wordIds.size);
    return wordIds.get(w.text)!;
  });
  const asrVocabulary = [...wordIds.keys()];
  const scoresOf = new Map<string, Float64Array>();

  for (let i = 1; i <= S; i++) {
    const sWord = scriptWords[i - 1];
    let scores = scoresOf.get(sWord);
    if (!scores) scoresOf.set(sWord, (scores = Float64Array.from(asrVocabulary, (w) => wordMatchScore(sWord, w))));
    const row = i * cols;
    const prevRow = (i - 1) * cols;
    for (let j = 1; j <= W; j++) {
      const diag = dp[prevRow + j - 1] + scores[asrWordIds[j - 1]];
      const up = dp[prevRow + j] + GAP_SCRIPT;
      const left = dp[row + j - 1] + GAP_ASR;

      if (diag >= up && diag >= left) {
        dp[row + j] = diag;
        trace[row + j] = 1;
      } else if (up >= left) {
        dp[row + j] = up;
        trace[row + j] = 2;
      } else {
        dp[row + j] = left;
        trace[row + j] = 3;
      }
    }
  }

  // Backtrack: map each script word index i -> matched Whisper word index j (or -1 if unaligned)
  const matchedWhisperIdx = new Int32Array(S).fill(-1);
  let i = S;
  let j = W;
  while (i > 0 || j > 0) {
    const dir = trace[i * cols + j];
    if (i > 0 && j > 0 && dir === 1) {
      matchedWhisperIdx[i - 1] = j - 1;
      i--;
      j--;
    } else if (i > 0 && (j === 0 || dir === 2)) {
      i--;
    } else {
      j--;
    }
  }

  // Interpolate timestamps for any unaligned/bent words from nearest aligned neighbors
  const wordStartTimes = new Float64Array(S);
  const wordEndTimes = new Float64Array(S);
  for (let k = 0; k < S; k++) {
    const wIdx = matchedWhisperIdx[k];
    if (wIdx >= 0) {
      wordStartTimes[k] = whisperWords[wIdx].startSec;
      wordEndTimes[k] = whisperWords[wIdx].endSec;
    } else {
      wordStartTimes[k] = -1;
      wordEndTimes[k] = -1;
    }
  }

  // Fill gaps via linear interpolation between aligned anchor words
  let lastAligned = -1;
  for (let k = 0; k <= S; k++) {
    const isAligned = k < S && wordStartTimes[k] >= 0;
    if (isAligned || k === S) {
      const gapCount = k - lastAligned - 1;
      if (gapCount > 0) {
        const tStart = lastAligned >= 0 ? wordEndTimes[lastAligned] : 0;
        const tEnd = k < S ? wordStartTimes[k] : totalDurationSec;
        const step = Math.max(0.05, tEnd - tStart) / gapCount;
        for (let g = 1; g <= gapCount; g++) {
          const idx = lastAligned + g;
          wordStartTimes[idx] = tStart + (g - 1) * step;
          wordEndTimes[idx] = tStart + g * step;
        }
      }
      lastAligned = k;
    }
  }

  // Snap internal scene boundaries to the nearest detected silence gap within ±0.45s
  const snapToSilence = (targetSec: number, minBound: number, maxBound: number): number => {
    let best = targetSec;
    let bestDist = 0.45;
    for (const sp of silencePointsSec) {
      if (sp <= minBound || sp >= maxBound) continue;
      const d = Math.abs(sp - targetSec);
      if (d < bestDist) {
        bestDist = d;
        best = sp;
      }
    }
    return Math.max(minBound, Math.min(maxBound, best));
  };

  const boundaries: number[] = [0];
  for (let sIdx = 0; sIdx < N - 1; sIdx++) {
    const curEndWord = sceneWordRanges[sIdx].endIdx;
    const nextStartWord = sceneWordRanges[sIdx + 1].startIdx;
    const rawMid = (wordEndTimes[curEndWord] + wordStartTimes[nextStartWord]) / 2;
    const minBound = boundaries[sIdx] + 0.25;
    const maxBound = totalDurationSec - (N - 1 - sIdx) * 0.25;
    boundaries.push(snapToSilence(rawMid, minBound, maxBound));
  }
  boundaries.push(totalDurationSec);

  return sceneWordRanges.map((_, idx) => ({
    startSec: boundaries[idx],
    endSec: boundaries[idx + 1],
  }));
}
