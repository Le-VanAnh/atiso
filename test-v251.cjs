const { chromium } = require("playwright"),
  { once } = require("events"),
  { spawn } = require("child_process"),
  fs = require("fs"),
  os = require("os"),
  assert = require("assert/strict");
process.chdir(__dirname);
const tmp = fs.mkdtempSync(os.tmpdir() + "/ha251-"),
  base = "http://127.0.0.1:39151",
  password = "qa-v25-automation";
fs.cpSync("public", tmp + "/public", { recursive: true });
let browser, web;
const start = async () => {
  web = spawn(process.execPath, [__dirname + "/server.js"], {
    cwd: tmp,
    env: { PORT: "39151", STRICT_QUOTE24: "yes", ADMIN_PASSWORD: password },
    stdio: ["ignore", "pipe", "inherit"],
  });
  await Promise.race([
    once(web.stdout, "data"),
    once(web, "exit").then(() => {
      throw Error("startup");
    }),
  ]);
};
async function test() {
  const { DatabaseSync } = require("node:sqlite");
  await start();
  const db = new DatabaseSync(tmp + "/data/shop.db");
  db.exec(
    "INSERT INTO reviews(code,product,stars,body,visible) VALUES('QA251',1,5,'Lời khách',0)",
  );
  db.close();
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  });
  const errors = [];
  for (const width of [1440, 390]) {
    const p = await browser.newPage({ viewport: { width, height: 920 } });
    p.setDefaultTimeout(15000);
    p.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    await p.route("**/*", (r) =>
      r.request().url().startsWith(base) ? r.continue() : r.abort(),
    );
    const click = (sel) =>
      p
        .locator(sel)
        .first()
        .evaluate((b) => b.click());
    const tab = (k) => click('[data-tab="' + k + '"]');
    const shot = async (name) => {
      await p.evaluate(() => document.fonts.ready);
      const diff = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert(diff <= 1, name + " overflow " + diff);
      if (process.env.PREVIEW25)
        await p.screenshot({
          path: process.env.PREVIEW25 + "/" + name + width + ".jpg",
          quality: 86,
        });
    };
    const save = async (sel, path) => {
      const wait = p.waitForResponse(
        (r) => r.url().endsWith(path) && r.request().method() === "POST",
      );
      await click(sel);
      const res = await wait;
      assert.equal(res.status(), 200, await res.text());
      await p.waitForFunction(() =>
        document.querySelector("#msg").textContent.includes("Đã lưu"),
      );
      await p.waitForSelector("#app summary");
    };
    await p.goto(base + "/admin");
    await p.fill("#un", "admin");
    await p.fill("#pw", password);
    await p.click("#login button");
    await p.waitForSelector("#panel");
    await tab("products");
    assert.match(
      await p.locator("#app summary").first().innerText(),
      /Thêm sản phẩm/,
    );
    await shot("products");
    await tab("content");
    const s = "[data-section251=chuyen] ";
    await click(s + "summary");
    await p.fill(s + "[data-copy251=title]", "Câu chuyện atisô Đà Lạt");
    await p.fill(s + "[data-seconds251]", "3");
    await p.setInputFiles(s + "input[type=file]", [
      "public/ha/19.webp",
      "public/ha/17.webp",
    ]);
    await p.waitForSelector(s + ".rows251 .block251:nth-child(3)");
    await click(s + '.block251:last-child [data-act251="arrow-up"]');
    await click(s + '.block251:last-child [data-act251="trash-2"]');
    await p
      .locator(s + ".add251")
      .evaluate((x) => x.scrollIntoView({ block: "center" }));
    await shot("content");
    await save(".c>button", "/api/admin/settings");
    await tab("editor");
    const a = "form[data-action=post]:first-of-type ";
    await p.waitForSelector("#app details summary");
    await click("#app details summary");
    const f = p.locator("form[data-action=post]").first();
    await f.locator("[name=title]").fill("Quà Tết " + width);
    await f
      .locator("textarea")
      .fill("Hộp quà đỏ với lời chúc năm mới từ Hoàng An.");
    await f
      .locator("input[type=file]")
      .setInputFiles(["public/ha/8.webp", "public/ha/16.webp"]);
    await f.locator(".block251:nth-child(3)").waitFor();
    await f.locator("[data-act251=arrow-up]").nth(1).click();
    await f.locator("[data-act251=type]").click();
    await f.locator("textarea").last().fill("Hương atisô <b>Đà Lạt</b>");
    await f.locator("[name=visible]").check();
    await f.locator(".add251").scrollIntoViewIfNeeded();
    await shot("editor");
    await save("form[data-action=post]>button", "/api/v7/manage");
    const r = "form[data-action=moderate] ";
    await p.waitForSelector(r + "[name=visible]");
    if (width === 1440) {
      await click(r + "[data-act251=type]");
      await p.fill(r + "textarea", "Cảm ơn bạn");
      await click(r + "[data-act251=image]");
      await p.fill(r + "[data-src251]", "/ha/9.webp");
      await p.check(r + "[name=visible]");
      await save(r + ">button", "/api/v7/manage");
    }
    await p.goto(base);
    await click("#consent.ask button:last-child");
    await p.waitForSelector("#chuyen .controls251");
    await p.mouse.move(0, 0);
    assert.equal(await p.innerText("#chuyen h2"), "Câu chuyện atisô Đà Lạt");
    const img = "#chuyen img";
    const first = await p.getAttribute(img, "src");
    await p.waitForFunction(
      (x) => document.querySelector("#chuyen img").getAttribute("src") !== x,
      first,
    );
    await click("#chuyen [data-dir251=pause]");
    await click("#chuyen [data-dir251=chevron-left]");
    assert.equal(await p.getAttribute(img, "src"), first);
    await p.locator("#chuyen").scrollIntoViewIfNeeded();
    await shot("story");
    assert.match(await p.innerText(".bag16"), /Giỏ hàng/);
    assert(
      await p.evaluate(async () => {
        await document.fonts.ready;
        return (
          [...document.querySelectorAll(".ico251 use")]
            .filter((x) => x.parentNode.getClientRects().length)
            .every((x) => x.getBBox().width > 0) &&
          ["Be Vietnam Pro", "Manrope", "Playfair Display"].every((n) =>
            Array.from(document.fonts).some(
              (f) => f.family.includes(n) && f.status === "loaded",
            ),
          )
        );
      }),
    );
    await p.waitForSelector(".response251 img");
    assert.match(await p.innerText(".response251"), /Cảm ơn bạn/);
    await p.goto(base + "/tin/" + (width === 1440 ? 4 : 5));
    assert.deepEqual(
      await p
        .locator("main>figure,main>p")
        .evaluateAll((a) => a.map((x) => x.tagName)),
      ["FIGURE", "P", "FIGURE", "P"],
    );
    assert.equal(await p.locator("main>p b").count(), 0);
    await shot("article");
    console.log(
      "PASS",
      width,
      "add first, 2 uploads, reorder, delete, save, rotate, pause, back, local fonts, SVG, reviews, article image-text-image-text, escaped markup",
    );
    await p.close();
  }
  assert.deepEqual(errors, []);
}
test()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await browser?.close();
    web?.kill();
    fs.rmSync(tmp, { recursive: true, force: true });
  });
