import { useEffect } from 'react';
import { X } from 'lucide-react';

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
      if (e.key === 'Escape') onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [taskTitle, onCancel]);

  if (!taskTitle) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#111110]/60 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="delete-modal-title"
    >
      <div className="w-full max-w-md border border-[#111110] bg-white">
        <div className="flex items-center justify-between border-b border-[#D9D6CE] bg-[#9A2818] px-5 py-3.5 text-[#FAFAF7]">
          <h2 id="delete-modal-title" className="font-mono text-[11px] uppercase tracking-[0.16em]">
            Confirm Permanent Removal
          </h2>
          <button
            type="button"
            onClick={onCancel}
            aria-label="Close confirmation"
            className="text-[#FAFAF7] hover:opacity-80"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-6">
          <p className="text-[16px] leading-relaxed text-[#111110]">
            Remove <strong className="font-semibold">&ldquo;{taskTitle}&rdquo;</strong> permanently
            from your MongoDB ledger? This action cannot be undone.
          </p>
          <div className="mt-6 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onCancel}
              className="border border-[#D9D6CE] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#111110] hover:border-[#111110]"
            >
              Keep Task
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={onConfirm}
              className="border border-[#9A2818] bg-[#9A2818] px-4 py-2.5 font-mono text-[11px] uppercase tracking-[0.14em] text-[#FAFAF7] hover:bg-[#5E150B] disabled:opacity-50"
            >
              {deleting ? 'Deleting…' : 'Delete Task'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
