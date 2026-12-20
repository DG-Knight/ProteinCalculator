import { CheckCircle2, Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect } from 'react';
import { createPortal } from 'react-dom';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPrompt: boolean;
  isIos: boolean;
  isInstalled: boolean;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
}

/** Modal แนะนำวิธีติดตั้งแอป PWA (แยกคู่มืออัตโนมัติสำหรับ Android/Desktop และ iOS Safari) */
export function PwaInstallModal({
  isOpen,
  onClose,
  canPrompt,
  isIos,
  isInstalled,
  onPromptInstall,
}: PwaInstallModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      style={{
        paddingTop: 'max(16px, var(--safe-top))',
        paddingBottom: 'max(16px, var(--safe-bottom))',
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-install-title"
    >
      <div
        className="max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border p-5 shadow-2xl overscroll-contain animate-modal-enter sm:p-6"
        style={{
          backgroundColor: 'var(--bg-surface)',
          borderColor: 'var(--border-subtle)',
          color: 'var(--text-primary)',
        }}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <img
              src="./icons/favicon.svg"
              alt="โปรตีนพอดี"
              width={48}
              height={48}
              className="h-12 w-12 rounded-2xl shadow-sm"
            />
            <div>
              <h2 id="pwa-install-title" className="text-lg font-bold">
                ติดตั้งแอปโปรตีนพอดี
              </h2>
              <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
                เปิดใช้งานเร็วเหมือนแอปแท้ ออฟไลน์ได้ 100%
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="touch-target inline-flex items-center justify-center rounded-full transition-colors"
            style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
            aria-label="ปิดหน้าต่างติดตั้งแอป"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          {isInstalled ? (
            <div
              className="flex items-start gap-3 rounded-2xl p-4"
              style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
            >
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">ติดตั้งแอปไว้บนเครื่องเรียบร้อยแล้ว</p>
                <p className="mt-1 opacity-90">
                  คุณสามารถเปิดใช้งานจากหน้าจอหลักได้ทันที แม้ไม่มีอินเทอร์เน็ต
                </p>
              </div>
            </div>
          ) : canPrompt ? (
            <div className="space-y-3">
              <p style={{ color: 'var(--text-secondary)' }}>
                อุปกรณ์ของคุณรองรับการติดตั้งทันที กดปุ่มด้านล่างเพื่อเพิ่มไอคอนลงหน้าจอหลัก
                ช่วยป้องกันเบราว์เซอร์ล้างข้อมูลการบันทึกด้วยครับ
              </p>
              <button
                type="button"
                onClick={() => {
                  void onPromptInstall();
                }}
                className="botanical-btn-primary flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-base font-semibold"
              >
                <Download className="h-5 w-5" aria-hidden="true" />
                ติดตั้งลงเครื่องนี้ทันที
              </button>
            </div>
          ) : isIos ? (
            <div
              className="space-y-3 rounded-2xl border p-4"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              <div className="flex items-center gap-2 font-semibold" style={{ color: 'var(--accent-text)' }}>
                <Smartphone className="h-4 w-4" aria-hidden="true" />
                วิธีติดตั้งบน iPhone / iPad (Safari)
              </div>
              <ol className="list-decimal space-y-2 pl-5" style={{ color: 'var(--text-secondary)' }}>
                <li>
                  แตะปุ่ม <strong className="inline-flex items-center gap-1 font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Share className="inline h-4 w-4" aria-hidden="true" /> แชร์ (Share)
                  </strong>{' '}
                  ด้านล่างหน้าจอ Safari
                </li>
                <li>
                  เลื่อนลงแล้วเลือก <strong style={{ color: 'var(--text-primary)' }}>“เพิ่มไปยังหน้าจอโฮม” (Add to Home Screen)</strong>
                </li>
                <li>
                  แตะ <strong style={{ color: 'var(--text-primary)' }}>“เพิ่ม” (Add)</strong> มุมขวาบน เพื่อเริ่มใช้งานแบบเต็มจอ
                </li>
              </ol>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                เคล็ดลับ: การติดตั้งลงหน้าจอโฮมช่วยลดความเสี่ยงที่ Safari จะล้างแคชข้อมูลเมื่อไม่ได้เปิดเว็บนานเกิน 7 วัน
              </p>
            </div>
          ) : (
            <div
              className="space-y-2 rounded-2xl border p-4"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              <p className="font-semibold" style={{ color: 'var(--accent-text)' }}>
                วิธีติดตั้งบนเบราว์เซอร์ Chrome / Edge
              </p>
              <p style={{ color: 'var(--text-secondary)' }}>
                กดที่ไอคอนติดตั้ง (รูปหน้าจอมีลูกศรลง) บริเวณแถบที่อยู่ด้านบน หรือเปิดเมนูเบราว์เซอร์
                แล้วเลือก <strong>“ติดตั้งแอป” (Install app)</strong> หรือ <strong>“เพิ่มไปยังหน้าจอหลัก”</strong>
              </p>
            </div>
          )}
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border px-5 py-2 text-sm font-medium transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          >
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
