import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import * as THREE from "../public/dragon/vendor/three.module.js";

test("Uploaded model without lip morphs is centered, fitted and ready without crashing", () => {
  const source = readFileSync(
    new URL("../public/dragon/avatar.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\r?\n/gm, "")
    .replace("export class DragonAvatar", "class DragonAvatar");
  let loaded;
  const sandbox = {
    THREE,
    GLTFLoader: class {
      load(url, callback) {
        loaded = callback;
      }
    },
    DragonLipSync: class {
      constructor() {
        throw Error("No morphs");
      }
    },
    window: { dispatchEvent() {} },
    CustomEvent: class {},
    createBodyOnlyClip: (clip) => clip,
  };
  const Viewer = vm.runInNewContext(source + "\nDragonAvatar;", sandbox);
  const viewer = Object.create(Viewer.prototype);
  let ready = false,
    error = false;
  Object.assign(viewer, {
    builtin: false,
    destroyed: false,
    scene: new THREE.Scene(),
    stage: {
      isConnected: true,
      querySelector() {
        return null;
      },
    },
    viewBody() {},
    onLoaded() {
      ready = true;
    },
    onError() {
      error = true;
    },
    invalidate() {},
  });
  viewer.load();
  const root = new THREE.Group();
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(10, 20, 10),
    new THREE.MeshStandardMaterial(),
  );
  mesh.position.set(200, 500, -100);
  root.add(mesh);
  loaded({ scene: root, animations: [] });
  assert(ready);
  assert(!error);
  assert.equal(viewer.lip, null);
  const bounds = new THREE.Box3().setFromObject(root),
    size = bounds.getSize(new THREE.Vector3()),
    center = bounds.getCenter(new THREE.Vector3());
  assert(Math.abs(Math.max(size.x, size.y, size.z) - 1.8) < 1e-6);
  assert(
    Math.abs(center.x) < 1e-6 &&
      Math.abs(center.z) < 1e-6 &&
      Math.abs(bounds.min.y) < 1e-6,
  );
});

test("Procedural rigs start moving unless paused or reduced motion is preferred", () => {
  const source = readFileSync(
    new URL("../public/dragon/avatar.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\r?\n/gm, "")
    .replace("export class DragonAvatar", "class DragonAvatar");
  for (const settings of [
    { reduced: false, paused: false, expected: true },
    { reduced: true, paused: false, expected: false },
    { reduced: false, paused: true, expected: false },
  ]) {
    let loaded;
    const Viewer = vm.runInNewContext(source + "\nDragonAvatar;", {
      THREE,
      GLTFLoader: class {
        load(url, callback) {
          loaded = callback;
        }
      },
      DragonLipSync: class {
        constructor() {
          throw Error("No morphs");
        }
      },
      window: { dispatchEvent() {} },
      CustomEvent: class {},
      matchMedia: () => ({ matches: settings.reduced }),
    });
    const viewer = Object.create(Viewer.prototype);
    let callbackMotion;
    Object.assign(viewer, {
      builtin: false,
      motion: false,
      paused: settings.paused,
      scene: new THREE.Scene(),
      stage: { isConnected: true, querySelector: () => null },
      viewBody() {},
      invalidate() {},
      onLoaded(instance) {
        callbackMotion = instance.motion;
      },
      onError(error) {
        throw error;
      },
    });
    viewer.load();
    const root = new THREE.Group();
    root.add(
      new THREE.Mesh(
        new THREE.BoxGeometry(1, 2, 1),
        new THREE.MeshBasicMaterial(),
      ),
    );
    loaded({
      scene: root,
      parser: { json: { extras: { proceduralRig: { version: 1 } } } },
      animations: [
        new THREE.AnimationClip("MOTION", 2, [
          new THREE.NumberKeyframeTrack(
            ".rotation[y]",
            [0, 1, 2],
            [0, 0.16, 0],
          ),
        ]),
      ],
    });
    assert.equal(viewer.motion, settings.expected);
    assert.equal(callbackMotion, settings.expected);
    assert.equal(viewer.action.isRunning(), settings.expected);
    if (settings.expected) {
      viewer.mixer.update(1);
      assert(root.rotation.y > 0.15);
      assert.equal(viewer.toggleMotion(), false);
      assert.equal(viewer.motionPreference, false);
      assert.equal(viewer.action.isRunning(), false);
    }
  }
});

test("Resizing a visible viewer repaints its cleared buffer immediately and keeps paused viewers idle", () => {
  const source = readFileSync(
    new URL("../public/dragon/avatar.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\r?\n/gm, "")
    .replace("export class DragonAvatar", "class DragonAvatar");
  const document = { hidden: false };
  const Viewer = vm.runInNewContext(source + "\nDragonAvatar;", { document });
  const viewer = Object.create(Viewer.prototype);
  let painted = "model",
    renderCount = 0,
    width = 800;
  const scene = {},
    camera = { updateProjectionMatrix() {} };
  Object.assign(viewer, {
    ready: true,
    frames: 0,
    scene,
    camera,
    host: {
      isConnected: true,
      getBoundingClientRect: () => ({ width, height: 600 }),
    },
    controls: { update() {} },
    renderer: {
      setSize() {
        painted = null;
      },
      render(nextScene, nextCamera) {
        assert.equal(nextScene, scene);
        assert.equal(nextCamera, camera);
        renderCount++;
        painted = "model";
      },
    },
  });
  viewer.resize();
  assert.equal(painted, "model");
  assert.equal(camera.aspect, 800 / 600);
  width = 1200;
  viewer.resize();
  assert.equal(painted, "model");
  assert.equal(camera.aspect, 2);
  assert.equal(viewer.frames, 2);
  viewer.paused = true;
  viewer.resize();
  assert.equal(renderCount, 2);
  assert.equal(viewer.dirty, true);
  viewer.paused = false;
  document.hidden = true;
  viewer.resize();
  assert.equal(renderCount, 2);
});

test("Pausing a retained viewer stops frames and speech without discarding its scene or camera", () => {
  const source = readFileSync(
    new URL("../public/dragon/avatar.js", import.meta.url),
    "utf8",
  )
    .replace(/^import .*;\r?\n/gm, "")
    .replace("export class DragonAvatar", "class DragonAvatar");
  const listeners = new Set();
  let scheduled = 0,
    cancelled = 0,
    rendered = 0,
    observed = 0;
  const Viewer = vm.runInNewContext(source + "\nDragonAvatar;", {
    performance,
    requestAnimationFrame() {
      return ++scheduled;
    },
    cancelAnimationFrame() {
      cancelled++;
    },
    document: {
      hidden: false,
      addEventListener(type, listener) {
        listeners.add(listener);
      },
      removeEventListener(type, listener) {
        listeners.delete(listener);
      },
    },
  });
  const viewer = Object.create(Viewer.prototype);
  const scene = {},
    camera = { position: { x: 12 } };
  Object.assign(viewer, {
    ready: true,
    speaking: true,
    motion: true,
    analyser: {},
    scene,
    camera,
    host: {},
    controls: { enabled: true, update() {} },
    resizeObserver: {
      observe() {
        observed++;
      },
      disconnect() {},
    },
    renderer: {
      render() {
        rendered++;
      },
    },
    mixer: { stopAllAction() {} },
    visibilityHandler() {},
    resize() {},
    raf: 1,
    frames: 0,
  });
  viewer.pause();
  assert.equal(cancelled, 1);
  assert.equal(viewer.speaking, false);
  assert.equal(viewer.motion, false);
  assert.equal(viewer.analyser, null);
  viewer.tick(1000);
  viewer.beginSpeech();
  assert.equal(scheduled, 0);
  assert.equal(viewer.speaking, false);
  viewer.activate();
  viewer.activate();
  assert.equal(scheduled, 1);
  assert.equal(observed, 1);
  assert.equal(listeners.size, 1);
  assert.equal(viewer.controls.enabled, true);
  assert.equal(viewer.scene, scene);
  assert.equal(viewer.camera, camera);
  assert.equal(viewer.camera.position.x, 12);
  viewer.tick(2000);
  assert.equal(rendered, 1);
  viewer.pause();
  assert.equal(listeners.size, 0);
});
