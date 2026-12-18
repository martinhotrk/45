import { soundEngine } from '../../audio/soundEngine';
import { getCharacterDef } from '../rules';
import {
  createInitialOwnedUnits,
  createInitialSimState,
  createInitialTeamIds,
  type SimState,
  type SimStepCallbacks,
} from '../simulation';
import type { MentorMessage, OwnedUnit, StageId } from '../../types/game';

export interface MentorTriggerState {
  firstMatch: boolean;
  lowHpCapture: boolean;
  firstSynergyOrEvolve: boolean;
  firstGuardianLowHp: boolean;
  firstGuardianIncapacitated: boolean;
  firstBossTelegraph: boolean;
  waveThreatIds: Set<number>;
}

export function createMentorTriggerState(firstMatch = false): MentorTriggerState {
  return {
    firstMatch,
    lowHpCapture: false,
    firstSynergyOrEvolve: false,
    firstGuardianLowHp: false,
    firstGuardianIncapacitated: false,
    firstBossTelegraph: false,
    waveThreatIds: new Set<number>(),
  };
}

export function resetSimForStage(targetStageId: StageId): {
  sim: SimState;
  teamUnitIds: string[];
  triggers: MentorTriggerState;
} {
  const freshUnits = createInitialOwnedUnits();
  const teamUnitIds = createInitialTeamIds(freshUnits);
  return {
    sim: createInitialSimState(targetStageId, freshUnits),
    teamUnitIds,
    triggers: createMentorTriggerState(true),
  };
}

export function buildStepSimulationCallbacks(params: {
  spawnPoints: Record<string, [number, number, number]>;
  triggers: MentorTriggerState;
  pushMentor: (msg: Omit<MentorMessage, 'id'>) => void;
  onXpUpgradeReady?: (unit: OwnedUnit) => void;
  onGameOver: () => void;
  onVictory: (nextUnlockIndex: number | null) => void;
}): SimStepCallbacks {
  const {
    spawnPoints,
    triggers,
    pushMentor,
    onXpUpgradeReady,
    onGameOver,
    onVictory,
  } = params;
  return {
    spawnPoints,
    onShot: (el, id) => soundEngine.playShot(el, id),
    onSpecial: (el, id) => soundEngine.playSpecial(el, id),
    onHit: (eff) => soundEngine.playHit(eff),
    onFaint: () => soundEngine.playFaint(),
    onEvolve: () => soundEngine.playEvolve(),
    onBossAlert: () => soundEngine.playBossAlert(),
    onBossTelegraph: (bossName) => {
      if (!triggers.firstBossTelegraph) {
        triggers.firstBossTelegraph = true;
        pushMentor({
          title: `Golpe em Área de ${bossName}!`,
          text: 'Cuidado com o círculo vermelho no chão — recolha guardiões frágeis antes do impacto!',
          expression: 'alert',
        });
      }
    },
    onGuardianLowHp: (characterId) => {
      if (!triggers.firstGuardianLowHp) {
        triggers.firstGuardianLowHp = true;
        const def = getCharacterDef(characterId);
        pushMentor({
          title: `${def.name} em Perigo!`,
          text: 'Guardiões próximos à rota sofrem ataques inimigos. Você pode recolhê-lo ou proteger a linha.',
          expression: 'alert',
        });
      }
    },
    onGuardianIncapacitated: (characterId) => {
      if (!triggers.firstGuardianIncapacitated) {
        triggers.firstGuardianIncapacitated = true;
        const def = getCharacterDef(characterId);
        pushMentor({
          title: `${def.name} Incapacitado!`,
          text: `${def.name} caiu em batalha e voltará recuperado ao iniciar a próxima onda.`,
          expression: 'alert',
        });
      }
    },
    onDamageBase: () => soundEngine.playDamageBase(),
    onLowHpCapturePrompt: (en) => {
      if (!triggers.lowHpCapture) {
        triggers.lowHpCapture = true;
        pushMentor({
          title: 'Hora da captura!',
          text: `${en.name} está quase sem forças! Toque em "Capturar!" sobre ele para levá-lo à sua equipe.`,
          expression: 'alert',
        });
      }
    },
    onXpUpgradeReady,
    onGameOver,
    onVictory: (nextUnlockIndex) => {
      soundEngine.playVictory();
      onVictory(nextUnlockIndex);
    },
  };
}
