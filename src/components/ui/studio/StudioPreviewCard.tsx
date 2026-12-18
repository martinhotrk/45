import React, { useRef } from 'react';
import {
  CheckCircle2,
  Download,
  RotateCcw,
  Save,
  Upload,
  Users,
} from 'lucide-react';
import { FieldStudioModelIcon } from '../icons/FieldNotebookIcons';
import type {
  CharacterDef,
  GlbCustomAsset,
  UnitAnimState,
} from '../../../types/game';
import { GlbStudioPreview } from '../../three/GlbStudioPreview';

interface StudioPreviewCardProps {
  isSoftwareGl: boolean;
  character: CharacterDef;
  assignedAsset?: GlbCustomAsset;
  useProceduralPreview: boolean;
  onToggleProceduralPreview: () => void;
  formLevel?: number;
  triangleCount: number;
  previewAnimState: UnitAnimState;
  forcedClipName: string | null;
  animNonce: number;
  isInTeam: boolean;
  isOwned: boolean;
  isCurrentSkinSaved: boolean;
  saveNotice: string | null;
  loadingMsg: string | null;
  errorMsg: string | null;
  onFileSelected: (file?: File | null) => Promise<void>;
  onResetGlb: () => void;
  onSendToTeam: () => void;
  onSaveSkin: () => void;
  onLoadSampleCreature: () => Promise<void>;
  onDownloadSampleGlb: () => Promise<void>;
}

export const StudioPreviewCard: React.FC<StudioPreviewCardProps> = ({
  isSoftwareGl,
  character,
  assignedAsset,
  useProceduralPreview,
  onToggleProceduralPreview,
  formLevel = 1,
  triangleCount,
  previewAnimState,
  forcedClipName,
  animNonce,
  isInTeam,
  isOwned,
  isCurrentSkinSaved,
  saveNotice,
  loadingMsg,
  errorMsg,
  onFileSelected,
  onResetGlb,
  onSendToTeam,
  onSaveSkin,
  onLoadSampleCreature,
  onDownloadSampleGlb,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const blockedByCapture = Boolean(character.isCapturableArchetype && !isOwned);

  return (
    <div className="lg:col-span-6 flex flex-col gap-3 lg:min-h-0">
      {/* Dark 3D Preview Stage (Stitch Prancha 2B Screen 06) */}
      <div className="rounded-2xl border-2 border-[#30204E] shadow-[4px_5px_0_#201336] p-4 flex flex-col gap-3 bg-[#30204E] text-[#F3E9D2]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#B9A5E8] font-semibold">
            PRÉVIA DO MODELO 3D • {character.name.toUpperCase()}
          </span>
          <div className="flex items-center gap-1.5">
            {assignedAsset && (
              <button
                type="button"
                onClick={onToggleProceduralPreview}
                className="min-h-[44px] px-2.5 rounded-lg border border-[#5B3A92] bg-[#3E2B63] hover:bg-[#5B3A92] font-mono text-[10px] font-bold text-[#F3E9D2] cursor-pointer"
              >
                {useProceduralPreview ? 'Ver .GLB' : 'Ver Procedural'}
              </button>
            )}
            {formLevel > 1 && (
              <span
                data-testid="studio-active-form-badge"
                className="bg-[#E8A317] border border-[#30204E] rounded-lg px-2 py-0.5 font-mono text-[10px] font-extrabold text-[#30204E]"
              >
                FORMA V{formLevel} ({formLevel}★)
              </span>
            )}
            <span className="bg-[#3E2B63] border border-[#5B3A92] rounded-lg px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#F3E9D2]">
              {assignedAsset ? '.GLB ATIVO' : 'MODELO PADRÃO'}
            </span>
          </div>
        </div>

        <div className="relative h-60 bg-[#24163D] border border-[#5B3A92] rounded-xl flex flex-col items-center justify-center overflow-hidden p-3 touch-none">
          <div className="absolute inset-0 z-0 touch-none">
            <GlbStudioPreview
              isSoftwareGl={isSoftwareGl}
              character={character}
              customGlb={assignedAsset}
              useProceduralPreview={useProceduralPreview}
              previewAnimState={previewAnimState}
              forcedClipName={forcedClipName}
              animNonce={animNonce}
              formLevel={formLevel}
            />
          </div>
          <div className="absolute bottom-2 left-2 z-10 font-mono text-[10px] text-[#B9A5E8] bg-[#30204E]/90 px-2.5 py-1 rounded-md border border-[#5B3A92]">
            Y = 0 • +Z Frente • {triangleCount} tris{formLevel > 1 ? ` • V${formLevel}` : ''}
          </div>
        </div>
      </div>

      {/* Gestão de Modelo Card (#F3E9D2) */}
      <div className="border-2 border-[#30204E] rounded-2xl p-4 space-y-3 shadow-[3px_4px_0_#30204E] bg-[#F3E9D2] text-[#30204E]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-extrabold text-[#30204E]">
              Gestão de Modelo
            </h2>
            <p className="font-sans text-xs text-[#5E5370]">
              Envie um arquivo .GLB personalizado ou restaure a aparência original.
            </p>
          </div>
          {assignedAsset && (
            <button
              type="button"
              onClick={onResetGlb}
              className="min-h-[44px] px-2.5 rounded-lg text-xs text-[#C81E4A] hover:bg-[#FFFFFF] border border-[#30204E] flex items-center gap-1 cursor-pointer font-bold"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Padrão</span>
            </button>
          )}
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".glb,.gltf,model/gltf-binary,model/gltf+json,application/octet-stream"
          className="hidden"
          onChange={(e) => void onFileSelected(e.target.files?.[0])}
        />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[46px] px-4 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] text-[#F3E9D2] border-2 border-[#30204E] font-display font-bold text-xs flex items-center justify-center gap-2 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <Upload className="w-4 h-4" />
            <span>Enviar .GLB</span>
          </button>

          <button
            type="button"
            onClick={onSaveSkin}
            disabled={!assignedAsset}
            className={`min-h-[46px] px-4 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-2 transition-all border-2 border-[#30204E] ${
              assignedAsset
                ? isCurrentSkinSaved
                  ? 'bg-[#E8A317] text-[#30204E]'
                  : 'bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] cursor-pointer'
                : 'bg-[#FFFFFF]/60 text-[#5E5370] opacity-55 cursor-not-allowed'
            }`}
          >
            {isCurrentSkinSaved ? (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>Skin Salva</span>
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                <span>Salvar Skin</span>
              </>
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={onSendToTeam}
          disabled={blockedByCapture}
          className={`min-h-[46px] w-full px-4 rounded-xl font-display font-bold text-xs flex items-center justify-center gap-2 transition-all border-2 border-[#30204E] ${
            blockedByCapture
              ? 'bg-[#FFFFFF]/60 text-[#5E5370] cursor-not-allowed'
              : isInTeam
                ? 'bg-[#FFFFFF] text-[#30204E] cursor-pointer'
                : 'bg-[#30204E] hover:bg-[#5B3A92] text-[#F3E9D2] cursor-pointer'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>
            {blockedByCapture
              ? 'Capture em combate para escalar'
              : isInTeam
                ? 'No Time Ativo'
                : 'Adicionar ao Time'}
          </span>
        </button>
      </div>

      {saveNotice && (
        <div className="text-xs text-[#30204E] bg-[#FFFFFF] border-2 border-[#30204E] rounded-xl p-3 flex items-center gap-2 font-bold shadow-[2px_2px_0_#30204E]">
          <CheckCircle2 className="w-4 h-4 text-[#5B3A92] shrink-0" />
          <span>{saveNotice}</span>
        </div>
      )}

      <div className="border-2 border-[#30204E] rounded-2xl p-3 flex flex-wrap items-center justify-between gap-2 bg-[#FFFFFF]">
        <div className="text-xs text-[#5E5370]">
          Modelo de referência{' '}
          <strong className="text-[#30204E]">cipoalho_bibitopia.glb</strong>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onLoadSampleCreature()}
            className="min-h-[44px] px-3 rounded-xl bg-[#F6F4EF] hover:bg-[#FAF2E3] border border-[#30204E] text-[#30204E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <FieldStudioModelIcon className="w-3.5 h-3.5 text-[#5B3A92]" />
            <span>Carregar Exemplo</span>
          </button>
          <button
            type="button"
            onClick={() => void onDownloadSampleGlb()}
            className="min-h-[44px] px-3 rounded-xl bg-[#F6F4EF] hover:bg-[#FAF2E3] border border-[#30204E] text-[#30204E] text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#30204E]" />
            <span>Baixar .GLB</span>
          </button>
        </div>
      </div>

      {loadingMsg && (
        <div className="text-xs text-[#30204E] font-bold px-2">{loadingMsg}</div>
      )}
      {errorMsg && (
        <div className="text-xs text-[#C81E4A] bg-[#C81E4A]/15 border-2 border-[#30204E] rounded-xl p-2.5 font-bold">
          {errorMsg}
        </div>
      )}
    </div>
  );
};

