window.sections251 = {
  hero: [
    "Đầu trang",
    ".hero",
    { label: "LÂM ĐỒNG · VIỆT NAM" },
    "/ha/17.webp",
    "heroTitle heroText heroButton",
  ],
  chuyen: [
    "Câu chuyện thương hiệu",
    "#chuyen",
    {
      label: "CÂU CHUYỆN THƯƠNG HIỆU",
      title: "Câu chuyện Hoàng An",
      cta: "Khám phá bộ sưu tập",
    },
    "/ha/11.webp",
    "story",
  ],
  atisoStory: [
    "Câu chuyện atiso Đà Lạt",
    "#atisoStory",
    { title: "Atiso Đà Lạt" },
    "",
    "atisoStory",
  ],
  values: [
    "Giá trị thương hiệu",
    "#values",
    { title: "Giá trị của chúng tôi" },
    "",
    "values",
  ],
  region: [
    "Vùng nguyên liệu",
    "#region",
    { title: "Vùng nguyên liệu" },
    "",
    "region",
  ],
  quality25: [
    "Quy trình & hồ sơ",
    "#quality25",
    {
      label: "TỪ LÁ ĐẾN HŨ CAO",
      title: "Tại cơ sở Hoàng An",
      steps: "Tiếp nhận atisô\nChế biến cao\nĐóng gói\nLưu kho",
      summary: "Hồ sơ chất lượng · Cao Atiso dạng hũ",
      info: "Hoàng An tự công bố sản phẩm theo hồ sơ 01/HADL/2024 ngày 15/03/2024. Tiêu chuẩn nhà sản xuất 01:2024/HADL mô tả cao mềm, màu nâu đến nâu đen, vị đắng nhẫn và hậu hơi mặn nhẹ.",
      extra:
        "Giấy chứng nhận điều kiện an toàn thực phẩm của cơ sở chế biến cao Atiso mang số CBR16/2024/NNPTNT-LĐ. Bản cấp ngày 28/02/2024 ghi hạn đến 28/02/2027.",
      link: "Tra cứu tại cổng nông sản Lâm Đồng",
    },
  ],
  gift: [
    "Quà tặng & hợp tác",
    ".gift25",
    {
      label: "ĐẶT QUÀ & HỢP TÁC",
      title: "Một lời chúc từ cao nguyên",
      intro:
        "Chọn hộp quà cho gia đình, đặt số lượng lớn cho doanh nghiệp hoặc giới thiệu Hoàng An đến khách hàng của bạn.",
      cta: "Liên hệ đặt quà",
      subcta: "Đăng ký CTV",
    },
    "/ha/8.webp",
  ],
  cats: ["Danh mục", "#cats", { title: "Danh mục" }],
  feat: ["Sản phẩm nổi bật", "#feat", { title: "Sản phẩm nổi bật" }],
  sp: ["Bộ sưu tập", "#sp", { label: "TỪ ATISO", title: "Khám phá sản phẩm" }],
  blog: [
    "Tin tức",
    "#blog",
    { label: "TIN THƯƠNG HIỆU & KIẾN THỨC", title: "Chuyện nhà Hoàng An" },
  ],
  faq: ["Hỏi đáp", "#faq", { title: "Câu hỏi thường gặp" }, "", "faq"],
  about: ["Giới thiệu", "#about", { title: "Giới thiệu" }, "", "about"],
  lienhe: [
    "Liên hệ",
    "#lienhe",
    { title: "Liên hệ" },
    "",
    "phone email address facebook",
  ],
  ...Object.fromEntries(
    ["shipping", "returns", "privacy", "payment", "terms"].map((k, i) => {
      const title = [
        "Chính sách giao hàng",
        "Chính sách đổi trả",
        "Chính sách bảo mật",
        "Chính sách thanh toán",
        "Điều khoản sử dụng",
      ][i];
      return [
        k,
        [title, "#policy details:nth-child(" + (i + 1) + ")", { title }, "", k],
      ];
    }),
  ),
};
