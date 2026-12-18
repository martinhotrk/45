import React from 'react';
import { AlertTriangle, CheckCircle2, Play } from 'lucide-react';
import { FieldStudioModelIcon } from '../icons/FieldNotebookIcons';
import type {
  AnimationClipName,
  GlbCustomAsset,
  UnitAnimState,
} from '../../../types/game';

const REQUIRED_CLIPS: AnimationClipName[] = [
  'Idle',
  'Walk',
  'Attack_Basic',
  'Attack_Special',
  'Evolve_Up',
  'Faint',
];

interface StudioAnimationInspectorProps {
  assignedAsset?: GlbCustomAsset;
  previewAnimState: UnitAnimState;
  forcedClipName: string | null;
  onTriggerClipPlay: (
    clipName: string,
    mappedRole: AnimationClipName | null,
  ) => void;
}

export const StudioAnimationInspector: React.FC<
  StudioAnimationInspectorProps
> = ({ assignedAsset, previewAnimState, forcedClipName, onTriggerClipPlay }) => (
  <div className="lg:col-span-6 flex flex-col gap-3 lg:min-h-0">
    <div className="border-2 border-[#30204E] rounded-2xl p-4 space-y-2 bg-[#FFFFFF] shadow-[3px_4px_0_#30204E] text-[#30204E]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-base text-[#30204E] flex items-center gap-2">
          <FieldStudioModelIcon className="w-4 h-4 text-[#5B3A92] shrink-0" />
          <span>Hierarquia &amp; SpawnPoint</span>
        </h3>
        {assignedAsset ? (
          assignedAsset.hasSpawnPoint ? (
            <span className="text-xs font-bold text-[#5B3A92] flex items-center gap-1">
              <CheckCircle2 className="w-4 h-4" />
              <span>Encontrado</span>
            </span>
          ) : (
            <span className="text-xs font-bold text-[#E8A317] flex items-center gap-1">
              <AlertTriangle className="w-4 h-4" />
              <span>Fallback</span>
            </span>
          )
        ) : (
          <span className="text-xs font-bold text-[#5B3A92] flex items-center gap-1">
            <CheckCircle2 className="w-4 h-4" />
            <span>Pronto</span>
          </span>
        )}
      </div>

      <div className="text-xs text-[#5E5370] flex flex-wrap gap-x-2 gap-y-1 font-mono font-semibold">
        <span>
          Escala:{' '}
          {assignedAsset
            ? `${assignedAsset.normalizedScale}x`
            : '1.000x'}
        </span>
        <span>·</span>
        <span>Base: Y = 0.00</span>
        <span>·</span>
        <span>
          Spawn:{' '}
          {assignedAsset
            ? `(${assignedAsset.spawnPointLocal.join(', ')})`
            : '(0, 0.52, 0.44)'}
        </span>
      </div>
    </div>

    <div className="border-2 border-[#30204E] rounded-2xl shadow-[3px_4px_0_#30204E] p-4 lg:flex-1 lg:min-h-0 flex flex-col gap-3 bg-[#F3E9D2] text-[#30204E]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-display font-bold text-base text-[#30204E]">
          AnimationClips (
          {assignedAsset ? assignedAsset.detectedClips.length : 6})
        </h3>
        <span className="font-mono text-[11px] text-[#5E5370]">
          Toque para testar
        </span>
      </div>

      {assignedAsset ? (
        assignedAsset.detectedClips.length === 0 ? (
          <div className="rounded-xl bg-[#FFFFFF] border-2 border-[#30204E] p-4 text-xs text-[#5E5370]">
            Nenhum AnimationClip encontrado neste .GLB.
          </div>
        ) : (
          <div className="space-y-2 custom-scroll overflow-y-auto max-h-[360px] lg:max-h-none lg:flex-1 pr-1">
            {assignedAsset.detectedClips.map((clip) => {
              const isPlaying = forcedClipName === clip.name;
              return (
                <div
                  key={clip.name}
                  className={`rounded-xl p-2.5 flex items-center justify-between gap-3 border-2 border-[#30204E] transition-colors ${
                    isPlaying
                      ? 'bg-[#E8A317]/30 shadow-sm'
                      : 'bg-[#FFFFFF]'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-[#30204E] truncate">
                        {clip.name}
                      </span>
                      <span className="text-[11px] font-mono text-[#5E5370]">
                        {clip.duration}s
                      </span>
                    </div>
                    <div className="text-[11px] text-[#5E5370] mt-0.5">
                      {clip.mappedRole
                        ? `Mapeado para: ${clip.mappedRole}`
                        : 'Clip adicional'}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      onTriggerClipPlay(clip.name, clip.mappedRole)
                    }
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Tocar</span>
                  </button>
                </div>
              );
            })}
          </div>
        )
      ) : (
        <div className="space-y-2 custom-scroll overflow-y-auto max-h-[360px] lg:max-h-none lg:flex-1 pr-1">
          {REQUIRED_CLIPS.map((clipName) => {
            const isPlaying =
              forcedClipName === clipName ||
              (!forcedClipName && previewAnimState === clipName);
            return (
              <div
                key={clipName}
                className={`rounded-xl p-2.5 flex items-center justify-between gap-3 border-2 border-[#30204E] ${
                  isPlaying
                    ? 'bg-[#E8A317]/30 shadow-sm'
                    : 'bg-[#FFFFFF]'
                }`}
              >
                <div className="min-w-0">
                  <div className="font-mono text-xs font-bold text-[#30204E]">
                    {clipName}
                  </div>
                  <div className="text-[11px] text-[#5E5370]">
                    Mapeado para: {clipName}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onTriggerClipPlay(clipName, clipName)}
                  className="min-h-[44px] px-3.5 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display text-xs flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Tocar</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  </div>
);

