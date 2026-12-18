import { useEffect, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { STAGES } from './constants';
import type { MentorTriggerState } from './actions/matchLifecycle';
import type { GameStatus, MentorMessage, StageId } from '../types/game';

interface UseMatchEffectsParams {
  status: GameStatus;
  setStatus: Dispatch<SetStateAction<GameStatus>>;
  stageId: StageId;
  mentorEnabled: boolean;
  mentorTriggeredRef: MutableRefObject<MentorTriggerState>;
  autoWave: boolean;
  waveActive: boolean;
  waveIndex: number;
  placedTowerCount: number;
  suppressTitleHotkeys?: boolean;
  suppressPauseHotkey?: boolean;
  suppressAutoWave?: boolean;
  hasSelectedTower?: boolean;
  pushMentor: (msg: Omit<MentorMessage, 'id'>) => void;
  handleStartGame: () => void;
  handleStartWave: () => void;
  onFocusSelectedTower?: () => void;
}

export function useMatchEffects({
  status,
  setStatus,
  stageId,
  mentorEnabled,
  mentorTriggeredRef,
  autoWave,
  waveActive,
  waveIndex,
  placedTowerCount,
  suppressTitleHotkeys = false,
  suppressPauseHotkey = false,
  suppressAutoWave = false,
  hasSelectedTower = false,
  pushMentor,
  handleStartGame,
  handleStartWave,
  onFocusSelectedTower,
}: UseMatchEffectsParams): void {
  useEffect(() => {
    document.body.dataset.state = status === 'victory' ? 'gameover' : status;
  }, [status]);

  useEffect(() => {
    if (
      status === 'playing' &&
      !mentorTriggeredRef.current.firstMatch &&
      mentorEnabled
    ) {
      mentorTriggeredRef.current.firstMatch = true;
      pushMentor({
        title: STAGES[stageId].name,
        text: 'Selecione uma criatura na loja e toque em um espaço livre do mapa!',
        expression: 'neutral',
      });
    }
  }, [status, stageId, mentorEnabled, mentorTriggeredRef, pushMentor]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTextInput =
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        target?.isContentEditable === true;
      if (isTextInput) return;

      if (
        status === 'title' &&
        !suppressTitleHotkeys &&
        (e.key === 'Enter' || e.key === ' ')
      ) {
        e.preventDefault();
        handleStartGame();
      } else if (
        (status === 'playing' || status === 'paused') &&
        !suppressPauseHotkey &&
        (e.key === 'Escape' || e.key.toLowerCase() === 'p')
      ) {
        e.preventDefault();
        setStatus((prev) => (prev === 'playing' ? 'paused' : 'playing'));
      } else if (
        status === 'playing' &&
        !suppressPauseHotkey &&
        hasSelectedTower &&
        onFocusSelectedTower &&
        e.key.toLowerCase() === 'f'
      ) {
        e.preventDefault();
        onFocusSelectedTower();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    status,
    suppressTitleHotkeys,
    suppressPauseHotkey,
    hasSelectedTower,
    setStatus,
    handleStartGame,
    onFocusSelectedTower,
  ]);

  useEffect(() => {
    if (
      !autoWave ||
      suppressAutoWave ||
      waveActive ||
      status !== 'playing' ||
      waveIndex >= STAGES[stageId].waves.length ||
      (waveIndex === 0 && placedTowerCount === 0)
    ) {
      return;
    }
    const timer = window.setTimeout(() => {
      handleStartWave();
    }, 950);
    return () => window.clearTimeout(timer);
  }, [
    autoWave,
    suppressAutoWave,
    waveActive,
    status,
    stageId,
    waveIndex,
    placedTowerCount,
    handleStartWave,
  ]);
}
