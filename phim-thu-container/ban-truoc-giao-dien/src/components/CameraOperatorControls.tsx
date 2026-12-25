import React from "react";
import type { ActorConfig, CameraFocusConfig, CameraForegroundType, CameraOperatorOptions, CameraShakeIntensity, DirectorSceneScript } from "../engine/types";
import { DETAIL_RULES, STRUCTURE_RULES } from "../engine/placementRules";

interface Props {
  scene: DirectorSceneScript;
  value: CameraOperatorOptions;
  /** Kiểu rung đang áp dụng tại đây, để biết có cần ô giờ rung không */
  shake?: CameraShakeIntensity;
  duration: number;
  /** true: hàng gọn trong từng góc máy, ô trống nghĩa là "theo cài đặt chung" */
  perShot?: boolean;
  /** Cột hẹp: hai ô một hàng */
  narrow?: boolean;
  nameOfActor?: (actor: ActorConfig) => string;
  onChange: (patch: CameraOperatorOptions) => void;
}

const FOLLOW = { smooth: "Trễ nhẹ, dừng êm", loose: "Lững lờ, trễ nhiều", locked: "Dính cứng" };
const ROOM = { auto: "Tự động", front: "Trống trước mặt", behind: "Trống sau lưng (bất an)", none: "Nhân vật ở giữa" };
const FOREGROUND: Record<CameraForegroundType, string> = {
  none: "Không có", iron_bars: "Song sắt", door_gap: "Khe cửa", window_frame: "Khung cửa sổ", leaves: "Tán lá", shoulder: "Qua vai người",
  eyelids: "Mí mắt mở ra (tỉnh dậy)", peephole: "Lỗ nhòm cửa", binoculars: "Ống nhòm",
};

export const CameraOperatorControls: React.FC<Props> = ({ scene, value, shake, duration, perShot = false, narrow = false, nameOfActor = (a) => a.id, onChange }) => {
  const box = "bg-black border border-neutral-700 rounded px-2 py-1 text-[11px] text-neutral-200 min-w-0";
  const inherit = perShot ? "Theo cài đặt chung" : null;
  const { foreground, focus } = value;

  const focusOptions = (
    <>
      {scene.actors.map((a) => <option key={a.id} value={a.id}>Nhân vật: {nameOfActor(a)}</option>)}
      {(scene.details ?? []).map((d) => <option key={d.id} value={d.id}>Đạo cụ: {DETAIL_RULES[d.asset_id]?.name ?? d.id}</option>)}
      {[...new Set(scene.environment_items.map((e) => e.asset_id))].map((id) => (
        <option key={id} value={id}>Công trình: {STRUCTURE_RULES[id]?.name ?? id}</option>
      ))}
      <option value="foreground">Tiền cảnh</option>
      <option value="background">Nền xa</option>
      <option value="all">Rõ tất cả</option>
    </>
  );
  const setFocus = (patch: Partial<CameraFocusConfig>) => focus && onChange({ focus: { ...focus, ...patch } });
  const field = (label: string, control: React.ReactNode) => (
    <label className="flex flex-col gap-1 min-w-0">
      <span className="text-[10px] text-neutral-400">{label}</span>
      {control}
    </label>
  );
  const seconds = (current: number | undefined, placeholder: string, set: (v: number | undefined) => void) => (
    <input
      type="number" min={0} max={duration} step={0.1} placeholder={placeholder} value={current ?? ""} className={`${box} font-mono`}
      onChange={(e) => set(e.target.value === "" ? undefined : Math.max(0, Math.min(duration, parseFloat(e.target.value))))}
    />
  );

  return (
    <div className={`grid grid-cols-2 gap-2 ${narrow ? "" : "sm:grid-cols-4"} ${perShot && !narrow ? "w-full pt-2 border-t border-neutral-800" : ""}`}>
      {field("Bám nhân vật", (
        <select className={box} value={value.follow ?? (perShot ? "" : "smooth")} onChange={(e) => onChange({ follow: (e.target.value || undefined) as CameraOperatorOptions["follow"] })}>
          {inherit && <option value="">{inherit}</option>}
          {Object.entries(FOLLOW).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
      ))}
      {field("Khoảng trống", (
        <select className={box} value={value.look_room ?? (perShot ? "" : "auto")} onChange={(e) => onChange({ look_room: (e.target.value || undefined) as CameraOperatorOptions["look_room"] })}>
          {inherit && <option value="">{inherit}</option>}
          {Object.entries(ROOM).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
      ))}
      {field("Đặt máy", (
        <select className={box} value={value.angle ?? (perShot ? "" : "eye")} onChange={(e) => onChange({ angle: (e.target.value || undefined) as CameraOperatorOptions["angle"] })}>
          {inherit && <option value="">{inherit}</option>}
          <option value="eye">Ngang tầm mắt</option>
          <option value="low">Thấp, ngước lên</option>
          <option value="high">Cao, nhìn xuống</option>
        </select>
      ))}
      {field("Quay xuyên qua", (
        <select className={box} value={foreground?.type ?? (perShot ? "" : "none")} onChange={(e) => onChange({ foreground: e.target.value ? { type: e.target.value as CameraForegroundType } : undefined })}>
          {inherit && <option value="">{inherit}</option>}
          {Object.entries(FOREGROUND).map(([k, name]) => <option key={k} value={k}>{name}</option>)}
        </select>
      ))}
      {field("Lấy nét vào", (
        <select className={box} value={focus?.on ?? ""} onChange={(e) => onChange({ focus: e.target.value ? { ...focus, on: e.target.value } : undefined })}>
          <option value="">{inherit ?? "Không dùng nét"}</option>
          {focusOptions}
        </select>
      ))}
      {(foreground?.type === "leaves" || foreground?.type === "shoulder") && field("Tiền cảnh ở bên", (
        <select className={box} value={foreground.side ?? ""} onChange={(e) => onChange({ foreground: { ...foreground, side: (e.target.value || undefined) as "left" | "right" | undefined } })}>
          <option value="">Tự chọn</option>
          <option value="left">Trái</option>
          <option value="right">Phải</option>
        </select>
      ))}
      {foreground?.type === "shoulder" && field("Vai của ai", (
        <select className={box} value={foreground.actor_id ?? ""} onChange={(e) => onChange({ foreground: { ...foreground, actor_id: e.target.value || undefined } })}>
          <option value="">Người lạ</option>
          {scene.actors.map((a) => <option key={a.id} value={a.id}>{nameOfActor(a)}</option>)}
        </select>
      ))}
      {focus && field("Đổi nét sang", (
        <select className={box} value={focus.shift_to ?? ""} onChange={(e) => setFocus({ shift_to: e.target.value || undefined })}>
          <option value="">Không đổi</option>
          {focusOptions}
        </select>
      ))}
      {focus?.shift_to && field("Đổi nét ở giây", seconds(focus.shiftAtSec, "giữa góc máy", (v) => setFocus({ shiftAtSec: v })))}
      {shake && shake !== "none" && (
        <>
          {field("Bắt đầu rung ở giây", seconds(value.shakeAtSec, "đầu góc máy", (v) => onChange({ shakeAtSec: v })))}
          {field("Rung bao nhiêu giây", seconds(value.shakeDurationSec, "tự động", (v) => onChange({ shakeDurationSec: v || undefined })))}
        </>
      )}
    </div>
  );
};
