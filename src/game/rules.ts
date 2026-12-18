export {
  applyUnitXp,
  canAddUnitToSpecialTeam,
  canAddUnitToTeam,
  canRecruitSpeciesCopy,
  computeActiveSynergies,
  computeEffectiveUnitStats,
  computeRawSupportAuraForSlot,
  computeSupportAuraForSlot,
  countSpeciesInActiveTeam,
  countSpeciesInTeam,
  countSpeciesOwned,
  getCharacterDef,
  getStageUnlockReward,
  getUnitCategory,
  getXpThresholdForStar,
  isUnitXpUpgradeReady,
  type StageUnlockReward,
} from './rules/progressionRules';
export {
  distanceToSegment2D,
  isValidTowerPlacement,
  samplePathPosition,
} from './rules/placementRules';
export {
  ROOT_POST_IMMUNITY_SECONDS,
  canCaptureEnemy,
  computeDamageAgainstEnemy,
  computeRasanteDistanceMultiplier,
  createCascalhoFragments,
  createEnemyForWave,
  getAttackEffectiveness,
  getEffectiveRootDurationForEnemy,
  getEffectiveSlowForEnemy,
  getEnemyLeakLives,
  isEnemyInRange,
  isEnemyKindCapturable,
  isFrontalHitOnEnemy,
  resolveEscudecoShieldBlock,
  selectTargetEnemy,
  tryApplyRootToEnemy,
} from './rules/combatRules';
export {
  applySpecialPowerOnHit,
  computeFocusDamageMultiplier,
} from './rules/powerRules';
export {
  ALCHEMY_MIXTURE_COLORS,
  ALCHEMY_MIXTURE_NAMES,
  applyTargetMarkState,
  applyWetState,
  getEffectiveSpecialPowerInfo,
  isPowerEvolutionActive,
  resolveWetElementalReaction,
} from './rules/batchFourPowerRules';
export {
  applyEvolvedSpecialPowerOnHit,
  getEffectiveActivatableKind,
  getEffectiveMaxEnergy,
  isPactarioContractEnabled,
  type EffectiveActivatableKind,
} from './rules/evolvedPowerRules';
export {
  applyDamageToGuardian,
  clearTauntFromUnit,
  computeGuardianMaxHp,
  getEnemyAttackDamage,
  getOrInitGuardianHealth,
  recoverGuardiansBetweenWaves,
  syncPlacedTowerHealth,
  tickGuardianTimers,
  tryTriggerCamouflageEvade,
  tryTriggerElasticReflex,
  tryTriggerEvolutionDeflect,
} from './rules/guardianCombatRules';
export {
  BRIDGE_CURRENT_ZONE,
  PALM_COVE_STAGE_ID,
  getBridgeCurrentZoneForStage,
  getRiverCurrentSpeedMultiplier,
  isInsideBridgeCurrentZone,
  type BridgeCurrentZone,
} from './rules/riverCurrentRules';
export {
  resolveBoardCellInteraction,
  type BoardCellInteraction,
  type BoardCursorMode,
} from './rules/boardInteractionRules';
export {
  clearVineLink,
  detonateCocoonBurst,
  getEffectivePowerEvolution,
  isCipoalhoV2Active,
  onEnemyDamagedByNonRecursiveSource,
  tickCipoalhoV2EnemyStatuses,
  tryCastCipoalhoV2Power,
} from './rules/cipoalhoV2Rules';
export {
  castLanternaGuardia,
  castRastroDeBrasa,
  isLamparimV2Active,
  stepGuardianLanterns,
} from './rules/lamparimV2Rules';
export {
  CENTELHAS_BOSS_FIRST_WIN,
  CENTELHAS_FIRST_CLEAR,
  CENTELHAS_PER_NEW_STAR,
  CENTELHAS_REPLAY_BONUS,
  INITIAL_CENTELHAS,
  MAX_STAGE_STARS,
  STAR_TWO_MIN_LIVES,
  clampStageStars,
  computeVictoryStars,
  doesStageHaveBoss,
  resolveStageVictoryRewards,
} from './rules/stageRewardsRules';


