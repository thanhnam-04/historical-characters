// Hero Mission Lab: dự án khám phá lịch sử theo các bước có sẵn.
// Thẻ chứng cứ được biên tập trước, có nguồn và mức tin cậy (AI không tự sáng tác).

export const missions = [
  {
    id: "ngo-quyen-938",
    heroId: "ngo-quyen",
    code: "Mission 01",
    title: "Giải mã chiến thắng Bạch Đằng năm 938",
    task: "Bảo vệ cửa sông Bạch Đằng",
    grades: "Lớp 6 – 7",
    duration: "1 tiết 45 phút",
    situation:
      "Quân Nam Hán chuẩn bị tiến vào vùng cửa sông. Ngô Quyền giao cho đội của con nhiệm vụ nghiên cứu địa hình, thủy triều và cách bố trí lực lượng để giải thích chiến thắng Bạch Đằng.",
    briefing:
      "Các con hãy quan sát dòng sông Bạch Đằng. Muốn ngăn đoàn chiến thuyền Nam Hán, chúng ta phải hiểu dòng nước, địa hình và thời điểm giao chiến. Các con có thể giúp ta giải thích kế hoạch đánh giặc không?",
    product:
      "Bản đồ chiến dịch có chú giải, trình tự diễn biến và bản thuyết minh chiến lược của đội.",
    steps: [
      { id: "briefing", label: "Nhận nhiệm vụ", minutes: 3 },
      { id: "map", label: "Khám phá bản đồ", minutes: 8 },
      { id: "evidence", label: "Thu thập chứng cứ", minutes: 8 },
      { id: "plan", label: "Xây dựng phương án", minutes: 10 },
      { id: "defense", label: "Bảo vệ kết quả", minutes: 10 },
      { id: "report", label: "Lưu thành quả", minutes: 6 },
    ],
    evidence: [
      {
        id: "E01",
        title: "Diễn biến trận đánh trong sử cũ",
        kind: "Căn cứ lịch sử",
        text: "Theo Đại Việt sử ký toàn thư, Ngô Quyền sai người đóng cọc lớn đầu bịt sắt ở cửa sông. Nhân lúc nước triều lên, ông cho thuyền nhẹ ra khiêu chiến rồi giả thua để dụ địch đuổi theo; đợi nước rút, cọc nhô lên thì đánh.",
        status: "attested",
        useful: true,
      },
      {
        id: "E02",
        title: "Thủy triều vùng cửa sông",
        kind: "Kiến thức địa lý",
        text: "Vùng cửa sông Bạch Đằng chịu ảnh hưởng mạnh của thủy triều; mực nước lên xuống rõ rệt trong ngày.",
        status: "established",
        useful: true,
      },
      {
        id: "E03",
        title: "Cơ chế cọc ngầm và thuyền chiến",
        kind: "Kiến thức kỹ thuật",
        text: "Cọc nhọn cắm dưới lòng sông bị che khuất khi nước lên. Khi nước rút, thuyền lớn dễ bị cọc đâm thủng hoặc mắc kẹt. Khảo cổ đã tìm thấy nhiều bãi cọc cổ trên sông Bạch Đằng, phần lớn gắn với trận năm 1288; vị trí chính xác bãi cọc năm 938 chưa được xác định chắc chắn.",
        status: "established",
        useful: true,
      },
      {
        id: "E04",
        title: "Một nhận định không có nguồn",
        kind: "Rèn kỹ năng đánh giá nguồn",
        text: "“Quân Nam Hán thua chủ yếu vì gặp bão lớn trên biển.” Nhận định này không dẫn nguồn sử liệu nào.",
        status: "disputed",
        useful: false,
        lesson:
          "Không có nguồn sử nào ghi nhận cơn bão này. Một nhận định không có căn cứ thì không nên dùng làm chứng cứ chính.",
      },
    ],
    plan: [
      {
        id: "timing",
        question: "Khi nào nên thực hiện đòn đánh quyết định?",
        options: [
          "Khi nước đang lên",
          "Khi nước rút và cọc bắt đầu phát huy tác dụng",
          "Bất kỳ thời điểm nào",
        ],
        answer: 1,
        feedback:
          "Nước rút làm bãi cọc nhô lên, thuyền giặc quay đầu sẽ mắc cọc.",
      },
      {
        id: "stakes",
        question: "Bãi cọc có vai trò gì?",
        options: [
          "Tạo chướng ngại khi nước rút, phối hợp với lực lượng đánh địch",
          "Chỉ để phòng thủ trên bờ",
          "Làm dấu hiệu nhận biết đường đi",
        ],
        answer: 0,
        feedback:
          "Bãi cọc là chướng ngại ngầm; chiến thắng đến từ sự phối hợp giữa cọc, thủy triều và quân mai phục.",
      },
    ],
    defenseQuestion:
      "Các con đã chọn đúng thời điểm nước rút. Nhưng vì sao không nên để quân địch nhận ra bãi cọc từ trước? Hãy giải thích bằng hai chứng cứ đã thu thập.",
    rubric: [
      { label: "Hiểu đúng sự kiện lịch sử", points: 30 },
      { label: "Sử dụng chứng cứ phù hợp", points: 30 },
      { label: "Giải thích logic và chiến lược", points: 25 },
      { label: "Hợp tác, trình bày", points: 15 },
    ],
  },
];

export const missionById = (id) =>
  missions.find((mission) => mission.id === id);
export const missionsForHero = (heroId) =>
  missions.filter((mission) => mission.heroId === heroId);

// Nhiệm vụ đề xuất trong tài liệu cho các nhân vật khác (đang biên soạn).
export const plannedMissions = [
  { heroId: "hung-vuong", title: "Khám phá dấu tích thời đại Văn Lang" },
  { heroId: "an-duong-vuong", title: "Giải mã cấu trúc phòng thủ Cổ Loa" },
  { heroId: "hai-ba-trung", title: "Dựng dòng thời gian cuộc khởi nghĩa" },
  { heroId: "ly-thai-to", title: "Vì sao dời đô ra Thăng Long?" },
  { heroId: "ly-thuong-kiet", title: "Phân tích phòng tuyến Như Nguyệt" },
  { heroId: "tran-hung-dao", title: "Giải mã chiến thắng Bạch Đằng 1288" },
  { heroId: "le-loi", title: "Dựng hành trình khởi nghĩa Lam Sơn" },
  { heroId: "quang-trung", title: "Giải mã cuộc hành quân thần tốc 1788–1789" },
];
