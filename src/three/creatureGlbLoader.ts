import { parseGlbArrayBuffer, type ParsedGlbResult } from './glbManager';
import type { GlbCustomAsset } from '../types/game';

const LOCAL_CREATURE_GLB_BASE = '/models/criaturas';

export const BUNDLED_CREATURE_GLB_IDS = new Set<string>();

export function hasBundledCreatureGlb(characterId: string): boolean {
  return BUNDLED_CREATURE_GLB_IDS.has(characterId);
}

export interface GlbIntegrationReport {
  totalRequested: number;
  validatedCount: number;
  missingOrFailed: number;
  details: {
    id: string;
    status: 'validated' | 'missing' | 'error';
    scale?: number;
  }[];
}

const rawBufferCache = new Map<string, ArrayBuffer>();
const failedIdSet = new Set<string>();

/**
 * Carrega um GLB local de `/models/criaturas/<characterId>.glb` quando explicitamente empacotado.
 * Por padrão todas as criaturas usam modelos 3D originais próprios (sem skins de terceiros).
 */
export async function loadLocalCreatureGlb(
  characterId: string,
): Promise<GlbCustomAsset | null> {
  if (!hasBundledCreatureGlb(characterId) || failedIdSet.has(characterId)) {
    return null;
  }

  let buffer: ArrayBuffer | null = rawBufferCache.get(characterId) ?? null;

  if (!buffer) {
    const url = `${LOCAL_CREATURE_GLB_BASE}/${characterId}.glb`;
    try {
      const response = await fetch(url);
      if (response.ok) {
        const contentType = response.headers.get('content-type') ?? '';
        // Vite SPA fallback pode devolver text/html com 200 quando o arquivo não existe
        if (!contentType.includes('text/html')) {
          const ab = await response.arrayBuffer();
          if (ab && ab.byteLength >= 100) {
            buffer = ab;
            rawBufferCache.set(characterId, ab);
          }
        }
      }
    } catch {
      // Sem arquivo local: segue para fallback procedural
    }
  }

  if (!buffer) {
    failedIdSet.add(characterId);
    return null;
  }

  try {
    const objectUrl = URL.createObjectURL(
      new Blob([buffer], { type: 'model/gltf-binary' }),
    );
    const parsed: ParsedGlbResult = await parseGlbArrayBuffer(
      buffer,
      objectUrl,
      characterId,
    );

    return {
      characterId,
      fileName: `${characterId}.glb`,
      objectUrl,
      buffer,
      detectedClips: parsed.detectedClips,
      hasSpawnPoint: parsed.hasSpawnPoint,
      spawnPointLocal: parsed.spawnPointLocal,
      normalizedScale: parsed.normalizedScale,
    };
  } catch {
    failedIdSet.add(characterId);
    return null;
  }
}

export async function auditCreatureGlbs(
  roster: { id: string }[],
): Promise<GlbIntegrationReport> {
  let validatedCount = 0;
  let missingOrFailed = 0;
  const details: GlbIntegrationReport['details'] = [];

  for (const char of roster) {
    const asset = await loadLocalCreatureGlb(char.id);
    if (asset) {
      validatedCount++;
      details.push({
        id: char.id,
        status: 'validated',
        scale: asset.normalizedScale,
      });
    } else {
      missingOrFailed++;
      details.push({ id: char.id, status: 'missing' });
    }
  }

  return {
    totalRequested: roster.length,
    validatedCount,
    missingOrFailed,
    details,
  };
}
