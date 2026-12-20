import { Calculator, CircleDashed, UserCheck, UtensilsCrossed } from 'lucide-react';
import type { AppTab } from '../domain/types';

interface BottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  hasLoggedToday: boolean;
  hasUpdate: boolean;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string; icon: typeof Calculator }> = [
  { id: 'calculator', label: 'คำนวณ', icon: Calculator },
  { id: 'tracker', label: 'วันนี้', icon: CircleDashed },
  { id: 'meals', label: 'จัดมื้อ', icon: UtensilsCrossed },
  { id: 'profile', label: 'โปรไฟล์', icon: UserCheck },
];

/** แถบนำทางด้านล่างสำหรับมือถือ (64px + safe-area-inset-bottom) */
export function BottomNav({ activeTab, onSelectTab, hasLoggedToday, hasUpdate }: BottomNavProps) {
  return (
    <nav
      aria-label="เมนูหลัก"
      className="fixed inset-x-0 bottom-0 z-30 border-t backdrop-blur-md safe-bottom-nav md:hidden"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
        borderColor: 'var(--border-subtle)',
      }}
    >
      <div className="mx-auto grid h-14 max-w-lg grid-cols-4 gap-1.5 px-1">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => onSelectTab(id)}
              className="relative flex min-h-[48px] flex-col items-center justify-center gap-1 rounded-2xl px-2 py-1.5 transition-colors"
              style={{
                backgroundColor: isActive ? 'var(--accent-soft)' : 'transparent',
                color: isActive ? 'var(--accent-text)' : 'var(--text-muted)',
              }}
            >
              <span className="relative">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {id === 'tracker' && hasLoggedToday && (
                  <span
                    className="absolute -right-1 -top-1 h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--success)' }}
                    aria-hidden="true"
                  />
                )}
                {id === 'profile' && hasUpdate && (
                  <span
                    className="absolute -right-1 -top-1 h-2 w-2 rounded-full"
                    style={{ backgroundColor: 'var(--amber)' }}
                    aria-label="มีอัปเดตใหม่"
                  />
                )}
              </span>
              <span className="text-xs font-medium leading-tight">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
