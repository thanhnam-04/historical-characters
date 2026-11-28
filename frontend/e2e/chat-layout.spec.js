import { test, expect } from "@playwright/test";

// Test layout interactions separately from model decoding. The real viewer
// observes its host size; this fixture records whether it stays mounted.
const avatarFixture = `export class DragonAvatar {
  constructor({host,onLoaded}) {
    this.ready=true; this.canvas=document.createElement('canvas');
    host.append(this.canvas); window.layoutModelLoads=(window.layoutModelLoads||0)+1;
    onLoaded(this);
  }
  activate() {} pause() {} suspend() {} beginSpeech() {} endSpeech() {}
  canReuse() { return true; } estimateBytes() { return 1; }
  destroy() { this.canvas.remove(); }
}`;
const figures = [
  {
    id: "layout-figure",
    name: "Trần Hưng Đạo",
    period: "Nhà Trần",
    published: true,
    model: {
      id: "layout-model",
      url: "/layout-model.glb",
      name: "Trần Hưng Đạo",
    },
  },
  {
    id: "plain-figure",
    name: "Trưng Trắc",
    period: "Hai Bà Trưng",
    published: true,
    model: null,
  },
];
async function prepare(page) {
  const errors = [];
  let writes = 0;
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/dragon/avatar.js?*", (route) =>
    route.fulfill({ contentType: "text/javascript", body: avatarFixture }),
  );
  await page.route("**/api/**", (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() !== "GET") writes++;
    const data =
      path === "/api/me"
        ? {
            user: { id: "layout-user", name: "Nam", role: "user", quota: 60 },
            csrf: "test",
            used: 0,
            config: {
              appName: "Lịch sử cùng bạn",
              chatModel: "openrouter/free",
              ready: true,
              ttsEnabled: false,
              ttsEngine: "off",
            },
          }
        : path === "/api/figures"
          ? { items: figures }
          : { items: [], hasMore: false };
    return route.fulfill({ json: data });
  });
  const open = async () => {
    await page.goto("/app");
    await page
      .locator(".welcome-message .figure-card")
      .filter({ hasText: "Trần Hưng Đạo" })
      .click();
    await expect(page.getByRole("separator")).toBeVisible();
    await expect(page.locator("#loading")).toBeHidden();
  };
  return {
    open,
    verify: () => {
      expect(errors).toEqual([]);
      expect(writes).toBe(0);
    },
  };
}
const panel = (page) => page.getByRole("region", { name: "Khung trò chuyện" });
const width = async (page) => (await panel(page).boundingBox()).width;

test("Chat width supports dragging, keyboard, reset and persistence without reloading the model", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const fixture = await prepare(page);
  await fixture.open();
  const input = page.locator(".composer textarea");
  await input.fill("Bản nháp cần giữ nguyên");
  const separator = page.getByRole("separator");
  await expect(separator).toHaveAttribute("aria-orientation", "vertical");
  const initial = await width(page);
  const handle = await separator.boundingBox();
  await page.mouse.move(
    handle.x + handle.width / 2,
    handle.y + handle.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(handle.x - 170, handle.y + handle.height / 2, {
    steps: 12,
  });
  await page.mouse.up();
  await expect.poll(() => width(page)).toBeGreaterThan(initial + 140);
  const enlarged = await width(page);
  expect(await page.evaluate(() => window.layoutModelLoads)).toBe(1);
  await expect(input).toHaveValue("Bản nháp cần giữ nguyên");
  await fixture.open();
  expect(Math.abs((await width(page)) - enlarged)).toBeLessThan(3);
  await expect(input).toHaveValue("Bản nháp cần giữ nguyên");
  await separator.focus();
  await page.keyboard.press("Home");
  await expect(separator).toHaveAttribute("aria-valuenow", "36");
  await page.keyboard.press("Shift+ArrowLeft");
  await expect(separator).toHaveAttribute("aria-valuenow", "41");
  await page.keyboard.press("End");
  const limits = await separator.evaluate((node) => ({
    value: +node.getAttribute("aria-valuenow"),
    max: +node.getAttribute("aria-valuemax"),
  }));
  expect(limits.value).toBe(limits.max);
  await page.getByLabel("Tùy chọn trò chuyện").click();
  await page
    .getByRole("button", { name: "Đặt lại kích thước khung chat" })
    .click();
  await expect(separator).toHaveAttribute("aria-valuenow", "36");
  fixture.verify();
});

test("Collapsing and reopening chat preserves the draft, model and focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  const fixture = await prepare(page);
  await fixture.open();
  const input = page.locator(".composer textarea");
  await input.fill("Em muốn nghe một câu chuyện");
  const canvas = await page.locator("#view canvas").elementHandle();
  await page.getByRole("button", { name: "Thu gọn khung chat" }).click();
  const restore = page.getByRole("button", { name: "Mở khung chat" });
  await expect(restore).toBeFocused();
  await expect(panel(page)).toBeHidden();
  await expect(page.getByRole("separator")).toHaveCount(0);
  await restore.click();
  await expect(
    page.getByRole("button", { name: "Thu gọn khung chat" }),
  ).toBeFocused();
  await expect(input).toHaveValue("Em muốn nghe một câu chuyện");
  expect(
    await canvas.evaluate(
      (node) => node === document.querySelector("#view canvas"),
    ),
  ).toBe(true);
  expect(await page.evaluate(() => window.layoutModelLoads)).toBe(1);
  await page.getByRole("separator").focus();
  await page.keyboard.press("Enter");
  await expect(restore).toBeFocused();
  await restore.click();
  await page.getByRole("button", { name: "Đổi nhân vật", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Trưng Trắc/ })
    .click();
  await expect(page.getByRole("separator")).toHaveCount(0);
  await expect(input).toHaveValue("Em muốn nghe một câu chuyện");
  await expect(panel(page)).toBeVisible();
  fixture.verify();
});

test("Touch drag resizes chat vertically, cancel restores it and rotation keeps both panes usable", async ({
  browser,
  baseURL,
}) => {
  const context = await browser.newContext({
    baseURL,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  });
  try {
    const page = await context.newPage();
    const fixture = await prepare(page);
    await fixture.open();
    const separator = page.getByRole("separator");
    await expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    const initial = (await panel(page).boundingBox()).height;
    const touch = await context.newCDPSession(page);
    const drag = async (offset, finish) => {
      const handle = await separator.boundingBox();
      const x = handle.x + handle.width / 2,
        y = handle.y + handle.height / 2;
      await touch.send("Input.dispatchTouchEvent", {
        type: "touchStart",
        touchPoints: [{ x, y }],
      });
      for (let step = 1; step <= 8; step++)
        await touch.send("Input.dispatchTouchEvent", {
          type: "touchMove",
          touchPoints: [{ x, y: y + (offset * step) / 8 }],
        });
      await touch.send("Input.dispatchTouchEvent", {
        type: finish,
        touchPoints: [],
      });
    };
    await drag(-90, "touchEnd");
    await expect
      .poll(async () => (await panel(page).boundingBox()).height)
      .toBeGreaterThan(initial + 60);
    const enlarged = (await panel(page).boundingBox()).height;
    await drag(70, "touchCancel");
    await expect
      .poll(async () =>
        Math.abs((await panel(page).boundingBox()).height - enlarged),
      )
      .toBeLessThan(3);
    await expect(page.locator(".resizable-chat")).not.toHaveAttribute(
      "data-resizing",
      "true",
    );
    await page.setViewportSize({ width: 1024, height: 768 });
    await expect(separator).toHaveAttribute("aria-orientation", "vertical");
    expect((await panel(page).boundingBox()).width).toBeGreaterThanOrEqual(320);
    await page.setViewportSize({ width: 390, height: 844 });
    await expect(separator).toHaveAttribute("aria-orientation", "horizontal");
    await expect(
      page.getByRole("button", { name: "Gửi tin nhắn" }),
    ).toBeInViewport();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    fixture.verify();
  } finally {
    await context.close();
  }
});
