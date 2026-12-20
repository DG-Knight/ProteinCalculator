import {
  Award,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCopy,
  Droplets,
  Minus,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { ProgressRing } from '../../components/ProgressRing';
import { WeeklyBarChart } from '../../components/WeeklyBarChart';
import { FOOD_CATEGORIES } from '../../data/thaiFoods';
import {
  formatThaiShortDate,
  formatThaiWeekday,
  toLocalDateKey,
} from '../../domain/dateUtils';
import { buildSmartNudge } from '../../domain/proteinEngine';
import type {
  DailyHistoryPoint,
  DailyLog,
  FoodCategory,
  FoodItem,
  Goal,
  MealCount,
  WaterIntakeResult,
} from '../../domain/types';

interface TrackerTabProps {
  selectedDate: string;
  onSelectDate: (dateKey: string) => void;
  onShiftDate: (deltaDays: number) => void;
  currentLog?: DailyLog;
  yesterdayLogCount: number;
  dailyTotals: { totalProteinG: number; totalCalories: number; entryCount: number };
  activeTargetG: number;
  mealCount: MealCount;
  goal: Goal;
  waterGoal: WaterIntakeResult;
  currentWaterMl: number;
  onAdjustWater: (deltaMl: number) => void;
  allFoods: FoodItem[];
  favoriteFoodIds: string[];
  onToggleFavorite: (foodId: string) => void;
  onAddFood: (food: FoodItem, servings?: number) => void;
  onUpdateServings: (entryId: string, nextServings: number) => void;
  onRemoveEntry: (entryId: string) => void;
  onCopyYesterday: () => void;
  onAddCustomFood: (input: {
    name: string;
    proteinG: number;
    calories: number;
    servingLabel: string;
    category: FoodCategory;
    addToToday?: boolean;
    markFavorite?: boolean;
  }) => FoodItem | null;
  history7Days: DailyHistoryPoint[];
  streak: { currentStreak: number; longestStreak: number; hitDaysLast7: number };
}

type FilterKey = 'all' | 'favorites' | FoodCategory;

const SERVING_CHIPS = [0.5, 1, 1.5, 2];

/** แท็บ 2: บันทึกโปรตีนประจำวัน (Hero Ring + Smart Nudge + น้ำดื่ม + คลังอาหารไทย + กราฟ 7 วัน) */
export function TrackerTab({
  selectedDate,
  onSelectDate,
  onShiftDate,
  currentLog,
  yesterdayLogCount,
  dailyTotals,
  activeTargetG,
  mealCount,
  goal,
  waterGoal,
  currentWaterMl,
  onAdjustWater,
  allFoods,
  favoriteFoodIds,
  onToggleFavorite,
  onAddFood,
  onUpdateServings,
  onRemoveEntry,
  onCopyYesterday,
  onAddCustomFood,
  history7Days,
  streak,
}: TrackerTabProps) {
  const todayKey = toLocalDateKey();
  const isToday = selectedDate === todayKey;

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<FilterKey>('all');
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [customModalOpen, setCustomModalOpen] = useState(false);

  // ฟิลด์ของฟอร์มเพิ่มอาหารเอง
  const [customName, setCustomName] = useState('');
  const [customProtein, setCustomProtein] = useState('');
  const [customCalories, setCustomCalories] = useState('');
  const [customServing, setCustomServing] = useState('1 หน่วย');
  const [customCategory, setCustomCategory] = useState<FoodCategory>('whey-snack');
  const [customAddNow, setCustomAddNow] = useState(true);
  const [customMarkFav, setCustomMarkFav] = useState(false);

  useEffect(() => {
    if (!customModalOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setCustomModalOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [customModalOpen]);

  const smartNudge = useMemo(
    () =>
      buildSmartNudge({
        remainingGrams: activeTargetG - dailyTotals.totalProteinG,
        currentHour: new Date().getHours(),
        foods: allFoods,
        goal,
      }),
    [activeTargetG, dailyTotals.totalProteinG, allFoods, goal],
  );

  // กรองคลังอาหารตามคำค้นหาและหมวดหมู่
  const filteredFoods = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allFoods.filter((food) => {
      if (selectedFilter === 'favorites' && !favoriteFoodIds.includes(food.id)) {
        return false;
      }
      if (
        selectedFilter !== 'all' &&
        selectedFilter !== 'favorites' &&
        food.category !== selectedFilter
      ) {
        return false;
      }
      if (!q) return true;
      const haystacks = [
        food.name,
        food.servingLabel,
        ...(food.aliases ?? []),
        ...(food.tags ?? []),
      ];
      return haystacks.some((text) => text.toLowerCase().includes(q));
    });
  }, [allFoods, searchQuery, selectedFilter, favoriteFoodIds]);

  const handleQuickAdd = (food: FoodItem, servings = 1) => {
    onAddFood(food, servings);
    setJustAddedId(food.id);
    window.setTimeout(() => {
      setJustAddedId((curr) => (curr === food.id ? null : curr));
    }, 800);
  };

  const handleCreateCustomFood = (event: React.FormEvent) => {
    event.preventDefault();
    const proteinVal = Number(customProtein);
    if (!customName.trim() || !Number.isFinite(proteinVal) || proteinVal < 0) {
      return;
    }
    const calVal = customCalories === '' ? 0 : Number(customCalories);
    const created = onAddCustomFood({
      name: customName,
      proteinG: proteinVal,
      calories: Number.isFinite(calVal) && calVal >= 0 ? calVal : 0,
      servingLabel: customServing,
      category: customCategory,
      addToToday: customAddNow,
      markFavorite: customMarkFav,
    });
    if (created) {
      setCustomName('');
      setCustomProtein('');
      setCustomCalories('');
      setCustomServing('1 หน่วย');
      setCustomModalOpen(false);
    }
  };

  const waterRatio = Math.min(100, Math.round((currentWaterMl / Math.max(250, waterGoal.totalMl)) * 100));
  const perMealTarget = Math.round(activeTargetG / mealCount);

  return (
    <div className="space-y-5 animate-tab-enter">
      {/* แถบเลือกวันที่ */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
            {isToday ? 'บันทึกโปรตีนวันนี้' : `บันทึกวันที่ ${formatThaiShortDate(selectedDate)}`}
          </h1>
          <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            {formatThaiWeekday(selectedDate)} {formatThaiShortDate(selectedDate)} · แบ่งเป้า ~{perMealTarget} ก./มื้อ ({mealCount} มื้อ)
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-full border p-1"
          style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        >
          <button
            type="button"
            onClick={() => onShiftDate(-1)}
            className="touch-target inline-flex items-center justify-center rounded-full"
            aria-label="ย้อนดูวันก่อนหน้า"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onSelectDate(todayKey)}
            className="min-h-[44px] whitespace-nowrap rounded-full px-3 text-sm font-semibold"
            style={{
              backgroundColor: isToday ? 'var(--accent-soft)' : 'transparent',
              color: isToday ? 'var(--accent-text)' : 'var(--text-secondary)',
            }}
          >
            {isToday ? 'วันนี้' : `${formatThaiShortDate(selectedDate)} · กลับวันนี้`}
          </button>
          <button
            type="button"
            disabled={isToday}
            onClick={() => onShiftDate(1)}
            className="touch-target inline-flex items-center justify-center rounded-full disabled:opacity-35"
            aria-label="ดูวันถัดไป"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* แถวบน: Hero Ring + Smart Nudge + น้ำดื่มวันนี้ */}
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
        <section className="botanical-card flex flex-col items-center justify-center rounded-3xl p-6 md:col-span-5">
          <ProgressRing consumedG={dailyTotals.totalProteinG} targetG={activeTargetG} />
          <div className="mt-4 flex w-full items-center justify-around border-t pt-3 text-center text-xs" style={{ borderColor: 'var(--border-subtle)' }}>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>บันทึกแล้ว</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">{dailyTotals.entryCount} รายการ</div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>พลังงานรวม</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">
                {dailyTotals.totalCalories.toLocaleString('en-US')} kcal
              </div>
            </div>
            <div>
              <div style={{ color: 'var(--text-muted)' }}>เป้าหมาย</div>
              <div className="mt-0.5 text-sm font-bold tabular-nums">{activeTargetG} ก.</div>
            </div>
          </div>
        </section>

        <div className="flex flex-col gap-4 md:col-span-7">
          {/* Smart Nudge Card */}
          <section
            className="botanical-card rounded-3xl p-5"
            style={{
              backgroundColor:
                smartNudge.status === 'complete' ? 'var(--success-soft)' : 'var(--bg-surface)',
              borderColor:
                smartNudge.status === 'complete' ? 'var(--success)' : 'var(--border-subtle)',
            }}
          >
            <div className="flex items-start gap-3">
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor:
                    smartNudge.status === 'complete' ? 'var(--success)' : 'var(--accent-soft)',
                  color: smartNudge.status === 'complete' ? '#ffffff' : 'var(--accent-text)',
                }}
              >
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  {smartNudge.headline}
                </h2>
                <p className="mt-0.5 text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {smartNudge.message}
                </p>
              </div>
            </div>

            {smartNudge.suggestions.length > 0 && (
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3 md:grid-cols-1 xl:grid-cols-3">
                {smartNudge.suggestions.map(({ food, suggestedServings, coveredGrams }) => (
                  <button
                    key={food.id}
                    type="button"
                    onClick={() => handleQuickAdd(food, suggestedServings)}
                    className="flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border px-3 py-2 text-left transition-colors hover:opacity-95"
                    style={{
                      backgroundColor: 'var(--bg-subtle)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {food.name}
                      </div>
                      <div className="text-[11px] tabular-nums" style={{ color: 'var(--accent-text)' }}>
                        {suggestedServings}× · +{coveredGrams} ก.
                      </div>
                    </div>
                    <span
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
                      aria-hidden="true"
                    >
                      <Plus className="h-4 w-4" />
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* การ์ดดื่มน้ำวันนี้ */}
          <section className="botanical-card rounded-3xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl"
                  style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                >
                  <Droplets className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h2 className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    น้ำดื่มวันนี้
                  </h2>
                  <p className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                    {currentWaterMl.toLocaleString('en-US')} / {waterGoal.totalMl.toLocaleString('en-US')} มล. ({waterRatio}%)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onAdjustWater(-250)}
                  disabled={currentWaterMl <= 0}
                  className="touch-target inline-flex items-center gap-1 rounded-xl border px-3 text-xs font-semibold disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                  aria-label="ลดน้ำดื่ม 250 มล."
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                  250 มล.
                </button>
                <button
                  type="button"
                  onClick={() => onAdjustWater(250)}
                  className="botanical-btn-primary inline-flex items-center gap-1 rounded-xl px-3.5 text-xs font-semibold"
                  aria-label="เพิ่มน้ำดื่ม 250 มล."
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  250 มล.
                </button>
              </div>
            </div>
            <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-muted)' }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${waterRatio}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
          </section>
        </div>
      </div>

      {/* รายการที่กินวันนี้ */}
      <section className="botanical-card rounded-3xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
            รายการที่บันทึก ({currentLog?.entries.length ?? 0})
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            {yesterdayLogCount > 0 && (
              <button
                type="button"
                onClick={onCopyYesterday}
                className="touch-target inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--accent-text)',
                }}
              >
                <ClipboardCopy className="h-4 w-4" aria-hidden="true" />
                คัดลอกจากเมื่อวาน ({yesterdayLogCount})
              </button>
            )}
            <button
              type="button"
              onClick={() => setCustomModalOpen(true)}
              className="botanical-btn-primary inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มอาหารเอง
            </button>
          </div>
        </div>

        {!currentLog || currentLog.entries.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-6 text-center text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            พร้อมเริ่มต้นวันใหม่แล้ว! แตะปุ่ม + เพิ่มเมนูจากคลังด้านล่าง
            {yesterdayLogCount > 0 ? ' หรือกด “คัดลอกจากเมื่อวาน” ได้เลย' : 'ได้เลย'}
          </div>
        ) : (
          <ul className="space-y-2.5">
            {currentLog.entries.map((entry) => {
              const entryProtein = Math.round(entry.proteinG * entry.servings * 10) / 10;
              const entryCal = Math.round(entry.calories * entry.servings);
              return (
                <li
                  key={entry.id}
                  className="space-y-2.5 rounded-2xl border px-3.5 py-3"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  {/* แถวบน: ชื่ออาหาร/แคลอรี ซ้าย — ยอดโปรตีน + ปุ่มลบ ขวา (ไม่ตกบรรทัดบนจอ 360px) */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {entry.name}
                      </div>
                      <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {entry.servingLabel} · {entry.servings}× · {entryCal} kcal
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <span
                        className="text-right text-sm font-bold tabular-nums"
                        style={{ color: 'var(--accent-text)' }}
                      >
                        +{entryProtein} ก.
                      </span>

                      <button
                        type="button"
                        onClick={() => onRemoveEntry(entry.id)}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl transition-colors hover:opacity-80"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label={`ลบ ${entry.name}`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* แถวล่าง: ตัวคูณด่วน 0.5×–2× และปุ่ม -/+ ปรับได้เกิน 2 หน่วย (Touch target ≥ 44px) */}
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <div className="inline-flex flex-wrap items-center gap-1">
                      {SERVING_CHIPS.map((mult) => {
                        const active = Math.abs(entry.servings - mult) < 0.01;
                        return (
                          <button
                            key={mult}
                            type="button"
                            aria-pressed={active}
                            onClick={() => onUpdateServings(entry.id, mult)}
                            className="min-h-[44px] min-w-[44px] rounded-xl px-2 text-xs font-semibold tabular-nums transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                              color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                            }}
                          >
                            {mult}×
                          </button>
                        );
                      })}
                    </div>

                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateServings(
                            entry.id,
                            Math.max(0.5, Math.round((entry.servings - 0.5) * 10) / 10),
                          )
                        }
                        disabled={entry.servings <= 0.5}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-35"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                        aria-label={`ลดจำนวนเสิร์ฟ ${entry.name}`}
                      >
                        <Minus className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateServings(
                            entry.id,
                            Math.min(10, Math.round((entry.servings + 0.5) * 10) / 10),
                          )
                        }
                        disabled={entry.servings >= 10}
                        className="inline-flex h-11 w-11 items-center justify-center rounded-xl border disabled:opacity-35"
                        style={{
                          backgroundColor: 'var(--bg-surface)',
                          borderColor: 'var(--border-subtle)',
                          color: 'var(--text-primary)',
                        }}
                        aria-label={`เพิ่มจำนวนเสิร์ฟ ${entry.name}`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* คลังอาหารไทย 60 รายการ */}
      <section className="botanical-card rounded-3xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              คลังอาหารไทย (แตะ + เพื่อเพิ่มทันที)
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              ค่าโภชนาการเป็นค่าประมาณการเพื่อช่วยวางแผนประจำวัน
            </p>
          </div>
          <span className="text-xs font-medium tabular-nums" style={{ color: 'var(--text-muted)' }}>
            พบ {filteredFoods.length} รายการ
          </span>
        </div>

        {/* ค้นหา */}
        <div className="relative mb-3">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: 'var(--text-muted)' }}
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder="ค้นหา เช่น อกไก่, ไข่ต้ม, 7-11, whey"
            aria-label="ค้นหาอาหารไทย"
            className="w-full rounded-2xl border py-2.5 pl-10 pr-4 outline-none"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
          />
        </div>

        {/* หมวดหมู่ Pills */}
        <div className="mb-4 flex gap-2 overflow-x-auto pb-1 no-scrollbar">
          {[
            { id: 'all' as FilterKey, label: 'ทั้งหมด' },
            { id: 'favorites' as FilterKey, label: `รายการโปรด (${favoriteFoodIds.length})` },
            ...FOOD_CATEGORIES.map((c) => ({ id: c.id as FilterKey, label: c.label })),
          ].map((pill) => {
            const active = selectedFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedFilter(pill.id)}
                className="min-h-[44px] shrink-0 rounded-full border px-3.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                }}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        {/* Grid รายการอาหาร */}
        {filteredFoods.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-6 text-center text-sm"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-strong)',
              color: 'var(--text-secondary)',
            }}
          >
            <p>ยังไม่พบเมนูที่ค้นหา เพิ่มเก็บไว้ใช้ครั้งต่อไปได้เลยนะ</p>
            <button
              type="button"
              onClick={() => {
                setCustomName(searchQuery.trim());
                setCustomModalOpen(true);
              }}
              className="botanical-btn-primary mt-3 inline-flex items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              เพิ่มอาหารเอง
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredFoods.map((food) => {
              const isFav = favoriteFoodIds.includes(food.id);
              const isJustAdded = justAddedId === food.id;
              return (
                <div
                  key={food.id}
                  className="flex items-center justify-between gap-2.5 rounded-2xl border p-3 transition-colors"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                        {food.name}
                      </span>
                      {food.isCustom && (
                        <span
                          className="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold"
                          style={{ backgroundColor: 'var(--coral-soft)', color: 'var(--coral-text)' }}
                        >
                          เอง
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
                      {food.servingLabel} · {food.calories} kcal
                    </div>
                    <div className="mt-1 text-xs font-bold tabular-nums" style={{ color: 'var(--accent-text)' }}>
                      โปรตีน {food.proteinG} ก.
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onToggleFavorite(food.id)}
                      aria-pressed={isFav}
                      aria-label={isFav ? `นำ ${food.name} ออกจากรายการโปรด` : `ปักหมุด ${food.name} เป็นรายการโปรด`}
                      className="touch-target inline-flex items-center justify-center rounded-xl transition-colors"
                      style={{ color: isFav ? 'var(--amber)' : 'var(--text-muted)' }}
                    >
                      <Star className="h-4 w-4" fill={isFav ? 'currentColor' : 'none'} aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleQuickAdd(food, 1)}
                      aria-label={`เพิ่ม ${food.name}`}
                      className="touch-target inline-flex items-center justify-center rounded-2xl transition-all active:scale-92"
                      style={{
                        backgroundColor: isJustAdded ? 'var(--success)' : 'var(--accent)',
                        color: '#ffffff',
                      }}
                    >
                      {isJustAdded ? (
                        <Check className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Plus className="h-5 w-5" aria-hidden="true" />
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* กราฟ 7 วัน + ความสม่ำเสมอ (Positive Reinforcement) */}
      <section className="botanical-card rounded-3xl p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              ความสม่ำเสมอย้อนหลัง 7 วัน
            </h2>
            <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
              นับวันที่ทำได้อย่างน้อย 80% ของเป้าหมาย (ไม่กดดัน ไม่ตำหนิ)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 tabular-nums"
              style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
            >
              <Award className="h-4 w-4" aria-hidden="true" />
              ถึงเป้า {streak.hitDaysLast7}/7 วัน
            </span>
            {streak.currentStreak > 0 && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 tabular-nums"
                style={{ backgroundColor: 'var(--success-soft)', color: 'var(--success)' }}
              >
                ต่อเนื่อง {streak.currentStreak} วัน
              </span>
            )}
          </div>
        </div>
        <WeeklyBarChart
          points={history7Days}
          selectedDate={selectedDate}
          onSelectDate={onSelectDate}
        />
      </section>

      {/* Modal เพิ่มอาหารเอง (เรนเดอร์ผ่าน Portal ไปยัง document.body เพื่อให้ติด Viewport จริงทุกหน้าจอ) */}
      {customModalOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
            style={{
              paddingTop: 'max(16px, var(--safe-top))',
              paddingBottom: 'max(16px, var(--safe-bottom))',
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget) setCustomModalOpen(false);
            }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="custom-food-title"
          >
            <form
              onSubmit={handleCreateCustomFood}
              className="max-h-[calc(100dvh-2rem)] w-full max-w-md space-y-4 overflow-y-auto rounded-3xl border p-5 shadow-2xl overscroll-contain animate-modal-enter sm:p-6"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-primary)',
              }}
            >
            <div
              className="sticky top-0 z-10 -mx-5 -mt-5 mb-2 flex items-center justify-between gap-3 border-b px-5 py-3.5 sm:-mx-6 sm:-mt-6 sm:px-6"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <h2 id="custom-food-title" className="text-lg font-bold">
                เพิ่มอาหารเอง
              </h2>
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="inline-flex h-11 w-11 items-center justify-center rounded-full"
                style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-secondary)' }}
                aria-label="ปิดหน้าต่างเพิ่มอาหารเอง"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <label className="block space-y-1 text-sm font-medium">
              <span>ชื่ออาหาร *</span>
              <input
                type="text"
                required
                value={customName}
                onChange={(event) => setCustomName(event.target.value)}
                placeholder="เช่น โปรตีนเชคสูตรโปรด"
                className="w-full rounded-xl border px-3 py-2.5 outline-none"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--text-primary)',
                }}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1 text-sm font-medium">
                <span>โปรตีน (กรัม) *</span>
                <input
                  type="number"
                  required
                  min={0}
                  max={500}
                  step={0.1}
                  inputMode="decimal"
                  value={customProtein}
                  onChange={(event) => setCustomProtein(event.target.value)}
                  placeholder="25"
                  className="w-full rounded-xl border px-3 py-2.5 outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              <label className="block space-y-1 text-sm font-medium">
                <span>แคลอรี (kcal)</span>
                <input
                  type="number"
                  min={0}
                  max={5000}
                  inputMode="numeric"
                  value={customCalories}
                  onChange={(event) => setCustomCalories(event.target.value)}
                  placeholder="140"
                  className="w-full rounded-xl border px-3 py-2.5 outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block space-y-1 text-sm font-medium">
                <span>หน่วยบริโภค</span>
                <input
                  type="text"
                  value={customServing}
                  onChange={(event) => setCustomServing(event.target.value)}
                  placeholder="1 แก้ว"
                  className="min-h-[44px] w-full rounded-xl border px-3 py-2.5 outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
              </label>

              <label className="block space-y-1 text-sm font-medium">
                <span>หมวดหมู่</span>
                <select
                  value={customCategory}
                  onChange={(event) => setCustomCategory(event.target.value as FoodCategory)}
                  className="min-h-[44px] w-full rounded-xl border px-3 py-2.5 outline-none"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                >
                  {FOOD_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="space-y-2 text-sm">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={customAddNow}
                  onChange={(event) => setCustomAddNow(event.target.checked)}
                  className="h-4 w-4"
                />
                <span>บันทึกเข้าวันนี้ทันที</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={customMarkFav}
                  onChange={(event) => setCustomMarkFav(event.target.checked)}
                  className="h-4 w-4"
                />
                <span>ปักหมุดเป็นรายการโปรด</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setCustomModalOpen(false)}
                className="touch-target rounded-xl border px-4 text-sm font-medium"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-secondary)',
                }}
              >
                ยกเลิก
              </button>
              <button
                type="submit"
                className="botanical-btn-primary rounded-xl px-5 text-sm font-semibold"
              >
                บันทึกอาหาร
              </button>
            </div>
          </form>
        </div>,
          document.body,
        )}
    </div>
  );
}
