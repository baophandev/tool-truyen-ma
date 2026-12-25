import React from "react";
import type {
  HeldItemId,
  POVConfig,
  POVHandMode,
  POVHandMotion,
  POVSleeveStyle,
} from "../types";
import { COLOR_PALETTE } from "../constants";
import { HandheldItemRenderer } from "./HandheldItems";

interface POVHandLayerProps {
  config: POVConfig;
  currentTime?: number;
}

export const POV_SLEEVE_CATALOG: { id: POVSleeveStyle; name: string }[] = [
  { id: "modern_casual", name: "Áo khoác / Tay áo hiện đại" },
  { id: "tattered_tunic", name: "Áo tơi / Tay áo sờn rách" },
  { id: "ao_dai_ba_ba", name: "Áo dài / Áo bà ba truyền thống" },
  { id: "doctor_coat", name: "Áo blouse bác sĩ / Bệnh nhân" },
  { id: "shrouded_cloak", name: "Áo choàng pháp sư / Tăm tối" },
  { id: "bare_arm", name: "Cánh tay trần" },
];

export const POV_HAND_MOTION_CATALOG: { id: POVHandMotion; name: string }[] = [
  { id: "steady", name: "Giữ vững (Steady)" },
  { id: "breathing_sway", name: "Nhịp thở tự nhiên (Breathing Sway)" },
  { id: "nervous_tremor", name: "Run rẩy hoảng loạn (Nervous Tremor)" },
  { id: "raising_up", name: "Đưa dần lên trước mắt (Raising Up)" },
];

const SLEEVE_COLORS: Record<POVSleeveStyle, { fill: string; stroke: string; cuff: string }> = {
  bare_arm: { fill: "#18181D", stroke: "#2E2E38", cuff: "#18181D" },
  tattered_tunic: { fill: "#1A1714", stroke: "#3B3128", cuff: "#2D241C" },
  modern_casual: { fill: "#0F172A", stroke: "#334155", cuff: "#1E293B" },
  doctor_coat: { fill: "#CBD5E1", stroke: "#64748B", cuff: "#E2E8F0" },
  ao_dai_ba_ba: { fill: "#1E1B24", stroke: "#475569", cuff: "#334155" },
  shrouded_cloak: { fill: "#070709", stroke: "#27272A", cuff: "#18181B" },
};

function computeMotionOffset(motion: POVHandMotion, timeSec: number) {
  switch (motion) {
    case "breathing_sway":
      return {
        dx: Math.sin(timeSec * 1.4) * 8,
        dy: Math.cos(timeSec * 2.1) * 10,
        rot: Math.sin(timeSec * 1.1) * 1.3,
      };
    case "nervous_tremor":
      return {
        dx: Math.sin(timeSec * 17.3) * 5 + Math.cos(timeSec * 29.1) * 3,
        dy: Math.cos(timeSec * 19.7) * 5 + Math.sin(timeSec * 23.4) * 3,
        rot: Math.sin(timeSec * 21.0) * 1.8,
      };
    case "raising_up": {
      const progress = Math.min(1, Math.max(0, timeSec / 2.5));
      const eased = 1 - Math.pow(1 - progress, 3);
      return {
        dx: Math.sin(timeSec * 1.4) * 4,
        dy: (1 - eased) * 180 + Math.cos(timeSec * 2.0) * 5,
        rot: (1 - eased) * 6,
      };
    }
    case "steady":
    default:
      return { dx: 0, dy: 0, rot: 0 };
  }
}

/**
 * Pure SVG First-Person POV (Góc nhìn thứ nhất) Hand & Handheld Item Layer.
 * Anchored to screen bottom [1920 x 1080] so the viewer looks through the character's eyes.
 */
export const POVHandLayer: React.FC<POVHandLayerProps> = ({ config, currentTime = 0 }) => {
  const handMode: POVHandMode = config.hand_mode || "right_hand";
  const sleeveStyle: POVSleeveStyle = config.sleeve_style || "modern_casual";
  const handMotion: POVHandMotion = config.hand_motion || "breathing_sway";
  const heldItem: HeldItemId = config.held_item || "item_flashlight";
  const aimX = config.aim_x ?? 960;
  const aimY = config.aim_y ?? 450;
  const showBeam = config.show_flashlight_beam !== false;

  const { dx, dy, rot } = computeMotionOffset(handMotion, currentTime);
  const sleeve = SLEEVE_COLORS[sleeveStyle] || SLEEVE_COLORS.modern_casual;
  const skinFill = "#1C191F";
  const skinHighlight = "#3F3A47";

  // Special POV Mode: Driving Car (Tay lái cầm lên vô lăng nhìn qua kính chắn gió)
  if (handMode === "steering_wheel") {
    const steerAngle = Math.sin(currentTime * 1.8) * 6 + rot;
    return (
      <g id="layer-pov-foreground" pointerEvents="none">
        {/* Dual car headlights illuminating the dark road ahead */}
        {showBeam && (
          <g opacity="0.75">
            <polygon points="360,760 60,260 880,260" fill="url(#flashlight-beam-grad)" opacity="0.28" />
            <polygon points="1560,760 1040,260 1860,260" fill="url(#flashlight-beam-grad)" opacity="0.28" />
          </g>
        )}

        {/* Windshield A-pillars framing edges */}
        <polygon points="0,0 130,0 40,860 0,860" fill="#06070A" opacity="0.92" />
        <polygon points="1920,0 1790,0 1880,860 1920,860" fill="#06070A" opacity="0.92" />

        {/* Car Dashboard */}
        <path
          d="M 0 840 Q 960 770 1920 840 L 1920 1080 L 0 1080 Z"
          fill="#090B10"
          stroke="#1E293B"
          strokeWidth="3"
        />
        {/* Glowing instrument cluster */}
        <ellipse cx="960" cy="870" rx="190" ry="70" fill="#05070A" stroke="#1E293B" strokeWidth="3" />
        <circle cx="885" cy="865" r="36" fill="#09131D" stroke="#334155" strokeWidth="2" />
        <circle cx="1035" cy="865" r="36" fill="#09131D" stroke="#334155" strokeWidth="2" />
        <line x1="885" y1="865" x2="868" y2="844" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="1035" y1="865" x2="1055" y2="852" stroke="#EF4444" strokeWidth="2.5" strokeLinecap="round" />

        {/* Steering Wheel + Two Hands Gripping at 9 & 3 o'clock */}
        <g transform={`translate(${960 + dx * 0.4}, ${890 + dy * 0.4}) rotate(${steerAngle.toFixed(2)})`}>
          {/* Steering wheel outer rim */}
          <circle cx="0" cy="0" r="190" fill="none" stroke="#141821" strokeWidth="30" />
          <circle cx="0" cy="0" r="190" fill="none" stroke="#2D3748" strokeWidth="2.5" />
          {/* Steering wheel spokes & center hub */}
          <path d="M -178 -12 L -46 -12 L 46 -12 L 178 -12 L 178 18 L 46 22 L 22 178 L -22 178 L -46 22 L -178 18 Z" fill="#0F131B" stroke="#2D3748" strokeWidth="2" />
          <circle cx="0" cy="4" r="46" fill="#141821" stroke="#334155" strokeWidth="2.5" />

          {/* Left Arm & Hand gripping 9 o'clock */}
          <g>
            <path
              d="M -420 260 L -250 18 C -232 -4, -198 -10, -184 -4 L -174 28 C -196 36, -212 52, -290 260 Z"
              fill={sleeve.fill}
              stroke={sleeve.stroke}
              strokeWidth="3"
            />
            <ellipse cx="-186" cy="4" rx="28" ry="38" fill={skinFill} stroke={skinHighlight} strokeWidth="2.2" />
            <path d="M -204 -18 Q -180 -22 -168 -14 M -204 -4 Q -178 -8 -166 0 M -202 10 Q -178 8 -168 14" fill="none" stroke={skinHighlight} strokeWidth="2" />
          </g>

          {/* Right Arm & Hand gripping 3 o'clock */}
          <g>
            <path
              d="M 420 260 L 250 18 C 232 -4, 198 -10, 184 -4 L 174 28 C 196 36, 212 52, 290 260 Z"
              fill={sleeve.fill}
              stroke={sleeve.stroke}
              strokeWidth="3"
            />
            <ellipse cx="186" cy="4" rx="28" ry="38" fill={skinFill} stroke={skinHighlight} strokeWidth="2.2" />
            <path d="M 204 -18 Q 180 -22 168 -14 M 204 -4 Q 178 -8 166 0 M 202 10 Q 178 8 168 14" fill="none" stroke={skinHighlight} strokeWidth="2" />
          </g>
        </g>
      </g>
    );
  }

  // Palm grip anchor coordinates in 1920x1080 screen space
  const isTwoHands = handMode === "two_hands";
  const isLeft = handMode === "left_hand";
  const gripX = isTwoHands ? 960 : isLeft ? 620 : 1300;
  const gripY = isTwoHands ? 720 : 750;

  return (
    <g id="layer-pov-foreground" pointerEvents="none">
      {/* Volumetric light beam from handheld light sources aiming into the dark scene */}
      {showBeam && (heldItem === "item_flashlight" || heldItem === "item_oil_lamp" || heldItem === "item_storm_lantern") && (
        <g opacity="0.82">
          {heldItem === "item_flashlight" ? (
            <>
              <defs>
                <radialGradient id="pov-flashlight-spot" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="#F8FAFC" stopOpacity="0.45" />
                  <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.18" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0" />
                </radialGradient>
                <linearGradient id="pov-flashlight-cone" x1="0%" y1="100%" x2="0%" y2="0%">
                  <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.38" />
                  <stop offset="65%" stopColor="#BAE6FD" stopOpacity="0.12" />
                  <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0" />
                </linearGradient>
              </defs>
              <polygon
                points={`${gripX + dx - 28},${gripY + dy - 40} ${aimX - 380},${aimY - 260} ${aimX + 380},${aimY + 260} ${gripX + dx + 28},${gripY + dy - 20}`}
                fill="url(#pov-flashlight-cone)"
              />
              <ellipse cx={aimX + dx * 1.4} cy={aimY + dy * 1.4} rx="310" ry="230" fill="url(#pov-flashlight-spot)" />
            </>
          ) : (
            <circle
              cx={gripX + dx}
              cy={gripY + dy - 90}
              r="340"
              fill="url(#lantern-warm-glow)"
              opacity="0.48"
            />
          )}
        </g>
      )}

      {/* Hand + Item Group */}
      <g transform={`translate(${dx}, ${dy}) rotate(${rot}, 960, 1080)`}>
        {/* Forearm(s) & Sleeve(s) */}
        {isTwoHands ? (
          <>
            {/* Left Forearm */}
            <g>
              <path
                d="M 280 1120 L 690 750 L 775 815 L 430 1120 Z"
                fill={sleeve.fill}
                stroke={sleeve.stroke}
                strokeWidth="3"
              />
              {sleeveStyle !== "bare_arm" && (
                <path d="M 665 775 L 750 840 L 775 815 L 690 750 Z" fill={sleeve.cuff} stroke={sleeve.stroke} strokeWidth="2" />
              )}
              {/* Left Hand gripping */}
              <path
                d="M 690 750 C 715 705, 765 685, 800 708 C 818 720, 815 760, 775 815 Z"
                fill={skinFill}
                stroke={skinHighlight}
                strokeWidth="2.2"
              />
            </g>
            {/* Right Forearm */}
            <g>
              <path
                d="M 1640 1120 L 1230 750 L 1145 815 L 1490 1120 Z"
                fill={sleeve.fill}
                stroke={sleeve.stroke}
                strokeWidth="3"
              />
              {sleeveStyle !== "bare_arm" && (
                <path d="M 1255 775 L 1170 840 L 1145 815 L 1230 750 Z" fill={sleeve.cuff} stroke={sleeve.stroke} strokeWidth="2" />
              )}
              {/* Right Hand gripping */}
              <path
                d="M 1230 750 C 1205 705, 1155 685, 1120 708 C 1102 720, 1105 760, 1145 815 Z"
                fill={skinFill}
                stroke={skinHighlight}
                strokeWidth="2.2"
              />
            </g>
          </>
        ) : isLeft ? (
          <g>
            <path
              d="M 220 1120 L 560 760 L 675 815 L 410 1120 Z"
              fill={sleeve.fill}
              stroke={sleeve.stroke}
              strokeWidth="3.5"
            />
            {sleeveStyle !== "bare_arm" && (
              <path d="M 535 788 L 650 842 L 675 815 L 560 760 Z" fill={sleeve.cuff} stroke={sleeve.stroke} strokeWidth="2.5" />
            )}
            <path
              d="M 560 760 C 578 705, 628 690, 668 712 C 696 728, 695 775, 675 815 Z"
              fill={skinFill}
              stroke={skinHighlight}
              strokeWidth="2.5"
            />
          </g>
        ) : (
          <g>
            <path
              d="M 1700 1120 L 1360 760 L 1245 815 L 1510 1120 Z"
              fill={sleeve.fill}
              stroke={sleeve.stroke}
              strokeWidth="3.5"
            />
            {sleeveStyle !== "bare_arm" && (
              <path d="M 1385 788 L 1270 842 L 1245 815 L 1360 760 Z" fill={sleeve.cuff} stroke={sleeve.stroke} strokeWidth="2.5" />
            )}
            <path
              d="M 1360 760 C 1342 705, 1292 690, 1252 712 C 1224 728, 1225 775, 1245 815 Z"
              fill={skinFill}
              stroke={skinHighlight}
              strokeWidth="2.5"
            />
          </g>
        )}

        {/* High-Detail POV Handheld Item */}
        <g transform={`translate(${gripX}, ${gripY})`}>
          {renderPOVItem(heldItem, config.note_text, isTwoHands, currentTime)}
        </g>

        {/* Front Thumb/Fingers wrapping over the held item */}
        {isTwoHands ? (
          <>
            <ellipse cx="792" cy="730" rx="24" ry="14" transform="rotate(-18 792 730)" fill={skinFill} stroke={skinHighlight} strokeWidth="2" />
            <ellipse cx="1128" cy="730" rx="24" ry="14" transform="rotate(18 1128 730)" fill={skinFill} stroke={skinHighlight} strokeWidth="2" />
          </>
        ) : (
          <g transform={`translate(${gripX}, ${gripY})`}>
            <ellipse
              cx={isLeft ? 18 : -18}
              cy="8"
              rx="24"
              ry="14"
              transform={`rotate(${isLeft ? -20 : 20})`}
              fill={skinFill}
              stroke={skinHighlight}
              strokeWidth="2"
            />
            <ellipse
              cx={isLeft ? 22 : -22}
              cy="28"
              rx="20"
              ry="11"
              transform={`rotate(${isLeft ? -10 : 10})`}
              fill={skinFill}
              stroke={skinHighlight}
              strokeWidth="1.8"
            />
          </g>
        )}
      </g>
    </g>
  );
};

/** Chữ trên tờ giấy: chia tối đa ba dòng, cỡ chữ to hết mức mà vẫn nằm trong giấy, vì đây là thứ người xem phải đọc được */
function NoteWriting({ text }: { text: string }) {
  const words = text.trim().slice(0, 60).split(/\s+/);
  const room = Math.max(9, Math.ceil(text.trim().length / 3) + 2);
  const lines: string[] = [];
  for (const w of words) {
    const last = lines[lines.length - 1];
    if (last !== undefined && (last + " " + w).length <= room) lines[lines.length - 1] = last + " " + w;
    else lines.push(w);
  }
  const longest = Math.max(...lines.map((l) => l.length));
  const size = Math.min(84, 300 / (longest * 0.56), 215 / (lines.length * 1.12));
  return (
    <>
      {lines.map((line, i) => (
        <text key={i} x="0" y={2 + (i - (lines.length - 1) / 2) * size * 1.12 + size * 0.34} textAnchor="middle" fill="#1E2F55" fontSize={size} fontWeight="bold" fontFamily="serif">
          {line}
        </text>
      ))}
    </>
  );
}

function renderPOVItem(
  itemId: HeldItemId,
  noteText?: string,
  isTwoHands = false,
  currentTime = 0
) {
  if (!itemId || itemId === "none") return null;

  switch (itemId) {
    case "item_smartphone":
      return (
        <g transform="translate(0, -130)">
          {/* Phone screen glow */}
          <ellipse cx="0" cy="0" rx="140" ry="190" fill="#38BDF8" opacity="0.14" />
          {/* Phone body */}
          <rect x="-86" y="-155" width="172" height="310" rx="22" fill="#090D16" stroke="#334155" strokeWidth="4" />
          {/* Screen */}
          <rect x="-74" y="-138" width="148" height="272" rx="12" fill="#0F172A" stroke="#1E293B" strokeWidth="2" />
          {/* Eerie status bar */}
          <text x="0" y="-102" textAnchor="middle" fill="#94A3B8" fontSize="14" fontFamily="monospace">
            03:17 AM • NO SIGNAL
          </text>
          {/* Red warning / incoming call / text */}
          <rect x="-60" y="-76" width="120" height="84" rx="8" fill="#1E293B" stroke="#7F1D1D" strokeWidth="1.5" />
          <text x="0" y="-44" textAnchor="middle" fill="#EF4444" fontSize="15" fontWeight="bold" fontFamily="sans-serif">
            {noteText ? noteText.slice(0, 18) : "ĐỪNG QUAY LẠI"}
          </text>
          <text x="0" y="-16" textAnchor="middle" fill="#CBD5E1" fontSize="12" fontFamily="monospace">
            {noteText ? noteText.slice(18, 38) : "Nó đang đứng sau lưng"}
          </text>
          {/* Cracked glass lines */}
          <path d="M -72 -60 L -15 -10 L 35 -45 M -15 -10 L 18 75" fill="none" stroke="#94A3B8" strokeWidth="1.2" opacity="0.45" />
        </g>
      );

    case "item_mysterious_note":
      return (
        <g transform={`translate(0, ${isTwoHands ? -95 : -135}) rotate(-2)`}>
          <path
            d="M -175 -130 L 170 -122 L 182 125 L -168 135 Z"
            fill="#D6C6A5"
            stroke="#5C4D3C"
            strokeWidth="3"
          />
          {/* Aged paper stains */}
          <ellipse cx="110" cy="70" rx="46" ry="30" fill="#7F1D1D" opacity="0.28" />
          <circle cx="-120" cy="-75" r="22" fill="#78350F" opacity="0.2" />
          {/* Blood-red handwritten lines */}
          {noteText ? (
            <NoteWriting text={noteText} />
          ) : (
            <>
              <text x="0" y="-58" textAnchor="middle" fill="#7F1D1D" fontSize="22" fontWeight="bold" fontFamily="serif">
                ĐỪNG MỞ CỬA
              </text>
              <text x="0" y="-16" textAnchor="middle" fill="#450A0A" fontSize="17" fontFamily="serif">
                Nửa đêm đừng thắp hương...
              </text>
              <line x1="-115" y1="22" x2="115" y2="24" stroke="#5C4D3C" strokeWidth="2" opacity="0.5" />
              <line x1="-95" y1="54" x2="90" y2="52" stroke="#5C4D3C" strokeWidth="2" opacity="0.45" />
            </>
          )}
          {/* Blood fingerprint */}
          <ellipse cx="125" cy="-82" rx="14" ry="20" fill="#991B1B" opacity="0.72" />
        </g>
      );

    case "item_book":
      return (
        <g transform="translate(0, -80)">
          {/* Left page */}
          <path d="M 0 -120 L -210 -105 L -225 110 L 0 95 Z" fill="#E5DEC9" stroke="#3E2723" strokeWidth="4" />
          {/* Right page */}
          <path d="M 0 -120 L 210 -105 L 225 110 L 0 95 Z" fill="#D8CEB4" stroke="#3E2723" strokeWidth="4" />
          {/* Spine shadow */}
          <line x1="0" y1="-120" x2="0" y2="95" stroke="#1C1917" strokeWidth="5" />
          {/* Text lines */}
          <line x1="-175" y1="-65" x2="-35" y2="-70" stroke="#44403C" strokeWidth="3" opacity="0.65" />
          <line x1="-175" y1="-35" x2="-40" y2="-40" stroke="#44403C" strokeWidth="3" opacity="0.65" />
          <line x1="-175" y1="-5" x2="-55" y2="-10" stroke="#44403C" strokeWidth="3" opacity="0.65" />
          <text x="105" y="-50" textAnchor="middle" fill="#7F1D1D" fontSize="20" fontWeight="bold" fontFamily="serif">
            {noteText ? noteText.slice(0, 16) : "NHẬT KÝ"}
          </text>
          <line x1="35" y1="-15" x2="175" y2="-10" stroke="#44403C" strokeWidth="3" opacity="0.6" />
          <line x1="35" y1="15" x2="165" y2="20" stroke="#44403C" strokeWidth="3" opacity="0.6" />
        </g>
      );

    case "item_flashlight":
      return (
        <g transform="translate(0, -25) rotate(-18)">
          {/* Heavy tactical flashlight barrel */}
          <rect x="-24" y="-65" width="48" height="145" rx="8" fill="#1E293B" stroke="#475569" strokeWidth="3" />
          {/* Flared lens head */}
          <path d="M -36 -110 L 36 -110 L 24 -65 L -24 -65 Z" fill="#0F172A" stroke="#64748B" strokeWidth="3" />
          <ellipse cx="0" cy="-110" rx="34" ry="10" fill="#E0F2FE" opacity="0.92" />
          {/* Power switch */}
          <rect x="-6" y="-20" width="12" height="22" rx="3" fill="#DC2626" />
        </g>
      );

    case "item_yellow_talisman":
      return (
        <g transform="translate(0, -145)">
          <rect x="-46" y="-140" width="92" height="240" rx="4" fill="#FACC15" stroke="#854D0E" strokeWidth="3" />
          <rect x="-36" y="-128" width="72" height="216" fill="none" stroke="#B91C1C" strokeWidth="2" opacity="0.8" />
          <path
            d="M 0 -105 L 0 65 M -22 -75 L 22 -75 M -26 -30 L 26 -30 M -18 15 L 18 15 M -20 -50 L 20 -10"
            fill="none"
            stroke={COLOR_PALETTE.accent_bright_red}
            strokeWidth="5"
            strokeLinecap="round"
          />
        </g>
      );

    case "item_brown_envelope":
      return (
        <g transform={`translate(0, ${isTwoHands ? -40 : -75}) rotate(-2)`}>
          {/* Large damp brown paper envelope sized proportionally to POV hands */}
          <rect x="-195" y="-115" width="390" height="230" rx="6" fill="#5C4028" stroke="#26180D" strokeWidth="4.5" />
          {/* Damp water stains */}
          <ellipse cx="-135" cy="72" rx="48" ry="28" fill="#3B2717" opacity="0.48" />
          <ellipse cx="140" cy="-64" rx="40" ry="24" fill="#3B2717" opacity="0.4" />
          {/* Envelope top flap */}
          <path d="M -195 -115 L 0 12 L 195 -115" fill="#4A331F" stroke="#26180D" strokeWidth="3.5" />
          {/* Purple ink handwriting */}
          <text
            x="0"
            y="45"
            textAnchor="middle"
            fill="#7E22CE"
            fontSize="26"
            fontFamily="Georgia, serif"
            fontStyle="italic"
            fontWeight="bold"
            transform="rotate(-3 0 45)"
            opacity="0.92"
          >
            {noteText ? noteText.slice(0, 28) : "Chân số 7, Tám Thơm..."}
          </text>
          <line x1="-130" y1="68" x2="115" y2="56" stroke="#7E22CE" strokeWidth="2.2" strokeDasharray="10,6" opacity="0.6" />
        </g>
      );

    case "item_oil_lamp": {
      const flicker = 1 + Math.sin(currentTime * 11) * 0.08;
      return (
        <g transform="translate(0, -100) scale(4.6)">
          <HandheldItemRenderer itemId="item_oil_lamp" scale={1} />
          <circle cx="0" cy="-58" r={22 * flicker} fill="#FDE047" opacity="0.22" />
        </g>
      );
    }

    default:
      return (
        <g transform={`translate(0, ${isTwoHands ? -25 : -55}) scale(6.8)`}>
          <HandheldItemRenderer itemId={itemId} scale={1} />
        </g>
      );
  }
}
