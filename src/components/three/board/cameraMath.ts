export interface CameraVec3 {
  x: number;
  y: number;
  z: number;
}

export interface CameraStageBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CameraPose {
  position: CameraVec3;
  target: CameraVec3;
}

export interface CameraFocusRequest {
  nonce: number;
  x: number;
  y: number;
  z: number;
}

export const CAMERA_FOV_DEG = 44;
export const CAMERA_MIN_DISTANCE = 2.5;
export const CAMERA_MAX_DISTANCE = 50;
export const CAMERA_DRAG_THRESHOLD_PX = 4;
export const CAMERA_PAN_MARGIN = 4.5;
export const CAMERA_TARGET_MIN_Y = -0.5;
export const CAMERA_TARGET_MAX_Y = 3.0;
export const CAMERA_RIGHT_DRAG_ZOOM_SPEED = 0.0055;
export const CAMERA_WHEEL_ZOOM_SPEED = 0.0012;
export const CAMERA_PAN_SPEED_FACTOR = 0.0018;
export const CAMERA_FOCUS_MAX_DISTANCE = 17.5;
export const CAMERA_FOCUS_LERP_SPEED = 5.5;
export const CAMERA_TAP_SUPPRESS_MS = 180;
export const CAMERA_CONTEXT_SUPPRESS_MS = 140;

export const CAMERA_KEYBOARD_PAN_SPEED = 14.0;
export const CAMERA_KEYBOARD_FAST_MULTIPLIER = 1.8;
export const CAMERA_KEYBOARD_ZOOM_SPEED = 10.0;

const DEG_TO_RAD = Math.PI / 180;
const TAN_HALF_V_FOV = Math.tan(CAMERA_FOV_DEG * 0.5 * DEG_TO_RAD);

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function computeFitPose(
  bounds: CameraStageBounds,
  aspect: number,
): { position: [number, number, number]; target: [number, number, number] } {
  const safeAspect = Math.max(0.38, aspect);
  const tanHalfH = TAN_HALF_V_FOV * safeAspect;
  const halfW = (bounds.maxX - bounds.minX) * 0.5;
  const halfD = (bounds.maxZ - bounds.minZ) * 0.5;
  const isPortrait = safeAspect < 1;

  const distForWidth = (halfW * 1.12) / tanHalfH;
  const distForDepth = (halfD * (isPortrait ? 1.38 : 1.24)) / TAN_HALF_V_FOV;
  const dist = Math.min(44, Math.max(16.5, distForWidth, distForDepth));

  const pitchFactorY = isPortrait ? 0.8 : 0.75;
  const pitchFactorZ = isPortrait ? 0.6 : 0.66;
  const targetZ = isPortrait ? 1.35 : 0.45;

  return {
    position: [
      0,
      Number((dist * pitchFactorY).toFixed(2)),
      Number((dist * pitchFactorZ).toFixed(2)),
    ],
    target: [0, 0.2, targetZ],
  };
}

export function clampCameraTargetToBounds(
  target: CameraVec3,
  bounds: CameraStageBounds,
): CameraVec3 {
  return {
    x: clamp(
      target.x,
      bounds.minX - CAMERA_PAN_MARGIN,
      bounds.maxX + CAMERA_PAN_MARGIN,
    ),
    y: clamp(target.y, CAMERA_TARGET_MIN_Y, CAMERA_TARGET_MAX_Y),
    z: clamp(
      target.z,
      bounds.minZ - CAMERA_PAN_MARGIN,
      bounds.maxZ + CAMERA_PAN_MARGIN,
    ),
  };
}

export function intersectRayWithGroundPlane(
  origin: CameraVec3,
  direction: CameraVec3,
  groundY: number,
): CameraVec3 | null {
  if (Math.abs(direction.y) < 1e-4) return null;
  const t = (groundY - origin.y) / direction.y;
  if (t <= 0 || t > 200) return null;
  return {
    x: origin.x + t * direction.x,
    y: groundY,
    z: origin.z + t * direction.z,
  };
}

export function computeRightDragDistance(
  currentDistance: number,
  deltaY: number,
): number {
  const clampedDeltaY = clamp(deltaY, -160, 160);
  const scale = Math.exp(clampedDeltaY * CAMERA_RIGHT_DRAG_ZOOM_SPEED);
  return clamp(
    currentDistance * scale,
    CAMERA_MIN_DISTANCE,
    CAMERA_MAX_DISTANCE,
  );
}

export function computeRightDragZoomPose(params: {
  position: CameraVec3;
  target: CameraVec3;
  deltaY: number;
}): CameraPose {
  const { position, target, deltaY } = params;
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const dist = Math.max(0.001, Math.hypot(dx, dy, dz));
  const nextDist = computeRightDragDistance(dist, deltaY);
  const ratio = nextDist / dist;

  return {
    position: {
      x: target.x + dx * ratio,
      y: target.y + dy * ratio,
      z: target.z + dz * ratio,
    },
    target: { ...target },
  };
}

export function computeCursorTargetedWheelZoomPose(params: {
  position: CameraVec3;
  target: CameraVec3;
  cursorGroundPoint: CameraVec3 | null;
  wheelDeltaY: number;
  bounds: CameraStageBounds;
  defaultCenterTarget?: CameraVec3;
}): CameraPose {
  const {
    position,
    target,
    cursorGroundPoint,
    wheelDeltaY,
    bounds,
    defaultCenterTarget = { x: 0, y: 0.2, z: 0.45 },
  } = params;

  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const currentDist = Math.max(0.001, Math.hypot(dx, dy, dz));
  const clampedWheel = clamp(wheelDeltaY, -240, 240);
  const zoomScale = Math.exp(clampedWheel * CAMERA_WHEEL_ZOOM_SPEED);
  const nextDist = clamp(
    currentDist * zoomScale,
    CAMERA_MIN_DISTANCE,
    CAMERA_MAX_DISTANCE,
  );
  const ratio = nextDist / currentDist;

  let rawTarget: CameraVec3 = { ...target };
  if (ratio < 1 && cursorGroundPoint) {
    const anchor = clampCameraTargetToBounds(
      { x: cursorGroundPoint.x, y: target.y, z: cursorGroundPoint.z },
      bounds,
    );
    rawTarget = {
      x: anchor.x + (target.x - anchor.x) * ratio,
      y: target.y,
      z: anchor.z + (target.z - anchor.z) * ratio,
    };
  } else if (ratio > 1) {
    const recenterPull = Math.min(0.28, (ratio - 1) * 0.55);
    rawTarget = {
      x: target.x + (defaultCenterTarget.x - target.x) * recenterPull,
      y: target.y,
      z: target.z + (defaultCenterTarget.z - target.z) * recenterPull,
    };
  }

  const nextTarget = clampCameraTargetToBounds(rawTarget, bounds);
  return {
    target: nextTarget,
    position: {
      x: nextTarget.x + dx * ratio,
      y: nextTarget.y + dy * ratio,
      z: nextTarget.z + dz * ratio,
    },
  };
}

export function computeBoundedPanPose(params: {
  position: CameraVec3;
  target: CameraVec3;
  deltaX: number;
  deltaY: number;
  bounds: CameraStageBounds;
}): CameraPose {
  const { position, target, deltaX, deltaY, bounds } = params;
  const offsetX = position.x - target.x;
  const offsetY = position.y - target.y;
  const offsetZ = position.z - target.z;
  const distance = Math.max(1, Math.hypot(offsetX, offsetY, offsetZ));

  let fwdX = target.x - position.x;
  let fwdZ = target.z - position.z;
  const fwdLen = Math.hypot(fwdX, fwdZ);
  if (fwdLen < 1e-4) {
    fwdX = 0;
    fwdZ = -1;
  } else {
    fwdX /= fwdLen;
    fwdZ /= fwdLen;
  }

  // Right vector in XZ plane: forward × worldUp(0, 1, 0) = (-fwdZ, 0, fwdX)
  const rightX = -fwdZ;
  const rightZ = fwdX;
  const speed = distance * CAMERA_PAN_SPEED_FACTOR;

  const rawTarget: CameraVec3 = {
    x: target.x - rightX * deltaX * speed + fwdX * deltaY * speed,
    y: target.y,
    z: target.z - rightZ * deltaX * speed + fwdZ * deltaY * speed,
  };
  const nextTarget = clampCameraTargetToBounds(rawTarget, bounds);

  return {
    target: nextTarget,
    position: {
      x: nextTarget.x + offsetX,
      y: nextTarget.y + offsetY,
      z: nextTarget.z + offsetZ,
    },
  };
}

export function computeFocusPoseForPoint(params: {
  position: CameraVec3;
  target: CameraVec3;
  focusPoint: CameraVec3;
  bounds: CameraStageBounds;
}): CameraPose {
  const { position, target, focusPoint, bounds } = params;
  const nextTarget = clampCameraTargetToBounds(focusPoint, bounds);
  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const currentDist = Math.max(0.001, Math.hypot(dx, dy, dz));
  const nextDist = clamp(
    Math.min(currentDist, CAMERA_FOCUS_MAX_DISTANCE),
    CAMERA_MIN_DISTANCE,
    CAMERA_MAX_DISTANCE,
  );
  const ratio = nextDist / currentDist;

  return {
    target: nextTarget,
    position: {
      x: nextTarget.x + dx * ratio,
      y: nextTarget.y + dy * ratio,
      z: nextTarget.z + dz * ratio,
    },
  };
}

export function computeKeyboardPanPose(params: {
  position: CameraVec3;
  target: CameraVec3;
  moveX: number;
  moveZ: number;
  bounds: CameraStageBounds;
  speed?: number;
  dt: number;
}): CameraPose {
  const {
    position,
    target,
    moveX,
    moveZ,
    bounds,
    speed = CAMERA_KEYBOARD_PAN_SPEED,
    dt,
  } = params;

  if (moveX === 0 && moveZ === 0) {
    return {
      position: { ...position },
      target: { ...target },
    };
  }

  const offsetX = position.x - target.x;
  const offsetY = position.y - target.y;
  const offsetZ = position.z - target.z;

  let fwdX = target.x - position.x;
  let fwdZ = target.z - position.z;
  const fwdLen = Math.hypot(fwdX, fwdZ);
  if (fwdLen > 1e-4) {
    fwdX /= fwdLen;
    fwdZ /= fwdLen;
  } else {
    fwdX = 0;
    fwdZ = -1;
  }

  const rightX = -fwdZ;
  const rightZ = fwdX;

  let dirX = rightX * moveX + fwdX * moveZ;
  let dirZ = rightZ * moveX + fwdZ * moveZ;
  const dirLen = Math.hypot(dirX, dirZ);
  if (dirLen > 1e-4) {
    dirX /= dirLen;
    dirZ /= dirLen;
  }

  const distanceToMove = speed * Math.min(dt, 0.1);
  const rawTarget: CameraVec3 = {
    x: target.x + dirX * distanceToMove,
    y: target.y,
    z: target.z + dirZ * distanceToMove,
  };

  const nextTarget = clampCameraTargetToBounds(rawTarget, bounds);

  return {
    target: nextTarget,
    position: {
      x: nextTarget.x + offsetX,
      y: nextTarget.y + offsetY,
      z: nextTarget.z + offsetZ,
    },
  };
}

export function computeKeyboardZoomPose(params: {
  position: CameraVec3;
  target: CameraVec3;
  zoomDelta: number;
  speed?: number;
  dt: number;
  minDist?: number;
  maxDist?: number;
}): CameraPose {
  const {
    position,
    target,
    zoomDelta,
    speed = CAMERA_KEYBOARD_ZOOM_SPEED,
    dt,
    minDist = CAMERA_MIN_DISTANCE,
    maxDist = CAMERA_MAX_DISTANCE,
  } = params;

  if (zoomDelta === 0) {
    return {
      position: { ...position },
      target: { ...target },
    };
  }

  const dx = position.x - target.x;
  const dy = position.y - target.y;
  const dz = position.z - target.z;
  const currentDist = Math.max(0.001, Math.hypot(dx, dy, dz));
  const change = Math.sign(zoomDelta) * speed * Math.min(dt, 0.1);
  const nextDist = clamp(currentDist + change, minDist, maxDist);
  const ratio = nextDist / currentDist;

  return {
    target: { ...target },
    position: {
      x: target.x + dx * ratio,
      y: target.y + dy * ratio,
      z: target.z + dz * ratio,
    },
  };
}

