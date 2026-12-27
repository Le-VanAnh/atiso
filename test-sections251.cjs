const { chromium } = require("playwright"),
  { once } = require("events"),
  { spawn } = require("child_process"),
  fs = require("fs"),
  os = require("os"),
  assert = require("assert/strict");
process.chdir(__dirname);
const tmp = fs.mkdtempSync(os.tmpdir() + "/ha25-"),
  base = "http://127.0.0.1:39161",
  password = "qa-v25-automation";
fs.cpSync("public", tmp + "/public", { recursive: true });
let browser, web;
const start = async () => {
  web = spawn(process.execPath, [__dirname + "/server.js"], {
    cwd: tmp,
    env: { PORT: "39161", STRICT_QUOTE24: "yes", ADMIN_PASSWORD: password },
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
  await start();
  async function api(path, b, authorization = "", status = 200) {
    const r = await fetch(base + path, {
      method: b ? "POST" : "GET",
      body: Buffer.isBuffer(b) ? b : JSON.stringify(b),
      headers: { authorization },
    });
    assert.equal(
      r.status,
      status,
      path + " " + (r.status !== status ? await r.text() : ""),
    );
    return r.headers.get("content-type").includes("json")
      ? r.json()
      : Buffer.from(await r.arrayBuffer());
  }
  const auth = async (username) =>
    (await api("/api/login", { username, password })).token;
  let a = await auth("admin");
  const config = {};
  require("vm").runInNewContext(
    fs.readFileSync("public/sections251.js", "utf8"),
    { window: config },
  );
  const layout = {};
  for (const [k, [label, sel, defaults]] of Object.entries(
    config.sections251,
  )) {
    layout[k] = {
      ...defaults,
      seconds: 6,
      images: [9, 11].map((n) => ({
        type: "image",
        src: "/ha/" + n + ".webp",
        alt: label,
      })),
    };
  }
  const path = "/api/admin/settings";
  await api(
    path,
    { layout251: JSON.stringify({ chuyen: { seconds: 1, images: [] } }) },
    a,
    400,
  );
  await api(
    path,
    {
      layout251: JSON.stringify({
        chuyen: {
          seconds: 6,
          images: [{ type: "image", src: "javascript:alert(1)" }],
        },
      }),
    },
    a,
    400,
  );
  await api(path, { layout251: JSON.stringify(layout) }, "", 401);
  await api(path, { layout251: JSON.stringify(layout) }, a);
  const errors = [];
  browser = await chromium.launch({
    executablePath: process.env.BROWSER_PATH || undefined,
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/*", (r) =>
    r.request().url().startsWith(base) ? r.continue() : r.abort(),
  );
  await page.goto(base);
  await page.waitForSelector("#blog .controls251", {
    state: "attached",
    timeout: 5000,
  });
  const n = Object.keys(layout).length;
  assert.equal(await page.locator(".controls251").count(), n);
  assert.equal(await page.locator('[aria-label="Tự chuyển ảnh"]').count(), n);
  for (const key in layout) layout[key].images = [];
  await api(path, { layout251: JSON.stringify(layout) }, a);
  await page.reload();
  await page.waitForSelector("#blog h2");
  assert.equal(await page.locator(".controls251").count(), 0);
  assert.equal(
    await page
      .locator("#heroImage:visible,#chuyen img:visible,.gift25 img:visible")
      .count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "PASS",
    n,
    "sections, multi-image controls, reduced motion, removal, invalid URL, interval and unauthenticated write rejected",
  );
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
