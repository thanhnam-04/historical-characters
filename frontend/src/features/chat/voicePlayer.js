import { speechText, wordTimeline } from "./speechProgress.js";

export class VoicePlayer {
  context = null;
  source = null;
  controller = null;
  id = 0;
  disposed = false;
  progressTimer = null;
  onPlayback = null;
  avatar;
  onState;
  constructor(avatar, onState) {
    this.avatar = avatar;
    this.onState = onState;
  }
  current(id) {
    return !this.disposed && id === this.id;
  }
  stop() {
    this.id++;
    this.controller?.abort();
    this.controller = null;
    clearInterval(this.progressTimer);
    this.progressTimer = null;
    const onPlayback = this.onPlayback;
    this.onPlayback = null;
    const source = this.source;
    const context = this.context;
    this.source = null;
    this.context = null;
    if (source) {
      source.onended = null;
      try {
        source.stop();
      } catch {}
    }
    if (context && context.state !== "closed") context.close().catch(() => {});
    window.speechSynthesis?.cancel();
    this.avatar?.endSpeech();
    if (!this.disposed) {
      this.onState(false);
      onPlayback?.({ phase: "stopped" });
    }
  }
  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.avatar = null;
  }
  async play({
    text,
    messageId,
    sample,
    engine,
    csrf,
    previewVoiceId,
    onPlayback,
  }) {
    if (this.disposed) return;
    this.stop();
    if (engine === "off") throw new Error("Giọng đọc đang tắt.");
    const id = this.id;
    this.onPlayback = onPlayback;
    this.onState(true);
    onPlayback?.({ phase: "preparing", characters: 0 });
    const progress = (characters) => {
      if (this.current(id))
        this.onPlayback?.({ phase: "speaking", characters });
    };
    const finish = () => {
      if (!this.current(id)) return;
      this.id++;
      clearInterval(this.progressTimer);
      this.progressTimer = null;
      const callback = this.onPlayback;
      this.onPlayback = null;
      this.avatar?.endSpeech();
      this.onState(false);
      callback?.({ phase: "ended" });
    };
    try {
      if (engine === "browser") {
        const voice = window.speechSynthesis
          ?.getVoices()
          .find((v) => /^vi(-|_)/i.test(v.lang));
        if (!voice)
          throw new Error(
            "Thiết bị chưa có giọng tiếng Việt cho trang web. Admin có thể chọn OpenRouter trong cấu hình.",
          );
        const spoken = speechText(text);
        // Some native voices emit no word boundaries. Sentence starts still
        // give us real speech events rather than an unrelated typing timer.
        const sentences = Array.from(
          spoken.text.matchAll(/[^.!?\n]+(?:[.!?]+|\n+|$)\s*|[.!?\n]+\s*/g),
        );
        if (!sentences.length) {
          finish();
          return;
        }
        for (let i = 0; i < sentences.length; i++) {
          const sentence = sentences[i];
          const utterance = new SpeechSynthesisUtterance(sentence[0]);
          utterance.lang = "vi-VN";
          utterance.voice = voice;
          utterance.rate = 0.95;
          utterance.onstart = () => {
            if (!this.current(id)) return;
            this.avatar?.beginSpeech();
            progress(spoken.offsets[sentence.index + sentence[0].length - 1]);
          };
          utterance.onend = i === sentences.length - 1 ? finish : () => {};
          utterance.onerror = () => {
            if (this.current(id)) this.stop();
          };
          window.speechSynthesis.speak(utterance);
        }
        return;
      }
      const controller = new AbortController();
      const context = new AudioContext();
      this.controller = controller;
      this.context = context;
      await context.resume();
      if (!this.current(id)) return;
      const res = await fetch(
        previewVoiceId
          ? "/api/admin/voices/" +
              encodeURIComponent(previewVoiceId) +
              "/preview"
          : "/api/tts",
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
          body: JSON.stringify(
            previewVoiceId ? { text } : { messageId, sample },
          ),
          signal: controller.signal,
        },
      );
      if (!this.current(id)) return;
      if (!res.ok) {
        const d = await res.json();
        throw new Error(d.error || "Chưa tạo được giọng nói.");
      }
      const bytes = await res.arrayBuffer();
      if (!this.current(id)) return;
      const audio = await context.decodeAudioData(bytes);
      if (!this.current(id)) return;
      const source = context.createBufferSource();
      const analyser = context.createAnalyser();
      analyser.fftSize = 256;
      source.buffer = audio;
      source.connect(analyser);
      analyser.connect(context.destination);
      this.source = source;
      source.onended = () => {
        if (!this.current(id)) return;
        this.source = null;
        this.controller = null;
        finish();
        if (context.state !== "closed") context.close().catch(() => {});
        if (this.context === context) this.context = null;
      };
      source.start();
      this.avatar?.beginSpeech(analyser);
      if (onPlayback) {
        const position = wordTimeline(text);
        const startedAt = context.currentTime;
        const update = () => {
          if (!this.current(id)) return;
          // The audio clock freezes when playback is suspended and catches up
          // after a background tab resumes. Network time never advances text.
          const elapsed = context.currentTime - startedAt;
          progress(position(audio.duration > 0 ? elapsed / audio.duration : 0));
        };
        update();
        this.progressTimer = setInterval(update, 40);
      }
    } catch (e) {
      if (!this.current(id)) return;
      this.stop();
      if (e.name !== "AbortError") throw e;
    }
  }
}
