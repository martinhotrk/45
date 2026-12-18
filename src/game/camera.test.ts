import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  CAMERA_PAN_MARGIN,
  clampCameraTargetToBounds,
  computeBoundedPanPose,
  computeCursorTargetedWheelZoomPose,
  computeFitPose,
  computeFocusPoseForPoint,
  computeRightDragZoomPose,
  intersectRayWithGroundPlane,
} from '../components/three/board/cameraMath';
import { STAGES } from './constants';

const STAGE1_BOUNDS = STAGES['kenney-valley'].bounds;

test('Right-drag vertical zoom moves in on upward drag, out on downward drag, and respects distance limits', () => {
  const startPose = {
    position: { x: 0, y: 12, z: 10 },
    target: { x: 0, y: 0.2, z: 0.45 },
  };
  const startDist = Math.hypot(
    startPose.position.x - startPose.target.x,
    startPose.position.y - startPose.target.y,
    startPose.position.z - startPose.target.z,
  );

  const zoomedIn = computeRightDragZoomPose({ ...startPose, deltaY: -80 });
  const inDist = Math.hypot(
    zoomedIn.position.x - zoomedIn.target.x,
    zoomedIn.position.y - zoomedIn.target.y,
    zoomedIn.position.z - zoomedIn.target.z,
  );
  assert.ok(inDist < startDist, 'Upward drag (deltaY < 0) must zoom in');
  assert.ok(inDist >= CAMERA_MIN_DISTANCE);

  const zoomedOut = computeRightDragZoomPose({ ...startPose, deltaY: 120 });
  const outDist = Math.hypot(
    zoomedOut.position.x - zoomedOut.target.x,
    zoomedOut.position.y - zoomedOut.target.y,
    zoomedOut.position.z - zoomedOut.target.z,
  );
  assert.ok(outDist > startDist, 'Downward drag (deltaY > 0) must zoom out');
  assert.ok(outDist <= CAMERA_MAX_DISTANCE);

  const extremeIn = computeRightDragZoomPose({
    position: { x: 0, y: 5, z: 6 },
    target: { x: 0, y: 0, z: 0 },
    deltaY: -1000,
  });
  const minClampedDist = Math.hypot(
    extremeIn.position.x,
    extremeIn.position.y,
    extremeIn.position.z,
  );
  assert.ok(Math.abs(minClampedDist - CAMERA_MIN_DISTANCE) < 1e-4);
});

test('Cursor-targeted wheel zoom pulls target toward hovered ground point while bounded', () => {
  const rayHit = intersectRayWithGroundPlane(
    { x: 0, y: 10, z: 10 },
    { x: 0.2, y: -0.7, z: -0.6 },
    0.27,
  );
  assert.ok(rayHit !== null);
  assert.ok(Math.abs(rayHit.y - 0.27) < 1e-4);

  const pose = computeCursorTargetedWheelZoomPose({
    position: { x: 0, y: 14, z: 12 },
    target: { x: 0, y: 0.2, z: 0.45 },
    cursorGroundPoint: { x: 4.5, y: 0.27, z: -2.5 },
    wheelDeltaY: -160,
    bounds: STAGE1_BOUNDS,
  });
  assert.ok(pose.target.x > 0, 'Zooming in pulls camera target toward cursor X');
  assert.ok(pose.target.z < 0.45, 'Zooming in pulls camera target toward cursor Z');
});

test('Shift+right-drag pan stays clamped within stage bounds and preserves camera offset', () => {
  const startPos = { x: 0, y: 12, z: 10 };
  const startTarget = { x: 0, y: 0.2, z: 0.45 };
  const panned = computeBoundedPanPose({
    position: startPos,
    target: startTarget,
    deltaX: -4000,
    deltaY: 4000,
    bounds: STAGE1_BOUNDS,
  });

  assert.ok(panned.target.x <= STAGE1_BOUNDS.maxX + CAMERA_PAN_MARGIN);
  assert.ok(panned.target.z >= STAGE1_BOUNDS.minZ - CAMERA_PAN_MARGIN);

  const startDist = Math.hypot(
    startPos.x - startTarget.x,
    startPos.y - startTarget.y,
    startPos.z - startTarget.z,
  );
  const pannedDist = Math.hypot(
    panned.position.x - panned.target.x,
    panned.position.y - panned.target.y,
    panned.position.z - panned.target.z,
  );
  assert.ok(Math.abs(pannedDist - startDist) < 1e-4);
});

test('Unit focus and fit pose compute valid bounded targets', () => {
  const fitPortrait = computeFitPose(STAGE1_BOUNDS, 390 / 844);
  const fitDesktop = computeFitPose(STAGE1_BOUNDS, 1440 / 900);
  assert.ok(fitPortrait.position[1] > fitDesktop.position[1]);

  const focused = computeFocusPoseForPoint({
    position: { x: 0, y: 24, z: 22 },
    target: { x: 0, y: 0.2, z: 0.45 },
    focusPoint: { x: 3.2, y: 0.62, z: -1.8 },
    bounds: STAGE1_BOUNDS,
  });
  assert.deepEqual(
    focused.target,
    clampCameraTargetToBounds({ x: 3.2, y: 0.62, z: -1.8 }, STAGE1_BOUNDS),
  );
  const focusedDist = Math.hypot(
    focused.position.x - focused.target.x,
    focused.position.y - focused.target.y,
    focused.position.z - focused.target.z,
  );
  assert.ok(focusedDist < 20);
});
