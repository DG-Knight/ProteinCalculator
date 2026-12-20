import { RefreshCw, X } from 'lucide-react';

interface PwaUpdateBannerProps {
  visible: boolean;
  onUpdate: () => void;
  onDismiss: () => void;
}

/** แถบแจ้งเตือนเมื่อมีเวอร์ชันใหม่ของแอปพร้อมอัปเดตอย่างปลอดภัย */
export function PwaUpdateBanner({ visible, onUpdate, onDismiss }: PwaUpdateBannerProps) {
  if (!visible) return null;

  return (
    <div
      className="mx-auto mt-3 max-w-6xl safe-x"
      role="status"
      aria-live="polite"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 shadow-sm"
        style={{
          backgroundColor: 'var(--accent-soft)',
          borderColor: 'var(--accent)',
          color: 'var(--accent-text)',
        }}
      >
        <div className="flex items-center gap-2.5 text-sm font-medium">
          <RefreshCw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>มีเวอร์ชันใหม่พร้อมฟีเจอร์ที่ดียิ่งขึ้น แตะเพื่ออัปเดตได้เลย</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onUpdate}
            className="botanical-btn-primary rounded-xl px-4 py-2 text-sm font-semibold"
          >
            อัปเดตเลย
          </button>
          <button
            type="button"
            onClick={onDismiss}
            className="touch-target inline-flex items-center justify-center rounded-xl transition-opacity hover:opacity-80"
            aria-label="ปิดการแจ้งเตือนอัปเดต"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
