import { missingOutside } from "./outside";
import type { DirectorSceneScript } from "./types";
import { longestMusic, MUSIC_NAMES } from "./soundDirect";
import { unseenIn } from "./visible";

export interface RetentionIssue {
  severity: "high" | "medium" | "tip";
  sceneIndex?: number;
  title: string;
  suggestion: string;
}

export interface RetentionAuditReport {
  score: number;
  totalDurationSec: number;
  issues: RetentionIssue[];
  stats: {
    staticLongScenes: number;
    silentScenes: number;
    hasStrongHook: boolean;
    uniqueShotsCount: number;
  };
}

/**
 * Quét toàn bộ danh sách cảnh để phát hiện các điểm dễ gây tụt Retention trên YouTube.
 */
export function auditYouTubeRetention(scenes: DirectorSceneScript[]): RetentionAuditReport {
  if (!scenes || scenes.length === 0) {
    return {
      score: 0,
      totalDurationSec: 0,
      issues: [{ severity: "high", title: "Chưa có phân cảnh nào", suggestion: "Hãy tạo ít nhất 1 phân cảnh trước khi kiểm tra." }],
      stats: { staticLongScenes: 0, silentScenes: 0, hasStrongHook: false, uniqueShotsCount: 0 },
    };
  }

  const issues: RetentionIssue[] = [];
  let penalty = 0;

  const totalDurationSec = scenes.reduce((sum, s) => sum + (s.duration_sec || 6), 0);

  // 1. Kiểm tra Hook 15 giây đầu
  let first15sHasMotionOrSfx = false;
  let elapsed = 0;
  for (const s of scenes) {
    if (elapsed >= 15) break;
    const hasCamMotion =
      (s.camera?.keyframes && s.camera.keyframes.length > 1) ||
      (s.camera?.motion && s.camera.motion.type !== "static");
    const hasActorMotion = Boolean(s.events?.length) || s.actors?.some((a) => Boolean(a.motion) || Boolean(a.actions?.length));
    const hasSfx = (s.audio?.sfx?.length || 0) > 0;
    const hasShake = s.camera?.shake && s.camera.shake !== "none";
    if (s.footage?.kind === "video" || hasCamMotion || hasActorMotion || hasSfx || hasShake) {
      first15sHasMotionOrSfx = true;
    }
    elapsed += s.duration_sec || 6;
  }

  if (!first15sHasMotionOrSfx) {
    penalty += 15;
    issues.push({
      severity: "high",
      sceneIndex: 0,
      title: "15 giây đầu (Hook) hơi tĩnh",
      suggestion: "Người xem YouTube thường thoát trong 15s đầu nếu cảnh đứng yên. Hãy thêm chuyển động camera (push_in), âm thanh SFX hoặc chi tiết gợi tò mò ở Cảnh 1.",
    });
  }

  // 2. Quét từng cảnh
  let staticLongScenes = 0;
  let silentScenes = 0;
  const uniqueShots = new Set<string>();
  let consecutiveSameShot = 1;
  let prevShot: string = scenes[0]?.camera?.shot || "wide";
  if (!scenes[0]?.footage) uniqueShots.add(prevShot);

  scenes.forEach((s, idx) => {
    // Video, ảnh của người dùng không có góc máy hay nhân vật để chấm
    if (s.footage) {
      consecutiveSameShot = 0;
      prevShot = "";
      return;
    }
    const dur = s.duration_sec || 6;
    const shot = s.camera?.shot || "wide";
    uniqueShots.add(shot);

    if (idx > 0) {
      if (shot === prevShot) {
        consecutiveSameShot += 1;
        if (consecutiveSameShot === 3) {
          penalty += 7;
          issues.push({
            severity: "medium",
            sceneIndex: idx,
            title: `Lặp góc máy "${shot}" liên tiếp (Cảnh ${idx - 1}–${idx + 1})`,
            suggestion: "Đổi sang góc close_up, medium hoặc dutch_tilt ở một cảnh xen kẽ để tạo nhịp điện ảnh và tránh nhàm mắt.",
          });
        }
      } else {
        consecutiveSameShot = 1;
      }
      prevShot = shot;
    }

    const hasCamMotion =
      (s.camera?.keyframes && s.camera.keyframes.length > 1) ||
      (s.camera?.motion && s.camera.motion.type !== "static");
    const hasActorMotion = Boolean(s.events?.length) || s.actors?.some((a) => Boolean(a.motion) || Boolean(a.actions?.length));
    const hasSfx = (s.audio?.sfx?.length || 0) > 0;
    const hasDialogue = Boolean(s.dialogue && s.dialogue.trim().length > 0);

    if (dur >= 9 && !hasCamMotion && !hasActorMotion && !hasSfx) {
      staticLongScenes += 1;
      penalty += 8;
      issues.push({
        severity: "medium",
        sceneIndex: idx,
        title: `Cảnh ${idx + 1} dài ${dur}s nhưng đứng yên hoàn toàn`,
        suggestion: "Thêm camera push_in/pan nhẹ hoặc 1 cue SFX để giữ nhịp căng thẳng trong suốt thời lượng cảnh.",
      });
    }

    // Phim khác tranh ở chỗ này: người phải làm gì đó, và máy phải đổi góc
    const people = (s.actors ?? []).filter((a) => a.idle !== "still");
    if (dur >= 6 && people.length > 0 && !people.some((a) => a.motion || a.actions?.length)) {
      penalty += 5;
      issues.push({
        severity: "medium",
        sceneIndex: idx,
        title: `Cảnh ${idx + 1} (${dur}s): nhân vật không được giao việc gì`,
        suggestion: "Mở tab Nhân vật, thêm 2 đến 4 động tác khớp với lời kể (gõ phím, ngoảnh lại, đứng dậy, bước tới cửa).",
      });
    }
    if (dur >= 8 && (s.camera?.keyframes?.length ?? 0) < 2) {
      penalty += 4;
      issues.push({
        severity: "medium",
        sceneIndex: idx,
        title: `Cảnh ${idx + 1} dài ${dur}s mà chỉ có một góc máy`,
        suggestion: "Cắt thêm 1 đến 2 góc: cận món đồ đang được nhắc tới, rồi cận phản ứng của nhân vật.",
      });
    }

    if (dur > 6 && !hasDialogue && !hasSfx) {
      silentScenes += 1;
      penalty += 6;
      issues.push({
        severity: "tip",
        sceneIndex: idx,
        title: `Cảnh ${idx + 1} (${dur}s) không có thoại và không có SFX`,
        suggestion: "Nếu là cảnh im lặng lấy không khí, hãy cân nhắc thêm tiếng bước chân, tiếng gió hoặc rút ngắn xuống 3–4s.",
      });
    }
  });

  // Chuỗi cảnh không có bóng người
  let empty = 0;
  scenes.forEach((s, idx) => {
    empty = !s.footage && (s.actors?.length ?? 0) === 0 && s.perspective !== "pov_handheld" && !(s.tabletop_config?.edge_hands && s.tabletop_config.edge_hands !== "none") ? empty + 1 : 0;
    if (empty === 3) {
      penalty += 5;
      issues.push({
        severity: "medium",
        sceneIndex: idx,
        title: `Ba cảnh liền không có người (Cảnh ${idx - 1}–${idx + 1})`,
        suggestion: "Chèn lại nhân vật đang nhìn hoặc đang chạm vào những món đó, để người xem còn có ai mà theo dõi.",
      });
    }
  });

  // Thứ đang được kể mà hình không cho thấy
  let hiddenThings = 0;
  scenes.forEach((s, idx) => {
    for (const u of unseenIn(s)) {
      if (++hiddenThings <= 6) penalty += 4;
      issues.push({
        severity: "high",
        sceneIndex: idx,
        title: `Cảnh ${idx + 1}: kể tới "${u.words}" mà hình không cho thấy`,
        suggestion: u.why === "covered" ? "Có người đứng che mất. Thêm một góc cận đúng lúc đó, hoặc dời người sang bên." : "Thêm một góc máy quay vào nó đúng lúc lời kể nhắc tới.",
      });
    }
  });

  // Mấy giây đầu chỉ có phòng trống
  let firstBeat = 0;
  for (const s of scenes) {
    const dur = s.duration_sec || 6;
    if (s.footage || s.outside) break;
    const beats = [...(s.actors.some((a) => !a.opacity || a.opacity > 0) ? [0] : []), ...(s.events ?? []).map((e) => e.atSec), ...(s.audio?.sfx ?? []).map((c) => c.atTimeSec)];
    if (beats.length) { firstBeat += Math.min(...beats); break; }
    firstBeat += dur;
  }
  if (firstBeat > 5) {
    penalty += 10;
    issues.push({
      severity: "high",
      sceneIndex: 0,
      title: `${Math.round(firstBeat)} giây đầu chưa có người và chưa có chuyện gì xảy ra`,
      suggestion: missingOutside(scenes).some((m) => m.index === 0 && m.shot)
        ? "Cho xem nơi đó từ bên ngoài (nút có sẵn ở mục Cần xem lại), hoặc dựng một intro lấy khoảnh khắc gay cấn nhất đặt lên đầu phim."
        : "Dựng một intro lấy khoảnh khắc gay cấn nhất đặt lên đầu phim, hoặc cho nhân vật có mặt ngay từ câu đầu.",
    });
  }

  // Tiếng: một bản nhạc từ đầu tới cuối thì cao trào không nổi lên được
  const music = scenes.map((s) => s.audio?.music ?? "none").filter((m) => m !== "none");
  if (scenes.length >= 5 && music.length && new Set(music).size === 1) {
    penalty += 5;
    issues.push({ severity: "medium", title: "Cả phim chỉ có một bản nhạc", suggestion: "Đổi nhạc ở cảnh phát hiện ra chuyện và ở cảnh kết để người xem cảm được lúc căng, lúc lắng." });
  }
  // Phim dài nhiều bản nhạc mà có một bản kéo quá lâu thì tai cũng quen, hết thấy căng
  const longest = longestMusic(scenes);
  if (longest && longest.seconds > 240 && new Set(music).size > 1) {
    penalty += 4;
    issues.push({
      severity: "medium", sceneIndex: longest.from,
      title: `Nhạc "${MUSIC_NAMES[longest.music]}" chạy liền ${Math.round(longest.seconds / 60)} phút (Cảnh ${longest.from + 1}–${longest.to + 1})`,
      suggestion: "Đổi nhạc ở chỗ truyện chuyển hướng, hoặc để một cảnh im nhạc. Nút Để công cụ sửa hết ở mục Cần xem lại làm được việc này.",
    });
  }
  const noises = scenes.reduce((n, s) => n + (s.audio?.sfx?.length ?? 0), 0);
  if (totalDurationSec >= 60 && noises < totalDurationSec / 45) {
    penalty += 4;
    issues.push({ severity: "tip", title: `Cả phim chỉ có ${noises} tiếng động`, suggestion: "Thêm tiếng cửa, tiếng bước chân, tiếng sấm ở chỗ lời kể có nhắc. Tiếng động đúng lúc làm hình sống hơn." });
  }

  // Một căn phòng từ đầu tới cuối
  const rooms = new Map<string, number>();
  scenes.forEach((s) => { if (s.place && !s.footage) rooms.set(s.place, (rooms.get(s.place) ?? 0) + (s.outside ? 0.5 : 1)); });
  const most = Math.max(0, ...rooms.values());
  if (scenes.length >= 8 && most / scenes.length > 0.75) {
    penalty += 4;
    issues.push({ severity: "tip", title: `${Math.round((most / scenes.length) * 100)}% số cảnh ở cùng một nơi`, suggestion: "Nhìn mãi một căn phòng dễ chán. Xen cảnh ngoài nhà, hành lang, hoặc hình nhân vật nhớ lại chuyện cũ." });
  }

  // 3. Kiểm tra chuyển cảnh / Chapter Card cho phim dài
  if (scenes.length >= 6 && !scenes.some((s) => Boolean(s.chapterTitle))) {
    issues.push({
      severity: "tip",
      title: "Chưa đặt Thẻ Hồi (Chapter Title Card)",
      suggestion: "Với video nhiều phân cảnh, đặt thêm chapterTitle ở các mốc chuyển biến chính giúp người xem theo dõi mạch truyện dễ hơn.",
    });
  }

  const score = Math.max(15, Math.min(100, 100 - penalty));
  return {
    score,
    totalDurationSec,
    issues,
    stats: {
      staticLongScenes,
      silentScenes,
      hasStrongHook: first15sHasMotionOrSfx,
      uniqueShotsCount: uniqueShots.size,
    },
  };
}
