import React, { useMemo, useRef, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { FieldPromoteIcon } from '../icons/FieldNotebookIcons';
import {
  DUPLICATE_CAPTURE_GOLD,
  DUPLICATE_CAPTURE_XP,
  MAX_SPECIES_COPIES_IN_COLLECTION,
  UNIT_CATEGORY_META,
} from '../../../game/constants';
import { CreatureImage, CreatureTypeBadge } from '../../../game/creatureArt';
import { getCharacterDef, getUnitCategory } from '../../../game/rules';
import type {
  OwnedUnit,
  PendingCaptureChoice,
  PlacedTower,
} from '../../../types/game';

interface CaptureChoiceModalProps {
  choice: PendingCaptureChoice;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds?: string[];
  placedTowers: PlacedTower[];
  onChooseRecruit: () => void;
  onChooseStrengthen: (targetInstanceId: string) => void;
}

export const CaptureChoiceModal: React.FC<CaptureChoiceModalProps> = ({
  choice,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds = [],
  placedTowers,
  onChooseRecruit,
  onChooseStrengthen,
}) => {
  const def = getCharacterDef(choice.characterId);
  const category = getUnitCategory(def);
  const categoryMeta = UNIT_CATEGORY_META[category];

  const existingCopies = useMemo(
    () =>
      choice.existingUnitIds
        .map((id) => ownedUnits.find((u) => u.instanceId === id))
        .filter((u): u is OwnedUnit => Boolean(u)),
    [choice.existingUnitIds, ownedUnits],
  );

  const [selectedCopyId, setSelectedCopyId] = useState<string>(
    () => existingCopies[0]?.instanceId ?? choice.existingUnitIds[0] ?? '',
  );
  const lockTokenRef = useRef<string | null>(null);

  const handleRecruit = () => {
    if (!choice.canRecruitCopy || lockTokenRef.current === choice.token) return;
    lockTokenRef.current = choice.token;
    onChooseRecruit();
  };

  const handleStrengthen = () => {
    const targetId = selectedCopyId || existingCopies[0]?.instanceId;
    if (!targetId || lockTokenRef.current === choice.token) return;
    lockTokenRef.current = choice.token;
    onChooseStrengthen(targetId);
  };

  const currentCount = existingCopies.length;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Captura repetida de ${def.name}`}
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#201336]/80 btd-safe-modal"
    >
      <div className="w-full max-w-md rounded-2xl border-2 border-[#30204E] bg-[#F3E9D2] text-[#30204E] shadow-[4px_6px_0_#201336] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-3 border-b-2 border-[#30204E]/15 pb-3">
          <div className="w-16 h-16 shrink-0 rounded-2xl bg-[#FFFFFF] border-2 border-[#30204E] flex items-center justify-center overflow-hidden">
            <CreatureImage
              characterId={def.id}
              name={def.name}
              tipo="arte"
              size={58}
              fallbackColor={def.primaryColor}
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span
                className="px-2 py-0.5 rounded-md text-[10px] font-mono font-bold uppercase text-white border border-[#30204E]"
                style={{ backgroundColor: categoryMeta.color }}
              >
                {categoryMeta.label}
              </span>
              <CreatureTypeBadge typeLabel={def.elementLabel} />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-extrabold text-[#30204E] leading-tight">
              {def.name} capturado!
            </h2>
            <p className="text-xs text-[#5E5370]">
              Você já possui {currentCount}/{MAX_SPECIES_COPIES_IN_COLLECTION}{' '}
              {currentCount === 1 ? 'cópia' : 'cópias'} desta espécie. Escolha o
              destino desta captura:
            </p>
          </div>
        </div>

        {/* Option 1: Recruit New Copy */}
        <div className="rounded-xl border-2 border-[#30204E] bg-[#FFFFFF] p-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-[#30204E]">
              1. Recrutar nova cópia
            </span>
            <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#F3E9D2] border border-[#30204E] text-[#30204E]">
              {currentCount}/{MAX_SPECIES_COPIES_IN_COLLECTION} →{' '}
              {Math.min(MAX_SPECIES_COPIES_IN_COLLECTION, currentCount + 1)}/
              {MAX_SPECIES_COPIES_IN_COLLECTION}
            </span>
          </div>
          <p className="text-xs text-[#5E5370] leading-snug">
            {choice.canRecruitCopy
              ? `Adiciona uma nova cópia 1★ de ${def.name} ao Banco com XP, estrelas e vida independentes.`
              : (choice.recruitBlockReason ??
                `Limite de ${MAX_SPECIES_COPIES_IN_COLLECTION} cópias atingido.`)}
          </p>
          <button
            type="button"
            disabled={!choice.canRecruitCopy}
            onClick={handleRecruit}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#5B3A92] hover:bg-[#30204E] disabled:bg-[#E5E0D5] disabled:text-[#5E5370] text-[#F3E9D2] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer disabled:cursor-not-allowed transition-colors"
          >
            <UserPlus className="w-4 h-4 shrink-0" />
            <span>
              {choice.canRecruitCopy
                ? 'Recrutar cópia para o Banco'
                : `Limite de ${MAX_SPECIES_COPIES_IN_COLLECTION} cópias atingido`}
            </span>
          </button>
        </div>

        {/* Option 2: Strengthen Existing Copy */}
        <div className="rounded-xl border-2 border-[#30204E] bg-[#FFFFFF] p-3 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-display font-bold text-sm text-[#30204E]">
              2. Fortalecer cópia existente
            </span>
            <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#E8A317]/25 border border-[#30204E] text-[#30204E]">
              +{DUPLICATE_CAPTURE_XP} XP · +{DUPLICATE_CAPTURE_GOLD} Ouro
            </span>
          </div>

          <div className="space-y-1.5">
            {existingCopies.map((copy, idx) => {
              const inTeam = teamUnitIds.includes(copy.instanceId);
              const inSpecialTeam = specialTeamUnitIds.includes(copy.instanceId);
              const inField = placedTowers.some(
                (t) => t.unitInstanceId === copy.instanceId,
              );
              const locationLabel = inField
                ? 'Em campo'
                : inSpecialTeam
                  ? 'Espaço especial'
                  : inTeam
                    ? 'No time'
                    : 'Banco';
              const active = selectedCopyId === copy.instanceId;

              return (
                <button
                  key={copy.instanceId}
                  type="button"
                  onClick={() => setSelectedCopyId(copy.instanceId)}
                  aria-pressed={active}
                  className={`w-full min-h-[44px] px-3 py-1.5 rounded-xl border-2 text-left flex items-center justify-between gap-2 cursor-pointer transition-colors ${
                    active
                      ? 'bg-[#F3E9D2] border-[#30204E] ring-2 ring-[#5B3A92]/40'
                      : 'bg-[#F6F4EF] border-[#E5E0D5] hover:border-[#30204E]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-mono text-xs font-bold text-[#5B3A92]">
                      #{idx + 1}
                    </span>
                    <span className="font-display text-xs font-bold text-[#30204E] truncate">
                      {def.name} ({copy.starLevel}★)
                    </span>
                    <span className="font-mono text-[10px] text-[#5E5370]">
                      · {locationLabel}
                    </span>
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-[#30204E] shrink-0">
                    {copy.starLevel >= 3
                      ? 'Máx.'
                      : `${copy.xp}/${copy.xpToNext} XP`}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleStrengthen}
            className="w-full min-h-[44px] px-3 rounded-xl bg-[#E8A317] hover:bg-[#F2B93B] text-[#30204E] border-2 border-[#30204E] font-display font-bold text-xs sm:text-sm flex items-center justify-center gap-2 cursor-pointer shadow-[2px_2px_0_#30204E] transition-colors"
          >
            <FieldPromoteIcon className="w-4 h-4 shrink-0" />
            <span>
              Fortalecer (+{DUPLICATE_CAPTURE_XP} XP e +{DUPLICATE_CAPTURE_GOLD}{' '}
              Ouro)
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
