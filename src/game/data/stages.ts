import type { StageDef, StageId } from '../../types/game';
import { STAGES_PART_1 } from './stagesPart1';

export { CHAPTER_META, type ChapterMeta } from './stagesPart1';
export const STAGES: Record<StageId, StageDef> = STAGES_PART_1;

export const PATH_WAYPOINTS = STAGES['kenney-valley'].waypoints;
export const MAP_OBSTACLES = STAGES['kenney-valley'].obstacles;
