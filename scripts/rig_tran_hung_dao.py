"""Create a calibrated, conservative rig for the project's static Tran Hung Dao.

Requires numpy. Coordinates are metres after baking the source X rotation.
This is approximate skinning for this scan, not a general automatic rigger.
The original GLB is never overwritten. Run with --help for usage.
"""

import argparse
import json
from pathlib import Path
import struct

import numpy as np


def rig(source, destination):
    if source.resolve() == destination.resolve():
        raise ValueError("Choose a new output file; preserve the original scan")
    with source.open("rb") as stream:
        magic, version, _ = struct.unpack("<4sII", stream.read(12))
        if (magic, version) != (b"glTF", 2):
            raise ValueError("Expected GLB 2.0")
        length, _ = struct.unpack("<II", stream.read(8))
        document = json.loads(stream.read(length))
        length, _ = struct.unpack("<II", stream.read(8))
        binary = bytearray(stream.read(length))
    primitive = document["meshes"][0]["primitives"][0]
    if len(document["nodes"]) != 1 or "skins" in document:
        raise ValueError("Expected the original single-node static scan")

    def read(index, columns):
        accessor = document["accessors"][index]
        view = document["bufferViews"][accessor["bufferView"]]
        if "byteStride" in view:
            raise ValueError("Interleaved source attributes are unsupported")
        return np.frombuffer(binary, "<f4", accessor["count"] * columns,
                             view.get("byteOffset", 0) + accessor.get("byteOffset", 0)).reshape(-1, columns).copy()

    def view(data):
        binary.extend(b"\0" * (-len(binary) % 4))
        index = len(document["bufferViews"])
        document["bufferViews"].append({"buffer": 0, "byteOffset": len(binary), "byteLength": len(data)})
        binary.extend(data)
        return index

    def accessor(values, kind, component=5126, bounds=False, sparse=False):
        values = np.asarray(values, dtype="<u2" if component == 5123 else "<f4")
        entry = {"componentType": component, "count": len(values), "type": kind}
        if sparse:
            indices = np.flatnonzero(np.any(values != 0, axis=1)).astype("<u4")
            if not len(indices):
                raise ValueError("Empty mouth region")
            entry["sparse"] = {"count": len(indices),
                "indices": {"bufferView": view(indices.tobytes()), "componentType": 5125},
                "values": {"bufferView": view(values[indices].tobytes())}}
        else:
            entry["bufferView"] = view(values.tobytes())
        if bounds:
            entry.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
        document["accessors"].append(entry)
        return len(document["accessors"]) - 1

    positions = read(primitive["attributes"]["POSITION"], 3)
    normals = read(primitive["attributes"]["NORMAL"], 3)
    for values in (positions, normals):
        values[:, [1, 2]] = np.column_stack((-values[:, 2], values[:, 1]))
    low, high = positions.min(axis=0), positions.max(axis=0)
    if not (1.12 < high[1] - low[1] < 1.14 and .51 < high[0] - low[0] < .53):
        raise ValueError("Source dimensions do not match the calibrated scan")
    for name, values in (("POSITION", positions), ("NORMAL", normals)):
        entry = document["accessors"][primitive["attributes"][name]]
        buffer_view = document["bufferViews"][entry["bufferView"]]
        offset = buffer_view.get("byteOffset", 0) + entry.get("byteOffset", 0)
        binary[offset:offset + values.nbytes] = values.tobytes()
        if name == "POSITION":
            entry.update(min=values.min(axis=0).tolist(), max=values.max(axis=0).tolist())
    document["nodes"][0] = {"mesh": 0, "skin": 0, "name": "TranHungDao"}

    # Absolute rest positions; each joint's node translation is relative to its parent.
    joints = [
        ("Hips", None, (0, .58, 0)),
        ("Spine", 0, (0, .70, 0)),
        ("Chest", 1, (0, .82, 0)),
        ("Neck", 2, (0, .90, 0)),
        ("Head", 3, (0, .94, 0)),
        ("Jaw", 4, (0, .965, .045)),
    ]
    for side, sign in (("Left", 1), ("Right", -1)):
        start = len(joints)
        joints.extend([
            (side + "UpperArm", 2, (sign * .13, .83, 0)),
            (side + "Forearm", start, (sign * .19, .66, 0)),
            (side + "Hand", start + 1, (sign * .23, .52, 0)),
            (side + "Thigh", 0, (sign * .08, .55, 0)),
            (side + "Shin", start + 3, (sign * .09, .29, 0)),
            (side + "Foot", start + 4, (sign * .11, .06, .025)),
        ])
    for name, parent, point in joints:
        rest = np.asarray(point)
        local = rest - np.asarray(joints[parent][2]) if parent is not None else rest
        document["nodes"].append({"name": name, "translation": local.tolist()})
    for i, (_, parent, _) in enumerate(joints):
        if parent is not None:
            document["nodes"][parent + 1].setdefault("children", []).append(i + 1)
    document["scenes"][document.get("scene", 0)]["nodes"] = [0, 1]
    inverse = np.tile(np.eye(4, dtype="<f4"), (len(joints), 1, 1))
    for i, (_, _, point) in enumerate(joints):
        inverse[i, :3, 3] = -np.asarray(point)
    document["skins"] = [{"name": "TranHungDaoRig", "skeleton": 1,
        "joints": list(range(1, len(joints) + 1)),
        "inverseBindMatrices": accessor(inverse.transpose(0, 2, 1).reshape(-1, 16), "MAT4")}]

    x, y, z = positions.T
    def smooth(a, b, value):
        t = np.clip((value - a) / (b - a), 0, 1)
        return t * t * (3 - 2 * t)

    # Four nearest anatomical influences, normalized; gradual transitions avoid seams.
    weights = np.zeros((len(positions), len(joints)), dtype="<f4")
    levels = [.58, .70, .82, .90, .98]
    for i, level in enumerate(levels):
        left = smooth(levels[i - 1], level, y) if i else np.ones_like(y)
        right = 1 - smooth(level, levels[i + 1], y) if i + 1 < len(levels) else np.ones_like(y)
        weights[:, i] = left * right
    for offset, sign in ((6, 1), (12, -1)):
        arm = smooth(.10, .17, x * sign) * smooth(.44, .55, y) * (1 - smooth(.84, .90, y))
        weights[:, :5] *= (1 - arm[:, None])
        elbow = smooth(.62, .70, y)
        hand = 1 - smooth(.49, .55, y)
        weights[:, offset] = arm * elbow
        weights[:, offset + 1] = arm * (1 - elbow) * (1 - hand)
        weights[:, offset + 2] = arm * (1 - elbow) * hand
        leg = (1 - smooth(.18, .30, y)) * (x * sign > 0)
        weights[:, :5] *= (1 - leg[:, None])
        foot = 1 - smooth(.05, .10, y)
        weights[:, offset + 4] = leg * (1 - foot)
        weights[:, offset + 5] = leg * foot
    # A real jaw joint is provided for later authoring; speech uses local morphs
    # so the beard/helmet remain stable on this closed, heavily bearded scan.
    jaw = smooth(.035, .055, z) * (1 - smooth(.025, .045, abs(x))) * smooth(.90, .93, y) * (1 - smooth(.949, .957, y)) * .25
    weights *= (1 - jaw[:, None])
    weights[:, 5] = jaw
    indices = np.argsort(weights, axis=1)[:, -4:]
    selected = np.take_along_axis(weights, indices, axis=1)
    selected /= selected.sum(axis=1, keepdims=True)
    primitive["attributes"]["JOINTS_0"] = accessor(indices, "VEC4", 5123)
    primitive["attributes"]["WEIGHTS_0"] = accessor(selected, "VEC4")

    # Sparse deltas save disk space. Small movements approximate speech without
    # pretending to create lips, teeth or an oral cavity absent from the scan.
    mouth = (np.maximum(0, 1 - (x / .024) ** 2) ** 2
             * np.exp(-((y - .948) / .012) ** 4) * smooth(.042, .057, z))
    lower = 1 - smooth(.947, .955, y)
    names = ["jawOpen", "viseme_aa", "viseme_E", "viseme_I", "viseme_O", "viseme_U", "viseme_PP", "viseme_FF"]
    parameters = [(1, 0, 0), (1, .04, 0), (.45, .12, 0), (.30, .09, 0), (.7, -.12, .0015), (.35, -.18, .002), (-.12, 0, .0006), (.2, .03, 0)]
    primitive["targets"] = []
    for opening, width, protrude in parameters:
        delta = np.zeros_like(positions)
        delta[:, 0] = x * width * mouth
        delta[:, 1] = -.004 * opening * lower * mouth
        delta[:, 2] = protrude * mouth
        delta[abs(delta) < 1e-7] = 0
        primitive["targets"].append({"POSITION": accessor(delta, "VEC3", sparse=True, bounds=True)})
    document["meshes"][0].update(weights=[0] * len(names), extras={"targetNames": names})
    document.setdefault("extras", {})["proceduralRig"] = {
        "version": 1, "source": source.name,
        "limitations": "Approximate scan weights and closed-surface mouth deformation; no oral cavity or teeth.",
    }

    times = np.arange(0, 6.01, .5, dtype="<f4")
    time_accessor = accessor(times, "SCALAR", bounds=True)
    clip = {"name": "MOTION", "samplers": [], "channels": []}
    for joint, axis, amplitude in [(1, 1, .025), (2, 2, .018), (4, 1, .16), (6, 2, .045), (12, 2, -.045)]:
        angle = np.sin(times * (2 * np.pi / 6)) * amplitude
        rotation = np.zeros((len(times), 4), dtype="<f4")
        rotation[:, axis] = np.sin(angle / 2)
        rotation[:, 3] = np.cos(angle / 2)
        sampler = len(clip["samplers"])
        clip["samplers"].append({"input": time_accessor, "output": accessor(rotation, "VEC4"), "interpolation": "LINEAR"})
        clip["channels"].append({"sampler": sampler, "target": {"node": joint + 1, "path": "rotation"}})
    document["animations"] = [clip]
    document["buffers"] = [{"byteLength": len(binary)}]
    encoded = json.dumps(document, separators=(",", ":")).encode()
    encoded += b" " * (-len(encoded) % 4)
    binary.extend(b"\0" * (-len(binary) % 4))
    with destination.open("wb") as stream:
        stream.write(struct.pack("<4sII", b"glTF", 2, 28 + len(encoded) + len(binary)))
        stream.write(struct.pack("<II", len(encoded), 0x4E4F534A))
        stream.write(encoded)
        stream.write(struct.pack("<II", len(binary), 0x004E4942))
        stream.write(binary)
    print(json.dumps({"output": str(destination), "vertices": len(positions), "bones": len(joints), "visemes": names, "bytes": destination.stat().st_size}))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("destination", type=Path)
    args = parser.parse_args()
    rig(args.source, args.destination)
