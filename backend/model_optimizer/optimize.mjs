import { readFile, writeFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
import { Logger, NodeIO, PropertyType } from "@gltf-transform/core";
import {
  ALL_EXTENSIONS,
  EXTMeshoptCompression,
  KHRTextureBasisu,
} from "@gltf-transform/extensions";
import {
  dedup,
  getTextureColorSpace,
  listTextureSlots,
} from "@gltf-transform/functions";
import { MeshoptDecoder, MeshoptEncoder } from "meshoptimizer";
import { encodeToKTX2 } from "ktx2-encoder";
import sharp from "sharp";

sharp.cache(false);
sharp.concurrency(1);
const imageOptions = { limitInputPixels: 4096 * 4096, failOn: "error" };

export function createIO() {
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    "meshopt.decoder": MeshoptDecoder,
    "meshopt.encoder": MeshoptEncoder,
  });
}

async function inspect(document) {
  const root = document.getRoot();
  const arrays = new Set();
  let geometryBytes = 0,
    textureGpuBytes = 0,
    triangles = 0,
    morphTargets = 0;
  for (const accessor of root.listAccessors()) {
    const array = accessor.getArray();
    if (array && !arrays.has(array)) {
      arrays.add(array);
      geometryBytes += array.byteLength;
    }
  }
  for (const mesh of root.listMeshes())
    for (const primitive of mesh.listPrimitives()) {
      if (primitive.getMode() === 4)
        triangles +=
          (primitive.getIndices()?.getCount() ||
            primitive.getAttribute("POSITION")?.getCount() ||
            0) / 3;
      morphTargets += primitive.listTargets().length;
    }
  const textures = [];
  for (const texture of root.listTextures()) {
    const image = texture.getImage();
    if (!image) continue;
    let width, height;
    const compressed = texture.getMimeType() === "image/ktx2";
    if (compressed) {
      const header = new DataView(
        image.buffer,
        image.byteOffset,
        image.byteLength,
      );
      width = header.getUint32(20, true);
      height = header.getUint32(24, true);
    } else {
      const metadata = await sharp(image, imageOptions).metadata();
      if (!["png", "jpeg", "webp"].includes(metadata.format))
        throw Error("Unsupported image format");
      ({ width, height } = metadata);
    }
    if (!width || !height || width > 4096 || height > 4096)
      throw Error("Texture exceeds high-quality processing budget");
    // Approximation with full mip chain: RGBA8 vs 4x4/16-byte UASTC blocks.
    // Device-specific transcoding or RGBA fallback can use more memory.
    textureGpuBytes += Math.ceil(
      (width * height * (compressed ? 1 : 4) * 4) / 3,
    );
    textures.push({ width, height, compressed });
  }
  return {
    geometryBytes,
    textureGpuBytes,
    gpuBytesEstimate: geometryBytes + textureGpuBytes,
    triangles: Math.round(triangles),
    morphTargets,
    animations: root.listAnimations().length,
    textures,
  };
}

export function geometrySignature(document) {
  const hash = (array) =>
    array
      ? createHash("sha256")
          .update(Buffer.from(array.buffer, array.byteOffset, array.byteLength))
          .digest("hex")
      : null;
  const attributes = (primitive) =>
    primitive
      .listSemantics()
      .sort()
      .map((semantic) => {
        const accessor = primitive.getAttribute(semantic);
        return [
          semantic,
          accessor.getType(),
          accessor.getNormalized(),
          hash(accessor.getArray()),
        ];
      });
  const root = document.getRoot();
  return JSON.stringify({
    meshes: root.listMeshes().map((mesh) => [
      mesh.getName(),
      mesh.getWeights(),
      mesh.listPrimitives().map((primitive) => {
        let indices = primitive.getIndices()?.getArray();
        indices = indices
          ? Uint32Array.from(indices)
          : Uint32Array.from(
              { length: primitive.getAttribute("POSITION")?.getCount() || 0 },
              (_, i) => i,
            );
        // Meshopt may rotate each triangle's three indices, preserving winding.
        if (primitive.getMode() === 4)
          for (let i = 0; i + 2 < indices.length; i += 3) {
            const tri = [indices[i], indices[i + 1], indices[i + 2]],
              start = tri.indexOf(Math.min(...tri));
            for (let j = 0; j < 3; j++) indices[i + j] = tri[(start + j) % 3];
          }
        return [
          primitive.getMode(),
          hash(indices),
          attributes(primitive),
          primitive
            .listTargets()
            .map((target, i) => [
              target.getName() || String(i),
              attributes(target),
            ]),
        ];
      }),
    ]),
    animations: root
      .listAnimations()
      .map((animation) => [
        animation.getName(),
        animation
          .listSamplers()
          .map((sampler) => [
            sampler.getInterpolation(),
            hash(sampler.getInput()?.getArray()),
            hash(sampler.getOutput()?.getArray()),
          ]),
      ]),
    skins: root
      .listSkins()
      .map((skin) => [
        skin.listJoints().map((joint) => joint.getName()),
        hash(skin.getInverseBindMatrices()?.getArray()),
      ]),
  });
}

export async function optimize(input, output) {
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
  const io = createIO();
  // Read the GLB container without allowing NodeIO to resolve any external URI.
  const binary = new Uint8Array(await readFile(input));
  const jsonDocument = await io.binaryToJSON(binary);
  const documentJSON = jsonDocument.json;
  const known = new Set(
    ALL_EXTENSIONS.map((extension) => extension.EXTENSION_NAME),
  );
  if ((documentJSON.extensionsUsed || []).some((name) => !known.has(name)))
    throw Error("Unknown extension; keep original");
  for (const resource of [
    ...(documentJSON.buffers || []),
    ...(documentJSON.images || []),
  ]) {
    if (resource.uri && resource.uri !== "@glb.bin")
      throw Error("External resources are not supported");
  }
  const document = await io.readJSON(jsonDocument);
  document.setLogger(new Logger(Logger.Verbosity.SILENT));
  const before = await inspect(document);
  const signature = geometrySignature(document);
  // Preserve topology, names, skeletons, morph targets and animation samples.
  // No simplification, resizing, resampling or quantization is applied.
  await document.transform(
    dedup({ propertyTypes: [PropertyType.ACCESSOR, PropertyType.TEXTURE] }),
  );
  let encoded = false;
  for (const texture of document.getRoot().listTextures()) {
    if (texture.getMimeType() === "image/ktx2") continue;
    const slots = listTextureSlots(texture);
    const srgb = getTextureColorSpace(texture) === "srgb";
    const image = texture.getImage();
    if (!image) continue;
    const data = await encodeToKTX2(image, {
      isUASTC: true,
      isKTX2File: true,
      uastcLDRQualityLevel: 3,
      enableRDO: false,
      needSupercompression: true,
      generateMipmap: true,
      isNormalMap: slots.some((slot) => /normal/i.test(slot)),
      isPerceptual: srgb,
      isSetKTX2SRGBTransferFunc: srgb,
      enableDebug: false,
      imageDecoder: async (buffer) => {
        const { data, info } = await sharp(buffer, imageOptions)
          .ensureAlpha()
          .raw()
          .toBuffer({ resolveWithObject: true });
        return {
          data: new Uint8Array(data),
          width: info.width,
          height: info.height,
        };
      },
    });
    texture.setImage(data).setMimeType("image/ktx2");
    encoded = true;
  }
  if (encoded) document.createExtension(KHRTextureBasisu).setRequired(true);
  document
    .createExtension(EXTMeshoptCompression)
    .setRequired(true)
    .setEncoderOptions({
      method: EXTMeshoptCompression.EncoderMethod.QUANTIZE,
    });
  const result = await io.writeBinary(document);
  // Decode our output again before publishing it and check retained structure.
  const verified = await io.readBinary(result);
  if (geometrySignature(verified) !== signature)
    throw Error("Geometry, morph or animation data changed");
  const after = await inspect(verified);
  for (const field of ["triangles", "morphTargets", "animations"]) {
    if (before[field] !== after[field]) throw Error("Model structure changed");
  }
  await writeFile(output, result);
  return {
    profile: "high-quality-v1",
    originalBytes: binary.byteLength,
    optimizedBytes: result.byteLength,
    before,
    after,
    dimensionsPreserved: true,
    geometryLossless: true,
    textureEncoding: encoded ? "KTX2 UASTC" : "unchanged",
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    const report = JSON.stringify(
      await optimize(process.argv[2], process.argv[3]),
    );
    if (process.argv[4]) await writeFile(process.argv[4], report);
    else console.log(report);
  } catch {
    console.error("MODEL_OPTIMIZATION_FAILED");
    process.exitCode = 1;
  }
}
