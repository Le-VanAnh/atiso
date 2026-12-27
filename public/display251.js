(() => {
  const q = (root, sel) => root.querySelector(sel);
  const button = (key, label) =>
    `<button type="button" data-dir251="${key}" aria-label="${label}"><svg class="ico251" aria-hidden="true"><use href="/icons251.svg#${key}"></use></svg></button>`;
  function carousel(root, k, v) {
    const images = v.images;
    let img = q(
      root,
      {
        hero: "#heroImage",
        chuyen: ".story-art img",
        region: "img",
        gift: "img",
      }[k] || "img[data-new251]",
    );
    if (!images.length) {
      if (img) {
        img.hidden = true;
        root.classList.add("noPic251");
        if (k === "hero" || k === "chuyen") img.parentElement.hidden = true;
      }
      return;
    }
    if (!img) {
      img = document.createElement("img");
      img.loading = "lazy";
      img.dataset.new251 = "";
      const head = q(root, "summary,h2");
      if (!head) return;
      head.after(img);
    }
    if (["region", "atisoStory", "values", "faq", "about"].includes(k))
      root.hidden = false;
    let area = img.parentElement;
    if (!["hero", "chuyen"].includes(k)) {
      area = document.createElement("div");
      area.className = "frame251";
      img.replaceWith(area);
      area.append(img);
    }
    area.classList.add("slider251");
    let i = 0,
      paused = matchMedia("(prefers-reduced-motion: reduce)").matches,
      hover = false,
      timer;
    const alt = img.alt || sections251[k][0];
    function render() {
      const item = images[i];
      img.alt = item.alt || v.title || alt;
      if (img.getAttribute("src") !== item.src) img.src = item.src;
    }
    img.addEventListener("error", () => {
      if (!img.src.endsWith("/empty24.svg")) img.src = "/empty24.svg";
    });
    render();
    if (
      images.length < 2 ||
      (k === "hero" && new URLSearchParams(location.search).has("landing"))
    )
      return;
    const bar = document.createElement("div");
    bar.className = "controls251";
    area.append(bar);
    bar.innerHTML =
      button("chevron-left", "Ảnh trước") +
      "<span></span>" +
      button("pause", "Tạm dừng") +
      button("chevron-right", "Ảnh sau");
    function step(n = 0) {
      i = (i + n + images.length) % images.length;
      render();
      q(bar, "span").textContent = i + 1 + " / " + images.length;
      const b = bar.children[2];
      b.setAttribute("aria-label", paused ? "Tự chuyển ảnh" : "Tạm dừng");
      q(b, "use").setAttribute(
        "href",
        "/icons251.svg#" + (paused ? "play" : "pause"),
      );
      clearTimeout(timer);
      if (!paused && !hover)
        timer = setTimeout(() => {
          if (area.isConnected) step(document.hidden ? 0 : 1);
        }, v.seconds * 1000);
    }
    bar.onclick = (e) => {
      const key = e.target.closest("button")?.dataset.dir251;
      if (!key) return;
      if (key === "pause") paused = !paused;
      step(key === "chevron-left" ? -1 : key === "chevron-right" ? 1 : 0);
    };
    area.addEventListener("pointerenter", (e) => {
      if (e.pointerType === "mouse") {
        hover = true;
        clearTimeout(timer);
      }
    });
    area.addEventListener("pointerleave", () => {
      hover = false;
      step();
    });
    step();
  }
  window.apply251 = (settings, onlyBlog = false) => {
    const saved = JSON.parse(settings.layout251 || "{}");
    for (const [k, v] of Object.entries(saved)) {
      if ((k === "blog") !== onlyBlog) continue;
      const root = q(document, sections251[k][1]);
      if (!root || root.dataset.rendered251) continue;
      if (k === "blog" && !q(root, "h2")) continue;
      root.dataset.rendered251 = "yes";
      for (const [field, sel] of Object.entries({
        title: "h2,summary",
        label: ".eyebrow",
        intro: "p",
        cta: "a.btn",
        subcta: "a:not(.btn)",
        info: "details p",
        extra: "details p+p",
        summary: "summary",
        link: "details a",
      })) {
        const node = q(root, sel);
        if (node && field in v) {
          node.textContent = v[field];
          node.hidden = !v[field];
        }
      }
      if (v.steps !== undefined)
        q(root, "ol").replaceChildren(
          ...v.steps
            .split("\n")
            .filter(Boolean)
            .map((t) => {
              const li = document.createElement("li");
              li.textContent = t;
              return li;
            }),
        );
      carousel(root, k, v);
    }
  };
  window.review251 = (r) => {
    const parts = JSON.parse(r.blocks251 || "[]");
    return parts.length
      ? '<div class="response251"><strong>Phản hồi từ Hoàng An</strong>' +
          parts
            .map((x) =>
              x.type === "text"
                ? `<p class="pre">${esc(x.text)}</p>`
                : `<img loading="lazy" src="${esc(x.src)}" alt="${esc(x.alt)}">`,
            )
            .join("") +
          "</div>"
      : "";
  };
})();
