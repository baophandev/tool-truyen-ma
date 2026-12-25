import type { NamedCharacterPreset, NamedEnvironmentPreset } from "./types";

export interface SaveRaccordResult {
  ok: boolean;
  directory?: string;
  files?: string[];
  error?: string;
}

/**
 * Tự động lưu 2 file JSON rắc-co (môi trường & nhân vật) vào thư mục riêng `raccord_exports/` trên máy.
 */
export async function saveRaccordFilesToDisk(
  environments?: NamedEnvironmentPreset[],
  characters?: NamedCharacterPreset[]
): Promise<SaveRaccordResult> {
  try {
    const res = await fetch("/api/raccord/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ environments, characters }),
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return (await res.json()) as SaveRaccordResult;
  } catch (err: any) {
    return { ok: false, error: err?.message || "Network error" };
  }
}

/**
 * Xóa file JSON rắc-co tương ứng trong thư mục `raccord_exports/` khi reset dự án.
 */
export async function resetRaccordFilesOnDisk(
  target: "all" | "environments" | "characters" = "all"
): Promise<{ ok: boolean; deletedFiles?: string[]; error?: string }> {
  try {
    const res = await fetch("/api/raccord/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ target }),
    });
    if (!res.ok) {
      return { ok: false, error: `HTTP ${res.status}` };
    }
    return await res.json();
  } catch (err: any) {
    return { ok: false, error: err?.message || "Network error" };
  }
}
