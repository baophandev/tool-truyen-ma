import { NOTE_SECONDS, type SceneNote } from "../types";
import { smoothstep } from "../silhouette/geometry";

/**
 * CHỮ TRÊN HÌNH: nằm yên trên khung, không đi theo máy quay, chừa phần đáy cho phụ đề.
 * paper: tờ giấy chép dần từng dòng. time: thẻ giờ. shout: một câu ngắn đập vào mắt.
 */
const SANS = "system-ui, 'Segoe UI', Roboto, Arial, sans-serif";
const HAND = "'Times New Roman', 'Liberation Serif', serif"; // Georgia thiếu chữ Việt có hai dấu, máy ghép rời ra

const wrap = (text: string, max: number) =>
  text.split(/\s+/).reduce<string[]>((rows, w) => {
    const last = rows.at(-1);
    return last !== undefined && `${last} ${w}`.length <= max ? [...rows.slice(0, -1), `${last} ${w}`] : [...rows, w];
  }, []);

const Paper = ({ note, since }: { note: SceneNote; since: number }) => {
  const lines = note.lines ?? [];
  const row = 46;
  // Dòng cuối được viết ra trong lúc đọc, các dòng trên đã có sẵn từ trước
  const tops = lines.map((_, i) => 176 + lines.slice(0, i).reduce((y, l) => y + wrap(l, 27).length * row + 18, 0));
  return (
    <g transform={`translate(${note.side === "left" ? 70 : note.side === "center" ? 660 : 1250}, 70) rotate(${note.side === "left" ? -1.2 : 1.2})`}>
      <path d="M4,6 L596,0 L602,742 L352,736 L0,748 Z" fill="#0A0C0D" opacity="0.5" transform="translate(12,14)" />
      <path d="M4,6 L596,0 L602,742 L352,736 L0,748 Z" fill="#D8CAA8" stroke="#3E3327" strokeWidth="3" />
      <path d="M0,374 L600,368 M300,3 L302,738" stroke="#A5946F" strokeWidth="2" opacity="0.55" />
      <text x="300" y="88" textAnchor="middle" fontFamily={HAND} fontSize="44" fontWeight="bold" fill="#7F1D1D">{note.text}</text>
      {lines.map((line, i) => {
        const fresh = i === lines.length - 1 && !note.written;
        const shown = fresh ? line.slice(0, Math.ceil(line.length * Math.min(1, Math.max(0, since - 0.25) / 1.4))) : line;
        const top = tops[i];
        // Xuống dòng theo cả câu, để chữ đang viết không nhảy chỗ
        let used = 0;
        return (
          <g key={i} fontFamily={HAND} fontSize="38" fill={fresh ? "#17110C" : "#5B4C3A"} fontWeight={fresh ? "bold" : "normal"}>
            <text x="40" y={top}>{`${i + (note.from ?? 1)}.`}</text>
            {wrap(line, 27).map((part, k) => {
              const text = shown.slice(used, used + part.length);
              used += part.length + 1;
              return <text key={k} x="86" y={top + k * row}>{text}</text>;
            })}
          </g>
        );
      })}
    </g>
  );
};

const Time = ({ note }: { note: SceneNote }) => {
  const width = 64 + note.text.length * 27;
  return (
    <g transform={`translate(${note.side === "right" ? 1850 - width : 70}, 70) rotate(-1.5)`}>
      <rect x="6" y="8" width={width} height="82" fill="#05070A" opacity="0.55" />
      <rect width={width} height="82" fill="#D8CAA8" stroke="#3E3327" strokeWidth="3" />
      <text x={width / 2} y="57" textAnchor="middle" fontFamily={SANS} fontSize="44" fontWeight="800" fill="#1B1510">{note.text}</text>
    </g>
  );
};

const Shout = ({ note, since }: { note: SceneNote; since: number }) => {
  const rows = wrap(note.text, 12);
  const x = note.side === "left" ? 430 : note.side === "right" ? 1490 : 960;
  return (
    <g transform={`translate(${x}, 190) rotate(-2) scale(${1.25 - 0.25 * smoothstep(since / 0.16)})`}>
      {rows.map((row, i) => (
        <text key={i} y={i * 104} textAnchor="middle" fontFamily={SANS} fontSize="96" fontWeight="900" fill="#C8271E" stroke="#F1E8D6" strokeWidth="14" strokeLinejoin="round" paintOrder="stroke">{row}</text>
      ))}
    </g>
  );
};

export const SceneNotes = ({ notes, time }: { notes?: SceneNote[]; time: number }) => (
  <>
    {notes?.map((note, i) => {
      const since = time - note.atSec;
      const lasts = note.lastsSec ?? NOTE_SECONDS[note.kind];
      if (since < 0 || since > lasts) return null;
      const settled = note.atSec <= 0 && note.kind === "paper";
      const opacity = Math.min(settled ? 1 : smoothstep(since / 0.18), smoothstep((lasts - since) / 0.25));
      return (
        <g key={i} className="scene-note" opacity={opacity} pointerEvents="none">
          {note.kind === "paper" ? <Paper note={note} since={since} /> : note.kind === "time" ? <Time note={note} /> : <Shout note={note} since={since} />}
        </g>
      );
    })}
  </>
);
