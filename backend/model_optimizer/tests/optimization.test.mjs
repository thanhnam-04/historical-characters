import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { createIO, optimize } from "../optimize.mjs";
import { texturedFixture } from "./fixture.mjs";

test("KTX2/Meshopt reduces file and texture memory while preserving mesh, morphs and animation samples", async (t) => {
  const directory = await mkdtemp(join(tmpdir(), "character-optimizer-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const input = join(directory, "input.glb"),
    output = join(directory, "output.glb");
  await writeFile(input, await texturedFixture());
  const report = await optimize(input, output);
  assert(report.optimizedBytes < report.originalBytes);
  assert(report.after.gpuBytesEstimate < report.before.gpuBytesEstimate);
  assert.equal(report.after.triangles, 1);
  assert.equal(report.after.morphTargets, 1);
  assert.equal(report.after.animations, 1);
  assert.deepEqual(
    report.before.textures.map(({ width, height }) => [width, height]),
    report.after.textures.map(({ width, height }) => [width, height]),
  );
  const io = createIO(),
    source = await io.read(input),
    result = await io.read(output);
  const before = source.getRoot().listMeshes()[0],
    after = result.getRoot().listMeshes()[0];
  assert.deepEqual(after.getExtras(), before.getExtras());
  for (const semantic of ["POSITION", "NORMAL", "TEXCOORD_0"])
    assert.deepEqual(
      after.listPrimitives()[0].getAttribute(semantic).getArray(),
      before.listPrimitives()[0].getAttribute(semantic).getArray(),
    );
  assert.deepEqual(
    after
      .listPrimitives()[0]
      .listTargets()[0]
      .getAttribute("POSITION")
      .getArray(),
    before
      .listPrimitives()[0]
      .listTargets()[0]
      .getAttribute("POSITION")
      .getArray(),
  );
  const originalSampler = source
      .getRoot()
      .listAnimations()[0]
      .listSamplers()[0],
    compressedSampler = result.getRoot().listAnimations()[0].listSamplers()[0];
  assert.deepEqual(
    compressedSampler.getInput().getArray(),
    originalSampler.getInput().getArray(),
  );
  assert.deepEqual(
    compressedSampler.getOutput().getArray(),
    originalSampler.getOutput().getArray(),
  );
  for (const texture of result.getRoot().listTextures())
    assert.equal(texture.getMimeType(), "image/ktx2");
  const transfers = result
    .getRoot()
    .listTextures()
    .map((texture) => {
      const image = texture.getImage(),
        view = new DataView(image.buffer, image.byteOffset, image.byteLength);
      return view.getUint8(view.getUint32(48, true) + 14);
    });
  assert.deepEqual(transfers, [2, 1]); // sRGB albedo, linear normal map.
});
