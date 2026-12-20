import { Plus, UtensilsCrossed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { calculateFoodEquivalents } from '../../domain/proteinEngine';
import type { FoodItem, MealTemplate, ProteinResult } from '../../domain/types';

interface MealsTabProps {
  proteinResult: ProteinResult;
  allFoods: FoodItem[];
  mealTemplates: MealTemplate[];
  onAddMealTemplate: (template: MealTemplate) => void;
  onAddSingleFood: (food: FoodItem, servings?: number) => void;
}

const GOAL_TAG_LABEL: Record<MealTemplate['goalTag'], string> = {
  lose: 'ลดไขมัน',
  gain: 'สร้างกล้าม',
  plant: 'โปรตีนพืช',
  convenience: 'สะดวก 7-11',
  budget: 'ประหยัดคุ้ม',
  senior: 'วัย 60+ ย่อยง่าย',
};

/** แท็บ 3: ไอเดียจัดมื้ออาหารไทย (เทียบเป้าหมายเป็นอาหารจริง + ชุดเมนูแนะนำ 6 ธีม) */
export function MealsTab({
  proteinResult,
  allFoods,
  mealTemplates,
  onAddMealTemplate,
  onAddSingleFood,
}: MealsTabProps) {
  const [scope, setScope] = useState<'day' | 'meal'>('day');

  const compareGrams = scope === 'day' ? proteinResult.targetRounded : proteinResult.perMeal;
  const equivalents = useMemo(() => calculateFoodEquivalents(compareGrams), [compareGrams]);

  const foodLookup = useMemo(
    () => new Map<string, FoodItem>(allFoods.map((f) => [f.id, f])),
    [allFoods],
  );

  return (
    <div className="space-y-6 animate-tab-enter">
      {/* ส่วนที่ 1: เทียบเป้าหมายเป็นอาหารจริง */}
      <section className="botanical-card rounded-3xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--text-primary)' }}>
              เทียบเป้าหมายเป็นอาหารไทยจริง
            </h1>
            <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
              เป้าหมายของคุณคือ <strong className="tabular-nums">{compareGrams} กรัม</strong>{' '}
              {scope === 'day' ? 'ต่อวัน' : `ต่อ 1 มื้อ (จาก ${proteinResult.meals} มื้อ)`}
            </p>
          </div>

          <div
            className="inline-flex rounded-full border p-1"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            role="group"
            aria-label="สลับมุมมองต่อวันหรือต่อมื้อ"
          >
            {(
              [
                { id: 'day', label: 'ต่อวัน' },
                { id: 'meal', label: 'ต่อ 1 มื้อ' },
              ] as const
            ).map((opt) => {
              const active = scope === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setScope(opt.id)}
                  className="min-h-[44px] rounded-full px-4 text-xs font-semibold transition-colors sm:text-sm"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'transparent',
                    color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {equivalents.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border p-3.5 text-center"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="text-2xl font-bold tabular-nums" style={{ color: 'var(--accent-text)' }}>
                {item.count}
              </div>
              <div className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                {item.unitLabel}
              </div>
              <div className="mt-1.5 text-xs font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                {item.name}
              </div>
              <div className="mt-0.5 text-[11px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                ~{item.proteinPerUnit} ก./{item.unitLabel}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-3 text-xs" style={{ color: 'var(--text-muted)' }}>
          คำแนะนำ: ไม่จำเป็นต้องกินอย่างเดียว แนะนำผสมผสาน 2–3 แหล่งโปรตีนในหนึ่งวันเพื่อให้ได้สารอาหารครบและอร่อยไม่เบื่อ
        </p>
      </section>

      {/* ส่วนที่ 2: ชุดเมนูแนะนำ 6 ธีม */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="h-5 w-5" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
          <h2 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            ชุดเมนูไทยแนะนำ (6 ธีม)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {mealTemplates.map((template) => {
            const resolvedItems = template.items
              .map((entry) => {
                const food = foodLookup.get(entry.foodId);
                if (!food) return null;
                return { food, servings: entry.servings };
              })
              .filter((x): x is { food: FoodItem; servings: number } => x !== null);

            const totalProtein = Math.round(
              resolvedItems.reduce((sum, x) => sum + x.food.proteinG * x.servings, 0),
            );
            const totalCalories = Math.round(
              resolvedItems.reduce((sum, x) => sum + x.food.calories * x.servings, 0),
            );
            const pctOfGoal = Math.round(
              (totalProtein / Math.max(1, proteinResult.targetRounded)) * 100,
            );

            return (
              <article key={template.id} className="botanical-card flex flex-col rounded-3xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <span
                      className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                    >
                      {GOAL_TAG_LABEL[template.goalTag]}
                    </span>
                    <h3 className="mt-1.5 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                      {template.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {template.subtitle}
                    </p>
                  </div>
                  <div
                    className="shrink-0 rounded-2xl px-3 py-2 text-right tabular-nums"
                    style={{ backgroundColor: 'var(--bg-subtle)' }}
                  >
                    <div className="text-lg font-bold leading-none" style={{ color: 'var(--accent-text)' }}>
                      {totalProtein} ก.
                    </div>
                    <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      {totalCalories.toLocaleString('en-US')} kcal · {pctOfGoal}% เป้า
                    </div>
                  </div>
                </div>

                <ul className="mt-4 flex-1 space-y-2 border-t pt-3" style={{ borderColor: 'var(--border-subtle)' }}>
                  {resolvedItems.map(({ food, servings }) => (
                    <li
                      key={`${template.id}-${food.id}`}
                      className="flex items-center justify-between gap-2 text-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <span className="truncate font-medium" style={{ color: 'var(--text-primary)' }}>
                          {food.name}
                        </span>
                        {servings !== 1 && (
                          <span className="ml-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                            ×{servings}
                          </span>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        <span className="text-xs font-semibold tabular-nums" style={{ color: 'var(--accent-text)' }}>
                          +{Math.round(food.proteinG * servings)} ก.
                        </span>
                        <button
                          type="button"
                          onClick={() => onAddSingleFood(food, servings)}
                          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors"
                          style={{
                            backgroundColor: 'var(--bg-subtle)',
                            borderColor: 'var(--border-subtle)',
                            color: 'var(--accent-text)',
                          }}
                          aria-label={`เพิ่ม ${food.name} จากชุด ${template.title}`}
                        >
                          <Plus className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>

                <button
                  type="button"
                  onClick={() => onAddMealTemplate(template)}
                  className="botanical-btn-primary mt-4 flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-semibold"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  บันทึกทั้งชุดเข้าวันนี้
                </button>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
