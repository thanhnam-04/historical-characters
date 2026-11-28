import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "../public/dragon/vendor/three.module.js";
import { CharacterCamera } from "../public/dragon/CharacterCamera.js";

function fixture(reduced = true) {
  const camera = new THREE.PerspectiveCamera(33, 1.5, 0.005, 30);
  const root = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.7, 1.8, 0.5),
    new THREE.MeshBasicMaterial(),
  );
  body.position.y = 0.9;
  const head = new THREE.Bone();
  head.name = "Head";
  head.position.y = 1.4;
  root.add(body, head);
  const controls = new THREE.EventDispatcher();
  Object.assign(controls, {
    enabled: true,
    target: new THREE.Vector3(),
    cursor: new THREE.Vector3(),
    mouseButtons: {},
    touches: {},
    update() {
      camera.lookAt(this.target);
      camera.updateMatrixWorld();
      this.dispatchEvent({ type: "change" });
    },
  });
  const rig = new CharacterCamera({
    camera,
    controls,
    root: () => root,
    framing: "close",
    invalidate() {},
    reducedMotion: () => reduced,
  });
  rig.viewBody(false);
  return { rig, camera, controls, root };
}

test("Full-body framing fits narrow viewports and cận mặt focuses on the head bone", () => {
  const { rig, camera, controls, root } = fixture();
  assert.equal(rig.state.zoom, 100);
  const bodyDistance = camera.position.distanceTo(controls.target);
  assert.equal(controls.enablePan, true);
  rig.viewHead(false);
  assert(controls.target.y > 1.4 && controls.target.y < 1.6);
  assert(camera.position.distanceTo(controls.target) < bodyDistance);
  assert(rig.state.zoom > 100);
  camera.aspect = 0.3;
  camera.updateProjectionMatrix();
  rig.viewBody(false);
  const bounds = new THREE.Box3().setFromObject(root);
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const projected = new THREE.Vector3(x, y, z).project(camera);
        assert(Math.abs(projected.x) <= 1 && Math.abs(projected.y) <= 1);
      }
});

test("Zoom limits, rotation and panning preserve the selected target and manual view on resize", () => {
  const { rig, camera, controls } = fixture();
  rig.zoomTo(9000);
  assert.equal(rig.state.zoom, 600);
  assert(
    Math.abs(
      camera.position.distanceTo(controls.target) - controls.minDistance,
    ) < 1e-8,
  );
  rig.zoomTo(-1);
  assert.equal(rig.state.zoom, 40);
  rig.zoomTo(200);
  const target = controls.target.clone();
  rig.rotate(Math.PI / 4);
  assert(target.equals(controls.target));
  assert.equal(rig.state.zoom, 200);
  const offset = camera.position.clone().sub(controls.target);
  rig.pan(1, 1);
  assert(!target.equals(controls.target));
  assert(
    camera.position.clone().sub(controls.target).distanceTo(offset) < 1e-8,
  );
  const position = camera.position.clone(),
    pannedTarget = controls.target.clone();
  camera.aspect = 0.5;
  rig.resize();
  assert(position.equals(camera.position));
  assert(pannedTarget.equals(controls.target));
  rig.setMode("pan");
  assert.equal(controls.mouseButtons.LEFT, THREE.MOUSE.PAN);
  assert.equal(controls.touches.ONE, THREE.TOUCH.PAN);
  rig.setMode("rotate");
  assert.equal(controls.mouseButtons.LEFT, THREE.MOUSE.ROTATE);
  assert.equal(controls.touches.ONE, THREE.TOUCH.ROTATE);
});

test("Preset transitions stop when the user gestures and respect reduced motion", () => {
  const { rig, camera, controls } = fixture(false);
  const position = camera.position.clone();
  rig.viewHead();
  assert(rig.transition);
  const start = rig.transition.start;
  rig.update(start + 120);
  assert(!camera.position.equals(position));
  controls.dispatchEvent({ type: "start" });
  assert.equal(rig.transition, null);
  assert.equal(rig.preset, "free");
  rig.viewBody();
  rig.update(rig.transition.start + 500);
  assert.equal(rig.state.zoom, 100);
  assert.equal(rig.transition, null);
  rig.dispose();
  rig.preset = "body";
  controls.dispatchEvent({ type: "start" });
  assert.equal(rig.preset, "body");
  const reduced = fixture(true);
  reduced.rig.viewHead();
  assert.equal(reduced.rig.transition, null);
  assert.equal(reduced.rig.preset, "head");
});
