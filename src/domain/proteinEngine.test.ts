import { describe, expect, it } from 'vitest';
import { THAI_FOODS } from '../data/thaiFoods';
import {
  buildHistorySeries,
  buildSmartNudge,
  calculateDailyTotals,
  calculateEnergyAndMacros,
  calculateFoodEquivalents,
  calculateProtein,
  calculateStreak,
  calculateWaterIntake,
  clampProfile,
  DEFAULT_PROFILE,
  estimateBodyFatUsNavy,
  formatShareSummary,
  getBmiCategory,
} from './proteinEngine';
import type { DailyLog, UserProfile } from './types';

describe('proteinEngine — Smart Hybrid Parity v1.0.0', () => {
  it('ตรงกับ Golden Reference Vector (ชาย 68/172/30/moderate/maintain/3 มื้อ)', () => {
    const result = calculateProtein(DEFAULT_PROFILE);

    expect(result.bmi).toBeCloseTo(22.985, 3);
    expect(result.bmiCategory.text).toBe('สมส่วน');
    expect(result.bmiCategory.key).toBe('normal');
    expect(result.method).toBe('actual');
    expect(result.refWeight).toBeCloseTo(68, 5);
    expect(result.targetMult).toBeCloseTo(1.45, 5);
    expect(result.multUnit).toBe('ก./กก.');
    expect(result.targetRounded).toBe(99);
    expect(result.minRounded).toBe(88);
    expect(result.maxRounded).toBe(109);
    expect(result.perMeal).toBe(33);
    expect(result.perMealMin).toBe(29);
    expect(result.perMealMax).toBe(36);
    expect(result.proteinCalories).toBe(396);
    expect(result.adjustments).toEqual([]);
  });

  it('จำแนกเกณฑ์ BMI เอเชีย/ไทยจาก float ดิบถูกต้องทุกขอบเขต', () => {
    expect(getBmiCategory(18.49).text).toBe('น้ำหนักน้อย');
    expect(getBmiCategory(18.5).text).toBe('สมส่วน');
    expect(getBmiCategory(22.999).text).toBe('สมส่วน');
    expect(getBmiCategory(23.0).text).toBe('ท้วมเล็กน้อย');
    expect(getBmiCategory(24.999).text).toBe('ท้วมเล็กน้อย');
    expect(getBmiCategory(25.0).text).toBe('น้ำหนักเกิน');
    expect(getBmiCategory(29.999).text).toBe('น้ำหนักเกิน');
    expect(getBmiCategory(30.0).text).toBe('อ้วน');
  });

  it('โหมด 1 (LBM): คำนวณจากมวลไร้ไขมันเมื่อระบุ bodyFat 3..60 และปรับวัย 60+', () => {
    const profile: UserProfile = {
      ...DEFAULT_PROFILE,
      weight: 80,
      height: 175,
      age: 30,
      bodyFat: 20,
      activity: 'active',
      goal: 'lose',
      meals: 4,
    };
    const res = calculateProtein(profile);
    // LBM = 80 * 0.8 = 64, mult = 2.05 + 0.25 = 2.30 -> 147.2 => 147
    expect(res.method).toBe('lbm');
    expect(res.multUnit).toBe('ก./กก. LBM');
    expect(res.refWeight).toBeCloseTo(64, 5);
    expect(res.targetMult).toBeCloseTo(2.3, 5);
    expect(res.targetRounded).toBe(147);
    expect(res.perMeal).toBe(Math.round(147 / 4));

    // วัย 60+ บน athlete + lose (2.35 + 0.25 + 0.15 = 2.75) ต้องถูก clamp ที่ 2.60
    const seniorAthlete = calculateProtein({
      ...profile,
      age: 65,
      activity: 'athlete',
      goal: 'lose',
    });
    expect(seniorAthlete.targetMult).toBeCloseTo(2.6, 5);
    expect(seniorAthlete.adjustments).toContain('วัย 60+ ปี (+รักษากล้ามเนื้อ)');

    // วัย 60+ บน sedentary + maintain (1.15 + 0 + 0.15 = 1.30) ต้องถูก clamp ขึ้นที่ 1.45
    const seniorSedentary = calculateProtein({
      ...profile,
      age: 60,
      activity: 'sedentary',
      goal: 'maintain',
    });
    expect(seniorSedentary.targetMult).toBeCloseTo(1.45, 5);
  });

  it('โหมด 2 (Adjusted Weight): ใช้น้ำหนักปรับค่าเมื่อไม่มี BF% และ BMI >= 25 แยกชาย/หญิง', () => {
    const maleOverweight = calculateProtein({
      ...DEFAULT_PROFILE,
      sex: 'male',
      weight: 90,
      height: 170,
      activity: 'sedentary',
      goal: 'maintain',
    });
    const heightM = 1.7;
    const expectedMaleIbw = 22.5 * heightM * heightM;
    const expectedMaleRef = expectedMaleIbw + 0.4 * (90 - expectedMaleIbw);
    expect(maleOverweight.method).toBe('adjusted');
    expect(maleOverweight.refWeight).toBeCloseTo(expectedMaleRef, 4);

    const femaleOverweight = calculateProtein({
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 80,
      height: 160,
      activity: 'moderate',
      goal: 'gain',
    });
    const expectedFemaleIbw = 21.0 * 1.6 * 1.6;
    const expectedFemaleRef = expectedFemaleIbw + 0.4 * (80 - expectedFemaleIbw);
    expect(femaleOverweight.method).toBe('adjusted');
    expect(femaleOverweight.refWeight).toBeCloseTo(expectedFemaleRef, 4);
    expect(femaleOverweight.targetMult).toBeCloseTo(1.35 + 0.2, 5);
  });

  it('ปรับวัย 59 vs 60+ และ femaleState (pregnant +15 / breastfeeding +25) ถูกต้อง', () => {
    const baseFemale: UserProfile = {
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 55,
      height: 160,
      age: 59,
      activity: 'sedentary',
      goal: 'maintain',
      femaleState: 'none',
    };
    const age59 = calculateProtein(baseFemale);
    expect(age59.adjustments).toEqual([]);
    expect(age59.targetMult).toBeCloseTo(0.8, 5);

    const age60 = calculateProtein({ ...baseFemale, age: 60 });
    expect(age60.adjustments).toContain('วัย 60+ ปี (+รักษากล้ามเนื้อ)');
    // 0.80 + 0.15 = 0.95 -> clamp ขึ้นที่ 1.10
    expect(age60.targetMult).toBeCloseTo(1.1, 5);

    const pregnant = calculateProtein({ ...baseFemale, age: 30, femaleState: 'pregnant' });
    const normal30 = calculateProtein({ ...baseFemale, age: 30, femaleState: 'none' });
    expect(pregnant.targetRounded - normal30.targetRounded).toBe(15);
    expect(pregnant.minRounded - normal30.minRounded).toBe(15);
    expect(pregnant.maxRounded - normal30.maxRounded).toBe(15);
    expect(pregnant.adjustments).toContain('ตั้งครรภ์ (+15 ก./วัน)');

    const nursing = calculateProtein({ ...baseFemale, age: 30, femaleState: 'breastfeeding' });
    expect(nursing.targetRounded - normal30.targetRounded).toBe(25);
    expect(nursing.adjustments).toContain('ให้นมบุตร (+25 ก./วัน)');

    // เพศชายต้องถูกบังคับ femaleState เป็น 'none'
    const maleClamped = clampProfile({ sex: 'male', femaleState: 'pregnant' });
    expect(maleClamped.femaleState).toBe('none');
  });

  it('รองรับการแบ่งมื้อ 2..5 มื้อและคำนวณค่าเฉลี่ยต่อมื้อถูกต้อง', () => {
    for (const meals of [2, 3, 4, 5] as const) {
      const res = calculateProtein({ ...DEFAULT_PROFILE, meals });
      expect(res.meals).toBe(meals);
      expect(res.perMeal).toBe(Math.round(res.targetRounded / meals));
      expect(res.perMealMin).toBe(Math.round(res.minRounded / meals));
      expect(res.perMealMax).toBe(Math.round(res.maxRounded / meals));
    }
  });

  it('clampProfile กรองค่าที่อยู่นอกช่วงและค่าผิดพลาดได้อย่างปลอดภัย', () => {
    const safe = clampProfile({
      weight: 999,
      height: 50,
      age: 5,
      bodyFat: 2,
      meals: 9 as unknown as 3,
      theme: 'invalid' as unknown as 'light',
    });
    expect(safe.weight).toBe(250);
    expect(safe.height).toBe(120);
    expect(safe.age).toBe(13);
    expect(safe.bodyFat).toBe('');
    expect(safe.meals).toBe(3);
    expect(safe.theme).toBe('light');
  });
});

describe('estimateBodyFatUsNavy', () => {
  it('คำนวณ % ไขมันชายและหญิงได้สมจริง', () => {
    const male = estimateBodyFatUsNavy('male', 175, {
      neckCm: 38,
      waistCm: 85,
      hipCm: '',
    });
    expect(male.isValid).toBe(true);
    expect(male.bodyFatPct).not.toBeNull();
    expect(male.bodyFatPct!).toBeGreaterThan(10);
    expect(male.bodyFatPct!).toBeLessThan(25);
    expect(male.categoryLabel).toBeTruthy();

    const female = estimateBodyFatUsNavy('female', 162, {
      neckCm: 32,
      waistCm: 70,
      hipCm: 95,
    });
    expect(female.isValid).toBe(true);
    expect(female.bodyFatPct).not.toBeNull();
    expect(female.bodyFatPct!).toBeGreaterThan(18);
    expect(female.bodyFatPct!).toBeLessThan(35);
  });

  it('ปฏิเสธค่าที่ไม่สมเหตุสมผลและ clamp ผลลัพธ์อยู่ในช่วง [3, 60]', () => {
    expect(
      estimateBodyFatUsNavy('male', 175, { neckCm: 40, waistCm: 39, hipCm: '' }).isValid,
    ).toBe(false);
    expect(
      estimateBodyFatUsNavy('female', 160, { neckCm: 32, waistCm: 70, hipCm: '' }).isValid,
    ).toBe(false);
    expect(
      estimateBodyFatUsNavy('male', 100, { neckCm: 35, waistCm: 75, hipCm: '' }).isValid,
    ).toBe(false);

    // กรณี waist ใหญ่มากให้ถูก clamp ที่ 60
    const extremeHigh = estimateBodyFatUsNavy('male', 160, {
      neckCm: 30,
      waistCm: 190,
      hipCm: '',
    });
    expect(extremeHigh.isValid).toBe(true);
    expect(extremeHigh.bodyFatPct).toBe(60);
    expect(extremeHigh.errorMessage).toBeTruthy();
  });
});

describe('calculateEnergyAndMacros & calculateWaterIntake', () => {
  it('คำนวณ Mifflin-St Jeor และให้ macro % รวมกันเท่ากับ 100 พอดี', () => {
    const res = calculateProtein(DEFAULT_PROFILE);
    const macros = calculateEnergyAndMacros(DEFAULT_PROFILE, res);

    // ชาย 68/172/30: BMR = 680 + 1075 - 150 + 5 = 1610
    expect(macros.bmr).toBe(1610);
    expect(macros.tdee).toBe(Math.round(1610 * 1.55));
    expect(macros.targetCalories).toBe(macros.tdee);
    expect(macros.proteinPct + macros.carbPct + macros.fatPct).toBe(100);
  });

  it('มี guardrail ห้ามลดแคลอรีช่วงตั้งครรภ์ (+300) และให้นมบุตร (+450)', () => {
    const pregnantProfile: UserProfile = {
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 60,
      height: 162,
      age: 30,
      goal: 'lose',
      femaleState: 'pregnant',
    };
    const pregnantMacros = calculateEnergyAndMacros(
      pregnantProfile,
      calculateProtein(pregnantProfile),
    );
    expect(pregnantMacros.targetCalories).toBe(pregnantMacros.tdee + 300);
    expect(pregnantMacros.calorieNote).toContain('ตั้งครรภ์');
    expect(pregnantMacros.proteinPct + pregnantMacros.carbPct + pregnantMacros.fatPct).toBe(100);

    const nursingProfile: UserProfile = { ...pregnantProfile, femaleState: 'breastfeeding' };
    const nursingMacros = calculateEnergyAndMacros(
      nursingProfile,
      calculateProtein(nursingProfile),
    );
    expect(nursingMacros.targetCalories).toBe(nursingMacros.tdee + 450);
    expect(nursingMacros.calorieNote).toContain('ให้นมบุตร');
  });

  it('บังคับ safety floor 1200 (หญิง) และ 1500 (ชาย) เมื่อลดไขมัน', () => {
    const smallFemale: UserProfile = {
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 45,
      height: 155,
      age: 35,
      activity: 'sedentary',
      goal: 'lose',
    };
    const femaleMacros = calculateEnergyAndMacros(smallFemale, calculateProtein(smallFemale));
    expect(femaleMacros.targetCalories).toBeGreaterThanOrEqual(1200);

    const smallMale: UserProfile = {
      ...DEFAULT_PROFILE,
      sex: 'male',
      weight: 50,
      height: 165,
      age: 35,
      activity: 'sedentary',
      goal: 'lose',
    };
    const maleMacros = calculateEnergyAndMacros(smallMale, calculateProtein(smallMale));
    expect(maleMacros.targetCalories).toBeGreaterThanOrEqual(1500);
  });

  it('คำนวณปริมาณน้ำดื่มแนะนำเป็นพหุคูณ 50 มล. พร้อมโบนัสกิจกรรมและภาวะหญิง', () => {
    const base = calculateWaterIntake({
      ...DEFAULT_PROFILE,
      weight: 60,
      activity: 'sedentary',
    });
    // 60 * 33 = 1980 -> ปัดพหุคูณ 50 = 2000
    expect(base.totalMl).toBe(2000);
    expect(base.liters).toBe(2);
    expect(base.glasses250ml).toBe(8);

    const active = calculateWaterIntake({
      ...DEFAULT_PROFILE,
      weight: 60,
      activity: 'athlete',
    });
    expect(active.totalMl).toBe(3000);

    const pregnant = calculateWaterIntake({
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 60,
      activity: 'sedentary',
      femaleState: 'pregnant',
    });
    expect(pregnant.totalMl).toBe(2300);

    const nursing = calculateWaterIntake({
      ...DEFAULT_PROFILE,
      sex: 'female',
      weight: 60,
      activity: 'sedentary',
      femaleState: 'breastfeeding',
    });
    expect(nursing.totalMl).toBe(2700);
  });
});

describe('Smart Nudge, Totals, History, Streak, Equivalents & Share Summary', () => {
  it('buildSmartNudge คืนครบทั้ง 4 สถานะและรองรับ filter', () => {
    const complete = buildSmartNudge({
      remainingGrams: -5,
      currentHour: 20,
      foods: THAI_FOODS,
      goal: 'maintain',
    });
    expect(complete.status).toBe('complete');
    expect(complete.suggestions).toEqual([]);

    const almost = buildSmartNudge({
      remainingGrams: 15,
      currentHour: 18,
      foods: THAI_FOODS,
      goal: 'lose',
      filter: 'convenience',
    });
    expect(almost.status).toBe('almost');
    expect(almost.suggestions.length).toBeGreaterThan(0);
    expect(almost.suggestions.length).toBeLessThanOrEqual(3);
    expect(
      almost.suggestions.every(
        (s) => s.food.category === 'convenience' || s.food.tags.includes('7-11'),
      ),
    ).toBe(true);

    const mid = buildSmartNudge({
      remainingGrams: 35,
      currentHour: 13,
      foods: THAI_FOODS,
      goal: 'maintain',
      filter: 'plant',
    });
    expect(mid.status).toBe('mid');
    expect(
      mid.suggestions.every((s) => s.food.category === 'plant' || s.food.tags.includes('plant')),
    ).toBe(true);

    const start = buildSmartNudge({
      remainingGrams: 90,
      currentHour: 8,
      foods: THAI_FOODS,
      goal: 'gain',
    });
    expect(start.status).toBe('start');
    expect(start.suggestions.length).toBe(3);
  });

  it('calculateDailyTotals รวมกรัมและแคลอรีตาม servings ได้ถูกต้อง', () => {
    expect(calculateDailyTotals(undefined)).toEqual({
      totalProteinG: 0,
      totalCalories: 0,
      entryCount: 0,
    });

    const log: DailyLog = {
      date: '2026-12-20',
      targetProteinG: 100,
      entries: [
        {
          id: 'e1',
          foodId: 'f1',
          name: 'ไข่ต้ม',
          servingLabel: '1 ฟอง',
          servings: 2,
          proteinG: 6.5,
          calories: 75,
          loggedAt: '2026-12-20T01:00:00.000Z',
        },
        {
          id: 'e2',
          foodId: 'f2',
          name: 'อกไก่นุ่ม',
          servingLabel: '1 ซอง',
          servings: 1.5,
          proteinG: 18,
          calories: 85,
          loggedAt: '2026-12-20T05:00:00.000Z',
        },
      ],
    };

    expect(calculateDailyTotals(log)).toEqual({
      totalProteinG: 40,
      totalCalories: 278,
      entryCount: 2,
    });
  });

  it('buildHistorySeries และ calculateStreak ใช้เกณฑ์ 80% และไม่ทำลาย streak เช้าวันใหม่', () => {
    const endDate = new Date(2026, 11, 20, 8, 0, 0);
    const makeLog = (date: string, protein: number, target = 100): DailyLog => ({
      date,
      targetProteinG: target,
      entries: [
        {
          id: `e-${date}`,
          foodId: 'test',
          name: 'อาหารทดสอบ',
          servingLabel: '1 ที่',
          servings: 1,
          proteinG: protein,
          calories: 300,
          loggedAt: `${date}T05:00:00.000Z`,
        },
      ],
    });

    const logs: Record<string, DailyLog> = {
      '2026-12-10': makeLog('2026-12-10', 90),
      '2026-12-11': makeLog('2026-12-11', 85),
      '2026-12-12': makeLog('2026-12-12', 80), // พอดี 80%
      '2026-12-13': makeLog('2026-12-13', 95),
      // เว้น 2 วัน
      '2026-12-17': makeLog('2026-12-17', 79), // ไม่ถึง 80%
      '2026-12-18': makeLog('2026-12-18', 82),
      '2026-12-19': makeLog('2026-12-19', 100),
      // เช้าวันที่ 20 ยังไม่บันทึก
    };

    const streak = calculateStreak(logs, 100, endDate, 0.8);
    expect(streak.currentStreak).toBe(2); // นับต่อจากวันที่ 18-19
    expect(streak.longestStreak).toBe(4); // 10-13
    expect(streak.hitDaysLast7).toBe(2);

    const series7 = buildHistorySeries(logs, 100, 7, endDate, 0.8);
    expect(series7).toHaveLength(7);
    expect(series7[6].date).toBe('2026-12-20');
    expect(series7[5].hitGoal).toBe(true);
    expect(series7[3].hitGoal).toBe(false);

    const series30 = buildHistorySeries(logs, 100, 30, endDate, 0.8);
    expect(series30).toHaveLength(30);
    expect(series30[29].label).toBe('20 ธ.ค.');
  });

  it('calculateFoodEquivalents และ formatShareSummary สร้างผลลัพธ์อ่านง่ายครบถ้วน', () => {
    const eq = calculateFoodEquivalents(100);
    expect(eq.length).toBe(6);
    const egg = eq.find((item) => item.id === 'boiled-egg');
    expect(egg?.count).toBeCloseTo(15.4, 1);

    const result = calculateProtein(DEFAULT_PROFILE);
    const macros = calculateEnergyAndMacros(DEFAULT_PROFILE, result);
    const water = calculateWaterIntake(DEFAULT_PROFILE);
    const summary = formatShareSummary(DEFAULT_PROFILE, result, macros, water);

    expect(summary).toContain('99 ก./วัน');
    expect(summary).toContain('88–109 ก.');
    expect(summary).toContain('ลิตร/วัน');
  });

  it('Regression: clampProfile ไม่แปลง null/boolean/string ว่าง เป็นตัวเลข และคงทศนิยม BF% 2 ตำแหน่งตรง v1', () => {
    const safe = clampProfile({
      weight: null as unknown as number,
      height: false as unknown as number,
      age: '' as unknown as number,
      bodyFat: 20.55,
    });
    expect(safe.weight).toBe(DEFAULT_PROFILE.weight);
    expect(safe.height).toBe(DEFAULT_PROFILE.height);
    expect(safe.age).toBe(DEFAULT_PROFILE.age);
    expect(safe.bodyFat).toBe(20.55);

    const res = calculateProtein(safe);
    // 68 * (1 - 0.2055) * 1.75 = 94.5455 -> Math.round = 95 ก. (ตรงกับสูตรต้นฉบับ v1.0.0)
    expect(res.targetRounded).toBe(95);
  });
});
