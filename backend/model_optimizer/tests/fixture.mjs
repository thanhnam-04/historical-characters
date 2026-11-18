import { Document, NodeIO } from "@gltf-transform/core";
import sharp from "sharp";

export async function texturedFixture() {
  const document = new Document();
  const buffer = document.createBuffer();
  const attribute = (name, type, values) =>
    document
      .createAccessor(name)
      .setType(type)
      .setArray(new Float32Array(values))
      .setBuffer(buffer);
  const pixels = Buffer.alloc(128 * 128 * 4);
  let seed = 77;
  for (let i = 0; i < pixels.length; i += 4) {
    seed = (1664525 * seed + 1013904223) >>> 0;
    pixels[i] = seed & 255;
    pixels[i + 1] = (seed >>> 8) & 255;
    pixels[i + 2] = (seed >>> 16) & 255;
    pixels[i + 3] = 255;
  }
  const png = await sharp(pixels, {
    raw: { width: 128, height: 128, channels: 4 },
  })
    .png()
    .toBuffer();
  const color = document
    .createTexture("color")
    .setImage(png)
    .setMimeType("image/png");
  const normal = document
    .createTexture("normal")
    .setImage(
      await sharp({
        create: {
          width: 16,
          height: 16,
          channels: 3,
          background: { r: 128, g: 128, b: 255 },
        },
      })
        .png()
        .toBuffer(),
    )
    .setMimeType("image/png");
  const material = document
    .createMaterial("material")
    .setBaseColorTexture(color)
    .setNormalTexture(normal)
    .setMetallicFactor(0);
  const primitive = document
    .createPrimitive()
    .setAttribute(
      "POSITION",
      attribute("position", "VEC3", [-1, 0, 0, 1, 0, 0, 0, 2, 0]),
    )
    .setAttribute(
      "NORMAL",
      attribute("normal", "VEC3", [0, 0, 1, 0, 0, 1, 0, 0, 1]),
    )
    .setAttribute("TEXCOORD_0", attribute("uv", "VEC2", [0, 0, 1, 0, 0.5, 1]))
    .setMaterial(material);
  primitive.addTarget(
    document
      .createPrimitiveTarget("viseme_aa")
      .setAttribute(
        "POSITION",
        attribute("morph", "VEC3", [0, 0, 0, 0, 0, 0, 0, 0.25, 0]),
      ),
  );
  const mesh = document
    .createMesh("face")
    .addPrimitive(primitive)
    .setExtras({ targetNames: ["viseme_aa"] })
    .setWeights([0]);
  const node = document.createNode("speaker").setMesh(mesh);
  document.createScene().addChild(node);
  const sampler = document
    .createAnimationSampler("mouth")
    .setInput(attribute("time", "SCALAR", [0, 1]))
    .setOutput(attribute("weight", "SCALAR", [0, 1]));
  document
    .createAnimation("MOTION")
    .addSampler(sampler)
    .addChannel(
      document
        .createAnimationChannel()
        .setTargetNode(node)
        .setTargetPath("weights")
        .setSampler(sampler),
    );
  return new NodeIO().writeBinary(document);
}
