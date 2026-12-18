import { useCallback, useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { StorageLike } from './persistence';
import type { MentorMessage, ScreenTab } from '../types/game';

export const UI_SETTINGS_STORAGE_KEY = 'bibitopia_ui_settings_v1';
const UI_SETTINGS_SCHEMA_VERSION = 1;

export interface UiSettingsSnapshot {
  muted: boolean;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
}

const DEFAULT_UI_SETTINGS: UiSettingsSnapshot = {
  muted: false,
  mentorEnabled: true,
  speedMultiplier: 1,
  autoWave: false,
};

function resolveStorage(customStorage?: StorageLike | null): StorageLike | null {
  if (customStorage !== undefined) return customStorage;
  if (typeof globalThis === 'undefined' || !('localStorage' in globalThis)) {
    return null;
  }
  try {
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function loadUiSettings(
  customStorage?: StorageLike | null,
): UiSettingsSnapshot {
  const storage = resolveStorage(customStorage);
  if (!storage) return { ...DEFAULT_UI_SETTINGS };

  try {
    const raw = storage.getItem(UI_SETTINGS_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_UI_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') {
      return { ...DEFAULT_UI_SETTINGS };
    }
    const rec = parsed as Record<string, unknown>;
    return {
      muted: typeof rec.muted === 'boolean' ? rec.muted : false,
      mentorEnabled:
        typeof rec.mentorEnabled === 'boolean' ? rec.mentorEnabled : true,
      speedMultiplier: rec.speedMultiplier === 2 ? 2 : 1,
      autoWave: typeof rec.autoWave === 'boolean' ? rec.autoWave : false,
    };
  } catch {
    return { ...DEFAULT_UI_SETTINGS };
  }
}

export function persistUiSettings(
  settings: UiSettingsSnapshot,
  customStorage?: StorageLike | null,
): boolean {
  const storage = resolveStorage(customStorage);
  if (!storage) return false;

  try {
    storage.setItem(
      UI_SETTINGS_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: UI_SETTINGS_SCHEMA_VERSION,
        muted: settings.muted,
        mentorEnabled: settings.mentorEnabled,
        speedMultiplier: settings.speedMultiplier,
        autoWave: settings.autoWave,
      }),
    );
    return true;
  } catch {
    return false;
  }
}

export function useUiSettingsState() {
  const [initial] = useState<UiSettingsSnapshot>(() => loadUiSettings());
  const [activeTab, setActiveTab] = useState<ScreenTab>('play');
  const [speedMultiplier, setSpeedMultiplier] = useState<1 | 2>(
    initial.speedMultiplier,
  );
  const [muted, setMuted] = useState(initial.muted);
  const [mentorEnabled, setMentorEnabled] = useState(initial.mentorEnabled);
  const [mentorMessage, setMentorMessage] = useState<MentorMessage | null>(
    null,
  );
  const [recruitMode, setRecruitMode] = useState(false);
  const [cameraPresetNonce, setCameraPresetNonce] = useState(0);
  const [studioCharacterId, setStudioCharacterId] = useState('cipoalho');
  const [autoWave, setAutoWave] = useState(initial.autoWave);

  useEffect(() => {
    soundEngine.setMuted(muted);
    persistUiSettings({
      muted,
      mentorEnabled,
      speedMultiplier,
      autoWave,
    });
  }, [muted, mentorEnabled, speedMultiplier, autoWave]);

  const pushMentor = useCallback(
    (msg: Omit<MentorMessage, 'id'>) => {
      if (!mentorEnabled) return;
      setMentorMessage({
        ...msg,
        id: `mentor-${Date.now()}-${Math.random()}`,
      });
    },
    [mentorEnabled],
  );

  const handleDismissMentor = useCallback(() => {
    setMentorMessage(null);
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundEngine.setMuted(next);
      return next;
    });
  }, []);

  return {
    activeTab,
    setActiveTab,
    speedMultiplier,
    setSpeedMultiplier,
    muted,
    mentorEnabled,
    setMentorEnabled,
    mentorMessage,
    setMentorMessage,
    recruitMode,
    setRecruitMode,
    cameraPresetNonce,
    setCameraPresetNonce,
    studioCharacterId,
    setStudioCharacterId,
    autoWave,
    setAutoWave,
    pushMentor,
    handleDismissMentor,
    handleToggleMute,
  };
}
