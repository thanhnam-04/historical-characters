import * as THREE from "./vendor/three.module.js";

export class CharacterCamera {
  constructor({ camera, controls, root, framing, invalidate, reducedMotion }) {
    Object.assign(this, { camera, controls, root, framing, invalidate });
    this.reducedMotion =
      reducedMotion ||
      (() =>
        globalThis.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches);
    this.mode = "rotate";
    this.preset = "body";
    this.homeDistance = 1;
    controls.enablePan = true;
    controls.screenSpacePanning = true;
    controls.zoomToCursor = true;
    controls.zoomSpeed = 0.8;
    controls.panSpeed = 0.8;
    controls.rotateSpeed = 0.7;
    controls.minPolarAngle = 0.04;
    controls.maxPolarAngle = Math.PI - 0.04;
    this.changed = () => {
      this.invalidate();
      this.notify();
    };
    this.started = () => {
      this.cancel();
      this.preset = "free";
      this.notify();
    };
    controls.addEventListener("change", this.changed);
    controls.addEventListener("start", this.started);
  }
  get state() {
    const distance = this.camera.position.distanceTo(this.controls.target);
    return {
      zoom: Math.round(
        THREE.MathUtils.clamp(
          (this.homeDistance / Math.max(0.001, distance)) * 100,
          40,
          600,
        ),
      ),
      mode: this.mode,
      preset: this.preset,
    };
  }
  notify() {
    this.onChange?.(this.state);
  }
  getBounds() {
    if (!this.root()) return null;
    if (!this.bounds) {
      this.root().updateMatrixWorld(true);
      this.bounds = new THREE.Box3().setFromObject(this.root());
    }
    return this.bounds;
  }
  fitDistance(width, height, depth = 0) {
    const tangent = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
    return (
      Math.max(
        height / (2 * tangent),
        width / (2 * tangent * Math.max(0.2, this.camera.aspect)),
        0.1,
      ) *
        (this.framing === "close" ? 1.08 : 1.2) +
      depth / 2
    );
  }
  setLimits() {
    const box = this.getBounds();
    if (!box) return null;
    const size = box.getSize(new THREE.Vector3());
    const direction = new THREE.Vector3(0.15, 0.1, 1).normalize();
    const right = new THREE.Vector3(0, 1, 0).cross(direction).normalize();
    const up = direction.clone().cross(right).normalize();
    const span = (axis) =>
      Math.abs(axis.x) * size.x +
      Math.abs(axis.y) * size.y +
      Math.abs(axis.z) * size.z;
    this.homeDistance = this.fitDistance(
      span(right),
      span(up),
      span(direction),
    );
    this.controls.minDistance = this.homeDistance / 6;
    this.controls.maxDistance = this.homeDistance / 0.4;
    this.controls.cursor.copy(box.getCenter(new THREE.Vector3()));
    this.controls.maxTargetRadius = Math.max(size.x, size.y, size.z) * 1.8;
    return { box, size };
  }
  move(position, target, preset, animate = true) {
    if (this.controls.enabled === false || !this.root()) return;
    this.preset = preset;
    if (animate && !this.reducedMotion()) {
      this.transition = {
        from: this.camera.position.clone(),
        to: position.clone(),
        targetFrom: this.controls.target.clone(),
        targetTo: target.clone(),
        start: performance.now(),
        duration: 240,
      };
      this.invalidate();
    } else {
      this.cancel();
      this.camera.position.copy(position);
      this.controls.target.copy(target);
      this.controls.update();
      this.changed();
    }
  }
  viewBody(animate = true) {
    const bounds = this.setLimits();
    if (!bounds) return;
    const target = bounds.box.getCenter(new THREE.Vector3());
    const direction = new THREE.Vector3(0.15, 0.1, 1).normalize();
    this.move(
      target.clone().addScaledVector(direction, this.homeDistance),
      target,
      "body",
      animate,
    );
  }
  viewHead(animate = true) {
    const bounds = this.setLimits();
    if (!bounds) return;
    const { box, size } = bounds;
    const target = box.getCenter(new THREE.Vector3());
    target.y = box.min.y + size.y * 0.82;
    let head;
    this.root().traverse((object) => {
      if (
        !head &&
        object.isBone &&
        /head|đầu/i.test(object.name) &&
        !/end|top|eye/i.test(object.name)
      )
        head = object;
    });
    if (head) {
      head.getWorldPosition(target);
      target.y += size.y * 0.045;
    }
    const distance = THREE.MathUtils.clamp(
      this.fitDistance(size.y * 0.28, size.y * 0.34, size.z * 0.25),
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    this.move(
      target.clone().add(new THREE.Vector3(distance * 0.04, 0, distance)),
      target,
      "head",
      animate,
    );
  }
  toggleFrame() {
    this.preset === "head" ? this.viewBody() : this.viewHead();
  }
  zoomTo(percent, animate = false) {
    if (!this.getBounds()) return;
    this.cancel();
    const target = this.controls.target.clone();
    const direction = this.camera.position.clone().sub(target).normalize();
    const distance =
      this.homeDistance / (THREE.MathUtils.clamp(percent, 40, 600) / 100);
    this.move(
      target.clone().addScaledVector(direction, distance),
      target,
      "free",
      animate,
    );
  }
  zoomBy(factor) {
    const zoom = this.transition
      ? (this.homeDistance /
          this.transition.to.distanceTo(this.transition.targetTo)) *
        100
      : this.state.zoom;
    this.zoomTo(zoom * factor, true);
  }
  setMode(mode) {
    this.cancel();
    this.mode = mode === "pan" ? "pan" : "rotate";
    this.controls.mouseButtons.LEFT =
      this.mode === "pan" ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.controls.touches.ONE =
      this.mode === "pan" ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    this.notify();
  }
  rotate(angle) {
    if (!this.getBounds()) return;
    const target = this.controls.target.clone();
    const direction = this.camera.position
      .clone()
      .sub(target)
      .applyAxisAngle(new THREE.Vector3(0, 1, 0), angle);
    this.move(target.clone().add(direction), target, "free");
  }
  pan(x, y) {
    if (!this.getBounds()) return;
    this.camera.updateMatrixWorld();
    const scale = this.camera.position.distanceTo(this.controls.target) * 0.07;
    const offset = new THREE.Vector3()
      .setFromMatrixColumn(this.camera.matrix, 0)
      .multiplyScalar(x * scale)
      .addScaledVector(
        new THREE.Vector3().setFromMatrixColumn(this.camera.matrix, 1),
        y * scale,
      );
    this.move(
      this.camera.position.clone().add(offset),
      this.controls.target.clone().add(offset),
      "free",
      false,
    );
  }
  resize() {
    // Refit untouched presets; manual zoom/pan keeps its selected viewpoint.
    if (this.preset === "body") this.viewBody(false);
    else if (this.preset === "head") this.viewHead(false);
    else this.notify();
  }
  update(now) {
    const move = this.transition;
    if (!move) return false;
    const progress = THREE.MathUtils.clamp(
      (now - move.start) / move.duration,
      0,
      1,
    );
    const amount = 1 - (1 - progress) ** 3;
    this.camera.position.lerpVectors(move.from, move.to, amount);
    this.controls.target.lerpVectors(move.targetFrom, move.targetTo, amount);
    this.controls.update();
    this.changed();
    if (progress === 1) this.cancel();
    return true;
  }
  cancel() {
    this.transition = null;
  }
  dispose() {
    this.cancel();
    this.onChange = null;
    this.controls.removeEventListener("change", this.changed);
    this.controls.removeEventListener("start", this.started);
  }
}
