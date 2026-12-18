import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { FieldNoteQuillIcon } from './icons/FieldNotebookIcons';
import { paginateMentorText } from '../../game/mentorPagination';
import type { MentorMessage } from '../../types/game';

interface MentorOverlayProps {
  message: MentorMessage | null;
  enabled: boolean;
  onDismiss: () => void;
}

export const MentorOverlay: React.FC<MentorOverlayProps> = ({
  message,
  enabled,
  onDismiss,
}) => {
  const [pageIndex, setPageIndex] = useState(0);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  const messageId = message?.id ?? null;
  const fullText = message?.text ?? '';
  const pages = useMemo(() => paginateMentorText(fullText), [fullText]);

  useEffect(() => {
    setPageIndex(0);
  }, [messageId, fullText]);

  const currentPageText = pages[pageIndex] ?? '';
  const hasMorePages = pageIndex < pages.length - 1;

  useEffect(() => {
    if (!messageId || !enabled || !currentPageText) return;
    const autoTimer = window.setTimeout(() => {
      if (pageIndex < pages.length - 1) {
        setPageIndex((p) => p + 1);
      } else {
        onDismissRef.current();
      }
    }, 4500);

    return () => window.clearTimeout(autoTimer);
  }, [messageId, currentPageText, pageIndex, pages.length, enabled]);

  const handleAdvanceOrDismiss = () => {
    if (hasMorePages) {
      setPageIndex((p) => p + 1);
      return;
    }
    onDismissRef.current();
  };

  const accentBorder =
    message?.expression === 'alert'
      ? 'border-amber-400/60'
      : message?.expression === 'excited'
        ? 'border-emerald-400/60'
        : 'border-sky-400/50';

  return (
    <AnimatePresence>
      {message && enabled && (
        <motion.div
          key={message.id}
          initial={{ opacity: 0, y: -8, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="pointer-events-auto w-full max-w-md mx-auto"
          role="status"
          aria-live="polite"
          data-testid="mentor-panel"
        >
          <div
            className={`btd-hud-pill ${accentBorder} px-3 py-1.5 flex items-center gap-2`}
          >
            <FieldNoteQuillIcon className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <button
              type="button"
              onClick={handleAdvanceOrDismiss}
              aria-label={
                hasMorePages
                  ? 'Avançar dica'
                  : 'Fechar dica'
              }
              className="flex-1 min-w-0 text-left text-xs leading-snug text-[#FBF6E9] cursor-pointer py-0.5"
            >
              <span className="font-bold text-amber-300 mr-1.5">
                {message.title}:
              </span>
              <span className="text-[#E6D8B8]">{currentPageText}</span>
              {pages.length > 1 && (
                <span className="ml-1.5 font-mono-num text-[10px] text-sky-300">
                  ({pageIndex + 1}/{pages.length})
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => onDismissRef.current()}
              aria-label="Fechar dica"
              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#D9CCB0] hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
