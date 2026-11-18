import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/addons/loaders/KTX2Loader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DragonLipSync, createBodyOnlyClip } from "./assets/DragonLipSync.js";

export class DragonAvatar {
  constructor({
    host,
    modelUrl,
    name,
    builtin = true,
    onLoaded,
    onError,
  } = {}) {
    this.host = host || document.querySelector("#view");
    this.modelUrl = modelUrl || "/dragon/assets/dragon.glb";
    this.name = name || "Long Vân";
    this.builtin = builtin;
    this.onLoaded = onLoaded;
    this.onError = onError;
    this.stage = this.host?.closest(".dragon-stage");
    this.destroyed = false;
    if (!this.host || !this.stage)
      throw new Error("Dragon stage is unavailable.");
    this.speaking = false;
    this.motion = false;
    this.dirty = true;
    this.frames = 0;
    this.last = 0;
    this.lastShape = "viseme_sil";
    this.settleUntil = 0;
    this.mobile = matchMedia("(max-width:720px)").matches;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(33, 1, 0.005, 30);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "low-power",
    });
    this.renderer.setPixelRatio(1);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.25;
    this.ktx2Loader = new KTX2Loader()
      .setTranscoderPath("/dragon/vendor/addons/libs/basis/")
      .setWorkerLimit(1)
      .detectSupport(this.renderer);
    this.host.append(this.renderer.domElement);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = false;
    this.controls.minDistance = 0.38;
    this.controls.maxDistance = this.builtin ? 3 : 12;
    this.controls.enablePan = false;
    this.controls.addEventListener("change", () => this.invalidate());
    this.scene.add(new THREE.HemisphereLight("#ffffea", "#58705b", 2.7));
    const key = new THREE.DirectionalLight("#fff3d6", 2.1);
    key.position.set(2, 4, 4);
    this.scene.add(key);
    const rim = new THREE.DirectionalLight("#d3efed", 1.6);
    rim.position.set(-3, 2, -2);
    this.scene.add(rim);
    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(this.host);
    this.visibilityHandler = () => {
      this.last = 0;
      if (!document.hidden) this.invalidate();
    };
    document.addEventListener("visibilitychange", this.visibilityHandler);
    this.tick = this.tick.bind(this);
    this.raf = requestAnimationFrame(this.tick);
    this.load();
  }
  setUi(selector, property, value) {
    if (this.destroyed || !this.stage?.isConnected) return;
    const element = this.stage.querySelector(selector);
    if (element) element[property] = value;
  }
  invalidate() {
    if (!this.destroyed) this.dirty = true;
  }
  resize() {
    if (this.destroyed || !this.host?.isConnected) return;
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    const scale = Math.min(1, 1200 / width, 1000 / height);
    this.renderer.setSize(
      Math.round(width * scale),
      Math.round(height * scale),
      false,
    );
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.invalidate();
  }
  load() {
    const loader = new GLTFLoader();
    if (this.ktx2Loader) loader.setKTX2Loader(this.ktx2Loader);
    if (typeof MeshoptDecoder !== "undefined")
      loader.setMeshoptDecoder(MeshoptDecoder);
    loader.load(
      this.modelUrl || "/dragon/assets/dragon.glb",
      (gltf) => {
        try {
          if (this.destroyed) {
            this.disposeResources(gltf.scene);
            return;
          }
          this.root = gltf.scene;
          this.scene.add(this.root);
          this.root.updateMatrixWorld(true);
          try {
            this.lip = new DragonLipSync(this.root);
          } catch {
            this.lip = null;
          }
          if (!this.builtin) {
            const bounds = new THREE.Box3().setFromObject(this.root);
            const size = bounds.getSize(new THREE.Vector3());
            const largest = Math.max(size.x, size.y, size.z);
            if (!Number.isFinite(largest) || largest <= 0)
              throw new Error("Empty model");
            this.root.scale.multiplyScalar(1.8 / largest);
            this.root.updateMatrixWorld(true);
            const box = new THREE.Box3().setFromObject(this.root);
            const center = box.getCenter(new THREE.Vector3());
            this.root.position.sub(
              new THREE.Vector3(center.x, box.min.y, center.z),
            );
            this.root.updateMatrixWorld(true);
          }

          this.mixer = new THREE.AnimationMixer(this.root);
          const clip =
            gltf.animations.find((c) => c.name === "MOTION") ||
            gltf.animations[0];
          if (clip)
            this.action = this.mixer.clipAction(
              this.lip ? createBodyOnlyClip(clip) : clip,
            );
          this.motionPreference = !!(
            this.action &&
            gltf.parser?.json?.extras?.proceduralRig &&
            !globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")
              ?.matches
          );
          if (this.motionPreference && !this.paused) {
            this.motion = true;
            this.action.play();
          }
          this.viewBody();
          this.ready = true;
          this.onLoaded?.(this);
          this.setUi("#loading", "hidden", true);
          this.setUi(
            "#avatarState",
            "textContent",
            (this.name || "Long Vân") + " đang ở đây",
          );
          this.invalidate();
          this.setUi(
            "#mouthLabel",
            "textContent",
            this.lip ? "Khẩu hình sẵn sàng" : "Mô hình không có khẩu hình",
          );
          window.dispatchEvent(new CustomEvent("avatar-ready"));
        } catch (error) {
          this.failed = true;
          this.onError?.(error);
          this.setUi("#loading", "hidden", true);
        }
      },
      (e) => {
        if (!this.destroyed && e.total) {
          const n = Math.round((e.loaded / e.total) * 100);
          this.setUi(
            "#loadingText",
            "textContent",
            `Đang tải ${this.name}… ${n}%`,
          );
          this.setUi("#loadProgress", "value", n);
        }
      },
      () => {
        if (this.destroyed) return;
        this.failed = true;
        this.onError?.();
        this.setUi("#loadingText", "textContent", "Chưa tải được nhân vật 3D");
        this.setUi(
          "#loading small",
          "textContent",
          "Thử tải lại trang. Chat vẫn dùng được khi đã kết nối AI.",
        );
        this.setUi("#loading .loader", "hidden", true);
        this.setUi("#loadProgress", "hidden", true);
        this.setUi("#avatarState", "textContent", "Chưa tải được mô hình");
      },
    );
  }
  viewHead() {
    if (this.builtin === false) {
      this.viewBody();
      this.camera.position.lerp(this.controls.target, 0.35);
      this.fullView = false;
      this.controls.update();
      this.invalidate();
      return;
    }
    this.fullView = false;
    this.camera.position.set(0.48, 1.48, 1.2);
    this.controls.target.set(-0.06, 1.34, 0.1);
    this.controls.update();
    this.invalidate();
  }
  viewBody() {
    this.fullView = true;
    if (this.builtin === false && this.root) {
      const box = new THREE.Box3().setFromObject(this.root);
      const center = box.getCenter(new THREE.Vector3());
      const size = box.getSize(new THREE.Vector3());
      const halfFov = THREE.MathUtils.degToRad(this.camera.fov / 2);
      const aspect = Math.max(0.2, this.camera.aspect);
      const distance =
        Math.max(
          size.y / (2 * Math.tan(halfFov)),
          size.x / (2 * Math.tan(halfFov) * aspect),
          0.4,
        ) *
          1.3 +
        size.z / 2;
      this.controls.target.copy(center);
      this.camera.position
        .copy(center)
        .add(new THREE.Vector3(distance * 0.15, distance * 0.1, distance));
      this.controls.update();
      this.invalidate();
      return;
    }
    this.camera.position.set(1.05, 1.04, 2.9);
    this.controls.target.set(0, 0.9, 0);
    this.controls.update();
    this.invalidate();
  }
  toggleCamera() {
    this.fullView ? this.viewHead() : this.viewBody();
  }
  canReuse() {
    return (
      this.ready &&
      !this.failed &&
      !this.destroyed &&
      !this.renderer.getContext().isContextLost()
    );
  }
  estimateBytes() {
    let bytes = 16 * 1024 * 1024;
    const arrays = new Set(),
      textures = new Set();
    const countArray = (array) => {
      if (array && !arrays.has(array)) {
        arrays.add(array);
        bytes += 2 * array.byteLength;
      }
    };
    this.scene.traverse((object) => {
      if (!object.isMesh) return;
      const geometry = object.geometry;
      countArray(geometry.index?.array);
      for (const attribute of Object.values(geometry.attributes))
        countArray(attribute.array || attribute.data?.array);
      for (const attributes of Object.values(geometry.morphAttributes))
        for (const attribute of attributes)
          countArray(attribute.array || attribute.data?.array);
      for (const material of [object.material].flat()) {
        for (const texture of Object.values(material)) {
          if (!texture?.isTexture || textures.has(texture)) continue;
          textures.add(texture);
          const image = texture.image;
          if (texture.isCompressedTexture) {
            bytes +=
              2 *
              (texture.mipmaps || []).reduce(
                (total, mip) => total + (mip.data?.byteLength || 0),
                0,
              );
            continue;
          }
          const imageBytes =
            image?.data?.byteLength ||
            (image?.width || 0) * (image?.height || 0) * 4;
          bytes += imageBytes * (texture.generateMipmaps ? 8 / 3 : 2);
        }
      }
    });
    return bytes;
  }
  setName(name) {
    this.name = name || "Long Vân";
    if (this.ready)
      this.setUi(
        "#avatarState",
        "textContent",
        this.name + (this.speaking ? " đang nói" : " đang ở đây"),
      );
  }
  pause() {
    if (this.destroyed || this.paused) return;
    this.endSpeech();
    this.motion = false;
    this.mixer?.stopAllAction();
    this.lip?.reset();
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", this.visibilityHandler);
    this.controls.enabled = false;
    this.paused = true;
  }
  activate() {
    if (this.destroyed || this.suspended || !this.paused) return;
    this.paused = false;
    this.last = 0;
    this.settleUntil = 0;
    this.controls.enabled = true;
    if (this.motionPreference && this.action) {
      this.motion = true;
      this.action.play();
    }
    this.resizeObserver.observe(this.host);
    document.addEventListener("visibilitychange", this.visibilityHandler);
    this.resize();
    this.invalidate();
    this.raf = requestAnimationFrame(this.tick);
  }
  suspend() {
    if (this.destroyed || this.suspended) return;
    this.pause();
    this.controls.disconnect();
    this.renderer.domElement.remove();
    this.onLoaded = this.onError = null;
    this.host = this.stage = null;
    this.suspended = true;
  }
  resume({ host, name, onLoaded, onError }) {
    this.host = host;
    this.stage = host.closest(".dragon-stage");
    this.name = name;
    this.onLoaded = onLoaded;
    this.onError = onError;
    this.suspended = false;
    this.last = 0;
    this.settleUntil = 0;
    this.host.append(this.renderer.domElement);
    this.controls.connect(this.renderer.domElement);
    this.activate();
    this.setUi("#loading", "hidden", true);
    this.setUi("#avatarState", "textContent", this.name + " đang ở đây");
    this.setUi(
      "#mouthLabel",
      "textContent",
      this.lip ? "Khẩu hình sẵn sàng" : "Mô hình không có khẩu hình",
    );
    this.onLoaded?.(this);
    return this;
  }
  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.speaking = false;
    this.analyser = null;
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    document.removeEventListener("visibilitychange", this.visibilityHandler);
    this.controls.dispose();
    this.ktx2Loader?.dispose();
    this.mixer?.stopAllAction();
    this.disposeResources(this.scene);
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }
  disposeResources(root) {
    const textures = new Set(),
      images = new Set(),
      geometries = new Set(),
      materials = new Set();
    root.traverse((o) => {
      if (o.isMesh) {
        geometries.add(o.geometry);
        for (const m of [o.material].flat()) {
          for (const value of Object.values(m))
            if (value?.isTexture) textures.add(value);
          materials.add(m);
        }
      }
    });
    for (const geometry of geometries) geometry.dispose();
    for (const material of materials) material.dispose();
    for (const texture of textures) {
      if (texture.image) images.add(texture.image);
      texture.dispose();
    }
    for (const bitmap of images) bitmap.close?.();
  }
  toggleMotion() {
    if (!this.ready || this.destroyed || this.paused) return false;
    if (!this.action) return false;
    this.motion = !this.motion;
    this.motionPreference = this.motion;
    if (this.action) {
      if (this.motion) this.action.reset().play();
      else {
        this.action.stop();
        this.mixer.update(0);
      }
    }
    this.invalidate();
    return this.motion;
  }
  beginSpeech(analyser = null) {
    if (this.destroyed || this.paused || this.suspended) return;
    this.speaking = true;
    this.analyser = analyser;
    this.started = performance.now();
    this.lastShape = "";
    if (analyser) this.wave = new Uint8Array(analyser.fftSize);
    this.setUi(
      "#avatarState",
      "textContent",
      (this.name || "Long Vân") + " đang nói",
    );
    this.setUi(
      "#mouthLabel",
      "textContent",
      this.lip
        ? analyser
          ? "Miệng theo âm lượng"
          : "Khẩu hình mô phỏng"
        : "Mô hình không có khẩu hình",
    );
    this.invalidate();
  }
  endSpeech() {
    if (this.destroyed) return;
    this.speaking = false;
    this.analyser = null;
    this.lip?.setViseme("viseme_sil");
    this.settleUntil = performance.now() + 450;
    this.setUi(
      "#avatarState",
      "textContent",
      this.ready
        ? (this.name || "Long Vân") + " đang ở đây"
        : "Đang tải mô hình",
    );
    this.setUi(
      "#mouthLabel",
      "textContent",
      this.lip ? "Khẩu hình sẵn sàng" : "Mô hình không có khẩu hình",
    );
    this.invalidate();
  }
  tick(now) {
    if (this.destroyed || this.suspended || this.paused) return;
    this.raf = requestAnimationFrame(this.tick);
    if (document.hidden) return;
    if (now - this.last < 1000 / 30) return;
    const dt = Math.min(0.1, (now - (this.last || now - 33)) / 1000);
    this.last = now;
    if (this.motion) this.mixer?.update(dt);
    if (this.speaking && this.lip) {
      let shape = "jawOpen",
        strength = 0.5;
      if (this.analyser) {
        this.analyser.getByteTimeDomainData(this.wave);
        let rms = 0;
        for (const v of this.wave) rms += ((v - 128) / 128) ** 2;
        strength = Math.min(0.95, Math.sqrt(rms / this.wave.length) * 6);
        if (strength < 0.045) shape = "viseme_sil";
      } else {
        const t = (now - this.started) / 1000;
        shape = [
          "viseme_aa",
          "viseme_E",
          "viseme_O",
          "viseme_PP",
          "viseme_I",
          "viseme_U",
        ][Math.floor(t * 6) % 6];
        strength = 0.38 + 0.25 * Math.abs(Math.sin(t * 8));
      }
      this.lip.setViseme(shape, strength);
    }
    const active = this.speaking || this.motion || now < this.settleUntil;
    if (active) this.lip?.update(dt);
    if (this.dirty || active) {
      this.controls.update();
      this.renderer.render(this.scene, this.camera);
      this.frames++;
      this.dirty = false;
    }
  }
}
