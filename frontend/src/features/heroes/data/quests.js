// Hero Quest: mỗi chương là một bản đồ gồm các hộp bí mật (Mystery Boxes).
// Câu hỏi lấy từ ngân hàng đã biên tập, không do AI tạo trong lúc chơi.

export const boxTypes = {
  knowledge: { label: "Hộp Tri thức", seconds: 15, icon: "BookOpen" },
  mystery: { label: "Hộp Bí mật", seconds: 20, icon: "Search" },
  timeline: { label: "Hộp Thời gian", seconds: 30, icon: "Clock" },
  place: { label: "Hộp Địa danh", seconds: 20, icon: "MapPin" },
  decode: { label: "Hộp Giải mã", seconds: 45, icon: "Link2" },
  seal: { label: "Hộp Ấn tín", seconds: 40, icon: "Stamp" },
};

export const quests = [
  {
    id: "quang-trung-1789",
    heroId: "quang-trung",
    reelId: "quang-trung-1789",
    title: "Hành trình Đại phá quân Thanh",
    subtitle: "Mùa xuân Kỷ Dậu 1789",
    sealName: "Ấn tín Quang Trung",
    intro:
      "Các con hãy cùng trẫm đi từ Phú Xuân ra Thăng Long. Mỗi chặng đường có một hộp bí mật. Vượt qua thử thách để mở chặng tiếp theo!",
    map: {
      // Sơ đồ minh họa thứ tự các chặng, không phải bản đồ tỉ lệ.
      route: [
        { id: "phu-xuan", label: "Phú Xuân", x: 62, y: 92 },
        { id: "nghe-an", label: "Nghệ An", x: 40, y: 70 },
        { id: "tam-diep", label: "Tam Điệp", x: 46, y: 50 },
        { id: "ha-hoi", label: "Hà Hồi", x: 56, y: 35 },
        { id: "ngoc-hoi", label: "Ngọc Hồi", x: 50, y: 22 },
        { id: "thang-long", label: "Thăng Long", x: 54, y: 9 },
      ],
    },
    boxes: [
      {
        stop: "phu-xuan",
        type: "knowledge",
        hero: "Trẫm vừa lên ngôi ở Phú Xuân. Con có biết niên hiệu của trẫm không?",
        question:
          "Năm 1788, Nguyễn Huệ lên ngôi hoàng đế, lấy niên hiệu là gì?",
        options: ["Thái Đức", "Quang Trung", "Gia Long", "Cảnh Thịnh"],
        answer: 1,
        hint: "Đây cũng là tên được dùng để gọi nhà vua trong sách sử.",
        explain:
          "Nguyễn Huệ lên ngôi hoàng đế ở Phú Xuân cuối năm 1788, lấy niên hiệu Quang Trung. Thái Đức là niên hiệu của Nguyễn Nhạc.",
      },
      {
        stop: "nghe-an",
        type: "mystery",
        hero: "Ở Nghệ An, trẫm nghe tin về viên tướng chỉ huy quân Thanh. Con đoán xem đó là ai?",
        question: "Đọc ba gợi ý và đoán tên nhân vật:",
        clues: [
          "Là Tổng đốc Lưỡng Quảng của nhà Thanh.",
          "Chỉ huy quân Thanh kéo vào Thăng Long cuối năm 1788.",
          "Bỏ chạy qua cầu phao trên sông Hồng khi quân Tây Sơn tiến đến.",
        ],
        options: ["Sầm Nghi Đống", "Mã Viện", "Tôn Sĩ Nghị", "Thoát Hoan"],
        answer: 2,
        hint: "Mã Viện và Thoát Hoan sống ở những thời kỳ khác.",
        explain:
          "Tôn Sĩ Nghị chỉ huy quân Thanh. Sầm Nghi Đống là tướng giữ đồn Khương Thượng (Đống Đa).",
      },
      {
        stop: "tam-diep",
        type: "timeline",
        hero: "Đường ra Bắc còn dài. Con hãy sắp xếp các chặng theo đúng thứ tự!",
        question: "Sắp xếp các sự kiện từ trước đến sau:",
        items: [
          "Nguyễn Huệ lên ngôi ở Phú Xuân",
          "Tuyển thêm quân ở Nghệ An",
          "Hội quân ở Tam Điệp",
          "Đánh đồn Ngọc Hồi",
        ],
        hint: "Hãy nhìn bản đồ: đoàn quân đi từ phía nam lên phía bắc.",
        explain:
          "Thứ tự đúng: lên ngôi ở Phú Xuân → tuyển quân ở Nghệ An → hội quân ở Tam Điệp → đánh đồn Ngọc Hồi.",
      },
      {
        stop: "ha-hoi",
        type: "place",
        hero: "Chúng ta đã đến Hà Hồi. Đích đến cuối cùng ở đâu, con có biết không?",
        question: "Chạm vào vị trí Thăng Long trên sơ đồ hành quân.",
        target: "thang-long",
        hint: "Thăng Long là chặng cuối cùng, xa nhất về phía bắc.",
        explain:
          "Thăng Long là đích đến của cuộc hành quân. Sau Hà Hồi và Ngọc Hồi, quân Tây Sơn tiến vào Thăng Long.",
      },
      {
        stop: "ngoc-hoi",
        type: "decode",
        hero: "Trận Ngọc Hồi thắng lợi nhờ đâu? Con hãy nối nguyên nhân với kết quả.",
        question: "Chọn kết quả phù hợp với mỗi nguyên nhân:",
        pairs: [
          {
            cause: "Quân Thanh chủ quan, mải vui Tết",
            effect: "Bị tấn công bất ngờ, không kịp chống đỡ",
          },
          {
            cause: "Quân Tây Sơn hành quân thần tốc",
            effect: "Đến nơi sớm hơn dự tính của đối phương",
          },
          {
            cause: "Cầu phao sông Hồng bị đứt khi quân Thanh tháo chạy",
            effect: "Nhiều quân Thanh rơi xuống sông",
          },
        ],
        hint: "Đọc kỹ từng nguyên nhân: điều gì xảy ra ngay sau đó?",
        explain:
          "Tốc độ hành quân và thời điểm tấn công vào dịp Tết khiến quân Thanh bất ngờ. Khi tháo chạy, cầu phao bị đứt khiến nhiều quân Thanh rơi xuống sông.",
      },
      {
        stop: "thang-long",
        type: "seal",
        hero: "Đây là hộp Ấn tín cuối cùng. Trả lời đúng, con sẽ nhận ấn tín của trẫm!",
        question:
          "Vì sao chiến dịch mùa xuân Kỷ Dậu 1789 giành thắng lợi nhanh chóng?",
        options: [
          "Vì quân Thanh tự rút về nước trước Tết",
          "Vì hành quân thần tốc, tấn công bất ngờ khi đối phương chủ quan",
          "Vì cuộc chiến kéo dài nhiều năm làm quân Thanh kiệt sức",
          "Vì quân Tây Sơn đông gấp nhiều lần quân Thanh",
        ],
        answer: 1,
        hint: "Nhớ lại các hộp trước: tốc độ và thời điểm tấn công.",
        explain:
          "Chỉ trong vài ngày đầu xuân Kỷ Dậu, quân Tây Sơn đã giải phóng Thăng Long nhờ hành quân thần tốc và tấn công bất ngờ.",
      },
    ],
  },
  {
    id: "ngo-quyen-938",
    heroId: "ngo-quyen",
    reelId: "ngo-quyen-938",
    title: "Giải mã Bạch Đằng 938",
    subtitle: "Từ Ái Châu đến cửa sông Bạch Đằng",
    sealName: "Ấn tín Ngô Vương",
    intro:
      "Ta cần những người trợ thủ hiểu sông nước. Con hãy mở từng hộp để cùng ta chuẩn bị trận Bạch Đằng!",
    map: {
      route: [
        { id: "ai-chau", label: "Ái Châu", x: 40, y: 88 },
        { id: "dai-la", label: "Đại La", x: 44, y: 58 },
        { id: "bach-dang", label: "Bạch Đằng", x: 70, y: 36 },
        { id: "co-loa", label: "Cổ Loa", x: 46, y: 14 },
      ],
    },
    boxes: [
      {
        stop: "ai-chau",
        type: "mystery",
        hero: "Trước khi kể chuyện của ta, con hãy đoán xem người này là ai.",
        question: "Đọc ba gợi ý và đoán tên nhân vật:",
        clues: [
          "Là tướng của họ Khúc, quê ở Ái Châu.",
          "Năm 931 đánh đuổi quân Nam Hán, giành lại Đại La.",
          "Là cha vợ của Ngô Quyền.",
        ],
        options: [
          "Khúc Hạo",
          "Dương Đình Nghệ",
          "Kiều Công Tiễn",
          "Đinh Bộ Lĩnh",
        ],
        answer: 1,
        hint: "Người này bị Kiều Công Tiễn sát hại năm 937.",
        explain:
          "Đó là Dương Đình Nghệ, người tiếp nối nền tự chủ và là cha vợ của Ngô Quyền.",
      },
      {
        stop: "dai-la",
        type: "timeline",
        hero: "Con hãy sắp xếp các sự kiện dẫn đến trận Bạch Đằng.",
        question: "Sắp xếp các sự kiện từ trước đến sau:",
        items: [
          "Dương Đình Nghệ giành lại Đại La",
          "Kiều Công Tiễn giết Dương Đình Nghệ",
          "Trận Bạch Đằng",
          "Ngô Quyền xưng vương",
        ],
        hint: "Năm 931, 937, 938 và 939.",
        explain:
          "931: giành Đại La → 937: Kiều Công Tiễn phản bội → 938: Bạch Đằng → 939: xưng vương.",
      },
      {
        stop: "bach-dang",
        type: "knowledge",
        hero: "Đoàn chiến thuyền đang tiến vào cửa sông. Con có biết đó là quân của nước nào?",
        question:
          "Năm 938, Ngô Quyền đánh tan đoàn thuyền của quân nào trên sông Bạch Đằng?",
        options: ["Quân Tống", "Quân Nguyên", "Quân Nam Hán", "Quân Minh"],
        answer: 2,
        hint: "Kiều Công Tiễn đã cầu cứu nước này.",
        explain:
          "Quân Nam Hán do Hoằng Tháo chỉ huy bị đánh tan trên sông Bạch Đằng năm 938.",
      },
      {
        stop: "co-loa",
        type: "seal",
        hero: "Câu hỏi cuối cùng. Trả lời đúng, con sẽ nhận ấn tín của ta!",
        question:
          "Vì sao bãi cọc phát huy tác dụng lớn nhất khi nước triều rút?",
        options: [
          "Vì cọc nhô lên, thuyền giặc mắc cọc và bị vỡ",
          "Vì nước rút làm thuyền giặc chạy nhanh hơn",
          "Vì khi nước rút giặc dễ nhìn thấy cọc để tránh",
          "Vì cọc chỉ dùng để đánh dấu đường đi",
        ],
        answer: 0,
        hint: "Khi nước lên, cọc bị che khuất. Khi nước xuống thì sao?",
        explain:
          "Nước lên che bãi cọc để nhử giặc vào; nước rút làm cọc nhô lên, thuyền giặc quay đầu thì va phải cọc.",
      },
    ],
  },
];

export const questById = (id) => quests.find((quest) => quest.id === id);
export const questsForHero = (heroId) =>
  quests.filter((quest) => quest.heroId === heroId);
