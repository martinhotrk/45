import * as THREE from 'three';
import { buildEnemyArmored, buildEnemyBoss } from './builders/enemiesHeavy';
import { buildEnemyScout, buildEnemyWisp } from './builders/enemiesLight';
import {
  buildEnemyFragment,
  buildEnemyHealer,
  buildEnemySplitter,
} from './builders/enemiesSupport';
import {
  buildEnemyBerranteiro,
  buildEnemyDesatador,
  buildEnemyEscudeco,
  buildEnemyQuebraSelo,
  buildEnemyRastreiro,
} from './builders/enemiesNew';
import type { ModelBuildContext, ModelBuildOutput } from './modelUtils';

export function createEnemyModel(
  enemyType: string,
  primaryColor: string,
  accentColor: string,
  externalLegs?: THREE.Object3D[],
): ModelBuildOutput & { mesh: THREE.Group } {
  const body = new THREE.Group();
  body.name = 'BodyGroup';

  const spawnPoint = new THREE.Object3D() as THREE.Object3D & {
    set: (x: number, y: number, z: number) => void;
  };
  spawnPoint.name = 'SpawnPoint';
  spawnPoint.set = function (x: number, y: number, z: number) {
    this.position.set(x, y, z);
  };

  const legs: THREE.Object3D[] = externalLegs ?? [];
  const ctx: ModelBuildContext = {
    body,
    spawnPoint,
    legs,
    primaryColor,
    accentColor,
  };

  let res: ModelBuildOutput;
  switch (enemyType) {
    case 'enemy_wisp':
    case 'assovio':
      res = buildEnemyWisp(ctx);
      break;
    case 'enemy_scout':
    case 'tiquim':
      res = buildEnemyScout(ctx);
      break;
    case 'enemy_armored':
    case 'lajota':
      res = buildEnemyArmored(ctx);
      break;
    case 'enemy_boss':
    case 'bordao':
      res = buildEnemyBoss(ctx);
      break;
    case 'enemy_healer':
    case 'sussurio':
      res = buildEnemyHealer(ctx);
      break;
    case 'enemy_splitter':
    case 'cascalho':
      res = buildEnemySplitter(ctx);
      break;
    case 'enemy_fragment':
    case 'cascalho-frag':
      res = buildEnemyFragment(ctx);
      break;
    case 'enemy_berranteiro':
    case 'berranteiro':
      res = buildEnemyBerranteiro(ctx);
      break;
    case 'enemy_escudeco':
    case 'escudeco':
      res = buildEnemyEscudeco(ctx);
      break;
    case 'enemy_desatador':
    case 'desatador':
      res = buildEnemyDesatador(ctx);
      break;
    case 'enemy_quebra_selo':
    case 'quebra_selo':
      res = buildEnemyQuebraSelo(ctx);
      break;
    case 'enemy_rastreiro':
    case 'rastreiro':
      res = buildEnemyRastreiro(ctx);
      break;
    default:
      res = buildEnemyScout(ctx);
      break;
  }

  if (!spawnPoint.parent) {
    body.add(spawnPoint);
  }

  return {
    ...res,
    mesh: res.mesh || body,
    legs,
  };
}
