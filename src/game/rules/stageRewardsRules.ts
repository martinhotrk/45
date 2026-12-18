import { STAGES } from '../constants';
import type {
  StageId,
  StageProgressRecord,
  StageStarRating,
  StageVictoryRewardBreakdown,
} from '../../types/game';

export const INITIAL_CENTELHAS = 0;
export const CENTELHAS_FIRST_CLEAR = 100;
export const CENTELHAS_PER_NEW_STAR = 25;
export const CENTELHAS_BOSS_FIRST_WIN = 300;
export const CENTELHAS_REPLAY_BONUS = 0;
export const STAR_TWO_MIN_LIVES = 10;
export const MAX_STAGE_STARS = 3;

export function computeVictoryStars(
  lives: number,
  leakedCount: number,
): 1 | 2 | 3 {
  if (leakedCount <= 0) {
    return 3;
  }
  if (lives >= STAR_TWO_MIN_LIVES) {
    return 2;
  }
  return 1;
}

export function doesStageHaveBoss(stageId: StageId): boolean {
  const stage = STAGES[stageId];
  if (!stage) return false;
  return stage.waves.some(
    (wave) =>
      Boolean(wave.isBossWave) ||
      wave.groups.some((group) => group.kind === 'boss'),
  );
}

export function clampStageStars(value: unknown): StageStarRating {
  if (value === 3) return 3;
  if (value === 2) return 2;
  if (value === 1) return 1;
  return 0;
}

export function resolveStageVictoryRewards(params: {
  stageId: StageId;
  lives: number;
  leakedCount: number;
  currentCentelhas: number;
  stageProgress?: Record<string, StageProgressRecord>;
}): {
  breakdown: StageVictoryRewardBreakdown;
  nextStageProgress: Record<string, StageProgressRecord>;
  nextCentelhas: number;
} {
  const {
    stageId,
    lives,
    leakedCount,
    currentCentelhas,
    stageProgress = {},
  } = params;

  const safeBalance = Number.isFinite(currentCentelhas)
    ? Math.max(0, Math.floor(currentCentelhas))
    : INITIAL_CENTELHAS;
  const prevRecord = stageProgress[stageId];
  const prevCleared = Boolean(prevRecord?.cleared);
  const previousBestStars = clampStageStars(prevRecord?.bestStars);
  const prevBossClaimed = Boolean(prevRecord?.bossBonusClaimed);

  const starsEarned = computeVictoryStars(lives, leakedCount);
  const nextBestStars = Math.max(previousBestStars, starsEarned) as 1 | 2 | 3;

  const isFirstClear = !prevCleared;
  const firstClearBonus = isFirstClear ? CENTELHAS_FIRST_CLEAR : 0;

  const newStarsCount = Math.max(0, nextBestStars - previousBestStars);
  const newStarsBonus = newStarsCount * CENTELHAS_PER_NEW_STAR;

  const isBossStage = doesStageHaveBoss(stageId);
  const bossFirstWinBonus =
    isBossStage && !prevBossClaimed ? CENTELHAS_BOSS_FIRST_WIN : 0;

  const replayBonus = CENTELHAS_REPLAY_BONUS;
  const totalCentelhasEarned =
    firstClearBonus + newStarsBonus + bossFirstWinBonus + replayBonus;
  const nextBalance = safeBalance + totalCentelhasEarned;

  const nextStageProgress: Record<string, StageProgressRecord> = {
    ...stageProgress,
    [stageId]: {
      cleared: true,
      bestStars: nextBestStars,
      bossBonusClaimed: prevBossClaimed || isBossStage,
    },
  };

  return {
    breakdown: {
      stageId,
      starsEarned,
      previousBestStars,
      isFirstClear,
      firstClearBonus,
      newStarsCount,
      newStarsBonus,
      isBossStage,
      bossFirstWinBonus,
      replayBonus,
      totalCentelhasEarned,
      nextBalance,
    },
    nextStageProgress,
    nextCentelhas: nextBalance,
  };
}
