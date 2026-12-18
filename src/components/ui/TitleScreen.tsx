import React, { useState, useMemo, lazy, Suspense } from 'react';
import {
  Box,
  Map,
  Network,
  Play,
  Settings,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  computeLobbyMetrics,
  computeLobbyShowcaseIds,
} from '../../game/rules/lobbyRules';
import type { GlbCustomAsset, OwnedUnit, StageId } from '../../types/game';
import {
  FieldCaptureSealIcon,
  FieldCentelhaIcon,
  FieldCoinIcon,
  FieldStarIcon,
} from './icons/FieldNotebookIcons';

const OFFICIAL_HOME_BG_DESKTOP =
  '/assets/aistudio/fundo_home_oficial_desktop_sem_hud_e_sem_personagens_e5788330.jpeg';
const OFFICIAL_HOME_BG_MOBILE =
  '/assets/aistudio/fundo_home_oficial_mobile_sem_hud_e_sem_personagens_c301a454.jpeg';

const LobbyScene3D = lazy(() =>
  import('../three/LobbyScene3D').then((m) => ({
    default: m.LobbyScene3D,
  })),
);

const SynergiesModal = lazy(() =>
  import('./lobby/SynergiesModal').then((m) => ({
    default: m.SynergiesModal,
  })),
);

const CaptureEvolutionModal = lazy(() =>
  import('./lobby/CaptureEvolutionModal').then((m) => ({
    default: m.CaptureEvolutionModal,
  })),
);

const SettingsModal = lazy(() =>
  import('./lobby/SettingsModal').then((m) => ({
    default: m.SettingsModal,
  })),
);

interface TitleScreenProps {
  stageId: StageId;
  maxUnlockedIndex: number;
  gold: number;
  centelhas: number;
  captureCharges: number;
  ownedUnits: OwnedUnit[];
  teamUnitIds: string[];
  specialTeamUnitIds: string[];
  customGlbs: Record<string, GlbCustomAsset>;
  activeForms?: Record<string, number>;
  isSoftwareGl: boolean;
  muted: boolean;
  mentorEnabled: boolean;
  speedMultiplier: 1 | 2;
  autoWave: boolean;
  showStudio?: boolean;
  onStart: () => void;
  onOpenStageSelector: () => void;
  onOpenRoster: () => void;
  onOpenStudio: () => void;
  onOpenCamp: () => void;
  onPromoteUnit: (instanceId: string) => void;
  onToggleMute: () => void;
  onToggleMentor: () => void;
  onToggleSpeed: () => void;
  onToggleAutoWave: () => void;
}

const BrandMascotMark: React.FC = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 136 136"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M 68 30 C 67 18, 76 10, 88 12"
      stroke="#30204E"
      strokeWidth="6"
      strokeLinecap="round"
    />
    <path
      d="M 88 17 C 94 19, 95 27, 88 30 C 81 27, 82 19, 88 17 Z"
      fill="#E8A317"
      stroke="#30204E"
      strokeWidth="4.5"
      strokeLinejoin="round"
    />
    <path
      d="M 68 30 C 90 30, 108 48, 107 70 C 106 90, 92 104, 72 108 C 62 110, 54 116, 46 112 C 50 105, 47 99, 42 92 C 36 82, 37 66, 44 50 C 50 37, 58 30, 68 30 Z"
      fill="#5B3A92"
      stroke="#30204E"
      strokeWidth="5.5"
      strokeLinejoin="round"
    />
    <ellipse
      cx="60"
      cy="64"
      rx="7"
      ry="8.6"
      fill="#F3E9D2"
      stroke="#30204E"
      strokeWidth="3.5"
    />
    <circle cx="62" cy="65" r="3.5" fill="#30204E" />
    <ellipse
      cx="83"
      cy="63"
      rx="8"
      ry="9.6"
      fill="#F3E9D2"
      stroke="#30204E"
      strokeWidth="3.5"
    />
    <circle cx="85" cy="64" r="3.9" fill="#30204E" />
  </svg>
);

export const TitleScreen: React.FC<TitleScreenProps> = ({
  stageId,
  maxUnlockedIndex,
  gold,
  centelhas,
  captureCharges,
  ownedUnits,
  teamUnitIds,
  specialTeamUnitIds,
  customGlbs,
  activeForms,
  isSoftwareGl,
  muted,
  mentorEnabled,
  speedMultiplier,
  autoWave,
  showStudio = true,
  onStart,
  onOpenStageSelector,
  onOpenRoster,
  onOpenStudio,
  onOpenCamp,
  onPromoteUnit,
  onToggleMute,
  onToggleMentor,
  onToggleSpeed,
  onToggleAutoWave,
}) => {
  const [synergiesOpen, setSynergiesOpen] = useState(false);
  const [captureModalOpen, setCaptureModalOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const metrics = useMemo(
    () =>
      computeLobbyMetrics({
        stageId,
        maxUnlockedIndex,
        gold,
        captureCharges,
        ownedUnits,
      }),
    [stageId, maxUnlockedIndex, gold, captureCharges, ownedUnits],
  );

  const showcaseIds = useMemo(
    () => computeLobbyShowcaseIds(ownedUnits, teamUnitIds, specialTeamUnitIds),
    [ownedUnits, teamUnitIds, specialTeamUnitIds],
  );

  const chapterPad = String(metrics.chapterNumber).padStart(2, '0');
  const stagePad = String(metrics.stageNumber).padStart(2, '0');
  const progressPercent = Math.max(4, Math.round(metrics.unlockedRatio * 100));

  return (
    <div className="fixed inset-0 z-[35] w-full h-[100dvh] overflow-hidden flex flex-col justify-between bg-[#30204E] text-[#F3E9D2] select-none pointer-events-auto">
      {/* Tactile Field-Notebook Ink Elevation CSS Rules */}
      <style>{`
        .hud-pill-cream {
          box-shadow: 0 3px 0 #30204E, inset 0 1px 0 rgba(255, 255, 255, 0.75);
        }
        .hud-pill-dark {
          box-shadow: 0 3px 0 #1C1130, inset 0 1px 0 rgba(185, 165, 232, 0.25);
        }
        .dock-shell {
          box-shadow: 0 5px 0 #1C1130, inset 0 1px 0 rgba(185, 165, 232, 0.28);
        }
        .dock-btn {
          box-shadow: 0 3px 0 #1C1130, inset 0 1px 0 rgba(185, 165, 232, 0.16);
        }
        .dock-btn:hover {
          box-shadow: 0 4px 0 #1C1130, inset 0 1px 0 rgba(243, 233, 210, 0.25);
        }
        .dock-btn:active {
          box-shadow: 0 1px 0 #1C1130;
        }
        .dock-play-btn {
          box-shadow: 0 4px 0 #30204E, inset 0 0 0 2px #E8A317;
        }
        .dock-play-btn:hover {
          box-shadow: 0 5px 0 #30204E, inset 0 0 0 2px #30204E;
        }
        .dock-play-btn:active {
          box-shadow: 0 1px 0 #30204E, inset 0 0 0 2px #E8A317;
        }
        .notebook-paper-dots {
          background-image: radial-gradient(rgba(48, 32, 78, 0.07) 1px, transparent 1px);
          background-size: 20px 20px;
        }
      `}</style>

      {/* Official Home Background Artwork (Mobile 9:16 & Desktop 16:9, No Battle Map) */}
      <picture
        className="fixed inset-0 z-0 w-full h-full pointer-events-none select-none"
        aria-hidden="true"
      >
        <source media="(min-width: 768px)" srcSet={OFFICIAL_HOME_BG_DESKTOP} />
        <img
          src={OFFICIAL_HOME_BG_MOBILE}
          alt="Fundo oficial do vale de Bibitopia com ponte de madeira e pedra, rio turquesa e trilha iluminada"
          className="w-full h-full object-cover object-center"
          referrerPolicy="no-referrer"
        />
      </picture>

      {/* Subtle Field-Notebook Paper Texture */}
      <div
        className="notebook-paper-dots absolute inset-0 pointer-events-none z-[5] opacity-35"
        aria-hidden="true"
      />

      {/* Official Live 3D Guardians Layer Positioned Over the Official Home Background */}
      <Suspense fallback={null}>
        <LobbyScene3D
          isSoftwareGl={isSoftwareGl}
          showcaseIds={showcaseIds}
          customGlbs={customGlbs}
          activeForms={activeForms}
        />
      </Suspense>

      {/* Subtle Atmospheric Light Motes */}
      <div
        className="absolute inset-0 pointer-events-none z-20"
        aria-hidden="true"
      >
        <span className="lobby-mote-1 absolute top-[39%] left-[28%] w-2 h-2 rounded-full bg-[#E8A317] border border-[#30204E]" />
        <span className="lobby-mote-2 absolute top-[45%] left-[72%] w-1.5 h-1.5 rounded-full bg-[#F3E9D2] border border-[#30204E]" />
        <span className="lobby-mote-3 absolute top-[55%] left-[51%] w-2 h-2 rounded-full bg-[#E8A317] border border-[#30204E]" />
      </div>

      {/* Handcrafted Field-Notebook Ink Border Frame */}
      <div
        className="absolute inset-2 sm:inset-3 rounded-xl border border-dashed border-[#30204E]/35 pointer-events-none z-20"
        aria-hidden="true"
      >
        <span className="absolute -top-0.5 -left-0.5 w-3.5 h-3.5 border-t-2 border-l-2 border-[#30204E] rounded-tl-sm" />
        <span className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 border-t-2 border-r-2 border-[#30204E] rounded-tr-sm" />
        <span className="absolute -bottom-0.5 -left-0.5 w-3.5 h-3.5 border-b-2 border-l-2 border-[#30204E] rounded-bl-sm" />
        <span className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 border-b-2 border-r-2 border-[#30204E] rounded-br-sm" />
      </div>

      {/* Unified Responsive Top Status Bar (Single Instance for Mobile & Desktop) */}
      <header className="relative z-30 px-3 sm:px-6 pt-3 sm:pt-5 max-w-[1440px] w-full mx-auto grid grid-cols-[minmax(0,1fr)_auto] md:flex md:flex-row md:items-center md:justify-between gap-2 md:gap-3">
        {/* 1. Brand Trigger: Quick Start */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          aria-label="Bibitopia TD — Entrar direto na fase selecionada"
          className="justify-self-start md:order-1 hud-pill-cream inline-flex items-center gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] cursor-pointer transition-colors shrink-0 min-h-[44px] sm:min-h-[52px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
        >
          <BrandMascotMark />
          <div className="flex items-center gap-1.5 whitespace-nowrap">
            <span className="font-display font-extrabold text-xl sm:text-2xl text-[#30204E] leading-none">
              Bibitopia
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] font-semibold px-1.5 sm:px-2 py-0.5 rounded-sm bg-[#5B3A92] text-[#F3E9D2] border border-[#30204E]">
              TD
            </span>
          </div>
        </button>

        {/* 2. Settings Trigger (Top-Right on Mobile Row 1 & Far-Right on Desktop) */}
        <button
          type="button"
          data-testid="lobby-settings-btn"
          onClick={() => setSettingsOpen(true)}
          aria-label="Configurações"
          className="col-start-2 justify-self-end md:col-start-auto md:order-4 hud-pill-dark inline-flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 shrink-0 rounded-xl bg-[#30204E] text-[#F3E9D2] border-2 border-[#B9A5E8] hover:bg-[#5B3A92] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
        >
          <Settings className="w-5 h-5" aria-hidden="true" />
        </button>

        {/* 3. Chapter & Stage Progress Selector */}
        <button
          type="button"
          onClick={onOpenStageSelector}
          aria-label={`Capítulo ${chapterPad} ${metrics.chapterTitle}, Fase ${stagePad} de ${metrics.totalStages}`}
          className="col-span-2 md:col-span-1 md:order-2 hud-pill-dark flex items-center justify-between md:justify-start gap-2.5 sm:gap-3 px-3 sm:px-4 py-2 rounded-xl bg-[#30204E] hover:bg-[#3E2B63] text-[#F3E9D2] border-2 border-[#B9A5E8] cursor-pointer transition-colors min-w-0 min-h-[46px] sm:min-h-[52px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-lg bg-[#3E2B63] border border-[#B9A5E8]/40">
              <Map
                className="w-4 h-4 text-[#E8A317]"
                aria-hidden="true"
              />
            </span>
            <div className="flex flex-col gap-1 text-left min-w-0">
              <div className="flex items-center gap-2 whitespace-nowrap">
                <span className="font-label text-xs font-bold text-[#F3E9D2] truncate">
                  Cap. {chapterPad} · {metrics.chapterTitle}
                </span>
                <span className="hidden md:inline font-mono text-[11px] font-semibold text-[#B9A5E8] tabular-nums">
                  FASE {stagePad}/{metrics.totalStages}
                </span>
              </div>
              <div
                className="w-36 sm:w-44 h-1.5 rounded-sm bg-[#3E2B63] overflow-hidden border border-[#B9A5E8]/40"
                aria-hidden="true"
              >
                <div
                  className="h-full bg-[#E8A317] transition-all"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <span className="md:hidden font-mono text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#3E2B63] text-[#B9A5E8] border border-[#B9A5E8]/40 tabular-nums whitespace-nowrap shrink-0">
            FASE {stagePad}/{metrics.totalStages}
          </span>
          <span className="hidden xl:inline font-mono text-[11px] font-semibold px-2.5 py-0.5 rounded-md bg-[#3E2B63] text-[#F3E9D2] border border-[#B9A5E8]/40 whitespace-nowrap shrink-0">
            {metrics.totalChapters} CAPÍTULOS
          </span>
        </button>

        {/* 4. Live Resources Cluster */}
        <div className="col-span-2 grid grid-cols-4 md:flex md:items-center md:order-3 md:ml-auto gap-1 sm:gap-2 min-w-0">
          {/* Gold */}
          <div
            className="hud-pill-cream flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl bg-[#F3E9D2] text-[#30204E] border-2 border-[#30204E] min-h-[44px] sm:min-h-[52px] min-w-0"
            data-testid="lobby-gold-pill"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 shrink-0 rounded-lg bg-[#E8A317]/20 border border-[#E8A317]">
              <FieldCoinIcon className="w-3.5 h-3.5 text-[#E8A317]" />
            </span>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-mono text-xs sm:text-sm font-bold text-[#30204E] tabular-nums whitespace-nowrap truncate">
                {metrics.gold}₽
              </span>
              <span className="font-mono text-[9px] font-semibold text-[#5E5370] whitespace-nowrap">
                OURO
              </span>
            </div>
          </div>

          {/* Centelhas / Acampamento */}
          <button
            type="button"
            onClick={onOpenCamp}
            data-testid="lobby-centelhas-pill"
            aria-label={`${centelhas} Centelhas permanentes. Abrir Acampamento`}
            className="hud-pill-cream flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] cursor-pointer text-left min-h-[44px] sm:min-h-[52px] min-w-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 shrink-0 rounded-lg bg-[#E8A317]/25 border border-[#E8A317]">
              <FieldCentelhaIcon className="w-3.5 h-3.5 text-[#E8A317]" />
            </span>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-mono text-xs sm:text-sm font-bold text-[#30204E] tabular-nums whitespace-nowrap truncate">
                {centelhas}
              </span>
              <span className="font-mono text-[9px] font-semibold text-[#5E5370] whitespace-nowrap truncate">
                CENTELHAS
              </span>
            </div>
          </button>

          {/* Captures & Charges */}
          <button
            type="button"
            onClick={() => setCaptureModalOpen(true)}
            data-testid="lobby-captures-pill"
            aria-label={`${metrics.captureCharges} cargas disponíveis`}
            className="hud-pill-cream flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] cursor-pointer text-left min-h-[44px] sm:min-h-[52px] min-w-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 shrink-0 rounded-lg bg-[#5B3A92]/15 border border-[#5B3A92]/40">
              <FieldCaptureSealIcon className="w-3.5 h-3.5 text-[#5B3A92]" />
            </span>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-mono text-xs sm:text-sm font-bold text-[#30204E] tabular-nums whitespace-nowrap truncate">
                {metrics.captureCharges}C · {metrics.capturedUnitsCount}
              </span>
              <span className="font-mono text-[9px] font-semibold text-[#5E5370] whitespace-nowrap truncate">
                CARGAS
              </span>
            </div>
          </button>

          {/* Roster Count */}
          <button
            type="button"
            onClick={onOpenRoster}
            data-testid="lobby-roster-pill"
            aria-label={`Elenco: ${metrics.ownedSpeciesCount} de ${metrics.totalRosterSpecies} espécies`}
            className="hud-pill-cream flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#30204E] cursor-pointer text-left min-h-[44px] sm:min-h-[52px] min-w-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
          >
            <span className="inline-flex items-center justify-center w-6 h-6 sm:w-8 sm:h-8 shrink-0 rounded-lg bg-[#5B3A92]/15 border border-[#5B3A92]/40">
              <FieldStarIcon className="w-3.5 h-3.5 text-[#5B3A92]" />
            </span>
            <div className="flex flex-col leading-tight min-w-0">
              <span className="font-mono text-xs sm:text-sm font-bold text-[#30204E] tabular-nums whitespace-nowrap truncate">
                {metrics.ownedSpeciesCount}/{metrics.totalRosterSpecies}
              </span>
              <span className="font-mono text-[9px] font-semibold text-[#5E5370] whitespace-nowrap">
                ELENCO
              </span>
            </div>
          </button>
        </div>
      </header>

      {/* Center World Scene Breathing Room */}
      <main className="relative z-20 flex-1 pointer-events-none" />

      {/* Unified Responsive Bottom 5-Item Dock Bar (Single Instance, Safe-Area Respected) */}
      <footer className="relative z-30 px-2.5 sm:px-6 pb-[max(0.75rem,env(safe-area-inset-bottom,0.75rem))] md:px-8 md:pb-6">
        <nav aria-label="Menu principal do lobby" className="max-w-4xl mx-auto">
          <div className="dock-shell grid grid-cols-5 items-end gap-1 sm:gap-3 px-1.5 sm:px-4 py-2 sm:py-3 rounded-2xl bg-[#30204E] border-2 border-[#B9A5E8]">
            {/* 1. Elenco */}
            <button
              type="button"
              data-open-roster="true"
              onClick={onOpenRoster}
              className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-0.5 sm:gap-1 py-1.5 px-0.5 sm:px-2 rounded-lg bg-[#3E2B63] text-[#F3E9D2] border border-[#B9A5E8]/45 hover:bg-[#5B3A92] cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
            >
              <Users
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#B9A5E8] shrink-0"
                aria-hidden="true"
              />
              <span className="font-hud font-bold text-[11px] sm:text-sm text-[#F3E9D2] leading-tight whitespace-nowrap">
                Elenco
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#B9A5E8] whitespace-nowrap">
                {metrics.ownedInstanceCount} CRIATURAS
              </span>
            </button>

            {/* 2. Captura & ★ */}
            <button
              type="button"
              data-testid="dock-capture-btn"
              onClick={() => setCaptureModalOpen(true)}
              className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-0.5 sm:gap-1 py-1.5 px-0.5 sm:px-2 rounded-lg bg-[#3E2B63] text-[#F3E9D2] border border-[#B9A5E8]/45 hover:bg-[#5B3A92] cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
            >
              <Sparkles
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#E8A317] shrink-0"
                aria-hidden="true"
              />
              <span className="font-hud font-bold text-[11px] sm:text-sm text-[#F3E9D2] leading-tight whitespace-nowrap">
                <span className="sm:hidden">Captura</span>
                <span className="hidden sm:inline">Captura & ★</span>
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#B9A5E8] whitespace-nowrap">
                EVOLUÇÕES
              </span>
            </button>

            {/* 3. Jogar (Featured Center Button) */}
            <button
              type="button"
              data-open-stages="true"
              data-testid="dock-play-btn"
              onClick={onOpenStageSelector}
              className="dock-play-btn lobby-play-breathe -mt-5 sm:-mt-8 min-h-[70px] sm:min-h-[96px] flex flex-col items-center justify-center gap-1 py-1.5 sm:py-3 px-1 sm:px-3 rounded-xl bg-[#F3E9D2] hover:bg-[#FAF2E3] text-[#30204E] border-2 border-[#E8A317] cursor-pointer transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
            >
              <span className="inline-flex items-center justify-center w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#5B3A92] text-[#F3E9D2] border-2 border-[#30204E]">
                <Play
                  className="w-4 h-4 sm:w-6 sm:h-6 fill-current ml-0.5"
                  aria-hidden="true"
                />
              </span>
              <span className="font-display font-extrabold text-sm sm:text-xl text-[#30204E] leading-none whitespace-nowrap">
                Jogar
              </span>
              <span className="hidden sm:inline font-mono text-[10px] font-semibold text-[#5B3A92] whitespace-nowrap">
                {metrics.totalChapters} CAPÍTULOS
              </span>
            </button>

            {/* 4. Sinergias */}
            <button
              type="button"
              data-testid="dock-synergies-btn"
              onClick={() => setSynergiesOpen(true)}
              className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-0.5 sm:gap-1 py-1.5 px-0.5 sm:px-2 rounded-lg bg-[#3E2B63] text-[#F3E9D2] border border-[#B9A5E8]/45 hover:bg-[#5B3A92] cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
            >
              <Network
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#B9A5E8] shrink-0"
                aria-hidden="true"
              />
              <span className="font-hud font-bold text-[11px] sm:text-sm text-[#F3E9D2] leading-tight whitespace-nowrap">
                Sinergias
              </span>
              <span className="hidden sm:inline font-mono text-[10px] text-[#B9A5E8] whitespace-nowrap">
                ROTAS & BÔNUS
              </span>
            </button>

            {/* 5. Estúdio .GLB */}
            {showStudio && (
              <button
                type="button"
                data-testid="dock-studio-btn"
                onClick={onOpenStudio}
                className="dock-btn min-h-[56px] sm:min-h-[68px] flex flex-col items-center justify-center gap-0.5 sm:gap-1 py-1.5 px-0.5 sm:px-2 rounded-lg bg-[#3E2B63] text-[#F3E9D2] border border-[#B9A5E8]/45 hover:bg-[#5B3A92] cursor-pointer transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E8A317]"
              >
                <Box
                  className="w-5 h-5 sm:w-6 sm:h-6 text-[#B9A5E8] shrink-0"
                  aria-hidden="true"
                />
                <span className="font-hud font-bold text-[11px] sm:text-sm text-[#F3E9D2] leading-tight whitespace-nowrap">
                  <span className="sm:hidden">.GLB</span>
                  <span className="hidden sm:inline">Estúdio .GLB</span>
                </span>
                <span className="hidden sm:inline font-mono text-[10px] text-[#B9A5E8] whitespace-nowrap">
                  MODELOS 3D
                </span>
              </button>
            )}
          </div>
        </nav>
      </footer>

      {/* Connected Hub Modals */}
      {synergiesOpen && (
        <Suspense fallback={null}>
          <SynergiesModal
            open={synergiesOpen}
            ownedUnits={ownedUnits}
            teamUnitIds={teamUnitIds}
            specialTeamUnitIds={specialTeamUnitIds}
            onOpenRoster={onOpenRoster}
            onClose={() => setSynergiesOpen(false)}
          />
        </Suspense>
      )}

      {captureModalOpen && (
        <Suspense fallback={null}>
          <CaptureEvolutionModal
            open={captureModalOpen}
            gold={gold}
            captureCharges={captureCharges}
            ownedUnits={ownedUnits}
            onPromoteUnit={onPromoteUnit}
            onOpenRoster={onOpenRoster}
            onOpenStageSelector={onOpenStageSelector}
            onClose={() => setCaptureModalOpen(false)}
          />
        </Suspense>
      )}

      {settingsOpen && (
        <Suspense fallback={null}>
          <SettingsModal
            open={settingsOpen}
            muted={muted}
            mentorEnabled={mentorEnabled}
            speedMultiplier={speedMultiplier}
            autoWave={autoWave}
            isSoftwareGl={isSoftwareGl}
            stageNumber={metrics.stageNumber}
            stageName={
              metrics.chapterTitle
                ? `${metrics.chapterTitle} • Fase ${stagePad}`
                : `Fase ${stagePad}`
            }
            unlockedStagesCount={metrics.unlockedStagesCount}
            totalStages={metrics.totalStages}
            ownedInstanceCount={metrics.ownedInstanceCount}
            onToggleMute={onToggleMute}
            onToggleMentor={onToggleMentor}
            onToggleSpeed={onToggleSpeed}
            onToggleAutoWave={onToggleAutoWave}
            onClose={() => setSettingsOpen(false)}
          />
        </Suspense>
      )}
    </div>
  );
};
