import React, { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { STAGES } from '../../../game/constants';
import type { StageId } from '../../../types/game';
import {
  CAMERA_CONTEXT_SUPPRESS_MS,
  CAMERA_DRAG_THRESHOLD_PX,
  CAMERA_FOCUS_LERP_SPEED,
  CAMERA_KEYBOARD_FAST_MULTIPLIER,
  CAMERA_KEYBOARD_PAN_SPEED,
  CAMERA_KEYBOARD_ZOOM_SPEED,
  CAMERA_MAX_DISTANCE,
  CAMERA_MIN_DISTANCE,
  CAMERA_TAP_SUPPRESS_MS,
  clampCameraTargetToBounds,
  computeBoundedPanPose,
  computeCursorTargetedWheelZoomPose,
  computeFitPose,
  computeFocusPoseForPoint,
  computeKeyboardPanPose,
  computeKeyboardZoomPose,
  computeRightDragZoomPose,
  intersectRayWithGroundPlane,
  type CameraVec3,
} from './cameraMath';

export interface CameraFocusRequest {
  nonce: number;
  x: number;
  y: number;
  z: number;
}

interface CameraRigProps {
  stageId: StageId;
  isTitleMode: boolean;
  cameraPresetNonce: number;
  isSoftwareGl: boolean;
  focusRequest?: CameraFocusRequest | null;
  suppressBoardTapRef: React.MutableRefObject<boolean>;
}

interface RightDragSession {
  pointerId: number;
  startX: number;
  startY: number;
  lastX: number;
  lastY: number;
  movedBeyondThreshold: boolean;
  shiftLocked: boolean;
}

interface FocusAnimationState {
  startPos: THREE.Vector3;
  startTarget: THREE.Vector3;
  endPos: THREE.Vector3;
  endTarget: THREE.Vector3;
  progress: number;
}

const TOUCH_CONTROLS = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};
const MOUSE_BUTTONS = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
};
const DEFAULT_TARGET: [number, number, number] = [0, 0.2, 0.45];

export const CameraRig: React.FC<CameraRigProps> = ({
  stageId,
  isTitleMode,
  cameraPresetNonce,
  isSoftwareGl,
  focusRequest,
  suppressBoardTapRef,
}) => {
  const { camera, gl, events, invalidate } = useThree();
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const lastResetRef = useRef(cameraPresetNonce);
  const lastStageRef = useRef(stageId);
  const lastAspectBucketRef = useRef<string | null>(null);
  const lastFocusNonceRef = useRef<number>(0);

  const focusAnimRef = useRef<FocusAnimationState | null>(null);
  const rightDragRef = useRef<RightDragSession | null>(null);
  const didRightDragRecentlyRef = useRef(false);
  const rightDragTimerRef = useRef<number | null>(null);
  const tapSuppressTimerRef = useRef<number | null>(null);
  const activePointerIdsRef = useRef<Set<number>>(new Set());
  const multiTouchActiveRef = useRef(false);
  const keysDownRef = useRef<Set<string>>(new Set());
  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcVecRef = useRef(new THREE.Vector2());

  const scheduleClearTapSuppression = () => {
    if (tapSuppressTimerRef.current !== null) {
      window.clearTimeout(tapSuppressTimerRef.current);
    }
    tapSuppressTimerRef.current = window.setTimeout(() => {
      suppressBoardTapRef.current = false;
      tapSuppressTimerRef.current = null;
    }, CAMERA_TAP_SUPPRESS_MS);
  };

  useEffect(() => {
    if (isTitleMode) return;
    const canvasDom = gl.domElement;
    const eventRoot =
      events.connected instanceof HTMLElement ? events.connected : canvasDom;
    canvasDom.style.touchAction = 'none';
    eventRoot.style.touchAction = 'none';
    const stage = STAGES[stageId];

    const cancelFocusAnim = () => {
      focusAnimRef.current = null;
    };

    const markRightDragContextSuppressed = () => {
      didRightDragRecentlyRef.current = true;
      if (rightDragTimerRef.current !== null) {
        window.clearTimeout(rightDragTimerRef.current);
      }
      rightDragTimerRef.current = window.setTimeout(() => {
        didRightDragRecentlyRef.current = false;
        rightDragTimerRef.current = null;
      }, CAMERA_CONTEXT_SUPPRESS_MS);
    };

    const handlePointerDown = (e: PointerEvent) => {
      activePointerIdsRef.current.add(e.pointerId);
      if (activePointerIdsRef.current.size >= 2) {
        multiTouchActiveRef.current = true;
        suppressBoardTapRef.current = true;
        cancelFocusAnim();
      }

      if (e.pointerType === 'mouse' && e.button === 2) {
        cancelFocusAnim();
        rightDragRef.current = {
          pointerId: e.pointerId,
          startX: e.clientX,
          startY: e.clientY,
          lastX: e.clientX,
          lastY: e.clientY,
          movedBeyondThreshold: false,
          shiftLocked: e.shiftKey,
        };
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const session = rightDragRef.current;
      const controls = controlsRef.current;
      if (!session || session.pointerId !== e.pointerId || !controls) return;

      if (!session.movedBeyondThreshold) {
        const dist = Math.hypot(
          e.clientX - session.startX,
          e.clientY - session.startY,
        );
        if (dist <= CAMERA_DRAG_THRESHOLD_PX) return;
        session.movedBeyondThreshold = true;
        didRightDragRecentlyRef.current = true;
        suppressBoardTapRef.current = true;
      }

      const deltaX = e.clientX - session.lastX;
      const deltaY = e.clientY - session.lastY;
      session.lastX = e.clientX;
      session.lastY = e.clientY;

      const curPos: CameraVec3 = {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      };
      const curTarget: CameraVec3 = {
        x: controls.target.x,
        y: controls.target.y,
        z: controls.target.z,
      };

      const isPan = e.shiftKey || session.shiftLocked;
      const nextPose = isPan
        ? computeBoundedPanPose({
            position: curPos,
            target: curTarget,
            deltaX,
            deltaY,
            bounds: stage.bounds,
          })
        : computeRightDragZoomPose({
            position: curPos,
            target: curTarget,
            deltaY,
          });

      camera.position.set(
        nextPose.position.x,
        nextPose.position.y,
        nextPose.position.z,
      );
      controls.target.set(nextPose.target.x, nextPose.target.y, nextPose.target.z);
      controls.update();
      if (isSoftwareGl) invalidate();
    };

    const handlePointerEnd = (e: PointerEvent) => {
      activePointerIdsRef.current.delete(e.pointerId);
      if (activePointerIdsRef.current.size === 0 && multiTouchActiveRef.current) {
        multiTouchActiveRef.current = false;
        scheduleClearTapSuppression();
      }

      const session = rightDragRef.current;
      if (session && session.pointerId === e.pointerId) {
        if (session.movedBeyondThreshold) {
          markRightDragContextSuppressed();
          scheduleClearTapSuppression();
        }
        rightDragRef.current = null;
      }
    };

    const handleWheel = (e: WheelEvent) => {
      const controls = controlsRef.current;
      if (!controls) return;
      cancelFocusAnim();
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      const rect = canvasDom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      ndcVecRef.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycasterRef.current.setFromCamera(ndcVecRef.current, camera);
      const groundPoint = intersectRayWithGroundPlane(
        raycasterRef.current.ray.origin,
        raycasterRef.current.ray.direction,
        stage.gridLayout.grassTopY,
      );

      const isPortrait = rect.width < rect.height;
      const nextPose = computeCursorTargetedWheelZoomPose({
        position: {
          x: camera.position.x,
          y: camera.position.y,
          z: camera.position.z,
        },
        target: {
          x: controls.target.x,
          y: controls.target.y,
          z: controls.target.z,
        },
        cursorGroundPoint: groundPoint,
        wheelDeltaY: e.deltaY,
        bounds: stage.bounds,
        defaultCenterTarget: { x: 0, y: 0.2, z: isPortrait ? 1.35 : 0.45 },
      });

      camera.position.set(
        nextPose.position.x,
        nextPose.position.y,
        nextPose.position.z,
      );
      controls.target.set(nextPose.target.x, nextPose.target.y, nextPose.target.z);
      controls.update();
      if (isSoftwareGl) invalidate();
    };

    const handleContextMenu = (e: MouseEvent) => {
      const dragged =
        Boolean(rightDragRef.current?.movedBeyondThreshold) ||
        didRightDragRecentlyRef.current;
      e.stopPropagation();
      e.stopImmediatePropagation();
      if (dragged) {
        e.preventDefault();
        didRightDragRecentlyRef.current = false;
      }
    };

    const isInputElement = (el: EventTarget | null): boolean => {
      if (!(el instanceof HTMLElement)) return false;
      const tag = el.tagName.toLowerCase();
      return (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        el.isContentEditable
      );
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isInputElement(e.target)) return;

      if (
        (e.code === 'KeyR' && !e.ctrlKey && !e.metaKey && !e.altKey) ||
        e.code === 'Home'
      ) {
        e.preventDefault();
        cancelFocusAnim();
        const rect = canvasDom.getBoundingClientRect();
        const aspect =
          rect.width > 0 && rect.height > 0
            ? rect.width / rect.height
            : window.innerWidth / Math.max(1, window.innerHeight);
        const pose = computeFitPose(stage.bounds, aspect);
        camera.position.set(...pose.position);
        if (controlsRef.current) {
          controlsRef.current.target.set(...pose.target);
          controlsRef.current.update();
        }
        if (isSoftwareGl) invalidate();
        return;
      }

      if (
        e.code === 'KeyW' ||
        e.code === 'KeyA' ||
        e.code === 'KeyS' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'KeyQ' ||
        e.code === 'KeyE' ||
        e.code === 'Equal' ||
        e.code === 'Minus' ||
        e.code === 'NumpadAdd' ||
        e.code === 'NumpadSubtract' ||
        e.code === 'PageUp' ||
        e.code === 'PageDown' ||
        e.code === 'ShiftLeft' ||
        e.code === 'ShiftRight'
      ) {
        cancelFocusAnim();
        keysDownRef.current.add(e.code);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysDownRef.current.delete(e.code);
    };

    const handleWindowBlur = () => {
      keysDownRef.current.clear();
    };

    eventRoot.addEventListener('pointerdown', handlePointerDown, { capture: true });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerEnd);
    window.addEventListener('pointercancel', handlePointerEnd);
    eventRoot.addEventListener('wheel', handleWheel, { passive: false, capture: true });
    eventRoot.addEventListener('contextmenu', handleContextMenu, { capture: true });
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      eventRoot.removeEventListener('pointerdown', handlePointerDown, { capture: true });
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerEnd);
      window.removeEventListener('pointercancel', handlePointerEnd);
      eventRoot.removeEventListener('wheel', handleWheel, { capture: true });
      eventRoot.removeEventListener('contextmenu', handleContextMenu, { capture: true });
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      keysDownRef.current.clear();
      activePointerIdsRef.current.clear();
      rightDragRef.current = null;
      if (rightDragTimerRef.current !== null) {
        window.clearTimeout(rightDragTimerRef.current);
      }
      if (tapSuppressTimerRef.current !== null) {
        window.clearTimeout(tapSuppressTimerRef.current);
      }
    };
  }, [
    isTitleMode,
    stageId,
    gl,
    events.connected,
    camera,
    invalidate,
    isSoftwareGl,
    suppressBoardTapRef,
  ]);

  useEffect(() => {
    if (isTitleMode || !focusRequest || focusRequest.nonce === lastFocusNonceRef.current) {
      return;
    }
    const controls = controlsRef.current;
    if (!controls) return;
    lastFocusNonceRef.current = focusRequest.nonce;

    const targetPose = computeFocusPoseForPoint({
      position: {
        x: camera.position.x,
        y: camera.position.y,
        z: camera.position.z,
      },
      target: {
        x: controls.target.x,
        y: controls.target.y,
        z: controls.target.z,
      },
      focusPoint: {
        x: focusRequest.x,
        y: focusRequest.y,
        z: focusRequest.z,
      },
      bounds: STAGES[stageId].bounds,
    });

    if (isSoftwareGl) {
      camera.position.set(
        targetPose.position.x,
        targetPose.position.y,
        targetPose.position.z,
      );
      controls.target.set(
        targetPose.target.x,
        targetPose.target.y,
        targetPose.target.z,
      );
      controls.update();
      invalidate();
      return;
    }

    focusAnimRef.current = {
      startPos: camera.position.clone(),
      startTarget: controls.target.clone(),
      endPos: new THREE.Vector3(
        targetPose.position.x,
        targetPose.position.y,
        targetPose.position.z,
      ),
      endTarget: new THREE.Vector3(
        targetPose.target.x,
        targetPose.target.y,
        targetPose.target.z,
      ),
      progress: 0,
    };
  }, [focusRequest, isTitleMode, stageId, camera, isSoftwareGl, invalidate]);

  useFrame((state, delta) => {
    const aspect = state.size.width / Math.max(1, state.size.height);
    const isPortrait = aspect < 1;
    const aspectBucket = `${isPortrait ? 'p' : 'l'}-${Math.round(aspect * 20)}`;

    if (isTitleMode) {
      const t = state.clock.elapsedTime * 0.2;
      const radius = isPortrait ? 19.5 : 13.4;
      state.camera.position.x = Math.sin(t) * radius;
      state.camera.position.z = Math.cos(t) * radius;
      state.camera.position.y = isPortrait ? 14.2 : 9.6;
      state.camera.lookAt(0, 0.2, 0.2);
      return;
    }

    if (
      lastAspectBucketRef.current !== aspectBucket ||
      lastResetRef.current !== cameraPresetNonce ||
      lastStageRef.current !== stageId
    ) {
      lastAspectBucketRef.current = aspectBucket;
      lastResetRef.current = cameraPresetNonce;
      lastStageRef.current = stageId;
      focusAnimRef.current = null;

      const pose = computeFitPose(STAGES[stageId].bounds, aspect);
      state.camera.position.set(...pose.position);
      if (controlsRef.current) {
        controlsRef.current.target.set(...pose.target);
        controlsRef.current.update();
      }
    }

    const controls = controlsRef.current;
    if (!controls) return;

    const anim = focusAnimRef.current;
    if (anim) {
      anim.progress = Math.min(1, anim.progress + Math.min(delta, 0.05) * CAMERA_FOCUS_LERP_SPEED);
      const eased = 1 - Math.pow(1 - anim.progress, 3);
      state.camera.position.lerpVectors(anim.startPos, anim.endPos, eased);
      controls.target.lerpVectors(anim.startTarget, anim.endTarget, eased);
      controls.update();
      if (anim.progress >= 1) {
        focusAnimRef.current = null;
      }
      return;
    }

    const keys = keysDownRef.current;
    if (keys.size > 0) {
      let moveX = 0;
      let moveZ = 0;
      let zoomDelta = 0;

      if (keys.has('KeyA') || keys.has('ArrowLeft')) moveX -= 1;
      if (keys.has('KeyD') || keys.has('ArrowRight')) moveX += 1;
      if (keys.has('KeyW') || keys.has('ArrowUp')) moveZ += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) moveZ -= 1;

      if (
        keys.has('KeyE') ||
        keys.has('Equal') ||
        keys.has('NumpadAdd') ||
        keys.has('PageUp')
      ) {
        zoomDelta -= 1;
      }
      if (
        keys.has('KeyQ') ||
        keys.has('Minus') ||
        keys.has('NumpadSubtract') ||
        keys.has('PageDown')
      ) {
        zoomDelta += 1;
      }

      if (moveX !== 0 || moveZ !== 0 || zoomDelta !== 0) {
        focusAnimRef.current = null;
        const isFast = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const dt = Math.min(delta, 0.05);

        let curPos: CameraVec3 = {
          x: state.camera.position.x,
          y: state.camera.position.y,
          z: state.camera.position.z,
        };
        let curTarget: CameraVec3 = {
          x: controls.target.x,
          y: controls.target.y,
          z: controls.target.z,
        };

        if (moveX !== 0 || moveZ !== 0) {
          const panSpeed =
            CAMERA_KEYBOARD_PAN_SPEED *
            (isFast ? CAMERA_KEYBOARD_FAST_MULTIPLIER : 1);
          const panned = computeKeyboardPanPose({
            position: curPos,
            target: curTarget,
            moveX,
            moveZ,
            bounds: STAGES[stageId].bounds,
            speed: panSpeed,
            dt,
          });
          curPos = panned.position;
          curTarget = panned.target;
        }

        if (zoomDelta !== 0) {
          const zoomSpeed =
            CAMERA_KEYBOARD_ZOOM_SPEED *
            (isFast ? CAMERA_KEYBOARD_FAST_MULTIPLIER : 1);
          const zoomed = computeKeyboardZoomPose({
            position: curPos,
            target: curTarget,
            zoomDelta,
            speed: zoomSpeed,
            dt,
            minDist: CAMERA_MIN_DISTANCE,
            maxDist: CAMERA_MAX_DISTANCE,
          });
          curPos = zoomed.position;
          curTarget = zoomed.target;
        }

        state.camera.position.set(curPos.x, curPos.y, curPos.z);
        controls.target.set(curTarget.x, curTarget.y, curTarget.z);
        controls.update();
        if (isSoftwareGl) invalidate();
      }
    }

    if (!isSoftwareGl) {
      controls.update();
    }

    const clamped = clampCameraTargetToBounds(
      {
        x: controls.target.x,
        y: controls.target.y,
        z: controls.target.z,
      },
      STAGES[stageId].bounds,
    );
    if (
      clamped.x !== controls.target.x ||
      clamped.y !== controls.target.y ||
      clamped.z !== controls.target.z
    ) {
      const dx = clamped.x - controls.target.x;
      const dy = clamped.y - controls.target.y;
      const dz = clamped.z - controls.target.z;
      controls.target.set(clamped.x, clamped.y, clamped.z);
      state.camera.position.set(
        state.camera.position.x + dx,
        state.camera.position.y + dy,
        state.camera.position.z + dz,
      );
      controls.update();
    }
  });

  if (isTitleMode) return null;

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enablePan
      enableZoom
      enableDamping={!isSoftwareGl}
      dampingFactor={0.08}
      minDistance={CAMERA_MIN_DISTANCE}
      maxDistance={CAMERA_MAX_DISTANCE}
      minPolarAngle={Math.PI * 0.05}
      maxPolarAngle={Math.PI * 0.47}
      mouseButtons={MOUSE_BUTTONS}
      touches={TOUCH_CONTROLS}
      target={DEFAULT_TARGET}
      onStart={() => {
        focusAnimRef.current = null;
        if (activePointerIdsRef.current.size >= 2) {
          multiTouchActiveRef.current = true;
          suppressBoardTapRef.current = true;
        }
      }}
    />
  );
};
