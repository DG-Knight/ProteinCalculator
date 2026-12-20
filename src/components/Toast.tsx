import { Undo2, X } from 'lucide-react';
import type { ToastMessage } from '../hooks/useAppStore';

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

/** การแจ้งเตือนสั้นด้านล่างจอ รองรับปุ่มเลิกทำ (Undo) 5 วินาที */
export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  const accentColor =
    toast.tone === 'success'
      ? 'var(--success)'
      : toast.tone === 'warning'
        ? 'var(--amber)'
        : toast.tone === 'danger'
          ? 'var(--danger)'
          : 'var(--accent)';

  return (
    <div
      className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 toast-position"
      role="status"
      aria-live="polite"
    >
      <div
        className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-xl animate-modal-enter"
        style={{
          backgroundColor: 'var(--bg-elevated)',
          borderColor: 'var(--border-strong)',
          borderLeftWidth: 4,
          borderLeftColor: accentColor,
          color: 'var(--text-primary)',
        }}
      >
        <span className="text-sm font-medium leading-snug">{toast.message}</span>
        <div className="flex shrink-0 items-center gap-1">
          {toast.undoLabel && toast.onUndo && (
            <button
              type="button"
              onClick={() => {
                toast.onUndo?.();
                onDismiss();
              }}
              className="inline-flex min-h-[44px] items-center gap-1 rounded-xl px-3 text-sm font-semibold transition-colors"
              style={{
                backgroundColor: 'var(--accent-soft)',
                color: 'var(--accent-text)',
              }}
            >
              <Undo2 className="h-4 w-4" aria-hidden="true" />
              {toast.undoLabel}
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition-opacity hover:opacity-75"
            style={{ color: 'var(--text-muted)' }}
            aria-label="ปิดการแจ้งเตือน"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
