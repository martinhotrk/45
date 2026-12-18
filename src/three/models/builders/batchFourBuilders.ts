import * as THREE from 'three';
import { buildBeekeeper } from './beekeeperBuilder';
import { buildTideMaster } from './tideMasterBuilder';
import { buildAlchemist } from './alchemistBuilder';
import { buildShadowVigilante } from './shadowVigilanteBuilder';

export { buildBeekeeper, buildTideMaster, buildAlchemist, buildShadowVigilante };

export interface BatchFourModelContext {
  primaryColor: string;
  accentColor: string;
}

function createStandaloneSpawnPoint(): THREE.Object3D & {
  set: (x: number, y: number, z: number) => void;
} {
  const spawnPoint = new THREE.Object3D() as THREE.Object3D & {
    set: (x: number, y: number, z: number) => void;
  };
  spawnPoint.set = function (x: number, y: number, z: number) {
    this.position.set(x, y, z);
  };
  return spawnPoint;
}

export function buildBeekeeperModel(ctx: BatchFourModelContext): THREE.Group {
  const body = new THREE.Group();
  buildBeekeeper({
    body,
    spawnPoint: createStandaloneSpawnPoint(),
    legs: [],
    primaryColor: ctx.primaryColor,
    accentColor: ctx.accentColor,
  });
  return body;
}

export function buildTideMasterModel(ctx: BatchFourModelContext): THREE.Group {
  const body = new THREE.Group();
  buildTideMaster({
    body,
    spawnPoint: createStandaloneSpawnPoint(),
    legs: [],
    primaryColor: ctx.primaryColor,
    accentColor: ctx.accentColor,
  });
  return body;
}

export function buildAlchemistModel(ctx: BatchFourModelContext): THREE.Group {
  const body = new THREE.Group();
  buildAlchemist({
    body,
    spawnPoint: createStandaloneSpawnPoint(),
    legs: [],
    primaryColor: ctx.primaryColor,
    accentColor: ctx.accentColor,
  });
  return body;
}

export function buildShadowVigilanteModel(ctx: BatchFourModelContext): THREE.Group {
  const body = new THREE.Group();
  buildShadowVigilante({
    body,
    spawnPoint: createStandaloneSpawnPoint(),
    legs: [],
    primaryColor: ctx.primaryColor,
    accentColor: ctx.accentColor,
  });
  return body;
}
