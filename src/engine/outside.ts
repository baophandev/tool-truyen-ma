import type { ActorConfig, DirectorCameraConfig, DirectorSceneScript, OutsideShot, PlaceId, SkyPresetId, StructureId, ThemeId } from "./types";
import { GROUND_Y } from "./constants";
import { STRUCTURE_RULES } from "./placementRules";
import { PLACES, placeOf, VALID_PLACES } from "./places";
import { spokenWords, wordTimes } from "./speechTiming";

/**
 * CHO XEM NƠI CHỐN TỪ BÊN NGOÀI
 * Lời kể tả nơi chốn ("căn biệt thự cheo leo trên triền đồi") thì trong lúc câu đó được đọc, hình là nơi đó nhìn từ ngoài,
 * đọc xong thì cắt vào trong. Cảnh vẫn là một cảnh: giọng, độ dài, người và đồ bên trong giữ nguyên.
 * Giờ ra vào neo theo chữ trong lời kể và tính lại lúc vẽ, nên ghép giọng hay đổi độ dài cảnh thì hình vẫn đi cùng câu.
 */
interface Building {
  name: string;
  /** Cỡ khi đứng giữa toàn cảnh */
  scale: number;
  /** Ô cửa sáng đèn, để máy mở từ ô cửa rồi lùi ra. Tính ở cỡ 1, gốc ở chân nhà */
  window?: [number, number];
  /** Giữa ngôi nhà cao bao nhiêu */
  middle: number;
  /** Nơi hợp nhất khi lời kể không nói rõ */
  home: PlaceId;
}
const BUILDINGS: Partial<Record<StructureId, Building>> = {
  structure_hill_villa: { name: "căn biệt thự trên triền đồi", scale: 1.55, window: [-84, -295], middle: -230, home: "hillside" },
  structure_villa: { name: "căn biệt thự", scale: 1.7, window: [-84, -145], middle: -140, home: "forest" },
  structure_big_block: { name: "toà nhà nhiều tầng", scale: 1.6, window: [-87, -260], middle: -200, home: "city" },
  structure_pagoda: { name: "ngôi chùa", scale: 1.6, window: [0, -66], middle: -160, home: "village" },
  structure_border_station: { name: "nhà ga có tháp đồng hồ", scale: 1.5, window: [-157, -201], middle: -200, home: "hillside" },
  structure_thatched_tile_house: { name: "căn nhà mái lá", scale: 1.7, middle: -90, home: "village" },
  structure_two_story_abandoned_alley_house: { name: "căn nhà một trệt một lầu bỏ hoang", scale: 1.5, window: [0, -292], middle: -200, home: "alley" },
  structure_alley_shophouse_facade: { name: "căn nhà phố", scale: 1.6, window: [-75, -246], middle: -170, home: "alley" },
  dilapidated_hut: { name: "túp lều tranh", scale: 1.7, middle: -90, home: "field" },
  abandoned_shrine: { name: "ngôi miếu", scale: 1.9, middle: -90, home: "forest" },
};
/** Nhà để chọn trong màn hình sửa cảnh. JSON vẫn được ghi mọi công trình khác */
export const OUTSIDE_BUILDINGS = Object.keys(BUILDINGS) as StructureId[];
export const OUTSIDE_PLACES = VALID_PLACES.filter((p) => !PLACES[p].indoor);

const lengthOf = (s: DirectorSceneScript) => s.duration_sec || 6;
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Ngắn hơn chừng này thì người xem chưa kịp nhìn */
const SHORTEST = 3;
/** Phần thừa ở hai đầu ngắn hơn chừng này thì gộp luôn, khỏi chớp hình */
const SLIVER = 1.8;

/** Nơi ngoài trời và công trình đi với nhau: biệt thự trên triền đồi thì có luôn cả sườn đồi */
function settle(place: PlaceId | undefined, building: StructureId | undefined): { place: PlaceId; building?: StructureId } {
  const at = place ?? (building && BUILDINGS[building]?.home) ?? "village";
  if (building === "structure_villa" && at === "hillside") return { place: at, building: "structure_hill_villa" };
  if (building === "structure_hill_villa" && at !== "hillside") return { place: at, building: "structure_villa" };
  return { place: at, ...(building ? { building } : {}) };
}

/** Đọc khối "outside" trong JSON. Ghi sai chỗ nào thì bù chỗ đó, không bỏ cả khối nếu còn dùng được */
export function readOutside(raw: unknown, dialogue: string, validStructures: readonly string[], warn: (text: string) => void): OutsideShot | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return undefined;
  const { place, building, fromWords, untilWords } = raw as Record<string, unknown>;
  const outdoor = OUTSIDE_PLACES.includes(place as PlaceId) ? (place as PlaceId) : undefined;
  if (place && !outdoor) warn(`Hình nhìn từ ngoài (outside) ghi nơi "${String(place)}" không phải nơi ngoài trời, công cụ tự chọn nơi khác`);
  const house = validStructures.includes(building as string) ? (building as StructureId) : undefined;
  if (building && !house) warn(`Hình nhìn từ ngoài (outside) ghi công trình "${String(building)}" không có trong kho, đã bỏ`);
  if (!outdoor && !house) return undefined;
  const words = (value: unknown, name: string) => {
    if (typeof value !== "string" || !value.trim()) return {};
    if (indexOfWords(dialogue, value) >= 0) return { [name]: value.trim() };
    warn(`Hình nhìn từ ngoài (outside) neo theo chữ "${value}" mà lời kể không có, đã bỏ mốc này`);
    return {};
  };
  return { ...settle(outdoor, house), ...words(fromWords, "fromWords"), ...words(untilWords, "untilWords") };
}

function indexOfWords(dialogue: string, phrase: string, after = 0): number {
  const [words, wanted] = [spokenWords(dialogue), spokenWords(phrase)];
  if (!wanted.length) return -1;
  return words.findIndex((_, i) => i >= after && wanted.every((w, k) => words[i + k]?.word === w.word));
}

/** Từ giây nào tới giây nào thì hình ở bên ngoài. null là cảnh không có đoạn này */
export function outsideSpan(scene: DirectorSceneScript): [number, number] | null {
  const shot = scene.outside;
  if (!shot || (scene.perspective ?? "side_stage") === "tabletop_topdown") return null;
  const total = lengthOf(scene);
  const text = scene.dialogue ?? "";
  const words = wordTimes(text, total);
  const start = shot.fromWords ? Math.max(0, indexOfWords(text, shot.fromWords)) : 0;
  let from = Math.max(0, (words[start]?.at ?? 0) - 0.15);
  if (from < SLIVER - 0.6) from = 0;
  let to = from + 4;
  if (words.length) {
    let end = shot.untilWords ? indexOfWords(text, shot.untilWords, start + 1) : -1;
    if (end < 0) {
      const last = words.findIndex((w, i) => i >= start && /[.?!…]["”')]*$/.test(w.raw));
      end = last < 0 ? words.length : last + 1;
    }
    to = words[end] ? words[end].at - 0.15 : total;
  }
  to = Math.max(to, from + SHORTEST);
  // Cảnh dài có người thì luôn còn lại một đoạn để thấy họ
  if (to > total - SLIVER) to = from < SLIVER && scene.actors.length && total >= SHORTEST + 3 ? Math.max(from + SHORTEST, total - 2.2) : total;
  return [round2(from), round2(Math.min(total, to))];
}

/** Trời trong nhà không dùng được ngoài trời */
const skyOutside = (sky: SkyPresetId, wet: boolean): SkyPresetId => (sky === "dim_indoor_night" || sky === "flickering_fluorescent" ? (wet ? "stormy_dark" : "foggy_night") : sky);
const THEMES: Partial<Record<PlaceId, ThemeId>> = { city: "urban_night_market", alley: "theme_old_saigon_canal_alley", graveyard: "rural_graveyard", riverside: "cursed_swamp" };

const WINDOW_WORDS = /cửa kính|cửa sổ|ô cửa|khung cửa|ô kính|ánh đèn|ngọn đèn|ánh sáng/;

/** Lời kể nói nhà tối, nhà hoang thì không ô cửa nào sáng đèn */
const UNLIT = /bỏ hoang|hoang phế|không (?:một |có |còn )*(?:ánh |ngọn )?đèn|tối om|tối đen|tắt đèn|đèn (?:đã )?tắt/;
const isDark = (scene: DirectorSceneScript, [from, to]: [number, number]) =>
  scene.lighting.sky_preset === "clear_day" || UNLIT.test(wordTimes(scene.dialogue ?? "", lengthOf(scene)).filter((w) => w.at >= from - 0.2 && w.at < to).map((w) => w.word).join(" "));

/** Máy quay của đoạn này: lời kể nhắc ô cửa trước thì mở từ ô cửa rồi lùi ra thấy cả ngôi nhà, còn lại thì tiến chậm vào */
function cameraFor(scene: DirectorSceneScript, building: Building | undefined, [from, to]: [number, number]): DirectorCameraConfig {
  const length = to - from;
  const words = wordTimes(scene.dialogue ?? "", lengthOf(scene)).filter((w) => w.at >= from - 0.2 && w.at < to);
  const said = (n: number) => words.slice(n, n + 2).map((w) => w.word).join(" ");
  const pane = building?.window && words.findIndex((_, i) => WINDOW_WORDS.test(said(i)));
  if (building?.window && pane !== undefined && pane >= 0 && pane < words.length / 2 && length >= 4.5 && !isDark(scene, [from, to])) {
    const [x, y] = building.window;
    const past = words[pane + 2]?.at ?? from + 1.5;
    const leave = Math.min(Math.max(past, from + 1.4), to - 2.4);
    return {
      shot: "medium", zoom: 3.1, target_point: { x: 960 + x * building.scale, y: GROUND_Y + y * building.scale },
      motion: { type: "pull_out", endZoom: 1.02, startTimeSec: leave, endTimeSec: Math.min(to, leave + 3.6), easing: "ease_in_out" },
    };
  }
  const y = building ? GROUND_Y + building.middle * building.scale : GROUND_Y - 260;
  return { shot: "medium_wide", zoom: 1.02, target_point: { x: 960, y }, motion: { type: "push_in", endZoom: 1 + Math.min(0.42, length * 0.06), startTimeSec: from, endTimeSec: to, easing: "linear" } };
}

const NOBODY: ActorConfig[] = [];
const views = new WeakMap<DirectorSceneScript, { span: [number, number]; script: DirectorSceneScript } | null>();
function viewOf(scene: DirectorSceneScript) {
  let hit = views.get(scene);
  if (hit === undefined) {
    const span = outsideSpan(scene);
    if (!span) hit = null;
    else {
      const { place, building } = scene.outside!;
      const info = building && (BUILDINGS[building] ?? { name: "", scale: 1.4, middle: -140, home: place });
      const weather = scene.lighting.weather ?? scene.weather ?? "none";
      const wet = weather === "heavy_rain" || weather === "storm_thunder" || weather === "blood_rain";
      hit = {
        span,
        script: {
          ...scene, outside: undefined, perspective: undefined, pov_config: undefined, space_divider: undefined,
          events: building && isDark(scene, span) ? [{ do: "lights_off", target: building, atSec: 0 }] : undefined,
          place, theme: THEMES[place] ?? "abandoned_village", weather, actors: NOBODY, details: [],
          environment_items: building && info ? [{ asset_id: building, slot: "center", offsetX: 0, offsetY: 0, scale: info.scale }] : [],
          lighting: { ...scene.lighting, weather, sky_preset: skyOutside(scene.lighting.sky_preset, wet), fog_density: Math.max(0.4, scene.lighting.fog_density ?? 0), key_light: "none" },
          camera: cameraFor(scene, info, span),
        },
      };
    }
    views.set(scene, hit);
  }
  return hit;
}

/** Cảnh để vẽ ở giây này: nơi chốn nhìn từ ngoài, hoặc null khi hình đang ở trong */
export function outsideAt(scene: DirectorSceneScript, time: number | undefined): DirectorSceneScript | null {
  if (time === undefined || !scene.outside) return null;
  const view = viewOf(scene);
  return view && time >= view.span[0] && time < view.span[1] ? view.script : null;
}

/* ---------- Tự nhận ra câu tả nơi chốn ---------- */

const HOUSES: [RegExp, StructureId][] = [
  [/biệt thự|dinh thự|tư dinh|biệt phủ/, "structure_villa"],
  [/bệnh viện|khách sạn|chung cư|t(?:òa|oà) nhà|cao ốc|trường học|ngôi trường|trường cấp|ký túc xá|nhà nghỉ|dưỡng lão|trại tâm thần|khu tập thể|trụ sở|bệnh xá/, "structure_big_block"],
  [/ngôi chùa|mái chùa|chùa|ngôi đền|ngôi đình|tu viện|thiền viện/, "structure_pagoda"],
  [/ngôi miếu|miếu hoang|cái miếu/, "abandoned_shrine"],
  [/nhà phố|nhà ống|cửa tiệm|tiệm sách|tiệm thuốc|tiệm vàng/, "structure_alley_shophouse_facade"],
  [/nhà (?:hai|2) tầng|nhà hoang|nhà bỏ hoang/, "structure_two_story_abandoned_alley_house"],
  [/nhà tranh|nhà lá|túp lều|căn chòi|chòi canh|chòi lá|căn lều/, "dilapidated_hut"],
  [/(?:căn|ngôi|mái) nhà|nhà cổ|nhà thờ họ/, "structure_thatched_tile_house"],
];
const LANDS: [RegExp, PlaceId][] = [
  [/triền đồi|sườn đồi|đỉnh đồi|ngọn đồi|quả đồi|lưng đồi|đồi thông|rừng thông|đồi chè|đồi vắng|sườn núi|đỉnh núi|chân núi|lưng núi|vách núi|vách đá|lưng đèo|đỉnh đèo|chân đồi|trên đồi/, "hillside"],
  [/bìa rừng|giữa rừng|cánh rừng|khu rừng|rừng già|rừng sâu|rừng tràm/, "forest"],
  [/cánh đồng|đồng ruộng|ruộng lúa|đồng không/, "field"],
  [/bờ sông|ven sông|bến sông|mé sông|bờ hồ|ven hồ|mặt hồ|bờ kênh|bờ đầm|bờ suối/, "riverside"],
  [/nghĩa địa|nghĩa trang|bãi tha ma/, "graveyard"],
  [/(?:cuối|trong|đầu|sâu trong|giữa) (?:con )?(?:hẻm|ngõ)|con hẻm/, "alley"],
  [/giữa (?:lòng )?(?:thành )?phố|góc phố|mặt phố|trung tâm thành phố|giữa sài gòn|giữa hà nội|ngã tư/, "city"],
  [/ven quốc lộ|bên quốc lộ|cạnh quốc lộ|ven đường|bên đường cái/, "highway"],
  [/(?:cuối|đầu|rìa|giữa|ven) (?:làng|xóm|bản|thôn)|ngôi làng|ngoại ô/, "village"],
  [/bến cảng|bãi cảng/, "port"],
];
/** Nơi hay gặp mà kho chưa có hình đúng: chỉ nhắc, không ghép tạm hình khác vào */
const UNDRAWN_HOUSES = /lâu đài|cung điện|nhà thờ(?! họ)|nhà máy|nhà xưởng|xưởng (?:gỗ|cưa|may)|nhà kho|kho hàng|nhà sàn|nhà rông|nhà gỗ|nông trại|trang trại|trạm xăng|nhà ga|ga tàu|hải đăng|nhà tù|trại giam|khu nghỉ dưỡng|tháp nước|tháp chuông|hang động/;
const UNDRAWN_LANDS = /bờ biển|ven biển|bãi biển|mặt biển|hòn đảo|thác nước|chân thác|sa mạc|vực thẳm|miệng vực/;
/** Chữ chỉ dùng khi tả cảnh, không dùng khi kể việc */
const PORTRAIT = /cheo leo|chênh vênh|heo hút|sừng sững|nép mình|nằm nép|lọt thỏm|t(?:ọa|oạ) lạc|bỏ hoang|cổ kính|lẻ loi|trơ trọi|đơn độc|cô độc|biệt lập|rêu phong|hoang phế|đồ sộ|nguy nga|im lìm|quạnh quẽ|quạnh hiu|ẩn mình|ẩn hiện|hiện ra|nằm khuất|chìm trong (?:sương|mưa|màn|bóng)/;
const WIDE_LAND = /trải dài|mênh mông|bạt ngàn|bát ngát|hun hút|phủ (?:kín|đầy) sương|chìm trong (?:sương|mưa|màn|bóng)|ngút ngàn|heo hút|hoang vu/;
/** Giữa ngôi nhà và cảnh quanh nó chỉ được có những chữ chỉ vị trí hoặc tả thêm. Có một việc xen vào là đang kể người đi lại */
const DOING = /(?:^| )(?:đi|chạy|bước|rời|đến|tới|về|ra|vào|xuống|sang|qua|lái|phóng|nhìn|ngó|gặp|bỏ|mang|đưa|kéo|đuổi|trốn|gọi|nói|hỏi|chết|gục|ngồi|bán|mua)(?: |$)/;
/** Đang nói về tấm hình, giấc mơ, chứ không phải nơi câu chuyện diễn ra */
const NOT_THERE = /(?:tấm|bức) (?:ảnh|hình|tranh)|bản vẽ|trong mơ|giấc mơ|tưởng tượng|ước gì|giá mà|ngày xưa|hồi nhỏ/;
const PERSON = /(?:^| )(?:tôi|anh|cô|hắn|ông|bà|gã|nó|chị|họ|cậu|em|người|mụ|lão|y|thị|thằng|con bé|nàng|chàng)(?: |$)/;

const hasHouseOutside = (s: DirectorSceneScript) => !PLACES[placeOf(s)].indoor && s.environment_items.some((e) => e.asset_id in BUILDINGS);

interface Found extends OutsideShot {
  said: string;
  /** Tên nơi được tả mà kho chưa có hình. Có mục này thì không được tự thêm hình nào thay */
  undrawn?: string;
}

/** Câu trong lời kể tả nơi chốn nhìn từ ngoài. Chỉ nhắc tên ngôi nhà ("rời biệt thự") thì không tính */
export function describedOutside(scene: DirectorSceneScript): Found | null {
  const dialogue = scene.dialogue ?? "";
  const words = spokenWords(dialogue);
  // Trong ngoặc kép là lời nhân vật nói với nhau
  let quoted = false;
  const own = words.map(({ raw }) => {
    const opens = /["“]/.test(raw.slice(0, 2));
    const closes = /["”][.,;:!?…]*$/.test(raw);
    const mine = !(quoted || opens);
    quoted = (quoted || opens) && !closes;
    return mine;
  });
  const indoor = PLACES[placeOf(scene)].indoor;
  const names = scene.actors.flatMap((a) => (a.name ? [spokenWords(a.name.split(/[(,/]/)[0]).map((w) => w.word).join(" ")] : [])).filter(Boolean);

  for (let a = 0; a < words.length; ) {
    let b = a;
    while (b < words.length - 1 && !/[.?!…]["”')]*$/.test(words[b].raw)) b++;
    const [first, last] = [a, b];
    a = b + 1;
    if (!own.slice(first, last + 1).every(Boolean)) continue;
    const text = words.slice(first, last + 1).map((w) => w.word).join(" ");
    if (NOT_THERE.test(text)) continue;
    const at = (chars: number) => first + (chars ? text.slice(0, chars).split(" ").length - 1 : 0);
    const find = (re: RegExp) => {
      const m = new RegExp(`(?<![\\p{L}\\p{N}])(?:${re.source})(?![\\p{L}\\p{N}])`, "u").exec(text);
      return m && { from: m.index, to: m.index + m[0].length };
    };
    const between = (p: { from: number; to: number }, q: { from: number; to: number }) => (p.to <= q.from ? text.slice(p.to, q.from) : text.slice(q.to, p.from)).trim();
    const near = (p: { from: number; to: number }, q: { from: number; to: number }, limit: number) => {
      const gap = between(p, q).replace("bỏ hoang", "").trim();
      return (!gap || gap.split(" ").length <= limit) && !DOING.test(` ${gap} `) && !PERSON.test(` ${gap} `);
    };
    const pick = <T,>(list: [RegExp, T][]) => {
      for (const [re, id] of list) { const spot = find(re); if (spot) return { ...spot, id }; }
      return undefined;
    };
    const [strangeHouse, strangeLand] = [find(UNDRAWN_HOUSES), find(UNDRAWN_LANDS)];
    const house = strangeHouse ? { ...strangeHouse, id: undefined } : pick(HOUSES);
    const land = strangeLand ? { ...strangeLand, id: undefined } : pick(LANDS);
    const portrait = find(PORTRAIT);
    const wide = find(WIDE_LAND);
    const looksLike = house && portrait && portrait.from >= house.to && near(house, portrait, 6) ? portrait : undefined;
    const lies = house && land && near(house, land, 9) ? land : undefined;
    const parts = house && (looksLike || lies) ? [house, ...(looksLike ? [looksLike] : []), ...(lies ? [lies] : [])] : land && wide && indoor && near(land, wide, 5) ? [land, wide] : null;
    if (!parts) continue;
    if (!indoor && hasHouseOutside(scene)) continue;
    const undrawn = [strangeHouse, lies || !house ? strangeLand : undefined].flatMap((p) => (p ? [text.slice(p.from, p.to)] : [])).join(", ");
    // "Căn nhà" trong hẻm, giữa phố là nhà phố, không phải nhà quê
    const built = house?.id === "structure_thatched_tile_house" && land && lies && (land.id === "alley" || land.id === "city") ? "structure_alley_shophouse_facade" : house?.id;

    const begin = Math.min(...parts.map((p) => p.from));
    const before = text.slice(0, begin);
    const someone = PERSON.test(` ${before} `) || names.some((n) => ` ${before} `.includes(` ${n} `));
    // Trước đó có người làm gì thì để họ làm xong đã, tới lúc nhắc ngôi nhà mới ra ngoài
    let start = first;
    if (someone) {
      start = at(begin);
      while (start > first && /^(một|căn|ngôi|cái|toà|tòa|chiếc|của|trên|giữa|trong|khu)$/.test(words[start - 1].word)) start--;
    }
    let end = at(Math.max(...parts.map((p) => p.to)) - 1);
    while (end < last && !/[,;:]["”')]*$/.test(words[end].raw)) end++;
    // Vế sau vẫn tả tiếp, chưa có ai làm gì, thì ở lại ngoài cho hết câu
    const rest = ` ${words.slice(end + 1, last + 1).map((w) => w.word).join(" ")} `;
    if (!PERSON.test(rest) && !DOING.test(rest) && !names.some((n) => rest.includes(` ${n} `))) end = last;
    const phrase = (n: number) => {
      // Cụm neo phải chỉ đúng một chỗ trong lời kể
      for (let size = 3; size <= 8; size++) {
        const said = words.slice(n, n + size).map((w) => w.raw).join(" ");
        if (n + size >= words.length || indexOfWords(dialogue, said) === n) return said;
      }
      return words.slice(n, n + 8).map((w) => w.raw).join(" ");
    };
    return {
      ...settle(land && (lies || !house) ? land.id : undefined, built),
      ...(undrawn ? { undrawn } : {}),
      ...(start > 0 ? { fromWords: phrase(start) } : {}),
      ...(end + 1 < words.length ? { untilWords: phrase(end + 1) } : {}),
      said: words.slice(at(begin), end + 1).map((w) => w.raw).join(" ").replace(/[.,;:!?…]+$/, ""),
    };
  }
  return null;
}

/** Hai ngôi nhà cùng loại coi như một nơi, đã cho xem rồi thì thôi */
const family = (s: Pick<OutsideShot, "place" | "building">) => (s.building === "structure_hill_villa" ? "structure_villa" : s.building ?? s.place);

/** Những cảnh lời kể tả nơi chốn từ bên ngoài mà phim chưa hề cho xem nơi đó */
export interface Missing { index: number; said: string; shot?: OutsideShot; undrawn?: string }
export function missingOutside(scenes: DirectorSceneScript[]): Missing[] {
  const seen = new Set<string>();
  const out: Missing[] = [];
  scenes.forEach((scene, index) => {
    if (scene.outside) seen.add(family(scene.outside));
    else if (!PLACES[placeOf(scene)].indoor) scene.environment_items.forEach((e) => e.asset_id in BUILDINGS && seen.add(family({ place: placeOf(scene), building: e.asset_id })));
    if (scene.outside || (scene.perspective ?? "side_stage") !== "side_stage" || lengthOf(scene) < 4) return;
    const found = describedOutside(scene);
    if (!found) return;
    const { said, undrawn, ...shot } = found;
    const kind = undrawn ?? family(shot);
    if (seen.has(kind)) return;
    seen.add(kind);
    out.push(undrawn ? { index, said, undrawn } : { index, said, shot });
  });
  return out;
}

const FACADES: StructureId[] = ["structure_hill_villa", "structure_villa", "structure_big_block", "structure_pagoda", "structure_border_station"];
/** Cả ngôi nhà nhìn từ ngoài lại đặt trong phòng: đưa nó ra thành hình nhìn từ bên ngoài */
export function facadeIndoors(scene: DirectorSceneScript): { building: StructureId; scene: DirectorSceneScript } | null {
  const wrong = PLACES[placeOf(scene)].indoor ? scene.environment_items.find((e) => FACADES.includes(e.asset_id)) : undefined;
  if (!wrong) return null;
  const told: Partial<OutsideShot> = missingOutside([{ ...scene, outside: undefined }])[0]?.shot ?? {};
  const shot: OutsideShot = scene.outside ?? { ...told, ...settle(told.place ?? (wrong.asset_id === "structure_hill_villa" ? "hillside" : undefined), wrong.asset_id) };
  return { building: wrong.asset_id, scene: { ...scene, outside: shot, environment_items: scene.environment_items.filter((e) => !FACADES.includes(e.asset_id)) } };
}

/** "căn biệt thự trên triền đồi" bằng lời thường, cho danh sách sửa và màn hình sửa cảnh */
export const outsideName = ({ place, building }: Pick<OutsideShot, "place" | "building">): string =>
  building ? BUILDINGS[building]?.name ?? STRUCTURE_RULES[building].name.split(/[(,&/]/)[0].trim().toLowerCase() : PLACES[place].name.toLowerCase();
