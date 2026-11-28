import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { VoicePlayer } from "../src/features/chat/voicePlayer.js";
import {
  speechText,
  wordTimeline,
} from "../src/features/chat/speechProgress.js";

function avatarFixture({ connected = true, nodes = {} } = {}) {
  const handlers = {};
  const source = readFileSync(
    new URL("../public/dragon/avatar.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\r?\n/gm, "")
    .replace("export class DragonAvatar", "class DragonAvatar");
  const sandbox = {
    performance,
    Uint8Array,
    console,
    GLTFLoader: class {
      load(url, loaded, progress, failed) {
        Object.assign(handlers, { loaded, progress, failed });
      }
    },
    document: {
      querySelector() {
        throw Error("Must not access another mounted avatar globally");
      },
      removeEventListener() {},
    },
    cancelAnimationFrame() {},
    requestAnimationFrame() {
      throw Error("A destroyed avatar must not schedule a frame");
    },
  };
  const DragonAvatar = vm.runInNewContext(source + "\nDragonAvatar;", sandbox);
  const avatar = Object.create(DragonAvatar.prototype);
  avatar.stage = {
    isConnected: connected,
    querySelector: (selector) => nodes[selector] ?? null,
  };
  avatar.host = { isConnected: connected };
  avatar.ready = true;
  avatar.destroyed = false;
  avatar.lip = { setViseme() {} };
  return { avatar, handlers };
}

test("Stopping voice after the stage is detached or its labels are missing is safe", () => {
  for (const connected of [true, false]) {
    const { avatar, handlers } = avatarFixture({ connected });
    assert.doesNotThrow(() => avatar.beginSpeech());
    assert.doesNotThrow(() => avatar.endSpeech());
    avatar.load();
    assert.doesNotThrow(() => handlers.progress({ loaded: 1, total: 2 }));
    assert.doesNotThrow(() => handlers.failed());
  }
});

test("Speech updates belong to their own mounted stage and are ignored after teardown", () => {
  const label = { textContent: "" },
    mouth = { textContent: "" };
  const { avatar } = avatarFixture({
    nodes: { "#avatarState": label, "#mouthLabel": mouth },
  });
  avatar.beginSpeech();
  assert.equal(label.textContent, "Long Vân đang nói");
  avatar.endSpeech();
  assert.equal(mouth.textContent, "Khẩu hình sẵn sàng");
  avatar.stage.isConnected = false;
  label.textContent = "detached";
  avatar.beginSpeech();
  avatar.endSpeech();
  assert.equal(label.textContent, "detached");
  avatar.destroyed = true;
  assert.doesNotThrow(() => avatar.tick(100));
});

function speechEnvironment(t) {
  const saved = {};
  for (const key of [
    "window",
    "SpeechSynthesisUtterance",
    "AudioContext",
    "fetch",
    "setInterval",
    "clearInterval",
  ])
    saved[key] = Object.getOwnPropertyDescriptor(globalThis, key);
  t.after(() => {
    for (const key of Object.keys(saved)) {
      if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
      else delete globalThis[key];
    }
  });
  const spoken = [];
  globalThis.window = {
    speechSynthesis: {
      cancel() {},
      getVoices: () => [{ lang: "vi-VN" }],
      speak: (utterance) => spoken.push(utterance),
    },
  };
  globalThis.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  return { spoken };
}

test("Browser speech callbacks cannot update state or revive the avatar after disposal", async (t) => {
  const { spoken } = speechEnvironment(t);
  const { avatar } = avatarFixture({ connected: false });
  const states = [];
  const player = new VoicePlayer(avatar, (value) => states.push(value));
  await player.play({ text: "Xin chào", engine: "browser", csrf: "" });
  const utterance = spoken[0];
  player.dispose();
  const before = states.length;
  assert.doesNotThrow(() => {
    utterance.onstart();
    utterance.onend();
    utterance.onerror();
    player.dispose();
  });
  assert.equal(states.length, before);
  assert.equal(player.avatar, null);
  await player.play({ text: "late", engine: "browser", csrf: "" });
  assert.equal(spoken.length, 1);
});

test("Disposal during AudioContext.resume aborts playback before a network request", async (t) => {
  speechEnvironment(t);
  let resume,
    calls = 0,
    closed = 0;
  globalThis.AudioContext = class {
    state = "suspended";
    resume() {
      return new Promise((resolve) => {
        resume = resolve;
      });
    }
    close() {
      closed++;
      this.state = "closed";
      return Promise.resolve();
    }
  };
  globalThis.fetch = async () => {
    calls++;
    throw Error("A disposed player must not request TTS");
  };
  const player = new VoicePlayer(
    avatarFixture({ connected: false }).avatar,
    () => {},
  );
  const pending = player.play({
    text: "Xin chào",
    engine: "openrouter",
    csrf: "",
  });
  player.dispose();
  resume();
  await pending;
  assert.equal(calls, 0);
  assert.equal(closed, 1);
  assert.equal(player.context, null);
});

test("A late TTS response cannot start audio or change state after leaving chat", async (t) => {
  speechEnvironment(t);
  let resolveFetch,
    enteredFetch,
    started = 0;
  const fetched = new Promise((resolve) => {
    enteredFetch = resolve;
  });
  globalThis.AudioContext = class {
    state = "running";
    resume() {
      return Promise.resolve();
    }
    close() {
      this.state = "closed";
      return Promise.resolve();
    }
    createBufferSource() {
      started++;
    }
  };
  globalThis.fetch = () => {
    enteredFetch();
    return new Promise((resolve) => {
      resolveFetch = resolve;
    });
  };
  const states = [];
  const player = new VoicePlayer(
    avatarFixture({ connected: false }).avatar,
    (state) => states.push(state),
  );
  const pending = player.play({
    text: "Xin chào",
    engine: "openrouter",
    csrf: "",
  });
  await fetched;
  player.dispose();
  const before = states.length;
  resolveFetch(new Response(new Uint8Array(32)));
  await pending;
  assert.equal(started, 0);
  assert.equal(states.length, before);
});

test("Stopping active audio clears the source and closes the context only once", (t) => {
  speechEnvironment(t);
  let stopped = 0,
    closed = 0;
  const player = new VoicePlayer(
    avatarFixture({ connected: false }).avatar,
    () => {},
  );
  const source = {
    onended() {
      throw Error("Stale audio callback");
    },
    stop() {
      stopped++;
      this.onended?.();
    },
  };
  player.source = source;
  player.context = {
    state: "running",
    close() {
      closed++;
      this.state = "closed";
      return Promise.resolve();
    },
  };
  player.stop();
  player.stop();
  player.dispose();
  assert.equal(stopped, 1);
  assert.equal(closed, 1);
  assert.equal(source.onended, null);
});

test("Speech offsets preserve Vietnamese, emoji and markdown while matching TTS text", () => {
  const content =
    "# Ta là **Trần Hưng Đạo**. [Đọc thêm](https://example.com) 🐉! ```ẩn``` Kết thúc.";
  const spoken = speechText(content);
  assert.equal(spoken.text, " Ta là Trần Hưng Đạo. Đọc thêm 🐉!   Kết thúc.");
  assert.equal(spoken.offsets.length, spoken.text.length);
  const position = wordTimeline(content);
  assert.match(content.slice(0, position(0)), /Ta\s*$/);
  assert.equal(position(1), content.length);
  const long = speechText("🐉".repeat(5001));
  assert.equal(Array.from(long.text).length, 5000);
  assert.equal(long.offsets.at(-1), 10000);
});

test("Text progress waits for decoded audio and follows the audio clock, including suspension", async (t) => {
  speechEnvironment(t);
  let context,
    resolveFetch,
    tick,
    started = false;
  globalThis.setInterval = (callback) => {
    tick = callback;
    return 7;
  };
  globalThis.clearInterval = () => {};
  globalThis.AudioContext = class {
    state = "running";
    currentTime = 20;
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
      this.source = {
        connect() {},
        start() {
          started = true;
        },
        stop() {},
      };
      return this.source;
    }
  };
  globalThis.fetch = () =>
    new Promise((resolve) => {
      resolveFetch = resolve;
    });
  const events = [];
  const player = new VoicePlayer(null, () => {});
  const pending = player.play({
    text: "Ta cùng các ngươi giữ gìn non sông nước Việt.",
    messageId: "answer",
    engine: "local",
    csrf: "",
    onPlayback: (event) => events.push(event),
  });
  await Promise.resolve();
  assert.deepEqual(events, [{ phase: "preparing", characters: 0 }]);
  assert.equal(started, false);
  resolveFetch(new Response(new Uint8Array(32)));
  await pending;
  assert.equal(started, true);
  assert.equal(events.at(-1).phase, "speaking");
  assert.equal(events.at(-1).characters, 3);
  context.currentTime = 25;
  tick();
  const halfway = events.at(-1).characters;
  assert(halfway > 3 && halfway < 47);
  tick(); // No audio-clock movement, even if the UI timer fires.
  assert.equal(events.at(-1).characters, halfway);
  context.source.onended();
  assert.equal(events.at(-1).phase, "ended");
  const count = events.length;
  tick();
  assert.equal(events.length, count);
  assert.equal(player.progressTimer, null);
  player.dispose();
});

test("Stopping preparation or failing TTS releases synchronized text and ignores late audio", async (t) => {
  speechEnvironment(t);
  let resolveFetch;
  globalThis.AudioContext = class {
    state = "running";
    async resume() {}
    async close() {
      this.state = "closed";
    }
    async decodeAudioData() {
      throw Error("Cancelled audio must not decode");
    }
  };
  globalThis.fetch = () =>
    new Promise((resolve) => {
      resolveFetch = resolve;
    });
  const events = [];
  const player = new VoicePlayer(null, () => {});
  const options = {
    text: "Ta giữ non sông.",
    engine: "local",
    onPlayback: (event) => events.push(event),
  };
  const pending = player.play(options);
  await Promise.resolve();
  player.stop();
  assert.equal(events.at(-1).phase, "stopped");
  const count = events.length;
  resolveFetch(new Response(new Uint8Array(32)));
  await pending;
  assert.equal(events.length, count);
  globalThis.fetch = async () =>
    Response.json({ error: "TTS tạm bận" }, { status: 503 });
  await assert.rejects(player.play(options), /TTS tạm bận/);
  assert.equal(events.at(-1).phase, "stopped");
  player.dispose();
});

test("Native voice reveals each sentence on its real start, and late callbacks after stop do nothing", async (t) => {
  const { spoken } = speechEnvironment(t);
  const content = "Ta là Trần Hưng Đạo. Cùng giữ nước!";
  const events = [];
  const player = new VoicePlayer(null, () => {});
  await player.play({
    text: content,
    engine: "browser",
    onPlayback: (event) => events.push(event),
  });
  assert.equal(spoken.length, 2);
  assert.equal(events.at(-1).phase, "preparing");
  spoken[0].onstart();
  assert.equal(
    content.slice(0, events.at(-1).characters).trim(),
    "Ta là Trần Hưng Đạo.",
  );
  spoken[1].onstart();
  assert.equal(events.at(-1).characters, content.length);
  player.stop();
  const count = events.length;
  spoken[1].onend();
  spoken[1].onstart();
  assert.equal(events.length, count);
  player.dispose();
});
