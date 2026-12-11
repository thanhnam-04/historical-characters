// Hồ sơ 19 anh hùng dân tộc theo tài liệu "AI Digital Hero".
// Mỗi sự kiện mang nhãn mức xác thực (evidence status) như tài liệu đề xuất;
// nội dung cần người duyệt sử học kiểm tra trước khi dùng chính thức.

export const evidenceLabels = {
  established: { label: "Có căn cứ", tone: "ok" },
  attested: { label: "Ghi trong sử liệu", tone: "info" },
  disputed: { label: "Còn tranh luận", tone: "warn" },
  legend: { label: "Truyền thuyết", tone: "legend" },
  dramatized: { label: "Tái hiện", tone: "muted" },
};

export const eras = [
  { id: "all", label: "Tất cả" },
  { id: "dung-nuoc", label: "Thời dựng nước" },
  { id: "bac-thuoc", label: "Thời Bắc thuộc" },
  { id: "tu-chu", label: "Thời tự chủ" },
  { id: "dai-viet", label: "Thời Đại Việt" },
];

export const eraLabel = (id) => eras.find((era) => era.id === id)?.label || "";

export const heroes = [
  {
    id: "hung-vuong",
    name: "Hùng Vương",
    years: "Thời Văn Lang",
    era: "dung-nuoc",
    title: "Các vua Hùng dựng nước Văn Lang",
    tagline:
      "Từ Lạc Long Quân đến Hùng Vương: 18 đời họ Hồng Bàng nối ngôi mở nước Văn Lang",
    color: "#c98a2b",
    icon: "Drum",
    pronoun: "trẫm",
    summary:
      "Theo truyền thuyết và sử cũ, các vua Hùng lập nên nước Văn Lang, đóng đô ở Phong Châu (Phú Thọ ngày nay). Khảo cổ học về văn hóa Đông Sơn cho thấy cư dân thời kỳ này trồng lúa nước, đúc trống đồng và có đời sống cộng đồng phát triển.",
    events: [
      {
        year: "Truyền thuyết",
        text: "Lạc Long Quân và Âu Cơ sinh trăm người con; người con trưởng lên làm vua, lấy hiệu Hùng Vương.",
        status: "legend",
      },
      {
        year: "Khoảng thế kỷ VII TCN",
        text: "Nước Văn Lang hình thành theo cách tính truyền thống, kinh đô đặt ở Phong Châu.",
        status: "disputed",
      },
      {
        year: "Văn hóa Đông Sơn",
        text: "Trống đồng, lưỡi cày đồng và nhiều di vật khảo cổ phản ánh đời sống cư dân Việt cổ.",
        status: "established",
      },
      {
        year: "Năm 2012",
        text: "Tín ngưỡng thờ cúng Hùng Vương ở Phú Thọ được UNESCO ghi danh là di sản văn hóa phi vật thể.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Con Rồng cháu Tiên",
        summary: "Truyền thuyết về nguồn gốc dân tộc.",
      },
      {
        title: "Nước Văn Lang",
        summary: "Tổ chức xã hội và kinh đô Phong Châu.",
      },
      {
        title: "Tiếng trống Đông Sơn",
        summary: "Đời sống cư dân qua di vật khảo cổ.",
      },
    ],
    related: ["an-duong-vuong", "hai-ba-trung"],
  },
  {
    id: "an-duong-vuong",
    name: "An Dương Vương",
    altName: "Thục Phán",
    years: "Thế kỷ III – II TCN",
    era: "dung-nuoc",
    title: "Người lập nước Âu Lạc, xây thành Cổ Loa",
    tagline: "Chém Đồ Thư, Âu Lạc gây dựng; Kén rể nhầm, binh bại thân vong",
    color: "#b5652b",
    icon: "Castle",
    pronoun: "trẫm",
    summary:
      "Thục Phán lãnh đạo người Âu Việt và Lạc Việt kháng chiến chống quân Tần, tướng Tần là Đồ Thư bị giết. Ông lập nước Âu Lạc, xây thành Cổ Loa có nhiều vòng thành. Về sau Âu Lạc bị Triệu Đà thôn tính.",
    events: [
      {
        year: "Cuối thế kỷ III TCN",
        text: "Người Âu Việt và Lạc Việt kháng chiến chống quân Tần xâm lược, giết tướng Đồ Thư.",
        status: "attested",
      },
      {
        year: "Khoảng năm 208 TCN",
        text: "Thục Phán lập nước Âu Lạc, xưng An Dương Vương.",
        status: "disputed",
      },
      {
        year: "Thành Cổ Loa",
        text: "Thành Cổ Loa có nhiều vòng thành; khảo cổ tìm thấy hàng vạn mũi tên đồng ở khu vực này.",
        status: "established",
      },
      {
        year: "Truyền thuyết",
        text: "Chuyện nỏ thần, Rùa Vàng và Mỵ Châu – Trọng Thủy là truyền thuyết, không phải sự kiện đã được kiểm chứng.",
        status: "legend",
      },
    ],
    chapters: [
      {
        title: "Chống quân Tần",
        summary: "Người Âu Việt, Lạc Việt cùng đánh giặc.",
      },
      { title: "Xây thành Cổ Loa", summary: "Tòa thành nhiều vòng độc đáo." },
      {
        title: "Bài học Mỵ Châu – Trọng Thủy",
        summary: "Phân biệt truyền thuyết và lịch sử.",
      },
    ],
    related: ["hung-vuong", "hai-ba-trung"],
  },
  {
    id: "hai-ba-trung",
    name: "Hai Bà Trưng",
    altName: "Trưng Trắc, Trưng Nhị",
    years: "Năm 40 – 43",
    era: "bac-thuoc",
    title: "Hai nữ anh hùng phất cờ khởi nghĩa Mê Linh",
    tagline:
      "Tiếng trống Mê Linh phất cờ khởi nghĩa: Tiến đánh Luy Lâu, Tô Định tháo chạy; Đập tan quân Hán, phục sáu lăm thành",
    color: "#c2413b",
    icon: "Flag",
    pronoun: "ta",
    summary:
      "Năm 40, hai chị em Trưng Trắc, Trưng Nhị khởi nghĩa chống ách đô hộ của nhà Đông Hán. Nghĩa quân đánh chiếm Luy Lâu, thái thú Tô Định bỏ chạy. Trưng Trắc được tôn làm vua, đóng đô ở Mê Linh.",
    events: [
      {
        year: "Năm 40",
        text: "Hai Bà Trưng phất cờ khởi nghĩa ở Hát Môn, được nhân dân nhiều nơi hưởng ứng.",
        status: "established",
      },
      {
        year: "Năm 40",
        text: "Nghĩa quân đánh chiếm Luy Lâu; thái thú Tô Định bỏ chạy về nước. Sử cũ ghi nghĩa quân lấy được 65 thành.",
        status: "attested",
      },
      {
        year: "Năm 40 – 42",
        text: "Trưng Trắc được tôn làm vua (Trưng Vương), đóng đô ở Mê Linh.",
        status: "established",
      },
      {
        year: "Năm 43",
        text: "Nhà Hán sai Mã Viện sang đàn áp; Hai Bà chiến đấu đến cùng và hy sinh.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Tiếng trống Mê Linh",
        summary: "Nguyên nhân và lời thề khởi nghĩa.",
      },
      {
        title: "Tiến đánh Luy Lâu",
        summary: "Nghĩa quân giành lại các thành.",
      },
      {
        title: "Trưng Vương",
        summary: "Ba năm tự chủ và cuộc chiến cuối cùng.",
      },
    ],
    related: ["ba-trieu", "ly-nam-de"],
  },
  {
    id: "ba-trieu",
    name: "Bà Triệu",
    altName: "Triệu Thị Trinh",
    years: "226 – 248",
    era: "bac-thuoc",
    title: "Nữ tướng khởi nghĩa chống quân Ngô",
    tagline:
      "Từ Núi Nưa đến Núi Tùng: Cầm ngang ngọn giáo giết hổ dễ, giáp mặt vua Bà thật khó ghê",
    color: "#d0702e",
    icon: "Mountain",
    pronoun: "ta",
    summary:
      "Năm 248, Triệu Thị Trinh cùng anh trai lãnh đạo khởi nghĩa ở vùng Cửu Chân (Thanh Hóa) chống ách đô hộ của nhà Ngô. Cuộc khởi nghĩa bị đàn áp nhưng ý chí của Bà được nhân dân truyền tụng.",
    quote: {
      text: "Tôi muốn cưỡi cơn gió mạnh, đạp luồng sóng dữ, chém cá kình ở biển Đông…",
      note: "Câu nói được lưu truyền",
      status: "attested",
    },
    events: [
      {
        year: "Năm 248",
        text: "Bà Triệu cùng anh là Triệu Quốc Đạt khởi nghĩa ở Cửu Chân, căn cứ ban đầu ở núi Nưa.",
        status: "established",
      },
      {
        year: "Năm 248",
        text: "Nghĩa quân đánh phá nhiều thành ấp của quân Ngô, làm chấn động cả Giao Châu.",
        status: "attested",
      },
      {
        year: "Năm 248",
        text: "Nhà Ngô đưa quân sang đàn áp; Bà hy sinh ở núi Tùng.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Người con gái núi Nưa",
        summary: "Chí lớn của Triệu Thị Trinh.",
      },
      { title: "Khởi nghĩa Cửu Chân", summary: "Đánh quân Ngô năm 248." },
    ],
    related: ["hai-ba-trung", "ly-nam-de"],
  },
  {
    id: "ly-nam-de",
    name: "Lý Nam Đế",
    altName: "Lý Bí",
    years: "503 – 548",
    era: "bac-thuoc",
    title: "Người dựng nước Vạn Xuân",
    tagline: "Dựng nước Vạn Xuân, xây chùa Trấn Quốc",
    color: "#a8592f",
    icon: "Landmark",
    pronoun: "trẫm",
    summary:
      "Năm 542, Lý Bí lãnh đạo khởi nghĩa chống nhà Lương. Năm 544, ông lên ngôi, xưng Lý Nam Đế, đặt tên nước là Vạn Xuân với mong muốn đất nước bền vững muôn đời.",
    events: [
      {
        year: "Năm 542",
        text: "Lý Bí khởi nghĩa, đánh đuổi thứ sử Tiêu Tư của nhà Lương.",
        status: "established",
      },
      {
        year: "Năm 544",
        text: "Lý Bí lên ngôi hoàng đế, xưng Lý Nam Đế, đặt quốc hiệu Vạn Xuân.",
        status: "established",
      },
      {
        year: "Thế kỷ VI",
        text: "Cho dựng chùa Khai Quốc, tiền thân của chùa Trấn Quốc ở Hà Nội ngày nay.",
        status: "attested",
      },
      {
        year: "Năm 545 – 548",
        text: "Nhà Lương đưa quân sang; Lý Nam Đế giao quyền chỉ huy cho Triệu Quang Phục rồi mất năm 548.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Khởi nghĩa năm 542", summary: "Đánh đuổi quân Lương." },
      { title: "Nước Vạn Xuân", summary: "Xưng đế và xây dựng chính quyền." },
    ],
    related: ["trieu-quang-phuc", "hai-ba-trung"],
  },
  {
    id: "trieu-quang-phuc",
    name: "Triệu Quang Phục",
    altName: "Triệu Việt Vương",
    years: "? – 571",
    era: "bac-thuoc",
    title: "Anh hùng đầm Dạ Trạch",
    tagline:
      "Đầm Dạ Trạch kiên trì kháng chiến: Đuổi quân Lương, tái lập Vạn Xuân",
    color: "#4f8a5b",
    icon: "Trees",
    pronoun: "ta",
    summary:
      "Được Lý Nam Đế giao quyền chỉ huy, Triệu Quang Phục đưa quân về đầm Dạ Trạch (Hưng Yên), dựa vào địa hình lau sậy để đánh du kích. Năm 550, ông đánh tan quân Lương, giành lại nền độc lập.",
    events: [
      {
        year: "Năm 546",
        text: "Triệu Quang Phục rút quân về đầm Dạ Trạch, xây dựng căn cứ kháng chiến lâu dài.",
        status: "established",
      },
      {
        year: "Năm 548",
        text: "Sau khi Lý Nam Đế mất, ông xưng Triệu Việt Vương.",
        status: "established",
      },
      {
        year: "Năm 550",
        text: "Nhân lúc quân Lương suy yếu, ông phản công, giành lại thành Long Biên.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Về đầm Dạ Trạch", summary: "Dựa vào địa hình để đánh giặc." },
      { title: "Dạ Trạch Vương", summary: "Phản công giành lại Long Biên." },
    ],
    related: ["ly-nam-de", "phung-hung"],
  },
  {
    id: "mai-thuc-loan",
    name: "Mai Thúc Loan",
    altName: "Mai Hắc Đế",
    years: "Đầu thế kỷ VIII",
    era: "bac-thuoc",
    title: "Vua Đen họ Mai khởi nghĩa ở Hoan Châu",
    tagline: "Vua đen họ Mai: khởi nghĩa chống cống nạp quả vải",
    color: "#5a5a7a",
    icon: "Sprout",
    pronoun: "ta",
    summary:
      "Đầu thế kỷ VIII, Mai Thúc Loan lãnh đạo nhân dân Hoan Châu (Nghệ An – Hà Tĩnh) khởi nghĩa chống ách đô hộ nhà Đường. Ông xưng hoàng đế, sử cũ gọi là Mai Hắc Đế, xây thành Vạn An làm căn cứ.",
    events: [
      {
        year: "Khoảng năm 713 – 722",
        text: "Khởi nghĩa bùng nổ ở Hoan Châu. Các nguồn ghi năm khác nhau.",
        status: "disputed",
      },
      {
        year: "Đầu thế kỷ VIII",
        text: "Mai Thúc Loan xưng hoàng đế, xây thành Vạn An (Nam Đàn, Nghệ An).",
        status: "attested",
      },
      {
        year: "Giai thoại",
        text: "Dân gian kể nguyên nhân khởi nghĩa gắn với việc phải gánh vải tiến cống cho nhà Đường.",
        status: "legend",
      },
    ],
    chapters: [
      {
        title: "Gánh vải tiến vua",
        summary: "Nỗi khổ của người dân Hoan Châu.",
      },
      { title: "Thành Vạn An", summary: "Mai Hắc Đế dựng căn cứ." },
    ],
    related: ["phung-hung", "khuc-thua-du"],
  },
  {
    id: "phung-hung",
    name: "Phùng Hưng",
    altName: "Bố Cái Đại Vương",
    years: "Cuối thế kỷ VIII",
    era: "bac-thuoc",
    title: "Hào trưởng Đường Lâm",
    tagline:
      "Đất Đường Lâm, dấy binh khởi nghĩa. Hạ Tống Bình, Bố Cái xưng vương",
    color: "#7a6a3a",
    icon: "Shield",
    pronoun: "ta",
    summary:
      "Phùng Hưng là hào trưởng đất Đường Lâm (Sơn Tây, Hà Nội). Cuối thế kỷ VIII, ông cùng em là Phùng Hải khởi nghĩa chống nhà Đường, chiếm thành Tống Bình. Sau khi ông mất, nhân dân tôn ông là Bố Cái Đại Vương.",
    events: [
      {
        year: "Cuối thế kỷ VIII",
        text: "Anh em Phùng Hưng, Phùng Hải khởi nghĩa ở Đường Lâm. Năm bắt đầu được ghi khác nhau.",
        status: "disputed",
      },
      {
        year: "Cuối thế kỷ VIII",
        text: "Nghĩa quân vây hãm và chiếm được thành Tống Bình (Hà Nội), giữ quyền cai quản một thời gian.",
        status: "attested",
      },
      {
        year: "Sau khi mất",
        text: "Nhân dân tôn ông là Bố Cái Đại Vương, nghĩa là vị vua được tôn kính như cha mẹ.",
        status: "attested",
      },
    ],
    chapters: [
      {
        title: "Hào trưởng Đường Lâm",
        summary: "Sức khỏe và uy tín của Phùng Hưng.",
      },
      {
        title: "Hạ thành Tống Bình",
        summary: "Giành quyền cai quản đất nước.",
      },
    ],
    related: ["mai-thuc-loan", "ngo-quyen"],
  },
  {
    id: "khuc-thua-du",
    name: "Khúc Thừa Dụ",
    years: "? – 907",
    era: "tu-chu",
    title: "Người mở đầu thời kỳ tự chủ",
    tagline:
      "Hồng Châu hào kiệt nổi danh, giành quyền tự chủ, Việt mình sang trang",
    color: "#3f7d8c",
    icon: "KeyRound",
    pronoun: "ta",
    summary:
      "Năm 905, nhân lúc nhà Đường suy yếu, Khúc Thừa Dụ – hào trưởng đất Hồng Châu – được nhân dân ủng hộ, đánh chiếm Tống Bình và tự xưng Tiết độ sứ, mở đầu thời kỳ tự chủ của người Việt.",
    events: [
      {
        year: "Năm 905",
        text: "Khúc Thừa Dụ chiếm thành Tống Bình, tự xưng Tiết độ sứ.",
        status: "established",
      },
      {
        year: "Năm 906",
        text: "Nhà Đường buộc phải công nhận chức Tiết độ sứ của ông.",
        status: "established",
      },
      {
        year: "Năm 907",
        text: "Khúc Thừa Dụ mất; con là Khúc Hạo tiếp tục cải cách, củng cố quyền tự chủ.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Thời cơ năm 905",
        summary: "Nhà Đường suy yếu, người Việt đứng lên.",
      },
      { title: "Nền tự chủ", summary: "Họ Khúc xây dựng chính quyền." },
    ],
    related: ["duong-dinh-nghe", "ngo-quyen"],
  },
  {
    id: "duong-dinh-nghe",
    name: "Dương Đình Nghệ",
    years: "? – 937",
    era: "tu-chu",
    title: "Người tiếp nối nền tự chủ",
    tagline: "Từ Ái Châu đến Đại La: Tĩnh Hải quân Tiết độ sứ tiếp nền tự chủ",
    color: "#2f6f9f",
    icon: "Swords",
    pronoun: "ta",
    summary:
      "Dương Đình Nghệ là tướng của họ Khúc, quê ở Ái Châu (Thanh Hóa). Năm 931, ông tập hợp lực lượng đánh đuổi quân Nam Hán, chiếm thành Đại La và tự xưng Tiết độ sứ. Ngô Quyền là con rể của ông.",
    events: [
      {
        year: "Năm 931",
        text: "Dương Đình Nghệ đánh đuổi quân Nam Hán, giành lại thành Đại La.",
        status: "established",
      },
      {
        year: "Năm 931 – 937",
        text: "Ông giữ chức Tiết độ sứ, tiếp tục nền tự chủ.",
        status: "established",
      },
      {
        year: "Năm 937",
        text: "Ông bị nha tướng Kiều Công Tiễn sát hại; Ngô Quyền đứng lên trừng trị kẻ phản bội.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Từ Ái Châu ra Đại La",
        summary: "Đánh đuổi quân Nam Hán năm 931.",
      },
    ],
    related: ["khuc-thua-du", "ngo-quyen"],
  },
  {
    id: "ngo-quyen",
    name: "Ngô Quyền",
    years: "898 – 944",
    era: "tu-chu",
    title: "Người chiến thắng Bạch Đằng năm 938",
    tagline:
      "Ngô Vương người đất Đường Lâm, Bạch Đằng đại thắng, vững bền non sông",
    color: "#1f78b4",
    icon: "Ship",
    pronoun: "ta",
    summary:
      "Năm 938, Ngô Quyền cho đóng cọc gỗ đầu bịt sắt dưới lòng sông Bạch Đằng, lợi dụng thủy triều để đánh tan quân Nam Hán. Năm 939, ông xưng vương, đóng đô ở Cổ Loa, mở ra thời kỳ độc lập lâu dài.",
    events: [
      {
        year: "Năm 937",
        text: "Ngô Quyền đem quân từ Ái Châu ra Bắc trừng trị Kiều Công Tiễn.",
        status: "established",
      },
      {
        year: "Năm 938",
        text: "Bố trí trận địa cọc ngầm ở cửa sông Bạch Đằng, nhử thuyền giặc vào lúc nước triều lên.",
        status: "established",
      },
      {
        year: "Năm 938",
        text: "Khi nước rút, thuyền Nam Hán mắc cọc và bị đánh tan; Hoằng Tháo tử trận.",
        status: "established",
      },
      {
        year: "Năm 939",
        text: "Ngô Quyền xưng vương, đóng đô ở Cổ Loa.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Trừng trị Kiều Công Tiễn",
        summary: "Ngô Quyền ra Bắc năm 937.",
      },
      {
        title: "Trận địa cọc Bạch Đằng",
        summary: "Lợi dụng thủy triều để đánh giặc.",
      },
      { title: "Ngô Vương", summary: "Xưng vương, đóng đô Cổ Loa." },
    ],
    related: ["duong-dinh-nghe", "tran-hung-dao", "dinh-bo-linh"],
  },
  {
    id: "dinh-bo-linh",
    name: "Đinh Bộ Lĩnh",
    altName: "Đinh Tiên Hoàng",
    years: "924 – 979",
    era: "tu-chu",
    title: "Người dẹp loạn 12 sứ quân",
    tagline: "Đất Hoa Lư, cờ lau dựng nghiệp; Dẹp sứ quân, Vạn Thắng lên ngôi",
    color: "#8a6d2b",
    icon: "Wheat",
    pronoun: "ta",
    summary:
      "Đinh Bộ Lĩnh quê ở Hoa Lư (Ninh Bình). Ông dẹp yên loạn 12 sứ quân, thống nhất đất nước. Năm 968, ông lên ngôi hoàng đế, đặt quốc hiệu Đại Cồ Việt, đóng đô ở Hoa Lư.",
    events: [
      {
        year: "Tuổi thơ",
        text: "Dân gian kể chuyện cậu bé Bộ Lĩnh lấy bông lau làm cờ, tập trận cùng trẻ chăn trâu.",
        status: "legend",
      },
      {
        year: "Năm 966 – 967",
        text: "Đinh Bộ Lĩnh lần lượt dẹp các sứ quân, được tôn là Vạn Thắng Vương.",
        status: "established",
      },
      {
        year: "Năm 968",
        text: "Lên ngôi hoàng đế (Đinh Tiên Hoàng), đặt quốc hiệu Đại Cồ Việt, đóng đô Hoa Lư.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Cờ lau tập trận", summary: "Giai thoại tuổi thơ ở Hoa Lư." },
      { title: "Dẹp loạn 12 sứ quân", summary: "Thống nhất đất nước." },
      { title: "Đại Cồ Việt", summary: "Xây dựng nhà nước ở Hoa Lư." },
    ],
    related: ["ngo-quyen", "le-hoan"],
  },
  {
    id: "le-hoan",
    name: "Lê Hoàn",
    altName: "Lê Đại Hành",
    years: "941 – 1005",
    era: "tu-chu",
    title: "Người đánh tan quân Tống năm 981",
    tagline: "Anh hùng từ đất Thọ Xuân; Áo bào nhận mạng, đánh tan Tống triều",
    color: "#9b3d3d",
    icon: "Shield",
    pronoun: "trẫm",
    summary:
      "Lê Hoàn là Thập đạo tướng quân nhà Đinh. Năm 980, trước nguy cơ quân Tống xâm lược, ông được tôn lên ngôi vua, lập nhà Tiền Lê. Năm 981, ông chỉ huy quân dân đánh tan quân Tống.",
    events: [
      {
        year: "Năm 980",
        text: "Quân Tống chuẩn bị xâm lược; Lê Hoàn được triều thần tôn lên ngôi, lập nhà Tiền Lê.",
        status: "established",
      },
      {
        year: "Giai thoại",
        text: "Sử cũ chép Thái hậu Dương Vân Nga trao áo long bào cho Lê Hoàn.",
        status: "attested",
      },
      {
        year: "Năm 981",
        text: "Quân dân Đại Cồ Việt đánh tan quân Tống trên sông Bạch Đằng và ở Chi Lăng.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Áo long bào", summary: "Lên ngôi giữa lúc nguy cấp." },
      { title: "Đánh Tống năm 981", summary: "Bảo vệ nền độc lập." },
    ],
    related: ["dinh-bo-linh", "ly-thai-to"],
  },
  {
    id: "ly-thai-to",
    name: "Lý Thái Tổ",
    altName: "Lý Công Uẩn",
    years: "974 – 1028",
    era: "dai-viet",
    title: "Vị vua dời đô về Thăng Long",
    tagline:
      "Từ nhỏ theo sư Vạn Hạnh đến làm quan triều Lê; từ Hoa Lư dời đô ra Thăng Long nghìn năm vững bền",
    color: "#2f8f5b",
    icon: "Castle",
    pronoun: "trẫm",
    summary:
      "Lý Công Uẩn được nuôi dạy ở chùa, theo học sư Vạn Hạnh, sau làm quan triều Tiền Lê. Năm 1009, ông lên ngôi, lập nhà Lý. Năm 1010, ông ban Chiếu dời đô, chuyển kinh đô từ Hoa Lư về Đại La và đổi tên là Thăng Long.",
    quote: {
      text: "…ở vào nơi trung tâm trời đất, được cái thế rồng cuộn hổ ngồi…",
      note: "Trích Chiếu dời đô (bản dịch)",
      status: "attested",
    },
    events: [
      {
        year: "Thời trẻ",
        text: "Được nuôi dạy ở chùa, theo học sư Vạn Hạnh.",
        status: "attested",
      },
      {
        year: "Năm 1009",
        text: "Lên ngôi vua, lập nhà Lý.",
        status: "established",
      },
      {
        year: "Năm 1010",
        text: "Ban Chiếu dời đô, chuyển kinh đô từ Hoa Lư về Đại La, đặt tên Thăng Long.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Cậu bé chùa Cổ Pháp", summary: "Tuổi thơ bên sư Vạn Hạnh." },
      { title: "Lên ngôi năm 1009", summary: "Nhà Lý ra đời." },
      { title: "Chiếu dời đô", summary: "Vì sao chọn Đại La?" },
    ],
    related: ["le-hoan", "ly-thuong-kiet"],
  },
  {
    id: "ly-thuong-kiet",
    name: "Lý Thường Kiệt",
    years: "1019 – 1105",
    era: "dai-viet",
    title: "Người dựng phòng tuyến sông Như Nguyệt",
    tagline:
      "Từ chiến công Ung – Khâm đến chiến thắng Như Nguyệt: Nam quốc sơn hà ca",
    color: "#2e6fa8",
    icon: "Waves",
    pronoun: "ta",
    summary:
      "Năm 1075, Lý Thường Kiệt chủ động đem quân đánh vào các căn cứ tập kết quân của nhà Tống ở Ung Châu, Khâm Châu, Liêm Châu. Năm 1077, ông xây dựng phòng tuyến sông Như Nguyệt và đánh bại cuộc xâm lược của quân Tống.",
    quote: {
      text: "Nam quốc sơn hà Nam đế cư…",
      note: "Bài thơ tương truyền gắn với trận Như Nguyệt",
      status: "disputed",
    },
    events: [
      {
        year: "Năm 1075",
        text: "Chủ động tiến công, phá các căn cứ của quân Tống ở Ung Châu, Khâm Châu, Liêm Châu.",
        status: "established",
      },
      {
        year: "Năm 1077",
        text: "Xây phòng tuyến sông Như Nguyệt, chặn đứng quân Tống.",
        status: "established",
      },
      {
        year: "Năm 1077",
        text: "Bài thơ Nam quốc sơn hà được tương truyền vang lên trong trận Như Nguyệt; tác giả và hoàn cảnh còn được bàn luận.",
        status: "disputed",
      },
    ],
    chapters: [
      { title: "Tiên phát chế nhân", summary: "Đánh trước để chặn thế giặc." },
      { title: "Phòng tuyến Như Nguyệt", summary: "Trận chiến năm 1077." },
    ],
    related: ["ly-thai-to", "tran-hung-dao"],
  },
  {
    id: "tran-hung-dao",
    name: "Trần Hưng Đạo",
    altName: "Trần Quốc Tuấn",
    years: "? – 1300",
    era: "dai-viet",
    title: "Vị tướng ba lần cùng quân dân đánh thắng Mông – Nguyên",
    tagline:
      "Ba lần đại thắng Nguyên – Mông; Thánh Trần nước Việt, thánh binh muôn đời",
    color: "#b23a2e",
    icon: "Swords",
    pronoun: "ta",
    summary:
      "Trần Quốc Tuấn là tổng chỉ huy quân đội nhà Trần trong các cuộc kháng chiến chống quân Nguyên năm 1285 và 1287 – 1288. Ông viết Hịch tướng sĩ và Binh thư yếu lược. Năm 1288, ông chỉ huy trận Bạch Đằng lịch sử.",
    quote: {
      text: "Ta thường tới bữa quên ăn, nửa đêm vỗ gối, ruột đau như cắt, nước mắt đầm đìa…",
      note: "Trích Hịch tướng sĩ (bản dịch)",
      status: "attested",
    },
    events: [
      {
        year: "Năm 1258",
        text: "Quân dân nhà Trần đánh thắng cuộc xâm lược lần thứ nhất của quân Mông Cổ.",
        status: "established",
      },
      {
        year: "Năm 1285",
        text: "Trần Quốc Tuấn làm tổng chỉ huy, viết Hịch tướng sĩ, đánh bại quân Nguyên lần thứ hai.",
        status: "established",
      },
      {
        year: "Năm 1288",
        text: "Dùng trận địa cọc trên sông Bạch Đằng, đánh tan đoàn thuyền của quân Nguyên.",
        status: "established",
      },
    ],
    chapters: [
      { title: "Hịch tướng sĩ", summary: "Khơi dậy ý chí quyết chiến." },
      { title: "Kháng chiến năm 1285", summary: "Vườn không nhà trống." },
      { title: "Bạch Đằng năm 1288", summary: "Trận địa cọc lần nữa." },
    ],
    related: ["ngo-quyen", "ly-thuong-kiet", "le-loi"],
  },
  {
    id: "le-loi",
    name: "Lê Lợi",
    altName: "Lê Thái Tổ",
    years: "1385 – 1433",
    era: "dai-viet",
    title: "Lãnh tụ khởi nghĩa Lam Sơn",
    tagline:
      "Đất Lam Sơn dấy binh khởi nghĩa; Đuổi quân Minh, Đại Việt vững bền",
    color: "#c48a1e",
    icon: "Crown",
    pronoun: "ta",
    summary:
      "Năm 1418, Lê Lợi dựng cờ khởi nghĩa ở Lam Sơn (Thanh Hóa). Sau mười năm kháng chiến gian khổ, nghĩa quân đánh đuổi quân Minh. Năm 1428, Lê Lợi lên ngôi, lập nhà Hậu Lê.",
    events: [
      {
        year: "Năm 1418",
        text: "Dựng cờ khởi nghĩa ở Lam Sơn.",
        status: "established",
      },
      {
        year: "Năm 1427",
        text: "Nghĩa quân thắng lớn ở Chi Lăng – Xương Giang; quân Minh phải rút về nước.",
        status: "established",
      },
      {
        year: "Năm 1428",
        text: "Lê Lợi lên ngôi, lập nhà Hậu Lê.",
        status: "established",
      },
      {
        year: "Truyền thuyết",
        text: "Chuyện trả gươm thần cho Rùa Vàng ở hồ Lục Thủy, nay là Hồ Gươm.",
        status: "legend",
      },
    ],
    chapters: [
      { title: "Dựng cờ Lam Sơn", summary: "Những năm đầu gian khổ." },
      {
        title: "Chi Lăng – Xương Giang",
        summary: "Trận quyết chiến năm 1427.",
      },
      { title: "Hồ Gươm", summary: "Truyền thuyết trả gươm." },
    ],
    related: ["nguyen-trai", "tran-hung-dao"],
  },
  {
    id: "nguyen-trai",
    name: "Nguyễn Trãi",
    altName: "Ức Trai",
    years: "1380 – 1442",
    era: "dai-viet",
    title: "Quân sư khởi nghĩa Lam Sơn, tác giả Bình Ngô đại cáo",
    tagline:
      "Tuổi trẻ tài năng đến quân sư đại tài của khởi nghĩa Lam Sơn: Ức Trai tâm thượng quang Khuê tảo",
    color: "#3d6f8f",
    icon: "Feather",
    pronoun: "ta",
    summary:
      "Nguyễn Trãi tham gia khởi nghĩa Lam Sơn, giúp Lê Lợi bàn mưu tính kế và soạn thư từ dụ hàng quân giặc theo chiến lược “tâm công”. Năm 1428, ông viết Bình Ngô đại cáo, tuyên bố đất nước sạch bóng quân thù.",
    quote: {
      text: "Việc nhân nghĩa cốt ở yên dân…",
      note: "Trích Bình Ngô đại cáo (bản dịch)",
      status: "attested",
    },
    events: [
      {
        year: "Năm 1400",
        text: "Đỗ Thái học sinh dưới triều Hồ.",
        status: "established",
      },
      {
        year: "1418 – 1427",
        text: "Theo Lê Lợi, viết thư dụ hàng tướng giặc (Quân trung từ mệnh tập).",
        status: "established",
      },
      {
        year: "Năm 1428",
        text: "Viết Bình Ngô đại cáo tổng kết cuộc kháng chiến.",
        status: "established",
      },
    ],
    chapters: [
      {
        title: "Chàng thư sinh tài năng",
        summary: "Đỗ đạt và biến cố gia đình.",
      },
      { title: "Chiến lược tâm công", summary: "Đánh vào lòng người." },
      { title: "Bình Ngô đại cáo", summary: "Áng thiên cổ hùng văn." },
    ],
    related: ["le-loi", "ly-thuong-kiet"],
  },
  {
    id: "quang-trung",
    name: "Quang Trung",
    altName: "Nguyễn Huệ",
    years: "1753 – 1792",
    era: "dai-viet",
    title: "Anh hùng áo vải, đại phá quân Thanh",
    tagline:
      "Anh hùng áo vải bách chiến bách thắng: Mà nay áo vải cờ đào, giúp dân dựng nước xiết bao công trình",
    color: "#c8352b",
    icon: "Zap",
    pronoun: "trẫm",
    summary:
      "Nguyễn Huệ cùng các anh khởi nghĩa Tây Sơn năm 1771. Năm 1785, ông đánh tan quân Xiêm ở Rạch Gầm – Xoài Mút. Cuối năm 1788, ông lên ngôi hoàng đế, lấy niên hiệu Quang Trung, rồi hành quân thần tốc ra Bắc, đại phá quân Thanh vào Tết Kỷ Dậu năm 1789.",
    quote: {
      text: "Đánh cho để dài tóc, đánh cho để đen răng…",
      note: "Lời hiệu triệu tương truyền",
      status: "attested",
    },
    events: [
      {
        year: "Năm 1771",
        text: "Ba anh em Tây Sơn dựng cờ khởi nghĩa.",
        status: "established",
      },
      {
        year: "Năm 1785",
        text: "Đánh tan quân Xiêm ở Rạch Gầm – Xoài Mút (Tiền Giang).",
        status: "established",
      },
      {
        year: "Năm 1788",
        text: "Lên ngôi hoàng đế ở Phú Xuân, lấy niên hiệu Quang Trung, tiến quân ra Bắc.",
        status: "established",
      },
      {
        year: "Tết Kỷ Dậu 1789",
        text: "Đại phá quân Thanh ở Ngọc Hồi – Đống Đa, giải phóng Thăng Long.",
        status: "established",
      },
      {
        year: "Giai thoại",
        text: "Chuyện gửi cành đào từ Thăng Long về Phú Xuân báo tin thắng trận.",
        status: "legend",
      },
    ],
    chapters: [
      { title: "Khởi nghĩa Tây Sơn", summary: "Ba anh em đất Tây Sơn." },
      { title: "Rạch Gầm – Xoài Mút", summary: "Đánh tan quân Xiêm năm 1785." },
      { title: "Đại phá quân Thanh", summary: "Mùa xuân Kỷ Dậu 1789." },
      {
        title: "Xây dựng đất nước",
        summary: "Chiếu khuyến nông, đề cao chữ Nôm.",
      },
    ],
    related: ["le-loi", "tran-hung-dao", "nguyen-trai"],
  },
];

export const heroById = (id) => heroes.find((hero) => hero.id === id);
