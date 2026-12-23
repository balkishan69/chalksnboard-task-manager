import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CloseIcon, EraserIcon } from '../icons/HandDrawnIcons';

interface DeleteConfirmModalProps {
  taskTitle: string | null;
  onCancel: () => void;
  onConfirm: () => void;
  deleting: boolean;
}

export function DeleteConfirmModal({
  taskTitle,
  onCancel,
  onConfirm,
  deleting,
}: DeleteConfirmModalProps) {
  useEffect(() => {
    if (!taskTitle) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskTitle, deleting, onCancel]);

  return (
    <AnimatePresence>
      {taskTitle && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => !deleting && onCancel()}
            className="absolute inset-0 bg-[#101E1A]/75"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="paper-note relative z-10 w-full max-w-md rounded-lg p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b-2 border-dashed border-[#1E2A28]/25 pb-3">
              <div className="flex items-center gap-2">
                <EraserIcon className="h-6 w-6 text-[#8B2626]" />
                <h2 id="delete-modal-title" className="font-heading text-[30px] leading-none text-[#1E2A28]">
                  Erase this note?
                </h2>
              </div>
              <button
                type="button"
                disabled={deleting}
                onClick={onCancel}
                aria-label="Cancel delete"
                className="inline-flex h-8 w-8 items-center justify-center rounded border-2 border-[#1E2A28] text-[#1E2A28]"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-4 text-[15px] leading-relaxed text-[#1E2A28]">
              This will permanently remove{' '}
              <strong className="font-bold">&ldquo;{taskTitle}&rdquo;</strong> from your board.
            </p>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={onCancel}
                className="rounded-md border-2 border-[#1E2A28] bg-white px-4 py-2 text-[14px] font-bold text-[#1E2A28] hover:bg-[#F1F2EA]"
              >
                Keep note
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={onConfirm}
                className="inline-flex items-center gap-1.5 rounded-md border-2 border-[#1E2A28] bg-[#F08A8A] px-4 py-2 text-[14px] font-bold text-[#1E2A28] shadow-[0_3px_0_#1E2A28] disabled:opacity-60"
              >
                <EraserIcon className="h-4 w-4" />
                <span>{deleting ? 'Erasing…' : 'Delete task'}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
