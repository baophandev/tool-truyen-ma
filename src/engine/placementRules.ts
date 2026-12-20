import { ALL_SLOTS, GROUND_SLOTS, AIR_SLOTS } from "./constants";
import type {
  ActorConfig,
  CharacterPoseId,
  DetailId,
  GroundSlotId,
  SlotAnchor,
  SlotId,
  StructureId,
} from "./types";

const ALL_GROUND_SLOT_IDS: GroundSlotId[] = [
  "far_left",
  "mid_left",
  "center",
  "mid_right",
  "far_right",
];

const ALL_AIR_SLOT_IDS: SlotId[] = ["air_left", "air_center", "air_right"];
const ALL_SLOT_IDS: SlotId[] = [...ALL_GROUND_SLOT_IDS, ...ALL_AIR_SLOT_IDS];

export interface StructureRule {
  name: string;
  allowedSlots: GroundSlotId[];
  reason: string;
}

export const STRUCTURE_RULES: Record<StructureId, StructureRule> = {
  creepy_banyan_tree: {
    name: "Cây đa cổ thụ",
    allowedSlots: ["far_left", "far_right"],
    reason: "Cây đa kích thước lớn chỉ được đặt ở hai bìa khung hình (far_left, far_right) để tạo vòm che mà không chắn nhân vật trung tâm.",
  },
  haunted_gallows_tree: {
    name: "Cây treo cổ",
    allowedSlots: ["far_left", "far_right"],
    reason: "Cây treo cổ rủ cành liễu chỉ đặt ở hai bìa trái/phải (far_left, far_right).",
  },
  ancient_tomb: {
    name: "Ngôi mộ cổ & bia đá",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Ngôi mộ cổ là tâm điểm dị thường nên đặt tại khu vực giữa sân khấu (mid_left, center, mid_right).",
  },
  abandoned_shrine: {
    name: "Miếu hoang cô hồn",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Miếu hoang đặt tại vùng giữa mặt đất (mid_left, center, mid_right).",
  },
  creepy_well: {
    name: "Giếng cạn oan hồn",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Giếng cổ chỉ đặt ở các vị trí trung tâm (mid_left, center, mid_right).",
  },
  dilapidated_hut: {
    name: "Căn lều tranh xiêu vẹo",
    allowedSlots: ["far_left", "center", "far_right"],
    reason: "Lều tranh đặt ở hai bên rìa hoặc chính giữa khung hình (far_left, center, far_right).",
  },
  broken_wooden_bridge: {
    name: "Cầu gỗ gãy nhịp",
    allowedSlots: ["far_left", "center", "far_right"],
    reason: "Cầu gãy bắc ngang tại hai rìa hoặc trung tâm (far_left, center, far_right).",
  },
  scarecrow_of_the_damned: {
    name: "Bù nhìn rơm bị quỷ ám",
    allowedSlots: ["far_left", "mid_left", "center", "mid_right", "far_right"],
    reason: "Bù nhìn rơm nhỏ gọn có thể đặt tại mọi vị trí mặt đất Y=800px.",
  },
  hospital_operating_bed: {
    name: "Giường mổ bệnh viện rỉ sét",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Giường mổ bệnh viện là tâm điểm bối cảnh kinh dị hiện đại, đặt tại khu vực giữa sân khấu.",
  },
  hotel_reception_desk: {
    name: "Quầy lễ tân khách sạn u ám",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Quầy lễ tân đặt tại các vị trí tiếp đất trung tâm (mid_left, center, mid_right).",
  },
  supermarket_shelf_aisle: {
    name: "Dãy kệ hàng siêu thị hoang tàn",
    allowedSlots: ["far_left", "center", "far_right"],
    reason: "Dãy kệ hàng siêu thị cao lớn đặt ở hai bên rìa hoặc trung tâm tạo chiều sâu lối đi.",
  },
  creepy_elevator_doors: {
    name: "Cửa thang máy rùng rợn hé mở",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Cửa thang máy đặt tại khu vực giữa sân khấu (mid_left, center, mid_right) tạo điểm nhìn kịch tính.",
  },
  dining_table_chairs: {
    name: "Bàn ăn nhà hàng khăn rách",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bàn ăn nhà hàng đặt tiếp đất tại khu vực giữa sân khấu (mid_left, center, mid_right).",
  },
  bus_interior: {
    name: "Buồng lái tài xế & Máy bán vé xe bus",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Buồng lái tài xế, vô lăng, bảng đồng hồ và máy thu vé xe bus đặt tại khu vực giữa sân khấu (mid_left, center, mid_right) tạo điểm nhấn chân thực trong khoang xe.",
  },
  creepy_bathtub: {
    name: "Bồn tắm rỉ sét ngập máu",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bồn tắm cổ quái đặt tại khu vực giữa sân khấu (mid_left, center, mid_right) làm tâm điểm kinh hoàng trong phòng tắm.",
  },
  market_stall_tent: {
    name: "Quầy hàng / Lều bạt chợ đêm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Quầy hàng chợ đêm có thể đặt tại bất kỳ vị trí nào trên trục Ground Y=800px để tạo dãy chợ sầm uất hoặc làm điểm trao đổi cổ vật bí hiểm.",
  },
  abandoned_subway_station: {
    name: "Cổng vào ga tàu điện ngầm bỏ hoang",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cổng ga tàu điện ngầm bỏ hoang có thể đặt ở rìa lối vào hoặc trung tâm sân khấu trên trục Ground Y=800px làm tâm điểm dẫn dụ vào thế giới ngầm.",
  },
  rusty_train_tracks_tunnel: {
    name: "Đường ray tàu & Đường hầm rỉ sét",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đường hầm và đường ray tàu rỉ sét ẩm mốc có thể đặt tại trung tâm hoặc hai bên khung hình tiếp đất Y=800px tạo chiều sâu hun hút.",
  },
  structure_old_apartment_gate: {
    name: "Cổng sắt chung cư cũ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cổng sắt chung cư cũ có thể đặt ở trung tâm hoặc các vị trí tiếp đất hai bên (far_left, mid_left, center, mid_right, far_right) làm điểm đến kết thúc hành trình, nơi nhân vật kiệt sức gục ngã hoặc lối vào rùng rợn của khu tập thể cổ quái.",
  },
  structure_wooden_sampan: {
    name: "Xuồng ba lá / Ghe nước miền Tây",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xuồng ba lá gỗ miền Tây có thể đặt tại mọi vị trí mặt nước/bờ kênh trên trục Ground Y=800px (far_left, mid_left, center, mid_right, far_right) cho các cảnh sông nước, ký ức hái bông súng bông điên điển hoặc bến đò ma mị.",
  },
  structure_monkey_bridge: {
    name: "Cầu khỉ miền Tây",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cầu khỉ tre miền Tây có thể đặt tại mọi vị trí mặt đất/bờ kênh trên trục Ground Y=800px (far_left, mid_left, center, mid_right, far_right) để bắc ngang con kênh rạch u tối giữa bụi dừa nước và lau sậy.",
  },
  structure_wooden_coffin: {
    name: "Cỗ quan tài gỗ đặt trong nhà",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Quan tài gỗ là tâm điểm của lễ tang, được đặt trang trọng tại gian giữa hoặc hai bên nhà (mid_left, center, mid_right) tiếp đất Y=800px.",
  },
  structure_bamboo_bed_net: {
    name: "Giường tre nông thôn giăng mùng ngủ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Giường tre giăng mùng ngủ có thể đặt tại mọi vị trí tiếp đất Y=800px dọc hai bên gian nhà hoặc sát vách.",
  },
  structure_wooden_latch_door: {
    name: "Cánh cửa gỗ cũ cài then ngang có khe hở chân cửa",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Cánh cửa gỗ cài then tạo bối cảnh cận cảnh then chốt của sự căng thẳng, đặt tại khu vực giữa sân khấu (mid_left, center, mid_right).",
  },
  structure_rural_passenger_bus: {
    name: "Xe đò khách cũ vùng quê",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe đò khách vùng quê có thể dừng đỗ đón trả khách tại mọi vị trí trên đường lộ tiếp đất Y=800px.",
  },
  structure_coconut_banana_grove: {
    name: "Rặng dừa nước và bụi chuối rậm rạp",
    allowedSlots: ["far_left", "far_right"],
    reason: "Rặng dừa nước và bụi chuối cao lớn chỉ được đặt ở hai bìa khung hình (far_left, far_right) để tạo vòm che và khung viền cảnh sông nước Nam Bộ mà không chắn nhân vật trung tâm.",
  },
  structure_wooden_chair: {
    name: "Ghế gỗ tựa",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ghế gỗ tựa gia đình có thể đặt tại mọi vị trí mặt đất (far_left -> far_right), tương tác vừa khít với nhân vật ngồi (pose_sitting, pose_sitting_twisted_legs) tại mặt ghế Y=-72px.",
  },
  structure_wooden_bed: {
    name: "Giường ngủ gỗ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Giường ngủ gỗ gia đình có thể đặt tại mọi vị trí mặt đất (far_left -> far_right), tương tác hoàn hảo với nhân vật nằm (pose_lying_down với offsetY: -80) hoặc ngồi ở mép giường.",
  },
  structure_small_wooden_table: {
    name: "Bàn gỗ nhỏ nông thôn",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bàn gỗ nhỏ nông thôn đặt đèn dầu và radio, neo [bottom-center] tiếp đất Y=800px với mặt bàn cao Y=-75px tại các slot trung tâm (mid_left, center, mid_right).",
  },
  structure_wooden_window: {
    name: "Cửa sổ gỗ ván lùa/chống nông thôn",
    allowedSlots: ["far_left", "mid_left", "mid_right", "far_right"],
    reason: "Cửa sổ gỗ ván nông thôn neo trên trục sàn Y=800px nhưng khung cửa treo tầm cao Y=-260px đến Y=-120px, đặt dọc các vách phòng bên trái hoặc bên phải (far_left, mid_left, mid_right, far_right).",
  },
  structure_guard_desk_monitors: {
    name: "Bàn trực gỗ & dãy màn hình giám sát CCTV cũ",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bàn trực chòi bảo vệ đặt tại khu vực trung tâm chòi (mid_left, center, mid_right) tiếp đất Y=800px.",
  },
  structure_shack_iron_door_locker: {
    name: "Cửa sắt chòi trực & tủ sắt hồ sơ khóa",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cửa sắt chòi trực và tủ hồ sơ gắn dọc vách chòi tại mọi slot mặt đất Y=800px.",
  },
  structure_shack_window_blue_curtain: {
    name: "Cửa sổ kính chòi trực kèm rèm vải xanh dày",
    allowedSlots: ["far_left", "mid_left", "mid_right", "far_right"],
    reason: "Cửa sổ kính rèm xanh đặt dọc vách trái/phải của chòi trực.",
  },
  structure_container_stack_wall: {
    name: "Chồng container rỉ sét 4-5 tầng",
    allowedSlots: ["far_left", "center", "far_right"],
    reason: "Bức tường container cao 4-5 tầng đặt ở rìa hoặc hậu cảnh trung tâm tạo khối áp đảo.",
  },
  structure_shipping_container_bn8402: {
    name: "Thùng container thép xanh xám BN 8402",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Container 12m BN 8402 đặt tại vùng trung tâm ô C9 (mid_left, center, mid_right).",
  },
  structure_barbed_wire_fence_gate: {
    name: "Hàng rào thép gai & cổng phụ hàn xích khóa",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hàng rào thép gai và cổng phụ đặt tại mọi vị trí tiếp đất Y=800px dọc ranh giới bãi cảng.",
  },
  structure_container_heavy_doors: {
    name: "Cửa sắt đôi khoang container nhìn từ bên trong",
    allowedSlots: ["far_left", "center", "far_right"],
    reason: "Cửa thép đôi khoang container đặt ở rìa hoặc trung tâm khung hình nhìn ra ngoài.",
  },
  structure_container_back_wall_tarp: {
    name: "Vách trong container, bạt đen rách & mũi tên phấn",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Vách sâu nhất trong container đặt tại vùng giữa sân khấu.",
  },
  structure_official_office_desk: {
    name: "Bàn làm việc gỗ lớn cố vấn hải quan",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bàn làm việc cố vấn hải quan đặt trang trọng tại vùng trung tâm phòng làm việc.",
  },
  structure_metal_filing_cabinet: {
    name: "Tủ sắt tài liệu hải quan cao",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Tủ sắt tài liệu có thể đặt sát vách tại mọi vị trí tiếp đất Y=800px.",
  },
  structure_office_swivel_chair: {
    name: "Ghế xoay văn phòng cũ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ghế xoay văn phòng đặt linh hoạt cạnh bàn làm việc trên trục mặt đất Y=800px.",
  },
  structure_tilted_tin_fence: {
    name: "Hàng rào tôn công nghiệp xiêu vẹo",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hàng rào tôn ven đường công vụ đặt tại mọi vị trí mặt đất Y=800px.",
  },
  structure_old_motorbike: {
    name: "Xe máy cũ bật đèn pha vàng đục",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe máy cũ đỗ tại mọi vị trí mặt đường trên trục Ground Y=800px.",
  },
  structure_overpass_pillar_crashed_truck: {
    name: "Trụ bê tông cầu vượt & xe tải trắng bẹp dúm",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Hiện trường xe tải trắng đâm trụ cầu vượt đặt tại vùng trung tâm khung hình.",
  },
  structure_dumped_sand_truck: {
    name: "Xe ben chở cát móp đầu bật đèn pha",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe ben hạng nặng đậu chếch làn đường tại mọi vị trí tiếp đất Y=800px.",
  },
  structure_iron_bridge_railing_alley: {
    name: "Lan can cầu sắt & hẻm tối chân kè",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Lan can cầu sắt chạy dọc rìa đường tại mọi slot mặt đất Y=800px.",
  },
  structure_port_iron_gate_padlock: {
    name: "Cổng sắt lớn Bãi Bảy treo ổ khóa đồng",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Cổng sắt lớn Bãi Bảy đặt tại tâm điểm lối vào bãi container.",
  },
  structure_scrapyard_container_welding: {
    name: "Thùng container xanh xám bị cắt bốn góc",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Xác container cắt hàn tại bãi phế liệu đặt ở khu vực trung tâm.",
  },
  structure_guard_shack_exterior: {
    name: "Mặt ngoài chòi trực mái tôn cảng biển có hiên nhỏ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mặt ngoài chòi trực mái tôn đặt tiếp đất Y=800px tại mọi vị trí trong bãi cảng.",
  },
  structure_dark_sedan_car: {
    name: "Xe ô tô con tối màu bí ẩn đỗ ven đường",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe ô tô con tối màu đỗ ven đường công vụ tại mọi slot mặt đất Y=800px.",
  },
  structure_ambulance_van: {
    name: "Xe cứu thương đỗ xa dưới cầu vượt",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe cứu thương đỗ ở trung/hậu cảnh hiện trường trên trục Ground Y=800px.",
  },
  structure_forklift_silhouette: {
    name: "Xe nâng hàng công nghiệp tối màu",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe nâng kho cảng đặt tiếp đất Y=800px tại mọi vị trí trong bãi container.",
  },
  table_shack_wooden_desk: {
    name: "Góc mặt bàn gỗ cũ chòi trực Bãi Bảy",
    allowedSlots: ["center"],
    reason: "Bề mặt bàn gỗ cận cảnh (TabletopSurface) đặt tại chính giữa khung hình để bày tang vật.",
  },
};

export interface DetailRule {
  name: string;
  allowedSlots: SlotId[];
  reason: string;
}

export const DETAIL_RULES: Record<DetailId, DetailRule> = {
  detail_black_crow: {
    name: "Quạ đen mắt trắng",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Quạ đen có thể đậu trên mặt đất hoặc bay lơ lửng tại mọi vị trí trên không.",
  },
  detail_will_o_wisp: {
    name: "Đốm ma trơi lân tinh",
    allowedSlots: ["air_left", "air_center", "air_right", "mid_left", "center", "mid_right"],
    reason: "Ma trơi lơ lửng trên không trung hoặc bay là là vùng trung tâm mặt đất.",
  },
  detail_blood_lantern: {
    name: "Đèn lồng giấy đỏ rách",
    allowedSlots: ["far_left", "mid_left", "center", "mid_right", "far_right", "air_left", "air_right"],
    reason: "Đèn lồng có thể đặt trên mặt đất hoặc treo cao ở hai bên trái/phải.",
  },
  detail_incense_bowl: {
    name: "Bát hương tàn & Nến cầu hồn",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bát hương và nến chỉ đặt tiếp đất tại khu vực giữa sân khấu (mid_left, center, mid_right).",
  },
  detail_skull_pile: {
    name: "Đống đầu lâu & Xương khô",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đống xương khô bắt buộc phải đặt tiếp đất trên trục Y=800px.",
  },
  detail_hanging_talisman: {
    name: "Dây bùa trấn yểm",
    allowedSlots: ALL_AIR_SLOT_IDS,
    reason: "Dây bùa treo giăng ngang chỉ được đặt tại các vị trí trên không (air_left, air_center, air_right).",
  },
  detail_iv_drip_stand: {
    name: "Cột truyền dịch y tế rỉ máu",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cột truyền dịch y tế có bánh xe có thể đứng tại mọi vị trí trên mặt đất Y=800px.",
  },
  detail_shopping_cart: {
    name: "Xe đẩy siêu thị rỉ sét",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Xe đẩy siêu thị có thể đặt tại mọi vị trí trên mặt đất Y=800px.",
  },
  detail_surveillance_camera: {
    name: "Camera an ninh chớp đỏ",
    allowedSlots: ALL_AIR_SLOT_IDS,
    reason: "Camera an ninh chỉ được gắn trên cao (air_left, air_center, air_right).",
  },
  detail_flickering_ceiling_lamp: {
    name: "Đèn huỳnh quang trần chập chờn",
    allowedSlots: ALL_AIR_SLOT_IDS,
    reason: "Bóng đèn tuýp huỳnh quang chỉ treo trên cao (air_left, air_center, air_right).",
  },
  detail_broken_mirror: {
    name: "Gương nhà tắm vỡ nứt vấy máu",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Gương nhà tắm có thể gắn tường trên không hoặc đặt tiếp đất dựa tường.",
  },
  detail_muddy_water_puddle: {
    name: "Vũng nước ướt sũng lẫn bùn non loang trên nền đất",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Vệt nước bùn non tràn qua khe cửa bò lan trên sàn đất bắt buộc phải tiếp đất tại Y=800px.",
  },
  detail_oil_lamp: {
    name: "Đèn dầu hột vịt / Đèn dầu cổ để bàn",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đèn dầu hột vịt đặt tiếp đất Y=800px hoặc dùng offsetY âm để đặt trên mặt bàn, đôn gỗ cạnh quan tài.",
  },
  detail_vintage_radio: {
    name: "Đài radio cassette cổ chạy pin",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Đài radio cassette cổ đặt tại các vị trí tiếp đất trung tâm (mid_left, center, mid_right) hoặc trên bàn nhỏ.",
  },
  detail_water_hyacinth: {
    name: "Bụi lục bình dày đặc trôi nổi",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bụi lục bình trôi nổi bồng bềnh trên mặt nước kênh rạch trên trục Ground Y=800px (far_left -> far_right).",
  },
  detail_port_floodlight_pole: {
    name: "Cột đèn cao áp vàng đục cảng biển",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cột đèn cao áp công nghiệp đặt tiếp đất Y=800px tại mọi vị trí trong bãi cảng.",
  },
  detail_rain_puddle_concrete: {
    name: "Vũng nước mưa loang trên bê tông vạch trắng",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Vũng nước mưa nằm sát mặt sân bê tông Y=800px.",
  },
  detail_oil_tracks_ground: {
    name: "Hai vệt dầu mỡ đen trên nền bê tông",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Vệt dầu mỡ kéo dài trên mặt sân bê tông Y=800px.",
  },
  detail_concrete_dry_rectangle: {
    name: "Hình chữ nhật bê tông khô ráo giữa nền ướt",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Mảng bê tông khô hình chữ nhật ô C9 đặt tại vùng trung tâm mặt sân.",
  },
  detail_broken_grey_seal: {
    name: "Mảnh dây chì xám và sáp đỏ vụn rơi nền",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mảnh dây chì niêm phong rơi trên mặt đất Y=800px.",
  },
  detail_corrugated_wood_floor: {
    name: "Sàn gỗ mục & vòng cung bụi sạch trong container",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Mảng sàn gỗ mục trong khoang container đặt tại vùng giữa sân khấu.",
  },
  detail_wrapped_tin_box: {
    name: "Hộp thiếc quấn vải dầu đặt sát góc vách",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hộp thiếc đặt sát vách hoặc trên bàn tại mọi slot mặt đất.",
  },
  detail_desk_iron_lamp: {
    name: "Đèn bàn chụp sắt rọi vàng ấm",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Đèn bàn chụp sắt đặt trên mặt bàn (dùng offsetY âm) hoặc trên nền.",
  },
  detail_thermos_ginger_tea: {
    name: "Bình giữ nhiệt trà gừng đặt bàn trực",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Bình giữ nhiệt đặt trên bàn trực hoặc mặt đất.",
  },
  detail_hanging_keys: {
    name: "Chùm chìa khóa xe treo trên đinh tường",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Chùm chìa khóa treo tường có thể đặt ở mọi slot trên không hoặc cạnh vách.",
  },
  detail_police_yellow_tape: {
    name: "Dải băng phản quang màu vàng giăng ngang",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Dải băng phong tỏa hiện trường căng ngang trục mặt đất Y=800px.",
  },
  detail_shattered_glass_debris: {
    name: "Mảnh kính chắn gió vỡ vụn trên nhựa đường",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mảnh kính vỡ vương vãi trên mặt đường nhựa Y=800px.",
  },
  detail_emergency_siren_glow: {
    name: "Quầng đèn chớp xanh đỏ xe cứu thương/cảnh sát",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Quầng ánh sáng chớp xanh đỏ phủ rộng trên toàn cảnh.",
  },
  detail_welding_spark_torch: {
    name: "Ngọn lửa hàn cắt kim loại & chùm tia lửa",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tia lửa hàn cắt kim loại đặt tại vị trí cắt trên thùng container.",
  },
  detail_npc_silhouette_standing: {
    name: "Bóng người NPC đứng nền",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng người NPC đứng tĩnh đặt tiếp đất Y=800px.",
  },
  detail_npc_silhouette_walking: {
    name: "Bóng người NPC bước đi nền",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng người NPC bước đi đặt tiếp đất Y=800px.",
  },
  detail_npc_crowd_group: {
    name: "Nhóm bóng người NPC đám đông nền",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Nhóm bóng người đám đông đứng nền tiếp đất Y=800px.",
  },
  detail_ambulance_stretcher_team: {
    name: "Bóng nhóm nhân viên y tế khiêng cáng cứu thương",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Nhóm nhân viên y tế khiêng cáng tiếp đất Y=800px tại hiện trường tai nạn.",
  },
  prop_cargo_stub_8402: {
    name: "Cuống phiếu 8402 ẩm mưa",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_thermos_ginger_tea: {
    name: "Bình giữ nhiệt trà gừng để bàn",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_opened_tin_box: {
    name: "Vỏ hộp thiếc mở nắp & vải dầu nâu rạch rời",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_brown_ledger_open: {
    name: "Cuốn sổ cái nâu mở trang gạch đỏ",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_brass_keys_mx14: {
    name: "Chùm 3 chìa khóa đồng & thẻ MX Tủ 14",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_four_stamp_permit_doc: {
    name: "Tờ lệnh miễn kiểm 4 con dấu dưới đèn",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_torn_calendar_note: {
    name: "Mẩu giấy lịch bàn nét chữ ông Bền",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_paperweight_blocks: {
    name: "Hai khối chặn giấy kim loại",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_desk_lamp_iron: {
    name: "Chụp đèn bàn sắt rọi nghiêng",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_utility_knife_tray: {
    name: "Khay đựng dao rọc giấy & bút sắt",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_night_shift_log: {
    name: "Bảng lịch ca trực & tờ biên bản bỏ trống",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_scrapped_container_photo: {
    name: "Trang hồ sơ máy tính đính kèm ảnh tiêu hủy",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_cctv_monitor_bai7: {
    name: "Màn hình CCTV số 3 ô C9",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tang vật TabletopProp đặt linh hoạt trên mặt bàn cận cảnh.",
  },
  prop_bent_finger_cracked_watch: {
    name: "Bàn tay ngón út cong & đồng hồ nứt chéo",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cận cảnh đặc tả TabletopProp bàn tay ông Bền đặt bình trà gừng trên mặt bàn.",
  },
};

const AIR_POSES: CharacterPoseId[] = ["pose_floating", "pose_hanging"];

export function isAirPose(pose: CharacterPoseId): boolean {
  return AIR_POSES.includes(pose);
}

export function supportsVerticalOffset(pose: CharacterPoseId): boolean {
  return isAirPose(pose) || pose === "pose_lying_down" || pose === "pose_sitting";
}

export function getAllowedSlotsForActor(actor: Pick<ActorConfig, "base" | "pose">): {
  allowedSlots: SlotId[];
  reason: string;
} {
  if (isAirPose(actor.pose)) {
    return {
      allowedSlots: ALL_AIR_SLOT_IDS,
      reason: `Tư thế "${actor.pose === "pose_floating" ? "Bay lơ lửng" : "Treo lơ lửng"}" chỉ cho phép đặt tại các vị trí trên không (air_left, air_center, air_right).`,
    };
  }

  return {
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason:
      "Nhân vật ở tư thế tiếp đất hoặc ngồi (pose_standing, pose_sitting, pose_sitting_twisted_legs, v.v.) bắt buộc đặt trên trục Ground Y=800px (far_left -> far_right).",
  };
}

export function getAllowedSlotsForStructure(assetId: StructureId): {
  allowedSlots: GroundSlotId[];
  reason: string;
} {
  const rule = STRUCTURE_RULES[assetId];
  return {
    allowedSlots: rule.allowedSlots,
    reason: rule.reason,
  };
}

export function getAllowedSlotsForDetail(assetId: DetailId): {
  allowedSlots: SlotId[];
  reason: string;
} {
  const rule = DETAIL_RULES[assetId];
  return {
    allowedSlots: rule.allowedSlots,
    reason: rule.reason,
  };
}

export function isSlotAllowed(slotId: SlotId, allowedSlots: SlotId[]): boolean {
  return allowedSlots.includes(slotId);
}

/**
 * Find the closest allowed slot anchor from arbitrary SVG (x, y) coordinates
 */
export function findNearestAllowedSlot(
  x: number,
  y: number,
  allowedSlots: SlotId[]
): { slot: SlotAnchor; distance: number } {
  const candidates = allowedSlots
    .map((id) => ALL_SLOTS[id])
    .filter((s): s is SlotAnchor => Boolean(s));

  if (candidates.length === 0) {
    return { slot: GROUND_SLOTS.center, distance: Math.hypot(x - 960, y - 800) };
  }

  let bestSlot = candidates[0];
  let minDistance = Infinity;

  for (const slot of candidates) {
    const dist = Math.hypot(x - slot.x, y - slot.y);
    if (dist < minDistance) {
      minDistance = dist;
      bestSlot = slot;
    }
  }

  return { slot: bestSlot, distance: minDistance };
}

/**
 * Determine whether a candidate slot is ground or air type
 */
export function getSlotType(slotId: SlotId): "ground" | "air" {
  return slotId in AIR_SLOTS ? "air" : "ground";
}

/**
 * Check if an entity is permitted along the entire continuous Ground Line Y = 800px
 * (i.e. all 5 ground anchors are allowed).
 */
export function supportsContinuousGroundPlacement(allowedSlots: SlotId[]): boolean {
  return ALL_GROUND_SLOT_IDS.every((id) => allowedSlots.includes(id));
}

/**
 * Check if an entity is permitted across the entire upper Air zone.
 */
export function supportsContinuousAirPlacement(allowedSlots: SlotId[]): boolean {
  return ALL_AIR_SLOT_IDS.every((id) => allowedSlots.includes(id));
}

/**
 * Convert an arbitrary (x, y) stage coordinate into the nearest allowed (slot, offsetX, offsetY).
 */
export function coordsToSlotAssignment(
  x: number,
  y: number,
  allowedSlots: SlotId[]
): { slot: SlotId; offsetX: number; offsetY: number } {
  const { slot } = findNearestAllowedSlot(x, y, allowedSlots);
  const clampedX = Math.max(80, Math.min(1840, Math.round(x)));
  const offsetX = clampedX - slot.x;
  const offsetY = slot.type === "ground" ? 0 : Math.max(-180, Math.min(200, Math.round(y - slot.y)));
  return {
    slot: slot.id,
    offsetX,
    offsetY,
  };
}

/**
 * Find an open X coordinate along Ground Plane Y = 800px that avoids overlapping existing actors.
 */
export function findOpenGroundX(existingXPositions: number[]): number {
  const candidateXs = [960, 600, 1320, 420, 1500, 780, 1140, 250, 1670, 335, 510, 690, 870, 1050, 1230, 1410, 1585, 1760, 165];
  for (const cx of candidateXs) {
    const tooClose = existingXPositions.some((ex) => Math.abs(ex - cx) < 95);
    if (!tooClose) return cx;
  }
  return 160 + ((existingXPositions.length * 110) % 1600);
}

