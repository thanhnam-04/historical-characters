// Hero Reel: tài liệu đề xuất sản xuất phim trước rồi lưu trong thư viện.
// Khi chưa có phim, trình phát chạy bản phân cảnh (storyboard) theo đúng kịch bản.
// Gắn videoUrl cho một reel là trình phát chuyển sang phát phim thật.
// visual: palace | map | march | camp | fort | battle | river | stakes | city | hero

export const reels = [
  {
    id: "quang-trung-1789",
    heroId: "quang-trung",
    chapter: "Đại phá quân Thanh",
    subtitle: "Mùa xuân Kỷ Dậu 1789",
    style: "2D cinematic sử thi",
    videoUrl: null,
    scenes: [
      {
        duration: 7,
        visual: "palace",
        place: "Phú Xuân",
        title: "Tin dữ từ Bắc Hà",
        text: "Cuối năm 1788, hàng vạn quân Thanh do Tôn Sĩ Nghị chỉ huy kéo vào Thăng Long. Tin cấp báo được đưa gấp về Phú Xuân.",
      },
      {
        duration: 8,
        visual: "hero",
        place: "Núi Bân, Phú Xuân",
        title: "Lên ngôi hoàng đế",
        text: "Nguyễn Huệ lên ngôi hoàng đế, lấy niên hiệu Quang Trung, rồi lập tức chuẩn bị tiến quân ra Bắc.",
      },
      {
        duration: 9,
        visual: "map",
        place: "Phú Xuân → Bắc Hà",
        title: "Đại quân lên đường",
        text: "Đoàn quân Tây Sơn hành quân thần tốc dọc theo đường bộ ra Bắc.",
      },
      {
        duration: 9,
        visual: "camp",
        place: "Nghệ An",
        title: "Tuyển quân ở Nghệ An",
        text: "Dừng chân ở Nghệ An, Quang Trung tuyển thêm quân, tổ chức lại đội ngũ và duyệt binh.",
      },
      {
        duration: 10,
        visual: "camp",
        place: "Tam Điệp",
        title: "Hội quân ở Tam Điệp",
        text: "Tại Tam Điệp, đại quân hội với cánh quân đang giữ phòng tuyến. Sử cũ chép nhà vua cho quân ăn Tết trước, hẹn ngày vào Thăng Long.",
      },
      {
        duration: 12,
        visual: "fort",
        place: "Hà Hồi",
        title: "Vây đồn Hà Hồi",
        text: "Đêm mùng 3 Tết, quân Tây Sơn bí mật vây đồn Hà Hồi. Quân Thanh trong đồn hoảng sợ, xin hàng.",
      },
      {
        duration: 14,
        visual: "battle",
        place: "Ngọc Hồi – Đống Đa",
        title: "Trận Ngọc Hồi – Đống Đa",
        text: "Mờ sáng mùng 5 Tết, quân Tây Sơn tấn công đồn Ngọc Hồi; một cánh quân khác đánh vào Đống Đa. Các đồn lũy quân Thanh lần lượt tan vỡ.",
      },
      {
        duration: 12,
        visual: "city",
        place: "Thăng Long",
        title: "Tiến vào Thăng Long",
        text: "Tôn Sĩ Nghị vội vã bỏ chạy qua sông Hồng. Ngày mùng 5 Tết, đoàn quân Tây Sơn tiến vào Thăng Long.",
      },
      {
        duration: 9,
        visual: "hero",
        place: "Thăng Long",
        title: "Quang Trung hỏi con",
        text: "“Các con vừa chứng kiến cuộc tiến quân mùa xuân Kỷ Dậu. Theo con, điều gì khiến đối phương bất ngờ nhất?”",
        dramatized: true,
      },
    ],
    question:
      "Theo con, điều gì khiến quân Thanh bất ngờ nhất trong mùa xuân Kỷ Dậu?",
  },
  {
    id: "ngo-quyen-938",
    heroId: "ngo-quyen",
    chapter: "Trận địa cọc Bạch Đằng",
    subtitle: "Năm 938",
    style: "2D cinematic kết hợp thủy mặc",
    videoUrl: null,
    scenes: [
      {
        duration: 8,
        visual: "palace",
        place: "Đại La",
        title: "Kẻ phản bội",
        text: "Năm 937, Kiều Công Tiễn giết Dương Đình Nghệ để đoạt chức, rồi cầu cứu nhà Nam Hán.",
      },
      {
        duration: 8,
        visual: "march",
        place: "Ái Châu → Đại La",
        title: "Ngô Quyền ra Bắc",
        text: "Ngô Quyền đem quân từ Ái Châu ra trừng trị Kiều Công Tiễn, chuẩn bị đón đánh quân Nam Hán.",
      },
      {
        duration: 10,
        visual: "stakes",
        place: "Cửa sông Bạch Đằng",
        title: "Bãi cọc dưới lòng sông",
        text: "Ngô Quyền cho quân đóng cọc gỗ đầu bịt sắt ở cửa sông Bạch Đằng. Khi nước lên, bãi cọc chìm dưới mặt nước.",
      },
      {
        duration: 10,
        visual: "river",
        place: "Sông Bạch Đằng",
        title: "Nhử giặc vào trận",
        text: "Lúc triều lên, thuyền nhẹ của ta ra khiêu chiến rồi giả thua, dụ đoàn thuyền của Hoằng Tháo tiến sâu vào bãi cọc.",
      },
      {
        duration: 12,
        visual: "battle",
        place: "Sông Bạch Đằng",
        title: "Nước rút, cọc nhô lên",
        text: "Khi nước triều rút, quân ta đổ ra đánh. Thuyền giặc quay đầu thì va phải cọc, vỡ và đắm rất nhiều. Hoằng Tháo tử trận.",
      },
      {
        duration: 8,
        visual: "city",
        place: "Cổ Loa",
        title: "Ngô Vương",
        text: "Năm 939, Ngô Quyền xưng vương, đóng đô ở Cổ Loa, mở ra thời kỳ độc lập lâu dài.",
      },
      {
        duration: 8,
        visual: "hero",
        place: "Cổ Loa",
        title: "Ngô Quyền hỏi con",
        text: "“Nếu không có thủy triều, bãi cọc của ta có còn tác dụng không? Con hãy thử giải thích.”",
        dramatized: true,
      },
    ],
    question: "Vì sao thủy triều lại quan trọng với trận địa cọc Bạch Đằng?",
  },
  {
    id: "tran-hung-dao-1288",
    heroId: "tran-hung-dao",
    chapter: "Bạch Đằng năm 1288",
    subtitle: "Kháng chiến chống Nguyên lần thứ ba",
    style: "Tranh lịch sử điện ảnh",
    videoUrl: null,
    scenes: [
      {
        duration: 8,
        visual: "march",
        place: "Vạn Kiếp",
        title: "Quân Nguyên lại đến",
        text: "Cuối năm 1287, quân Nguyên do Thoát Hoan chỉ huy tiến vào Đại Việt lần thứ ba.",
      },
      {
        duration: 10,
        visual: "river",
        place: "Vân Đồn",
        title: "Đoàn thuyền lương bị đánh tan",
        text: "Tướng Trần Khánh Dư đánh tan đoàn thuyền chở lương của giặc ở Vân Đồn. Quân Nguyên lâm vào cảnh thiếu lương.",
      },
      {
        duration: 10,
        visual: "stakes",
        place: "Sông Bạch Đằng",
        title: "Bày trận cọc",
        text: "Biết giặc sẽ rút theo đường thủy, Trần Hưng Đạo cho đóng cọc ở sông Bạch Đằng và bố trí quân mai phục.",
      },
      {
        duration: 12,
        visual: "battle",
        place: "Sông Bạch Đằng",
        title: "Trận Bạch Đằng",
        text: "Tháng 4 năm 1288, đoàn thuyền của Ô Mã Nhi lọt vào trận địa. Nước rút, thuyền giặc mắc cọc; quân Trần tấn công và bắt sống Ô Mã Nhi.",
      },
      {
        duration: 8,
        visual: "hero",
        place: "Thăng Long",
        title: "Trần Hưng Đạo hỏi con",
        text: "“Con thấy ta đã học được điều gì từ trận Bạch Đằng năm 938?”",
        dramatized: true,
      },
    ],
    question: "Trận Bạch Đằng năm 1288 giống và khác trận năm 938 ở điểm nào?",
  },
];

export const reelById = (id) => reels.find((reel) => reel.id === id);
export const reelDuration = (reel) =>
  reel.scenes.reduce((total, scene) => total + scene.duration, 0);
