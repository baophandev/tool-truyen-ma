import React, { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { GROUND_Y } from "../../engine/constants";
import { AIR_LOWEST_Y } from "../../engine/placementRules";
import { seconds } from "./edits";
import { button } from "./ui";
import { TO_POSE, type Stop, type StopKey } from "./walk";

/** Đổi chỗ trong cảnh sang điểm ảnh trên khung hình: ngang = x * scale + left, dọc = y * scale + top */
interface View { scale: number; left: number; top: number }

const viewOf = (stage: HTMLElement): View | null => {
  const world = stage.querySelector<SVGGElement>("#layer-2-ground-world");
  const m = world?.getScreenCTM();
  const frame = stage.getBoundingClientRect();
  return m ? { scale: m.a, left: m.e - frame.left, top: m.f - frame.top } : null;
};

interface Props {
  stage: React.RefObject<HTMLDivElement | null>;
  name: string;
  route: Stop[];
  duration: number;
  /** Điểm đang chọn, để thanh trên nói về đúng chặng đó */
  active?: StopKey;
  /** Đang chờ chỉ chỗ tới: chỗ người đang đứng lúc bắt đầu đi, và đích là điểm thứ mấy */
  placing?: { fromX: number; step: number };
  onPlace: (x: number) => void;
  onCancel: () => void;
  /** Người bay thì các điểm kéo được cả lên xuống */
  flying?: boolean;
  onMove: (key: StopKey, x: number, y: number) => void;
  onWatch: (stop: Stop) => void;
  /** Bấm vào một điểm mà không kéo: chọn tư thế ở điểm đó */
  onPose?: (key: StopKey) => void;
  posePicture?: (pose: string) => React.ReactNode;
  /** Bấm vào hình ở giữa đường: chọn dáng lúc đi tới điểm đó */
  onTravel?: (key: StopKey) => void;
  travelPicture?: (id: string) => React.ReactNode;
}

/** Đường đi vẽ đè lên hình: các điểm A, B, C kéo được bất cứ lúc nào, và lớp hứng cú bấm lúc chỉ chỗ tới */
export const RouteLayer: React.FC<Props> = ({ stage, name, route, duration, flying, active, placing, onPlace, onCancel, onMove, onWatch, onPose, posePicture, onTravel, travelPicture }) => {
  const [view, setView] = useState<View | null>(null);
  const [drag, setDrag] = useState<{ key: StopKey; x: number; y: number } | null>(null);
  const [aim, setAim] = useState<number | null>(null);
  useEffect(() => {
    let raf = 0;
    const follow = () => {
      raf = requestAnimationFrame(follow);
      const next = stage.current && viewOf(stage.current);
      setView((old) => (old && next && Math.abs(old.scale - next.scale) < 0.001 && Math.abs(old.left - next.left) < 0.3 && Math.abs(old.top - next.top) < 0.3 ? old : next));
    };
    follow();
    return () => cancelAnimationFrame(raf);
  }, [stage]);
  if (!view) return null;

  const px = (x: number) => x * view.scale + view.left;
  const py = (y: number) => y * view.scale + view.top;
  const xAt = (clientX: number) => Math.max(80, Math.min(1840, (clientX - stage.current!.getBoundingClientRect().left - view.left) / view.scale));
  const yAt = (clientY: number) => (clientY - stage.current!.getBoundingClientRect().top - view.top) / view.scale;
  const stops = route.map((s) => (drag?.key === s.key ? { ...s, x: drag.x, y: drag.y } : s));
  const pin = "absolute z-40 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full border-2 border-white text-onpick font-bold text-base flex items-center justify-center shadow-lg";
  const card = "absolute z-40 -translate-x-1/2 w-14 p-0 rounded-md overflow-hidden border-2 bg-panel text-ink text-[11px] leading-4 text-center pointer-events-auto cursor-pointer shadow-lg hover:border-white";
  const letter = (i: number) => String.fromCharCode(65 + i);

  const grab = (e: React.PointerEvent<HTMLButtonElement>, stop: Stop) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    const off = xAt(e.clientX) - stop.x;
    const offY = yAt(e.clientY) - stop.y;
    const x0 = e.clientX;
    const y0 = e.clientY;
    let x: number | null = null;
    let y = stop.y;
    const move = (ev: PointerEvent) => {
      if (x === null && Math.hypot(ev.clientX - x0, flying ? ev.clientY - y0 : 0) < 4) return;
      x = Math.max(80, Math.min(1840, xAt(ev.clientX) - off));
      if (flying) y = Math.max(140, Math.min(AIR_LOWEST_Y, yAt(ev.clientY) - offY));
      setDrag({ key: stop.key, x, y });
    };
    const stopDrag = (ev: PointerEvent) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", stopDrag);
      el.removeEventListener("pointercancel", stopDrag);
      setDrag(null);
      if (ev.type !== "pointerup") return;
      if (x === null) onPose?.(stop.key);
      else onMove(stop.key, x, y);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", stopDrag);
    el.addEventListener("pointercancel", stopDrag);
  };

  const line = (x1: number, y1: number, x2: number, y2: number, key: React.Key) => (
    <g key={key} strokeLinecap="round">
      <line x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke="#06121c" strokeOpacity={0.7} strokeWidth={7} />
      <line x1={px(x1)} y1={py(y1)} x2={px(x2)} y2={py(y2)} stroke="var(--color-pick)" strokeWidth={3} strokeDasharray="2 9" />
    </g>
  );
  const bar = "absolute z-50 top-2 left-1/2 -translate-x-1/2 max-w-[94%] flex items-center gap-2.5 rounded-lg bg-panel border border-edge pl-3 pr-1.5 py-1.5 text-sm text-ink shadow-lg whitespace-nowrap";

  if (placing) {
    const shown = aim ?? placing.fromX;
    return (
      <div
        className="absolute inset-0 z-40 overflow-hidden cursor-crosshair touch-none"
        onPointerDown={(e) => { e.stopPropagation(); setAim(xAt(e.clientX)); }} onPointerMove={(e) => setAim(xAt(e.clientX))} onPointerUp={(e) => e.button === 0 && onPlace(xAt(e.clientX))}
      >
        <svg className="absolute inset-0 w-full h-full pointer-events-none">{line(placing.fromX, GROUND_Y, shown, GROUND_Y, "aim")}</svg>
        <span className={`${pin} bg-warn pointer-events-none`} style={{ left: px(placing.fromX), top: py(GROUND_Y) }}>{letter(Math.max(0, placing.step - 1))}</span>
        {aim !== null && <span className={`${pin} bg-pick pointer-events-none`} style={{ left: px(aim), top: py(GROUND_Y) }}>{letter(Math.max(1, placing.step))}</span>}
        <div className={bar} role="status" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          Bấm vào chỗ muốn {name} đi tới
          <button type="button" className={button} onClick={onCancel}>Thôi</button>
        </div>
      </div>
    );
  }
  if (stops.length < 2) return null;
  const at = Math.max(1, stops.findIndex((s) => s.key === active));
  const told = active === undefined || active === "start" ? stops[stops.length - 1] : stops[at];
  return (
    <div className="absolute inset-0 z-40 overflow-hidden pointer-events-none">
      <svg className="absolute inset-0 w-full h-full">{stops.slice(1).map((s, i) => line(stops[i].x, stops[i].y, s.x, s.y, i))}</svg>
      {onPose && posePicture && stops.map((s, i) => (
        <button
          key={`pose-${s.key}`} type="button" aria-label={`Tư thế ở điểm ${letter(i)}`} title={`Chọn tư thế ở điểm ${letter(i)}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onPose(s.key)}
          className={`${card} ${i ? "border-pick" : "border-warn"}`} style={{ left: px(s.x), top: py(s.y) + 22 }}
        >
          <span key={s.pose} className="block h-11">{posePicture(s.pose)}</span>{i ? `Tới ${letter(i)}` : "Lúc đầu"}
        </button>
      ))}
      {onTravel && travelPicture && stops.slice(1).map((s, i) => s.travel && (
        <button
          key={`travel-${s.key}`} type="button" aria-label={`Dáng lúc đi từ ${letter(i)} tới ${letter(i + 1)}`} title={`Chọn dáng lúc đi từ ${letter(i)} tới ${letter(i + 1)}`} onPointerDown={(e) => e.stopPropagation()} onClick={() => onTravel(s.key)}
          className={`${card} border-white/70`} style={{ left: px((stops[i].x + s.x) / 2), top: py(s.y) + (Math.abs(px(s.x) - px(stops[i].x)) < 124 ? 92 : 22) }}
        >
          <span key={s.travel} className="block h-11">{travelPicture(s.travel)}</span>Lúc đi
        </button>
      ))}
      {stops.map((s, i) => (
        <button
          key={s.key} type="button" aria-label={i ? `Điểm ${letter(i)}, chỗ tới` : "Điểm A, chỗ đứng đầu cảnh"} title={`Kéo để đổi ${i ? "chỗ tới" : "chỗ đứng đầu cảnh"}${onPose ? ", bấm để chọn tư thế" : ", kéo lên xuống được"}`}
          onPointerDown={(e) => grab(e, s)} onClick={(e) => e.detail === 0 && onPose?.(s.key)}
          className={`${pin} pointer-events-auto touch-none ${flying ? "cursor-move" : "cursor-ew-resize"} ${i ? "bg-pick" : "bg-warn"}`} style={{ left: px(s.x), top: py(s.y) }}
        >
          {letter(i)}
        </button>
      ))}
      <div className={`${bar} pointer-events-auto`} onPointerDown={(e) => e.stopPropagation()}>
        {name} {flying ? "bay" : "đi"} từ {seconds(told.from).replace(" giây", "")} đến {seconds(Math.min(duration, told.to))}
        {told.to > duration + 0.05
          ? <span className="text-warn font-semibold">Hết cảnh mà chưa tới nơi</span>
          : told.pose !== stops[stops.indexOf(told) - 1].pose && told.to > duration - TO_POSE / 2 && <span className="text-warn font-semibold">Vừa tới là hết cảnh, chưa kịp đổi tư thế</span>}
        <button type="button" className={button} onClick={() => onWatch(told)}><Play className="w-4 h-4" />Xem đoạn {flying ? "bay" : "đi"}</button>
      </div>
    </div>
  );
};
