import type { HitEffectiveness } from '../../audio/soundEngine';
import type {
  ActiveContract,
  ContractOffer,
  ContractResolutionResult,
  EnemyInstance,
  EnemyKind,
  EnemyProjectileInstance,
  GuardianLanternInstance,
  HazardZoneInstance,
  MentorMessage,
  OwnedUnit,
  ParticleBurst,
  PendingCaptureChoice,
  PlacedTower,
  PowerVfxInstance,
  ProjectileInstance,
  StageId,
} from '../../types/game';

export interface SpawnQueueItem {
  kind: EnemyKind;
  delay: number;
}

export interface GuardianHealthRecord {
  hp: number;
  maxHp: number;
  incapacitated: boolean;
  shield?: number;
  maxShield?: number;
  couracaCooldown?: number;
  passiveCooldown?: number;
  specialCooldown?: number;
  tauntTimer?: number;
}

export interface SimState {
  stageId: StageId;
  placedTowers: PlacedTower[];
  ownedUnits: OwnedUnit[];
  activeForms?: Record<string, number>;
  unitHealthByInstanceId: Record<string, GuardianHealthRecord>;
  enemies: EnemyInstance[];
  projectiles: ProjectileInstance[];
  enemyProjectiles: EnemyProjectileInstance[];
  particles: ParticleBurst[];
  powerVfx: PowerVfxInstance[];
  hazardZones: HazardZoneInstance[];
  guardianLanterns: GuardianLanternInstance[];
  spawnQueue: SpawnQueueItem[];
  spawnTimer: number;
  waveActive: boolean;
  waveIndex: number;
  gold: number;
  lives: number;
  leakedCount: number;
  captureCharges: number;
  capturedCount: number;
  pendingCaptureChoice: PendingCaptureChoice | null;
  availableContractOffer?: ContractOffer | null;
  activeContract?: ActiveContract | null;
  lastContractResult?: ContractResolutionResult | null;
  victoryHandled?: boolean;
  nextUid: number;
}

export interface SimStepCallbacks {
  spawnPoints?: Record<string, [number, number, number]>;
  onShot?: (element: string, characterId: string) => void;
  onSpecial?: (element: string, characterId: string) => void;
  onHit?: (effectiveness: HitEffectiveness) => void;
  onFaint?: () => void;
  onEvolve?: () => void;
  onBossAlert?: () => void;
  onBossTelegraph?: (bossName: string) => void;
  onGuardianDamaged?: (characterId: string, unitInstanceId: string) => void;
  onGuardianLowHp?: (characterId: string, unitInstanceId: string) => void;
  onGuardianIncapacitated?: (characterId: string, unitInstanceId: string) => void;
  onShieldTriggered?: (characterId: string, unitInstanceId: string) => void;
  onGravityCall?: (characterId: string, unitInstanceId: string) => void;
  onElasticReflex?: (
    casterName: string,
    allyName: string,
    casterUnitId: string,
    allyUnitId: string,
  ) => void;
  onDamageBase?: () => void;
  onVictory?: (nextUnlockIndex: number | null) => void;
  onGameOver?: () => void;
  onLowHpCapturePrompt?: (enemy: EnemyInstance) => void;
  onXpUpgradeReady?: (unit: OwnedUnit) => void;
  onAutoEvolveMentor?: (msg: Omit<MentorMessage, 'id'>) => void;
  onContractResolved?: (res: ContractResolutionResult) => void;
}
