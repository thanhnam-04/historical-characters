import { test } from "node:test";
import assert from "node:assert/strict";
import { AvatarCache } from "../src/services/avatarRuntime.js";

function viewer(bytes = 10) {
  return {
    usable: true,
    suspended: false,
    destroyed: false,
    canReuse() {
      return this.usable && !this.destroyed;
    },
    estimateBytes() {
      return bytes;
    },
    suspend() {
      this.suspended = true;
    },
    destroy() {
      this.destroyed = true;
    },
  };
}

test("returning to an idle model reuses its viewer, including an A-B-A switch", (t) => {
  const cache = new AvatarCache();
  t.after(() => cache.clear());
  const first = viewer(),
    second = viewer();
  cache.keep("A", first);
  cache.keep("B", second);
  assert.equal(cache.entries.get("A").expires, Infinity);
  assert.equal(cache.entries.get("A").timer, undefined);
  assert(first.suspended && second.suspended);
  assert.equal(cache.take("A"), first);
  assert.equal(cache.take("A"), null);
  assert.equal(cache.take("B"), second);
  assert(!first.destroyed && !second.destroyed);
});

test("idle viewers are evicted by both memory and count; oversized models are released", (t) => {
  const cache = new AvatarCache({ maxEntries: 2, maxBytes: 25 });
  t.after(() => cache.clear());
  const first = viewer(10),
    second = viewer(10),
    third = viewer(10),
    large = viewer(26);
  cache.keep("A", first);
  cache.keep("B", second);
  cache.keep("C", third);
  assert(first.destroyed);
  cache.keep("large", large);
  assert(large.destroyed);
  assert.equal(cache.take("B"), second);
  const medium = viewer(20);
  cache.keep("medium", medium);
  assert(third.destroyed);
  assert.equal(cache.take("medium"), medium);
});

test("expired and lost WebGL contexts cannot be reused", async (t) => {
  const cache = new AvatarCache({ ttl: 10 });
  t.after(() => cache.clear());
  const expired = viewer();
  cache.keep("expired", expired);
  await new Promise((resolve) => setTimeout(resolve, 30));
  assert(expired.destroyed);
  assert.equal(cache.take("expired"), null);
  const lost = viewer();
  cache.keep("lost", lost);
  lost.usable = false;
  assert.equal(cache.take("lost"), null);
  assert(lost.destroyed);
  const loading = viewer();
  loading.usable = false;
  cache.keep("loading", loading);
  assert(loading.destroyed);
});
