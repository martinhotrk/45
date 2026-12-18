import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Grid2x2, Save, Users } from 'lucide-react';
import { CHARACTER_ROSTER } from '../../game/constants';
import { getCharacterDef, getUnitCategory } from '../../game/rules';
import {
  generateSampleCreatureGlb,
  parseGlbArrayBuffer,
} from '../../three/glbManager';
import { getProceduralTriangleCount } from '../../three/proceduralModels';
import type {
  AnimationClipName,
  GlbCustomAsset,
  OwnedUnit,
  UnitAnimState,
} from '../../types/game';
import { StudioAnimationInspector } from './studio/StudioAnimationInspector';
import { StudioPreviewCard } from './studio/StudioPreviewCard';
import { StudioSidebarList } from './studio/StudioSidebarList';

const VisualAuditModal = lazy(() =>
  import('./studio/VisualAuditModal').then((m) => ({
    default: m.VisualAuditModal,
  })),
);

interface GlbStudioViewProps {
  isSoftwareGl: boolean;
  selectedCharacterId: string;
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  savedSkinIds: string[];
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
  ownedUnits: OwnedUnit[];
  onSelectCharacter: (characterId: string) => void;
  onAssignGlb: (asset: GlbCustomAsset) => void;
  onSaveSkin: (id: string) => Promise<void>;
  onSaveAllSkins: () => Promise<void>;
  onResetGlb: (id: string) => void;
  onSendToTeam: (characterId: string) => { ok: boolean; message: string };
  onOpenRoster: () => void;
  onGoToPlay: () => void;
  backLabel?: string;
}

export const GlbStudioView: React.FC<GlbStudioViewProps> = ({
  isSoftwareGl,
  selectedCharacterId,
  customGlbs,
  activeForms,
  savedSkinIds,
  teamUnitIds,
  specialTeamUnitIds = [],
  ownedUnits,
  onSelectCharacter,
  onAssignGlb,
  onSaveSkin,
  onSaveAllSkins,
  onResetGlb,
  onSendToTeam,
  onOpenRoster,
  onGoToPlay,
  backLabel = 'Voltar ao Jogo',
}) => {
  const noticeTimerRef = useRef<number | null>(null);
  const [previewAnimState, setPreviewAnimState] =
    useState<UnitAnimState>('Idle');
  const [forcedClipName, setForcedClipName] = useState<string | null>(null);
  const [animNonce, setAnimNonce] = useState(0);
  const [loadingMsg, setLoadingMsg] = useState<string | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [elementFilter, setElementFilter] = useState<string>('Todos');
  const [useProceduralPreview, setUseProceduralPreview] = useState(false);
  const [auditOpen, setAuditOpen] = useState(false);

  useEffect(
    () => () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    },
    [],
  );

  const showTemporaryNotice = (message: string, durationMs: number) => {
    setSaveNotice(message);
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    noticeTimerRef.current = window.setTimeout(() => {
      setSaveNotice(null);
      noticeTimerRef.current = null;
    }, durationMs);
  };

  const character = getCharacterDef(selectedCharacterId);
  const assignedAsset = customGlbs[character.id];
  const activeFormLevel = activeForms?.[character.id] ?? 1;
  const triangleCount = getProceduralTriangleCount(
    character.archetype,
    character.primaryColor,
    character.accentColor,
    activeFormLevel,
  );
  const isCurrentSkinSaved = Boolean(
    assignedAsset && savedSkinIds.includes(character.id),
  );
  const loadedIds = Object.keys(customGlbs);
  const loadedCount = loadedIds.length;
  const unsavedCount = loadedIds.filter(
    (id) => !savedSkinIds.includes(id),
  ).length;

  const isOwned = useMemo(
    () => ownedUnits.some((u) => u.characterId === character.id),
    [ownedUnits, character.id],
  );

  const isInTeam = useMemo(() => {
    const owned = ownedUnits.find((u) => u.characterId === character.id);
    return Boolean(
      owned &&
        (teamUnitIds.includes(owned.instanceId) ||
          specialTeamUnitIds.includes(owned.instanceId)),
    );
  }, [ownedUnits, teamUnitIds, specialTeamUnitIds, character.id]);

  const elementOptions = useMemo(() => {
    const seen = new Set<string>();
    for (const char of CHARACTER_ROSTER) {
      if (char.elementLabel) seen.add(char.elementLabel);
    }
    return ['Todos', 'Elementares', 'Heróis', ...Array.from(seen)];
  }, []);

  const filteredRoster = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CHARACTER_ROSTER.filter((char) => {
      if (elementFilter === 'Elementares') {
        if (getUnitCategory(char) !== 'Elementares') return false;
      } else if (elementFilter === 'Heróis') {
        if (getUnitCategory(char) !== 'Heróis') return false;
      } else if (
        elementFilter !== 'Todos' &&
        char.elementLabel !== elementFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        char.name.toLowerCase().includes(q) ||
        char.id.toLowerCase().includes(q) ||
        (char.elementLabel ?? '').toLowerCase().includes(q) ||
        (char.roleLabel ?? '').toLowerCase().includes(q) ||
        getUnitCategory(char).toLowerCase().includes(q) ||
        char.unitClass.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, elementFilter]);

  const handleArrayBuffer = async (buffer: ArrayBuffer, fileName: string) => {
    setErrorMsg(null);
    setLoadingMsg(`Analisando ${fileName}...`);
    const objectUrl = URL.createObjectURL(new Blob([buffer]));
    try {
      const parsed = await parseGlbArrayBuffer(buffer, objectUrl, character.id);
      onAssignGlb({
        characterId: character.id,
        fileName,
        objectUrl,
        buffer,
        detectedClips: parsed.detectedClips,
        hasSpawnPoint: parsed.hasSpawnPoint,
        spawnPointLocal: parsed.spawnPointLocal,
        normalizedScale: parsed.normalizedScale,
      });
      setForcedClipName(null);
      setPreviewAnimState('Idle');
      setAnimNonce((n) => n + 1);
    } catch (err) {
      URL.revokeObjectURL(objectUrl);
      setErrorMsg(
        err instanceof Error
          ? `Falha ao ler .GLB: ${err.message}`
          : 'Arquivo .GLB inválido ou corrompido.',
      );
    } finally {
      setLoadingMsg(null);
    }
  };

  const handleFileChange = async (file?: File | null) => {
    if (!file) return;
    const buffer = await file.arrayBuffer();
    await handleArrayBuffer(buffer, file.name);
  };

  const handleLoadSampleCreature = async () => {
    setErrorMsg(null);
    setLoadingMsg('Gerando cipoalho_altaluz.glb...');
    try {
      const buffer = await generateSampleCreatureGlb();
      await handleArrayBuffer(buffer, 'cipoalho_altaluz.glb');
    } catch {
      setErrorMsg('Não foi possível gerar o modelo de exemplo.');
      setLoadingMsg(null);
    }
  };

  const handleDownloadSampleGlb = async () => {
    try {
      const buffer = await generateSampleCreatureGlb();
      const blob = new Blob([buffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'cipoalho_altaluz.glb';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      setErrorMsg('Falha ao baixar o arquivo .glb de exemplo.');
    }
  };

  const triggerClipPlay = (
    clipName: string,
    mappedRole: AnimationClipName | null,
  ) => {
    setForcedClipName(clipName);
    if (mappedRole) {
      setPreviewAnimState(mappedRole === 'Run' ? 'Walk' : mappedRole);
    }
    setAnimNonce((n) => n + 1);
  };

  return (
    <div className="fixed inset-0 z-35 pt-[max(0.75rem,env(safe-area-inset-top,0px))] pb-[max(1rem,env(safe-area-inset-bottom,0px))] pl-[max(0.75rem,env(safe-area-inset-left,0px))] pr-[max(0.75rem,env(safe-area-inset-right,0px))] sm:p-5 md:p-6 flex flex-col bg-[#F6F4EF] text-[#30204E] overflow-y-auto overscroll-contain">
      <header className="max-w-[1440px] mx-auto w-full flex flex-wrap items-center justify-between gap-3 pb-3 border-b-2 border-[#E5E0D5] shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onGoToPlay}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-[2px_3px_0_#30204E]"
          >
            <ArrowLeft className="w-4 h-4 shrink-0" />
            <span>{backLabel}</span>
          </button>

          <div>
            <h1 className="font-display font-extrabold text-xl sm:text-2xl text-[#30204E]">
              Estúdio .GLB
            </h1>
            <p className="font-mono text-[11px] text-[#5E5370]">
              FERRAMENTA DEV · MODELOS 3D ({CHARACTER_ROSTER.length} CRIATURAS)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {loadedCount > 0 && (
            <button
              type="button"
              onClick={() => {
                void onSaveAllSkins();
                showTemporaryNotice(
                  `Todas as ${loadedCount} skins foram salvas com sucesso!`,
                  3500,
                );
              }}
              className="min-h-[44px] px-3.5 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] border-2 border-[#30204E] text-[#30204E] font-bold text-xs flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4 text-[#5B3A92]" />
              <span>
                Salvar ({loadedCount}
                {unsavedCount > 0 ? ` · ${unsavedCount}` : ''})
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setAuditOpen(true)}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Grid2x2 className="w-4 h-4 text-[#5B3A92]" />
            <span>Grade 3D</span>
          </button>

          <button
            type="button"
            onClick={onOpenRoster}
            className="min-h-[44px] px-3.5 rounded-xl bg-[#FFFFFF] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Users className="w-4 h-4 text-[#5B3A92]" />
            <span>Abrir Elenco</span>
          </button>
        </div>
      </header>

      <div className="max-w-[1440px] mx-auto w-full lg:flex-1 py-4 flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:min-h-0">
        <StudioSidebarList
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          elementOptions={elementOptions}
          elementFilter={elementFilter}
          onElementFilterChange={setElementFilter}
          filteredRoster={filteredRoster}
          selectedCharacterId={selectedCharacterId}
          customGlbs={customGlbs}
          savedSkinIds={savedSkinIds}
          onSelectCharacter={onSelectCharacter}
        />

        <div className="order-1 lg:order-2 lg:col-span-8 flex flex-col lg:grid lg:grid-cols-12 gap-4 lg:min-h-0">
          <StudioPreviewCard
            isSoftwareGl={isSoftwareGl}
            character={character}
            assignedAsset={assignedAsset}
            useProceduralPreview={useProceduralPreview}
            onToggleProceduralPreview={() =>
              setUseProceduralPreview((prev) => !prev)
            }
            formLevel={activeFormLevel}
            triangleCount={triangleCount}
            previewAnimState={previewAnimState}
            forcedClipName={forcedClipName}
            animNonce={animNonce}
            isInTeam={isInTeam}
            isOwned={isOwned}
            isCurrentSkinSaved={isCurrentSkinSaved}
            saveNotice={saveNotice}
            loadingMsg={loadingMsg}
            errorMsg={errorMsg}
            onFileSelected={handleFileChange}
            onResetGlb={() => onResetGlb(character.id)}
            onSendToTeam={() => {
              const res = onSendToTeam(character.id);
              showTemporaryNotice(res.message, 3000);
            }}
            onSaveSkin={() => void onSaveSkin(character.id)}
            onLoadSampleCreature={handleLoadSampleCreature}
            onDownloadSampleGlb={handleDownloadSampleGlb}
          />

          <StudioAnimationInspector
            assignedAsset={assignedAsset}
            previewAnimState={previewAnimState}
            forcedClipName={forcedClipName}
            onTriggerClipPlay={triggerClipPlay}
          />
        </div>
      </div>

      {auditOpen && (
        <Suspense fallback={null}>
          <VisualAuditModal
            isSoftwareGl={isSoftwareGl}
            onClose={() => setAuditOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
