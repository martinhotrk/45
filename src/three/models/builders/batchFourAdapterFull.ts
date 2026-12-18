import type { ModelBuildContext, ModelBuildOutput } from '../modelUtils';
import {
  buildBeekeeper,
  buildTideMaster,
  buildAlchemist,
  buildShadowVigilante,
} from './batchFourBuilders';

export function buildBeekeeperAdapter(ctx: ModelBuildContext): ModelBuildOutput {
  return buildBeekeeper(ctx);
}

export function buildTideMasterAdapter(ctx: ModelBuildContext): ModelBuildOutput {
  return buildTideMaster(ctx);
}

export function buildAlchemistAdapter(ctx: ModelBuildContext): ModelBuildOutput {
  return buildAlchemist(ctx);
}

export function buildShadowVigilanteAdapter(ctx: ModelBuildContext): ModelBuildOutput {
  return buildShadowVigilante(ctx);
}
