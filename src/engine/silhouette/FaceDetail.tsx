import React from "react";
import type { MoodSpec } from "./expression";

const LIGHT = "#E9E2D0";
const f = (v: number) => v.toFixed(2);

/** Khe mắt, mày, miệng và nước mắt, vẽ trong hệ toạ độ của đầu (nhìn sang phải) */
export const FaceDetail: React.FC<{ mood: MoodSpec; blink: number; gaze: { x: number; y: number }; opacity: number; time: number }> = ({ mood, blink, gaze, opacity, time }) => {
  const open = Math.max(0, mood.lid * (1 - blink));
  const top = -7 - 6.4 * open;
  const low = -3.6 - mood.squint * 3.4 * Math.min(1, open + 0.2);
  // Góc mắt phía mũi thấp xuống khi giận, đuôi mắt xệ xuống khi buồn
  const front = -5 + mood.brow * 2.2;
  const back = -5 - mood.brow * 1.6;
  const upper = `M12,${f(back)}C15,${f(top - mood.brow * 0.6)} 23,${f(top + mood.brow * 1.6)} 27.5,${f(front)}`;
  const eye = `${upper}C24,${f(low + 0.8)} 16,${f(low + 1)} 12,${f(back)}Z`;
  const browY = -16.5 - mood.lift * 4 - Math.max(0, open - 1) * 3 + blink * 1.2;
  const px = 21.5 + gaze.x * 3;
  const py = -6.8 + gaze.y * 2.6;
  const corner = 24.5 - mood.mouth * 4.2 + mood.jaw * 4;
  const clip = `eye-${f(top)}-${f(low)}-${f(front)}`.replace(/[^a-z0-9-]/gi, "_");
  const drip = (phase: number) => {
    const k = (time * 0.45 + phase) % 1;
    return <path key={phase} transform={`translate(${f(18 - k * 2)},${f(-2 + k * 34)}) scale(${f(Math.min(1, k * 5))})`} d="M0,-4C2.4,-0.5 2.4,2.6 0,2.8C-2.4,2.6 -2.4,-0.5 0,-4Z" fill="#DDF0F2" opacity={f(1 - k ** 4)} />;
  };
  return (
    <g opacity={f(opacity)}>
      {open > 0.12 ? (
        <>
          <clipPath id={clip}><path d={eye} /></clipPath>
          <path d={eye} fill={LIGHT} />
          <g clipPath={`url(#${clip})`}>
            <circle cx={f(px)} cy={f(py)} r={f(4.1 * (0.5 + mood.pupil * 0.5))} fill="#1A1512" />
            <circle cx={f(px + 1.4)} cy={f(py - 1.5)} r="1" fill="#FFFFFF" />
          </g>
        </>
      ) : (
        <path d={`M12,${f(back)}C16,-2.4 23,-2.4 27.5,${f(front)}`} fill="none" stroke={LIGHT} strokeWidth="1.3" strokeLinecap="round" />
      )}
      <path d={`M9.5,${f(browY - mood.brow * 1.8 + 1.4)}Q18,${f(browY - 2.6)} 29,${f(browY + mood.brow * 4.4)}`} fill="none" stroke={LIGHT} strokeOpacity="0.62" strokeWidth="2.1" strokeLinecap="round" />
      <path d={`M${f(33 - mood.jaw * 3)},${f(24 + mood.jaw * 3)}Q${f(27 - mood.jaw * 3)},${f(24.6 + mood.jaw * 3)} 21,${f(corner)}`} fill="none" stroke={LIGHT} strokeOpacity={mood.jaw > 1.05 ? 0 : 0.55} strokeWidth="1.5" strokeLinecap="round" />
      {mood.tear > 0.3 && <g opacity={f(mood.tear)}>{drip(0)}{drip(0.55)}</g>}
    </g>
  );
};
