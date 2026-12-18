import * as THREE from 'three';
import { buildCofrelo } from './builders/cofreloModel';
import { buildElasticHero } from './builders/elasticHero';
import { buildEmberLantern, buildShellChime } from './builders/emberShell';
import { buildFloraCrest } from './builders/floraCrest';
import { buildLunarGolem } from './builders/lunarGolem';
import { buildMistGuardian } from './builders/mistGuardian';
import { buildPactScribe } from './builders/pactScribe';
import { buildPotiraArcher } from './builders/potiraArcher';
import { buildGaleHarpist, buildPrismSentinel } from './builders/prismGale';
import { buildVineDrummer, buildVoltGlider } from './builders/voltDrum';
import {
  buildBeekeeper,
  buildTideMaster,
  buildAlchemist,
  buildShadowVigilante,
} from './builders/batchFourBuilders';
import type { ModelBuildContext, ModelBuildOutput } from './modelUtils';

export function createCreatureModel(
  creatureId: string,
  primaryColor: string,
  accentColor: string,
  externalLegs?: THREE.Object3D[],
  formLevel = 1,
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
    formLevel,
  };

  let res: ModelBuildOutput;
  switch (creatureId) {
    case 'cipoalho':
    case 'flora_crest':
      res = buildFloraCrest(ctx);
      break;
    case 'lamparim':
    case 'ember_lantern':
      res = buildEmberLantern(ctx);
      break;
    case 'conchelo':
    case 'shell_chime':
      res = buildShellChime(ctx);
      break;
    case 'zunzal':
    case 'volt_glider':
      res = buildVoltGlider(ctx);
      break;
    case 'bumbatu':
    case 'vine_drummer':
      res = buildVineDrummer(ctx);
      break;
    case 'quartzico':
    case 'prism_sentinel':
      res = buildPrismSentinel(ctx);
      break;
    case 'birutim':
    case 'gale_harpist':
      res = buildGaleHarpist(ctx);
      break;
    case 'nevoar':
    case 'mist_guardian':
      res = buildMistGuardian(ctx);
      break;
    case 'lunalito':
    case 'lunar_golem':
      res = buildLunarGolem(ctx);
      break;
    case 'dobrim':
    case 'elastic_hero':
      res = buildElasticHero(ctx);
      break;
    case 'pactario':
    case 'pact_scribe':
      res = buildPactScribe(ctx);
      break;
    case 'potira':
    case 'forest_archer':
      res = buildPotiraArcher(ctx);
      break;
    case 'cofrelo':
    case 'treasure_shell':
      res = buildCofrelo(ctx);
      break;
    case 'melirio':
    case 'beekeeper':
      res = buildBeekeeper(ctx);
      break;
    case 'marulhinho':
    case 'tide_master':
      res = buildTideMaster(ctx);
      break;
    case 'alquimista':
    case 'alchemist':
      res = buildAlchemist(ctx);
      break;
    case 'penumbrim':
    case 'shadow_vigilante':
      res = buildShadowVigilante(ctx);
      break;
    default:
      res = buildFloraCrest(ctx);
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
