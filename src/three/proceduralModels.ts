import * as THREE from 'three';
import type { ModelArchetype } from '../types/game';
import { disposeObject3D } from './disposeObject3D';
import { createCreatureModel } from './models/creatureModels';
import { createEnemyModel } from './models/enemyModels';
import {
  countModelTriangles,
  createStarCrown,
  type ProceduralRigParts,
} from './models/modelUtils';

export const proceduralModels = {
  createCreatureModel,
  createEnemyModel,
};

const ENEMY_ARCHETYPES = new Set<ModelArchetype>([
  'enemy_scout',
  'enemy_wisp',
  'enemy_armored',
  'enemy_boss',
  'enemy_healer',
  'enemy_splitter',
  'enemy_fragment',
  'enemy_berranteiro',
  'enemy_escudeco',
  'enemy_desatador',
  'enemy_quebra_selo',
  'enemy_rastreiro',
]);

const triangleCountCache = new Map<string, number>();

function stampRestTransform(obj: THREE.Object3D | undefined): void {
  if (!obj) return;
  obj.userData.restPos = obj.position.clone();
  obj.userData.restRot = obj.rotation.clone();
  obj.userData.restScale = obj.scale.clone();
}

export function buildProceduralModel(
  archetype: ModelArchetype,
  primaryColor: string,
  accentColor: string,
  unitSeed = 0,
  formLevel = 1,
): ProceduralRigParts {
  const root = new THREE.Group();
  root.name = `RigRoot_${archetype}`;

  const legs: THREE.Object3D[] = [];
  const out = ENEMY_ARCHETYPES.has(archetype)
    ? createEnemyModel(archetype, primaryColor, accentColor, legs)
    : createCreatureModel(archetype, primaryColor, accentColor, legs, formLevel);

  const body = out.mesh;
  body.name = 'BodyGroup';
  root.add(body);

  let spawnPoint = body.getObjectByName('SpawnPoint');
  if (!spawnPoint) {
    spawnPoint = new THREE.Object3D();
    spawnPoint.name = 'SpawnPoint';
    spawnPoint.position.set(0, 0.45, 0.36);
    body.add(spawnPoint);
  }

  const starCrown = out.starCrown ?? createStarCrown(3);
  if (!starCrown.parent) {
    body.add(starCrown);
  }

  const tailSegments = out.tailSegments ?? [];
  const faintMarks = out.faintMarks ?? [];

  stampRestTransform(body);
  stampRestTransform(out.head);
  stampRestTransform(out.bulbOrBack);
  stampRestTransform(out.weaponArm);
  stampRestTransform(out.armL);
  stampRestTransform(out.armR);
  stampRestTransform(out.earL);
  stampRestTransform(out.earR);
  stampRestTransform(out.eyeL);
  stampRestTransform(out.eyeR);
  stampRestTransform(out.mouth);
  stampRestTransform(out.accessory);
  for (const leg of legs) stampRestTransform(leg);
  for (const seg of tailSegments) stampRestTransform(seg);

  return {
    root,
    body,
    mesh: body,
    archetype,
    unitSeed,
    formLevel,
    head: out.head,
    bulbOrBack: out.bulbOrBack,
    weaponArm: out.weaponArm,
    armL: out.armL,
    armR: out.armR,
    earL: out.earL,
    earR: out.earR,
    eyeL: out.eyeL,
    eyeR: out.eyeR,
    mouth: out.mouth,
    accessory: out.accessory,
    legs,
    tailSegments,
    faintMarks,
    faceMesh: out.faceMesh,
    faceMaterials: out.faceMaterials,
    fxRing: out.fxRing,
    spawnPoint,
    starCrown,
  };
}

export function getProceduralTriangleCount(
  archetype: ModelArchetype,
  primaryColor: string,
  accentColor: string,
  formLevel = 1,
): number {
  const key = `${archetype}:${primaryColor}:${accentColor}:${formLevel}`;
  const cached = triangleCountCache.get(key);
  if (cached !== undefined) return cached;

  const rig = buildProceduralModel(archetype, primaryColor, accentColor, 0, formLevel);
  const count = countModelTriangles(rig.root);
  disposeObject3D(rig.root, { disposeTextures: false, disposeGeometries: false });
  triangleCountCache.set(key, count);
  return count;
}
