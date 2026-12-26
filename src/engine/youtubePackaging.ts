import { isInserted, storyScenes } from "./footage";
import type { DirectorSceneScript, FilmGenreId } from "./types";

interface GenrePack {
  /** Tên hiện trong ô chọn thể loại */
  label: string;
  fallbackTitle: string;
  titles: (name: string) => string[];
  fallbackTeaser: string;
  invitation: string;
  subscribe: string;
  hashtags: string;
  tags: string[];
  /** Chữ sẵn có khi tự làm ảnh bìa mà chưa gõ gì */
  thumbnail: string;
}

export const GENRE_PACKS: Record<FilmGenreId, GenrePack> = {
  horror: {
    label: "Kinh dị, tâm linh",
    fallbackTitle: "Chuyện Ma Đêm Khuya",
    titles: (n) => [
      `[Phim Hoạt Hình Kinh Dị 2D] ${n} — Đừng Xem Một Mình Lúc Nửa Đêm`,
      `${n} | Truyện Ma Hoạt Hình Bóng Đen (Full Tập)`,
      `Chuyện Gì Đã Xảy Ra Trong Đêm Ấy? — ${n} | Hoạt Hình Ma 2D`,
      `Nghe Xong Nổi Da Gà: ${n} (Phim Ma 2D Âm Thanh Sống Động)`,
      `${n} — Góc Khuất Kinh Hoàng Sau Nửa Đêm [2D Horror]`,
    ],
    fallbackTeaser: "Một câu chuyện tâm linh rùng rợn diễn ra trong màn đêm tĩnh mịch.",
    invitation: "🎧 Khuyến nghị đeo tai nghe và tắt đèn để cảm nhận trọn vẹn không gian âm thanh rùng rợn của bộ phim hoạt hình kinh dị 2D này.",
    subscribe: "📌 Đừng quên Đăng Ký Kênh & Bật Chuông Thông Báo để không bỏ lỡ các tập truyện ma hoạt hình 2D mới nhất lúc 22h hàng tuần!",
    hashtags: "#truyenma #hoathinhkinhdi #truyenma2d #phimma2d #kechuyenma #tamlinh",
    tags: ["truyện ma", "hoạt hình kinh dị 2d", "truyện ma hoạt hình", "phim ma 2d", "kể chuyện ma đêm khuya", "u linh kỳ truyện", "truyện ma có thật", "hoạt hình bóng đen kinh dị"],
    thumbnail: "ĐỪNG QUAY LẠI",
  },
  drama: {
    label: "Tình cảm, gia đình",
    fallbackTitle: "Chuyện Nhà Mình",
    titles: (n) => [
      `${n} | Phim Hoạt Hình 2D Cảm Động Về Gia Đình`,
      `Xem Xong Chỉ Muốn Về Nhà: ${n}`,
      `${n} — Câu Chuyện Khiến Ai Cũng Thấy Mình Trong Đó`,
      `[Phim Ngắn 2D] ${n} (Full)`,
      `${n} | Chuyện Đời Kể Bằng Bóng Đen`,
    ],
    fallbackTeaser: "Một câu chuyện nhỏ về những người thương nhau mà ít khi nói ra.",
    invitation: "🎧 Đeo tai nghe để nghe rõ từng lời kể, và nếu câu chuyện làm bạn nhớ tới ai, hãy gửi cho người đó xem cùng.",
    subscribe: "📌 Đăng ký kênh và bật chuông để xem những câu chuyện gia đình tiếp theo.",
    hashtags: "#chuyengiadinh #phimngan #hoathinh2d #kechuyen #camdong",
    tags: ["phim ngắn cảm động", "chuyện gia đình", "hoạt hình 2d", "kể chuyện cuộc sống", "phim hoạt hình việt nam", "chuyện đời", "phim ngắn ý nghĩa", "hoạt hình bóng đen"],
    thumbnail: "VỀ NHÀ ĐI CON",
  },
  fairy_tale: {
    label: "Cổ tích, dân gian",
    fallbackTitle: "Chuyện Cổ Tích Việt Nam",
    titles: (n) => [
      `${n} | Truyện Cổ Tích Việt Nam Hoạt Hình 2D`,
      `Ngày Xửa Ngày Xưa: ${n} (Full)`,
      `${n} — Bài Học Còn Nguyên Đến Hôm Nay`,
      `Kể Bé Nghe: ${n} | Cổ Tích Trước Giờ Ngủ`,
      `[Hoạt Hình Cổ Tích] ${n}`,
    ],
    fallbackTeaser: "Ngày xửa ngày xưa, có một câu chuyện được kể lại bên bếp lửa.",
    invitation: "🌙 Mời cả nhà cùng xem. Phim kể chậm, hình nhẹ mắt, hợp để nghe trước giờ đi ngủ.",
    subscribe: "📌 Đăng ký kênh để nghe thêm những chuyện cổ tích, chuyện dân gian khác.",
    hashtags: "#cotich #truyencotich #cotichvietnam #hoathinh2d #kechuyenbenghe",
    tags: ["truyện cổ tích", "cổ tích việt nam", "hoạt hình cổ tích", "kể chuyện bé nghe", "truyện dân gian", "chuyện kể trước giờ ngủ", "hoạt hình 2d", "ngày xửa ngày xưa"],
    thumbnail: "NGÀY XỬA NGÀY XƯA",
  },
  detective: {
    label: "Trinh thám, vụ án",
    fallbackTitle: "Vụ Án Chưa Có Lời Giải",
    titles: (n) => [
      `${n} | Phim Trinh Thám Hoạt Hình 2D`,
      `Manh Mối Nằm Ngay Trước Mắt: ${n}`,
      `Ai Là Thủ Phạm? — ${n} (Full)`,
      `${n} — Chi Tiết Cuối Cùng Lật Lại Tất Cả`,
      `[Vụ Án 2D] ${n}`,
    ],
    fallbackTeaser: "Một chi tiết nhỏ bị bỏ qua, và cả câu chuyện không còn như mọi người tưởng.",
    invitation: "🔎 Thử đoán thủ phạm trước khi phim kết thúc và viết câu trả lời ở phần bình luận.",
    subscribe: "📌 Đăng ký kênh và bật chuông để cùng phá những vụ án tiếp theo.",
    hashtags: "#trinhtham #phaan #vuan #hoathinh2d #kechuyentrinhtham",
    tags: ["trinh thám", "phá án", "truyện trinh thám", "hoạt hình 2d", "vụ án bí ẩn", "phim trinh thám ngắn", "suy luận", "hoạt hình bóng đen"],
    thumbnail: "AI LÀ THỦ PHẠM?",
  },
  comedy: {
    label: "Hài, đời thường vui",
    fallbackTitle: "Chuyện Cười Xóm Nhỏ",
    titles: (n) => [
      `${n} | Hoạt Hình Hài 2D`,
      `Cười Xỉu Với ${n}`,
      `${n} — Chuyện Này Xóm Nào Cũng Có`,
      `[Hài 2D] ${n} (Full)`,
      `Xem Một Lần Nhớ Mãi: ${n}`,
    ],
    fallbackTeaser: "Chuyện nhỏ trong xóm mà cả xóm kể hoài không chán.",
    invitation: "😄 Gắn thẻ ngay người bạn giống nhân vật trong phim nhất.",
    subscribe: "📌 Đăng ký kênh để có thêm chuyện vui mỗi tuần.",
    hashtags: "#haihuoc #hoathinhhai #hoathinh2d #chuyencuoi #giaitri",
    tags: ["hoạt hình hài", "hài hước", "chuyện cười", "hoạt hình 2d", "phim hài ngắn", "giải trí", "chuyện xóm", "hoạt hình bóng đen"],
    thumbnail: "KHÔNG NHỊN ĐƯỢC CƯỜI",
  },
  adventure: {
    label: "Phiêu lưu, hành động",
    fallbackTitle: "Chuyến Đi Không Hẹn Trước",
    titles: (n) => [
      `${n} | Phim Phiêu Lưu Hoạt Hình 2D`,
      `Không Còn Đường Lui: ${n} (Full)`,
      `${n} — Cuộc Rượt Đuổi Tới Phút Cuối`,
      `Liệu Họ Có Thoát? — ${n}`,
      `[Hoạt Hình 2D] ${n}`,
    ],
    fallbackTeaser: "Một quyết định trong tích tắc mở ra chuyến đi không ai ngờ tới.",
    invitation: "🎧 Đeo tai nghe và xem tới cuối: đoạn gay cấn nhất nằm ở những phút sau cùng.",
    subscribe: "📌 Đăng ký kênh và bật chuông để đi tiếp những chuyến phiêu lưu sau.",
    hashtags: "#phieuluu #hanhdong #hoathinh2d #phimngan #kechuyen",
    tags: ["phim phiêu lưu", "hoạt hình hành động", "hoạt hình 2d", "phim ngắn", "rượt đuổi", "kể chuyện phiêu lưu", "hoạt hình việt nam", "hoạt hình bóng đen"],
    thumbnail: "CHẠY NGAY ĐI",
  },
};

const MUSIC_GENRE: Partial<Record<string, FilmGenreId>> = {
  mus_warm: "drama", mus_sad: "drama", mus_hope: "drama", mus_wonder: "fairy_tale",
  mus_mystery: "detective", mus_playful: "comedy", mus_chase: "adventure", mus_dark: "horror",
};

/** Thể loại ghi trong JSON; JSON cũ không ghi thì đoán theo nhân vật, tiếng động và nhạc trong phim. */
export function detectFilmGenre(scenes: DirectorSceneScript[]): FilmGenreId {
  const declared = scenes.find((s) => s.genre)?.genre;
  if (declared) return declared;

  const isHorror = (s: DirectorSceneScript) =>
    s.actors?.some((a) => /^(ghost|demon|jiangshi)/.test(a.base)) ||
    s.lighting?.sky_preset === "blood_moon" || s.lighting?.sky_preset === "eclipse_abyss" ||
    s.weather === "blood_rain" || s.weather === "haunted_mist" ||
    s.audio?.voiceFx === "ghost_reverb" || s.audio?.ambience === "amb_eerie_drone" ||
    s.audio?.sfx?.some((c) => c.id === "sfx_ghost_whisper" || c.id === "sfx_scream_terror");
  if (scenes.filter(isHorror).length >= Math.max(1, scenes.length * 0.15)) return "horror";

  const seconds: Partial<Record<FilmGenreId, number>> = {};
  for (const s of scenes) {
    const genre = MUSIC_GENRE[s.audio?.music ?? "none"];
    if (genre) seconds[genre] = (seconds[genre] ?? 0) + (s.duration_sec || 6);
  }
  const [top] = Object.entries(seconds).sort((a, b) => b[1] - a[1]);
  return (top?.[0] as FilmGenreId | undefined) ?? "drama";
}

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
  genre: FilmGenreId = detectFilmGenre(scenes),
  projectTitle?: string,
  /** Intro đứng trước cảnh 1 dài bao lâu, để các mốc thời gian vẫn đúng */
  introSec = 0
): YouTubePackagingResult {
  const pack = GENRE_PACKS[genre];
  const chapters: YouTubeChapter[] = [];
  let cursor = introSec;
  const story = storyScenes(scenes);
  /** Thứ tự trong các cảnh kể chuyện */
  let idx = -1;

  scenes.forEach((s) => {
    const start = cursor;
    cursor += Math.max(0.5, s.duration_sec || 6);
    // Đoạn chèn vẫn tính giờ, nhưng tên của nó là tên file nên không đưa vào mục lục
    if (isInserted(s) && !s.chapterTitle?.trim()) return;
    if (!isInserted(s)) idx++;
    const first = !chapters.length;
    const cleanTitle =
      s.chapterTitle?.trim() ||
      s.title?.trim() ||
      `Phân cảnh ${idx + 1}`;

    // Luôn có mốc 00:00 đầu tiên, và ưu tiên đưa các cảnh có chapterTitle hoặc cách nhau hợp lý
    if (first || s.chapterTitle?.trim() || story.length <= 15 || idx % 3 === 0) {
      chapters.push({
        // YouTube chỉ nhận danh sách mốc khi mốc đầu là 00:00, nên intro và đoạn chèn đứng trước gộp vào mốc đầu
        timecode: formatYouTubeTimecode(first ? 0 : start),
        startSec: first ? 0 : start,
        label: cleanTitle,
      });
    }
  });

  const chaptersText = chapters.map((c) => `${c.timecode} - ${c.label}`).join("\n");

  const leadSceneTitle =
    projectTitle?.trim() ||
    story[0]?.chapterTitle?.trim() ||
    story[0]?.title?.trim() ||
    pack.fallbackTitle;

  const firstDialogue = scenes.find((s) => s.dialogue?.trim())?.dialogue?.trim() || "";
  const teaserLine = firstDialogue
    ? `"${firstDialogue.slice(0, 140)}${firstDialogue.length > 140 ? "..." : ""}"`
    : pack.fallbackTeaser;

  const suggestedTitles = pack.titles(leadSceneTitle);

  const description = [
    `${teaserLine}`,
    ``,
    pack.invitation,
    ``,
    `⏱️ MỤC LỤC PHÂN ĐOẠN (CHAPTERS):`,
    chaptersText,
    ``,
    pack.subscribe,
    ``,
    pack.hashtags,
  ].join("\n");

  const tags = pack.tags.join(", ");

  return {
    suggestedTitles,
    chapters,
    chaptersText,
    description,
    tags,
  };
}
