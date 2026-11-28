import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import { JSDOM, VirtualConsole } from "jsdom";
import { build } from "esbuild";
import { DEFAULT_CONFIG } from "./fixtures/config.js";

const rootPath = fileURLToPath(new URL("../", import.meta.url));
const errors = [];
const virtualConsole = new VirtualConsole();
virtualConsole.on("jsdomError", (error) => {
  if (
    !/navigation.*not implemented|Not implemented: navigation/i.test(
      error.message,
    )
  )
    errors.push(error);
});
const dom = new JSDOM("<!doctype html><html><body></body></html>", {
  url: "http://localhost/app",
  pretendToBeVisual: true,
  virtualConsole,
});
for (const key of [
  "window",
  "document",
  "navigator",
  "location",
  "history",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLSelectElement",
  "FormData",
  "Event",
  "MouseEvent",
  "KeyboardEvent",
]) {
  Object.defineProperty(globalThis, key, {
    value: dom.window[key],
    configurable: true,
    writable: true,
  });
}
globalThis.IS_REACT_ACT_ENVIRONMENT = true;
dom.window.HTMLElement.prototype.scrollIntoView = function () {};
dom.window.HTMLDialogElement.prototype.showModal = function () {
  this.setAttribute("open", "");
};
dom.window.HTMLDialogElement.prototype.close = function () {
  this.removeAttribute("open");
};
dom.window.speechSynthesis = { cancel() {}, getVoices: () => [], speak() {} };
Object.defineProperty(dom.window.navigator, "clipboard", {
  value: { async writeText() {} },
});

mkdirSync(path.join(rootPath, ".runtime"), { recursive: true });
const bundle = path.join(rootPath, ".runtime/ui-test-components.mjs");
await build({
  absWorkingDir: rootPath,
  entryPoints: ["tests/ui-entry.jsx"],
  outfile: bundle,
  bundle: true,
  platform: "node",
  format: "esm",
  packages: "external",
  jsx: "automatic",
  logLevel: "silent",
});
const React = await import("react");
const { act } = React;
const { createRoot } = await import("react-dom/client");
const components = await import(pathToFileURL(bundle).href);
after(() => dom.window.close());

const me = {
  user: { id: "owner", name: "Admin", role: "admin", quota: 60 },
  csrf: "csrf-test",
  mode: "password",
  used: 0,
  config: { ...DEFAULT_CONFIG, ready: true, ttsEnabled: false },
};
const payloads = {
  overview: {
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
  },
  config: {
    config: { ...DEFAULT_CONFIG },
    keyConfigured: true,
    keySource: "database",
    mode: "password",
  },
  users: {
    items: [{ ...me.user, email: "admin@example.com", status: "active" }],
    ownerId: "owner",
  },
  conversations: { items: [], hasMore: false },
  audit: { items: [], hasMore: false },
  voices: { items: [], freeOnly: true, ttsEnabled: true },
  models: { items: [] },
};
function apiStub(overrides = {}) {
  return async (url, options = {}) => {
    const key = String(url).replace("/api/", "").split("?")[0];
    if (overrides[key]) return overrides[key](options);
    if (key === "figures") return Response.json({ items: [] });
    if (key.startsWith("admin/"))
      return Response.json(payloads[key.slice(6)] || { ok: true });
    throw Error("Unexpected UI test request: " + key);
  };
}
async function mount(t, name, props, fetcher = apiStub()) {
  errors.length = 0;
  document.body.innerHTML = '<div id="test-root"></div>';
  globalThis.fetch = fetcher;
  const root = createRoot(document.getElementById("test-root"), {
    onUncaughtError: (error) => errors.push(error),
    onRecoverableError: (error) => errors.push(error),
  });
  const render = async (values) =>
    act(async () => root.render(React.createElement(components[name], values)));
  await render(props);
  t.after(async () => {
    await act(async () => root.unmount());
    assert.equal(errors.length, 0, errors.map((e) => e.stack).join("\n"));
  });
  return render;
}
async function until(condition) {
  const started = Date.now();
  while (Date.now() - started < 3000) {
    if (condition()) return;
    await act(async () => new Promise((resolve) => setTimeout(resolve, 15)));
  }
  assert(condition(), "UI did not settle");
}
const button = (label) =>
  Array.from(document.querySelectorAll("button")).find(
    (element) => element.textContent.trim() === label,
  );
async function click(element) {
  assert(element);
  await act(async () =>
    element.dispatchEvent(new MouseEvent("click", { bubbles: true })),
  );
}
async function fill(selector, value) {
  const element = document.querySelector(selector);
  const prototype =
    element.tagName === "TEXTAREA"
      ? HTMLTextAreaElement.prototype
      : element.tagName === "SELECT"
        ? HTMLSelectElement.prototype
        : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(prototype, "value").set.call(element, value);
  await act(async () => {
    element.dispatchEvent(new Event("input", { bubbles: true }));
    element.dispatchEvent(new Event("change", { bubbles: true }));
  });
}
async function submit(form) {
  await act(async () =>
    form.dispatchEvent(
      new dom.window.SubmitEvent("submit", { bubbles: true, cancelable: true }),
    ),
  );
}

test("All admin views switch safely and the config form receives its own model", async (t) => {
  const props = { me, notify() {}, onNavigate() {}, refreshMe: async () => me };
  const render = await mount(t, "Admin", { ...props, tab: "overview" });
  await until(() => document.querySelector(".stats-grid"));
  for (const tab of [
    "config",
    "voices",
    "users",
    "conversations",
    "audit",
    "overview",
    "config",
  ]) {
    await render({ ...props, tab });
    await until(() => !document.querySelector(".dashboard .spin"));
    if (tab === "config")
      assert.equal(
        document.querySelector('select[name="chatModel"]').value,
        DEFAULT_CONFIG.chatModel,
      );
  }
});

test("Admin voice library saves, edits and deletes unused voices while protecting assigned ones", async (t) => {
  const shared = {
    id: "shared",
    name: "Grand Epic",
    description: "Giọng sử thi",
    accent: "unknown",
    engine: "local",
    model: "local/vieneu-v3-turbo:free",
    voice: "grand-epic-recreated",
    instructions: "",
    sourceUrl: "",
    enabled: true,
    free: true,
    figures: [{ id: "tran-hung-dao", name: "Trần Hưng Đạo" }],
  };
  let voices = [shared];
  const mutations = [];
  const fetcher = async (url, options = {}) => {
    const key = String(url).replace("/api/", "").split("?")[0];
    if (key === "admin/voices" && !options.method)
      return Response.json({ items: voices, freeOnly: true, ttsEnabled: true });
    if (key.startsWith("admin/voices")) {
      const value = JSON.parse(options.body);
      mutations.push({ method: options.method, value });
      if (options.method === "POST")
        voices = [
          ...voices,
          { ...value, id: "new-voice", free: true, figures: [] },
        ];
      if (options.method === "PUT")
        voices = voices.map((voice) =>
          voice.id === "new-voice" ? { ...voice, ...value } : voice,
        );
      if (options.method === "DELETE")
        voices = voices.filter((voice) => voice.id !== "new-voice");
      return Response.json({ ok: true });
    }
    return apiStub()(url, options);
  };
  await mount(
    t,
    "Admin",
    { tab: "voices", me, notify() {}, refreshMe: async () => me },
    fetcher,
  );
  await until(() => document.querySelector(".voice-library-card"));
  assert(document.querySelector('[aria-label="Xóa Grand Epic"]').disabled);
  await click(button("Thêm giọng đọc"));
  await fill(
    'dialog.voice-editor input[placeholder="Ví dụ: Giọng nam Bắc — uy nghi"]',
    "Giọng nam đã lưu",
  );
  await fill(
    'dialog.voice-editor input[placeholder="Mã giọng từ nhà cung cấp"]',
    "vietnamese-male",
  );
  await submit(document.querySelector("dialog.voice-editor form"));
  await until(
    () => document.querySelectorAll(".voice-library-card").length === 2,
  );
  assert.equal(mutations[0].value.voice, "vietnamese-male");
  await click(document.querySelector('[aria-label="Sửa Giọng nam đã lưu"]'));
  await fill(
    'dialog.voice-editor input[placeholder="Ví dụ: Giọng nam Bắc — uy nghi"]',
    "Giọng nam đổi tên",
  );
  await submit(document.querySelector("dialog.voice-editor form"));
  await until(() =>
    document.querySelector('[aria-label="Xóa Giọng nam đổi tên"]'),
  );
  await click(document.querySelector('[aria-label="Xóa Giọng nam đổi tên"]'));
  assert.equal(mutations.filter((item) => item.method === "DELETE").length, 0);
  await click(button("Xóa giọng"));
  await until(
    () => document.querySelectorAll(".voice-library-card").length === 1,
  );
  assert.equal(mutations.filter((item) => item.method === "DELETE").length, 1);
});

test("Character editor assigns a saved voice and preserves the character identity", async (t) => {
  const voice = {
    id: "saved-voice",
    name: "Giọng đã lưu",
    description: "Giọng nam Bắc",
    enabled: true,
  };
  const figure = {
    id: "tran-hung-dao",
    name: "Trần Hưng Đạo",
    period: "Nhà Trần",
    description: "Nhân vật lịch sử",
    systemPrompt: "Trả lời tiếng Việt.",
    published: true,
    model: null,
    modelId: null,
    voiceProfileId: null,
    ttsVoice: "",
    ttsModel: "",
    ttsInstructions: "",
  };
  let saved;
  await mount(
    t,
    "Admin",
    {
      tab: "figures",
      me,
      notify() {},
      onNavigate() {},
      refreshMe: async () => me,
    },
    apiStub({
      "admin/figures": () =>
        Response.json({ items: [figure], models: [], voices: [voice] }),
      "admin/characters": () => Response.json({ items: [] }),
      "admin/figures/tran-hung-dao": (options) => {
        saved = JSON.parse(options.body);
        return Response.json({ ok: true });
      },
    }),
  );
  await until(() => document.querySelector('[aria-label="Sửa Trần Hưng Đạo"]'));
  await click(document.querySelector('[aria-label="Sửa Trần Hưng Đạo"]'));
  const select = Array.from(document.querySelectorAll("dialog select")).find(
    (element) =>
      Array.from(element.options).some(
        (option) => option.value === "saved-voice",
      ),
  );
  Object.getOwnPropertyDescriptor(
    HTMLSelectElement.prototype,
    "value",
  ).set.call(select, "saved-voice");
  await act(async () =>
    select.dispatchEvent(new Event("change", { bubbles: true })),
  );
  await submit(document.querySelector(".figure-editor form"));
  await until(() => saved);
  assert.equal(saved.voiceProfileId, "saved-voice");
  assert.equal(saved.name, "Trần Hưng Đạo");
  assert.equal(saved.modelId, null);
});

test("Admin voice preview uses the saved profile and can stop an in-flight generation", async (t) => {
  const original = globalThis.AudioContext;
  globalThis.AudioContext = class {
    state = "running";
    async resume() {}
    async close() {
      this.state = "closed";
    }
  };
  t.after(() => {
    if (original) globalThis.AudioContext = original;
    else delete globalThis.AudioContext;
  });
  let request,
    aborted = false;
  const voice = {
    id: "grand-epic-local",
    name: "Grand Epic",
    description: "Sử thi",
    accent: "unknown",
    engine: "local",
    model: "local/vieneu-v3-turbo:free",
    voice: "grand-epic-recreated",
    enabled: true,
    free: true,
    figures: [],
  };
  const fetcher = apiStub({
    "admin/voices": () =>
      Response.json({ items: [voice], freeOnly: true, ttsEnabled: true }),
    "admin/voices/grand-epic-local/preview": (options) => {
      request = JSON.parse(options.body);
      return new Promise((resolve, reject) =>
        options.signal.addEventListener("abort", () => {
          aborted = true;
          const error = new Error("Stopped");
          error.name = "AbortError";
          reject(error);
        }),
      );
    },
  });
  await mount(
    t,
    "Admin",
    { tab: "voices", me, notify() {}, refreshMe: async () => me },
    fetcher,
  );
  await until(() => button("Nghe thử"));
  await click(button("Nghe thử"));
  await until(() => button("Dừng nghe"));
  assert(request.text.includes("Đại Việt"));
  await click(button("Dừng nghe"));
  assert(aborted);
  assert(button("Nghe thử"));
});

test("Admin loading errors can retry and account dialogs close with Escape", async (t) => {
  let fail = true;
  await mount(
    t,
    "Admin",
    { tab: "users", me, notify() {}, refreshMe: async () => me },
    apiStub({
      "admin/users": () =>
        Response.json(fail ? { error: "Mất kết nối" } : payloads.users, {
          status: fail ? 503 : 200,
        }),
    }),
  );
  await until(() => button("Thử lại"));
  fail = false;
  await click(button("Thử lại"));
  await until(() => document.querySelector("table"));
  await click(button("Thêm người dùng"));
  assert(document.querySelector('[role="dialog"]'));
  await act(async () =>
    document.dispatchEvent(
      new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
    ),
  );
  assert(!document.querySelector('[role="dialog"]'));
});

test("Login retry and password confirmation do not submit mismatched passwords", async (t) => {
  let fail = true,
    submissions = 0;
  await mount(
    t,
    "Login",
    {},
    apiStub({
      "auth/status": () =>
        Response.json(
          fail
            ? { error: "Tạm mất mạng" }
            : { mode: "password", setupRequired: true, registrationOpen: true },
          { status: fail ? 503 : 200 },
        ),
      "auth/setup": () => {
        submissions++;
        return Response.json({ ok: true });
      },
    }),
  );
  await until(() => button("Thử lại"));
  fail = false;
  await click(button("Thử lại"));
  await until(() => document.querySelector('input[name="confirm"]'));
  await fill('input[name="password"]', "Password-123456");
  await fill('input[name="confirm"]', "Other-123456");
  await submit(document.querySelector("form"));
  assert(
    document.querySelector('[role="alert"]').textContent.includes("chưa khớp"),
  );
  assert.equal(submissions, 0);
});

test("A question starter fills an editable draft without sending a request", async (t) => {
  const figure = {
    id: "student-figure",
    name: "Trần Hưng Đạo",
    period: "Nhà Trần",
    published: true,
    model: null,
  };
  let sent = 0;
  await mount(
    t,
    "Chat",
    {
      me,
      conversation: null,
      selectedFigureId: figure.id,
      archived: false,
      notify() {},
      onCreate() {},
      onRefresh() {},
      onArchived() {},
    },
    apiStub({
      figures: () => Response.json({ items: [figure] }),
      conversations: () => {
        sent++;
        throw Error("A starter must not send automatically");
      },
    }),
  );
  await until(() => !!document.querySelector(".question-starters button"));
  await click(
    [...document.querySelectorAll(".question-starters button")].find(
      (element) =>
        element.querySelector("strong").textContent === "Nghe chuyện ngày xưa",
    ),
  );
  const input = document.querySelector(".composer textarea");
  assert.equal(
    input.value,
    "Người hãy kể cho em một câu chuyện đáng nhớ trong cuộc đời mình.",
  );
  assert.equal(document.activeElement, input);
  assert.equal(sent, 0);
  await fill(".composer textarea", "Em muốn hỏi về một sự kiện trong sách.");
  assert.equal(input.value, "Em muốn hỏi về một sự kiện trong sách.");
  assert.equal(sent, 0);
});

test("Chat renders streamed Vietnamese and can unmount after voice stop", async (t) => {
  const story = { id: "story", title: "Câu chuyện", deleted_at: null };
  const answer = {
    id: "answer",
    role: "assistant",
    content: "Xin chào bạn!",
    created_at: Date.now(),
  };
  const sse = `event: meta\ndata: {"userMessageId":"sent"}\n\nevent: delta\ndata: {"text":"Xin chào bạn!"}\n\nevent: done\ndata: ${JSON.stringify({ message: answer })}\n\n`;
  await mount(
    t,
    "Chat",
    {
      me,
      conversation: story,
      archived: false,
      notify() {},
      onRefresh() {},
      onCreate() {},
      onArchived() {},
    },
    apiStub({
      "conversations/story": () =>
        Response.json({ conversation: story, messages: [], hasMore: false }),
      "conversations/story/messages": () =>
        new Response(sse, { headers: { "Content-Type": "text/event-stream" } }),
    }),
  );
  await until(() => !document.querySelector(".messages .spin"));
  await fill(".composer textarea", "Chào rồng");
  await submit(document.querySelector(".composer"));
  await until(
    () =>
      document.querySelector(".message.assistant .bubble")?.textContent ===
      "Xin chào bạn!",
  );
  assert(
    document.querySelector(".message.user .bubble").textContent === "Chào rồng",
  );
});

test("Chat holds streamed text until speech starts, reveals with audio, and restores it when stopped", async (t) => {
  const savedContext = globalThis.AudioContext;
  t.after(() => {
    globalThis.AudioContext = savedContext;
  });
  let context,
    source,
    stream,
    resolveTTS,
    started = 0;
  globalThis.AudioContext = class {
    state = "running";
    currentTime = 0;
    constructor() {
      context = this;
    }
    async resume() {}
    async close() {
      this.state = "closed";
    }
    async decodeAudioData() {
      return { duration: 10 };
    }
    createAnalyser() {
      return { connect() {} };
    }
    createBufferSource() {
      source = {
        connect() {},
        start() {
          started++;
        },
        stop() {},
      };
      return source;
    }
  };
  const story = { id: "sync-story", title: "Câu chuyện", deleted_at: null };
  const answer = {
    id: "sync-answer",
    role: "assistant",
    content: "Ta cùng các ngươi giữ gìn non sông nước Việt.",
  };
  const encoder = new TextEncoder();
  const notifications = [];
  await mount(
    t,
    "Chat",
    {
      me: {
        ...me,
        config: { ...me.config, ttsEnabled: true, ttsEngine: "openrouter" },
      },
      conversation: story,
      archived: false,
      notify: (message) => notifications.push(message),
      onRefresh() {},
      onCreate() {},
      onArchived() {},
    },
    apiStub({
      "conversations/sync-story": () =>
        Response.json({ conversation: story, messages: [], hasMore: false }),
      "conversations/sync-story/messages": () =>
        new Response(
          new ReadableStream({
            start(controller) {
              stream = controller;
              controller.enqueue(
                encoder.encode(
                  `event: delta\ndata: ${JSON.stringify({ text: answer.content })}\n\n`,
                ),
              );
            },
          }),
          { headers: { "Content-Type": "text/event-stream" } },
        ),
      tts: () =>
        new Promise((resolve) => {
          resolveTTS = resolve;
        }),
    }),
  );
  await until(() => !document.querySelector(".messages .spin"));
  await fill(".composer textarea", "Thưa tướng quân");
  await submit(document.querySelector(".composer"));
  const bubble = () =>
    document.querySelector(".message.assistant .bubble")?.textContent;
  await until(() => bubble() === "Đang soạn câu trả lời…");
  assert.equal(started, 0);
  await act(async () => {
    stream.enqueue(
      encoder.encode(
        `event: done\ndata: ${JSON.stringify({ message: answer })}\n\n`,
      ),
    );
    stream.close();
  });
  await until(() => !!resolveTTS);
  assert.equal(bubble(), "Đang chuẩn bị giọng đọc…");
  await act(async () => resolveTTS(new Response(new Uint8Array(32))));
  await until(() => started === 1);
  assert.equal(bubble(), "Ta ");
  context.currentTime = 5;
  await until(() => bubble().length > 3);
  assert.notEqual(bubble(), answer.content);
  await act(async () => source.onended());
  assert.equal(bubble(), answer.content);

  resolveTTS = null;
  await click(button("Nghe lại"));
  await until(() => !!resolveTTS);
  assert.equal(bubble(), "Đang chuẩn bị giọng đọc…");
  await click(button("Dừng đọc"));
  assert.equal(bubble(), answer.content);
  await act(async () => resolveTTS(new Response(new Uint8Array(32))));
  assert.equal(started, 1);

  resolveTTS = null;
  await click(button("Nghe lại"));
  await until(() => !!resolveTTS);
  await act(async () =>
    resolveTTS(Response.json({ error: "Giọng đọc tạm bận." }, { status: 503 })),
  );
  await until(() => notifications.length === 1);
  assert.equal(bubble(), answer.content);
  assert.equal(notifications[0], "Giọng đọc tạm bận.");
});

test("Character upload keeps the uploaded model selected for preview before applying", async (t) => {
  const previousXHR = globalThis.XMLHttpRequest;
  const uploaded = {
    id: "new-model",
    name: "Nhân vật mới",
    url: "/api/characters/new-model/model",
    bytes: 100,
    builtin: false,
  };
  let saved = 0,
    submitted = false;
  globalThis.XMLHttpRequest = class {
    upload = {};
    headers = {};
    open(method, url) {
      assert.equal(method, "POST");
      assert(url.startsWith("/api/admin/characters?name="));
    }
    setRequestHeader(name, value) {
      this.headers[name] = value;
    }
    send(file) {
      assert.equal(file.name, "new.glb");
      assert.equal(this.headers["X-CSRF-Token"], me.csrf);
      submitted = true;
      this.status = 201;
      this.responseText = JSON.stringify(uploaded);
      this.onload();
    }
    abort() {}
  };
  t.after(() => {
    globalThis.XMLHttpRequest = previousXHR;
  });
  await mount(
    t,
    "Characters",
    {
      data: {
        activeId: "default",
        items: [
          {
            id: "default",
            name: "Long Vân",
            url: "/dragon/assets/dragon.glb",
            builtin: true,
          },
        ],
      },
      me,
      notify() {},
      onSaved() {
        saved++;
      },
    },
    apiStub({
      "admin/characters/active": (options) => {
        assert.equal(JSON.parse(options.body).id, "new-model");
        return Response.json({ ok: true });
      },
    }),
  );
  const input = document.querySelector('input[type="file"]');
  Object.defineProperty(input, "files", {
    value: [new dom.window.File(["model"], "new.glb")],
    configurable: true,
  });
  await act(async () =>
    input.dispatchEvent(new Event("change", { bubbles: true })),
  );
  await submit(document.querySelector(".character-upload"));
  await until(() =>
    document
      .querySelector(".model-option.selected")
      ?.textContent.includes("Nhân vật mới"),
  );
  assert(submitted);
  assert.equal(saved, 0);
  await click(button("Mặc định cho hội thoại cũ"));
  assert.equal(saved, 1);
});

test("chat models are selectable and premium models and voices unlock in the draft", async (t) => {
  const models = [
    {
      id: "test/chat:free",
      name: "Chat miễn phí",
      output: ["text"],
      voices: [],
      free: true,
    },
    {
      id: "openai/gpt-test",
      name: "GPT test",
      output: ["text"],
      voices: [],
      free: false,
    },
    {
      id: "google/gemini-3.8-flash-tts",
      name: "Gemini TTS",
      output: ["speech"],
      voices: ["Sulafat", "Aoede", "Puck"],
      free: false,
    },
    {
      id: "fish-audio/s2.1-pro-free:free",
      name: "Fish free",
      output: ["speech"],
      voices: [],
      free: true,
    },
  ];
  let saved = null;
  const props = { tab: "config", me, notify() {}, refreshMe: async () => me };
  await mount(
    t,
    "Admin",
    props,
    apiStub({
      "admin/models": () => Response.json({ items: models }),
      "admin/config": (options) => {
        if (options.method === "PATCH") {
          saved = JSON.parse(options.body);
          return Response.json({ ok: true });
        }
        return Response.json(payloads.config);
      },
    }),
  );
  await until(
    () =>
      document.querySelector('select[name="chatModel"]')?.options.length === 3,
  );
  const select = document.querySelector('select[name="chatModel"]');
  const changeModel = async (value) => {
    Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      "value",
    ).set.call(select, value);
    await act(async () =>
      select.dispatchEvent(new Event("change", { bubbles: true })),
    );
  };
  assert(!select.disabled);
  assert(select.querySelector('optgroup[label="Có phí"]').disabled);
  await changeModel("test/chat:free");
  assert.equal(
    new FormData(document.querySelector(".settings-grid")).get("chatModel"),
    "test/chat:free",
  );
  assert(button("Sulafat · Ấm áp").disabled);
  await click(document.querySelector('input[name="freeOnly"]'));
  assert(!select.querySelector('optgroup[label="Có phí"]').disabled);
  await changeModel("openai/gpt-test");
  await click(button("Sulafat · Ấm áp"));
  assert.equal(
    document.querySelector('select[name="ttsVoice"]').value,
    "Sulafat",
  );
  await submit(document.querySelector(".settings-grid"));
  await until(() => saved);
  assert.equal(saved.config.chatModel, "openai/gpt-test");
  assert.equal(saved.config.ttsModel, "google/gemini-3.8-flash-tts");
  assert.equal(saved.config.ttsVoice, "Sulafat");
  assert.equal(saved.config.freeOnly, false);
});

test("failed model catalog keeps the saved model and retry restores choices", async (t) => {
  let fail = true;
  await mount(
    t,
    "Admin",
    { tab: "config", me, notify() {}, refreshMe: async () => me },
    apiStub({
      "admin/config": () =>
        Response.json({
          ...payloads.config,
          config: { ...DEFAULT_CONFIG, chatModel: "saved/model:free" },
        }),
      "admin/models": () =>
        Response.json(
          fail
            ? { error: "Chưa lấy được danh sách model" }
            : {
                items: [
                  {
                    id: "saved/model:free",
                    name: "Model đã lưu",
                    output: ["text"],
                    free: true,
                  },
                ],
              },
          { status: fail ? 503 : 200 },
        ),
    }),
  );
  await until(() => document.querySelector('[role="alert"]'));
  const select = document.querySelector('select[name="chatModel"]');
  assert.equal(select.value, "saved/model:free");
  assert(select.textContent.includes("Đang lưu"));
  fail = false;
  await click(button("Tải lại danh sách"));
  await until(
    () =>
      !document.querySelector('[role="alert"]') &&
      select.textContent.includes("Model đã lưu"),
  );
  assert.equal(select.value, "saved/model:free");
  assert(!select.textContent.includes("Đang lưu"));
});
