import { test, expect } from "@playwright/test";
import { texturedFixture } from "../../backend/model_optimizer/tests/fixture.mjs";
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, delimiter, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "node:net";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
function triangleGlb() {
  const binary = Buffer.alloc(36);
  [-1, 0, 0, 1, 0, 0, 0, 2, 0].forEach((value, index) =>
    binary.writeFloatLE(value, index * 4),
  );
  const document = {
    asset: { version: "2.0" },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0 }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 } }] }],
    accessors: [
      {
        bufferView: 0,
        componentType: 5126,
        count: 3,
        type: "VEC3",
        min: [-1, 0, 0],
        max: [1, 2, 0],
      },
    ],
    bufferViews: [{ buffer: 0, byteLength: 36 }],
    buffers: [{ byteLength: 36 }],
  };
  const raw = Buffer.from(JSON.stringify(document));
  const json = Buffer.concat([
    raw,
    Buffer.alloc((4 - (raw.length % 4)) % 4, 32),
  ]);
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + json.length + binary.length, 8);
  header.writeUInt32LE(json.length, 12);
  header.writeUInt32LE(0x4e4f534a, 16);
  const chunk = Buffer.alloc(8);
  chunk.writeUInt32LE(binary.length);
  chunk.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, json, chunk, binary]);
}
async function freePort() {
  const server = createServer();
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

test("admin publishes a character and another user selects, chats and sees it hidden over real HTTP", async ({
  browser,
  playwright,
}, testInfo) => {
  test.setTimeout(60000);
  const temporary = mkdtempSync(join(tmpdir(), "historical-figure-e2e-"));
  const processes = [];
  const contexts = [];
  let logs = "";
  try {
    const webPort = await freePort();
    let aiPort = await freePort();
    while (aiPort === webPort) aiPort = await freePort();
    const baseURL = `http://127.0.0.1:${webPort}`;
    const env = {
      ...process.env,
      PYTHONPATH: [join(root, "backend"), join(root, "scripts")].join(
        delimiter,
      ),
      HISTORICAL_SMOKE_ONLY: "1",
      SMOKE_DATABASE: join(temporary, "app.sqlite3"),
      SMOKE_AI_URL: `http://127.0.0.1:${aiPort}`,
    };
    for (const [service, port] of [
      ["ai", aiPort],
      ["web", webPort],
    ]) {
      const child = spawn(
        process.env.PYTHON_EXECUTABLE ||
          join(
            root,
            "backend/.venv",
            process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
          ),
        [
          "-m",
          "uvicorn",
          `smoke_fixture:${service}`,
          "--factory",
          "--host",
          "127.0.0.1",
          "--port",
          String(port),
          "--no-access-log",
        ],
        { cwd: root, env },
      );
      child.stdout.on("data", (chunk) => {
        logs += chunk;
      });
      child.stderr.on("data", (chunk) => {
        logs += chunk;
      });
      processes.push(child);
    }
    const owner = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Origin: baseURL },
    });
    contexts.push(owner);
    await expect
      .poll(
        async () => {
          if (processes.some((child) => child.exitCode !== null))
            throw new Error(logs);
          try {
            return (await owner.get("/api/ready")).status();
          } catch {
            return 0;
          }
        },
        { timeout: 15000 },
      )
      .toBe(200);
    const password = "Isolated-test-password-123!";
    const setup = await owner.post("/api/auth/setup", {
      data: { name: "Admin kiểm thử", email: "admin@example.com", password },
    });
    expect(setup.status()).toBe(200);
    const csrf = (await setup.json()).csrf;
    expect(
      (
        await owner.patch("/api/admin/config", {
          headers: { "X-CSRF-Token": csrf },
          data: { config: { ttsEnabled: false, ttsEngine: "off" } },
        })
      ).status(),
    ).toBe(200);
    const member = await playwright.request.newContext({
      baseURL,
      extraHTTPHeaders: { Origin: baseURL },
    });
    contexts.push(member);
    expect(
      (
        await member.post("/api/auth/register", {
          data: {
            name: "Người dùng kiểm thử",
            email: "member@example.com",
            password,
          },
        })
      ).status(),
    ).toBe(200);
    const adminContext = await browser.newContext({
      storageState: await owner.storageState(),
    });
    const memberContext = await browser.newContext({
      storageState: await member.storageState(),
    });
    contexts.push(adminContext, memberContext);
    const adminPage = await adminContext.newPage();
    const userPage = await memberContext.newPage();
    const errors = [];
    for (const page of [adminPage, userPage])
      page.on("pageerror", (error) => errors.push(error.message));

    await adminPage.goto(baseURL + "/admin?section=figures");
    await adminPage
      .getByRole("button", { name: "Thêm nhân vật", exact: true })
      .click();
    const editor = adminPage.getByRole("dialog", {
      name: "Thêm nhân vật",
      exact: true,
    });
    await editor
      .getByLabel("Tên nhân vật", { exact: true })
      .fill("Nhân vật do admin tạo");
    await editor
      .getByLabel("Thời kỳ", { exact: true })
      .fill("Danh mục kiểm thử");
    await editor
      .getByLabel("Hướng dẫn cách trả lời")
      .fill("Giải thích ngắn gọn cho học sinh.");
    await editor
      .getByRole("button", { name: "Lưu nhân vật", exact: true })
      .click();
    await expect(editor).not.toBeVisible();
    await userPage.goto(baseURL + "/app");
    await expect(
      userPage.getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ }),
    ).toBeVisible();
    await expect(
      userPage.getByRole("button", { name: /Nhân vật do admin tạo/ }),
    ).toHaveCount(0);

    await adminPage
      .getByRole("button", {
        name: "Hiển thị Nhân vật do admin tạo",
        exact: true,
      })
      .click();
    await expect(
      adminPage.getByRole("button", {
        name: "Ẩn Nhân vật do admin tạo",
        exact: true,
      }),
    ).toBeVisible();
    await userPage.evaluate(() => window.dispatchEvent(new Event("focus")));
    await userPage
      .getByRole("button", { name: /Nhân vật do admin tạo Danh mục kiểm thử/ })
      .click();
    const input = userPage.getByRole("textbox", {
      name: "Tin nhắn cho Nhân vật do admin tạo",
      exact: true,
    });
    await input.fill("Xin chào");
    await userPage
      .getByRole("button", { name: "Gửi tin nhắn", exact: true })
      .click();
    await expect(userPage.locator(".message.assistant .bubble")).toHaveText(
      "Xin chao tu fixture.",
    );
    await expect(
      userPage.locator(".message.assistant .message-author"),
    ).toHaveText("Nhân vật do admin tạo");
    await userPage.reload();
    await expect(input).toBeVisible();
    await expect(userPage.locator(".message.assistant .bubble")).toHaveText(
      "Xin chao tu fixture.",
    );
    await expect(userPage.locator("#chat-character")).toHaveCount(0);

    await adminPage
      .getByRole("button", { name: "Sửa Nhân vật do admin tạo", exact: true })
      .click();
    await adminPage
      .getByRole("dialog")
      .getByLabel("Tên nhân vật", { exact: true })
      .fill("Nhân vật đã cập nhật");
    await adminPage
      .getByRole("dialog")
      .getByRole("button", { name: "Lưu nhân vật", exact: true })
      .click();
    await userPage.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(
      userPage.getByRole("textbox", {
        name: "Tin nhắn cho Nhân vật đã cập nhật",
        exact: true,
      }),
    ).toBeVisible();
    await adminPage
      .getByRole("button", {
        name: "Gắn 3D cho Nhân vật đã cập nhật",
        exact: true,
      })
      .click();
    const modelEditor = adminPage.getByRole("dialog", {
      name: "Sửa nhân vật",
      exact: true,
    });
    await expect(
      modelEditor.getByLabel("Mô hình 3D", { exact: true }),
    ).toBeVisible();
    await modelEditor.getByLabel("Tải file 3D", { exact: true }).setInputFiles({
      name: "bad.glb",
      mimeType: "model/gltf-binary",
      buffer: Buffer.from("invalid"),
    });
    await expect(modelEditor.getByRole("alert")).toContainText("GLB 2.0");
    await expect(
      modelEditor.getByRole("button", { name: "Lưu nhân vật", exact: true }),
    ).toBeEnabled();
    const bytes = triangleGlb();
    const uploadResponse = adminPage.waitForResponse(
      (response) =>
        response.url().includes("/api/admin/characters?") &&
        response.request().method() === "POST" &&
        response.status() === 201,
    );
    await modelEditor.getByLabel("Tải file 3D", { exact: true }).setInputFiles({
      name: "triangle.glb",
      mimeType: "model/gltf-binary",
      buffer: bytes,
    });
    const uploaded = await (await uploadResponse).json();
    await expect(
      modelEditor.getByLabel("Mô hình 3D", { exact: true }),
    ).toHaveValue(uploaded.id);
    await modelEditor
      .getByRole("button", { name: "Lưu nhân vật", exact: true })
      .click();
    await expect(modelEditor).not.toBeVisible();
    await adminPage.reload();
    await adminPage
      .getByRole("button", {
        name: "Đổi 3D cho Nhân vật đã cập nhật",
        exact: true,
      })
      .click();
    await expect(
      adminPage.getByRole("dialog").getByLabel("Mô hình 3D", { exact: true }),
    ).toHaveValue(uploaded.id);
    await adminPage
      .getByRole("button", { name: "Đóng chỉnh sửa nhân vật", exact: true })
      .click();
    const modelResponse = userPage.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === uploaded.url &&
        response.status() === 200,
    );
    await userPage.evaluate(() => window.dispatchEvent(new Event("focus")));
    expect(await (await modelResponse).body()).toEqual(bytes);
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    await expect(userPage.locator("#chat-character .loading")).toBeHidden();
    await expect(
      userPage.locator("#chat-character .character-error"),
    ).toHaveCount(0);
    await userPage.screenshot({
      path: testInfo.outputPath("assigned-3d.png"),
      animations: "disabled",
    });
    await expect(
      userPage.getByRole("button", { name: "Đóng nhân vật 3D", exact: true }),
    ).toHaveCount(0);
    let finishModel;
    let pendingModelRequests = 0;
    const pendingModel = new Promise((resolve) => {
      finishModel = resolve;
    });
    const modelRoute = `**${uploaded.url}`;
    await userPage.route(modelRoute, async (route) => {
      pendingModelRequests++;
      await pendingModel;
      await route.continue();
    });
    await userPage.reload();
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    await expect(userPage.locator("#chat-character .loading")).toBeVisible();
    const loadingCanvas = await userPage
      .locator("#chat-character canvas")
      .elementHandle();
    await userPage.getByTitle("Hồ sơ", { exact: true }).click();
    await expect(userPage.locator("#chat-character")).toBeHidden();
    finishModel();
    await expect(userPage.locator("#chat-character .loading")).toHaveAttribute(
      "hidden",
      "",
    );
    await userPage
      .getByRole("button", { name: "Trò chuyện", exact: true })
      .click();
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    expect(
      await loadingCanvas.evaluate(
        (canvas) => canvas === document.querySelector("#chat-character canvas"),
      ),
    ).toBe(true);
    expect(pendingModelRequests).toBe(1);
    await userPage.unroute(modelRoute);
    for (const [width, height] of [
      [375, 667],
      [390, 844],
      [768, 844],
      [1280, 844],
    ]) {
      await userPage.setViewportSize({ width, height });
      await expect(userPage.locator("#chat-character canvas")).toBeInViewport({
        ratio: 1,
      });
      await expect(
        userPage.getByRole("button", { name: "Gửi tin nhắn", exact: true }),
      ).toBeInViewport({ ratio: 1 });
      expect(
        await userPage.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      if (width === 390)
        await userPage.screenshot({
          path: testInfo.outputPath("always-visible-3d-mobile.png"),
          animations: "disabled",
        });
    }
    const retainedCanvas = await userPage
      .locator("#chat-character canvas")
      .elementHandle();
    let repeatModelRequests = 0;
    const countModelRequest = (request) => {
      if (new URL(request.url()).pathname === uploaded.url)
        repeatModelRequests++;
    };
    userPage.on("request", countModelRequest);
    await userPage.getByTitle("Hồ sơ", { exact: true }).click();
    await expect(userPage.locator("#chat-character")).toBeHidden();
    expect(await retainedCanvas.evaluate((canvas) => canvas.isConnected)).toBe(
      true,
    );
    await userPage.clock.install();
    await userPage.clock.fastForward(125000);
    await userPage
      .getByRole("button", { name: "Trò chuyện", exact: true })
      .click();
    await expect(userPage.locator("#chat-character .loading")).toBeHidden();
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    expect(
      await retainedCanvas.evaluate(
        (canvas) => canvas === document.querySelector("#chat-character canvas"),
      ),
    ).toBe(true);
    expect(repeatModelRequests).toBe(0);
    await adminPage
      .getByRole("button", { name: "Gắn 3D cho Trần Hưng Đạo", exact: true })
      .click();
    await adminPage
      .getByRole("dialog")
      .getByLabel("Mô hình 3D", { exact: true })
      .selectOption(uploaded.id);
    await adminPage
      .getByRole("dialog")
      .getByRole("button", { name: "Lưu nhân vật", exact: true })
      .click();
    await expect(
      adminPage.getByRole("button", {
        name: "Đổi 3D cho Trần Hưng Đạo",
        exact: true,
      }),
    ).toBeVisible();
    await adminPage.setViewportSize({ width: 390, height: 844 });
    expect(
      await adminPage.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await adminPage.screenshot({
      path: testInfo.outputPath("admin-figures-mobile.png"),
      animations: "disabled",
    });

    await adminPage
      .getByRole("button", { name: "Ẩn Nhân vật đã cập nhật", exact: true })
      .click();
    await expect(
      adminPage.getByRole("button", {
        name: "Hiển thị Nhân vật đã cập nhật",
        exact: true,
      }),
    ).toBeVisible();
    await userPage.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(
      userPage.getByText("Nhân vật này đang tạm ẩn.", { exact: false }),
    ).toBeVisible();
    await expect(userPage.locator(".composer")).toHaveCount(0);
    await expect(userPage.locator("#chat-character")).toBeHidden();
    await expect(userPage.locator(".message.assistant .bubble")).toHaveText(
      "Xin chao tu fixture.",
    );
    await userPage
      .getByRole("button", { name: "Đổi nhân vật", exact: true })
      .click();
    await expect(
      userPage
        .getByRole("dialog")
        .getByRole("button", { name: /Nhân vật đã cập nhật/ }),
    ).toHaveCount(0);
    await userPage
      .getByRole("dialog")
      .getByRole("button", { name: /Quang Trung Tây Sơn/ })
      .click();
    await expect(
      userPage.getByRole("textbox", {
        name: "Tin nhắn cho Quang Trung",
        exact: true,
      }),
    ).toBeVisible();
    await expect(userPage.locator("#chat-character")).toBeHidden();
    await userPage
      .getByRole("button", { name: "Đổi nhân vật", exact: true })
      .click();
    await userPage
      .getByRole("dialog")
      .getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ })
      .click();
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    await expect(userPage.locator("#chat-character .loading")).toBeHidden();
    await expect(
      userPage.locator("#chat-character #avatarState"),
    ).toContainText("Trần Hưng Đạo");
    expect(
      await retainedCanvas.evaluate(
        (canvas) => canvas === document.querySelector("#chat-character canvas"),
      ),
    ).toBe(true);
    expect(repeatModelRequests).toBe(0);
    userPage.off("request", countModelRequest);
    await adminPage
      .getByRole("button", { name: "Đổi 3D cho Trần Hưng Đạo", exact: true })
      .click();
    const compressedEditor = adminPage.getByRole("dialog");
    const compressedUpload = adminPage.waitForResponse(
      (response) =>
        response.url().includes("/api/admin/characters?") &&
        response.request().method() === "POST" &&
        response.status() === 201,
    );
    const originalTextured = Buffer.from(await texturedFixture());
    await compressedEditor
      .getByLabel("Tải file 3D", { exact: true })
      .setInputFiles({
        name: "textured-face.glb",
        mimeType: "model/gltf-binary",
        buffer: originalTextured,
      });
    const pendingCompressed = await (await compressedUpload).json();
    await expect(
      compressedEditor.getByText("Đã chọn mô hình vừa tải.", { exact: false }),
    ).toBeVisible();
    await expect(
      compressedEditor.getByText("Bộ nhớ GPU ước tính:", { exact: false }),
    ).toBeVisible();
    const readyCompressed = await (
      await owner.get("/api/admin/characters/" + pendingCompressed.id)
    ).json();
    expect(readyCompressed.optimization.status).toBe("ready");
    expect(readyCompressed.bytes).toBeLessThan(originalTextured.byteLength);
    expect(
      await (
        await owner.get(`/api/characters/${readyCompressed.id}/model`)
      ).body(),
    ).toEqual(originalTextured);
    await compressedEditor
      .getByRole("button", { name: "Lưu nhân vật", exact: true })
      .click();
    await expect(compressedEditor).not.toBeVisible();
    await userPage.evaluate(() => window.dispatchEvent(new Event("focus")));
    await expect(userPage.locator("#chat-character canvas")).toBeVisible();
    await expect(
      userPage.locator("#chat-character .character-error"),
    ).toHaveCount(0);
    await expect
      .poll(
        async () =>
          await userPage.locator("#chat-character #mouthLabel").textContent(),
      )
      .toBe("Khẩu hình sẵn sàng");
    await expect(userPage.locator("#chat-character .loading")).toBeHidden();
    await userPage.screenshot({
      path: testInfo.outputPath("optimized-ktx2-model.png"),
    });
    await userPage.screenshot({ path: testInfo.outputPath("user-chat.png") });
    expect(errors).toEqual([]);
  } finally {
    for (const context of contexts.reverse()) {
      if (typeof context.close === "function") await context.close();
      else await context.dispose();
    }
    for (const child of processes) {
      if (child.exitCode === null) {
        child.kill("SIGTERM");
        await Promise.race([
          new Promise((resolve) => child.once("exit", resolve)),
          new Promise((resolve) => setTimeout(resolve, 5000)),
        ]);
        if (child.exitCode === null) child.kill("SIGKILL");
      }
    }
    writeFileSync(testInfo.outputPath("services.log"), logs);
    rmSync(temporary, { recursive: true, force: true });
  }
});
