import * as THREE from 'three';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { disposeObject3D } from './disposeObject3D';
import { buildProceduralModel } from './proceduralModels';
import type { ModelArchetype } from '../types/game';

/**
 * Gera em memória um arquivo .GLB para qualquer criatura ou inimigo de Bibitopia
 * a partir do modelo procedural correspondente com os 6 clipes padrão de animação.
 */
export async function generateSampleCreatureGlb(
  archetype: ModelArchetype = 'flora_crest',
  primaryColor = '#22c55e',
  accentColor = '#15803d',
  characterId = 'creature',
): Promise<ArrayBuffer> {
  const rig = buildProceduralModel(archetype, primaryColor, accentColor);
  const exportRoot = rig.root;
  exportRoot.name = `${characterId}_Bibitopia`;

  const body = rig.body;
  const crest = rig.bulbOrBack;
  const head = rig.head;

  const idleClip = new THREE.AnimationClip('Idle', 1.6, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.8, 1.6],
      [0, 0, 0, 0, 0.03, 0, 0, 0, 0],
    ),
    ...(crest
      ? [
          new THREE.VectorKeyframeTrack(
            `${crest.name || (crest.name = 'CrestGroup')}.scale`,
            [0, 0.8, 1.6],
            [1, 1, 1, 1.06, 0.96, 1.06, 1, 1, 1],
          ),
        ]
      : []),
  ]);

  const walkClip = new THREE.AnimationClip('Walk', 0.8, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.2, 0.4, 0.6, 0.8],
      [0, 0, 0, 0, 0.06, 0, 0, 0, 0, 0, 0.06, 0, 0, 0, 0],
    ),
  ]);

  const attackBasicClip = new THREE.AnimationClip('Attack_Basic', 0.45, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.15, 0.45],
      [0, 0, 0, 0, 0.04, 0.16, 0, 0, 0],
    ),
    ...(head
      ? [
          new THREE.VectorKeyframeTrack(
            `${(head.name = 'HeadGroup')}.position`,
            [0, 0.15, 0.45],
            [0, 0.28, 0, 0, 0.32, 0.08, 0, 0.28, 0],
          ),
        ]
      : []),
  ]);

  const attackSpecialClip = new THREE.AnimationClip('Attack_Special', 0.8, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.3, 0.8],
      [0, 0, 0, 0, 0.18, 0, 0, 0, 0],
    ),
    ...(crest
      ? [
          new THREE.VectorKeyframeTrack(
            `${crest.name}.scale`,
            [0, 0.35, 0.8],
            [1, 1, 1, 1.35, 1.35, 1.35, 1, 1, 1],
          ),
        ]
      : []),
  ]);

  const evolveUpClip = new THREE.AnimationClip('Evolve_Up', 1.1, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.55, 1.1],
      [0, 0, 0, 0, 0.42, 0, 0, 0, 0],
    ),
    new THREE.VectorKeyframeTrack(
      `${body.name}.scale`,
      [0, 0.55, 1.1],
      [1, 1, 1, 1.25, 1.25, 1.25, 1, 1, 1],
    ),
  ]);

  const faintClip = new THREE.AnimationClip('Faint', 0.6, [
    new THREE.VectorKeyframeTrack(
      `${body.name}.position`,
      [0, 0.6],
      [0, 0, 0, 0, -0.18, 0],
    ),
    new THREE.VectorKeyframeTrack(
      `${body.name}.scale`,
      [0, 0.6],
      [1, 1, 1, 0.3, 0.15, 0.3],
    ),
  ]);

  const exporter = new GLTFExporter();
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        exportRoot,
        (res) => {
          if (res instanceof ArrayBuffer) {
            resolve(res);
          } else {
            const json = JSON.stringify(res);
            resolve(new TextEncoder().encode(json).buffer);
          }
        },
        (err) => reject(err),
        {
          binary: true,
          animations: [
            idleClip,
            walkClip,
            attackBasicClip,
            attackSpecialClip,
            evolveUpClip,
            faintClip,
          ],
        },
      );
    });
  } finally {
    disposeObject3D(exportRoot);
  }
}
