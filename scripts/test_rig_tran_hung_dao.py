"""Structural checks on an exported rig; run after rig_tran_hung_dao.py."""

import json
from pathlib import Path
import struct
import sys

import numpy as np


def verify(path):
    with path.open("rb") as stream:
        assert struct.unpack("<4sII", stream.read(12)) == (b"glTF", 2, path.stat().st_size)
        size, kind = struct.unpack("<II", stream.read(8))
        assert kind == 0x4E4F534A
        document = json.loads(stream.read(size))
        size, kind = struct.unpack("<II", stream.read(8))
        assert kind == 0x004E4942
        binary = stream.read(size)
        assert len(binary) == size

    def read(index):
        entry = document["accessors"][index]
        columns = {"SCALAR": 1, "VEC3": 3, "VEC4": 4, "MAT4": 16}[entry["type"]]
        dtype = {5126: "<f4", 5123: "<u2"}[entry["componentType"]]
        if "bufferView" not in entry:
            return np.zeros((entry["count"], columns), dtype=dtype)
        view = document["bufferViews"][entry["bufferView"]]
        return np.frombuffer(binary, dtype, entry["count"] * columns,
                             view.get("byteOffset", 0) + entry.get("byteOffset", 0)).reshape(-1, columns)

    for view in document["bufferViews"]:
        assert view.get("byteOffset", 0) % 4 == 0
        assert view.get("byteOffset", 0) + view["byteLength"] <= len(binary)
    primitive = document["meshes"][0]["primitives"][0]
    positions = read(primitive["attributes"]["POSITION"])
    indices = read(primitive["attributes"]["JOINTS_0"])
    weights = read(primitive["attributes"]["WEIGHTS_0"])
    assert len(indices) == len(weights) == len(positions)
    assert np.isfinite(weights).all() and (weights >= 0).all()
    assert np.allclose(weights.sum(axis=1), 1, atol=1e-6)
    skin = document["skins"][0]
    assert indices.max() < len(skin["joints"]) == 18
    # At rest, world joint matrix * inverse bind matrix must be identity.
    absolute = {}
    def visit(index, parent):
        node = document["nodes"][index]
        matrix = parent.copy()
        matrix[:3, 3] += node.get("translation", [0, 0, 0])
        absolute[index] = matrix
        for child in node.get("children", []):
            visit(child, matrix)
    visit(skin["skeleton"], np.eye(4))
    inverse = read(skin["inverseBindMatrices"]).reshape(-1, 4, 4).transpose(0, 2, 1)
    for i, joint in enumerate(skin["joints"]):
        assert np.allclose(absolute[joint] @ inverse[i], np.eye(4), atol=1e-6)
    names = document["meshes"][0]["extras"]["targetNames"]
    assert "jawOpen" in names and "viseme_aa" in names
    assert len(primitive["targets"]) == len(names) == 8
    for target in primitive["targets"]:
        entry = document["accessors"][target["POSITION"]]
        sparse = entry["sparse"]
        assert entry["count"] == len(positions)
        iv = document["bufferViews"][sparse["indices"]["bufferView"]]
        selected = np.frombuffer(binary, "<u4", sparse["count"], iv["byteOffset"])
        assert (np.diff(selected.astype("i8")) > 0).all() and selected.max() < len(positions)
        vv = document["bufferViews"][sparse["values"]["bufferView"]]
        values = np.frombuffer(binary, "<f4", sparse["count"] * 3, vv["byteOffset"]).reshape(-1, 3)
        assert np.isfinite(values).all() and np.max(abs(values)) < .005
        # Mouth morphs must leave the helmet, eyes, body and back untouched.
        affected = positions[selected]
        assert (abs(affected[:, 0]) < .025).all()
        assert (affected[:, 1] > .92).all() and (affected[:, 1] < .98).all()
        assert (affected[:, 2] > .042).all()
    clip = document["animations"][0]
    assert clip["name"] == "MOTION" and len(clip["channels"]) == 5
    for sampler in clip["samplers"]:
        times, rotations = read(sampler["input"]), read(sampler["output"])
        assert (np.diff(times[:, 0]) > 0).all()
        assert np.allclose(np.linalg.norm(rotations, axis=1), 1, atol=1e-6)
        assert np.allclose(rotations[0], rotations[-1], atol=1e-6)
    print("PASS: buffer bounds, normalized skin weights, rest pose, localized morphs and looping motion")


if __name__ == "__main__":
    verify(Path(sys.argv[1]))
