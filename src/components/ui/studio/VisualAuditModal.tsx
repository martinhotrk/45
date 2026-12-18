import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  AUDIT_ANIM_STATES,
  getAuditCreatures,
  VisualAuditStage,
  type VisualAuditTab,
} from '../../three/VisualAuditStage';

interface VisualAuditModalProps {
  isSoftwareGl: boolean;
  initialTab?: VisualAuditTab;
  onClose: () => void;
}

const TABS: { id: VisualAuditTab; label: string }[] = [
  { id: 'silhouettes', label: 'Silhuetas (Topo)' },
  { id: 'toon', label: 'Elenco Cel-Shading' },
  { id: 'batch0', label: 'Estados 1–4' },
  { id: 'batch1', label: 'Estados 5–8' },
  { id: 'batch2', label: 'Estados 9–12' },
  { id: 'batch3', label: 'Estados 13–16' },
  { id: 'batch4', label: 'Inimigos 17–20' },
  { id: 'batch5', label: 'Inimigo 21' },
];

export const VisualAuditModal: React.FC<VisualAuditModalProps> = ({
  isSoftwareGl,
  initialTab = 'silhouettes',
  onClose,
}) => {
  const [tab, setTab] = useState<VisualAuditTab>(initialTab);
  const creatures = useMemo(() => getAuditCreatures(), []);

  const activeBatch = useMemo(() => {
    if (tab === 'batch0') return creatures.slice(0, 4);
    if (tab === 'batch1') return creatures.slice(4, 8);
    if (tab === 'batch2') return creatures.slice(8, 12);
    if (tab === 'batch3') return creatures.slice(12, 16);
    if (tab === 'batch4') return creatures.slice(16, 20);
    if (tab === 'batch5') return creatures.slice(20, 24);
    return [];
  }, [creatures, tab]);

  return (
    <div
      role="dialog"
      aria-label="Grade de Auditoria 3D e Silhuetas"
      className="fixed inset-0 z-50 bg-[#1A1830]/92 p-3 sm:p-5 flex flex-col gap-3"
    >
      <div className="bg-[#F3E9D2] border-[2.5px] border-[#232038] rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-[4px_5px_0_#232038]">
        <div className="flex flex-wrap items-center gap-1.5">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[40px] px-3 rounded-xl border-[2px] border-[#232038] font-display text-xs font-bold cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-[#E8A317] text-[#232038]'
                  : 'bg-[#E6D8B8] hover:bg-[#FAF2E3] text-[#232038]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar Grade 3D"
          className="min-h-[40px] min-w-[40px] px-3 rounded-xl bg-[#C81E4A] text-white border-[2px] border-[#232038] font-display text-xs font-bold flex items-center gap-1.5 cursor-pointer"
        >
          <X className="w-4 h-4" />
          <span>Fechar</span>
        </button>
      </div>

      <div className="flex-1 min-h-0 flex flex-col gap-2">
        {activeBatch.length > 0 && (
          <div className="grid grid-cols-[120px_repeat(6,minmax(0,1fr))] gap-1 px-2 text-center">
            <div className="font-display text-[11px] font-bold text-[#FAF2E3] text-left">
              Criatura
            </div>
            {AUDIT_ANIM_STATES.map((s) => (
              <div
                key={s.state}
                className="font-hud text-[10px] font-bold text-[#F3E9D2] bg-[#232038] rounded-md py-1"
              >
                {s.label}
              </div>
            ))}
          </div>
        )}

        <div className="relative flex-1 min-h-0 flex gap-2">
          {activeBatch.length > 0 && (
            <div className="w-[120px] shrink-0 grid grid-rows-4 gap-2 py-2">
              {activeBatch.map((c) => (
                <div
                  key={c.id}
                  className="bg-[#F3E9D2] border-[2px] border-[#232038] rounded-xl px-2 flex flex-col justify-center"
                >
                  <div className="font-display text-xs font-bold text-[#232038] leading-tight">
                    {c.name}
                  </div>
                  <div className="font-mono-num text-[10px] text-[#4A4463]">
                    {c.triangleCount} tris
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="relative flex-1 min-h-0">
            <VisualAuditStage tab={tab} isSoftwareGl={isSoftwareGl} />
          </div>
        </div>

        {(tab === 'silhouettes' || tab === 'toon') && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 bg-[#F3E9D2] border-[2px] border-[#232038] rounded-xl p-2 max-h-[150px] overflow-y-auto">
            {creatures.map((c, i) => (
              <div
                key={c.id}
                className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-[#E6D8B8] border border-[#232038]/30 text-xs"
              >
                <span className="font-display font-bold text-[#232038] truncate">
                  {i + 1}. {c.name}
                </span>
                <span className="font-mono-num text-[10px] text-[#4A4463] shrink-0">
                  {c.triangleCount} tris
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
