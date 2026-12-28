import assert from 'node:assert/strict';
import test from 'node:test';
import { buildSinglePointGlassFracture } from './glassFracture';

test('buildSinglePointGlassFracture tiles the full viewport seamlessly from any click point', () => {
  const w = 1280;
  const h = 720;
  const scene = buildSinglePointGlassFracture(w, h, 420, 270);

  assert.ok(scene.shards.length >= 55, 'Expected rich single-point glass shard mesh');
  assert.ok(scene.cracks.length >= 75, 'Expected radial & cross fracture crack lines');
  assert.ok(scene.splinters.length >= 20, 'Expected impact micro-splinters');

  let totalArea = 0;
  for (const shard of scene.shards) {
    assert.ok(shard.localVerts.length >= 3, 'Each shard must be a valid polygon');
    assert.ok(shard.area > 0, 'Each shard must have positive area');
    // Verify no outward pop-out velocity blast
    assert.ok(Math.abs(shard.vx) <= 10, 'Shards should slip gently rather than pop out');
    totalArea += shard.area;
  }

  assert.ok(
    Math.abs(totalArea - w * h) < 25,
    `Expected total shard area (${totalArea.toFixed(1)}) to match viewport (${w * h})`
  );
});

test('pieces below and near the impact point drop before upper glass pieces', () => {
  const scene = buildSinglePointGlassFracture(1280, 720, 640, 360);
  const belowNear = scene.shards.filter((s) => s.cy >= 360 && s.distFromImpact < 220);
  const topEdge = scene.shards.filter((s) => s.cy < 120);

  assert.ok(belowNear.length > 0 && topEdge.length > 0);

  const avgBelowDelay =
    belowNear.reduce((sum, s) => sum + s.releaseDelay, 0) / belowNear.length;
  const avgTopDelay =
    topEdge.reduce((sum, s) => sum + s.releaseDelay, 0) / topEdge.length;

  assert.ok(
    avgBelowDelay < avgTopDelay,
    'Shards near/below impact should drop before upper unsupported shards'
  );
});
