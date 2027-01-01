import { GESTURES, MOVES, POSTURES, actionName } from "./acting";
import { carNotes } from "./car";
import { placeOf } from "./places";
import { hasDoor, hasTable, settleScene } from "./contacts";
import { getSlotCoordinates, validateDirectorScript } from "./layoutRouter";
import { evaluateActorAtTime, legsOf } from "./motionUtils";
import { carryOf, sameThing } from "./itemRest";
import { DETAIL_RULES, STRUCTURE_RULES } from "./placementRules";
import { EVENT_NAMES } from "./sceneEvents";
import { MOODS, startingMood } from "./silhouette/expression";
import { wordTimes } from "./speechTiming";
import { ONLY_DETAIL, THINGS } from "./thingNames";
import { isByHand } from "./handEdits";
import { MUSIC_NAMES, quietAudio, soundsTold, varyMusic } from "./soundDirect";
import { shotFor, spanName, unseenIn } from "./visible";
import { doerAt, linesOf, mentionsIn, quotedWords } from "./whoIsWho";
import type { ActorAction, ActorActionId, ActorConfig, CameraKeyframe, CameraShotType, DirectorSceneScript, FilmGenreId, MoodId, SceneEvent, StructureId, AudioSfxCue, SceneAudioConfig, SoundEffectId, OutsideShot } from "./types";

/**
 * SÀN CHẤT LƯỢNG CHO JSON DO AI VIẾT
 * - readNarration: đọc lời kể, tìm việc nhân vật làm và việc đồ vật làm.
 * - checkScene: JSON đã có những việc đó chưa, chấm điểm, và viết lời nhắc để AI sửa.
 * - fillScene: chỗ nào thiếu thì tự thêm. Mọi thứ thêm vào đều mang `auto: true`, tắt được từng chỗ.
 * Không bao giờ sửa hay xoá thứ JSON đã ghi.
 */

/** thing: gọi tên một món nhấc được. held: tay đang cầm gì đó */
type Need = "table" | "door" | "screen" | "thing" | "held";
interface Verb {
  says: string[];
  do: ActorActionId;
  mood?: MoodId;
  needs?: Need[];
  /** Phải có một trong các chữ này ở gần sau đó */
  near?: string[];
  hold?: "none";
}
const VERBS: Verb[] = [
  { says: ["đập bàn", "đập tay", "đập mạnh", "đấm bàn", "đấm xuống"], do: "slam", mood: "angry", needs: ["table"] },
  { says: ["gõ cửa", "đập cửa", "gọi cửa"], do: "knock", needs: ["door"] },
  { says: ["mở cửa", "đẩy cửa", "kéo cửa", "hé cửa", "vặn tay nắm"], do: "open_door", needs: ["door"] },
  { says: ["tra chìa", "mở khóa", "mở khoá", "vặn khóa", "vặn khoá", "khóa cửa"], do: "unlock", needs: ["door"] },
  { says: ["chồm sát", "chồm tới", "chồm người", "chồm lên", "ghé sát", "cúi sát", "rướn người", "dí sát"], do: "lean_in" },
  { says: ["gõ vội", "gõ phím", "gõ dãy", "gõ thử", "gõ nhanh", "gõ mấy", "gõ lại", "gõ vào", "bấm phím", "nhập dãy", "nhập mã", "nhập số"], do: "type", needs: ["table"], hold: "none" },
  { says: ["kéo nhanh thanh", "kéo thanh tua", "thanh tua ngược", "tua lại", "tua ngược", "di chuột", "rê chuột"], do: "drag", needs: ["table"], hold: "none" },
  { says: ["viết", "ghi lại", "ghi vội", "ghi vào", "chép", "gạch dưới", "ký tên", "ký vào"], do: "write", needs: ["table"] },
  { says: ["lục tìm", "lục lọi", "lục tung", "bới tung", "lục trong"], do: "search" },
  { says: ["khựng lại", "khựng người", "sững lại", "sững người", "đứng sững", "đứng hình", "chết lặng", "chết trân", "đứng im", "ngồi yên", "ngồi im", "nín thở"], do: "freeze", mood: "suspicious" },
  { says: ["giật mình", "giật thót", "giật bắn", "giật nảy", "thót tim"], do: "startle", mood: "shocked" },
  { says: ["ngoái lại", "ngoái đầu", "ngoảnh lại", "ngoảnh đầu", "quay đầu", "quay phắt", "liếc ra sau", "nhìn ra sau"], do: "look_back", mood: "suspicious" },
  { says: ["thét lên", "hét lên", "hét toáng", "la lên", "la toáng", "gào lên", "rú lên", "thét lớn", "hét lớn"], do: "scream", mood: "screaming" },
  { says: ["quay người", "xoay người", "quay lưng", "quay lại"], do: "turn" },
  { says: ["nhìn quanh", "nhìn xung quanh", "đảo mắt", "dáo dác", "ngó quanh"], do: "look_around", mood: "suspicious" },
  { says: ["ngước lên", "ngước nhìn", "ngẩng lên", "ngẩng đầu", "nhìn lên"], do: "look_up" },
  { says: ["cúi xuống", "cúi đầu", "cúi nhìn", "gục đầu", "nhìn xuống"], do: "look_down" },
  { says: ["nhìn chằm chằm", "dán mắt", "nhìn kỹ", "săm soi", "nhìn trân trân", "nhìn lại"], do: "look_at", mood: "suspicious" },
  { says: ["bật dậy", "đứng dậy", "đứng bật", "đứng lên", "vùng dậy", "chồm dậy"], do: "stand_up" },
  { says: ["ngồi xuống", "ngồi phịch", "ngồi thụp", "thả người xuống"], do: "sit_down" },
  { says: ["quỳ xuống", "quỳ sụp", "khuỵu xuống"], do: "kneel" },
  { says: ["ngã xuống", "ngã gục", "đổ gục", "ngã quỵ", "ngất đi", "ngất xỉu"], do: "fall" },
  { says: ["vấp", "loạng choạng", "lảo đảo"], do: "stumble" },
  { says: ["lùi lại", "lùi dần", "lùi mấy", "lùi một", "lùi về", "lùi bước"], do: "back_away", mood: "afraid" },
  { says: ["rón rén", "nhón chân"], do: "sneak", mood: "suspicious" },
  { says: ["bước tới", "bước lại", "bước ra", "bước vào", "bước đến", "tiến tới", "tiến lại", "tiến đến", "đi tới", "đi lại phía", "đi về phía", "đi ra", "đi vào"], do: "walk" },
  { says: ["chạy tới", "chạy ra", "chạy vào", "chạy lại", "chạy theo", "đuổi theo", "lao theo", "lao tới", "lao ra", "lao vào", "bỏ chạy", "chạy về"], do: "run" },
  { says: ["tắt đèn", "tắt phụt", "bật đèn", "giật dây"], do: "reach_up" },
  { says: ["với tay", "vươn tay", "đưa tay"], do: "reach" },
  { says: ["chỉ tay", "chỉ vào", "chỉ về", "chỉ ra"], do: "point" },
  { says: ["nhặt lên", "nhặt lấy", "cúi nhặt", "nhặt", "nhấc lên", "nhấc bổng", "nhấc", "cầm lên", "cầm lấy", "cầm", "bưng", "bê", "xách", "lấy"], do: "pick_up", needs: ["thing"] },
  { says: ["đặt xuống", "đặt lên bàn", "đặt lại", "bỏ xuống", "để xuống"], do: "put_down", needs: ["held"] },
  { says: ["đặt", "để"], do: "put_down", needs: ["held"], near: ["xuống", "lên", "bàn", "đất", "sàn", "kệ"] },
  { says: ["giơ lên", "soi lên", "đưa lên soi", "giơ cao"], do: "raise" },
  { says: ["chộp lấy", "túm lấy", "giật lấy", "vồ lấy", "nắm chặt"], do: "grab" },
  { says: ["chạm vào", "sờ vào", "sờ lên", "vuốt ve", "chạm tay"], do: "touch" },
  { says: ["rùng mình", "run rẩy", "run lên", "run bần bật", "nổi da gà", "lạnh sống lưng", "sởn gai"], do: "shiver", mood: "afraid" },
  { says: ["co rúm", "co người", "rụt người", "giật lùi"], do: "recoil", mood: "afraid" },
  { says: ["bịt miệng", "che miệng"], do: "cover_mouth" },
  { says: ["ôm đầu", "vò đầu", "bứt tóc"], do: "hold_head" },
  { says: ["ôm mặt", "úp mặt", "che mặt"], do: "cover_face" },
  { says: ["ôm ngực"], do: "clutch_chest" },
  { says: ["lau nước mắt", "gạt nước mắt", "quệt nước mắt"], do: "wipe_tears" },
  { says: ["bật khóc", "òa khóc", "oà khóc", "nức nở", "khóc nấc", "khóc"], do: "sob", mood: "crying" },
  { says: ["thở dài", "thở hắt", "thở phào"], do: "sigh" },
  { says: ["bật cười", "phá lên cười", "cười phá", "cười lớn", "cười khẩy", "mỉm cười", "cười"], do: "laugh", mood: "happy" },
  { says: ["dụi mắt"], do: "rub_eyes" },
  { says: ["ngáp"], do: "yawn" },
  { says: ["ho sặc", "ho khan", "ho rũ"], do: "cough" },
  { says: ["gật đầu", "gật gù", "khẽ gật"], do: "nod" },
  { says: ["lắc đầu"], do: "shake_head" },
  { says: ["nhún vai"], do: "shrug" },
  { says: ["khoanh tay"], do: "cross_arms" },
  { says: ["cúi chào"], do: "bow" },
  { says: ["vẫy tay", "vẫy chào"], do: "wave" },
  { says: ["nhìn đồng hồ", "xem đồng hồ"], do: "check_watch" },
  { says: ["nhấc máy", "nghe máy", "gọi điện", "bấm máy gọi", "áp điện thoại"], do: "phone" },
  { says: ["uống", "nhấp một", "húp"], do: "drink" },
  { says: ["châm thuốc", "bật lửa", "quẹt diêm", "châm lửa"], do: "light_lighter" },
  { says: ["rít thuốc", "hút thuốc", "nhả khói"], do: "smoke" },
  { says: ["lắng nghe", "lắng tai", "dỏng tai", "nghe thấy tiếng", "nghe tiếng", "nghe ngóng"], do: "listen", mood: "suspicious" },
  { says: ["suy nghĩ", "nghĩ ngợi", "trầm ngâm", "chống cằm", "đăm chiêu"], do: "think" },
  { says: ["chắp tay", "khấn", "vái"], do: "pray" },
  { says: ["đọc lại", "đọc to", "đọc kỹ", "đọc từng", "đọc dòng", "lật từng", "lật trang", "giở ra"], do: "read" },
  { says: ["ném", "quăng", "vứt"], do: "throw" },
  { says: ["rót"], do: "pour" },
  { says: ["đi qua đi lại", "đi tới đi lui"], do: "pace" },
];

/** "nhấc cây đèn dầu lên": món nào, có sẵn trong cảnh hay phải bày thêm. Chỉ xét vài chữ ngay sau động từ, trong cùng một vế câu */
function thingNamed(scene: DirectorSceneScript, after: string[]): Pick<ActorAction, "on" | "hold"> | undefined {
  const said = ` ${after.join(" ")} `;
  const place = (phrase: string) => said.indexOf(` ${phrase} `);
  const first = <T>(list: [string, T][]) => list.filter(([w]) => place(w) >= 0).sort((p, q) => place(p[0]) - place(q[0]) || q[0].length - p[0].length)[0];
  const item = first(THINGS);
  const own = first(ONLY_DETAIL);
  const has = scene.details?.find((d) => carryOf(d.asset_id) && ((item && sameThing(d.asset_id, item[1])) || (own && d.asset_id === own[1])));
  if (has) return { on: has.id };
  return item && { hold: item[1] };
}

const MOOD_WORDS: [MoodId, string[]][] = [
  ["shocked", ["chết lặng", "bàng hoàng", "sững sờ", "kinh ngạc", "choáng váng", "không tin nổi", "đột ngột"]],
  ["afraid", ["sợ", "sợ hãi", "hoảng", "hoảng loạn", "kinh hãi", "lạnh sống lưng", "rợn", "rợn người", "hãi hùng"]],
  ["crying", ["nước mắt", "nức nở", "khóc"]],
  ["sad", ["buồn", "đau lòng", "nghẹn", "nghẹn lại", "tiếc nuối", "cô đơn"]],
  ["angry", ["giận", "tức giận", "gầm lên", "quát", "gằn giọng", "phẫn nộ"]],
  ["happy", ["vui", "mừng", "mừng rỡ", "hạnh phúc", "nhẹ nhõm"]],
  ["suspicious", ["nghi ngờ", "nghi", "lạ", "kỳ lạ", "bất thường", "không đúng", "vô lý", "trống trơn", "mất sạch", "tự nhiên", "nguyên vẹn"]],
  ["tired", ["mệt", "mệt mỏi", "kiệt sức", "buồn ngủ", "rã rời"]],
  ["determined", ["quyết định", "quyết", "nhất định", "phải tìm"]],
  ["pain", ["đau đớn", "đau điếng", "nhói"]],
];

/** Lời kể không nói cảm xúc thì đoán theo nhạc, rồi theo thể loại phim */
const MOOD_BY_MUSIC: Record<string, MoodId> = { mus_warm: "happy", mus_hope: "happy", mus_playful: "happy", mus_wonder: "happy", mus_sad: "sad", mus_mystery: "suspicious", mus_chase: "afraid", mus_dark: "afraid" };
const MOOD_BY_GENRE: Record<string, MoodId> = { horror: "afraid", detective: "suspicious", drama: "sad", fairy_tale: "happy", comedy: "happy", adventure: "determined" };

export interface Cue {
  kind: "action" | "event" | "mood";
  /** Cụm chữ nguyên văn trong lời kể */
  words: string;
  at: number;
  actorId?: string;
  action?: Omit<ActorAction, "atSec">;
  event?: Omit<SceneEvent, "atSec">;
  mood?: MoodId;
}

const plain = (s: string) => s.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d");
const PRONOUNS = new Set(["anh", "chi", "co", "ong", "ba", "han", "no", "cau", "ho", "toi", "em", "bac", "chu", "di", "thim", "ga", "nguoi", "ca", "hai"]);
const NEGATION = new Set(["không", "chưa", "chẳng", "đừng", "khỏi", "chả"]);

/** Người thật sự diễn được: không phải ma, xác, người đang được cõng */
export const canAct = (a: ActorConfig) => !a.carried_by && a.idle !== "still" && !/^(ghost_|jiangshi|demon)/.test(a.base) && !/lying|slumped|hanging|floating|piggyback|driving|riding|swim|climb/.test(a.pose) && !a.slot.startsWith("air");
const isSceneOfPeople = (s: DirectorSceneScript) => (s.perspective ?? "side_stage") === "side_stage" && s.actors.some(canAct);
const nameTokens = (a: ActorConfig) => new Set([...(a.name ?? "").split(/\s+/), ...a.id.replace(/^(char|nv|actor)_/, "").split("_")].map(plain).filter((w) => w.length > 1 && !PRONOUNS.has(w)));
const screenOf = (s: DirectorSceneScript) => s.details?.find((d) => d.asset_id === "detail_cctv_monitor");

/** Đọc lời kể: ai làm gì, đồ vật đổi thế nào, cảm xúc ra sao, ở chữ nào */
export function readNarration(scene: DirectorSceneScript): Cue[] {
  const duration = scene.duration_sec || 6;
  const words = wordTimes(scene.dialogue ?? "", duration);
  if (!words.length || (scene.perspective ?? "side_stage") !== "side_stage") return [];
  const cues: Cue[] = [];
  const taken = new Set<number>();
  const people = scene.actors.filter(canAct);
  const names = people.map(nameTokens);
  const screen = screenOf(scene);

  // Lời nói trong ngoặc kép không phải việc đang diễn ra
  const inQuote = quotedWords(words);
  const mentions = mentionsIn(words, scene);
  const sentenceStart = (i: number) => { let k = i; while (k > 0 && !/[.?!…]["”')]*$/.test(words[k - 1].raw)) k--; return k; };
  const match = (i: number, phrase: string) => phrase.split(" ").every((p, k) => words[i + k]?.word === p);
  const said = (i: number, n: number) => words.slice(i, i + n).map((w) => w.raw.replace(/^["“'‘(]+|["”'’),.;:!?…]+$/g, "")).join(" ");
  /** Kéo cụm chữ dài thêm cho tới khi nó chỉ có một chỗ trong câu */
  const quote = (i: number, n: number) => {
    let len = Math.max(2, n);
    let from = i;
    if (from + len > words.length) from = Math.max(0, words.length - len);
    const same = (a: number, b: number) => Array.from({ length: len }, (_, k) => words[a + k]?.word === words[b + k]?.word).every(Boolean);
    while (len < 4 && from + len < words.length && words.some((_, j) => j < from && same(j, from))) len++;
    return said(from, len);
  };
  const doer = (i: number): ActorConfig | undefined => {
    const from = sentenceStart(i);
    const before = words.slice(from, i);
    const named = doerAt(words, mentions, i)?.actor;
    // Lời kể đang nói về người nằm im, hồn ma: không ai khác làm thay việc đó
    if (named) return canAct(named) ? named : undefined;
    const loose = people.find((_, k) => before.some((w) => names[k].has(plain(w.word))));
    if (loose) return loose;
    // Câu gọi tên một người không có mặt trong cảnh thì không gán bừa cho người khác
    const proper = before.filter((w, k) => /^\p{Lu}/u.test(w.raw) && !(k === 0 && !/^\p{Lu}/u.test(before[1]?.raw ?? "")));
    if (proper.length && !people.some((_, k) => proper.some((w) => names[k].has(plain(w.word))))) return undefined;
    return people.length === 1 ? people[0] : people.find((p) => p.id === (scene.camera?.keyframes?.[0]?.target_actor_id ?? scene.camera?.target_actor_id)) ?? people[0];
  };

  for (let i = 0; i < words.length; i++) {
    if (inQuote[i] || taken.has(i)) continue;
    const at = words[i].at;
    const previous = words.slice(Math.max(0, i - 3), i).map((w) => w.word);
    const negated = previous.slice(-2).some((w) => NEGATION.has(w));

    // Đồ vật
    const event = ((): [Omit<SceneEvent, "atSec">, number] | undefined => {
      const has = (...list: string[]) => list.find((p) => match(i, p));
      let p = has("tắt phụt", "tắt phựt", "tắt ngóm", "tối om", "tối sầm", "tắt đèn", "đèn tắt", "mất điện", "cúp điện");
      if (p) return [{ do: "lights_off" }, p.split(" ").length];
      p = has("đèn sáng lại", "có điện lại", "bật đèn", "đèn bật sáng", "sáng bừng");
      if (p) return [{ do: "lights_on" }, p.split(" ").length];
      p = has("chập chờn", "nhấp nháy", "chớp tắt");
      if (p) return [{ do: "flicker", lastsSec: 1.6 }, p.split(" ").length];
      p = has("sấm nổ", "sét đánh", "chớp giật", "lóe sáng", "loé sáng", "chớp lóe");
      if (p) return [{ do: "flash" }, p.split(" ").length];
      if (screen) {
        const about = words.slice(sentenceStart(i), i).some((w) => ["màn", "camera", "hình", "phút", "ô"].includes(w.word));
        p = has("nhiễu", "nhiễu sóng", "nhiễu trắng");
        if (p) return [{ do: "screen", target: screen.id, state: "static" }, p.split(" ").length];
        p = has("trắng xóa", "trắng xoá");
        if (p && about) return [{ do: "screen", target: screen.id, state: "white" }, 2];
        p = has("hóa xám", "hoá xám", "xám đặc", "mất sạch tín", "mất tín hiệu");
        if (p) return [{ do: "screen", target: screen.id, state: "gray" }, p.split(" ").length];
        p = has("bật lên", "hiện lên", "hiện ra", "nhảy ra");
        if (p && words.slice(sentenceStart(i), i).some((w) => ["khung", "chữ", "thông", "cảnh", "dòng"].includes(w.word))) return [{ do: "screen", target: screen.id, state: "alert" }, 2];
      }
      const door = scene.environment_items.find((e) => ["structure_frosted_glass_door", "structure_wooden_latch_door"].includes(e.asset_id));
      if (door && has("cửa mở", "cửa bật mở", "cửa hé", "cửa từ từ mở")) return [{ do: "open", target: door.asset_id }, 2];
      if (door && previous.includes("tiếng") && has("gõ cửa", "gõ", "đập cửa")) return [{ do: "shake", target: door.asset_id, lastsSec: 1.4 }, 1];
      return undefined;
    })();
    if (event && !negated) {
      cues.push({ kind: "event", words: quote(i, event[1]), at, event: event[0] });
      if (event[0].do === "shake" && people[0]) cues.push({ kind: "action", words: quote(i, event[1]), at: at + 0.35, actorId: people[0].id, action: { do: "listen", mood: "suspicious" } });
      for (let k = 0; k < event[1]; k++) taken.add(i + k);
      if (!["lights_off", "lights_on"].includes(event[0].do)) continue;
    }

    // Người
    const verb = VERBS.flatMap((v) => v.says.filter((p) => match(i, p)).map((p) => ({ v, n: p.split(" ").length }))).sort((a, b) => b.n - a.n)[0];
    if (verb && !negated && !(previous.at(-1) === "tiếng") && people.length) {
      const who = doer(i);
      const { v, n } = verb;
      const clause: string[] = [];
      for (let k = i + n; k < Math.min(words.length, i + n + 5); k++) { clause.push(words[k].word); if (/[,.;:!?…]$/.test(words[k].raw)) break; }
      const thing = v.needs?.includes("thing") ? thingNamed(scene, clause) : undefined;
      const took = who && [...cues].reverse().find((c) => c.actorId === who.id && ["pick_up", "put_down"].includes(c.action?.do ?? ""))?.action;
      const earlier = who?.actions?.filter((x) => x.atSec < at && (x.do === "pick_up" || x.do === "put_down" || x.hold)).at(-1);
      const holding = who && (took ? took.do === "pick_up" : earlier ? earlier.do !== "put_down" && earlier.hold !== "none" : Boolean(who.heldItem && who.heldItem !== "none"));
      // "cầm cây đèn đi vào" khi tay đã cầm sẵn cây đèn thì không nhấc thêm lần nữa
      const already = thing?.hold && who?.heldItem === thing.hold && !took && !earlier;
      const lacks = (v.near && !clause.some((w) => v.near!.includes(w))) || v.needs?.some((q) => (q === "thing" ? !thing || already : q === "held" ? !holding : q === "table" ? !hasTable(scene) : q === "door" ? !hasDoor(scene) : !screen));
      const seated = who && /sitting/.test(who.pose);
      if (who && !lacks && !(v.do === "sit_down" && seated) && !(v.do === "stand_up" && !seated && !/kneel|squat/.test(who.pose))) {
        const after = words.slice(i + n, i + n + 7).map((w) => w.word);
        const on = screen && ["lean_in", "type", "drag", "look_at"].includes(v.do) ? screen.id : undefined;
        if (v.do === "look_at" && !on) cues.push({ kind: "action", words: quote(i, n), at, actorId: who.id, action: { do: "look_down", mood: v.mood } });
        else cues.push({ kind: "action", words: quote(i, n), at, actorId: who.id, action: { do: v.do, ...(v.mood ? { mood: v.mood } : {}), ...(on ? { on } : {}), ...(v.hold ? { hold: v.hold } : {}), ...(thing ?? {}), ...(v.do === "put_down" && clause.some((w) => ["đất", "sàn", "nền"].includes(w)) ? { on: "ground" } : {}), ...(MOVES[v.do] ? destination(scene, who, v.do, after, at) : {}) } });
        for (let k = 0; k < n; k++) taken.add(i + k);
        continue;
      }
    }
    if (negated || !people.length) continue;
    const felt = MOOD_WORDS.find(([, list]) => list.some((p) => match(i, p)));
    if (felt) {
      const who = doer(i);
      if (who) cues.push({ kind: "mood", words: quote(i, 2), at, actorId: who.id, mood: felt[0] });
    }
  }
  return cues;
}

/** "bước tới cửa": đi tới cửa. Không nói tới đâu thì đi một quãng vừa phải về phía còn trống */
function destination(scene: DirectorSceneScript, who: ActorConfig, move: ActorActionId, after: string[], at: number): Pick<ActorAction, "toSlot" | "toOffsetX"> {
  const here = evaluateActorAtTime(who, at, scene.duration_sec || 6);
  const x = here.groundCoords.x;
  const find = (words: string[], ids: RegExp) => (after.some((w) => words.includes(w)) ? scene.environment_items.find((e) => ids.test(e.asset_id)) : undefined);
  const goal = find(["cửa"], /door|gate/) ?? find(["bàn", "quầy", "máy"], /desk|table|counter/) ?? find(["tủ", "kệ"], /cabinet|locker|wardrobe|shelves/) ?? find(["sổ"], /window/) ?? find(["giếng"], /well/) ?? find(["miếu", "am"], /shrine/);
  const to = goal && getSlotCoordinates(goal.slot, goal.offsetX).x;
  let end: number;
  if (move === "back_away") end = x + (here.facing === "left" ? 1 : -1) * 130;
  else if (to !== undefined && Math.abs(to - x) > 160) end = to + Math.sign(x - to) * 120;
  else {
    const dir = here.facing === "left" ? -1 : 1;
    const step = move === "run" ? 420 : move === "pace" ? 260 : 210;
    end = x + dir * step;
    if (end < 160 || end > 1760) end = x - dir * step;
  }
  end = Math.max(140, Math.min(1780, end));
  return { toSlot: who.slot, toOffsetX: Math.round(end - getSlotCoordinates(who.slot).x) };
}

/** Các việc cùng loại: JSON ghi "reach" cho chữ "với tay" hay "grab" cho chữ "nắm chặt" đều tính là đã có */
const KIN: ActorActionId[][] = [
  ["walk", "run", "sneak", "stagger", "limp", "pace", "back_away"], ["reach", "reach_up", "touch", "grab", "pick_up", "lift_person", "pull", "push"], ["freeze", "startle", "recoil", "shiver", "feel"],
  ["look_at", "look_up", "look_down", "look_back", "look_around", "turn", "peek", "listen"], ["type", "drag", "write", "search", "read"], ["sob", "cover_face", "wipe_tears", "hold_head"], ["talk", "talk_low"], ["slam", "punch", "knock"], ["open_door", "unlock", "push", "pull", "reach"], ["lean_in", "look_at"],
];
const akin = (a: ActorActionId, b: ActorActionId) => a === b || KIN.some((g) => g.includes(a) && g.includes(b));

const covered = (scene: DirectorSceneScript, cue: Cue): boolean => {
  if (cue.kind === "event") return Boolean(scene.events?.some((e) => e.do === cue.event!.do && (e.do !== "screen" || e.state === cue.event!.state) && Math.abs(e.atSec - cue.at) < 2.5));
  const who = scene.actors.find((a) => a.id === cue.actorId);
  if (!who) return true;
  if (cue.kind === "mood") return Boolean(who.actions?.some((a) => (a.mood || GESTURES[a.do]?.mood) && Math.abs(a.atSec - cue.at) < 2.5));
  if (cue.action && MOVES[cue.action.do] && who.motion) return true;
  return Boolean(who.actions?.some((a) => akin(a.do, cue.action!.do) && (Math.abs(a.atSec - cue.at) < 1.8 || (a.atSec < cue.at && a.atSec + (a.lastsSec ?? 0) > cue.at))));
};

const CLOSE: CameraShotType[] = ["bust", "face", "eyes", "hands", "feet", "close_up", "extreme_close_up"];
/** Nên có mấy góc máy cho một cảnh dài chừng này */
export const anglesFor = (duration: number) => (duration < 5 ? 1 : duration < 9 ? 2 : duration < 19 ? Math.min(5, Math.round(duration / 3.4)) : Math.min(7, Math.round(duration / 3.8)));

export interface SceneCheck {
  scene_id: string;
  title: string;
  score: number;
  /** Từng chỗ thiếu, viết cho người làm phim đọc và cho AI sửa */
  issues: string[];
  /** Động tác mà tay không có gì để chạm */
  misses: string[];
  /** Cũng những chỗ đó, viết cho người đang sửa cảnh: không có mã, và chỉ ra chỗ cần bấm vào */
  problems: SceneProblem[];
}
export interface SceneProblem {
  text: string;
  /** Giây nên tua tới */
  at?: number;
  where: "actor" | "camera" | "events";
  actorId?: string;
  /** Hình nhìn từ bên ngoài thêm được cho cảnh này. Chỉ thêm khi người dùng bấm */
  outside?: OutsideShot;
}

/** Chấm một cảnh, chỉ tính những gì JSON tự ghi (bỏ qua phần công cụ thêm, trừ khi `withAuto`). */
export function checkScene(raw: DirectorSceneScript, withAuto = false): SceneCheck {
  const scene = withAuto ? raw : stripAuto(raw);
  const duration = scene.duration_sec || 6;
  const long = (Math.round(duration * 10) / 10).toLocaleString("vi-VN");
  const out: SceneCheck = { scene_id: scene.scene_id, title: scene.title ?? scene.scene_id, score: 100, issues: [], misses: [], problems: [] };
  if ((scene.perspective ?? "side_stage") !== "side_stage") return out;
  const lose = (points: number, issue: string, problem?: SceneProblem) => { out.score -= points; out.issues.push(issue); if (problem) out.problems.push(problem); };
  const cues = readNarration(scene);
  const frames = scene.camera?.keyframes ?? [];
  const want = anglesFor(duration);
  const angles = Math.max(1, frames.length);

  if (isSceneOfPeople(scene)) {
    const people = scene.actors.filter(canAct);
    const lead = people[0]?.id;
    const nameOf = (id?: string) => scene.actors.find((a) => a.id === id)?.name ?? "Nhân vật";
    const most = Math.max(...people.map((a) => (a.actions?.length ?? 0) + (a.motion ? 1 : 0)));
    const wanted = duration < 5 ? 1 : 2;
    if (most < wanted) lose(most === 0 ? 30 : 15, most === 0 ? `Nhân vật không làm gì suốt ${long} giây. Cần ít nhất ${wanted} động tác trong "actions".` : `Mới có ${most} động tác trong ${long} giây, cần ít nhất ${wanted}.`, { text: most === 0 ? `Nhân vật đứng yên suốt ${long} giây` : `Mới có ${most} động tác trong ${long} giây`, where: "actor", actorId: lead });
    const missing = cues.filter((c) => c.kind !== "mood" && !covered(scene, c));
    const total = cues.filter((c) => c.kind !== "mood").length;
    if (missing.length) {
      out.score -= Math.round((20 * missing.length) / total);
      missing.forEach((c) => {
        out.issues.push(`Lời kể có "${c.words}" mà hình chưa làm: thêm ${suggest(c)}.`);
        out.problems.push(unseenCue(c));
      });
    }
    const feels = people.some((a) => a.actions?.some((x) => x.mood || GESTURES[x.do]?.mood));
    if (!feels && duration >= 5) lose(15, `Tâm trạng không đổi lần nào. Đặt "mood" lúc mở cảnh rồi đổi bằng "mood" trong một mục "actions".`, { text: "Tâm trạng không đổi suốt cảnh", where: "actor", actorId: lead });
    const close = frames.some((k) => CLOSE.includes(k.shot) || (k.zoom ?? 0) >= 2.8 || k.target_prop) || CLOSE.includes(scene.camera?.shot ?? "wide");
    if (!close && duration >= 6) lose(15, `Không có góc cận nào. Thêm "face", "bust", "hands" vào nhân vật, hoặc "close_up" kèm "target_prop" vào món đồ được nhắc.`, { text: "Không có góc cận nào", where: "camera" });
    // Trong ô tô không ai đi lại để với đồ: chỗ ngồi do car.ts xếp
    const inCar = placeOf(scene) === "car";
    if (inCar) out.issues.push(...carNotes(scene));
    const notes = inCar ? [] : settleScene(scene).notes;
    out.misses = notes.filter((n) => n.miss).map((n) => `${n.text}, lúc giây ${n.atSec.toFixed(1)}. Thêm món đó vào cảnh, hoặc đổi động tác khác.`);
    out.misses.forEach((m) => lose(10, m));
    notes.filter((n) => n.miss).forEach((n) => out.problems.push({ text: n.text, at: n.atSec, where: "actor", actorId: n.actorId }));
    notes.filter((n) => n.moved > 90).forEach((n) => out.problems.push({ text: `${nameOf(n.actorId)} đứng xa món cần chạm, công cụ đã đưa lại gần`, at: n.atSec, where: "actor", actorId: n.actorId }));
    notes.filter((n) => n.moved > 90).forEach((n) => out.issues.push(`${scene.actors.find((a) => a.id === n.actorId)?.name ?? n.actorId} đứng quá xa món cần chạm lúc giây ${n.atSec.toFixed(1)} (lệch ${n.moved}px). Công cụ đã tự đưa lại gần.`));
    if (angles < want) lose(Math.round((20 * (want - angles)) / Math.max(1, want - 1)), `Dài ${long} giây mà có ${angles} góc máy, cần ${want}.`, { text: `Dài ${long} giây mà chỉ có ${angles} góc máy, nên có ${want}`, where: "camera" });
  } else {
    if (angles < Math.min(want, 3)) lose(45, `Cảnh không người, dài ${long} giây mà có ${angles} góc máy. Cần ${Math.min(want, 3)} góc, mỗi góc nhìn một thứ khác.`, { text: `Dài ${long} giây mà chỉ có ${angles} góc máy, nên có ${Math.min(want, 3)}`, where: "camera" });
    const missing = cues.filter((c) => c.kind === "event" && !covered(scene, c));
    missing.forEach((c) => {
      out.issues.push(`Lời kể có "${c.words}" mà hình chưa làm: thêm ${suggest(c)}.`);
      out.problems.push(unseenCue(c));
    });
    if (!scene.events?.length && duration >= 6) lose(25, `Cảnh không người mà không có gì xảy ra. Thêm "events": đèn chập chờn, chớp loé, đồ vật hiện ra hoặc rung.`, { text: "Cảnh không có người mà cũng không có gì xảy ra", where: "events" });
  }
  // Thứ đang được kể mà hình không cho thấy: nặng hơn thiếu một động tác, vì người xem không hiểu chuyện gì
  const unseen = unseenIn(scene);
  unseen.slice(0, 3).forEach((u) => {
    const name = u.body ? nameIn(scene, u.id) : spanName(scene, u.id);
    const reason = u.why === "covered" ? "bị người đứng che" : u.why === "small" ? "quá nhỏ trên hình" : "ở ngoài khung hình";
    const fix = u.body ? `{"shot": "medium", "target_actor_id": "${u.id}", "onWords": "${u.words}"}` : `{"shot": "close_up", "target_prop": "${u.id}", "onWords": "${u.words}"}`;
    lose(10, `Lời kể nhắc "${u.words}" mà lúc đó ${name} ${reason}. Thêm vào "camera.keyframes": ${fix}.`, { text: `Lời kể nhắc "${u.words}" mà lúc đó ${name} ${reason}`, at: u.at, where: "camera" });
  });
  out.score = Math.max(0, out.score);
  return out;
}

const nameIn = (s: DirectorSceneScript, id: string) => s.actors.find((a) => a.id === id)?.name ?? id;
const unseenCue = (c: Cue): SceneProblem => ({ text: `Lời kể có "${c.words}" mà hình chưa làm`, at: c.at, where: c.kind === "event" ? "events" : "actor", actorId: c.actorId });

const suggest = (c: Cue) => {
  const item = c.kind === "event" ? c.event! : c.action!;
  const { do: doing, toOffsetX: _x, ...rest } = item as ActorAction;
  return `${JSON.stringify({ do: doing, onWords: c.words, ...rest })} vào "${c.kind === "event" ? "events" : `actions" của "${c.actorId}`}"`;
};

export const filmScore = (scenes: DirectorSceneScript[], withAuto = false) =>
  scenes.length ? Math.round(scenes.reduce((n, s) => n + checkScene(s, withAuto).score * (s.duration_sec || 6), 0) / scenes.reduce((n, s) => n + (s.duration_sec || 6), 0)) : 0;

/** Lời nhắc dán thẳng cho AI. Chỉ xin lại những cảnh yếu, yếu nhất trước, tối đa 8 cảnh một lượt */
export function repairPrompt(scenes: DirectorSceneScript[], limit = 8): { text: string; count: number } {
  const weak = scenes.map((s) => checkScene(s)).filter((c) => c.score < 85 && c.issues.length);
  const picked = [...weak].sort((a, b) => a.score - b.score).slice(0, limit);
  const list = weak.filter((w) => picked.includes(w));
  const text = [
    `Công cụ vừa chấm JSON, ${list.length} cảnh dưới đây còn giống tranh hơn phim. Hãy viết lại đúng ${list.length} cảnh này.`,
    ``,
    `Luật sửa:`,
    `- Trả về một khối \`\`\`json\`\`\` duy nhất, là mảng gồm đủ ${list.length} cảnh, mỗi cảnh đầy đủ mọi trường.`,
    `- Giữ nguyên từng chữ: scene_id, dialogue, duration_sec, theme, lighting, environment_items, details, và id, base, costume, màu, đồ trên người của nhân vật.`,
    `- Chỉ sửa: mood và actions của nhân vật, events, camera.keyframes, sfx.`,
    `- Mọi onWords phải chép nguyên văn 2 đến 4 chữ liền nhau trong dialogue của chính cảnh đó.`,
    `- Chỉ dùng mã có trong skill và từ điển.`,
    ``,
    ...list.flatMap((c) => [`CẢNH ${c.scene_id} (${c.title}), ${c.score}/100 điểm:`, ...c.issues.map((i) => `- ${i}`), ``]),
  ].join("\n");
  return { text: text.trim(), count: list.length };
}

// ---------------------------------------------------------------------------------------------- tự bù

export interface Addition {
  /** Khoá ổn định để bật tắt từng chỗ */
  key: string;
  text: string;
}

/** Phần tiếng do JSON hoặc người dùng ghi. Người dùng đã tự chọn nhạc khác thì giữ lựa chọn đó */
function ownAudio({ auto_music, sfx: _s, ...audio }: SceneAudioConfig, sfx: AudioSfxCue[] | undefined): SceneAudioConfig {
  return { ...audio, ...(auto_music && audio.music === auto_music.to ? { music: auto_music.from } : {}), ...(sfx ? { sfx } : {}) };
}

export const stripAuto = (s: DirectorSceneScript): DirectorSceneScript => {
  const keep = <T extends { auto?: boolean }>(list: T[] | undefined) => { const left = list?.filter((x) => !x.auto); return left?.length ? left : undefined; };
  return {
    ...s,
    actors: s.actors.map((a) => (a.actions?.some((x) => x.auto) ? { ...a, actions: keep(a.actions) } : a)),
    ...(s.events ? { events: keep(s.events) } : {}),
    ...(s.camera?.keyframes?.some((k) => k.auto) ? { camera: { ...s.camera, keyframes: keep(s.camera.keyframes) } } : {}),
    ...(s.audio && (s.audio.sfx?.some((c) => c.auto) || s.audio.auto_music) ? { audio: ownAudio(s.audio, keep(s.audio.sfx)) } : {}),
  };
};
/** Bỏ phần tự thêm để tính lại, trừ những chỗ người dùng đã tự quyết: ở đó còn gì thì giữ nấy */
function stripForRefill(s: DirectorSceneScript): DirectorSceneScript {
  const clean = stripAuto(s);
  if (!s.by_hand?.length) return clean;
  const { auto_music: _m, ...ownMusic } = s.audio ?? {};
  const audio = clean.audio && {
    ...clean.audio,
    ...(isByHand(s, "sfx") && s.audio?.sfx ? { sfx: s.audio.sfx } : {}),
    ...(isByHand(s, "music") ? { music: ownMusic.music } : {}),
  };
  return {
    ...clean,
    actors: clean.actors.map((a, i) => (isByHand(s, `act:${a.id}`) ? s.actors[i] : a)),
    ...(isByHand(s, "events") && s.events ? { events: s.events } : {}),
    ...(isByHand(s, "camera") && s.camera ? { camera: s.camera } : {}),
    ...(audio ? { audio } : {}),
  };
}
export const countAuto = (s: DirectorSceneScript) =>
  s.actors.reduce((n, a) => n + (a.actions?.filter((x) => x.auto).length ?? 0), 0) + (s.events?.filter((e) => e.auto).length ?? 0) + (s.camera?.keyframes?.filter((k) => k.auto).length ?? 0) + (s.audio?.sfx?.filter((c) => c.auto).length ?? 0) + (s.audio?.auto_music ? 1 : 0);

/** Việc nhỏ hợp cảnh để lấp quãng trống, không kể thêm điều truyện không nói */
function smallBusiness(scene: DirectorSceneScript, a: ActorConfig, mood: MoodId): ActorAction[] {
  const screen = screenOf(scene);
  const x = getSlotCoordinates(a.slot, a.offsetX).x;
  const near = (px: number) => screen && Math.abs(getSlotCoordinates(screen.slot, screen.offsetX).x - x) < px;
  const paper = /note|book|ledger|envelope|documents|map|sheet|photo/.test(a.heldItem ?? "");
  const handsFull = Boolean(a.heldItem && a.heldItem !== "none");
  const at = (d: ActorActionId, extra: Partial<ActorAction> = {}): ActorAction => ({ do: d, atSec: 0, ...extra });
  const seated = /sitting/.test(a.pose);
  const list: ActorAction[] = [];
  if (near(190)) list.push(at("lean_in", { on: screen!.id }));
  if (near(700)) list.push(at("look_at", { on: screen!.id }));
  if (paper) list.push(at("read"), at("look_up"));
  if (seated && hasTable(scene) && a.heldItem?.includes("pen")) list.push(at("write"));
  const byMood: Partial<Record<MoodId, ActorActionId[]>> = {
    afraid: ["look_back", "hug_self", "listen"], shocked: ["cover_mouth", "look_around"], sad: ["sigh", "look_down", "wipe_tears"], crying: ["wipe_tears", "sob"],
    suspicious: ["look_around", "think", "listen"], happy: ["look_up", "nod"], angry: ["cross_arms", "shake_head"], tired: ["rub_eyes", "sigh"], determined: ["fix_clothes", "look_up"],
  };
  list.push(...(byMood[mood] ?? ["look_around", "think", "look_down"]).map((d) => at(d as ActorActionId)));
  // Tay đang cầm đồ thì đừng đưa lên mặt
  const toFace: ActorActionId[] = ["think", "listen", "cover_mouth", "rub_eyes", "wipe_tears", "sob", "hug_self", "cross_arms", "fix_clothes"];
  return handsFull ? [...list.filter((m) => !toFace.includes(m.do)), at("look_around"), at("look_down"), at("look_back")].filter((m, i, all) => all.findIndex((o) => o.do === m.do) === i) : list;
}

/**
 * Thêm những gì cảnh còn thiếu. `skip` là các khoá người dùng đã tắt.
 * Thứ tự: việc lời kể nói, tâm trạng, việc nhỏ cho quãng trống, rồi góc máy đặt đúng lúc các việc đó xảy ra.
 */
export function fillScene(input: DirectorSceneScript, film: { genre?: FilmGenreId; index?: number } = {}, skip: ReadonlySet<string> = new Set()): { scene: DirectorSceneScript; added: Addition[] } {
  const clean = stripForRefill(input);
  const decided = (a: ActorConfig) => isByHand(clean, `act:${a.id}`);
  if ((clean.perspective ?? "side_stage") !== "side_stage") return { scene: clean, added: [] };
  const scene: DirectorSceneScript = { ...clean, actors: clean.actors.map((a) => ({ ...a, ...(a.actions ? { actions: [...a.actions] } : {}) })), events: [...(clean.events ?? [])] };
  const duration = scene.duration_sec || 6;
  const added: Addition[] = [];
  // Luôn lên đủ kế hoạch trước rồi mới gỡ những chỗ người dùng tắt, nên tắt một chỗ không làm các chỗ khác nhảy lung tung
  const owner = new Map<object, string>();
  const moodOwner = new Map<object, string>();
  let tag = "";
  const allow = (key: string, text: string) => { tag = `${scene.scene_id}|${key}`; added.push({ key: tag, text }); return true; };
  const round = (t: number) => Math.round(Math.max(0, t) * 100) / 100;
  const who = (a: ActorConfig) => a.name ?? a.id.replace(/^(char|nv|actor)_/, "").split("_").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
  const add = (a: ActorConfig, x: ActorAction) => {
    const item: ActorAction = { ...x, atSec: round(x.atSec), auto: true };
    owner.set(item, tag);
    a.actions = [...(a.actions ?? []), item].sort((p, q) => p.atSec - q.atSec);
  };
  const addEvent = (e: SceneEvent) => { const item: SceneEvent = { ...e, atSec: round(e.atSec), auto: true }; owner.set(item, tag); scene.events!.push(item); };
  const clock = (t: number) => `giây ${t.toFixed(1)}`;

  // 1. Lời kể nói mà JSON chưa làm
  const cues = readNarration(scene);
  for (const c of cues) {
    if (covered(scene, c) || c.at > duration - 0.5) continue;
    if (c.kind === "event") {
      if (isByHand(clean, "events")) continue;
      if (allow(`e${c.at}`, `${EVENT_NAMES[c.event!.do]} ở chữ "${c.words}"`)) addEvent({ ...c.event!, atSec: c.at });
      continue;
    }
    const a = scene.actors.find((p) => p.id === c.actorId)!;
    if (decided(a)) continue;
    if (c.kind === "mood") {
      if (allow(`m${a.id}${c.at}`, `${who(a)}: nét mặt ${MOODS[c.mood!].name.toLowerCase()} ở chữ "${c.words}"`)) {
        const same = a.actions?.find((x) => Math.abs(x.atSec - c.at) < 0.7 && !x.mood);
        if (same?.auto) { same.mood = c.mood; moodOwner.set(same, tag); } else add(a, { do: "feel", atSec: c.at, mood: c.mood });
      }
      continue;
    }
    if (a.actions?.some((x) => !x.auto && !MOVES[x.do] && !MOVES[c.action!.do] && Math.abs(x.atSec - c.at) < 0.7)) continue;
    if (allow(`a${a.id}${c.at}`, `${who(a)}: ${actionName(c.action!.do).toLowerCase()} ở chữ "${c.words}"`)) add(a, { ...c.action!, atSec: c.at });
  }

  const people = scene.actors.filter(canAct);
  const lead = people.find((p) => p.id === (scene.camera?.keyframes?.find((k) => k.target_actor_id)?.target_actor_id ?? scene.camera?.target_actor_id)) ?? people[0];
  const music = scene.audio?.music;
  const inferred: MoodId | undefined = (music && music !== "none" ? MOOD_BY_MUSIC[music] : undefined) ?? (film.genre ? MOOD_BY_GENRE[film.genre] : undefined);

  // 2. Tâm trạng phải đổi ít nhất một lần
  if (lead && !decided(lead) && duration >= 5 && inferred && !lead.actions?.some((x) => x.mood || GESTURES[x.do]?.mood)) {
    const from = startingMood(lead);
    // Căng thẳng thì tăng dần, không tự nguội đi giữa cảnh
    const ladder: MoodId[] = ["suspicious", "afraid", "shocked"];
    const rung = ladder.indexOf(from);
    const rising = rung >= 0 && ladder.includes(inferred) && ladder.indexOf(inferred) <= rung;
    const to: MoodId = rising ? ladder[rung + 1] ?? "afraid" : inferred !== from ? inferred : from === "sad" ? "tired" : from === "happy" ? "neutral" : "determined";
    const beat = [...(scene.events ?? []).map((e) => e.atSec + 0.25), ...(lead.actions ?? []).map((x) => x.atSec)].filter((t) => t > 1.2 && t < duration - 1.5).sort((p, q) => Math.abs(p - duration * 0.55) - Math.abs(q - duration * 0.55))[0] ?? duration * 0.5;
    if (allow(`mood${lead.id}`, `${who(lead)}: nét mặt chuyển từ ${MOODS[from].name.toLowerCase()} sang ${MOODS[to].name.toLowerCase()} lúc ${clock(beat)}`)) {
      const same = lead.actions?.find((x) => x.auto && Math.abs(x.atSec - beat) < 0.3);
      if (same) { same.mood = to; moodOwner.set(same, tag); } else add(lead, { do: "feel", atSec: beat, mood: to });
    }
  }

  // 3. Quãng trống hơn 3,5 giây: cho một việc nhỏ
  const lines = linesOf(scene);
  people.forEach((a, i) => {
    if (decided(a) || a.view === "back" || a.facialAction === "talking_jaw" || a.speaks || a.pose === "pose_hugging") return;
    const menu = smallBusiness(scene, a, a.actions?.find((x) => x.mood)?.mood ?? inferred ?? "neutral").filter((m) => !a.actions?.some((x) => x.do === m.do));
    const motionEnd = a.motion ? Math.min(duration, a.motion.endTimeSec ?? duration) : 0;
    let turn = (film.index ?? 0) + i;
    for (let guard = 0; guard < 4 && menu.length; guard++) {
      // Bản chép mới mỗi vòng, vì đường đi được nhớ theo từng nhân vật
      const now = { ...a };
      const own = (a.actions ?? []).filter((x) => x.do !== "feel");
      const busy = [a.motion ? motionEnd : 0, ...own.map((x) => x.atSec), duration].sort((p, q) => p - q);
      // Việc nhỏ chỉ được chen vào sau khi việc trước làm xong, đi thì phải tới nơi đã
      const freeFrom = (from: number, to: number) => {
        const doing = own.filter((x) => Math.abs(x.atSec - from) < 0.01);
        if (!doing.length) return from === 0 ? 0.4 : from + Math.min(2, (to - from) / 2);
        const done = Math.max(...doing.map((x) => legsOf(now, duration).find((l) => l.action === x)?.end ?? x.atSec + (x.lastsSec ?? 1.2)));
        return Math.max(from + Math.min(2, (to - from) / 2), done + 0.2);
      };
      let best: [number, number] = [0, 0];
      for (let k = 0; k + 1 < busy.length; k++) if (busy[k + 1] - busy[k] > best[1] - best[0] && freeFrom(busy[k], busy[k + 1]) < busy[k + 1] - 1.2) best = [busy[k], busy[k + 1]];
      if (best[1] - best[0] < (i === 0 ? 3.5 : 5)) break;
      const at = freeFrom(...best);
      if (at > duration - 1.2) break;
      // Đang nghe người khác nói thì không quay đi chỗ khác
      if (lines.some((l) => at > l.from - 0.4 && at < l.to)) for (let k = menu.length - 1; k >= 0; k--) if (["look_back", "look_around", "turn"].includes(menu[k].do)) menu.splice(k, 1);
      if (!menu.length) break;
      const [m] = menu.splice(turn++ % menu.length, 1);
      if (!allow(`s${a.id}${m.do}`, `${who(a)}: ${actionName(m.do).toLowerCase()} lúc ${clock(at)}`)) continue;
      add(a, { ...m, atSec: at, ...(POSTURES[m.do] ? {} : { lastsSec: Math.min(2.4, duration - at) }) });
    }
  });

  // Cảnh không người mà chẳng có gì động: đèn trong cảnh hụt sáng một nhịp. Phim vui, phim ban ngày thì thôi
  if (!isByHand(clean, "events") && !people.length && !scene.events!.length && duration >= 6 && !["happy"].includes(inferred ?? "") && !/golden|day|clear|sunrise/.test(scene.lighting.sky_preset)) {
    const lamp = scene.details?.find((d) => /lamp|bulb|lantern/.test(d.asset_id));
    const at = duration * 0.62;
    if (lamp && allow("lamp", `Đèn trong cảnh chập chờn lúc ${clock(at)}`)) addEvent({ do: "flicker", target: lamp.id, atSec: at, lastsSec: 1.4 });
  }

  // 4. Góc máy
  const camera = scene.camera ?? { shot: "wide" as CameraShotType };
  // Đang đổi nét thì để yên cho tới khi nét chuyển xong
  const shift = camera.focus?.shift_to ? camera.focus : camera.keyframes?.length === 1 && camera.keyframes[0].focus?.shift_to ? camera.keyframes[0].focus : undefined;
  const quietUntil = shift ? (shift.shiftAtSec ?? duration / 2) + (shift.shiftDurationSec ?? 1) + 1.2 : 0;
  // Cảnh dài thì khung qua vai vẫn cần thêm góc khác xen vào
  const special = camera.keyframes?.some((k) => (k.foreground?.type === "shoulder" && duration < 12) || (k.focus?.shift_to && !shift));
  const want = people.length ? anglesFor(duration) : Math.min(3, anglesFor(duration));
  if (!isByHand(clean, "camera") && !special && !scene.actors.some((a) => a.idle === "still" && !/lying|slumped/.test(a.pose))) {
    const { keyframes, motion: _m, ...opening } = camera;
    const frames: CameraKeyframe[] = keyframes?.length ? keyframes.map((k) => ({ ...k, ...(k.motion ? { motion: { ...k.motion } } : {}) })) : [{ ...opening, shot: camera.shot ?? "wide", startTimeSec: 0, transition: "cut", ...(camera.motion ? { motion: { ...camera.motion } } : {}) }];
    interface Beat { at: number; frame: Partial<CameraKeyframe> & { shot: CameraShotType }; text: string; weight: number }
    const beats: Beat[] = [];
    const propIds = new Set([...(scene.details ?? []).map((d) => d.id), ...scene.environment_items.map((e) => e.asset_id)]);
    const nameOf = (id: string): string => {
      const d = scene.details?.find((x) => x.id === id);
      const full = (d ? DETAIL_RULES[d.asset_id]?.name : STRUCTURE_RULES[id as StructureId]?.name) ?? id;
      return full.split(/[\s(]+/).slice(0, 4).join(" ").toLowerCase();
    };
    for (const e of scene.events ?? []) if (e.target && propIds.has(e.target)) beats.push({ at: e.atSec - 0.25, frame: { shot: "close_up", target_prop: e.target }, text: `cận ${nameOf(e.target)}`, weight: 3 });
    for (const a of people) {
      if (a.view === "back") continue;
      const id = { target_actor_id: a.id };
      for (const x of a.actions ?? []) {
        if (["type", "write", "drag", "slam", "knock", "unlock", "open_door", "light_lighter", "pick_up", "lift_person", "grab", "reach", "search", "touch", "read"].includes(x.do)) beats.push({ at: x.atSec - 0.2, frame: { shot: "hands", ...id }, text: `cận tay ${who(a)}`, weight: 3 });
        else if (x.mood || GESTURES[x.do]?.mood) beats.push({ at: x.atSec - 0.3, frame: { shot: x.mood === "shocked" ? "eyes" : "face", ...id }, text: `cận ${x.mood === "shocked" ? "mắt" : "mặt"} ${who(a)}`, weight: 4 });
        else if (MOVES[x.do]) beats.push({ at: x.atSec + 0.1, frame: { shot: "feet", ...id }, text: `cận chân ${who(a)}`, weight: 2 });
        else if (x.on && x.on !== "none" && propIds.has(x.on)) beats.push({ at: x.atSec + 0.7, frame: { shot: "close_up", target_prop: x.on }, text: `cận ${nameOf(x.on)}`, weight: 2 });
        else beats.push({ at: x.atSec - 0.2, frame: { shot: "bust", ...id }, text: `cận ngực ${who(a)}`, weight: 1 });
      }
    }
    const views: Beat["frame"][] = lead && lead.view !== "back"
      ? [{ shot: "medium", target_actor_id: lead.id, angle: "low", motion: { type: "drift" } }, { shot: "bust", target_actor_id: lead.id }, { shot: "medium_wide", target_actor_id: lead.id, angle: "high" }]
      : [
          ...scene.environment_items.map((e): Beat["frame"] => ({ shot: "medium", target_prop: e.asset_id, motion: { type: "push_in", endZoom: 2.3 } })),
          ...(scene.details ?? []).filter((d) => !d.slot.startsWith("air") && !/puddle|droplet|footprint|cobweb|aura|mist/.test(d.asset_id)).map((d): Beat["frame"] => ({ shot: "close_up", target_prop: d.id, motion: { type: "drift" } })),
          { shot: "medium_wide", target_slot: "center", angle: "high", motion: { type: "drift" } },
          { shot: "wide", target_slot: "center", zoom: 1.25, motion: { type: "push_in", endZoom: 1.5 } },
        ];
    const key = (f?: Partial<CameraKeyframe>) => `${f?.shot}|${f?.target_prop ?? f?.target_actor_id ?? f?.target_slot ?? ""}`;
    // Thứ đang được kể mà hình chưa cho thấy: cắt sang nó đúng lúc được nhắc, trước khi lo tới các góc khác
    const seenAlready = new Set<string>();
    for (let guard = 0, shots = 0; guard < 6 && shots < 3; guard++) {
      frames.sort((p, q) => p.startTimeSec - q.startTimeSec);
      const now: DirectorSceneScript = { ...scene, camera: { ...opening, shot: camera.shot ?? "wide", keyframes: frames.map((f) => ({ ...f })) } };
      const told = unseenIn(now, scene).find((u) => !seenAlready.has(u.id));
      if (!told) break;
      seenAlready.add(told.id);
      let at = Math.max(told.at - 0.15, quietUntil);
      const k = frames.findLastIndex((f) => f.startTimeSec <= at);
      const next = frames[k + 1]?.startTimeSec ?? duration;
      // Góc đang quay phải ở lại đủ lâu, góc mới cũng vậy
      if (k >= 0 && at - frames[k].startTimeSec < 1.2) at = frames[k].startTimeSec + 1.2;
      // Sắp cắt sang góc khác rồi thì vào sớm hơn một chút cho kịp nhìn
      if (next - at < 1.3) at = next - 1.4;
      if (Math.abs(at - told.at) > 1.6 || at < quietUntil || (k >= 0 && at - frames[k].startTimeSec < 1.15)) continue;
      const shot = shotFor(scene, told);
      const item: CameraKeyframe = { startTimeSec: Math.round(at * 10) / 10, transition: "cut", ...shot, auto: true };
      const stay = told.body ? 3 : 2.4;
      // Nhìn đủ rồi thì trả lại đúng góc JSON đang quay dở
      const back: CameraKeyframe | undefined = next - at > stay + 1.6 ? { ...frames[Math.max(0, k)], startTimeSec: Math.round((at + stay) * 10) / 10, transition: "cut", auto: true, motion: undefined } : undefined;
      const tried = [...frames, item, ...(back ? [back] : [])];
      const works = !unseenIn({ ...now, camera: { ...now.camera!, keyframes: tried.sort((p, q) => p.startTimeSec - q.startTimeSec) } }, scene).some((u) => u.id === told.id);
      if (!works) continue;
      allow(`seen${told.id}`, `Góc máy cho thấy ${told.body ? nameIn(scene, told.id) : spanName(scene, told.id)} ở chữ "${told.words}"`);
      owner.set(item, tag);
      if (back) owner.set(back, tag);
      frames.push(item, ...(back ? [back] : []));
      shots++;
    }
    let view = film.index ?? 0;
    // Thêm góc cho đỡ đứng hình mà lại cắt khỏi thứ đang được kể thì thôi
    const missed = (list: CameraKeyframe[]) => unseenIn({ ...scene, camera: { ...opening, shot: camera.shot ?? "wide", keyframes: [...list].sort((p, q) => p.startTimeSec - q.startTimeSec) } }, scene).length;
    let missedNow = missed(frames);
    const refused = new Set<Beat>();
    for (let guard = 0; frames.length < want && guard < 14; guard++) {
      frames.sort((p, q) => p.startTimeSec - q.startTimeSec);
      let k = 0;
      const until = (i: number) => frames[i + 1]?.startTimeSec ?? duration;
      frames.forEach((f, i) => { if (until(i) - f.startTimeSec > until(k) - frames[k].startTimeSec) k = i; });
      const [from, to] = [frames[k].startTimeSec, until(k)];
      if (to - from < 3) break;
      const mid = Math.max((from + to) / 2, quietUntil);
      if (mid > to - 1.3) break;
      const fits = beats.filter((b) => !refused.has(b) && b.at > Math.max(from + 1.4, quietUntil) && b.at < to - 1.3 && key(b.frame) !== key(frames[k]) && key(b.frame) !== key(frames[k + 1])).sort((p, q) => q.weight - p.weight || Math.abs(p.at - mid) - Math.abs(q.at - mid));
      let pick: Beat | undefined = fits[0];
      if (!pick) {
        const options = views.filter((v) => key(v) !== key(frames[k]) && key(v) !== key(frames[k + 1]));
        const fromClose = CLOSE.includes(frames[k].shot);
        const v = options.filter((o) => fromClose !== CLOSE.includes(o.shot))[0] ?? options[view++ % Math.max(1, options.length)];
        if (!v) break;
        pick = { at: mid, frame: v, text: v.target_prop ? `cận ${nameOf(v.target_prop)}` : v.shot === "bust" ? "cận ngực" : v.shot === "wide" ? "toàn cảnh, tiến vào chậm" : v.angle === "low" ? "trung cảnh, máy thấp" : "góc rộng từ trên cao", weight: 0 };
        views.splice(views.indexOf(v), 1);
      }
      refused.add(pick);
      const cut = Math.round(pick.at * 10) / 10;
      const item: CameraKeyframe = { startTimeSec: cut, transition: "cut", ...pick.frame, auto: true };
      const after = missed([...frames, item]);
      if (after > missedNow) continue;
      if (!allow(`k${pick.frame.shot}${pick.at.toFixed(1)}`, `Góc máy ${pick.text} lúc ${clock(pick.at)}`)) continue;
      missedNow = after;
      owner.set(item, tag);
      frames.push(item);
    }
    const kept = frames.filter((f) => !skip.has(owner.get(f) ?? "")).sort((p, q) => p.startTimeSec - q.startTimeSec);
    kept.forEach((f, i) => {
      const cut = kept[i + 1]?.auto ? kept[i + 1].startTimeSec : undefined;
      if (cut === undefined || !f.motion) return;
      if (f.motion.endTimeSec !== undefined && f.motion.endTimeSec > cut) f.motion.endTimeSec = cut;
      if (f.motion.startTimeSec !== undefined && f.motion.startTimeSec >= cut) delete f.motion;
    });
    if (kept.some((f) => f.auto)) scene.camera = { ...opening, shot: camera.shot, keyframes: kept };
  }

  // 5. Tiếng va chạm, đúng lúc tay chạm vào vật. Bản ghi tiếng gõ có năm nhát, chỉ lấy một nhát cho mỗi lần chạm
  const sounds: { cue: AudioSfxCue; from?: string; own: string }[] = [];
  const ownSounds = isByHand(clean, "sfx");
  if (!ownSounds) settleScene(scene).actors.forEach((settled, i) => {
    settled.actions?.forEach((x) => {
      const hits = !x.touch || x.onActor ? [] : x.do === "slam" ? [0.25] : x.do === "knock" ? [0.43, 1.15, 1.87].filter((t) => t < (x.lastsSec ?? 2.4)) : x.do === "open_door" ? [0.6] : [];
      const id: SoundEffectId = x.do === "open_door" ? "sfx_door_creak" : "sfx_wooden_knock";
      if (!hits.length || scene.audio?.sfx?.some((c) => c.id === id && Math.abs(c.atTimeSec - x.atSec) < 2)) return;
      const source = scene.actors[i].actions?.filter((y) => y.do === x.do).sort((p, q) => Math.abs(p.atSec - x.atSec) - Math.abs(q.atSec - x.atSec))[0];
      if (!source) return;
      allow(`sfx${scene.actors[i].id}${x.do}${source.atSec}`, `Tiếng ${x.do === "slam" ? "đập bàn" : x.do === "knock" ? "gõ cửa" : "cửa mở"} lúc ${clock(x.atSec + hits[0])}`);
      hits.filter((t) => x.atSec + t < duration - 0.1).forEach((t) => sounds.push({ own: tag, from: owner.get(source), cue: { id, atTimeSec: round(x.atSec + t), ...(id === "sfx_wooden_knock" ? { durationSec: 0.16 } : {}), volume: x.do === "slam" ? 1.5 : x.do === "knock" ? 1 : 0.7, auto: true } }));
    });
  });
  // 5b. Tiếng động lời kể có nhắc tới mà cảnh chưa có
  const noises = ownSounds ? [] : soundsTold(scene);
  noises.forEach((n) => {
    if ([...(scene.audio?.sfx ?? []), ...sounds.map((s) => s.cue)].some((c) => c.id === n.cue.id && Math.abs(c.atTimeSec - n.cue.atTimeSec) < 4)) return;
    allow(`noise${n.cue.id}`, `${n.name} ở chữ "${n.words}"`);
    sounds.push({ own: tag, cue: { ...n.cue, auto: true } });
  });
  const heard = sounds.filter((s) => !skip.has(s.own) && !skip.has(s.from ?? "")).map((s) => s.cue);
  if (heard.length) scene.audio = { ...(scene.audio ?? quietAudio(scene)), sfx: [...(scene.audio?.sfx ?? []), ...heard].sort((p, q) => p.atTimeSec - q.atTimeSec) };

  const off = (item: object, by: Map<object, string>) => skip.has(by.get(item) ?? "");
  for (const a of scene.actors) {
    if (!a.actions) continue;
    a.actions = a.actions.flatMap((x): ActorAction[] => {
      const { mood: _m, ...plain } = x;
      if (off(x, owner)) return moodOwner.has(x) && !off(x, moodOwner) ? [{ do: "feel", atSec: x.atSec, mood: x.mood, auto: true }] : [];
      return [off(x, moodOwner) ? plain : x];
    });
    if (!a.actions.length) delete a.actions;
  }
  scene.events = scene.events!.filter((e) => !off(e, owner));
  if (!scene.events.length) delete scene.events;
  if (!added.some((a) => !skip.has(a.key))) return { scene: clean, added };
  // Cho qua lại khâu kiểm tra để phần thêm vào cũng hợp lệ như mọi JSON khác
  const valid = validateDirectorScript(JSON.parse(JSON.stringify(scene))).normalized;
  // Khâu kiểm tra làm tròn độ dài cảnh. Cảnh đã khớp giọng đọc thì phải giữ đúng từng phần giây, không thì giọng bị cắt cụt
  return { scene: valid ? { ...valid, ...(clean.duration_sec ? { duration_sec: clean.duration_sec } : {}) } : clean, added };
}

/** Mấy cảnh đang nạp nằm đâu trong phim. `film` là cả phim sau khi ghép, `spots[k]` là chỗ của cảnh thứ k */
export interface FilmPlace { film: DirectorSceneScript[]; spots: number[] }
/** Bù cho cả phim. `skip` là các khoá người dùng đã tắt. `place` có khi chỉ nạp một phần phim: để biết nhạc quanh đó đang chạy ra sao */
export function fillFilm(scenes: DirectorSceneScript[], skip: ReadonlySet<string> = new Set(), genre?: FilmGenreId, place: FilmPlace = { film: scenes, spots: scenes.map((_, k) => k) }): { scenes: DirectorSceneScript[]; added: Addition[][] } {
  const kind = place.film.find((s) => s.genre)?.genre ?? genre;
  const out = scenes.map((s, index) => fillScene(s, { genre: kind, index: Math.max(0, place.spots[index]) }, skip));
  const added = out.map((o) => o.added);
  const whole = [...place.film];
  place.spots.forEach((at, k) => { if (at >= 0) whole[at] = out[k].scene; });
  const plan = varyMusic(whole, kind);
  const tuned = place.spots.map((at) => plan[at]);
  tuned.forEach((m, i) => { if (m) added[i] = [...added[i], { key: `${scenes[i].scene_id}|nhạc`, text: `Đổi nhạc sang "${MUSIC_NAMES[m]}", vì một bản nhạc đang chạy quá lâu` }]; });
  return {
    scenes: out.map(({ scene }, i) => (tuned[i] && !skip.has(`${scenes[i].scene_id}|nhạc`) ? { ...scene, audio: { ...scene.audio, auto_music: { from: scene.audio!.music!, to: tuned[i]! }, music: tuned[i]! } } : scene)),
    added,
  };
}
