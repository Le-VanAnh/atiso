const text = (value, max = 300) => {
  if (typeof value !== "string" || value.length > max)
    throw Error("Nội dung không hợp lệ hoặc dài quá " + max + " ký tự.");
  return value.trim().normalize("NFC");
};
function image(x) {
  const src = text(x.src, 850);
  if (
    !/^(?:\/(?:ha|up|img)\/[\w.-]+\.(?:webp|jpe?g|png)|https:\/\/[^\s<>"'\\]+)$/i.test(
      src,
    )
  )
    throw Error("Chọn ảnh đã tải lên hoặc dùng đường dẫn HTTPS hợp lệ.");
  if (src.startsWith("https:")) new URL(src);
  return { type: "image", src, alt: text(x.alt || "", 200) };
}
function blocks(raw, imagesOnly = false) {
  const a = typeof raw === "string" ? JSON.parse(raw) : raw;
  if (!Array.isArray(a) || a.length > (imagesOnly ? 12 : 40))
    throw Error("Tối đa 12 ảnh mỗi mục hoặc 40 khối mỗi bài.");
  return a.map((x) => {
    if (x.type === "image") return image(x);
    if (!imagesOnly && x.type === "text" && text(x.text, 12000))
      return { type: "text", text: text(x.text, 12000) };
    throw Error("Điền nội dung hoặc xóa khối trống.");
  });
}
function layout(raw) {
  const out = {};
  for (const [key, v] of Object.entries(JSON.parse(raw))) {
    if (
      !"hero cats feat sp chuyen atisoStory values region quality25 blog faq about gift lienhe shipping returns privacy payment terms"
        .split(" ")
        .includes(key)
    )
      throw Error("Mục không hợp lệ");
    if (!Number.isInteger(v.seconds) || v.seconds < 3 || v.seconds > 30)
      throw Error("Thời gian chuyển ảnh từ 3 đến 30 giây.");
    out[key] = { seconds: v.seconds, images: blocks(v.images, true) };
    for (const k of [
      "title",
      "label",
      "cta",
      "subcta",
      "intro",
      "steps",
      "info",
      "extra",
      "summary",
      "link",
    ])
      if (k in v)
        out[key][k] = text(
          v[k],
          ["intro", "info", "extra"].includes(k) ? 5000 : 300,
        );
  }
  return JSON.stringify(out);
}
module.exports = { layout, blocks };
