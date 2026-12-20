import { describe, expect, it } from 'vitest';
import {
  EQUIVALENT_ANCHORS,
  FOOD_CATEGORIES,
  MEAL_TEMPLATES,
  THAI_FOODS,
} from './thaiFoods';

describe('thaiFoods', () => {
  it('มีรายการอาหารไทยอย่างน้อย 55 รายการ ครบทั้ง 7 หมวด และไม่มี id ซ้ำ', () => {
    expect(THAI_FOODS.length).toBeGreaterThanOrEqual(55);

    const ids = new Set<string>();
    const categoriesPresent = new Set<string>();

    for (const food of THAI_FOODS) {
      expect(ids.has(food.id)).toBe(false);
      ids.add(food.id);
      categoriesPresent.add(food.category);

      expect(food.name.trim().length).toBeGreaterThan(0);
      expect(food.servingLabel.trim().length).toBeGreaterThan(0);
      expect(food.proteinG).toBeGreaterThan(0);
      expect(food.calories).toBeGreaterThanOrEqual(0);
      expect(food.carbsG ?? 0).toBeGreaterThanOrEqual(0);
      expect(food.fatG ?? 0).toBeGreaterThanOrEqual(0);
      expect(food.approximate).toBe(true);
    }

    expect(FOOD_CATEGORIES).toHaveLength(7);
    for (const cat of FOOD_CATEGORIES) {
      expect(categoriesPresent.has(cat.id)).toBe(true);
    }
  });

  it('มีสินค้า 7-11 ที่ค้นหาได้ด้วยคำไทยและอังกฤษ', () => {
    const convItems = THAI_FOODS.filter((f) => f.category === 'convenience');
    expect(convItems.length).toBeGreaterThanOrEqual(8);
    expect(convItems.some((f) => f.name.includes('อกไก่นุ่ม'))).toBe(true);
    expect(convItems.some((f) => f.name.includes('นมโปรตีนสูง'))).toBe(true);
    expect(convItems.some((f) => f.name.includes('ไข่ต้ม'))).toBe(true);
  });

  it('มีชุดเมนูตัวอย่างครบ 6 ชุด และอ้างอิง foodId ที่มีอยู่จริงทั้งหมด', () => {
    expect(MEAL_TEMPLATES).toHaveLength(6);

    const validFoodIds = new Set(THAI_FOODS.map((f) => f.id));
    const goalTags = new Set(MEAL_TEMPLATES.map((t) => t.goalTag));
    expect(goalTags).toEqual(
      new Set(['lose', 'gain', 'plant', 'convenience', 'budget', 'senior']),
    );

    for (const tpl of MEAL_TEMPLATES) {
      expect(tpl.items.length).toBeGreaterThanOrEqual(3);
      for (const item of tpl.items) {
        expect(validFoodIds.has(item.foodId)).toBe(true);
        expect(item.servings).toBeGreaterThan(0);
      }
    }
  });

  it('มีรายการอาหารเทียบเท่าโปรตีน 6 รายการและค่าโปรตีนเป็นบวกทั้งหมด', () => {
    expect(EQUIVALENT_ANCHORS).toHaveLength(6);
    for (const anchor of EQUIVALENT_ANCHORS) {
      expect(anchor.proteinPerUnit).toBeGreaterThan(0);
    }
  });
});
