import { test, expect } from "@playwright/test";

const config = {
  appName: "Historical Characters",
  welcome: "Đặt câu hỏi để cùng tìm hiểu.",
  chatModel: "openrouter/free",
  ttsModel: "voice:free",
  ttsVoice: "",
  ttsEnabled: false,
  ttsEngine: "off",
  ready: true,
  freeOnly: true,
  maxTokens: 700,
  dailyQuota: 60,
  systemPrompt: "Trợ lý kiểm thử",
  registrationOpen: false,
};
const me = {
  user: { id: "preview-user", name: "Người thử", role: "admin", quota: 60 },
  config,
  csrf: "test-only",
  used: 0,
};
const figures = [
  {
    id: "tran-hung-dao",
    name: "Trần Hưng Đạo",
    period: "Nhà Trần",
    published: true,
    model: null,
  },
  {
    id: "trung-trac",
    name: "Trưng Trắc",
    period: "Hai Bà Trưng",
    published: true,
    model: null,
  },
  {
    id: "quang-trung",
    name: "Quang Trung",
    period: "Tây Sơn",
    published: true,
    model: null,
  },
];

async function mock(page, overrides = {}) {
  let conv = {
    id: "preview-conversation",
    title: "Cuộc trò chuyện mới",
    deleted_at: null,
  };
  await page.route("**/api/**", async (route) => {
    const request = route.request(),
      path = new URL(request.url()).pathname;
    if (overrides[path]) return overrides[path](route);
    let data;
    if (path === "/api/auth/status")
      data = {
        mode: "password",
        setupRequired: false,
        registrationOpen: false,
      };
    else if (path === "/api/me") data = me;
    else if (path === "/api/figures") data = { items: figures };
    else if (path === "/api/conversations") {
      if (request.method() === "POST") {
        const id = request.postDataJSON().figureId || null;
        conv = {
          ...conv,
          figure_id: id,
          figure: figures.find((figure) => figure.id === id),
        };
      }
      data =
        request.method() === "POST"
          ? { conversation: conv }
          : { items: [], hasMore: false };
    } else if (path === "/api/conversations/" + conv.id)
      data = {
        conversation: conv,
        messages: [],
        hasMore: false,
        inFlight: false,
      };
    else if (path === "/api/admin/documents" || path === "/api/admin/reports")
      data = { items: [] };
    else if (path === "/api/admin/config")
      data = {
        config,
        keyConfigured: true,
        keySource: "environment",
        mode: "password",
      };
    else if (path === "/api/admin/models") data = { items: [] };
    else if (path === "/api/admin/overview")
      data = {
        stats: {
          users: 1,
          activeUsers: 1,
          conversations: 0,
          messages: 0,
          requestsToday: 0,
          errorsToday: 0,
        },
        daily: [],
        recent: [],
        ready: true,
      };
    else
      return route.fulfill({
        status: 404,
        json: { error: "Unexpected test API" },
      });
    return route.fulfill({ json: data });
  });
}

test("sign-in and chat fit five viewport sizes without loading 3D", async ({
  page,
}) => {
  await mock(page);
  let models = 0;
  page.on("request", (request) => {
    if (request.url().includes(".glb")) models++;
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [375, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/login");
    await expect(
      page.getByRole("heading", {
        name: "Chào bạn, cùng học nhé!",
        exact: true,
      }),
    ).toBeVisible();
    await page.locator(".login-story .brand").focus();
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Email", { exact: true })).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.goto("/app");
    await expect(
      page.getByRole("heading", { name: "Cùng khám phá lịch sử Việt Nam" }),
    ).toBeVisible();
    await expect(
      page.locator(".welcome-message .figure-picker > button"),
    ).toHaveCount(3);
    await expect(page.locator(".composer")).toHaveCount(0);
    await page.getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ }).click();
    await expect(
      page.getByRole("textbox", { name: "Tin nhắn cho Trần Hưng Đạo" }),
    ).toBeVisible();
    await expect(page.locator("#chat-character")).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  }
  expect(models).toBe(0);
  expect(errors).toEqual([]);
});

test("failed send keeps draft and retry ID through reload", async ({
  page,
}) => {
  const ids = [];
  let attempt = 0;
  const user = {
    id: "saved-user",
    role: "user",
    content: "Câu hỏi thử nghiệm",
  };
  const answer = {
    id: "saved-answer",
    role: "assistant",
    content: "Câu trả lời kiểm thử",
    sources: [],
  };
  await mock(page, {
    "/api/conversations/preview-conversation/messages": async (route) => {
      ids.push(route.request().postDataJSON().requestId);
      attempt++;
      if (attempt === 1) return route.abort("failed");
      const sse = `event: meta\ndata: ${JSON.stringify({ userMessageId: user.id })}\n\nevent: delta\ndata: ${JSON.stringify({ text: answer.content })}\n\nevent: done\ndata: ${JSON.stringify({ message: answer, used: 1 })}\n\n`;
      return route.fulfill({ contentType: "text/event-stream", body: sse });
    },
  });
  await page.goto("/app");
  await page.getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ }).click();
  const input = page.getByRole("textbox", {
    name: "Tin nhắn cho Trần Hưng Đạo",
  });
  await input.fill(user.content);
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click();
  await expect(input).toHaveValue(user.content);
  await page.reload();
  await expect(input).toHaveValue(user.content);
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click();
  await expect(page.locator(".message.assistant .bubble")).toHaveText(
    answer.content,
  );
  await expect(input).toHaveValue("");
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
});

test("sources and content report are usable in a saved conversation", async ({
  page,
}) => {
  let reported;
  await mock(page, {
    "/api/conversations/preview-conversation": (route) =>
      route.fulfill({
        json: {
          conversation: {
            id: "preview-conversation",
            title: "Hỏi về nguồn",
            deleted_at: null,
          },
          messages: [
            {
              id: "answer-1",
              role: "assistant",
              content: "Một câu trả lời thử nghiệm.",
              sources: [
                {
                  id: "doc-1",
                  label: "D1",
                  title: "Tài liệu thử nghiệm",
                  author: "Nhóm thử nghiệm",
                  url: "https://example.com/document",
                },
              ],
            },
          ],
          hasMore: false,
        },
      }),
    "/api/messages/answer-1/reports": (route) => {
      reported = route.request().postDataJSON();
      return route.fulfill({ status: 201, json: { ok: true } });
    },
  });
  await page.goto("/app?conversation=preview-conversation");
  await page.getByText("Tài liệu để đối chiếu (1)").click();
  await expect(
    page.getByRole("link", { name: "[D1] Tài liệu thử nghiệm" }),
  ).toHaveAttribute("href", "https://example.com/document");
  await page
    .getByRole("button", { name: "Báo thông tin sai", exact: true })
    .click();
  await page
    .getByLabel("Chi tiết cần kiểm tra")
    .fill("Nguồn này cần được kiểm tra thêm.");
  await page.getByRole("button", { name: "Gửi báo cáo", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Báo thông tin sai" }),
  ).not.toBeVisible();
  expect(reported.reason).toContain("kiểm tra");
});

test("admin selects free or paid chat models, saves and reloads the selection", async ({
  page,
}, testInfo) => {
  let stored = { ...config };
  let submitted;
  await mock(page, {
    "/api/admin/models": (route) => {
      expect(
        new URL(route.request().url()).searchParams.get("include_paid"),
      ).toBe("true");
      return route.fulfill({
        json: {
          items: [
            {
              id: "test/chat:free",
              name: "Model chat miễn phí",
              output: ["text"],
              free: true,
            },
            {
              id: "openai/gpt-test",
              name: "GPT kiểm thử",
              output: ["text"],
              free: false,
            },
            {
              id: "test/voice",
              name: "Model chỉ đọc",
              output: ["speech"],
              free: false,
            },
          ],
        },
      });
    },
    "/api/admin/config": (route) => {
      if (route.request().method() === "PATCH") {
        submitted = route.request().postDataJSON();
        stored = { ...stored, ...submitted.config };
        return route.fulfill({ json: { ok: true } });
      }
      return route.fulfill({
        json: {
          config: stored,
          keyConfigured: true,
          keySource: "environment",
          mode: "password",
        },
      });
    },
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/admin?section=config");
  const picker = page.getByRole("combobox", {
    name: "Model chat",
    exact: true,
  });
  await expect(picker).toBeVisible();
  await expect(picker.locator("option")).toHaveCount(3);
  await expect(
    picker.locator('option[value="openai/gpt-test"]'),
  ).toBeDisabled();
  await picker.selectOption("test/chat:free");
  await page.getByRole("button", { name: "Lưu cấu hình", exact: true }).click();
  await expect.poll(() => submitted?.config.chatModel).toBe("test/chat:free");
  await page.reload();
  await expect(picker).toHaveValue("test/chat:free");
  await page
    .getByLabel("Chỉ cho phép model miễn phí", { exact: true })
    .uncheck();
  await expect(picker.locator('option[value="openai/gpt-test"]')).toBeEnabled();
  await picker.selectOption("openai/gpt-test");
  await page.getByRole("button", { name: "Lưu cấu hình", exact: true }).click();
  await expect.poll(() => submitted?.config.chatModel).toBe("openai/gpt-test");
  expect(submitted.config.freeOnly).toBe(false);
  await page.reload();
  await expect(picker).toHaveValue("openai/gpt-test");
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(picker).toBeInViewport({ ratio: 1 });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: testInfo.outputPath(`model-picker-${width}.png`),
      animations: "disabled",
    });
  }
  await page.getByLabel("Chỉ cho phép model miễn phí", { exact: true }).check();
  await expect(picker).toHaveValue("openrouter/free");
});

test("admin creates a draft without implicitly approving it", async ({
  page,
}) => {
  let submitted;
  await mock(page, {
    "/api/admin/documents": (route) => {
      if (route.request().method() === "POST") {
        submitted = route.request().postDataJSON();
        return route.fulfill({
          status: 201,
          json: { document: { id: "test-doc", ...submitted } },
        });
      }
      return route.fulfill({ json: { items: [] } });
    },
  });
  await page.goto("/admin?section=documents");
  await page
    .getByRole("button", { name: "Thêm tài liệu", exact: true })
    .click();
  await page.getByLabel("Tiêu đề", { exact: true }).fill("Tài liệu thử nghiệm");
  await page.getByLabel("Chủ đề", { exact: true }).fill("Chủ đề kiểm tra");
  await page.getByLabel("Tác giả / Cơ quan xuất bản").fill("Nhóm kiểm tra");
  await page
    .getByLabel("Đường dẫn nguồn HTTPS")
    .fill("https://example.com/doc");
  await page
    .getByLabel("Nội dung tham khảo")
    .fill("Nội dung dành cho kiểm thử, chưa được duyệt.");
  await page.getByRole("button", { name: "Lưu tài liệu", exact: true }).click();
  await expect(page.locator(".document-editor")).toHaveCount(0);
  expect(submitted.status).toBe("draft");
});

test("suggested sources import as drafts only", async ({ page }) => {
  const submitted = [];
  await mock(page, {
    "/api/admin/documents": (route) => {
      if (route.request().method() === "POST") {
        const item = route.request().postDataJSON();
        submitted.push(item);
        return route.fulfill({
          status: 201,
          json: { document: { id: "draft-" + submitted.length, ...item } },
        });
      }
      return route.fulfill({
        json: {
          items: submitted.map((item, index) => ({
            ...item,
            id: "draft-" + index,
            updated_at: 0,
          })),
        },
      });
    },
  });
  await page.goto("/admin?section=documents");
  await page
    .getByRole("button", { name: "Nhập bản nháp gợi ý", exact: true })
    .click();
  await expect(page.locator(".document-row")).toHaveCount(3);
  expect(submitted.every((item) => item.status === "draft")).toBe(true);
});

test("permanent deletion needs a second explicit confirmation", async ({
  page,
}) => {
  let deleted = false;
  await mock(page, {
    "/api/conversations/preview-conversation": (route) =>
      route.fulfill({
        json: {
          conversation: {
            id: "preview-conversation",
            title: "Hội thoại đã lưu trữ",
            deleted_at: 1,
          },
          messages: [],
          hasMore: false,
        },
      }),
    "/api/conversations/preview-conversation/permanent": (route) => {
      deleted = true;
      return route.fulfill({ json: { ok: true } });
    },
  });
  await page.goto("/app?view=archived&conversation=preview-conversation");
  await page
    .getByRole("button", { name: "Xóa vĩnh viễn", exact: true })
    .click();
  expect(deleted).toBe(false);
  const dialog = page.getByRole("dialog", { name: "Xóa vĩnh viễn hội thoại?" });
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Hủy", exact: true }).click();
  expect(deleted).toBe(false);
  await page
    .getByRole("button", { name: "Xóa vĩnh viễn", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Xóa vĩnh viễn", exact: true })
    .click();
  await expect(dialog).not.toBeVisible();
  expect(deleted).toBe(true);
});

test("choosing a figure opens a quiet composer and keeps the draft when changing selection", async ({
  page,
}) => {
  let writes = 0;
  await mock(page, {
    "/api/conversations": (route) => {
      if (route.request().method() === "POST") writes++;
      return route.fulfill({ json: { items: [], hasMore: false } });
    },
  });
  await page.goto("/app");
  await page.getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ }).click();
  const input = page.getByRole("textbox", {
    name: "Tin nhắn cho Trần Hưng Đạo",
  });
  await expect(input).toHaveValue("");
  expect(writes).toBe(0);
  await input.fill("Bản nháp đang viết dở");
  await page.getByRole("button", { name: "Đổi nhân vật", exact: true }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Quang Trung Tây Sơn/ })
    .click();
  const updatedInput = page.getByRole("textbox", {
    name: "Tin nhắn cho Quang Trung",
  });
  await expect(updatedInput).toHaveValue("Bản nháp đang viết dở");
  expect(writes).toBe(0);
  await page.getByRole("button", { name: "Mở menu" }).click();
  await expect(
    page.getByRole("button", { name: "Chọn nhân vật khác" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Mở menu" })).toBeFocused();
  await expect(updatedInput).toHaveValue("Bản nháp đang viết dở");
});

test("voice input prepares a message for the selected figure and waits for send", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.SpeechRecognition = class {
      start() {
        this.onstart?.();
        this.onresult?.({ results: [[{ transcript: "Xin chào ngài" }]] });
      }
      stop() {
        this.onend?.();
      }
      abort() {
        this.onend?.();
      }
    };
  });
  let createdFigure;
  let sent;
  await mock(page, {
    "/api/conversations": (route) => {
      if (route.request().method() !== "POST")
        return route.fulfill({ json: { items: [], hasMore: false } });
      createdFigure = route.request().postDataJSON().figureId;
      return route.fulfill({
        status: 201,
        json: {
          conversation: {
            id: "voice-chat",
            title: "Cuộc trò chuyện mới",
            figure_id: createdFigure,
            deleted_at: null,
          },
        },
      });
    },
    "/api/conversations/voice-chat/messages": (route) => {
      sent = route.request().postDataJSON().content;
      const answer = {
        id: "voice-answer",
        role: "assistant",
        content: "Chào bạn.",
      };
      return route.fulfill({
        contentType: "text/event-stream",
        body: `event: delta\ndata: {"text":"Chào bạn."}\n\nevent: done\ndata: ${JSON.stringify({ message: answer })}\n\n`,
      });
    },
  });
  await page.goto("/app");
  await page.getByRole("button", { name: /Trần Hưng Đạo Nhà Trần/ }).click();
  await page.getByRole("button", { name: "Nhập bằng giọng nói" }).click();
  await expect(
    page.getByRole("textbox", { name: "Tin nhắn cho Trần Hưng Đạo" }),
  ).toHaveValue("Xin chào ngài");
  expect(createdFigure).toBeUndefined();
  expect(sent).toBeUndefined();
  await page.getByRole("button", { name: "Gửi tin nhắn", exact: true }).click();
  await expect(page.locator(".message.assistant .bubble")).toHaveText(
    "Chào bạn.",
  );
  expect(createdFigure).toBe("tran-hung-dao");
  expect(sent).toBe("Xin chào ngài");
  await expect(
    page.getByRole("button", { name: "Nhập bằng giọng nói" }),
  ).toHaveAttribute("aria-pressed", "false");
});
