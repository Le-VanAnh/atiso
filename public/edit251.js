(() => {
  const icon = (k) =>
    `<svg class="ico251" aria-hidden="true"><use href="/icons251.svg#${k}"></use></svg>`;
  const btn = (k, name, show = false) =>
    `<button type="button" data-act251="${k}" aria-label="${name}" title="${name}">${icon(k)}${show ? name : ""}</button>`;
  const row = (
    x,
  ) => `<div class="block251" data-kind="${x.type}"><div class="tools251"><strong>${x.type === "text" ? "Văn bản" : "Ảnh"}</strong>${btn("arrow-up", "Đưa lên") + btn("arrow-down", "Đưa xuống") + btn("trash-2", "Xóa khối")}</div>
${x.type === "image" ? `<div class="photo251"><img alt="Xem trước" src="${esc(x.src || "/empty24.svg")}"><div><label>Đường dẫn ảnh<input required maxlength="850" data-src251 value="${esc(x.src || "")}" placeholder="/ha/11.webp hoặc https://…"></label><label>Mô tả ảnh<input data-alt251 maxlength="200" value="${esc(x.alt || "")}"></label></div></div>` : `<textarea aria-label="Văn bản" required rows="5" maxlength="12000">${esc(x.text || "")}</textarea>`}</div>`;
  function editor(items, gallery = false) {
    return `<div class="edit251" data-max="${gallery ? 12 : 40}"><div class="add251">${gallery ? "" : btn("type", "Thêm văn bản", true)}${btn("image", "Dán link ảnh", true)}<label class="upload251">${icon("plus")} Tải ảnh lên<input type="file" data-files251 multiple accept="image/png,image/jpeg,image/webp"></label></div><small role="status"></small><div class="rows251">${items.map(row).join("")}</div></div>`;
  }
  window.blocks251 = (p, review = false) => {
    let items = JSON.parse(p.blocks251 || "[]");
    if (!items.length && !review)
      items = p.body
        ? [
            {
              type: "image",
              src:
                "/ha/" +
                (p.title.includes("OCOP")
                  ? 9
                  : p.title.includes("quà")
                    ? 10
                    : 18) +
                ".webp",
              alt: "Sản phẩm Hoàng An",
            },
            { type: "text", text: p.body },
          ]
        : [{ type: "text", text: "" }];
    return editor(items);
  };
  const names = {
    title: "Tiêu đề",
    label: "Dòng giới thiệu",
    cta: "Chữ trên nút",
    subcta: "Liên kết phụ",
    intro: "Nội dung",
    steps: "Các bước, mỗi dòng một bước",
    summary: "Tên hồ sơ",
    info: "Thông tin sản phẩm",
    extra: "Chứng nhận",
    link: "Chữ trên liên kết",
  };
  window.content251 = (fields) => {
    const saved = JSON.parse(S.layout251 || "{}");
    const group = (keys) =>
      keys
        .split(" ")
        .map((k) =>
          field(
            k,
            fields[k],
            S[k],
            ![
              "heroTitle",
              "heroButton",
              "phone",
              "email",
              "facebook",
              "bank",
              "account",
              "holder",
              "notice",
            ].includes(k),
          ),
        )
        .join("");
    return (
      '<div class="guide251">Chọn từng mục để sửa. Quản lý ảnh ngay bên dưới nội dung. Từ hai ảnh, trang sẽ tự chuyển theo thời gian đã đặt. Xóa hết để chỉ hiện chữ.</div>' +
      group("notice") +
      Object.entries(sections251)
        .map(([key, [name, , defaults, image, keys]]) => {
          const v = saved[key] || {},
            src =
              (key === "hero" && S.heroImage) ||
              (key === "region" && S.regionImage) ||
              image;
          return `<details data-section251="${key}"><summary>${name} <small>${v.images?.length ?? (src ? 1 : 0)} ảnh</small></summary>
 ${Object.entries(defaults)
   .map(
     ([k, d]) =>
       `<label>${names[k]}<textarea data-copy251="${k}" rows="${d.length > 90 ? 4 : 1}" maxlength="${["intro", "info", "extra"].includes(k) ? 5000 : 300}">${esc(v[k] ?? d)}</textarea></label>`,
   )
   .join("")}
 ${keys ? group(keys) : ""}
 <label>Chuyển ảnh sau (giây, 3–30)<input type="number" required min="3" max="30" value="${v.seconds || 6}" data-seconds251></label>
 ${editor(v.images ?? (src ? [{ type: "image", src, alt: "" }] : []), true)}<button type="submit">Lưu toàn bộ nội dung</button></details>`;
        })
        .join("") +
      "<details><summary>Thanh toán QR</summary>" +
      group("bank account holder") +
      "</details>"
    );
  };
  const read = (el) =>
    Array.from(el.querySelectorAll(".block251"), (r) =>
      r.dataset.kind === "text"
        ? { type: "text", text: r.querySelector("textarea").value }
        : {
            type: "image",
            src: r.querySelector("[data-src251]").value.trim(),
            alt: r.querySelector("[data-alt251]").value,
          },
    );
  window.serialize251 = (f) => {
    const data = Object.fromEntries(new FormData(f));
    if (f.matches(".c")) {
      const layout = {};
      for (const el of f.querySelectorAll("[data-section251]")) {
        const k = el.dataset.section251;
        const v = (layout[k] = {
          images: read(el),
          seconds: +el.querySelector("[data-seconds251]").value,
        });
        for (const t of el.querySelectorAll("[data-copy251]"))
          v[t.dataset.copy251] = t.value;
        if (k === "hero" || k === "region")
          data[k + "Image"] = v.images[0]?.src || "";
      }
      data.layout251 = JSON.stringify(layout);
    } else if (f.querySelector(".edit251"))
      data.blocks251 = JSON.stringify(read(f));
    return data;
  };
  new MutationObserver((records) => {
    for (const { target } of records)
      if (target.matches?.(".rows251")) {
        const summary = target
          .closest("[data-section251]")
          ?.querySelector("summary small");
        if (summary) summary.textContent = target.children.length + " ảnh";
      }
  }).observe(document, { childList: true, subtree: true });
  document.addEventListener(
    "invalid",
    (e) => {
      if (e.target.closest(".edit251,.c"))
        for (let el = e.target.parentElement; el; el = el.parentElement)
          if (el.matches("details")) el.open = true;
    },
    true,
  );
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-act251]");
    if (!b) return;
    const box = b.closest(".edit251"),
      rows = box.querySelector(".rows251"),
      r = b.closest(".block251"),
      k = b.dataset.act251;
    if (!r) {
      if (rows.children.length >= +box.dataset.max) {
        box.querySelector("small").textContent = "Đã đủ số khối.";
        return;
      }
      rows.insertAdjacentHTML(
        "beforeend",
        row({ type: k === "type" ? "text" : "image" }),
      );
      rows.lastElementChild.querySelector("input,textarea").focus();
    } else if (k === "trash-2") r.remove();
    else if (k === "arrow-up" && r.previousElementSibling)
      rows.insertBefore(r, r.previousElementSibling);
    else if (k === "arrow-down" && r.nextElementSibling)
      rows.insertBefore(r.nextElementSibling, r);
  });
  document.addEventListener("input", (e) => {
    if (e.target.matches("[data-src251]")) {
      const s = e.target.value.trim();
      e.target.closest(".photo251").querySelector("img").src =
        /^(https:\/\/|\/(ha|img|up)\/)/i.test(s) ? s : "/empty24.svg";
    }
  });
  document.addEventListener(
    "error",
    (e) => {
      if (
        e.target.matches?.(".photo251 img") &&
        !e.target.src.endsWith("/empty24.svg")
      ) {
        e.target.src = "/empty24.svg";
        e.target.closest(".edit251").querySelector("small").textContent =
          "Không tải được ảnh. Kiểm tra lại đường dẫn.";
      }
    },
    true,
  );
  document.addEventListener("change", async (e) => {
    const input = e.target;
    if (!input.matches("[data-files251]")) return;
    const box = input.closest(".edit251"),
      rows = box.querySelector(".rows251"),
      status = box.querySelector("small"),
      form = input.form;
    const files = [...input.files];
    input.value = "";
    if (files.length + rows.children.length > +box.dataset.max) {
      status.textContent = "Quá số ảnh cho phép.";
      return;
    }
    if (form.dataset.busy) return;
    form.dataset.busy = "yes";
    try {
      for (const file of files) {
        status.textContent = "Đang tải " + file.name;
        if (file.size > 10000000 || !/\.(png|jpe?g|webp)$/i.test(file.name))
          throw Error("Chọn PNG, JPEG, WebP tối đa 10 MB.");
        const pic = await createImageBitmap(file);
        pic.close();
        const res = await fetch(
          "/api/upload?name=" + encodeURIComponent(file.name),
          { method: "POST", headers: { authorization: T }, body: file },
        );
        const x = await res.json();
        if (!res.ok) throw Error(x.error);
        rows.insertAdjacentHTML(
          "beforeend",
          row({ type: "image", src: x.url }),
        );
      }
      status.textContent = "Đã tải lên. Bấm Lưu để áp dụng.";
    } catch (err) {
      status.textContent = err.message;
    } finally {
      delete form.dataset.busy;
    }
  });
  document.addEventListener(
    "submit",
    (e) => {
      if (e.target.dataset.busy) {
        e.preventDefault();
        e.stopImmediatePropagation();
        $("#msg").textContent = "Đợi tải xong ảnh rồi lưu.";
      }
    },
    true,
  );
})();
