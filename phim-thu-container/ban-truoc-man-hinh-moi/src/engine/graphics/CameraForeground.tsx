import React, { useMemo } from "react";
import type { ActorConfig } from "../types";
import type { EvaluatedForeground } from "../cameraUtils";
import { CANVAS_HEIGHT, CANVAS_WIDTH } from "../constants";
import { blob, seededRandom } from "../silhouette/geometry";
import { SilhouetteCharacter } from "../silhouette/SilhouetteCharacter";
import { BODY_PROFILES } from "../silhouette/skeleton";

/**
 * TIỀN CẢNH SÁT ỐNG KÍNH: máy nhìn xuyên qua song sắt, khe cửa, khung cửa sổ, tán lá hoặc vai người.
 * Vẽ theo toạ độ màn hình 1920x1080 (không nằm trong lớp cảnh), chừa rộng ra ngoài mép để máy rung hay trôi không lộ rìa.
 */
const NEAR = "#04070A";
const TOP = -300;
const BOTTOM = CANVAS_HEIGHT + 300;
const BAR_STEP = 560;

const Bars: React.FC<{ f: EvaluatedForeground }> = ({ f }) => {
  // Nhân vật luôn bắt đầu ở giữa hai song
  const step = BAR_STEP * f.scale;
  const first = f.subjectX + step / 2 + f.shiftX;
  const from = ((first % step) + step) % step - step * 2;
  const w = 62 * f.scale;
  const count = Math.ceil((CANVAS_WIDTH + step * 4) / step);
  let d = `M-400,${120 + f.shiftY}H${CANVAS_WIDTH + 400}v${30 * f.scale}H-400Z`;
  for (let i = 0; i < count; i++) d += `M${(from + i * step - w / 2).toFixed(1)},${TOP}h${w.toFixed(1)}V${BOTTOM}h${(-w).toFixed(1)}Z`;
  return <path d={d} fill={NEAR} />;
};

const DoorGap: React.FC<{ f: EvaluatedForeground }> = ({ f }) => {
  const mid = CANVAS_WIDTH / 2 + (f.subjectX - CANVAS_WIDTH / 2) * 0.55 + f.shiftX;
  const half = 400 * f.scale;
  return (
    <>
      <path fill={NEAR} d={`M-900,${TOP}H${mid - half}L${mid - half + 26},${BOTTOM}H-900ZM${CANVAS_WIDTH + 900},${TOP}H${mid + half}V${BOTTOM}H${CANVAS_WIDTH + 900}Z`} />
      {/* Cạnh cánh cửa hắt chút sáng từ trong phòng ra */}
      <path fill="none" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="7" d={`M${mid - half},${TOP}L${mid - half + 26},${BOTTOM}`} />
    </>
  );
};

const WindowFrame: React.FC<{ f: EvaluatedForeground }> = ({ f }) => {
  const cx = CANVAS_WIDTH / 2;
  // Thanh đứng nằm lệch về phía trống, không cắt ngang nhân vật
  const post = f.subjectX <= cx ? 430 : -430;
  return (
    <g transform={`translate(${cx + f.shiftX},${CANVAS_HEIGHT / 2 + f.shiftY}) scale(${f.scale})`}>
      <path fill={NEAR} fillRule="evenodd" d={`M-2400,-1600H2400V1600H-2400ZM-800,-440V430H${post - 24}V-440ZM${post + 24},-440V430H800V-440Z`} />
      <path fill={NEAR} d="M-820,-190H820V-160H-820ZM-900,420H900V470H-900Z" />
    </g>
  );
};

const LEAF = "M0,0C22,-34 78,-46 150,-14C96,26 34,30 0,0Z";

const Leaves: React.FC<{ f: EvaluatedForeground; time: number }> = ({ f, time }) => {
  const clusters = useMemo(() => {
    const r = seededRandom("camera-leaves");
    const twig = (x: number, y: number, deg: number, n: number, size: number) => ({
      x, y, deg, swing: 0.6 + r() * 0.9, phase: r() * 6,
      leaves: Array.from({ length: n }, (_, i) => ({ at: 40 + i * 58 * size, deg: (i % 2 ? 1 : -1) * (28 + r() * 34), k: size * (0.8 + r() * 0.5) })),
    });
    return [
      twig(-60, 40, 34, 8, 1.5), twig(-80, 330, 8, 6, 1.6), twig(180, -80, 62, 6, 1.4), twig(-90, 640, -16, 6, 1.5),
      twig(560, -90, 74, 4, 1.2), twig(-60, 1010, -38, 7, 1.5),
    ];
  }, []);
  // Mặc định nằm sau lưng nhân vật: không che hướng nhìn, và cho cảm giác có ai đang nấp dõi theo
  // Nhân vật đứng sát mép thì lá đổi sang bên kia, nếu không sẽ phủ lên người
  const nearEdge = Math.abs(f.subjectX - CANVAS_WIDTH / 2) > 280;
  const side = f.config.side ?? (f.subjectX > CANVAS_WIDTH / 2 !== nearEdge ? "right" : "left");
  // Lá được trôi ra ngoài khung thoải mái, nhưng chỉ lấn vào trong một chút
  const shiftX = side === "left" ? Math.min(f.shiftX, 50) : Math.max(f.shiftX, -50);
  const mirror = side === "right" ? `translate(${CANVAS_WIDTH},0) scale(-1,1)` : undefined;
  return (
    <g transform={`translate(${shiftX},${f.shiftY})`}>
      <g transform={mirror} fill={NEAR}>
        <path d={blob([[-300, -200], [330, -200], [250, -40], [110, 60], [60, 220], [30, 480], [50, 760], [10, 1300], [-300, 1300]])} />
        {clusters.map((c, i) => (
          <g key={i} transform={`translate(${c.x},${c.y}) rotate(${(c.deg + Math.sin(time * c.swing + c.phase) * 2.4).toFixed(2)}) scale(${f.scale})`}>
            <path d={`M0,-7L${c.leaves[c.leaves.length - 1].at + 60},-2V2L0,7Z`} />
            {c.leaves.map((l, j) => (
              <path key={j} d={LEAF} transform={`translate(${l.at.toFixed(0)},0) rotate(${l.deg.toFixed(0)}) scale(${l.k.toFixed(2)})`} />
            ))}
          </g>
        ))}
      </g>
    </g>
  );
};

const STRANGER: ActorConfig = {
  id: "vai", base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: "right", slot: "center",
};

const Shoulder: React.FC<{ f: EvaluatedForeground; actors: ActorConfig[]; time: number }> = ({ f, actors, time }) => {
  const actor = actors.find((a) => a.id === f.config.actor_id) ?? STRANGER;
  const side = f.config.side ?? (f.subjectX > CANVAS_WIDTH / 2 ? "left" : "right");
  const scale = 5.2 * f.scale;
  const height = 262 * (BODY_PROFILES[actor.base]?.stature ?? 1);
  // Đỉnh đầu ở khoảng 1/3 khung từ trên xuống, thân tràn ra khỏi mép dưới
  const x = side === "right" ? 1600 : 320;
  return (
    <g transform={`translate(${x + f.shiftX},${330 + height * scale + f.shiftY + Math.sin(time * 1.5) * 3}) scale(${scale})`}>
      <SilhouetteCharacter
        actor={{ ...actor, view: "back", pose: "pose_standing", scale: 1, opacity: 1, heldItem: "none", motion: undefined }}
        state={{ pose: "pose_standing", facing: side === "right" ? "left" : "right" }}
        time={time}
      />
    </g>
  );
};

const FULL = `M-900,-900H${CANVAS_WIDTH + 900}V${CANVAS_HEIGHT + 900}H-900Z`;

/** Mí mắt của chính người đang nhìn: nặng nề mở ra, sụp xuống một lần rồi mở hẳn */
export const Eyelids: React.FC<{ closed: number }> = ({ closed }) => {
  const half = (1 - Math.max(0, Math.min(1, closed))) * 900;
  const cx = CANVAS_WIDTH / 2;
  const cy = CANVAS_HEIGHT / 2;
  return half > 890 ? null : <path fill={NEAR} fillRule="evenodd" d={`${FULL}M${cx - 1300},${cy}Q${cx},${cy - half * 2} ${cx + 1300},${cy}Q${cx},${cy + half * 2} ${cx - 1300},${cy}Z`} />;
};
const wakeUp = (age: number) => {
  const k = age < 0.7 ? 0.42 * Math.sin((Math.min(age, 0.7) / 0.7) * Math.PI) : Math.min(1, (age - 0.7) / 0.9) ** 1.6;
  return 1 - k;
};

const Scope: React.FC<{ holes: number[]; r: number; f: EvaluatedForeground }> = ({ holes, r, f }) => (
  <>
    <mask id="cam-scope">
      <path d={FULL} fill="#FFFFFF" />
      {holes.map((x) => <circle key={x} cx={CANVAS_WIDTH / 2 + x + f.shiftX * 0.3} cy={CANVAS_HEIGHT / 2 + f.shiftY * 0.3} r={r} fill="#000000" />)}
    </mask>
    <path d={FULL} fill={NEAR} mask="url(#cam-scope)" />
  </>
);

export const CameraForeground: React.FC<{ foregrounds: EvaluatedForeground[]; actors: ActorConfig[]; time: number; blurPx: number }> = ({
  foregrounds, actors, time, blurPx,
}) => (
  <g id="camera-foreground" pointerEvents="none">
    <defs>
      <filter id="cam-near-blur" filterUnits="userSpaceOnUse" x="-120" y="-120" width={CANVAS_WIDTH + 240} height={CANVAS_HEIGHT + 240}>
        <feGaussianBlur stdDeviation={blurPx.toFixed(1)} />
      </filter>
    </defs>
    {foregrounds.map((f) => (
      <g key={f.config.type} opacity={f.opacity} filter="url(#cam-near-blur)">
        {f.config.type === "iron_bars" && <Bars f={f} />}
        {f.config.type === "door_gap" && <DoorGap f={f} />}
        {f.config.type === "window_frame" && <WindowFrame f={f} />}
        {f.config.type === "leaves" && <Leaves f={f} time={time} />}
        {f.config.type === "eyelids" && <Eyelids closed={wakeUp(f.age)} />}
        {f.config.type === "peephole" && <Scope holes={[0]} r={440} f={f} />}
        {f.config.type === "binoculars" && <Scope holes={[-330, 330]} r={450} f={f} />}
        {f.config.type === "shoulder" && <Shoulder f={f} actors={actors} time={time} />}
      </g>
    ))}
  </g>
);
