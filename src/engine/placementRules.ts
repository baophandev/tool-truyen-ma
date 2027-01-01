import { ALL_SLOTS, GROUND_SLOTS, AIR_SLOTS, GROUND_Y } from "./constants";
import { HELD_ITEM_CATALOG } from "./graphics/HandheldItems";
import type {
  ItemDetailId,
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
    name: "Buồng lái bác tài",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Buồng lái tự nằm sát đầu xe: đặt mid_left thì đầu xe bên trái, center hoặc mid_right thì đầu xe bên phải.",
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
  structure_ancestor_altar: {
    name: "Bàn thờ tổ tiên vách lá (Án gian cổ)",
    allowedSlots: ["mid_left", "center", "mid_right"],
    reason: "Bàn thờ tổ tiên và án gian cổ là nơi thờ cúng linh thiêng và u uất nhất trong căn nhà lá, đặt tại các vị trí tiếp đất trung tâm (mid_left, center, mid_right).",
  },
  structure_hammock: {
    name: "Võng dù miền quê",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Võng dù/võng lưới miền quê treo giữa 2 cọc cột nhà, tương tác hoàn hảo với tư thế nằm võng pose_lying_hammock (kèm offsetY: -60) hoặc ngồi đung đưa.",
  },
  structure_wooden_stairs: {
    name: "Cầu thang gỗ cũ kỹ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cầu thang gỗ cũ kỹ rùng rợn dẫn lên gác lửng / tầng trên, neo tiếp đất Y=800px với các bậc thang nâng cao dần lên chiếu nghỉ Y=-180px, tương tác với bước leo thang pose_climbing_stairs và đứng trên cao.",
  },
  structure_overgrown_ruins: {
    name: "Nền nhà hoang um tùm cỏ dại",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Phế tích nền đất cũ của căn nhà lá đã sụp đổ hoàn toàn bên mé kênh, chỉ còn cột gỗ mục gãy đổ, gạch vụn rêu phong và cỏ dại lau sậy mọc um tùm, đặt tại mọi vị trí tiếp đất Y=800px.",
  },
  structure_thatched_tile_house: {
    name: "Căn nhà lá lợp ngói máng cũ miền Tây",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ngôi nhà cấp bốn nông thôn Nam Bộ kết hợp vách lá dừa nước và mái lợp ngói máng âm dương cũ kỹ rêu phong, có hàng hiên thấp và bậu cửa gỗ, đặt tại mọi vị trí tiếp đất Y=800px.",
  },
  structure_grocery_counter: {
    name: "Quầy gỗ tiệm tạp hóa truyền thống",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Quầy bán hàng gỗ cũ kỹ đặc trưng tiệm tạp hóa Sài Gòn xưa, mặt quầy phẳng ở độ cao Y=-75px để đặt bàn tính, sổ hụi và phong bì, phía dưới có ngăn tủ kéo và các hũ kẹo thủy tinh, neo mặt đất Y=800px.",
  },
  structure_rolling_shutter_door: {
    name: "Cửa cuốn sắt tiệm tạp hóa (kèm ổ khóa)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cánh cửa cuốn sắt xếp nan ngang của mặt tiền tiệm tạp hóa đô thị, có thanh chốt dưới chân và hai ổ khóa móc sắt treo lủng lẳng, neo mặt đất Y=800px.",
  },
  structure_columbarium_wall: {
    name: "Tường hộc gửi tro cốt trong chùa (Columbarium)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bức tường chia nhiều ô vuông nhỏ lưu giữ hũ tro cốt trong chùa, các ô đánh số thứ tự (nổi bật ô số 42) và gắn bia đá khắc tên kèm ảnh ép nhựa, neo mặt đất Y=800px.",
  },
  structure_wooden_altar: {
    name: "Bàn thờ gỗ nhỏ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bàn thờ gỗ đơn sơ áp tường đặt bát hương, chân đèn và tấm di ảnh cũ, neo mặt đất Y=800px.",
  },
  structure_wooden_wardrobe: {
    name: "Tủ gỗ hai cánh cũ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Tủ quần áo bằng gỗ tối màu hai cánh khép kín đặt sát góc tường nhà cũ, neo mặt đất Y=800px.",
  },
  structure_hospital_ward_bed: {
    name: "Giường bệnh viện thông thường",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Giường y tế khung kim loại trắng/xám sạch sẽ trong phòng bệnh nội trú, có nệm trắng, gối đầu, lan can chắn hai bên và bảng bệnh án treo cuối giường, neo mặt đất Y=800px.",
  },
  structure_grocery_shelves: {
    name: "Kệ hàng tiệm tạp hóa truyền thống",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hệ kệ gỗ và khung sắt nhiều tầng đặt sát tường phía trong tiệm tạp hóa, xếp các chai lọ, hũ bánh kẹo và gói hàng hóa dạng bóng đen 2D silhouette, neo mặt đất Y=800px.",
  },
  structure_alley_shophouse_facade: {
    name: "Mặt tiền nhà hẻm đô thị Sài Gòn cũ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mặt tiền căn nhà phố trong con hẻm nhỏ Sài Gòn với tường vôi cũ, ban công sắt, dây điện giăng ngang phía trên và khung cửa sổ gỗ, neo mặt đất Y=800px.",
  },
  structure_motorbike: {
    name: "Xe máy (2D Silhouette)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc xe máy số/tay ga phổ thông đặt tiếp đất tại trục Ground Y=800px, hỗ trợ đỗ bên đường hoặc làm phương tiện di chuyển.",
  },
  structure_car_exterior: {
    name: "Xe hơi nhìn từ ngoài vào (Car Exterior)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc xe hơi sedan 4 chỗ nhìn ngang từ bên ngoài với kính cửa tối mờ lộ khoang lái và đèn pha chiếu sáng, neo mặt đất Y=800px.",
  },
  structure_rusted_iron_gate: {
    name: "Cổng sắt sơn xanh khóa xích gỉ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cánh cổng sắt song dọc sơn xanh bạc màu, giữa hai cánh quấn sợi xích sắt gỉ nâu và ổ khóa lớn, neo mặt đất Y=800px.",
  },
  structure_wall_electric_meter: {
    name: "Trụ tường gắn hộp công tơ điện cơ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mảng tường rêu phong gắn hộp công tơ điện vỏ nhựa đục, mặt kính tròn sáng bóng lộ đĩa nhôm quay chậm và dãy số 05212 phát sáng nhẹ, neo mặt đất Y=800px.",
  },
  structure_wooden_stool_hanging_bulb: {
    name: "Ghế đẩu gỗ và bóng đèn tròn treo dây cuộn",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc ghế đẩu gỗ đặt sát cửa, phía trên treo lơ lửng bóng đèn tròn sợi đốt tỏa ánh sáng vàng ấm với đoạn dây điện cuộn gọn buộc thắt không cắm nguồn, neo mặt đất Y=800px.",
  },
  structure_white_sheet_furniture: {
    name: "Bộ bàn ghế gỗ phủ vải trắng",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bộ bàn ghế gỗ phòng khách bỏ hoang được phủ kín bằng tấm vải trắng bám bụi mờ ảo, neo mặt đất Y=800px.",
  },
  structure_mechanic_repair_stall: {
    name: "Sạp sửa xe & quán nước cóc đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Góc sạp sửa xe nhỏ đầu hẻm với thùng đồ nghề, lốp xe cũ, bàn nhựa thấp và ly thủy tinh, neo mặt đất Y=800px.",
  },
  structure_hill_villa: {
    name: "Biệt thự trên triền đồi",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cả một sườn đồi thông, trên cao là căn biệt thự kiểu Pháp có một ô cửa kính còn sáng đèn. Rộng hơn nửa sân khấu nên đặt giữa. Chỉ dùng ngoài trời, neo mặt đất Y=800px.",
  },
  structure_villa: {
    name: "Biệt thự kiểu Pháp",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Biệt thự hai tầng mái dốc, ống khói, hiên kính, nhìn từ ngoài. Chỉ dùng ngoài trời, neo mặt đất Y=800px.",
  },
  structure_big_block: {
    name: "Khối nhà nhiều tầng",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mặt tiền bệnh viện, trường học, khách sạn, chung cư, công sở nhìn từ ngoài, vài ô cửa còn đèn. Chỉ dùng ngoài trời, neo mặt đất Y=800px.",
  },
  structure_pagoda: {
    name: "Ngôi chùa mái cong",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ngôi chùa hai tầng mái cong nhìn từ ngoài, cửa giữa có ánh đèn. Chỉ dùng ngoài trời, neo mặt đất Y=800px.",
  },
  structure_border_station: {
    name: "Nhà ga trên đèo có tháp đồng hồ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Nhà ga hai tầng có tháp đồng hồ, cánh trái bắc trên vòm đường ray, cánh phải ăn vào vách đá. Chỉ dùng ngoài trời, neo mặt đất Y=800px.",
  },
  structure_border_line: {
    name: "Vạch sơn ranh giới",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Vạch sơn trắng chạy từ sát máy tới chân tường rồi trèo lên tường, chia khung hình làm hai bên. Nằm trên sàn, dưới chân nhân vật.",
  },
  structure_open_window: {
    name: "Cửa sổ mở toang",
    allowedSlots: ["far_left", "mid_left", "mid_right", "far_right"],
    reason: "Cửa sổ hai cánh mở hẳn, rèm bay. Trong nhà thì cửa sổ có sẵn của phòng tự mở ra, không đặt ở giữa khung hình.",
  },
  structure_two_story_abandoned_alley_house: {
    name: "Mặt tiền nhà 1 trệt 1 lầu bỏ hoang rêu phong cuối hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mặt tiền căn nhà phố hẻm 1 trệt 1 lầu bỏ hoang lâu năm, tường vôi loang lổ mảng rêu mốc, cửa kính mờ kéo rèm kín, ban công tầng 1 trống rỗng, neo mặt đất Y=800px.",
  },
  structure_office_desk_files: {
    name: "Bàn làm việc hành chính điện lực kèm ghế",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bàn gỗ/kim loại văn phòng đơn giản mặt phẳng ở độ cao Y=-75px bày chồng sổ giao tuyến cũ và giấy bản đồ vẽ tay, kèm ghế tựa văn phòng, neo Ground Y=800px.",
  },
  structure_metal_filing_cabinet: {
    name: "Tủ sắt đứng đựng hồ sơ lưu trữ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Tủ sắt hồ sơ cao 4 ngăn kéo dọc có tay cầm và nhãn dán năm (2009), một ngăn kéo hé nhẹ lộ tập biên bản cũ, neo Ground Y=800px.",
  },
  structure_locked_storage_locker: {
    name: "Ngăn tủ kho vật tư khóa hai ổ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Kệ/tủ sắt lưới kho điện lực có cánh cửa chốt hai ổ khóa móc lớn, neo Ground Y=800px.",
  },
  structure_clean_columbarium_wall: {
    name: "Tường hộc gửi tro cốt chùa trung tính",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bức tường chia nhiều ô vuông lưu tro cốt đồng đều trung tính, làm nổi bật hai ngăn nằm sát cạnh nhau ở tầm mắt, neo Ground Y=800px.",
  },
  structure_utility_pole_transformer: {
    name: "Cột điện bê tông & trạm biến áp đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Trụ điện bê tông cao gắn hộp trạm biến áp kim loại và bó dây cáp điện vươn ngang qua hẻm, neo Ground Y=800px.",
  },
  structure_frosted_glass_door: {
    name: "Cửa chính kính mờ kéo rèm kín (góc nhìn trong nhà)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Khung cửa chính hai cánh kính mờ nhà phố Sài Gòn thập niên 90–2000 có rèm xám đục hé khe sáng đèn đường ngoài hẻm, neo Ground Y=800px.",
  },
  structure_shipping_container: {
    name: "Thùng công ten nơ thép 12m (BN-8402)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Thùng công ten nơ thép dài hình hộp chữ nhật đặt tiếp đất tại bãi cảng/sân bê tông, vách tôn sóng dọc, đầu phải có hai cánh cửa sắt kèm thanh gài dọc và dây chì niêm phong nhỏ ở chính giữa, neo Ground Y=800px.",
  },
};

export interface DetailRule {
  name: string;
  allowedSlots: SlotId[];
  reason: string;
}

const ITEM_RULES = Object.fromEntries(
  HELD_ITEM_CATALOG.filter((m) => m.id !== "none").map((m) => [m.id, { name: m.name, allowedSlots: ALL_GROUND_SLOT_IDS, reason: "Đồ cầm tay đặt trên sàn, hoặc dùng offsetY âm để đặt trên mặt bàn." }])
) as Record<ItemDetailId, DetailRule>;

export const DETAIL_RULES: Record<DetailId, DetailRule> = {
  ...ITEM_RULES,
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
  detail_child_sandals: {
    name: "Đôi dép trẻ con bỏ lại trên mặt đất",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đôi dép trẻ con nằm chỏng chơ bỏ lại bắt buộc phải tiếp đất tại Y=800px (đặc biệt ven mép nước bờ kênh, đầu cầu khỉ hoặc vệ cỏ hoang vu).",
  },
  detail_offering_tray_toys: {
    name: "Mẹt đồ cúng cô hồn trên đất (Nải chuối, nhang & đồ chơi đất nung)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mẹt tre lót lá chuối cúng cô hồn kèm nải chuối, đồ chơi đất nung và nén nhang đỏ tỏa khói trắng tiếp đất tại mọi vị trí Y=800px.",
  },
  detail_matchbox: {
    name: "Hộp quẹt diêm cổ để bàn",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bao diêm giấy nhỏ màu vàng nâu cũ kỹ đặt trên mặt bàn gỗ cạnh đèn dầu hột vịt (hỗ trợ offsetY âm để đặt trên bàn) hoặc tiếp đất Y=800px.",
  },
  detail_water_droplets: {
    name: "Giọt nước nhỏ tí tách bên ngoài cửa sổ",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Chuỗi giọt nước đọng và rơi tí tách tạo gợn sóng nhỏ ngay bên ngoài bệ cửa sổ gỗ hoặc trên mặt đất đêm khuya, hỗ trợ mọi slot và offsetY.",
  },
  detail_porridge_bowl: {
    name: "Bát cháo trắng & muỗng sứ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Tô/bát cháo trắng bốc làn khói ấm mỏng cùng chiếc muỗng sứ đặt trên mặt bàn gỗ nông thôn (hỗ trợ offsetY âm, ví dụ -75 để đặt khớp mặt bàn) hoặc tiếp đất Y=800px.",
  },
  detail_steaming_teacup_tray: {
    name: "Khay trà nóng, tách gốm bốc khói, đĩa chanh & thìa bạc",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Khay trà nhỏ đặt trên mặt bàn làm việc (hỗ trợ offsetY âm, ví dụ -75) hoặc tiếp đất Y=800px, gồm tách gốm bốc khói, đĩa lát chanh và thìa bạc.",
  },
  detail_sleeping_pill_bottle: {
    name: "Lọ thuốc an thần nhỏ đổ lăn lóc",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Lọ thủy tinh nhỏ nằm nghiêng đổ ngang cùng nắp bật rời trên mặt bàn (offsetY âm) hoặc trên sàn Y=800px.",
  },
  detail_ceramic_tea_warmer: {
    name: "Đế hâm nóng gốm sứ cắm điện dưới gầm bàn",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đế hâm nóng gốm sứ tròn dẹt cắm dây vào ổ điện âm tường, đặt dưới gầm bàn hoặc sát chân tường ở trục Ground Y=800px.",
  },
  detail_npc_silhouette_standing: {
    name: "Bóng người NPC đứng (Cơ thể thuần)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng đen cơ thể người đơn giản không gương mặt, không quần áo, tiếp đất Y=800px tại mọi vị trí mặt đất để ghép cảnh đông người hoặc người qua đường.",
  },
  detail_npc_silhouette_walking: {
    name: "Bóng người NPC bước đi (Cơ thể thuần)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng đen cơ thể người đang sải bước (không gương mặt, không quần áo), tiếp đất Y=800px tại mọi vị trí mặt đất cho cảnh phố xá, chợ đêm hoặc dòng người di chuyển.",
  },
  detail_npc_crowd_group: {
    name: "Nhóm đông người NPC đứng tụ tập (4 người)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cụm 4 bóng người cơ thể thuần không gương mặt, không quần áo đứng tụ tập với chiều cao và tư thế khác nhau, tiếp đất Y=800px để tạo nhanh cảnh đám đông.",
  },
  detail_npc_crowd_walking: {
    name: "Đoàn người NPC di chuyển (4 người)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cụm 4 bóng người cơ thể thuần không gương mặt, không quần áo đang bước đi cùng chiều, tiếp đất Y=800px cho cảnh chợ đêm đông đúc, lễ hội hoặc đoàn người sơ tán.",
  },
  detail_fish_splash: {
    name: "Cá lóc quẫy nước dưới kênh đêm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng đen thân cá lóc uốn cong vọt nhẹ trên mặt nước kênh tối kèm vòng sóng lan tỏa và giọt nước bắn tung tóe trắng bạc, neo mặt nước Y=800px.",
  },
  detail_falling_coconut: {
    name: "Trái dừa khô rụng bịch xuống đất",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Trái dừa khô vỏ sẫm màu nằm lăn trên nền đất ven gốc dừa kèm vệt chuyển động rơi thẳng đứng và bụi đất nhẹ bắn lên, bắt buộc tiếp đất tại Y=800px.",
  },
  detail_rooster_crowing: {
    name: "Bóng gà trống gáy sáng phía xa",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Bóng đen con gà trống vươn cổ cất tiếng gáy sáng đầu tiên trên bờ rào hoặc mái rơm với sóng âm thanh mờ nhạt lan tỏa trong sương sớm (hỗ trợ mọi Ground & Air Slots).",
  },
  detail_wet_footprints: {
    name: "Dấu chân trần ướt sũng quanh nhà",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chuỗi dấu bàn chân trần ướt sũng nước bùn loang lổ trên nền đất ngoài hiên và dưới bệ cửa sổ (Y=800px), mô phỏng dấu vết thực thể ma đi chân đất lép nhép vòng quanh nhà tìm lối vào.",
  },
  detail_water_spinach_garden: {
    name: "Luống rau muống ven mương vườn quê",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cụm dây và lá rau muống xanh sẫm mọc lan sát mép đất ẩm ven vườn chuối dừa miền Tây (Y=800px), phong cách bóng đen tối giản 2D silhouette.",
  },
  detail_wooden_abacus: {
    name: "Bàn tính gỗ cổ (Abacus)",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc bàn tính khung gỗ chữ nhật với các thanh dọc xâu hạt gỗ tròn có thể gạt lên xuống, đặt trên mặt quầy tạp hóa (hỗ trợ offsetY: -75) hoặc mặt đất Y=800px.",
  },
  detail_cctv_monitor: {
    name: "Màn hình đầu ghi camera 4 mắt",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Màn hình nhỏ đặt trên quầy chia 4 khung hình giám sát phát ánh sáng xanh xám lạnh lẽo trong đêm tối, hiển thị bóng mờ đôi bàn tay ở góc quầy (hỗ trợ offsetY: -75).",
  },
  detail_cookie_tin_box: {
    name: "Hộp thiếc bánh quy cũ đựng tiền & sổ nhỏ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hộp thiếc bánh quy cũ kỹ đặt dưới gầm giường hoặc mặt đất (Y=800px), nắp mở hé lộ các cọc tiền buộc dây thun vàng và cuốn sổ nhỏ bìa nhựa.",
  },
  detail_vintage_framed_photo: {
    name: "Tấm ảnh đen trắng năm 1983 ngả vàng trên bàn thờ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Khung ảnh nhỏ đặt trên bàn thờ (dùng offsetY) hoặc nền đất (Y=800px) lồng tấm hình đen trắng năm 1983 ngả vàng chụp cô gái trẻ tóc bện đuôi sam đứng cạnh người phụ nữ ôm tạp dề.",
  },
  detail_ceiling_fan: {
    name: "Quạt trần cũ",
    allowedSlots: ALL_AIR_SLOT_IDS,
    reason: "Quạt trần ba cánh kim loại treo trục dài trên trần nhà quay chậm chạp, chỉ đặt ở các vị trí trên không (air_left, air_center, air_right).",
  },
  detail_sweet_soup_pot: {
    name: "Nồi chè đậu đen & gáo múc trên sạp đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Nồi nhôm lớn đựng chè đậu đen đặt trên bếp than nhỏ kèm vá múc và chồng chén sứ bên sạp bán hàng đầu hẻm, tỏa làn khói ấm mỏng, neo mặt đất Y=800px.",
  },
  detail_motorbike_parked: {
    name: "Chiếc xe máy cũ đậu đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng đen 2D silhouette chiếc xe máy số phổ thông dựng chân chống bên lề con hẻm đô thị, đại diện cho phương tiện chạy xe ôm, neo mặt đất Y=800px.",
  },
  detail_small_stone_plaque: {
    name: "Bia đá nhỏ khắc tên & ảnh ép nhựa",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Tấm bia đá hoa cương nhỏ màu xám đen gắn cạnh hộc gửi tro cốt số 42 (hỗ trợ offsetY âm), khắc chữ trắng 'Nguyễn Thị Thơm, tức Tám Thơm, sinh năm 1964' kèm tấm ảnh đen trắng ép nhựa bóng dán góc bia.",
  },
  detail_peeking_shadow_door: {
    name: "Bóng lấp ló sau khe cửa / rìa tường",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Bóng người mờ ảo chỉ lộ nửa đầu, vai và một con mắt trắng mờ hé nhìn ra từ mép cửa hoặc góc tường, dùng tạo cảm giác bị theo dõi rình rập.",
  },
  detail_curtain_silhouette: {
    name: "Bóng người ẩn sau màn sương / rèm mỏng",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Dáng đứng mờ nhòe với đường viền mềm ẩn sau lớp màn vải hoặc làn sương mỏng đung đưa nhẹ, neo mặt đất Y=800px.",
  },
  detail_distant_mist_figure: {
    name: "Bóng ma mờ tít phía xa",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bóng người đứng bất động mờ ảo không rõ ngũ quan ở tầng hậu cảnh xa trong sương đêm, độ mờ thấp tạo cảm giác rờn rợn tinh tế.",
  },
  detail_shadow_hand_reach: {
    name: "Cánh tay bóng mờ thò ra từ góc khuất",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cánh tay gầy dài mờ ảo với các ngón tay xương xẩu thò nhẹ ra từ gầm giường, khe tủ, góc tường hoặc rìa khung hình rồi thụt lại.",
  },
  detail_eerie_glowing_eyes: {
    name: "Đôi mắt mờ lóe trong bóng tối",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cặp mắt trắng đục hoặc đỏ nhạt lờ mờ ẩn hiện trong góc tối hoàn toàn (hốc tủ, tán cây, khung cửa sổ tối) mà không lộ thân hình.",
  },
  detail_cut_electric_wire: {
    name: "Đầu dây điện bị cắt cụt cháy đen",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Sợi cáp điện từ trên cao thòng xuống cách tường hai mét, đầu dây bị cắt đứt nham nhở cháy đen như đuôi chuột, hỗ trợ mọi Ground & Air Slots.",
  },
  detail_krama_bundle_altar: {
    name: "Gói khăn rằn buộc nút chết đặt trên bàn thờ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Gói vải khăn rằn cũ buộc nút chết nằm trên mặt gỗ sạch bóng của bàn thờ (hỗ trợ offsetY âm) hoặc tiếp đất Y=800px.",
  },
  detail_ceramic_ash_urn: {
    name: "Hũ gốm nhỏ đựng tro cốt",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc hũ gốm men sứ nhỏ có nắp đậy đặt trong hộc tường chùa hoặc trên bàn thờ (hỗ trợ offsetY âm) hoặc tiếp đất Y=800px.",
  },
  detail_faceless_hair_ghost: {
    name: "Hồn ma không mặt tóc xõa bí ẩn",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Thực thể oan hồn bí ẩn không mang hình hài người thường: đầu trống không mặt mũi, mái tóc đen dài xõa kín phủ xuống tà áo liệm rách tan vào sương khói, hỗ trợ mọi Ground & Air Slots.",
  },
  detail_ghost_aura_cold_mist: {
    name: "Hào quang sương lạnh âm khí",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Làn sương âm khí lạnh lẽo xoáy tròn màu xanh lân tinh nhạt, đặt làm hào quang nền sau nhân vật hoặc vật bị ám tại mọi vị trí.",
  },
  detail_ghost_aura_blood_curse: {
    name: "Hào quang oán khí đỏ thẫm",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Luồng oán khí đỏ máu pha khói đen bốc lên cuồn cuộn quanh thực thể hoặc vật bị nguyền rủa tại mọi vị trí.",
  },
  detail_ghost_aura_void_vortex: {
    name: "Vòng xoáy bóng tối nuốt sáng",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Vòng xoáy bóng tối thẳm sâu kèm các đốm tro tàn ma mị bẻ cong không gian xung quanh thực thể bí ẩn tại mọi vị trí.",
  },
  detail_coal_stove_alley: {
    name: "Bếp than tổ ong nhỏ đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc bếp lò than tổ ong thấp đặt trên nền xi măng đầu hẻm (Y=800px) với khe gió ánh đỏ hồng và làn khói mỏng.",
  },
  detail_vegetable_basket: {
    name: "Rổ tre đựng rau xanh",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc rổ tre tròn đầy cọng rau xanh sẫm đặt sát mặt đất trước cửa nhà hẻm (Y=800px).",
  },
  detail_beer_table_glasses: {
    name: "Bàn nhựa nhậu thấp & ly bia đầu hẻm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Bàn nhựa vuông thấp kiểu vỉa hè Sài Gòn cùng 2 ly bia đá, chai bia cũ và đĩa mồi nhỏ đặt trên mặt đất (Y=800px).",
  },
  detail_alley_street_lamp: {
    name: "Đèn đường cột sắt đầu/cuối hẻm",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cần đèn đường công cộng cũ nhô ra từ tường/cột cao, hỗ trợ Ground Slots (cột đứng) và Air Slots (đầu đèn).",
  },
  detail_warm_lit_frosted_window: {
    name: "Ô cửa kính mờ phát ánh đèn vàng ấm & mép rèm khẽ động",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Khung cửa sổ kính mờ phát ánh vàng hổ phách ấm áp giữa bóng tối cúp điện toàn hẻm, hỗ trợ mọi Ground & Air Slots.",
  },
  detail_glass_wiping_condensation: {
    name: "Vết hơi nước & vòng lau tròn trên mặt kính công tơ",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cụm các vệt nước đọng dạng vòng xoắn tròn trên mặt kính công tơ, đặt thấp hơn vai người lớn hoặc khớp vị trí hộp công tơ.",
  },
  detail_wrinkled_ghost_hands_altar: {
    name: "Đôi bàn tay gầy nhăn đặt lên bàn thờ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cặp bàn tay người già gầy guộc đặt nhẹ lên mặt gỗ bàn thờ (hỗ trợ offsetY âm) hoặc mặt đất Y=800px.",
  },
  detail_two_bw_altar_photos: {
    name: "Hai khung ảnh thờ đen trắng đặt cạnh nhau",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hai tấm khung di ảnh cổ đen trắng đặt sát nhau trên mặt bàn thờ (hỗ trợ offsetY âm) hoặc mặt đất Y=800px.",
  },
  detail_columbarium_nameplate: {
    name: "Tấm bảng tên nhỏ trung tính gắn ngăn tro cốt",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tấm bảng tên nhỏ hình chữ nhật màu đá/mica xám nhạt gắn trước hộc lưu tro cốt, hỗ trợ mọi slot và offsetY.",
  },
  detail_open_krama_cloth: {
    name: "Tấm khăn rằn đã gỡ nút rũ xuống mặt bàn",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chiếc khăn rằn caro cũ bung mở mềm mại nằm cạnh hũ tro cốt trên bàn thờ (hỗ trợ offsetY âm) hoặc mặt đất Y=800px.",
  },
  detail_tiny_3watt_bulb: {
    name: "Bóng đèn tròn nhỏ 3 oát ánh vàng yếu",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Bóng đèn sợi đốt nhỏ xíu tỏa ánh sáng vàng dịu rất yếu chỉ đủ soi mờ cạnh di ảnh, hỗ trợ mọi slot.",
  },
  detail_dust_motes_cobwebs: {
    name: "Mạng nhện góc phòng & hạt bụi lơ lửng",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Mạng nhện mỏng giăng góc trần/vách cùng các hạt bụi li ti trôi chậm trong luồng sáng mờ, hỗ trợ mọi slot.",
  },
  detail_pendulum_clock: {
    name: "Đồng hồ quả lắc tủ đứng",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đồng hồ quả lắc tủ gỗ cao gần bằng người, đứng trên sàn Y=800px sát tường.",
  },
  detail_biscuit_tray: {
    name: "Khay bánh quy đổ lăn lóc",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Khay bánh quy đặt trên mặt bàn bằng offsetY âm, vài chiếc rơi ra ngoài khay.",
  },
  detail_tape_recorder: {
    name: "Máy ghi âm băng cát xét",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Máy ghi âm xách tay có hai cuộn băng quay, đặt trên mặt bàn bằng offsetY âm.",
  },
  detail_neu_pole: {
    name: "Cây nêu ngày Tết",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cây tre cao khoảng 470px, ngọn cong có lá, treo mấy miếng đất nung đung đưa. Dựng giữa sân ở trục Ground Y=800px, chỉ dùng ngoài trời.",
  },
  detail_neu_pole_down: {
    name: "Cây nêu đã hạ, nằm dưới đất",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cây tre dài khoảng 440px nằm ngang mặt đất, ngọn lá và miếng đất nung ở đầu phải. Nằm sát đất ở trục Ground Y=800px, chỉ dùng ngoài trời.",
  },
  detail_neu_pole_shadow: {
    name: "Bóng cây nêu in trên vách",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Cái bóng mờ của cây nêu, cao khoảng 470px, đứng yên không đung đưa. Đặt sau lưng nhân vật, trước mặt tiền nhà; dùng events show/hide để bóng hiện ra hoặc biến mất.",
  },
  detail_lime_arrow: {
    name: "Cung tên rắc bằng vôi trên sân",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Vệt vôi trắng hình cung tên nằm bẹt trên đất, rộng khoảng 300px. Nằm bẹt ở trục Ground Y=800px ngoài sân; dùng events hide khi bị quét sạch.",
  },
  detail_straw_sandals: {
    name: "Đôi dép cỏ bện rơm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hai chiếc dép rơm cỡ người lớn nhìn từ phía gót, rộng khoảng 76px, không có chân người. Tiếp đất Y=800px hoặc nằm trên bậc thềm (xem detail_door_steps).",
  },
  detail_meal_tray: {
    name: "Mâm cơm",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mâm tròn có tô thịt kho, đĩa dưa, chén nước mắm, chén cơm và đôi đũa, rộng khoảng 130px. Đặt trên bàn bằng offsetY âm (bàn gỗ nhỏ: -75) hoặc trên đất Y=800px.",
  },
  detail_rice_jar: {
    name: "Chum gạo",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Chum sành bụng tròn có nắp gỗ, cao khoảng 96px. Đặt trên đất ở trục Ground Y=800px, thường ở góc bếp.",
  },
  detail_low_chair: {
    name: "Ghế thấp của con nít",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ghế gỗ có lưng tựa, cao khoảng 84px, bằng nửa ghế người lớn. Đặt trên đất ở trục Ground Y=800px.",
  },
  detail_bamboo_fence: {
    name: "Hàng rào tre thấp",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hàng rào cọc tre thưa, rộng khoảng 320px, cao khoảng 92px, nhìn xuyên qua được. Đặt trên đất ở trục Ground Y=800px ngoài trời.",
  },
  detail_door_steps: {
    name: "Bậc thềm ba bậc",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ba bậc gạch đi xuống về phía người xem, mỗi bậc 24px, rộng nhất 350px. Đặt cùng chỗ với cửa, offsetY 0. Đồ nằm trên bậc trên cùng thì offsetY 16, bậc giữa 40, bậc dưới 64, dưới chân thềm 92.",
  },
  detail_smoke_crawling: {
    name: "Khói nhang bẻ ngang, bò về bên phải",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Ba sợi khói bốc lên rồi gãy ngang, bò khoảng 430px sang phải và hạ dần xuống đất. Đặt trùng chỗ với bát nhang nhỏ (scale 0.6), cùng offsetY.",
  },
  detail_house_back_wall: {
    name: "Vách sau nhà lá",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Mảng vách ván và mái lá rộng khoảng 1240px, cao khoảng 560px, đặt sau lưng cánh cửa khi quay cửa nhà từ bên ngoài. zIndex thấp nhất cảnh.",
  },
  detail_bare_footprints: {
    name: "Dấu chân trần lún trong đất",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Hàng dấu chân trần lún trong đất ướt, đủ năm ngón, mũi chân quay về bên phải, rộng khoảng 300px. Nằm bẹt ở trục Ground Y=800px.",
  },
  detail_wall_calendar_2017: {
    name: "Tờ lịch treo tường năm 2017",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Tờ lịch giấy treo trên tường phòng trọ hiển thị dãy số ngày 28, 30, 31 của các tháng năm 2017, hỗ trợ mọi slot.",
  },
  detail_landline_phone_base: {
    name: "Máy điện thoại bàn cố định kiểu cũ",
    allowedSlots: ALL_GROUND_SLOT_IDS,
    reason: "Đế máy điện thoại bàn bấm nút màu ngà/xám cũ kỹ đặt trên mặt bàn gỗ (hỗ trợ offsetY âm -75) hoặc mặt đất Y=800px.",
  },
  detail_ghost_hand_gentle_pat: {
    name: "Bàn tay người già mờ ảo vỗ nhẹ mu bàn tay",
    allowedSlots: ALL_SLOT_IDS,
    reason: "Cánh tay và bàn tay người già gầy guộc sắc trắng xám lạnh mờ ảo, ngón tay thả lỏng hiền từ vỗ nhẹ trong bóng tối, hỗ trợ cả 5 Ground Slots và 3 Air Slots.",
  },
};

const AIR_POSES: CharacterPoseId[] = ["pose_floating", "pose_hanging"];

export function isAirPose(pose: CharacterPoseId): boolean {
  return AIR_POSES.includes(pose);
}

export function supportsVerticalOffset(
  pose?: CharacterPoseId,
  interact_with?: StructureId | "none" | null
): boolean {
  if (!pose) {
    return Boolean(
      interact_with != null &&
        interact_with !== "none" &&
        [
          "structure_wooden_stairs",
          "structure_monkey_bridge",
          "broken_wooden_bridge",
          "structure_wooden_bed",
          "structure_bamboo_bed_net",
          "structure_hammock",
          "hospital_operating_bed",
          "structure_hospital_ward_bed",
          "structure_wooden_chair",
          "structure_office_desk_files",
        ].includes(interact_with)
    );
  }
  return (
    isAirPose(pose) ||
    pose === "pose_lying_down" ||
    pose === "pose_lying_hammock" ||
    pose === "pose_sitting" ||
    pose === "pose_sitting_bed" ||
    pose === "pose_climbing_stairs" ||
    pose === "pose_balancing_bridge" ||
    pose === "pose_kneeling" ||
    pose === "pose_squatting" ||
    pose === "pose_lying_ground" ||
    pose === "pose_swimming" ||
    pose === "pose_drowning" ||
    pose === "pose_floating_corpse" ||
    (interact_with != null &&
      interact_with !== "none" &&
      [
        "structure_wooden_stairs",
        "structure_monkey_bridge",
        "broken_wooden_bridge",
        "structure_wooden_bed",
        "structure_bamboo_bed_net",
        "structure_hammock",
        "hospital_operating_bed",
        "structure_hospital_ward_bed",
        "structure_wooden_chair",
      ].includes(interact_with))
  );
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
  if (!rule) {
    return {
      allowedSlots: ["mid_left", "center", "mid_right"],
      reason: "Công trình tùy biến (mặc định đặt trên mặt đất).",
    };
  }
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
  if (!rule) {
    return {
      allowedSlots: ["center", "mid_left", "mid_right"],
      reason: "Đạo cụ chi tiết tùy biến.",
    };
  }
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

/** Người và vật trên không được hạ thấp tới sát mặt đất, chỉ không chạm đất */
export const AIR_LOWEST_Y = GROUND_Y - 20;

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
  const offsetY = slot.type === "ground" ? 0 : Math.max(-210, Math.min(AIR_LOWEST_Y - slot.y, Math.round(y - slot.y)));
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

