import type { DirectorSceneScript, NamedCharacterPreset, NamedEnvironmentPreset } from "./types";
import type { IntroSpec } from "./intro/spec";
import type { ThumbnailSpec } from "./thumbnail/spec";
import type { FilmVoice } from "./ttsService";

/** Một phim trong kho. Mọi thứ của phim nằm chung ở đây nên đổi phim không lẫn sang phim khác. */
export interface Film {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  /** Rỗng khi mới có rắc-co hoặc kịch bản, chưa nạp cảnh */
  scenes: DirectorSceneScript[];
  /** Từng cảnh đúng như lúc nạp JSON, theo scene_id, để lấy lại khi sửa hỏng */
  originals?: Record<string, DirectorSceneScript>;
  characters: NamedCharacterPreset[];
  environments: NamedEnvironmentPreset[];
  /** Các ảnh bìa của phim */
  thumbnails?: ThumbnailSpec[];
  /** Các intro của phim, cái có `used` được ghép vào đầu phim */
  intros?: IntroSpec[];
  /** Kịch bản gốc, để dò xem JSON có sót chữ nào */
  script: string;
  voice: FilmVoice;
}

export interface FilmSummary {
  id: string;
  name: string;
  updatedAt: string;
  sceneCount: number;
  durationSec: number;
  voicedCount: number;
  videos: string[];
  /** film.json không đọc được */
  broken?: boolean;
}

export class FilmStorageError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function call(path: string, init: RequestInit = {}): Promise<Response> {
  let res: Response;
  try {
    res = await fetch(`/api/films${path}`, { ...init, headers: { "x-kho-phim": "1", ...init.headers } });
  } catch {
    throw new FilmStorageError(0, "Không gọi được công cụ. Cửa sổ chạy npm run dev có còn mở không?");
  }
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new FilmStorageError(res.status, body?.error || `Lỗi ${res.status}`);
  }
  return res;
}

const slug = (name: string) =>
  name.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40).replace(/-+$/, "") || "phim";
export const newFilmId = (name: string) => `${slug(name)}-${Date.now().toString(36)}`;
export const defaultFilmName = () => `Phim ${new Date().toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`;
/** Tên phim dùng làm tên file: bỏ các ký tự Windows cấm */
export const fileNameOf = (name: string) => name.replace(/[\\/:*?"<>|\x00-\x1f]+/g, " ").replace(/\s+/g, " ").trim().replace(/\.+$/, "").slice(0, 80) || "phim";

/** Phim đã xoá trong Kho phim nhưng còn nằm trên đĩa */
export interface TrashedFilm { folder: string; name: string }

export async function listFilms(): Promise<{ folder: string; films: FilmSummary[]; trash: TrashedFilm[] }> {
  const res = await call("");
  // Máy chủ không có kho phim sẽ trả về trang HTML
  if (!res.headers.get("content-type")?.includes("json")) throw new FilmStorageError(404, "Bản đang chạy không có kho phim. Hãy mở công cụ bằng npm run dev.");
  return res.json();
}
export const loadFilm = async (id: string): Promise<Film & { rev: number }> => (await call(`/${id}`)).json();
export const saveFilm = async (film: Film, baseRev: number): Promise<number> =>
  (await (await call(`/${film.id}`, { method: "PUT", body: JSON.stringify({ film, baseRev }), headers: { "Content-Type": "application/json" } })).json()).rev;
export const deleteFilm = async (id: string) => void (await call(`/${id}`, { method: "DELETE" }));
/** Xoá thật khỏi đĩa, không lấy lại được */
export const purgeFilm = async (id: string) => void (await call(`/${id}?forever=1`, { method: "DELETE" }));
export const emptyTrash = async (folders: string[]) => void (await call("/_da-xoa", { method: "DELETE", body: JSON.stringify({ folders }) }));
export const copyFilm = async (id: string, newId: string, name: string) => void (await call(`/${id}/copy`, { method: "POST", body: JSON.stringify({ newId, name }) }));
/** Một bản của phim được giữ lại để quay về. `auto`: công cụ tự lưu ngay trước khi quay về mốc khác */
export interface FilmMark { id: string; name: string; at: string; sceneCount: number; auto?: boolean }
export const listMarks = async (id: string): Promise<FilmMark[]> => (await call(`/${id}/moc`)).json();
/** Giữ lại bản đang có trên đĩa */
export const saveMark = async (id: string, name: string) => void (await call(`/${id}/moc`, { method: "POST", body: JSON.stringify({ name }) }));
export const restoreMark = async (id: string, mark: string, baseRev: number) => void (await call(`/${id}/moc/${mark}`, { method: "POST", body: JSON.stringify({ baseRev }) }));
export const deleteMark = async (id: string, mark: string) => void (await call(`/${id}/moc/${mark}`, { method: "DELETE" }));
export const saveAudio = async (id: string, name: string, blob: Blob) => void (await call(`/${id}/audio/${name}`, { method: "PUT", body: blob }));
export const loadAudio = async (id: string, name: string): Promise<Blob> => (await call(`/${id}/audio/${name}`)).blob();
/** Video, ảnh người dùng chèn vào phim */
export const saveMedia = async (id: string, name: string, blob: Blob) => void (await call(`/${id}/media/${name}`, { method: "PUT", body: blob }));
export const loadMedia = async (id: string, name: string): Promise<Blob> => (await call(`/${id}/media/${name}`)).blob();
/** Lưu phim đã xuất vào thư mục của phim, trả về đường dẫn trên máy */
export const saveVideo = async (id: string, name: string, blob: Blob): Promise<string> =>
  (await (await call(`/${id}/video/${encodeURIComponent(name)}`, { method: "PUT", body: blob })).json()).path;
