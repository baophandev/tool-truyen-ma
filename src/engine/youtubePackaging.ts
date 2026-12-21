import type { DirectorSceneScript } from "./types";

export interface YouTubeChapter {
  timecode: string;
  startSec: number;
  label: string;
}

export interface YouTubePackagingResult {
  suggestedTitles: string[];
  chapters: YouTubeChapter[];
  chaptersText: string;
  description: string;
  tags: string;
}

export function formatYouTubeTimecode(totalSeconds: number): string {
  const sec = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(sec / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  const rem = sec % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(rem).padStart(2, "0")}`;
}

/**
 * Tự động tạo Bộ Đóng Gói YouTube (Tiêu đề CTR, Timestamps Chapters, Mô tả chuẩn SEO & Tags).
 */
export function generateYouTubePackaging(
  scenes: DirectorSceneScript[],
  projectTitle?: string
): YouTubePackagingResult {
  const chapters: YouTubeChapter[] = [];
  let cursor = 0;

  scenes.forEach((s, idx) => {
    const cleanTitle =
      s.chapterTitle?.trim() ||
      s.title?.trim() ||
      `Phân cảnh ${idx + 1}`;

    // Luôn có mốc 00:00 đầu tiên, và ưu tiên đưa các cảnh có chapterTitle hoặc cách nhau hợp lý
    if (idx === 0 || s.chapterTitle?.trim() || scenes.length <= 15 || idx % 3 === 0) {
      chapters.push({
        timecode: formatYouTubeTimecode(cursor),
        startSec: cursor,
        label: cleanTitle,
      });
    }
    cursor += Math.max(1, s.duration_sec || 6);
  });

  const chaptersText = chapters.map((c) => `${c.timecode} - ${c.label}`).join("\n");

  const leadSceneTitle =
    projectTitle?.trim() ||
    scenes[0]?.chapterTitle?.trim() ||
    scenes[0]?.title?.trim() ||
    "Chuyện Ma Đêm Khuya";

  const firstDialogue = scenes.find((s) => s.dialogue?.trim())?.dialogue?.trim() || "";
  const teaserLine = firstDialogue
    ? `"${firstDialogue.slice(0, 140)}${firstDialogue.length > 140 ? "..." : ""}"`
    : "Một câu chuyện tâm linh rùng rợn diễn ra trong màn đêm tĩnh mịch.";

  const suggestedTitles = [
    `[Phim Hoạt Hình Kinh Dị 2D] ${leadSceneTitle} — Đừng Xem Một Mình Lúc Nửa Đêm`,
    `${leadSceneTitle} | Truyện Ma Hoạt Hình Bóng Đen (Full Tập)`,
    `Chuyện Gì Đã Xảy Ra Trong Đêm Ấy? — ${leadSceneTitle} | Hoạt Hình Ma 2D`,
    `Nghe Xong Nổi Da Gà: ${leadSceneTitle} (Phim Ma 2D Âm Thanh Sống Động)`,
    `${leadSceneTitle} — Góc Khuất Kinh Hoàng Sau Nửa Đêm [2D Horror]`,
  ];

  const description = [
    `${teaserLine}`,
    ``,
    `🎧 Khuyến nghị đeo tai nghe và tắt đèn để cảm nhận trọn vẹn không gian âm thanh rùng rợn của bộ phim hoạt hình kinh dị 2D này.`,
    ``,
    `⏱️ MỤC LỤC PHÂN ĐOẠN (CHAPTERS):`,
    chaptersText,
    ``,
    `📌 Đừng quên Đăng Ký Kênh & Bật Chuông Thông Báo để không bỏ lỡ các tập truyện ma hoạt hình 2D mới nhất lúc 22h hàng tuần!`,
    ``,
    `#truyenma #hoathinhkinhdi #truyenma2d #phimma2d #kechuyenma #tamlinh`,
  ].join("\n");

  const tags = [
    "truyện ma",
    "hoạt hình kinh dị 2d",
    "truyện ma hoạt hình",
    "phim ma 2d",
    "kể chuyện ma đêm khuya",
    "u linh kỳ truyện",
    "truyện ma có thật",
    "hoạt hình bóng đen kinh dị",
  ].join(", ");

  return {
    suggestedTitles,
    chapters,
    chaptersText,
    description,
    tags,
  };
}
