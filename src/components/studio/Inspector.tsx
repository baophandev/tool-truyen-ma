import React from "react";
import { Copy, Footprints, Plus, Trash2 } from "lucide-react";
import type {
  AccentColorId, AccentPartId, CarConfig, CarEventId, CarSceneryId, CarSeatId, CarViewId, ActorAction, ActorActionId, ActorConfig, CameraKeyframe, CameraMotionType, CameraShotType, CameraTransitionType, CharacterBaseId, CharacterFaceId, CharacterPoseId, CostumeId,
  DetailId, DirectorSceneScript, FacingDirection, FilmToneId, HeadItemId, HeldHand, HeldItemId, KeyLightId, KeySideId, LegItemId, MoodId, MusicId, OutsideShot, PlaceId, SceneEvent, SceneEventId, ScreenState, ShoulderItemId,
  SkyPresetId, StructureId, TabletopPropId, ThemeId, WeatherEffectId, CameraShakeIntensity,
} from "../../engine/types";
import { ACTION_IDS, actionName, MOVES, POSTURES } from "../../engine/acting";
import { resolveSceneMusic } from "../../engine/AudioSynthesizer";
import { CAMERA_SHOT_PRESETS } from "../../engine/cameraUtils";
import { applyCharacterToActor, loadStoredNamedCharacters } from "../../engine/characterPresets";
import { GROUND_Y } from "../../engine/constants";
import { settleScene, surfacesOf } from "../../engine/contacts";
import { isWindowItem } from "../../engine/hangings";
import { HEAD_ITEM_CATALOG, LEG_ITEM_CATALOG, SHOULDER_ITEM_CATALOG } from "../../engine/graphics/BodySocketItems";
import { HELD_ITEM_CATALOG } from "../../engine/graphics/HandheldItems";
import { TABLETOP_PROP_CATALOG } from "../../engine/graphics/TabletopLayer";
import { getDefaultCostumeForBase, getSlotCoordinates } from "../../engine/layoutRouter";
import { coordsToSlotAssignment, DETAIL_RULES, findOpenGroundX, getAllowedSlotsForActor, getAllowedSlotsForDetail, getSlotType, isAirPose, STRUCTURE_RULES } from "../../engine/placementRules";
import { OUTSIDE_BUILDINGS, OUTSIDE_PLACES, outsideName, outsideSpan } from "../../engine/outside";
import { KEY_LIGHT_NAMES, PLACES, placeOf, TONES, VALID_KEY_LIGHTS, VALID_PLACES, VALID_TONES } from "../../engine/places";
import { layersOf, patchActor, patchDetail, patchEntity, patchStructure, placeEntity, restack, sameEntity, setSceneDuration, whereEntity, type SceneEntity } from "../../engine/sceneEdits";
import { EVENT_IDS, EVENT_NAMES, SCREEN_NAMES } from "../../engine/sceneEvents";
import { MOOD_IDS, MOODS } from "../../engine/silhouette/expression";
import { ACCENT_COLOR_CATALOG } from "../../engine/silhouette/style";
import { ACCENT_PART_CATALOG } from "../../engine/silhouette/wardrobe";
import { CAR_EVENTS, CAR_SCENERIES, CAR_SEATS, CAR_VIEWS, carCamera, riderOf, seatCar, VALID_CAR_EVENTS } from "../../engine/car";
import { getCachedVoiceEntry } from "../../engine/ttsService";
import { BASE_OPTIONS, CAMERA_MOTION_OPTIONS, COSTUME_OPTIONS, FACE_OPTIONS, MOVING_POSE_OPTIONS, POSE_OPTIONS, SHAKE_OPTIONS, shortLabel, SKY_OPTIONS, THEME_OPTIONS, WEATHER_OPTIONS, type Option } from "../assetOptions";
import { CameraOperatorControls } from "../CameraOperatorControls";
import { MUSIC_LABELS, SceneSoundPanel } from "../SceneSoundPanel";
import { IdPick, IdTag } from "./IdTag";
import { AddLook, Look } from "./Look";
import { SoundFields } from "./Sounds";
import { SFX_NAMES } from "../../engine/soundDirect";
import { ActorPicture, DetailPicture, HeldPicture, NonePicture, ScenePicture, StructurePicture, TabletopPicture, TargetPicture, type Crop } from "./pictures";
import { assetIn, assetOfEntity, endOfAction, lengthOf, nameOfActor, nameOfEntity, patchAction, patchEvent, patchShot, retimeShot, sfxOf, shotsOf, targetsIn, tenth, withSfx, withShots, type Change, type Selection } from "./edits";
import { canWalk, isMove, type WalkOrder, routeOf, setStopPose, setTravel, type StopKey } from "./walk";
import { button, primary, Fold, Note, Num, percent, Pick, Slide, Text, Tick, type Choice } from "./ui";

export interface InspectorProps {
  scene: DirectorSceneScript;
  /** Số thứ tự để đọc, bắt đầu từ 1 */
  number: number;
  selection: Selection;
  onSelect: (sel: Selection) => void;
  onChange: Change;
  /** Chỉ chỗ tới trên hình cho một người */
  onGo: (order: WalkOrder) => void;
  /** Đổi đồ trên người của một nhân vật ở mọi cảnh */
  onDressEverywhere: (actor: ActorConfig, patch: Partial<ActorConfig>) => void;
  onUseMusicForWholeFilm: (music: MusicId, volume: number) => void;
  /** Mở hộp chép món đang chọn sang cảnh khác. Thiếu khi phim chỉ có một cảnh */
  onCopy?: (entity: SceneEntity) => void;
  onRestoreScene?: () => void;
  onOpenFullPanel: () => void;
  sceneTools: React.ReactNode;
}

/** Các tư thế đứng được ở một điểm trên đường đi. Dừng lại rồi thì không còn dáng đang bước */
export const posesAt = (key: StopKey): Choice[] =>
  short(POSE_OPTIONS.filter(([id]) => !isAirPose(id) && id !== "pose_piggyback_ride" && (key === "start" || (id !== "pose_walking" && id !== "pose_running"))));
const short = <T extends string>(options: Option<T>[]): Choice[] => options.map(([id, label]) => [id, shortLabel(label)]);
const catalog = (list: { id: string; name: string }[]): Choice[] => list.map((x) => [x.id, x.name]);
const SIDES: Choice[] = [["left", "Trái"], ["right", "Phải"]];
const SHOTS = (Object.keys(CAMERA_SHOT_PRESETS) as CameraShotType[]).map((id): Choice => [id, shortLabel(CAMERA_SHOT_PRESETS[id].name)]);
const CUTS: Choice[] = [["cut", "Cắt thẳng"], ["smooth", "Lướt mượt sang"], ["whip", "Quất máy sang"], ["blink", "Chớp mắt"]];
const SCENE_CUTS: Choice[] = [["", "Cắt thẳng"], ["fade_black", "Hiện dần từ màn đen"], ["dip_red", "Loé đỏ"], ["vignette_close", "Mở dần từ tâm"], ["flash_white", "Loé trắng"], ["smooth", "Lướt mượt"]];
const EASES: Choice[] = [["ease_in_out", "Êm cả hai đầu"], ["linear", "Đều"], ["ease_in", "Chậm rồi nhanh"], ["ease_out", "Nhanh rồi hãm"]];
const moods: Choice[] = MOOD_IDS.map((id) => [id, MOODS[id].name]);
const STRUCTURES = Object.entries(STRUCTURE_RULES).map(([id, r]): Choice => [id, r.name]);
const DETAILS = Object.entries(DETAIL_RULES).map(([id, r]): Choice => [id, r.name]);
export const structurePicture = (id: string) => (id === "none" ? <NonePicture /> : <StructurePicture id={id as StructureId} />);
export const detailPicture = (id: string) => <DetailPicture id={id as DetailId} />;
/** Hình của chính người đó sau khi đổi một thứ */
export const wearing = (actor: ActorConfig, field: keyof ActorConfig, crop?: Crop) => (id: string) => <ActorPicture actor={{ ...actor, [field]: id || undefined }} crop={crop} />;
export const holding = (actor: ActorConfig) => (id: string) => <HeldPicture actor={{ ...actor, heldItem: (id || "none") as HeldItemId }} />;
export const doing = (actor: ActorConfig) => (id: string, hot: boolean) => <ActorPicture actor={actor} crop="fit" action={id as ActorActionId} moving={hot} />;
/** Các dáng lúc đi, dùng chung cho mọi loại đoạn đi */
export const TRAVELS: Choice[] = [
  ...(Object.keys(MOVES) as ActorActionId[]).filter((id) => id !== "pace").map((id): Choice => [id, actionName(id)]),
  ...short(MOVING_POSE_OPTIONS.filter(([id]) => !isAirPose(id) && id !== "pose_walking" && id !== "pose_running")),
];
export const travelName = (id: string) => [...TRAVELS, ...short(MOVING_POSE_OPTIONS)].find(([t]) => t === id)?.[1] ?? id;
export const travelling = (actor: ActorConfig) => (id: string, hot = false) =>
  <ActorPicture actor={actor} crop="fit" action={MOVES[id as ActorActionId] ? (id as ActorActionId) : "walk"} travel={MOVES[id as ActorActionId] ? undefined : (id as CharacterPoseId)} moving={hot} />;
export const groupOfTravel = (id: string) => (MOVES[id as ActorActionId] ? "Bước chân" : "Dáng khác");
export const groupOfAction = (id: string) => (MOVES[id as ActorActionId] ? "Đi lại" : POSTURES[id as ActorActionId] ? "Đổi dáng" : "Cử chỉ, việc đang làm");
const ROOM_EVENTS: SceneEventId[] = ["lights_off", "lights_on", "flicker", "flash"];

const Title: React.FC<{ name: string; note?: string; id?: string }> = ({ name, note, id }) => (
  <div>
    <h1 className="m-0 text-xl leading-tight font-semibold text-ink">{name}</h1>
    {note && <p className="m-0 mt-1 text-[13px] text-ink2">{note}</p>}
    <IdTag key={id} id={id} className="mt-1 -ml-2" />
  </div>
);
const Remove: React.FC<{ name: string; onClick: () => void }> = ({ name, onClick }) => (
  <button type="button" className={`${button} self-start text-danger!`} onClick={onClick}><Trash2 className="w-4 h-4" />{name}</button>
);

const CopyTo: React.FC<{ onCopy?: (entity: SceneEntity) => void; entity: SceneEntity }> = ({ onCopy, entity }) => onCopy && (
  <button type="button" className={button} onClick={() => onCopy(entity)}><Copy className="w-4 h-4" />Chép sang cảnh khác</button>
);

/** Chỗ đứng theo pixel, độ to nhỏ và lớp trước sau. Dùng chung cho người, đồ và công trình */
const PlaceFold: React.FC<{ scene: DirectorSceneScript; entity: SceneEntity; onChange: Change; children?: React.ReactNode }> = ({ scene, entity, onChange, children }) => {
  const at = whereEntity(scene, entity);
  if (!at) return null;
  const layers = layersOf(scene);
  const layer = layers.findIndex((l) => sameEntity(l.entity, entity));
  const place = (x: number, y: number) => onChange(placeEntity(scene, entity, x, y), `Đã dời ${nameOfEntity(scene, entity)}`);
  return (
    <Fold name="Vị trí và lớp trước sau">
      <Note>Kéo trực tiếp trên hình là nhanh nhất. Muốn nhích từng chút thì bấm phím mũi tên, giữ thêm Shift để đi bước dài.</Note>
      <div className="grid grid-cols-2 gap-2">
        <Num name="Từ mép trái (0 đến 1920)" value={at.x} min={80} max={1840} step={10} onSet={(x) => place(x!, at.y)} />
        {entity.type !== "structure" && <Num name="Cao hơn mặt đất" value={GROUND_Y - at.y} min={0} max={660} step={5} onSet={(h) => place(at.x, GROUND_Y - h!)} />}
      </div>
      <div className="flex gap-2">
        <button type="button" className={`${button} flex-1`} disabled={layer === layers.length - 1} onClick={() => onChange(restack(scene, entity, 1), "Đã đưa ra trước")}>Đưa ra trước</button>
        <button type="button" className={`${button} flex-1`} disabled={layer === 0} onClick={() => onChange(restack(scene, entity, -1), "Đã đưa ra sau")}>Đưa ra sau</button>
      </div>
      {children}
    </Fold>
  );
};

const ActorPanel: React.FC<InspectorProps & { actor: ActorConfig }> = ({ scene, number, actor, onChange, onSelect, onDressEverywhere, onGo, onCopy }) => {
  const [everywhere, setEverywhere] = React.useState(true);
  const name = nameOfActor(actor);
  const set = (patch: Partial<ActorConfig>, what: string) => onChange(patchActor(scene, actor.id, patch), `Đã đổi ${what} của ${name}`);
  const dress = (patch: Partial<ActorConfig>, what: string) => (everywhere ? onDressEverywhere(actor, patch) : set(patch, what));
  const inCar = placeOf(scene) === "car";
  const notes = React.useMemo(() => (inCar ? [] : settleScene(scene).notes.filter((n) => n.actorId === actor.id)), [scene, actor.id, inCar]);
  const others = scene.actors.filter((a) => a.id !== actor.id && !a.carried_by);
  const furniture = [...new Set(scene.environment_items.map((e) => e.asset_id))].map((id): Choice => [id, STRUCTURE_RULES[id]?.name ?? id]);
  return (
    <>
      <Title name={name} note={`Đổi ở đây chỉ ảnh hưởng cảnh ${number}`} id={actor.id} />
      {inCar && <Pick name="Ngồi ở đâu trong xe" value={actor.car_seat ?? ""} options={[["", `Tự chọn (${CAR_SEATS[riderOf(seatCar(scene), actor.id)?.spot ?? "back"].toLowerCase()})`], ...Object.entries(CAR_SEATS)]} onPick={(v) => set({ car_seat: (v || undefined) as CarSeatId | undefined }, "chỗ ngồi")} />}
      {canWalk(actor) && !inCar && <button type="button" className={primary} onClick={() => onGo({ actorId: actor.id, move: "walk" })}><Footprints className="w-4 h-4" />Cho đi tới…</button>}
      <Look name="Tư thế" picture={wearing(actor, "pose", "fit")} value={actor.pose} options={short(POSE_OPTIONS)} onPick={(v) => {
        // Đang có đường đi thì chỉ đổi tư thế ở điểm A, các điểm sau giữ nguyên
        if (routeOf(scene, actor.id).length > 1 && !isAirPose(v as CharacterPoseId) && v !== "pose_piggyback_ride") {
          const next = setStopPose(scene, actor.id, "start", v as CharacterPoseId);
          return onChange(next.scene, next.label);
        }
        set({ pose: v as CharacterPoseId, carried_by: v === "pose_piggyback_ride" ? others[0]?.id : undefined }, "tư thế");
      }} />
      {actor.pose === "pose_piggyback_ride" && <Pick name="Người cõng" value={actor.carried_by ?? ""} options={[["", "Chưa chọn"], ...others.map((a): Choice => [a.id, nameOfActor(a)])]} onPick={(v) => set({ carried_by: v || undefined }, "người cõng")} />}
      <Pick name="Quay mặt sang" value={actor.facing} options={SIDES} onPick={(v) => set({ facing: v as FacingDirection }, "hướng mặt")} />
      <Look name="Tâm trạng lúc mở cảnh" title="Tâm trạng" picture={wearing(actor, "mood", "face")} value={actor.mood ?? ""} options={[["", "Theo khuôn mặt"], ...moods]} onPick={(v) => set({ mood: (v || undefined) as MoodId | undefined }, "tâm trạng")} />
      <Look name="Cầm trên tay" picture={holding(actor)} value={actor.heldItem ?? "none"} options={catalog(HELD_ITEM_CATALOG)} onPick={(v) => set({ heldItem: v as HeldItemId }, "đồ cầm tay")} />
      {notes.map((n, i) => <p key={i} className={`m-0 text-[13px] ${n.miss ? "text-danger" : "text-ink2"}`}>Giây {tenth(n.atSec).toLocaleString("vi-VN")}: {n.text}.</p>)}
      <div className="border-t border-line">
        <PlaceFold scene={scene} entity={{ type: "actor", id: actor.id }} onChange={onChange}>
          <Slide name="Kích thước" value={actor.scale ?? 1} min={0.4} max={1.8} step={0.05} show={percent} onSet={(scale) => set({ scale }, "kích thước")} />
          <Slide name="Độ rõ (thấp thì mờ như bóng ma)" value={actor.opacity ?? 1} min={0.1} max={1} step={0.05} show={percent} onSet={(opacity) => set({ opacity }, "độ rõ")} />
          <Look name="Ngồi, nằm trên" picture={structurePicture} value={actor.interact_with ?? "none"} options={[["none", "Không dựa vào món nào"], ...furniture]} onPick={(v) => set({ interact_with: v as StructureId }, "chỗ ngồi")} />
          <Pick name="Tay cầm đồ" value={actor.heldHand ?? "right"} options={[["right", "Tay phía trước"], ["left", "Tay phía sau"]]} onPick={(v) => set({ heldHand: v as HeldHand }, "tay cầm")} />
          <Tick name="Quay lưng về máy quay" on={actor.view === "back"} onSet={(on) => set({ view: on ? "back" : undefined }, "hướng lưng")} />
          <Tick name="Đứng im như tượng khi không có động tác" on={actor.idle === "still"} onSet={(on) => set({ idle: on ? "still" : undefined }, "cách đứng")} />
        </PlaceFold>
        <Fold open name="Trang phục, giữ chung cả phim">
          <Tick name={`Đổi ở mọi cảnh có ${name}`} on={everywhere} onSet={setEverywhere} />
          <Note>{everywhere ? "Chỉ những cảnh đang mặc giống cảnh này mới đổi theo. Hoàn tác một lần là trả lại hết." : `Chỉ đổi trong cảnh ${number}.`}</Note>
          <Look name="Quần áo" shape="tall" picture={wearing(actor, "costume")} value={actor.costume ?? getDefaultCostumeForBase(actor.base)} options={short(COSTUME_OPTIONS)} onPick={(v) => dress({ costume: v as CostumeId }, "quần áo")} />
          <Look name="Dáng người" shape="tall" picture={(id) => <ActorPicture actor={{ ...actor, base: id as CharacterBaseId }} />} value={actor.base} options={short(BASE_OPTIONS)} onPick={(v) => dress({ base: v as CharacterBaseId }, "dáng người")} />
          <Look name="Khuôn mặt, tóc" picture={wearing(actor, "face", "head")} value={actor.face} options={short(FACE_OPTIONS)} onPick={(v) => dress({ face: v as CharacterFaceId }, "khuôn mặt")} />
          <Look name="Trên vai" picture={wearing(actor, "shoulderItem", "shoulders")} value={actor.shoulderItem ?? "none"} options={catalog(SHOULDER_ITEM_CATALOG)} onPick={(v) => dress({ shoulderItem: v as ShoulderItemId }, "đồ trên vai")} />
          <Look name="Trên đầu" picture={wearing(actor, "headItem", "head")} value={actor.headItem ?? "none"} options={catalog(HEAD_ITEM_CATALOG)} onPick={(v) => dress({ headItem: v as HeadItemId }, "đồ trên đầu")} />
          <Look name="Ở chân" picture={wearing(actor, "legItem", "legs")} value={actor.legItem ?? "none"} options={catalog(LEG_ITEM_CATALOG)} onPick={(v) => dress({ legItem: v as LegItemId }, "đồ ở chân")} />
          <Look name="Màu nhận dạng" shape="tall" picture={wearing(actor, "accentColor")} value={actor.accentColor ?? "none"} options={catalog(ACCENT_COLOR_CATALOG)} onPick={(v) => dress({ accentColor: v as AccentColorId }, "màu nhận dạng")} />
          <Look name="Món mang màu đó" shape="tall" picture={wearing(actor, "accentPart")} value={actor.accentPart ?? "auto"} options={catalog(ACCENT_PART_CATALOG)} onPick={(v) => dress({ accentPart: v as AccentPartId }, "món mang màu")} />
        </Fold>
      </div>
      <CopyTo onCopy={onCopy} entity={{ type: "actor", id: actor.id }} />
      <Remove name="Bỏ người này khỏi cảnh" onClick={() => { onChange({ ...scene, actors: scene.actors.filter((a) => a.id !== actor.id).map((a) => (a.carried_by === actor.id ? { ...a, carried_by: undefined } : a)) }, `Đã bỏ ${name}`); onSelect({ kind: "scene" }); }} />
    </>
  );
};

const PropPanel: React.FC<InspectorProps & { entity: Exclude<SceneEntity, { type: "actor" }> }> = ({ scene, number, entity, onChange, onSelect, onCopy }) => {
  const name = nameOfEntity(scene, entity);
  const remove = (next: DirectorSceneScript) => { onChange(next, `Đã bỏ ${name}`); onSelect({ kind: "scene" }); };
  if (entity.type === "structure") {
    const item = scene.environment_items[entity.index];
    const set = (patch: Partial<typeof item>, label: string) => onChange(patchStructure(scene, entity.index, patch), label);
    return (
      <>
        <Title name={name} note={`Đồ lớn trong cảnh ${number}`} />
        <Look name="Là món" title="Đổi sang món khác" value={item.asset_id} options={STRUCTURES} picture={structurePicture} onPick={(id) => set({ asset_id: id as StructureId }, `Đã đổi sang ${STRUCTURE_RULES[id as StructureId].name}`)} />
        <Slide name="Kích thước" value={item.scale ?? 1} min={0.4} max={2} step={0.05} show={percent} onSet={(scale) => set({ scale }, `Đã đổi cỡ ${name}`)} />
        <Pick name="Quay sang" value={item.facing ?? "right"} options={SIDES} onPick={(v) => set({ facing: v as FacingDirection }, `Đã xoay ${name}`)} />
        <Tick name="Rung lắc suốt cảnh" on={Boolean(item.isShaking)} onSet={(on) => set({ isShaking: on || undefined }, `Đã đổi ${name}`)} />
        <div className="border-t border-line">
          <PlaceFold scene={scene} entity={entity} onChange={onChange} />
        </div>
        <CopyTo onCopy={onCopy} entity={entity} />
        <Remove name="Bỏ khỏi cảnh" onClick={() => remove({ ...scene, environment_items: scene.environment_items.filter((_, i) => i !== entity.index) })} />
      </>
    );
  }
  if (entity.type === "detail") {
    const item = scene.details!.find((d) => d.id === entity.id)!;
    const set = (patch: Partial<typeof item>, label: string) => onChange(patchDetail(scene, item.id, patch), label);
    const at = getSlotCoordinates(item.slot, item.offsetX, item.offsetY);
    const tops = surfacesOf(scene).filter((t) => t.id !== item.id);
    const under = getSlotType(item.slot) === "air" ? "air" : tops.find((t) => Math.abs(t.y - at.y) < 8 && at.x > t.x0 - 20 && at.x < t.x1 + 20)?.id ?? (Math.abs(at.y - GROUND_Y) < 4 ? "ground" : "free");
    const putOn = (id: string) => {
      const top = tops.find((t) => t.id === id);
      const x = top ? Math.max(top.x0 + 12, Math.min(top.x1 - 12, at.x)) : at.x;
      const to = coordsToSlotAssignment(x, GROUND_Y, getAllowedSlotsForDetail(item.asset_id).allowedSlots.filter((s) => getSlotType(s) === "ground"));
      set({ slot: to.slot, offsetX: to.offsetX, offsetY: top ? Math.round(top.y - GROUND_Y) : 0 }, `Đã đặt ${name} lên ${top ? top.name : "mặt đất"}`);
    };
    const spots: Choice[] = [["ground", "Mặt đất"], ...tops.map((t): Choice => [t.id, t.name]), ...(under === "free" ? [["free", "Chỗ tự đặt"] as Choice] : [])];
    return (
      <>
        <Title name={name} note="Kéo ngang thì vẫn nằm trên bàn, kéo lên xuống để nhấc hoặc hạ" />
        {under === "air" ? <Note>Món này đang treo trên cao.</Note> : <Look name="Nằm trên" idOf={(id) => (id === "ground" || id === "free" ? "" : assetIn(scene, id))} picture={(id) => (id === "ground" || id === "free" ? <NonePicture /> : <TargetPicture scene={scene} id={id} />)} value={under} options={spots} onPick={(v) => v !== "free" && putOn(v)} />}
        <Look name="Là món" title="Đổi sang món khác" value={item.asset_id} options={DETAILS} picture={detailPicture} onPick={(id) => set({ asset_id: id as DetailId }, `Đã đổi sang ${DETAIL_RULES[id as DetailId].name}`)} />
        <Slide name="Kích thước" value={item.scale ?? 1} min={0.3} max={2.5} step={0.05} show={percent} onSet={(scale) => set({ scale }, `Đã đổi cỡ ${name}`)} />
        <div className="border-t border-line">
          <PlaceFold scene={scene} entity={entity} onChange={onChange} />
        </div>
        <CopyTo onCopy={onCopy} entity={entity} />
        <Remove name="Bỏ khỏi cảnh" onClick={() => remove({ ...scene, details: scene.details!.filter((d) => d.id !== item.id) })} />
      </>
    );
  }
  const table = scene.tabletop_config!;
  const item = table.props.find((p) => p.id === entity.id)!;
  const set = (patch: Partial<typeof item>, label: string) => onChange({ ...scene, tabletop_config: { ...table, props: table.props.map((p) => (p.id === item.id ? { ...p, ...patch } : p)) } }, label);
  return (
    <>
      <Title name={name} note="Cảnh nhìn từ trên xuống mặt bàn, kéo món đồ tới đâu cũng được" />
      <Look name="Món đồ" picture={(id) => <TabletopPicture id={id as TabletopPropId} label={item.label} />} value={item.asset_id} options={catalog(TABLETOP_PROP_CATALOG)} onPick={(v) => set({ asset_id: v as TabletopPropId }, "Đã đổi món trên bàn")} />
      <Text name="Chữ trên món đồ" value={item.label ?? ""} onSet={(label) => set({ label: label || undefined }, "Đã đổi chữ trên món đồ")} />
      <Slide name="Kích thước" value={item.scale ?? 1} min={0.3} max={3} step={0.05} show={percent} onSet={(scale) => onChange(patchEntity(scene, entity, { scale }), `Đã đổi cỡ ${name}`)} />
      <Slide name="Xoay" value={item.rotation ?? 0} min={-180} max={180} step={1} show={(n) => `${n} độ`} onSet={(rotation) => set({ rotation }, `Đã xoay ${name}`)} />
      <CopyTo onCopy={onCopy} entity={entity} />
      <Remove name="Bỏ khỏi bàn" onClick={() => remove({ ...scene, tabletop_config: { ...table, props: table.props.filter((p) => p.id !== item.id) } })} />
    </>
  );
};

const LinePanel: React.FC<InspectorProps> = ({ scene, onChange }) => (
  <>
    <Title name="Lời kể" note="Phụ đề đổi theo ngay trên hình" />
    <Text name="Lời kể của cảnh" rows={6} value={scene.dialogue ?? ""} onSet={(dialogue) => onChange({ ...scene, dialogue }, "Đã sửa lời kể")} />
    {getCachedVoiceEntry(scene) && <Note>Cảnh này đã có giọng đọc. Sửa chữ thì phụ đề đổi, còn giọng vẫn đọc lời cũ cho tới khi bạn nạp giọng mới.</Note>}
    <Num name="Cảnh dài bao nhiêu giây" value={lengthOf(scene)} min={1} max={60} step={0.5} onSet={(n) => onChange(setSceneDuration(scene, n!), "Đã đổi độ dài cảnh")} />
  </>
);

const ShotPanel: React.FC<InspectorProps & { index: number }> = ({ scene, index, onChange, onSelect }) => {
  const shots = shotsOf(scene);
  const shot = shots[index];
  const end = shots[index + 1]?.startTimeSec ?? lengthOf(scene);
  const set = (patch: Partial<CameraKeyframe>, label = "Đã đổi góc máy") => onChange(patchShot(scene, index, patch), label);
  const zoom = shot.zoom ?? CAMERA_SHOT_PRESETS[shot.shot]?.defaultZoom ?? 1;
  const people = scene.actors.map((a): Choice => [`actor:${a.id}`, nameOfActor(a)]);
  const things = targetsIn(scene).filter(([id]) => !scene.actors.some((a) => a.id === id) && !scene.tabletop_config?.props.some((p) => p.id === id)).map(([id, name]): Choice => [`prop:${id}`, name]);
  const looking = shot.target_actor_id ? `actor:${shot.target_actor_id}` : shot.target_prop ? `prop:${shot.target_prop}` : "";
  return (
    <>
      <Title name={`Góc máy ${index + 1}`} note={`Từ giây ${tenth(shot.startTimeSec).toLocaleString("vi-VN")} đến giây ${tenth(end).toLocaleString("vi-VN")}`} />
      {shot.auto && <Note>Góc này do công cụ tự thêm vì JSON thiếu.</Note>}
      {/* Đổi cỡ cảnh thì bỏ mức phóng riêng, nếu không hình sẽ chẳng đổi */}
      <Look name="Cỡ cảnh" shape="wide" bare picture={(id) => <ScenePicture scene={patchShot({ ...scene, outside: undefined }, index, { shot: id as CameraShotType, zoom: undefined, motion: undefined })} at={shot.startTimeSec + (end - shot.startTimeSec) / 2} />} value={shot.shot} options={SHOTS} onPick={(v) => set({ shot: v as CameraShotType, zoom: undefined }, "Đã đổi cỡ cảnh")} />
      {placeOf(scene) === "car" && <Look name="Góc nhìn trong xe" shape="wide" bare picture={(id) => <ScenePicture scene={patchShot({ ...scene, outside: undefined }, index, { car_view: (id || undefined) as CarViewId | undefined })} at={shot.startTimeSec + (end - shot.startTimeSec) / 2} />} value={shot.car_view ?? ""} options={[["", `Tự chọn (${CAR_VIEWS[carCamera(seatCar(scene), scene.camera).shots[index]?.view ?? "front"].toLowerCase()})`], ...Object.entries(CAR_VIEWS)]} onPick={(v) => set({ car_view: (v || undefined) as CarViewId | undefined }, "Đã đổi góc nhìn trong xe")} />}
      <Look name="Nhìn vào" idOf={(id) => assetIn(scene, id.replace(/^(actor|prop):/, ""))} picture={(id) => (id ? <TargetPicture scene={scene} id={id.replace(/^(actor|prop):/, "")} /> : <NonePicture />)} value={looking} options={[["", "Cả sân khấu"], ...people, ...things]} onPick={(v) => set({ target_actor_id: v.startsWith("actor:") ? v.slice(6) : undefined, target_prop: v.startsWith("prop:") ? v.slice(5) : undefined, target_slot: undefined, pan_x: undefined, pan_y: undefined }, "Đã đổi chỗ máy nhìn")} />
      {index > 0 && <IdPick name="Chuyển sang góc này bằng" value={shot.transition ?? "cut"} options={CUTS} onPick={(v) => set({ transition: v as CameraTransitionType, transitionDurationSec: v === "smooth" ? shot.transitionDurationSec ?? 1 : undefined }, "Đã đổi cách chuyển góc")} />}
      <IdPick name="Máy chuyển động" value={shot.motion?.type ?? "static"} options={[["static", "Đứng yên"], ...short(CAMERA_MOTION_OPTIONS).filter(([id]) => id !== "static")]} onPick={(v) => set({ motion: v === "static" ? undefined : { startTimeSec: shot.startTimeSec, endTimeSec: end, easing: "ease_in_out", ...shot.motion, type: v as CameraMotionType } }, "Đã đổi chuyển động máy")} />
      <div className="border-t border-line">
        <Fold name="Chỉnh khung hình và giờ">
          <Slide name="Phóng to" value={zoom} min={0.5} max={20} step={0.1} show={(n) => `${n.toLocaleString("vi-VN")} lần`} onSet={(v) => set({ zoom: v }, "Đã đổi mức phóng")} />
          <Slide name="Dịch ngang" value={shot.pan_x ?? 0} min={-600} max={600} step={5} onSet={(v) => set({ pan_x: v || undefined }, "Đã dịch khung hình")} />
          <Slide name="Dịch dọc" value={shot.pan_y ?? 0} min={-400} max={400} step={5} onSet={(v) => set({ pan_y: v || undefined }, "Đã dịch khung hình")} />
          <Slide name="Nghiêng máy" value={shot.dutch_angle ?? 0} min={-25} max={25} step={1} show={(n) => `${n} độ`} onSet={(v) => set({ dutch_angle: v || undefined }, "Đã nghiêng máy")} />
          {index > 0 && <Num name="Bắt đầu ở giây" value={shot.startTimeSec} min={0} max={lengthOf(scene)} onSet={(t) => onChange(retimeShot(scene, index, t!), "Đã đổi giờ góc máy")} />}
          {shot.motion && (
            <>
              <Num name="Kết thúc ở mức phóng" value={shot.motion.endZoom} empty="Tự động" min={0.5} max={20} onSet={(endZoom) => set({ motion: { ...shot.motion!, endZoom } })} />
              <Pick name="Nhịp chuyển động" value={shot.motion.easing ?? "ease_in_out"} options={EASES} onPick={(v) => set({ motion: { ...shot.motion!, easing: v as "linear" } })} />
            </>
          )}
        </Fold>
        <Fold name="Rung máy, lấy nét, quay xuyên qua">
          <IdPick name="Rung máy" value={shot.shake ?? "none"} options={short(SHAKE_OPTIONS)} onPick={(v) => set({ shake: v as CameraShakeIntensity }, "Đã đổi độ rung")} />
          <CameraOperatorControls narrow perShot={shots.length > 1} scene={scene} value={shot} shake={shot.shake} duration={lengthOf(scene)} nameOfActor={nameOfActor} onChange={(patch) => set(patch)} />
        </Fold>
      </div>
      {shots.length > 1 && <Remove name="Bỏ góc máy này" onClick={() => { onChange(withShots(scene, shots.filter((_, i) => i !== index)), "Đã bỏ góc máy"); onSelect({ kind: "shot", index: Math.max(0, index - 1) }); }} />}
    </>
  );
};

const TravelLook: React.FC<Pick<InspectorProps, "scene" | "onChange"> & { actor: ActorConfig; stop: StopKey }> = ({ scene, actor, stop, onChange }) => {
  const travel = routeOf(scene, actor.id).find((s) => s.key === stop)?.travel;
  if (!travel) return null;
  return (
    <Look
      name="Dáng lúc đi" picture={travelling(actor)} groupOf={groupOfTravel} value={travel} options={TRAVELS}
      onPick={(v) => { const next = setTravel(scene, actor.id, stop, v); onChange(next.scene, next.label); }}
    />
  );
};

/** Tư thế ở chỗ tới */
const ArrivalLook: React.FC<Pick<InspectorProps, "scene" | "onChange"> & { actor: ActorConfig; stop: StopKey }> = ({ scene, actor, stop, onChange }) => {
  const pose = routeOf(scene, actor.id).find((s) => s.key === stop)?.pose;
  if (!pose) return null;
  return (
    <Look
      name="Tư thế khi tới nơi" picture={wearing(actor, "pose", "fit")} value={pose} options={posesAt(stop)}
      onPick={(v) => { const next = setStopPose(scene, actor.id, stop, v as CharacterPoseId); onChange(next.scene, next.label); }}
    />
  );
};

const ActionPanel: React.FC<InspectorProps & { actor: ActorConfig; index: number }> = ({ scene, actor, index, onChange, onSelect, onGo }) => {
  const action = actor.actions![index];
  const duration = lengthOf(scene);
  const set = (patch: Partial<ActorAction>, label = "Đã đổi động tác") => onChange(patchAction(scene, actor.id, index, patch), label);
  const walks = isMove(scene, actor.id, index);
  const target = (id: string) => (!id || id === "none" || id === "ground" ? <NonePicture /> : <TargetPicture scene={scene} id={id} />);
  const pickMove = (id: ActorActionId) => {
    // Đổi một động tác thường thành đi: phải biết đi tới đâu
    if (!walks && MOVES[id] && id !== "pace" && canWalk(actor)) return onGo({ actorId: actor.id, move: id, index });
    const at = MOVES[id] && !action.toSlot ? { toSlot: actor.slot, toOffsetX: actor.offsetX ?? 0 } : MOVES[id] ? {} : { toSlot: undefined, toOffsetX: undefined };
    set({ do: id, ...at }, `Đã đổi động tác thành: ${actionName(id).toLowerCase()}`);
  };
  return (
    <>
      <Title name={`Động tác của ${nameOfActor(actor)}`} note={`Từ giây ${tenth(action.atSec).toLocaleString("vi-VN")} đến giây ${tenth(endOfAction(actor, index, duration)).toLocaleString("vi-VN")}`} />
      {action.auto && <Note>Động tác này do công cụ tự thêm vì JSON thiếu.</Note>}
      {walks ? <TravelLook scene={scene} actor={actor} stop={index} onChange={onChange} /> : <Look name="Làm gì" picture={doing(actor)} groupOf={groupOfAction} value={action.do} options={ACTION_IDS.map((id): Choice => [id, actionName(id)])} onPick={(v) => pickMove(v as ActorActionId)} />}
      {MOVES[action.do]
        ? walks && (
          <>
            <ArrivalLook scene={scene} actor={actor} stop={index} onChange={onChange} />
            <Note>Kéo các điểm A, B trên hình để đổi chỗ đứng và chỗ tới, bấm vào để đổi tư thế.</Note>
            <div className="grid grid-cols-2 gap-2">
              <Num name="Bắt đầu ở giây" value={action.atSec} min={0} max={duration} onSet={(v) => set({ atSec: v! }, "Đã đổi giờ đi")} />
              <Num name="Đi trong (giây)" value={action.lastsSec} empty="Tự động" min={0.2} max={duration} onSet={(v) => set({ lastsSec: v }, "Đã đổi giờ đi")} />
            </div>
          </>
        )
        : <Look name="Chạm vào, nhìn vào" idOf={(id) => assetIn(scene, id)} picture={target} value={action.on ?? ""} options={[["", "Tự tìm món cần chạm"], ["none", "Không chạm vào đâu"], ...(action.do === "put_down" ? [["ground", "Đặt xuống đất"] as Choice] : []), ...targetsIn(scene).filter(([id]) => id !== actor.id)]} onPick={(v) => set({ on: v || undefined })} />}
      <Look name="Tâm trạng từ lúc này" title="Tâm trạng" picture={wearing(actor, "mood", "face")} value={action.mood ?? ""} options={[["", "Giữ nguyên"], ...moods]} onPick={(v) => set({ mood: (v || undefined) as MoodId | undefined }, "Đã đổi tâm trạng")} />
      <div className="border-t border-line">
        <Fold name="Giờ, hướng mặt, đổi đồ trên tay">
          {!walks && <div className="grid grid-cols-2 gap-2">
            <Num name="Bắt đầu ở giây" value={action.atSec} min={0} max={duration} onSet={(v) => set({ atSec: v! }, "Đã đổi giờ động tác")} />
            <Num name="Kéo dài (giây)" value={action.lastsSec} empty="Tự động" min={0.2} max={duration} onSet={(v) => set({ lastsSec: v }, "Đã đổi giờ động tác")} />
          </div>}
          <Pick name="Quay mặt sang" value={action.facing ?? ""} options={[["", "Giữ nguyên"], ...SIDES]} onPick={(v) => set({ facing: (v || undefined) as FacingDirection | undefined })} />
          <Look name="Đổi đồ trên tay thành" picture={holding(actor)} value={action.hold ?? ""} options={[["", "Giữ nguyên"], ...catalog(HELD_ITEM_CATALOG)]} onPick={(v) => set({ hold: (v || undefined) as HeldItemId | undefined })} />
        </Fold>
      </div>
      <Remove name={walks ? "Bỏ đoạn đi này" : "Bỏ động tác này"} onClick={() => {
        // Danh sách rỗng khác với không có: rỗng là đứng yên, không có là công cụ tự cho cử động nhỏ
        const left = actor.actions!.filter((_, i) => i !== index);
        onChange(patchActor(scene, actor.id, { actions: left.length ? left : undefined }), "Đã bỏ động tác");
        onSelect({ kind: "entity", entity: { type: "actor", id: actor.id } });
      }} />
    </>
  );
};

const MotionPanel: React.FC<InspectorProps & { actor: ActorConfig }> = ({ scene, actor, onChange, onSelect }) => {
  const motion = actor.motion!;
  const set = (patch: Partial<typeof motion>) => onChange(patchActor(scene, actor.id, { motion: { ...motion, ...patch } }), "Đã đổi cách đi");
  return (
    <>
      <Title name={`${nameOfActor(actor)} đi sang chỗ khác`} note="Kéo các điểm A, B trên hình để đổi chỗ đứng và chỗ tới, bấm vào để đổi tư thế" />
      <ArrivalLook scene={scene} actor={actor} stop="motion" onChange={onChange} />
      {canWalk(actor) ? <TravelLook scene={scene} actor={actor} stop="motion" onChange={onChange} /> : <Look name="Dáng lúc đi" picture={wearing(actor, "pose", "fit")} value={motion.movingPose ?? actor.pose} options={short(MOVING_POSE_OPTIONS.filter(([id]) => isAirPose(id) === isAirPose(actor.pose)))} onPick={(v) => set({ movingPose: v as CharacterPoseId })} />}
      <Pick name="Nhịp đi" value={motion.easing ?? "ease_in_out"} options={EASES} onPick={(v) => set({ easing: v as "linear" })} />
      <Tick name="Tự quay mặt về phía đang đi" on={motion.autoFaceTarget !== false} onSet={(on) => set({ autoFaceTarget: on })} />
      <Remove name="Bỏ đoạn đi này" onClick={() => { onChange(patchActor(scene, actor.id, { motion: undefined }), "Đã bỏ đoạn đi"); onSelect({ kind: "entity", entity: { type: "actor", id: actor.id } }); }} />
    </>
  );
};

const EventPanel: React.FC<InspectorProps & { index: number }> = ({ scene, index, onChange, onSelect }) => {
  const event = scene.events![index];
  const duration = lengthOf(scene);
  const set = (patch: Partial<SceneEvent>, label = "Đã đổi sự kiện") => onChange(patchEvent(scene, index, patch), label);
  const room = ROOM_EVENTS.includes(event.do);
  const become = (id: string): Partial<SceneEvent> => ({ do: id as SceneEventId, target: ROOM_EVENTS.includes(id as SceneEventId) ? event.target : event.target ?? targetsIn(scene)[0]?.[0], state: id === "screen" ? event.state ?? "static" : undefined });
  return (
    <>
      <Title name="Chuyện xảy ra trong cảnh" note={`Lúc giây ${tenth(event.atSec).toLocaleString("vi-VN")}`} />
      {event.auto && <Note>Sự kiện này do công cụ tự thêm vì JSON thiếu.</Note>}
      <Look name="Chuyện gì" shape="wide" bare picture={(id) => <ScenePicture scene={{ ...patchEvent(scene, index, become(id)), camera: undefined as never, outside: undefined }} at={Math.min(duration - 0.05, event.atSec + 0.5)} />} value={event.do} options={EVENT_IDS.map((id): Choice => [id, EVENT_NAMES[id]])} onPick={(v) => set(become(v))} />
      <Look name="Với món nào" idOf={(id) => assetIn(scene, id)} picture={(id) => (id ? <TargetPicture scene={scene} id={id} /> : <NonePicture />)} value={event.target ?? ""} options={[...(room ? [["", "Cả căn phòng"] as Choice] : []), ...targetsIn(scene)]} onPick={(v) => set({ target: v || undefined })} />
      {event.do === "screen" && <Pick name="Màn hình thành" value={event.state ?? "static"} options={Object.entries(SCREEN_NAMES)} onPick={(v) => set({ state: v as ScreenState })} />}
      {event.do === "move" && (
        <div className="grid grid-cols-2 gap-2">
          <Num name="Dịch sang phải" value={event.toOffsetX ?? 0} min={-1800} max={1800} step={10} onSet={(v) => set({ toOffsetX: v })} />
          <Num name="Dịch xuống" value={event.toOffsetY ?? 0} min={-700} max={700} step={10} onSet={(v) => set({ toOffsetY: v })} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Num name="Bắt đầu ở giây" value={event.atSec} min={0} max={duration} onSet={(v) => set({ atSec: v! }, "Đã đổi giờ sự kiện")} />
        <Num name="Kéo dài (giây)" value={event.lastsSec} empty="Tự động" min={0.1} max={duration} onSet={(v) => set({ lastsSec: v }, "Đã đổi giờ sự kiện")} />
      </div>
      <Remove name="Bỏ sự kiện này" onClick={() => { onChange({ ...scene, events: scene.events!.length > 1 ? scene.events!.filter((_, i) => i !== index) : undefined }, "Đã bỏ sự kiện"); onSelect({ kind: "scene" }); }} />
    </>
  );
};

const SoundPanel: React.FC<InspectorProps & { index: number }> = ({ scene, index, onChange, onSelect }) => {
  const cue = sfxOf(scene)[index];
  return (
    <>
      <Title name={SFX_NAMES[cue.id] ?? cue.id} note={`Tiếng động lúc giây ${tenth(cue.atTimeSec).toLocaleString("vi-VN")}`} id={cue.id} />
      <SoundFields scene={scene} index={index} onChange={onChange} />
      <Remove name="Bỏ tiếng này" onClick={() => { onChange(withSfx(scene, sfxOf(scene).filter((_, i) => i !== index)), "Đã bỏ tiếng động"); onSelect({ kind: "scene" }); }} />
    </>
  );
};

/** Mấy giây cho xem nơi chốn từ bên ngoài trước khi vào cảnh */
const OutsidePart: React.FC<Pick<InspectorProps, "scene" | "onChange">> = ({ scene, onChange }) => {
  const shot = scene.outside;
  const span = outsideSpan(scene);
  const set = (next: OutsideShot | undefined) => onChange({ ...scene, outside: next }, next ? "Đã đổi hình nhìn từ ngoài" : "Đã bỏ hình nhìn từ ngoài");
  const own = (patch: Partial<OutsideShot>): OutsideShot => ({ place: "village", ...shot, ...patch });
  /** Hình nơi đó đứng riêng, không phụ thuộc lời kể */
  const look = (next: OutsideShot) => <ScenePicture scene={{ ...scene, dialogue: "", chapterTitle: undefined, transitionIn: undefined, outside: { place: next.place, building: next.building } }} at={1} />;
  return (
    <>
      <Look
        name="Nhìn từ bên ngoài trước" shape="wide" bare value={shot?.place ?? ""}
        options={[["", "Không, ở trong luôn"], ...OUTSIDE_PLACES.map((id): Choice => [id, PLACES[id].name])]}
        picture={(id) => (id ? look(own({ place: id as PlaceId })) : <ScenePicture scene={{ ...scene, outside: undefined }} at={1} />)}
        onPick={(v) => set(v ? own({ place: v as PlaceId }) : undefined)}
      />
      {shot && (
        <Look
          name="Ngôi nhà ở đó" shape="wide" bare value={shot.building ?? ""}
          options={[["", "Không có nhà"], ...OUTSIDE_BUILDINGS.map((id): Choice => { const name = outsideName({ place: shot.place, building: id }); return [id, name.charAt(0).toUpperCase() + name.slice(1)]; })]}
          picture={(id) => look(own({ building: (id || undefined) as StructureId | undefined }))}
          onPick={(v) => set(own({ building: (v || undefined) as StructureId | undefined }))}
        />
      )}
      {shot && span && <Note>Hình ở bên ngoài từ giây {span[0].toFixed(1).replace(".", ",")} đến giây {span[1].toFixed(1).replace(".", ",")}, đi theo lời kể.</Note>}
    </>
  );
};

/** Ô tô: loại xe, đường chạy qua, xe chạy hay đỗ, và những chuyện xảy ra trên đường */
const CarPart: React.FC<Pick<InspectorProps, "scene" | "onChange">> = ({ scene, onChange }) => {
  const car = seatCar(scene);
  const set = (patch: Partial<CarConfig>, label: string) => onChange({ ...scene, car: { ...scene.car, ...patch } }, label);
  const events = car.events;
  const setEvent = (i: number, patch: object) => set({ events: events.map((e, k) => (k === i ? { ...e, ...patch } : e)) }, "Đã đổi tình huống trên xe");
  return (
    <Fold open name="Chiếc ô tô">
      <Pick name="Loại xe" value={car.kind} options={[["private", "Xe cá nhân"], ["taxi", "Taxi"]]} onPick={(v) => set({ kind: v as "taxi" }, "Đã đổi loại xe")} />
      <Pick name="Đường xe chạy qua" value={car.scenery} options={Object.entries(CAR_SCENERIES)} onPick={(v) => set({ scenery: v as CarSceneryId }, "Đã đổi đường")} />
      <Tick name="Xe đang chạy" on={car.moving} onSet={(moving) => set({ moving }, moving ? "Cho xe chạy" : "Cho xe đỗ")} />
      <Tick name="Không có người lái" on={car.driverless} onSet={(driverless) => set({ driverless }, "Đã đổi người lái")} />
      {events.map((e, i) => (
        <div key={i} className="flex gap-2 items-end">
          <div className="flex-1 min-w-0"><Pick name="Chuyện xảy ra" value={e.do} options={Object.entries(CAR_EVENTS)} onPick={(v) => setEvent(i, { do: v })} /></div>
          <div className="w-20"><Num name="Giây" value={e.atSec} min={0} max={lengthOf(scene)} onSet={(atSec) => setEvent(i, { atSec })} /></div>
          <button type="button" className={button} aria-label="Bỏ tình huống này" onClick={() => set({ events: events.filter((_, k) => k !== i) }, "Đã bỏ tình huống trên xe")}><Trash2 className="w-4 h-4" /></button>
        </div>
      ))}
      <Pick name="Thêm chuyện xảy ra" value="" options={[["", "Chọn một tình huống"], ...VALID_CAR_EVENTS.map((id): Choice => [id, CAR_EVENTS[id]])]} onPick={(v) => v && set({ events: [...events, { do: v as CarEventId, atSec: Math.round(lengthOf(scene) * 4) / 10 }] }, "Đã thêm tình huống trên xe")} />
    </Fold>
  );
};

const ScenePanel: React.FC<InspectorProps> = ({ scene, number, onChange, onSelect, onUseMusicForWholeFilm, onRestoreScene, onOpenFullPanel, sceneTools }) => {
  const light = (patch: Partial<DirectorSceneScript["lighting"]>, label = "Đã đổi ánh sáng") => onChange({ ...scene, lighting: { ...scene.lighting, ...patch } }, label);
  const { music, volume } = resolveSceneMusic(scene);
  /** Cả cảnh sau khi đổi, nhìn từ xa cho thấy hết phòng */
  const seen = (next: Partial<DirectorSceneScript>) => <ScenePicture scene={{ ...scene, camera: undefined as never, outside: undefined, ...next }} />;
  const lit = (patch: Partial<DirectorSceneScript["lighting"]>) => seen({ lighting: { ...scene.lighting, ...patch } });
  const flat = scene.perspective === "tabletop_topdown";
  const cast = loadStoredNamedCharacters().filter((c) => !scene.actors.some((a) => a.id === c.id));
  const newcomer = (id: string) => {
    const known = cast.find((c) => c.id === id);
    const x = findOpenGroundX(scene.actors.filter((a) => !isAirPose(a.pose)).map((a) => getSlotCoordinates(a.slot, a.offsetX, a.offsetY).x));
    let n = scene.actors.length + 1;
    while (scene.actors.some((a) => a.id === `actor_${n}`)) n++;
    const to = coordsToSlotAssignment(x, GROUND_Y, getAllowedSlotsForActor({ base: "male_adult", pose: "pose_standing" }).allowedSlots);
    const plain: ActorConfig = { id: known?.id ?? `actor_${n}`, base: "male_adult", costume: "outfit_modern_casual", face: "face_calm", pose: "pose_standing", facing: x < 960 ? "right" : "left", slot: to.slot, offsetX: to.offsetX, offsetY: 0, scale: 1 };
    const actor = known ? { ...applyCharacterToActor(plain, known), name: known.name.replace(/\s*\(.*$/, "") } : plain;
    return actor;
  };
  const addActor = (id: string) => {
    const actor = newcomer(id);
    onChange({ ...scene, actors: [...scene.actors, actor] }, `Đã thêm ${nameOfActor(actor)}`);
    onSelect({ kind: "entity", entity: { type: "actor", id: actor.id } });
  };
  return (
    <>
      <Title name={`Cả cảnh ${number}`} note="Những thứ chung, không thuộc món nào" id={scene.scene_id} />
      <Look name="Nơi chốn" shape="wide" bare picture={(id) => seen({ place: (id || undefined) as PlaceId | undefined })} value={scene.place ?? ""} options={[["", `Tự chọn (${PLACES[placeOf({ ...scene, place: undefined })].name})`], ...VALID_PLACES.map((id): Choice => [id, PLACES[id].name])]} onPick={(v) => onChange({ ...scene, place: (v || undefined) as PlaceId | undefined }, "Đã đổi nơi chốn")} />
      {!flat && placeOf(scene) === "car" && <CarPart scene={scene} onChange={onChange} />}
      {!flat && <OutsidePart scene={scene} onChange={onChange} />}
      <Look name="Ánh sáng trong phòng" shape="wide" bare picture={(id) => lit({ key_light: (id || undefined) as KeyLightId | undefined })} value={scene.lighting.key_light ?? ""} options={[["", "Tự chọn theo nơi chốn"], ...VALID_KEY_LIGHTS.map((id): Choice => [id, KEY_LIGHT_NAMES[id]])]} onPick={(v) => light({ key_light: (v || undefined) as KeyLightId | undefined })} />
      <Look name="Sáng từ bên" shape="wide" bare picture={(id) => lit({ key_side: (id || undefined) as KeySideId | undefined })} value={scene.lighting.key_side ?? ""} options={[["", "Tự chọn bên trống"], ...SIDES]} onPick={(v) => light({ key_side: (v || undefined) as KeySideId | undefined })} />
      <IdPick name="Nhạc nền" value={music} options={Object.entries(MUSIC_LABELS).map(([id, label]): Choice => [id, shortLabel(label)])} onPick={(v) => onChange({ ...scene, audio: { ...scene.audio, music: v as MusicId, music_volume: volume } as DirectorSceneScript["audio"] }, "Đã đổi nhạc nền")} />
      <Num name="Cảnh dài bao nhiêu giây" value={lengthOf(scene)} min={1} max={60} step={0.5} onSet={(n) => onChange(setSceneDuration(scene, n!), "Đã đổi độ dài cảnh")} />
      <div className="border-t border-line">
        <Fold name="Các món đang có, thêm món mới">
          <div className="flex flex-wrap gap-1.5">
            {(flat ? (scene.tabletop_config?.props ?? []).map((p): SceneEntity => ({ type: "tabletop_prop", id: p.id })) : layersOf(scene).map((l) => l.entity)).map((entity, i) => (
              <button key={i} type="button" className={`${button} text-left`} onClick={() => onSelect({ kind: "entity", entity })}><span className="min-w-0">{nameOfEntity(scene, entity)}<span className="block font-mono text-xs text-ink2 break-words">{assetOfEntity(scene, entity)}</span></span></button>
            ))}
          </div>
          {!flat && (
            <>
              <AddLook title="Thêm người" shape="tall" options={[...cast.map((c): Choice => [c.id, c.name]), ["", "Người mới, chưa có trong rắc-co"]]} picture={(id) => <ActorPicture actor={newcomer(id)} />} onPick={addActor}><Plus className="w-4 h-4" />Thêm người</AddLook>
              <AddLook title="Thêm đồ nhỏ" options={DETAILS} picture={detailPicture} onPick={(id) => {
                const asset_id = id as DetailId;
                let n = (scene.details?.length ?? 0) + 1;
                while (scene.details?.some((d) => d.id === `do_${n}`)) n++;
                onChange({ ...scene, details: [...(scene.details ?? []), { id: `do_${n}`, asset_id, slot: DETAIL_RULES[asset_id].allowedSlots.includes("center") ? "center" : DETAIL_RULES[asset_id].allowedSlots[0], offsetX: 0, offsetY: 0, scale: 1, ...(isWindowItem(asset_id) ? { by_hand: true } : {}) }] }, `Đã thêm ${DETAIL_RULES[asset_id].name}`);
                onSelect({ kind: "entity", entity: { type: "detail", id: `do_${n}` } });
              }}><Plus className="w-4 h-4" />Thêm đồ nhỏ</AddLook>
              <AddLook title="Thêm đồ lớn, công trình" options={STRUCTURES} picture={structurePicture} onPick={(id) => {
                const asset_id = id as StructureId;
                onChange({ ...scene, environment_items: [...scene.environment_items, { asset_id, slot: STRUCTURE_RULES[asset_id].allowedSlots.at(-1)!, offsetX: 0, offsetY: 0, scale: 1, ...(isWindowItem(asset_id) ? { by_hand: true } : {}) }] }, `Đã thêm ${STRUCTURE_RULES[asset_id].name}`);
                onSelect({ kind: "entity", entity: { type: "structure", index: scene.environment_items.length } });
              }}><Plus className="w-4 h-4" />Thêm đồ lớn, công trình</AddLook>
            </>
          )}
        </Fold>
        <Fold name="Trời, thời tiết, tông màu">
          <Look name="Bầu trời" shape="wide" bare picture={(id) => lit({ sky_preset: id as SkyPresetId })} value={scene.lighting.sky_preset} options={short(SKY_OPTIONS)} onPick={(v) => light({ sky_preset: v as SkyPresetId }, "Đã đổi bầu trời")} />
          <Look name="Thời tiết" shape="wide" bare picture={(id) => seen({ weather: id as WeatherEffectId, lighting: { ...scene.lighting, weather: id as WeatherEffectId } })} value={scene.lighting.weather ?? scene.weather ?? "none"} options={short(WEATHER_OPTIONS)} onPick={(v) => onChange({ ...scene, weather: v as WeatherEffectId, lighting: { ...scene.lighting, weather: v as WeatherEffectId } }, "Đã đổi thời tiết")} />
          <Look name="Tông màu" shape="wide" bare picture={(id) => seen({ tone: (id || undefined) as FilmToneId | undefined })} value={scene.tone ?? ""} options={[["", "Theo bầu trời"], ...VALID_TONES.map((id): Choice => [id, TONES[id].name])]} onPick={(v) => onChange({ ...scene, tone: (v || undefined) as FilmToneId | undefined }, "Đã đổi tông màu")} />
          <Look name="Bối cảnh chung" shape="wide" bare picture={(id) => seen({ theme: id as ThemeId })} value={scene.theme} options={short(THEME_OPTIONS)} onPick={(v) => onChange({ ...scene, theme: v as ThemeId }, "Đã đổi bối cảnh")} />
          <Slide name="Sương mù" value={scene.lighting.fog_density ?? 0} min={0} max={1} step={0.05} show={percent} onSet={(v) => light({ fog_density: v }, "Đã đổi sương mù")} />
          <Tick name="Có chớp" on={Boolean(scene.lighting.thunder_flash)} onSet={(on) => light({ thunder_flash: on }, "Đã đổi chớp")} />
        </Fold>
        <Fold name="Âm lượng nhạc, tiếng nền"><SceneSoundPanel narrow scene={scene} onChangeScene={(s) => onChange(s, "Đã đổi âm thanh")} onUseMusicForWholeFilm={onUseMusicForWholeFilm} /></Fold>
        <Fold name="Tên cảnh, cách mở cảnh">
          <Text name="Tên cảnh" value={scene.title ?? ""} onSet={(title) => onChange({ ...scene, title }, "Đã đổi tên cảnh")} />
          <IdPick name="Mở cảnh bằng" value={scene.transitionIn ?? ""} options={SCENE_CUTS} onPick={(v) => onChange({ ...scene, transitionIn: (v || undefined) as CameraTransitionType | undefined }, "Đã đổi cách mở cảnh")} />
        </Fold>
      </div>
      {sceneTools}
      <button type="button" className={button} disabled={!onRestoreScene} onClick={onRestoreScene} title="Trả cảnh này về đúng như lúc nạp JSON. Hoàn tác được">Lấy lại cảnh lúc mới nạp</button>
      <button type="button" className="self-start text-[13px] text-link underline" onClick={onOpenFullPanel}>Mở bảng đầy đủ kiểu cũ</button>
      {(scene.perspective === "pov_handheld" || flat) && <Note>{flat ? "Loại mặt bàn, bàn tay ở mép bàn" : "Bàn tay, tay áo và món đang cầm của cảnh nhìn bằng mắt nhân vật"} chỉnh trong bảng đầy đủ.</Note>}
    </>
  );
};

/** Cột phải: chỉ vài ô hay dùng của món đang chọn, phần còn lại gập lại */
export const Inspector: React.FC<InspectorProps> = React.memo((props) => {
  const { scene, selection: sel } = props;
  const actorId = sel.kind === "action" || sel.kind === "motion" ? sel.actorId : sel.kind === "entity" && sel.entity.type === "actor" ? sel.entity.id : undefined;
  const actor = scene.actors.find((a) => a.id === actorId);
  if (sel.kind === "line") return <LinePanel {...props} />;
  if (sel.kind === "shot") return <ShotPanel key={sel.index} {...props} index={sel.index} />;
  if (sel.kind === "event") return <EventPanel key={sel.index} {...props} index={sel.index} />;
  if (sel.kind === "sfx") return <SoundPanel key={sel.index} {...props} index={sel.index} />;
  if (sel.kind === "action" && actor) return <ActionPanel key={`${actor.id}${sel.index}`} {...props} actor={actor} index={sel.index} />;
  if (sel.kind === "motion" && actor) return <MotionPanel key={actor.id} {...props} actor={actor} />;
  if (sel.kind === "entity" && actor) return <ActorPanel key={actor.id} {...props} actor={actor} />;
  if (sel.kind === "entity" && sel.entity.type !== "actor") return <PropPanel key={JSON.stringify(sel.entity)} {...props} entity={sel.entity} />;
  return <ScenePanel {...props} />;
});
