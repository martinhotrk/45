export interface KenneyUiAudioEntry {
  key: 'tap' | 'place' | 'recall' | 'error';
  fileName: string;
  relativePath: string;
  purpose: string;
}

export const KENNEY_UI_AUDIO_ASSETS: readonly KenneyUiAudioEntry[] = [
  {
    key: 'tap',
    fileName: 'click5.wav',
    relativePath: 'assets/kenney/ui-audio/click5.wav',
    purpose: 'Toque de botão, seleção de unidade/fase e alternância de alvo',
  },
  {
    key: 'place',
    fileName: 'switch12.wav',
    relativePath: 'assets/kenney/ui-audio/switch12.wav',
    purpose: 'Confirmação ao posicionar guardião ou escalar no time',
  },
  {
    key: 'recall',
    fileName: 'click2.wav',
    relativePath: 'assets/kenney/ui-audio/click2.wav',
    purpose: 'Recolher guardião ou desmarcar seleção',
  },
  {
    key: 'error',
    fileName: 'rollover6.wav',
    relativePath: 'assets/kenney/ui-audio/rollover6.wav',
    purpose: 'Ação bloqueada, local inválido ou ouro insuficiente',
  },
] as const;

export function resolveKenneyAssetUrl(relativePath: string): string {
  const metaEnv = (import.meta as unknown as { env?: { BASE_URL?: string } }).env;
  const base = metaEnv?.BASE_URL ?? '/';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  const cleanRel = relativePath.startsWith('/') ? relativePath.slice(1) : relativePath;
  return `${normalizedBase}${cleanRel}`;
}

export function registerKenneyUiAudio(
  registerFn: (key: string, url: string) => void,
): void {
  for (const entry of KENNEY_UI_AUDIO_ASSETS) {
    registerFn(entry.key, resolveKenneyAssetUrl(entry.relativePath));
  }
}
