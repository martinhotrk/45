export type UnitCategory = 'Padrão' | 'Elementares' | 'Heróis';

export type UnitClass =
  | 'Atirador'
  | 'Ataque em Área'
  | 'Suporte de Campo'
  | 'Caçador de Pesados';

export type FactionGroup =
  | 'Fera'
  | 'Místico'
  | 'Combate'
  | 'Aço';

export type TargetingMode = 'first' | 'strong' | 'last' | 'close';

export type ModelArchetype =
  | 'flora_crest'
  | 'ember_lantern'
  | 'shell_chime'
  | 'volt_glider'
  | 'vine_drummer'
  | 'prism_sentinel'
  | 'gale_harpist'
  | 'mist_guardian'
  | 'lunar_golem'
  | 'elastic_hero'
  | 'pact_scribe'
  | 'treasure_shell'
  | 'forest_archer'
  | 'enemy_scout'
  | 'enemy_armored'
  | 'enemy_wisp'
  | 'enemy_boss'
  | 'enemy_healer'
  | 'enemy_splitter'
  | 'enemy_fragment'
  | 'enemy_berranteiro'
  | 'enemy_escudeco'
  | 'enemy_desatador'
  | 'enemy_quebra_selo'
  | 'enemy_rastreiro'
  | 'beekeeper'
  | 'tide_master'
  | 'alchemist'
  | 'shadow_vigilante';

export type AnimationClipName =
  | 'Idle'
  | 'Walk'
  | 'Run'
  | 'Attack_Basic'
  | 'Attack_Special'
  | 'Evolve_Up'
  | 'Faint';

export type UnitAnimState =
  | 'Idle'
  | 'Walk'
  | 'Attack_Basic'
  | 'Attack_Special'
  | 'Evolve_Up'
  | 'Faint';

export type SpecialPowerKind =
  | 'rede_viva'
  | 'po_vagaluz'
  | 'knockback'
  | 'rasante'
  | 'armor_strip'
  | 'focus_cleave'
  | 'vento_favor'
  | 'veu'
  | 'gravity_call'
  | 'rescue_lasso'
  | 'execution'
  | 'telekinetic_stasis'
  | 'stun'
  | 'flecha_travessia'
  | 'swarm_harvest'
  | 'tide_wave'
  | 'alchemy_splash'
  | 'shadow_strike';

export type PassiveTraitKind =
  | 'couraca_cratera'
  | 'reflexo_elastico'
  | 'fundo_reserva';

export interface PassiveTraitConfig {
  kind: PassiveTraitKind;
  name: string;
  description: string;
  triggerHitRatio?: number;
  shieldGainRatio?: number;
  maxShieldRatio?: number;
  passiveRange?: number;
  cooldownSeconds: number;
}

export interface SpecialPowerConfig {
  kind: SpecialPowerKind;
  knockbackAmount?: number; // Fração da trilha recuada (ex.: 0.06)
  stunDuration?: number; // Duração do atordoamento/enraizamento em segundos
  stunType?: 'stun' | 'freeze' | 'root';
  hazardRadius?: number; // Raio da zona de efeito na trilha em metros
  hazardDuration?: number; // Duração da zona em segundos
  hazardDps?: number; // Dano por segundo na zona
  hazardKind?: 'fire' | 'poison' | 'spore' | 'mud' | 'resonance';
  hazardSlow?: number; // Razão de lentidão (0..1)
  markDuration?: number; // Duração da marca Pó de Vaga-luz em segundos
  sparkRadius?: number; // Raio de faíscas ao morrer marcado
  sparkDamageRatio?: number; // Fração do dano base aplicada pelas faíscas
  distanceBonusMax?: number; // Bônus máximo por distância no Rasante
  speedBuffAmount?: number; // Bônus temporário não acumulável de cadência
  speedBuffDuration?: number; // Duração do bônus de cadência em segundos
  incomingDamageAmp?: number; // Amplificação não acumulável de dano sofrido no Véu
  executionThreshold?: number; // Fração de HP (ex.: 0.4) para dano de execução
  armorStripDuration?: number; // Duração da quebra de armadura em segundos
  tauntRadius?: number; // Raio do pulso de provocação (Chamado da Gravidade)
  tauntDuration?: number; // Duração da provocação em segundos
  rescueRange?: number; // Alcance do resgate tático (Laço de Resgate)
  cooldownSeconds?: number; // Cooldown explícito para habilidades ativáveis
  pierceLength?: number; // Extensão mínima da linha reta da Flecha de Travessia
  pierceHalfWidth?: number; // Meia-largura do corredor de perfuração em linha reta
  pierceDamageRatio?: number; // Fração do dano especial aplicada aos alvos atravessados
  bonusGold?: number; // Melírio geração de ouro
  rootDuration?: number;
  pushBackDistance?: number; // Marulhinho onda de maré
  slowFactor?: number;
  duration?: number;
  splashRadius?: number; // Alquimista frascos
  armorBreak?: number;
  poisonDps?: number;
  criticalMultiplier?: number; // Penumbrim vigilante
  smokeDuration?: number;
}

export interface PowerEvolutionConfig {
  id: string;
  name: string;
  replacesPowerName: string;
  description: string;
  specialAttackName: string;
  specialDescription: string;
}

export interface CharacterDef {
  id: string;
  name: string;
  subtitle: string;
  unitCategory?: UnitCategory;
  roleLabel?: string;
  elementLabel?: string;
  unitClass: UnitClass;
  faction: FactionGroup;
  archetype: ModelArchetype;
  cost: number;
  baseDamage: number;
  attackSpeed: number; // Ataques por segundo
  range: number;
  rangePerStar?: number;
  bonusHp?: number;
  maxEnergy: number;
  basicAttackName: string;
  specialAttackName: string;
  specialDescription: string;
  specialPower?: SpecialPowerConfig;
  powerEvolution?: PowerEvolutionConfig;
  passiveTrait?: PassiveTraitConfig;
  primaryColor: string;
  accentColor: string;
  projectileColor: string;
  isCapturableArchetype?: boolean;
  appliesSlow?: number; // Razão de lentidão 0..1
  appliesPoisonDps?: number;
  splashRadius?: number;
  armorShredBonus?: number; // Bônus multiplicativo contra alvos blindados/chefes
  supportAuraBuff?: number; // Aura de dano/cadência para aliados próximos
}

export interface OwnedUnit {
  instanceId: string;
  characterId: string;
  starLevel: 1 | 2 | 3;
  xp: number;
  xpToNext: number;
  capturedFromWave?: number;
  evolvedPowerId?: string;
}

export interface BoardSlot {
  id: string;
  x: number;
  z: number;
  y: number;
}

export type ActNumber = 1 | 2 | 3 | 4 | 5;

export type BiomeType =
  | 'grassland'
  | 'snow'
  | 'forest'
  | 'arid'
  | 'graveyard'
  | 'coast'
  | 'town'
  | 'castle';

export type StageId = string;

export type StageAssetSource = 'v1' | 'v2' | 'kenney-mix';

export type KenneyCellKind =
  | 'build'
  | 'path'
  | 'start'
  | 'end'
  | 'water'
  | 'blocked';

export type KenneyRotDeg = 0 | 90 | 180 | 270;

export interface KenneyGridCell {
  col: number;
  row: number;
  kind: KenneyCellKind;
  model: string;
  rotYDeg: KenneyRotDeg;
  propModel?: string;
}

export interface KenneyMapLayout {
  cols: number;
  rows: number;
  tileSize: number;
  grassTopY: number;
  pathFloorY: number;
  startCell: { col: number; row: number };
  endCell: { col: number; row: number };
  cells: KenneyGridCell[];
}

export interface MapObstacle {
  id: string;
  x: number;
  z: number;
  radius: number;
  halfW?: number;
  halfD?: number;
  kind: 'pond' | 'tree' | 'rock' | 'bush' | 'gate' | 'base' | 'furniture' | 'crystal' | 'pillar';
  scale?: number;
}

export interface StageDef {
  id: StageId;
  actNumber: ActNumber;
  mapIndex: number;
  name: string;
  shortName: string;
  subtitle: string;
  biome: BiomeType;
  assetSource?: StageAssetSource;
  usedAssets?: string[];
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  pathClearance: number;
  waypoints: [number, number, number][];
  obstacles: MapObstacle[];
  waves: WaveDef[];
  gridLayout: KenneyMapLayout;
}

export interface PlacedTower {
  slotId: string;
  x: number;
  y: number;
  z: number;
  unitInstanceId: string;
  characterId: string;
  cooldown: number;
  energy: number;
  hp: number;
  maxHp: number;
  shield?: number;
  maxShield?: number;
  couracaCooldown?: number;
  passiveCooldown?: number;
  evadeFlashTimer?: number;
  specialCooldown?: number;
  tauntTimer?: number;
  incapacitated: boolean;
  hitFlashTimer?: number;
  animState: UnitAnimState;
  animNonce: number;
  facingYaw: number;
  evolveAnimTimer: number;
  targeting: TargetingMode;
  speedBuffTimer?: number;
  speedBuffAmount?: number;
  cadenceDebuffTimer?: number;
  cadenceDebuffAmount?: number;
  auraInterferenceTimer?: number;
  auraInterferenceAmount?: number;
  alchemyMixIndex?: number;
  camouflageTimer?: number;
  waxShieldTimer?: number;
  catalystBuffTimer?: number;
  catalystBuffAmount?: number;
  hatchShieldTimer?: number;
  hatchBlocksRemaining?: number;
  sonicShellTimer?: number;
  sonicBlocksRemaining?: number;
  breezeDeflectTimer?: number;
  breezeBlocksRemaining?: number;
  dewMistTimer?: number;
  dewBlocksRemaining?: number;
  impulseBuffTimer?: number;
  impulseBuffAmount?: number;
}

export type EnemyKind =
  | 'scout'
  | 'armored'
  | 'wisp'
  | 'boss'
  | 'healer'
  | 'splitter'
  | 'splitter_fragment'
  | 'berranteiro'
  | 'escudeco'
  | 'desatador'
  | 'quebra_selo'
  | 'rastreiro';

export type EnemyAttackPhase = 'moving' | 'windup' | 'commit';
export type EnemyHealPhase = 'idle' | 'windup';

export interface EnemyInstance {
  id: string;
  kind: EnemyKind;
  name: string;
  characterDefId: string;
  archetype: ModelArchetype;
  hp: number;
  maxHp: number;
  speed: number;
  armor: number;
  rewardGold: number;
  rewardXp: number;
  pathProgress: number; // 0..1 ao longo da trilha
  x: number;
  y: number;
  z: number;
  yaw: number;
  slowTimer: number;
  slowFactor: number;
  poisonTimer: number;
  poisonDps: number;
  stunTimer?: number;
  stunType?: 'stun' | 'freeze' | 'root';
  rootImmunityTimer?: number;
  armorStripTimer?: number;
  focusStacks?: number;
  focusSourceId?: string;
  fireflyMarkTimer?: number;
  fireflyMarkDamage?: number;
  fireflyMarkRadius?: number;
  fireflySourceUnitId?: string;
  veilDamageAmpTimer?: number;
  veilDamageAmp?: number;
  wetTimer?: number;
  wetSourceUnitId?: string;
  targetMarkTimer?: number;
  targetMarkBonus?: number;
  targetMarkSourceUnitId?: string;
  vineLinkPartnerId?: string | null;
  vineLinkTimer?: number;
  vineLinkSourceUnitId?: string;
  cocoonTimer?: number;
  cocoonAccumulatedDamage?: number;
  cocoonBurstRatio?: number;
  cocoonMaxBurstDamage?: number;
  cocoonSourceUnitId?: string;
  cocoonBurstRadius?: number;
  shieldHp?: number;
  shieldMaxHp?: number;
  shieldFlashTimer?: number;
  ccEscapeFlashTimer?: number;
  travelYaw?: number;
  abilityPhase?: 'idle' | 'windup' | 'commit';
  abilityCooldown?: number;
  abilityWarningTimer?: number;
  attackPhase?: EnemyAttackPhase;
  attackTargetSlotId?: string | null;
  attackTargetUnitId?: string | null;
  attackTimer?: number;
  attackCooldown?: number;
  attackYaw?: number;
  attackAoeX?: number;
  attackAoeZ?: number;
  attackAoeRadius?: number;
  tauntedByUnitId?: string | null;
  tauntTimer?: number;
  isFragment?: boolean;
  healPhase?: EnemyHealPhase;
  healTargetEnemyId?: string | null;
  healTimer?: number;
  healCooldown?: number;
  healWindowTimer?: number;
  healStacksInWindow?: number;
  damagedByUnitIds?: string[];
  fainting: boolean;
  faintTimer: number;
  hitFlashTimer: number;
  captured?: boolean;
  primaryColor: string;
  accentColor: string;
  scale: number;
  effectivenessNotice?: {
    text: string;
    timer: number;
    color?: string;
  };
}

export interface PendingCaptureChoice {
  token: string;
  enemyId: string;
  characterId: string;
  waveNumber: number;
  canRecruitCopy: boolean;
  recruitBlockReason?: string;
  existingUnitIds: string[];
}

export interface HazardZoneInstance {
  id: string;
  x: number;
  y: number;
  z: number;
  radius: number;
  duration: number;
  age: number;
  dps: number;
  slowFactor: number;
  kind:
    | 'fire'
    | 'poison'
    | 'spore'
    | 'mud'
    | 'resonance'
    | 'floral'
    | 'whirlpool'
    | 'acid'
    | 'smoke'
    | 'slow_gel'
    | 'lunar_anchor'
    | 'flare_beacon'
    | 'ember_trail';
  color: string;
  sourceCharacterId: string;
  sourceUnitInstanceId?: string;
  rootDuration?: number;
  rootedEnemyIds?: string[];
  incomingDamageAmp?: number;
  pullStrength?: number;
}

export interface GuardianLanternInstance {
  id: string;
  sourceUnitInstanceId: string;
  sourceCharacterId: string;
  x: number;
  y: number;
  z: number;
  duration: number;
  maxDuration: number;
  attackInterval: number;
  attackTimer: number;
  range: number;
  damage: number;
  color: string;
  lastShotAge?: number;
  lastTargetX?: number;
  lastTargetY?: number;
  lastTargetZ?: number;
}

export interface EnemyProjectileInstance {
  id: string;
  fromX: number;
  fromY: number;
  fromZ: number;
  x: number;
  y: number;
  z: number;
  targetUnitInstanceId: string;
  targetX: number;
  targetY: number;
  targetZ: number;
  speed: number;
  damage: number;
  color: string;
  sourceEnemyKind: EnemyKind;
}

export interface ProjectileInstance {
  id: string;
  fromX: number;
  fromY: number;
  fromZ: number;
  x: number;
  y: number;
  z: number;
  targetEnemyId: string;
  speed: number;
  damage: number;
  color: string;
  isSpecial: boolean;
  splashRadius: number;
  appliesSlow: number;
  appliesPoisonDps: number;
  sourceUnitInstanceId: string;
  kind: 'orb' | 'spores' | 'chime' | 'bolt' | 'drum' | 'prism' | 'gale' | 'veil' | 'arrow' | 'bee_swarm' | 'water_jet' | 'flask' | 'dart';
  specialPower?: SpecialPowerConfig;
  isEvolution?: boolean;
  alchemyMixIndex?: number;
}

export interface ParticleBurst {
  id: string;
  x: number;
  y: number;
  z: number;
  color: string;
  age: number;
  duration: number;
  scale: number;
  kind:
    | 'hit'
    | 'vine'
    | 'evolve'
    | 'capture'
    | 'faint'
    | 'special'
    | 'boss'
    | 'victory'
    | 'heal'
    | 'split';
}

export type PowerVfxKind =
  | 'rede_viva'
  | 'po_vagaluz'
  | 'firefly_sparks'
  | 'knockback'
  | 'rasante'
  | 'armor_strip'
  | 'vento_favor'
  | 'rescue_lasso'
  | 'gravity_call'
  | 'veu'
  | 'berranteiro_pulse'
  | 'quebra_selo_pulse'
  | 'escudeco_block'
  | 'escudeco_shatter'
  | 'desatador_break'
  | 'flecha_travessia'
  | 'swarm_harvest'
  | 'nectar_collect'
  | 'wax_shield'
  | 'tide_wave'
  | 'wet_shock'
  | 'wet_freeze'
  | 'whirlpool'
  | 'alchemy_splash'
  | 'catalyst_bench'
  | 'target_mark'
  | 'shadow_camouflage'
  | 'shadow_crit'
  | 'prism_wire'
  | 'semente_marcadora'
  | 'farol_brasa'
  | 'escotilha_blindada'
  | 'escotilha_deflect'
  | 'casco_ressonante'
  | 'casco_deflect'
  | 'baqueta_sismica'
  | 'brisa_desvio'
  | 'brisa_deflect'
  | 'nuvem_orvalho'
  | 'nuvem_deflect'
  | 'giro_eletrico'
  | 'flecha_sinalizadora'
  | 'ancora_lunar'
  | 'fita_impulso'
  | 'selo_anulacao'
  | 'cipo_elo'
  | 'casulo_de_raizes'
  | 'rastro_de_brasa'
  | 'lanterna_guardia';

export interface PowerVfxInstance {
  id: string;
  kind: PowerVfxKind;
  x: number;
  y: number;
  z: number;
  targetX?: number;
  targetY?: number;
  targetZ?: number;
  originX?: number;
  originY?: number;
  originZ?: number;
  targetSlotId?: string;
  targetEnemyId?: string;
  radius: number;
  intensity: number;
  color: string;
  age: number;
  duration: number;
}

export interface ActiveSynergy {
  faction: FactionGroup;
  count: number;
  tier: 0 | 2 | 3;
  bonusLabel: string;
  damageMult: number;
  attackSpeedMult: number;
  rangeBonus: number;
  energyGainBonus: number;
}

export interface WaveEnemyGroup {
  kind: EnemyKind;
  count: number;
  interval: number;
}

export interface WaveDef {
  waveNumber: number;
  title: string;
  groups: WaveEnemyGroup[];
  recommendedClass: UnitClass;
  recommendedFaction: FactionGroup;
  threatNote: string;
  isBossWave?: boolean;
}

export type MentorExpression = 'neutral' | 'alert' | 'excited';

export interface MentorMessage {
  id: string;
  title: string;
  text: string;
  expression: MentorExpression;
}

export interface GlbCustomAsset {
  characterId: string;
  fileName: string;
  objectUrl: string;
  buffer: ArrayBuffer;
  detectedClips: {
    name: string;
    duration: number;
    mappedRole: AnimationClipName | null;
  }[];
  hasSpawnPoint: boolean;
  spawnPointLocal: [number, number, number];
  normalizedScale: number;
}

export type ScreenTab = 'play' | 'roster' | 'studio';
export type GameStatus = 'title' | 'playing' | 'paused' | 'victory' | 'gameover';

export type PactarioFieldStatus =
  | 'active'
  | 'not_equipped'
  | 'not_placed'
  | 'incapacitated';

export type ContractType =
  | 'farol_sob_controle'
  | 'equipe_de_pe'
  | 'captura_oportuna';

export interface ContractOffer {
  id: string;
  waveNumber: number;
  type: ContractType;
  title: string;
  conditionDescription: string;
  availableBets: number[];
  selectedBet: number;
  potentialReward: number; // aposta + bônus
  bonusAmount: number; // bônus de lucro
  maxLoss: number; // valor da aposta
  targetMaxLeaks?: number;
}

export interface ActiveContract {
  id: string;
  waveNumber: number;
  type: ContractType;
  title: string;
  conditionDescription: string;
  bet: number;
  potentialReward: number;
  bonusAmount: number;
  resolved: boolean;
  success?: boolean;
  expired?: boolean;
  suspended?: boolean;
  suspensionReason?: Exclude<PactarioFieldStatus, 'active'>;
  targetMaxLeaks?: number;
  waveLeaks: number;
  waveIncapacitations: number;
  waveCaptures: number;
}

export interface ContractResolutionResult {
  contract: ActiveContract;
  success: boolean;
  expired?: boolean;
  betReturned: number;
  bonusPaid: number;
  totalPayout: number;
  netGain: number;
  failureReason?: string;
  summaryText: string;
}

export type StageStarRating = 0 | 1 | 2 | 3;

export interface StageProgressRecord {
  cleared: boolean;
  bestStars: StageStarRating;
  bossBonusClaimed: boolean;
}

export interface StageVictoryRewardBreakdown {
  stageId: StageId;
  starsEarned: 1 | 2 | 3;
  previousBestStars: StageStarRating;
  isFirstClear: boolean;
  firstClearBonus: number;
  newStarsCount: number;
  newStarsBonus: number;
  isBossStage: boolean;
  bossFirstWinBonus: number;
  replayBonus: number;
  totalCentelhasEarned: number;
  nextBalance: number;
}

