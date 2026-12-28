import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LEFT_EYE_IDX,
  MOUTH_IDX,
  HEAD_IDX,
  computeEAR,
  computeMAR,
  computeHeadPitchRatio,
} from '../src/utils/earMarCalculator.js';

function makeLandmarks(overrides = {}) {
  const arr = Array.from({ length: 468 }, () => ({ x: 0, y: 0 }));
  for (const [k, v] of Object.entries(overrides)) {
    arr[Number(k)] = v;
  }
  return arr;
}

test('computeEAR returns higher value for open eye vs closed eye', () => {
  const open = makeLandmarks({
    [LEFT_EYE_IDX[0]]: { x: 0.2, y: 0.5 },
    [LEFT_EYE_IDX[1]]: { x: 0.23, y: 0.45 },
    [LEFT_EYE_IDX[2]]: { x: 0.27, y: 0.45 },
    [LEFT_EYE_IDX[3]]: { x: 0.3, y: 0.5 },
    [LEFT_EYE_IDX[4]]: { x: 0.27, y: 0.55 },
    [LEFT_EYE_IDX[5]]: { x: 0.23, y: 0.55 },
  });

  const closed = makeLandmarks({
    [LEFT_EYE_IDX[0]]: { x: 0.2, y: 0.5 },
    [LEFT_EYE_IDX[1]]: { x: 0.23, y: 0.495 },
    [LEFT_EYE_IDX[2]]: { x: 0.27, y: 0.495 },
    [LEFT_EYE_IDX[3]]: { x: 0.3, y: 0.5 },
    [LEFT_EYE_IDX[4]]: { x: 0.27, y: 0.505 },
    [LEFT_EYE_IDX[5]]: { x: 0.23, y: 0.505 },
  });

  const openEar = computeEAR(open, LEFT_EYE_IDX);
  const closedEar = computeEAR(closed, LEFT_EYE_IDX);
  assert.ok(openEar > 0.3, `Expected openEar > 0.3, got ${openEar}`);
  assert.ok(closedEar < 0.15, `Expected closedEar < 0.15, got ${closedEar}`);
});

test('computeMAR detects yawning vs closed mouth', () => {
  const yawn = makeLandmarks({
    [MOUTH_IDX.top]: { x: 0.5, y: 0.65 },
    [MOUTH_IDX.bottom]: { x: 0.5, y: 0.85 },
    [MOUTH_IDX.left]: { x: 0.4, y: 0.75 },
    [MOUTH_IDX.right]: { x: 0.6, y: 0.75 },
  });
  assert.ok(computeMAR(yawn) > 0.8);
});

test('computeHeadPitchRatio increases when head nods down', () => {
  const normal = makeLandmarks({
    [HEAD_IDX.forehead]: { x: 0.5, y: 0.2 },
    [HEAD_IDX.nose]: { x: 0.5, y: 0.5 },
    [HEAD_IDX.chin]: { x: 0.5, y: 0.8 },
  });
  const nodded = makeLandmarks({
    [HEAD_IDX.forehead]: { x: 0.5, y: 0.2 },
    [HEAD_IDX.nose]: { x: 0.5, y: 0.65 },
    [HEAD_IDX.chin]: { x: 0.5, y: 0.8 },
  });
  assert.ok(computeHeadPitchRatio(normal) < 0.6);
  assert.ok(computeHeadPitchRatio(nodded) > 0.7);
});
