// Hero Challenge – Em làm Quân sư. Kết quả do Decision Graph biên tập sẵn quyết định
// (tài liệu: "Không để LLM tự quyết định kết quả"). Chỉ số 1–3 là tham số trò chơi
// minh họa, không phải số liệu quân sự lịch sử. Câu hỏi phản biện được viết sẵn,
// sau này có thể thay bằng AI phản biện.

export const challenges = [
  {
    id: "quang-trung-1789",
    heroId: "quang-trung",
    title: "Chiến dịch mùa xuân Kỷ Dậu 1789",
    role: "Quân sư trẻ tuổi của Quang Trung",
    duration: "10–15 phút",
    context:
      "Cuối năm 1788, quân Thanh đã tiến vào Thăng Long. Nguyễn Huệ lên ngôi hoàng đế, lấy niên hiệu Quang Trung, chuẩn bị tiến quân ra Bắc.",
    briefing:
      "Quân Thanh đã tiến vào Thăng Long. Trẫm đang chuẩn bị đưa quân ra Bắc. Con hãy cùng trẫm bàn: nên tổ chức cuộc tiến quân thế nào để giành thế chủ động?",
    metrics: [
      { id: "speed", label: "Tốc độ" },
      { id: "surprise", label: "Bất ngờ" },
      { id: "logistics", label: "Hậu cần" },
      { id: "coordination", label: "Phối hợp" },
    ],
    rounds: [
      {
        title: "Tổ chức cuộc tiến quân",
        skill: "Tư duy chiến lược",
        facts: [
          "Quãng đường từ Phú Xuân ra Thăng Long rất dài.",
          "Quân Thanh đông và đang đóng giữ nhiều đồn lũy quanh Thăng Long.",
          "Tết Nguyên đán sắp đến.",
        ],
        options: [
          {
            id: "fast",
            label: "Tiến quân nhanh, giữ yếu tố bất ngờ",
            desc: "Tập trung tổ chức lực lượng và hậu cần để nhanh chóng tiếp cận đối phương.",
            effects: { speed: 3, surprise: 3, logistics: 1 },
            risk: "Áp lực tiếp tế và tổ chức hành quân rất lớn.",
            reflect:
              "Nếu đoàn quân đi nhanh mà thiếu lương thực thì điều gì sẽ xảy ra? Con sẽ giải quyết thế nào?",
            historical: true,
          },
          {
            id: "cautious",
            label: "Tiến quân thận trọng, củng cố từng chặng",
            desc: "Ưu tiên chuẩn bị, tập hợp lực lượng và kiểm soát tuyến tiếp tế.",
            effects: { speed: 1, surprise: 1, logistics: 3 },
            risk: "Đối phương có thêm thời gian củng cố đồn lũy.",
            reflect:
              "Nếu quân Thanh có thêm thời gian chuẩn bị, trận đánh sẽ khó khăn hơn ra sao?",
          },
          {
            id: "split",
            label: "Chia nhiều cánh quân tiến song song",
            desc: "Tổ chức các hướng tiến quân khác nhau ngay từ đầu, yêu cầu phối hợp chặt chẽ.",
            effects: { speed: 2, surprise: 2, logistics: 2, coordination: 1 },
            risk: "Đường xa, các cánh quân khó liên lạc với nhau.",
            reflect:
              "Trên quãng đường dài như vậy, các cánh quân sẽ liên lạc với nhau bằng cách nào?",
          },
        ],
      },
      {
        title: "Chọn thời điểm tiến công",
        skill: "Phân tích điều kiện",
        facts: [
          "Quân Thanh đang chuẩn bị ăn Tết ở Thăng Long.",
          "Quân Tây Sơn đã hội quân ở Tam Điệp.",
        ],
        options: [
          {
            id: "tet",
            label: "Tấn công vào dịp Tết",
            desc: "Đánh lúc đối phương lơ là, chủ quan vì nghĩ quân ta chưa thể tới.",
            effects: { surprise: 3, speed: 1 },
            risk: "Quân ta cũng phải hành quân và chiến đấu trong những ngày Tết.",
            reflect:
              "Làm thế nào để quân sĩ vẫn phấn chấn khi phải đánh trận đúng dịp Tết?",
            historical: true,
          },
          {
            id: "after",
            label: "Chờ qua Tết rồi mới đánh",
            desc: "Cho quân sĩ nghỉ ngơi, chuẩn bị thêm lương thực.",
            effects: { logistics: 2 },
            risk: "Mất yếu tố bất ngờ, quân Thanh có thể được tiếp viện.",
            reflect:
              "Nếu quân Thanh được tiếp viện thêm sau Tết, con sẽ làm gì?",
          },
          {
            id: "talk",
            label: "Gửi thư đàm phán để kéo dài thời gian",
            desc: "Vừa thương lượng vừa chuẩn bị lực lượng.",
            effects: { surprise: 1, logistics: 1 },
            risk: "Đối phương có thể nhận ra ý định và đề phòng.",
            reflect:
              "Đàm phán có giúp giữ bí mật cuộc tiến quân không? Vì sao?",
          },
        ],
      },
      {
        title: "Tổ chức đòn tấn công",
        skill: "Quản lý nguồn lực",
        facts: [
          "Quân Thanh đóng ở nhiều đồn: Hà Hồi, Ngọc Hồi, Đống Đa…",
          "Các đồn hỗ trợ nhau trên đường vào Thăng Long.",
        ],
        options: [
          {
            id: "multi",
            label: "Chia nhiều đạo quân, đánh nhiều hướng",
            desc: "Mỗi đạo quân nhận một mục tiêu, cùng tiến về Thăng Long.",
            effects: { coordination: 3, surprise: 2 },
            risk: "Cần các tướng chỉ huy giỏi và kế hoạch phối hợp rõ ràng.",
            reflect:
              "Nếu một đạo quân đến chậm, kế hoạch có bị ảnh hưởng không?",
            historical: true,
          },
          {
            id: "single",
            label: "Dồn toàn lực vào một mũi tấn công",
            desc: "Tập trung sức mạnh đánh thẳng vào đồn lớn nhất.",
            effects: { speed: 2, coordination: 1 },
            risk: "Các đồn khác có thể kéo đến hỗ trợ và bao vây quân ta.",
            reflect: "Khi ta dồn sức vào một đồn, các đồn còn lại sẽ làm gì?",
          },
          {
            id: "siege",
            label: "Bao vây lâu dài cho quân Thanh hết lương",
            desc: "Không đánh ngay, chờ đối phương suy yếu.",
            effects: { logistics: 1 },
            risk: "Mất thế chủ động, quân ta cũng hao tổn lương thực.",
            reflect: "Ai sẽ hết lương trước, quân ta hay quân Thanh? Vì sao?",
          },
        ],
      },
    ],
    history:
      "Theo các bộ sử, Quang Trung cho quân hành quân thần tốc, dừng ở Nghệ An tuyển thêm quân, hội quân ở Tam Điệp và cho quân ăn Tết trước. Đại quân được chia thành nhiều đạo, tấn công vào đúng dịp Tết Kỷ Dậu 1789 và giải phóng Thăng Long chỉ trong vài ngày.",
  },
  {
    id: "ly-thai-to-1010",
    heroId: "ly-thai-to",
    title: "Quyết định dời đô",
    role: "Đại thần trẻ tuổi bàn việc nước",
    duration: "8–10 phút",
    context:
      "Năm 1009, Lý Công Uẩn lên ngôi. Kinh đô Hoa Lư nằm giữa núi non hiểm trở, rất dễ phòng thủ nhưng chật hẹp.",
    briefing:
      "Đất nước đã yên, trẫm muốn tìm nơi đóng đô để con cháu muôn đời làm ăn thịnh vượng. Con hãy giúp trẫm cân nhắc.",
    metrics: [
      { id: "center", label: "Vị trí trung tâm" },
      { id: "transport", label: "Giao thông" },
      { id: "growth", label: "Phát triển" },
      { id: "defense", label: "Phòng thủ" },
    ],
    rounds: [
      {
        title: "Chọn nơi đặt kinh đô",
        skill: "Phân tích địa lý",
        facts: [
          "Hoa Lư: nhiều núi đá vôi bao quanh, đất hẹp.",
          "Đại La: nằm bên sông Hồng, ở giữa vùng đồng bằng rộng.",
          "Cổ Loa: kinh đô cũ thời An Dương Vương và Ngô Quyền.",
        ],
        options: [
          {
            id: "hoa-lu",
            label: "Giữ kinh đô ở Hoa Lư",
            desc: "Núi non hiểm trở, dễ phòng thủ khi có giặc.",
            effects: { defense: 3, center: 1, transport: 1, growth: 1 },
            risk: "Đất chật hẹp, khó mở rộng buôn bán và giao thông.",
            reflect:
              "Khi đất nước đã yên bình, điều gì quan trọng hơn: phòng thủ hay phát triển?",
          },
          {
            id: "dai-la",
            label: "Dời đô về Đại La",
            desc: "Đất rộng bằng phẳng, ở trung tâm, gần sông lớn.",
            effects: { center: 3, transport: 3, growth: 3, defense: 2 },
            risk: "Vùng đồng bằng ít núi che chắn hơn Hoa Lư.",
            reflect:
              "Ở đồng bằng ít núi, kinh đô sẽ được bảo vệ bằng cách nào?",
            historical: true,
          },
          {
            id: "co-loa",
            label: "Trở lại Cổ Loa",
            desc: "Kinh đô cũ có thành lũy nhiều vòng.",
            effects: { center: 2, transport: 2, growth: 2, defense: 2 },
            risk: "Thành cũ đã lâu, cần xây dựng lại nhiều.",
            reflect:
              "Cổ Loa và Đại La khác nhau ở điểm nào về giao thông đường sông?",
          },
        ],
      },
      {
        title: "Lý do chính để thuyết phục triều đình",
        skill: "Lập luận",
        facts: ["Triều thần cần một lý do thật thuyết phục để đồng ý dời đô."],
        options: [
          {
            id: "center",
            label: "Ở trung tâm, đất rộng bằng phẳng, thuận đường đi lại",
            desc: "Bốn phương dễ dàng đến kinh đô, dân cư đông đúc, sản vật phong phú.",
            effects: { center: 2, transport: 2, growth: 2 },
            risk: "Cần đầu tư xây dựng thành quách mới.",
            reflect:
              "Vì sao giao thông thuận tiện lại giúp đất nước giàu mạnh?",
            historical: true,
          },
          {
            id: "rocks",
            label: "Có nhiều núi đá hiểm trở để cố thủ",
            desc: "Kinh đô sẽ an toàn tuyệt đối.",
            effects: { defense: 1 },
            risk: "Thông tin chưa đúng với địa hình đồng bằng của Đại La.",
            reflect:
              "Đại La có thực sự nhiều núi đá không? Con hãy xem lại phần thông tin.",
          },
          {
            id: "river",
            label: "Ở xa các con sông lớn để tránh lũ",
            desc: "Không lo nước sông dâng cao.",
            effects: { defense: 1 },
            risk: "Thông tin chưa đúng: Đại La nằm ngay bên sông Hồng.",
            reflect: "Sông lớn mang lại những lợi ích gì cho một kinh đô?",
          },
        ],
      },
    ],
    history:
      "Năm 1010, Lý Thái Tổ ban Chiếu dời đô. Trong chiếu, nhà vua nêu Đại La ở vào nơi trung tâm, đất rộng mà bằng, cao mà thoáng, dân cư không khổ vì ngập lụt, muôn vật phong phú tốt tươi. Kinh đô mới được đặt tên là Thăng Long.",
  },
  {
    id: "nguyen-trai-tam-cong",
    heroId: "nguyen-trai",
    title: "Chiến lược tâm công",
    role: "Người giúp việc soạn thư của Nguyễn Trãi",
    duration: "8–10 phút",
    context:
      "Cuối khởi nghĩa Lam Sơn (1426 – 1427), nghĩa quân vây chặt thành Đông Quan, nơi quân Minh đang cố thủ.",
    briefing:
      "Thành Đông Quan còn nhiều quân giặc. Đánh vào thành sẽ tổn thất lớn. Con hãy cùng ta suy nghĩ: làm sao thắng mà ít đổ máu nhất?",
    metrics: [
      { id: "lives", label: "Giảm thương vong" },
      { id: "support", label: "Lòng người" },
      { id: "peace", label: "Hòa hiếu lâu dài" },
    ],
    rounds: [
      {
        title: "Đối phó với quân Minh cố thủ",
        skill: "Tư duy chiến lược",
        facts: [
          "Thành Đông Quan được xây dựng kiên cố.",
          "Viện binh của quân Minh đã bị đánh bại ở Chi Lăng – Xương Giang.",
        ],
        options: [
          {
            id: "letters",
            label: "Vừa vây thành vừa gửi thư dụ hàng",
            desc: "Phân tích thế mạnh yếu, chỉ cho đối phương thấy chống cự là vô ích.",
            effects: { lives: 3, support: 2, peace: 2 },
            risk: "Cần kiên nhẫn; đối phương có thể kéo dài thời gian.",
            reflect:
              "Một bức thư có thể làm thay đổi ý chí của quân giặc như thế nào?",
            historical: true,
          },
          {
            id: "storm",
            label: "Tấn công ồ ạt vào thành ngay",
            desc: "Dùng sức mạnh để kết thúc nhanh.",
            effects: { lives: 0, support: 1 },
            risk: "Thành kiên cố, quân ta có thể thương vong rất lớn.",
            reflect:
              "Nếu thắng nhưng mất quá nhiều người, đó có phải chiến thắng trọn vẹn không?",
          },
          {
            id: "wait",
            label: "Chỉ vây thành và chờ đợi",
            desc: "Không đánh, không thương lượng.",
            effects: { lives: 2 },
            risk: "Thời gian kéo dài, dân chúng phải tiếp tế cho quân lâu hơn.",
            reflect:
              "Chờ đợi mà không làm gì thêm có giúp kết thúc chiến tranh nhanh hơn không?",
          },
        ],
      },
      {
        title: "Khi quân Minh xin hàng",
        skill: "Lập luận và phản biện",
        facts: ["Tướng giặc Vương Thông xin giảng hòa và rút quân về nước."],
        options: [
          {
            id: "release",
            label: "Cho về nước, cấp thuyền và lương thực",
            desc: "Mở đường cho quân Minh rút về, giữ hòa hiếu lâu dài.",
            effects: { peace: 3, support: 2, lives: 2 },
            risk: "Có người cho rằng như vậy là quá khoan dung.",
            reflect:
              "Vì sao khoan dung với kẻ thù đã đầu hàng lại có lợi cho đất nước về lâu dài?",
            historical: true,
          },
          {
            id: "capture",
            label: "Bắt giữ toàn bộ làm tù binh",
            desc: "Không để quân giặc trở về.",
            effects: { peace: 0, support: 1 },
            risk: "Nhà Minh có thể lấy cớ đó để tiếp tục gây chiến.",
            reflect: "Giữ hàng vạn tù binh sẽ gây ra những khó khăn gì?",
          },
          {
            id: "revenge",
            label: "Trừng phạt để trả thù",
            desc: "Đáp trả những tội ác quân Minh đã gây ra.",
            effects: { peace: 0 },
            risk: "Trái với tinh thần nhân nghĩa mà nghĩa quân đề cao.",
            reflect:
              "“Việc nhân nghĩa cốt ở yên dân” có ý nghĩa gì trong tình huống này?",
          },
        ],
      },
    ],
    history:
      "Nguyễn Trãi soạn nhiều thư dụ hàng các tướng giặc, được tập hợp trong Quân trung từ mệnh tập. Cuối năm 1427, quân Minh xin hàng; nghĩa quân cấp thuyền, lương thực cho hàng vạn quân Minh về nước, thể hiện tinh thần nhân nghĩa và mong muốn hòa hiếu.",
  },
];

export const challengeRubric = [
  { label: "Hiểu bối cảnh và ràng buộc", points: 25 },
  { label: "Lập luận có logic", points: 30 },
  { label: "Nhận diện rủi ro và hệ quả", points: 20 },
  { label: "Sử dụng chứng cứ lịch sử", points: 15 },
  { label: "Phản hồi trước câu hỏi phản biện", points: 10 },
];

export const challengeById = (id) => challenges.find((item) => item.id === id);
export const challengesForHero = (heroId) =>
  challenges.filter((item) => item.heroId === heroId);
