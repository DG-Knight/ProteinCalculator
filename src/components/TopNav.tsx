import {
  Calculator,
  CircleDashed,
  Download,
  Moon,
  Sun,
  UserCheck,
  UtensilsCrossed,
  WifiOff,
} from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { AppTab } from '../domain/types';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  isInstalled: boolean;
  onOpenInstall: () => void;
  isOnline: boolean;
  hasUpdate: boolean;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Calculator }> = [
  { id: 'calculator', label: 'คำนวณ', icon: Calculator },
  { id: 'tracker', label: 'วันนี้', icon: CircleDashed },
  { id: 'meals', label: 'จัดมื้อ', icon: UtensilsCrossed },
  { id: 'profile', label: 'โปรไฟล์', icon: UserCheck },
];

/** แถบนำทางด้านบนสำหรับ Tablet/Desktop พร้อมแถบสลับธีมและปุ่มติดตั้งแอป */
export function TopNav({
  activeTab,
  onSelectTab,
  isDark,
  onToggleTheme,
  isInstalled,
  onOpenInstall,
  isOnline,
  hasUpdate,
}: TopNavProps) {
  const headerRef = useRef<HTMLElement | null>(null);

  // อัปเดตตัวแปร --header-offset ตามความสูงจริงของแถบหัว (รองรับ Notch / Dynamic Island / Status Bar ทุกรุ่น)
  useEffect(() => {
    const el = headerRef.current;
    if (!el || typeof document === 'undefined') return;
    const syncHeight = () => {
      const h = Math.round(el.getBoundingClientRect().height);
      if (h > 0) {
        document.documentElement.style.setProperty('--header-offset', `${h}px`);
      }
    };
    syncHeight();
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(syncHeight);
      ro.observe(el);
      return () => ro.disconnect();
    }
    return undefined;
  }, []);

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-30 border-b backdrop-blur-md safe-top safe-x"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 88%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 md:h-16">
        {/* แบรนด์หลัก */}
        <button
          type="button"
          onClick={() => onSelectTab('calculator')}
          className="flex min-h-[44px] shrink-0 items-center gap-2.5 whitespace-nowrap rounded-xl pr-1 text-left transition-opacity hover:opacity-90"
        >
          <img
            src="./icons/favicon.svg"
            alt="ไอคอนโปรตีนพอดี"
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-xl shadow-sm"
          />
          <div className="leading-tight">
            <div className="text-base font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
              โปรตีนพอดี
            </div>
            <div className="hidden text-xs lg:block" style={{ color: 'var(--text-muted)' }}>
              Smart Hybrid Protein
            </div>
          </div>
        </button>

        {/* Segmented Pill Navigation สำหรับหน้าจอ >= 768px */}
        <nav
          aria-label="เมนูนำทางหลัก (เดสก์ท็อป)"
          className="hidden items-center gap-1 rounded-full border p-1 md:flex"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectTab(id)}
                className="relative flex min-h-[44px] items-center gap-1.5 whitespace-nowrap rounded-full px-3 text-sm font-medium transition-all lg:gap-2 lg:px-4"
                style={{
                  backgroundColor: isActive ? 'var(--bg-surface)' : 'transparent',
                  color: isActive ? 'var(--accent-text)' : 'var(--text-secondary)',
                  boxShadow: isActive ? 'var(--shadow-card)' : 'none',
                }}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
                {id === 'profile' && hasUpdate && (
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--amber)' }}
                    aria-label="มีอัปเดตใหม่"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* ปุ่มจัดการด้านขวา */}
        <div className="flex items-center gap-2">
          {!isOnline && (
            <span
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--amber-soft)',
                color: 'var(--amber)',
              }}
              role="status"
            >
              <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ออฟไลน์
            </span>
          )}

          {!isInstalled && (
            <button
              type="button"
              onClick={onOpenInstall}
              className="touch-target inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-3 text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-text)',
              }}
              aria-label="ติดตั้งแอปลงเครื่อง"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline md:hidden lg:inline">ติดตั้งแอป</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="touch-target inline-flex items-center justify-center rounded-full border transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            title={isDark ? 'โหมดสว่าง' : 'โหมดมืด'}
          >
            {isDark ? (
              <Sun className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Moon className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
