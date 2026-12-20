/**
 * เครื่องยนต์คำนวณหลักของ ProteinCalculator PWA v2.0.0
 * รวมฟังก์ชันบริสุทธิ์ (Pure Functions) ที่ไม่แตะ DOM หรือ localStorage เพื่อความแม่นยำและทดสอบง่าย 100%
 */

import { EQUIVALENT_ANCHORS } from '../data/thaiFoods';
import {
  formatThaiShortDate,
  formatThaiWeekday,
  getLastNDateKeys,
  shiftDateKey,
  toLocalDateKey,
} from './dateUtils';
import type {
  ActivityLevel,
  BmiCategory,
  CalculationMethod,
  DailyHistoryPoint,
  DailyLog,
  FemaleState,
  FoodItem,
  Goal,
  MacroBreakdown,
  MealCount,
  NavyBodyFatResult,
  NavyMeasurements,
  ProteinResult,
  Sex,
  SmartNudge,
  SmartNudgeSuggestion,
  ThemePreference,
  UserProfile,
  WaterIntakeResult,
} from './types';

/** ค่าเริ่มต้นของโปรไฟล์ผู้ใช้ — ตรงกับต้นฉบับ v1.0.0 (Golden Reference Vector) */
export const DEFAULT_PROFILE: UserProfile = {
  sex: 'male',
  weight: 68,
  height: 172,
  age: 30,
  bodyFat: '',
  activity: 'moderate',
  goal: 'maintain',
  femaleState: 'none',
  meals: 3,
  theme: 'light',
};

const VALID_SEXES: readonly Sex[] = ['male', 'female'];
const VALID_ACTIVITIES: readonly ActivityLevel[] = [
  'sedentary',
  'light',
  'moderate',
  'active',
  'athlete',
];
const VALID_GOALS: readonly Goal[] = ['lose', 'maintain', 'gain'];
const VALID_FEMALE_STATES: readonly FemaleState[] = ['none', 'pregnant', 'breastfeeding'];
const VALID_MEALS: readonly MealCount[] = [2, 3, 4, 5];
const VALID_THEMES: readonly ThemePreference[] = ['light', 'dark', 'system'];

const LBM_BASE_MULT: Record<ActivityLevel, number> = {
  sedentary: 1.15,
  light: 1.45,
  moderate: 1.75,
  active: 2.05,
  athlete: 2.35,
};

const WEIGHT_BASE_MULT: Record<Sex, Record<ActivityLevel, number>> = {
  male: {
    sedentary: 0.85,
    light: 1.15,
    moderate: 1.45,
    active: 1.75,
    athlete: 2.0,
  },
  female: {
    sedentary: 0.8,
    light: 1.1,
    moderate: 1.35,
    active: 1.65,
    athlete: 1.85,
  },
};

const GOAL_MULT_MOD: Record<Goal, number> = {
  lose: 0.25,
  maintain: 0,
  gain: 0.2,
};

const ACTIVITY_TDEE_FACTOR: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  athlete: 1.9,
};

const ACTIVITY_WATER_BONUS_ML: Record<ActivityLevel, number> = {
  sedentary: 0,
  light: 250,
  moderate: 500,
  active: 750,
  athlete: 1000,
};

const ACTIVITY_LABEL_TH: Record<ActivityLevel, string> = {
  sedentary: 'นั่งทำงานเป็นหลัก',
  light: 'ออกกำลังกายเบา',
  moderate: 'ออกกำลังกายปานกลาง',
  active: 'ออกกำลังกายหนัก',
  athlete: 'นักกีฬา / ซ้อมเข้มข้น',
};

const GOAL_LABEL_TH: Record<Goal, string> = {
  lose: 'ลดไขมัน',
  maintain: 'รักษาน้ำหนัก',
  gain: 'สร้างกล้ามเนื้อ',
};

/** แปลงค่าเป็นตัวเลขอย่างเข้มงวด (ปฏิเสธ null, boolean, string ว่าง และค่า NaN/Infinity) */
function parseStrictNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const num = Number(trimmed);
    return Number.isFinite(num) ? num : null;
  }
  return null;
}

/** จำกัดตัวเลขให้อยู่ในช่วง [min, max] และใช้ fallback หากไม่ใช่ตัวเลขที่ใช้งานได้ */
function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const num = parseStrictNumber(value);
  if (num === null) {
    return fallback;
  }
  return Math.max(min, Math.min(max, num));
}

/** ตรวจสอบและแปลงค่าเปอร์เซ็นต์ไขมันให้เป็น '' หรือเลขในช่วง 3..60 (คงค่าดิบเพื่อ parity 100% กับสูตรต้นฉบับ) */
function sanitizeBodyFat(value: unknown): number | '' {
  const num = parseStrictNumber(value);
  if (num === null || num < 3 || num > 60) {
    return '';
  }
  return num;
}

/** ตรวจสอบและทำความสะอาดสัดส่วน US Navy (อนุญาตค่าว่างหรือเลขบวกในช่วงสมเหตุสมผล) */
function sanitizeNavyMeasurement(value: unknown, min: number, max: number): number | '' {
  const num = parseStrictNumber(value);
  if (num === null || num < min || num > max) {
    return '';
  }
  return Math.round(num * 10) / 10;
}

/** ตรวจสอบและปรับค่าโปรไฟล์ทั้งหมดให้อยู่ในช่วงปลอดภัยตามสเปก */
export function clampProfile(profile: Partial<UserProfile>): UserProfile {
  const sex: Sex = VALID_SEXES.includes(profile.sex as Sex)
    ? (profile.sex as Sex)
    : DEFAULT_PROFILE.sex;

  const weight = clampNumber(profile.weight, 25, 250, DEFAULT_PROFILE.weight);
  const height = clampNumber(profile.height, 120, 230, DEFAULT_PROFILE.height);
  const age = Math.round(clampNumber(profile.age, 13, 100, DEFAULT_PROFILE.age));
  const bodyFat = sanitizeBodyFat(profile.bodyFat);

  const activity: ActivityLevel = VALID_ACTIVITIES.includes(profile.activity as ActivityLevel)
    ? (profile.activity as ActivityLevel)
    : DEFAULT_PROFILE.activity;

  const goal: Goal = VALID_GOALS.includes(profile.goal as Goal)
    ? (profile.goal as Goal)
    : DEFAULT_PROFILE.goal;

  const rawFemaleState: FemaleState = VALID_FEMALE_STATES.includes(
    profile.femaleState as FemaleState,
  )
    ? (profile.femaleState as FemaleState)
    : 'none';
  // บังคับ femaleState เป็น 'none' เมื่อเป็นเพศชาย
  const femaleState: FemaleState = sex === 'female' ? rawFemaleState : 'none';

  const parsedMeals = Number(profile.meals);
  const meals: MealCount = VALID_MEALS.includes(parsedMeals as MealCount)
    ? (parsedMeals as MealCount)
    : DEFAULT_PROFILE.meals;

  const theme: ThemePreference = VALID_THEMES.includes(profile.theme as ThemePreference)
    ? (profile.theme as ThemePreference)
    : DEFAULT_PROFILE.theme;

  const result: UserProfile = {
    sex,
    weight,
    height,
    age,
    bodyFat,
    activity,
    goal,
    femaleState,
    meals,
    theme,
  };

  if (profile.navyMeasurements && typeof profile.navyMeasurements === 'object') {
    result.navyMeasurements = {
      neckCm: sanitizeNavyMeasurement(profile.navyMeasurements.neckCm, 20, 80),
      waistCm: sanitizeNavyMeasurement(profile.navyMeasurements.waistCm, 40, 220),
      hipCm: sanitizeNavyMeasurement(profile.navyMeasurements.hipCm, 50, 220),
    };
  }

  return result;
}

/** จำแนกเกณฑ์ BMI ตามมาตรฐานเอเชีย/ไทย จากค่า float ดิบ (ห้ามปัดเศษก่อนเปรียบเทียบ) */
export function getBmiCategory(bmi: number): BmiCategory {
  if (bmi < 18.5) {
    return { key: 'underweight', text: 'น้ำหนักน้อย', tone: 'sky' };
  }
  if (bmi < 23.0) {
    return { key: 'normal', text: 'สมส่วน', tone: 'emerald' };
  }
  if (bmi < 25.0) {
    return { key: 'chubby', text: 'ท้วมเล็กน้อย', tone: 'amber' };
  }
  if (bmi < 30.0) {
    return { key: 'overweight', text: 'น้ำหนักเกิน', tone: 'orange' };
  }
  return { key: 'obese', text: 'อ้วน', tone: 'rose' };
}

/**
 * คำนวณความต้องการโปรตีนด้วยสูตร Smart Hybrid (Parity 100% กับต้นฉบับ v1.0.0)
 * ลำดับโหมด: (1) LBM เมื่อมี BF% 3..60 → (2) Adjusted Weight เมื่อ BMI >= 25 → (3) Actual Weight
 */
export function calculateProtein(profile: UserProfile): ProteinResult {
  const safe = clampProfile(profile);
  const { weight, height, age, sex, activity, goal, femaleState, meals } = safe;
  const heightM = height / 100;
  const bmi = weight / (heightM * heightM);
  const bmiCategory = getBmiCategory(bmi);

  const hasValidBf = typeof safe.bodyFat === 'number' && safe.bodyFat >= 3 && safe.bodyFat <= 60;

  let method: CalculationMethod = 'actual';
  let methodLabel = 'น้ำหนักตัวจริง';
  let refWeight = weight;
  let targetMult = 1.2;
  let minMult = 1.0;
  let maxMult = 1.4;
  let multUnit: 'ก./กก.' | 'ก./กก. LBM' = 'ก./กก.';
  const adjustments: string[] = [];

  if (hasValidBf) {
    // โหมด 1: คำนวณจากมวลร่างกายไร้ไขมัน (Lean Body Mass)
    const bfNum = safe.bodyFat as number;
    method = 'lbm';
    methodLabel = 'มวลไร้ไขมัน (LBM)';
    refWeight = weight * (1 - bfNum / 100);
    multUnit = 'ก./กก. LBM';

    targetMult = LBM_BASE_MULT[activity] + GOAL_MULT_MOD[goal];

    if (age >= 60) {
      targetMult = Math.max(1.45, Math.min(2.6, targetMult + 0.15));
      adjustments.push('วัย 60+ ปี (+รักษากล้ามเนื้อ)');
    }

    minMult = Math.max(1.0, targetMult - 0.15);
    maxMult = targetMult + 0.2;
  } else {
    // โหมด 2 หรือ 3: ใช้น้ำหนักปรับค่าเมื่อ BMI >= 25 มิฉะนั้นใช้น้ำหนักตัวจริง
    if (bmi >= 25.0) {
      method = 'adjusted';
      methodLabel = 'น้ำหนักปรับค่าตาม BMI';
      const idealBmi = sex === 'male' ? 22.5 : 21.0;
      const ibw = idealBmi * heightM * heightM;
      refWeight = ibw + 0.4 * (weight - ibw);
    } else {
      method = 'actual';
      methodLabel = 'น้ำหนักตัวจริง';
      refWeight = weight;
    }

    targetMult = WEIGHT_BASE_MULT[sex][activity] + GOAL_MULT_MOD[goal];

    if (age >= 60) {
      targetMult = Math.max(1.1, Math.min(2.2, targetMult + 0.15));
      adjustments.push('วัย 60+ ปี (+รักษากล้ามเนื้อ)');
    }

    minMult = Math.max(0.8, targetMult - 0.15);
    maxMult = targetMult + 0.15;
  }

  let targetG = refWeight * targetMult;
  let minG = refWeight * minMult;
  let maxG = refWeight * maxMult;

  // ปรับเพิ่มเฉพาะเพศหญิงตามสภาวะตั้งครรภ์หรือให้นมบุตร (บวกหลังคูณ refWeight * mult)
  let extraG = 0;
  if (sex === 'female') {
    if (femaleState === 'pregnant') {
      extraG = 15;
      adjustments.push('ตั้งครรภ์ (+15 ก./วัน)');
    } else if (femaleState === 'breastfeeding') {
      extraG = 25;
      adjustments.push('ให้นมบุตร (+25 ก./วัน)');
    }
  }

  targetG += extraG;
  minG += extraG;
  maxG += extraG;

  const targetRounded = Math.round(targetG);
  const minRounded = Math.round(minG);
  const maxRounded = Math.round(maxG);

  const perMeal = Math.round(targetRounded / meals);
  const perMealMin = Math.round(minRounded / meals);
  const perMealMax = Math.round(maxRounded / meals);
  const proteinCalories = targetRounded * 4;

  let formulaNote = '';
  if (method === 'lbm') {
    formulaNote = `คำนวณจากมวลร่างกายไร้ไขมัน ${refWeight.toFixed(1)} กก. (ไขมัน ${safe.bodyFat}%) × ${targetMult.toFixed(2)} ก./กก. LBM`;
  } else if (method === 'adjusted') {
    formulaNote = `เนื่องจาก BMI ${bmi.toFixed(1)} (≥ 25) ระบบจึงใช้น้ำหนักปรับค่า ${refWeight.toFixed(1)} กก. แทนน้ำหนักจริง ${weight.toFixed(1)} กก. เพื่อไม่ให้ปริมาณโปรตีนสูงเกินความจำเป็น`;
  } else {
    formulaNote = `คำนวณจากน้ำหนักตัวจริง ${refWeight.toFixed(1)} กก. × ${targetMult.toFixed(2)} ก./กก. ตามเพศ ระดับกิจกรรม และเป้าหมาย`;
  }

  if (extraG > 0) {
    formulaNote += ` และบวกเพิ่ม +${extraG} ก./วัน`;
  }

  return {
    weight,
    height,
    age,
    bmi,
    bmiCategory,
    method,
    methodLabel,
    refWeight,
    targetMult,
    minMult,
    maxMult,
    multUnit,
    targetRounded,
    minRounded,
    maxRounded,
    meals,
    perMeal,
    perMealMin,
    perMealMax,
    proteinCalories,
    formulaNote,
    adjustments,
  };
}

/** แปลผลเกณฑ์ % ไขมันเบื้องต้นแยกตามเพศ */
function getBodyFatCategoryLabel(sex: Sex, bodyFatPct: number): string {
  if (sex === 'male') {
    if (bodyFatPct < 6) return 'ต่ำมาก (ระดับนักกีฬาแข่ง)';
    if (bodyFatPct < 14) return 'นักกีฬา / ฟิตมาก';
    if (bodyFatPct < 18) return 'ฟิตสมส่วน';
    if (bodyFatPct < 25) return 'ปานกลาง (สุขภาพดี)';
    return 'สูงกว่าเกณฑ์แนะนำ';
  }
  if (bodyFatPct < 14) return 'ต่ำมาก (ระดับนักกีฬาแข่ง)';
  if (bodyFatPct < 21) return 'นักกีฬา / ฟิตมาก';
  if (bodyFatPct < 25) return 'ฟิตสมส่วน';
  if (bodyFatPct < 32) return 'ปานกลาง (สุขภาพดี)';
  return 'สูงกว่าเกณฑ์แนะนำ';
}

/**
 * ประเมินเปอร์เซ็นต์ไขมันในร่างกายด้วยสูตร US Navy Method (หน่วยเซนติเมตร)
 * รองรับการตรวจสอบความถูกต้องของสัดส่วนและจำกัดช่วงผลลัพธ์ [3, 60]
 */
export function estimateBodyFatUsNavy(
  sex: Sex,
  heightCm: number,
  measurements: NavyMeasurements,
): NavyBodyFatResult {
  const height = Number(heightCm);
  const neck = measurements.neckCm === '' ? NaN : Number(measurements.neckCm);
  const waist = measurements.waistCm === '' ? NaN : Number(measurements.waistCm);
  const hip = measurements.hipCm === '' ? NaN : Number(measurements.hipCm);

  if (!Number.isFinite(height) || height < 120) {
    return {
      isValid: false,
      bodyFatPct: null,
      categoryLabel: null,
      errorMessage: 'กรุณาระบุส่วนสูงตั้งแต่ 120 ซม. ขึ้นไป',
    };
  }

  if (!Number.isFinite(neck) || neck <= 0 || !Number.isFinite(waist) || waist <= 0) {
    return {
      isValid: false,
      bodyFatPct: null,
      categoryLabel: null,
      errorMessage: 'กรุณากรอกรอบคอและรอบเอวเป็นตัวเลขที่มากกว่า 0 ซม.',
    };
  }

  let rawResult: number;

  if (sex === 'male') {
    if (waist <= neck) {
      return {
        isValid: false,
        bodyFatPct: null,
        categoryLabel: null,
        errorMessage: 'รอบเอวต้องมากกว่ารอบคอจึงจะคำนวณได้',
      };
    }
    const denominator =
      1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(height);
    if (!Number.isFinite(denominator) || denominator <= 0) {
      return {
        isValid: false,
        bodyFatPct: null,
        categoryLabel: null,
        errorMessage: 'สัดส่วนที่กรอกไม่สมเหตุสมผล กรุณาตรวจสอบหน่วยเป็นเซนติเมตร',
      };
    }
    rawResult = 495 / denominator - 450;
  } else {
    if (!Number.isFinite(hip) || hip <= 0) {
      return {
        isValid: false,
        bodyFatPct: null,
        categoryLabel: null,
        errorMessage: 'สำหรับผู้หญิง กรุณากรอกรอบสะโพกเป็นเซนติเมตรเพิ่มเติม',
      };
    }
    if (waist + hip <= neck) {
      return {
        isValid: false,
        bodyFatPct: null,
        categoryLabel: null,
        errorMessage: 'ผลรวมรอบเอวและรอบสะโพกต้องมากกว่ารอบคอ',
      };
    }
    const denominator =
      1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(height);
    if (!Number.isFinite(denominator) || denominator <= 0) {
      return {
        isValid: false,
        bodyFatPct: null,
        categoryLabel: null,
        errorMessage: 'สัดส่วนที่กรอกไม่สมเหตุสมผล กรุณาตรวจสอบหน่วยเป็นเซนติเมตร',
      };
    }
    rawResult = 495 / denominator - 450;
  }

  if (!Number.isFinite(rawResult)) {
    return {
      isValid: false,
      bodyFatPct: null,
      categoryLabel: null,
      errorMessage: 'ไม่สามารถคำนวณได้จากค่าที่กรอก กรุณาตรวจสอบสัดส่วนอีกครั้ง',
    };
  }

  const outOfRange = rawResult < 3 || rawResult > 60;
  const clamped = Math.max(3, Math.min(60, rawResult));
  const rounded = Math.round(clamped * 10) / 10;

  return {
    isValid: true,
    bodyFatPct: rounded,
    categoryLabel: getBodyFatCategoryLabel(sex, rounded),
    ...(outOfRange
      ? { errorMessage: 'ค่าที่คำนวณได้อยู่นอกช่วงปกติ ระบบจึงปรับให้อยู่ในช่วง 3–60%' }
      : {}),
  };
}

/**
 * คำนวณ BMR (Mifflin-St Jeor), TDEE, เป้าหมายพลังงาน และสัดส่วนสารอาหารหลัก (Macros)
 * มี Safety Guardrail ห้ามลดแคลอรีช่วงตั้งครรภ์/ให้นมบุตร และกำหนดขั้นต่ำที่ปลอดภัย (1,200 / 1,500 kcal)
 */
export function calculateEnergyAndMacros(
  profile: UserProfile,
  proteinResult: ProteinResult,
): MacroBreakdown {
  const safe = clampProfile(profile);
  const { sex, weight, height, age, activity, goal, femaleState } = safe;

  const bmrRaw =
    sex === 'male'
      ? 10 * weight + 6.25 * height - 5 * age + 5
      : 10 * weight + 6.25 * height - 5 * age - 161;
  const bmr = Math.round(bmrRaw);
  const tdee = Math.round(bmrRaw * ACTIVITY_TDEE_FACTOR[activity]);

  let targetCalories = tdee;
  let calorieNote: string | undefined;

  if (sex === 'female' && femaleState === 'pregnant') {
    targetCalories = tdee + 300;
    calorieNote =
      'ช่วงตั้งครรภ์ไม่ควรลดแคลอรี ระบบจึงบวกพลังงานเพิ่ม +300 kcal/วัน เพื่อความปลอดภัยของคุณแม่และลูกน้อย (ควรปรึกษาแพทย์ร่วมด้วย)';
  } else if (sex === 'female' && femaleState === 'breastfeeding') {
    targetCalories = tdee + 450;
    calorieNote =
      'ช่วงให้นมบุตรไม่ควรลดแคลอรี ระบบจึงบวกพลังงานเพิ่ม +450 kcal/วัน เพื่อช่วยรักษาน้ำนมและฟื้นฟูร่างกาย';
  } else if (goal === 'lose') {
    const safetyFloor = sex === 'female' ? 1200 : 1500;
    if (tdee < safetyFloor) {
      targetCalories = Math.round(tdee * 0.9);
      calorieNote =
        'พลังงานพื้นฐานของคุณค่อนข้างต่ำ ระบบจึงปรับลดเพียง 10% เพื่อไม่ให้ร่างกายขาดพลังงาน';
    } else {
      targetCalories = Math.max(safetyFloor, tdee - 400);
      if (targetCalories === safetyFloor && tdee - 400 < safetyFloor) {
        calorieNote = `จำกัดพลังงานขั้นต่ำที่ ${safetyFloor.toLocaleString('en-US')} kcal/วัน เพื่อป้องกันการขาดสารอาหาร`;
      }
    }
  } else if (goal === 'gain') {
    targetCalories = tdee + 300;
  }

  const proteinG = proteinResult.targetRounded;
  const proteinKcal = proteinG * 4;
  const fatKcalTarget = Math.round(targetCalories * 0.25);
  const fatG = Math.max(0, Math.round(fatKcalTarget / 9));
  const carbG = Math.max(0, Math.round((targetCalories - proteinKcal - fatG * 9) / 4));

  // คำนวณสัดส่วน % โดยให้ผลรวมเท่ากับ 100% เสมอ (ปรับเศษคลาดเคลื่อนที่คาร์บ)
  let proteinPct =
    targetCalories > 0 ? Math.min(100, Math.round((proteinKcal / targetCalories) * 100)) : 0;
  let fatPct =
    targetCalories > 0 ? Math.min(100, Math.round(((fatG * 9) / targetCalories) * 100)) : 0;

  if (proteinPct + fatPct > 100) {
    fatPct = Math.max(0, 100 - proteinPct);
  }
  const carbPct = Math.max(0, 100 - proteinPct - fatPct);

  // กรณี targetCalories เป็น 0 (แทบไม่เกิดจริงเพราะมี clamp) ให้คงผลรวม 100 จากโปรตีน
  if (targetCalories <= 0) {
    proteinPct = 100;
  }

  return {
    bmr,
    tdee,
    targetCalories,
    proteinG,
    carbG,
    fatG,
    proteinPct,
    carbPct,
    fatPct,
    ...(calorieNote ? { calorieNote } : {}),
  };
}

/**
 * คำนวณปริมาณน้ำดื่มแนะนำต่อวัน (มิลลิลิตร ลิตร และจำนวนแก้ว 250 มล.)
 * ฐานน้ำหนัก × 33 มล. + โบนัสตามระดับกิจกรรม + ภาวะตั้งครรภ์/ให้นมบุตร (ปัดพหุคูณ 50 มล.)
 */
export function calculateWaterIntake(profile: UserProfile): WaterIntakeResult {
  const safe = clampProfile(profile);
  let rawMl = safe.weight * 33 + ACTIVITY_WATER_BONUS_ML[safe.activity];

  if (safe.sex === 'female') {
    if (safe.femaleState === 'pregnant') {
      rawMl += 300;
    } else if (safe.femaleState === 'breastfeeding') {
      rawMl += 700;
    }
  }

  const totalMl = Math.round(rawMl / 50) * 50;
  const liters = Math.round((totalMl / 1000) * 10) / 10;
  const glasses250ml = Math.round(totalMl / 250);

  return {
    totalMl,
    liters,
    glasses250ml,
  };
}

/** คัดเลือกระดับเสิร์ฟที่เหมาะสมที่สุดสำหรับอาหาร 1 รายการเพื่อให้ใกล้กรัมที่เหลือ */
function pickSuggestedServings(food: FoodItem, remainingGrams: number): number {
  if (food.proteinG <= 0 || remainingGrams <= 20) {
    return 1;
  }
  const ideal = remainingGrams / food.proteinG;
  if (ideal <= 0.75) return 0.5;
  if (ideal <= 1.25) return 1;
  if (ideal <= 1.75) return 1.5;
  return 2;
}

/**
 * สร้างคำแนะนำ Smart Nudge เชิงบวก เพื่อช่วยผู้ใช้ปิดช่องว่างโปรตีนที่เหลือของวัน
 */
export function buildSmartNudge(params: {
  remainingGrams: number;
  currentHour: number;
  foods: FoodItem[];
  goal: Goal;
  filter?: 'all' | 'plant' | 'convenience';
}): SmartNudge {
  const { remainingGrams, currentHour, foods, goal, filter = 'all' } = params;
  const remaining = Math.round(remainingGrams);

  if (remaining <= 0) {
    const surplus = Math.abs(remaining);
    return {
      status: 'complete',
      headline: 'ครบเป้าหมายโปรตีนวันนี้แล้ว!',
      message:
        surplus > 0
          ? `เยี่ยมมาก! คุณได้รับโปรตีนเกินเป้าหมายมา ${surplus} ก. อย่าลืมดื่มน้ำเพิ่มเพื่อช่วยฟื้นฟูร่างกาย`
          : 'ยอดเยี่ยมมาก! คุณเติมโปรตีนครบเป้าหมายพอดีเป๊ะ ดื่มน้ำเพิ่มอีกสักแก้วให้ร่างกายสดชื่นนะครับ',
      remainingGrams: 0,
      suggestions: [],
    };
  }

  // กรองตามตัวกรองที่ผู้ใช้เลือก หากไม่มีรายการที่ตรงให้ fallback กลับไปใช้รายการทั้งหมด
  let pool = foods.filter((f) => f.proteinG > 0);
  if (filter === 'plant') {
    const plantPool = pool.filter((f) => f.category === 'plant' || f.tags.includes('plant'));
    if (plantPool.length > 0) pool = plantPool;
  } else if (filter === 'convenience') {
    const convPool = pool.filter(
      (f) => f.category === 'convenience' || f.tags.includes('7-11'),
    );
    if (convPool.length > 0) pool = convPool;
  }

  const isLateEvening = currentHour >= 19 || currentHour < 5;

  const ranked = pool
    .map((food) => {
      const suggestedServings = pickSuggestedServings(food, remaining);
      const coveredGrams = Math.round(food.proteinG * suggestedServings);
      const diff = Math.abs(coveredGrams - remaining);

      // คะแนนต่ำ = เหมาะสมกว่า
      let score = diff;

      // เมื่อเหลือน้อย ให้ความสำคัญกับของว่าง/เครื่องดื่มย่อยง่าย
      if (remaining <= 20 && (food.tags.includes('quick') || food.tags.includes('snack') || food.tags.includes('drink'))) {
        score -= 3;
      }
      // หากเป็นสายลดไขมัน ให้แต้มเมนูโปรตีนสูงเมื่อเทียบแคลอรี
      if (goal === 'lose') {
        const density = food.calories > 0 ? food.proteinG / food.calories : 0;
        if (density >= 0.1) score -= 2.5;
      }
      // ช่วงค่ำให้คะแนนเมนูเบาย่อยง่ายหรือแคลอรีไม่หนักเกินไป
      if (isLateEvening && (food.tags.includes('soft') || food.tags.includes('low-cal') || food.tags.includes('drink'))) {
        score -= 2;
      }
      // อาหารสะดวกซื้อ 7-11 หาง่าย จึงช่วยลดแรงเสียดทานในการลงมือทำจริง
      if (food.tags.includes('7-11') || food.tags.includes('quick')) {
        score -= 1;
      }

      return {
        food,
        suggestedServings,
        coveredGrams,
        score,
      };
    })
    .sort((a, b) => a.score - b.score || b.coveredGrams - a.coveredGrams)
    .slice(0, 3);

  const suggestions: SmartNudgeSuggestion[] = ranked.map(
    ({ food, suggestedServings, coveredGrams }) => ({
      food,
      suggestedServings,
      coveredGrams,
    }),
  );

  if (remaining <= 20) {
    const first = suggestions[0];
    return {
      status: 'almost',
      headline: `อีกนิดเดียว! ขาดอีก ${remaining} ก.`,
      message: first
        ? `ลองเติมของว่างเบาๆ อย่าง ${first.food.name} (+${first.coveredGrams} ก.) ก็ใกล้ครบเป้าแล้ว`
        : `เหลืออีกเพียง ${remaining} ก. เลือกของว่างโปรตีนสูงเบาๆ ปิดท้ายวันได้เลย`,
      remainingGrams: remaining,
      suggestions,
    };
  }

  if (remaining <= 55) {
    const timeHint = isLateEvening ? 'มื้อเย็นหรือก่อนนอน' : 'มื้อถัดไป';
    return {
      status: 'mid',
      headline: `กำลังไปได้ดี ขาดอีก ${remaining} ก.`,
      message: `แนะนำจัด${timeHint}ด้วยเมนูโปรตีนเด่นด้านล่าง เพื่อเติมให้ครบเป้าหมายแบบสบายๆ`,
      remainingGrams: remaining,
      suggestions,
    };
  }

  return {
    status: 'start',
    headline: `พร้อมลุยวันนี้ เป้าหมายอีก ${remaining} ก.`,
    message:
      currentHour < 11
        ? 'เริ่มต้นมื้อเช้าด้วยโปรตีนดีๆ จะช่วยให้อิ่มนานและแบ่งกินทั้งวันได้ง่ายขึ้น'
        : 'ค่อยๆ เติมทีละมื้อได้เลยครับ เลือกเมนูที่หยิบทานสะดวกด้านล่างเพื่อเริ่มต้น',
    remainingGrams: remaining,
    suggestions,
  };
}

/** รวมปริมาณโปรตีน แคลอรี และจำนวนรายการของบันทึกประจำวัน */
export function calculateDailyTotals(log?: DailyLog): {
  totalProteinG: number;
  totalCalories: number;
  entryCount: number;
} {
  if (!log || !Array.isArray(log.entries) || log.entries.length === 0) {
    return { totalProteinG: 0, totalCalories: 0, entryCount: 0 };
  }

  let totalProtein = 0;
  let totalCalories = 0;

  for (const entry of log.entries) {
    const servings = Number.isFinite(entry.servings) ? Math.max(0, entry.servings) : 0;
    const protein = Number.isFinite(entry.proteinG) ? Math.max(0, entry.proteinG) : 0;
    const calories = Number.isFinite(entry.calories) ? Math.max(0, entry.calories) : 0;
    totalProtein += protein * servings;
    totalCalories += calories * servings;
  }

  return {
    totalProteinG: Math.round(totalProtein * 10) / 10,
    totalCalories: Math.round(totalCalories),
    entryCount: log.entries.length,
  };
}

/** ตรวจสอบว่าวันนั้นทำโปรตีนถึงเกณฑ์ความสม่ำเสมอหรือไม่ */
function didHitDailyGoal(
  log: DailyLog | undefined,
  fallbackTargetG: number,
  hitThreshold: number,
): boolean {
  if (!log) return false;
  const target = log.targetProteinG > 0 ? log.targetProteinG : fallbackTargetG;
  if (target <= 0) return false;
  const { totalProteinG } = calculateDailyTotals(log);
  return totalProteinG >= Math.round(target * hitThreshold);
}

/** สร้างชุดข้อมูลย้อนหลัง 7 หรือ 30 วัน สำหรับแสดงกราฟความสม่ำเสมอ */
export function buildHistorySeries(
  logsByDate: Record<string, DailyLog>,
  fallbackTargetG: number,
  days: 7 | 30,
  endDate: Date = new Date(),
  hitThreshold = 0.8,
): DailyHistoryPoint[] {
  const keys = getLastNDateKeys(days, endDate);
  return keys.map((dateKey) => {
    const log = logsByDate[dateKey];
    const targetProteinG =
      log && log.targetProteinG > 0 ? log.targetProteinG : fallbackTargetG;
    const { totalProteinG } = calculateDailyTotals(log);
    const ratio = targetProteinG > 0 ? totalProteinG / targetProteinG : 0;
    const hitGoal =
      targetProteinG > 0 && totalProteinG >= Math.round(targetProteinG * hitThreshold);

    return {
      date: dateKey,
      label: days === 7 ? formatThaiWeekday(dateKey) : formatThaiShortDate(dateKey),
      totalProteinG,
      targetProteinG,
      ratio,
      hitGoal,
    };
  });
}

/**
 * คำนวณความสม่ำเสมอ (Streak) ด้วยเกณฑ์ 80% ของเป้าหมาย
 * กฎสำคัญ: หากวันนี้ยังไม่ถึงเป้า แต่เมื่อวานถึงเป้า ให้คง currentStreak จากเมื่อวานไว้
 */
export function calculateStreak(
  logsByDate: Record<string, DailyLog>,
  fallbackTargetG: number,
  endDate: Date = new Date(),
  hitThreshold = 0.8,
): { currentStreak: number; longestStreak: number; hitDaysLast7: number } {
  const todayKey = toLocalDateKey(endDate);
  const hitToday = didHitDailyGoal(logsByDate[todayKey], fallbackTargetG, hitThreshold);

  // นับ currentStreak ถอยหลังจากวันนี้ (หรือเริ่มจากเมื่อวานหากวันนี้ยังไม่ครบเป้า)
  let currentStreak = 0;
  let cursor = hitToday ? todayKey : shiftDateKey(todayKey, -1);
  while (didHitDailyGoal(logsByDate[cursor], fallbackTargetG, hitThreshold)) {
    currentStreak += 1;
    cursor = shiftDateKey(cursor, -1);
  }

  // คำนวณ longestStreak จากทุกวันที่มีการบันทึกและถึงเกณฑ์
  const hitDates = Object.keys(logsByDate)
    .filter((dateKey) => didHitDailyGoal(logsByDate[dateKey], fallbackTargetG, hitThreshold))
    .sort();

  let longestStreak = 0;
  let running = 0;
  let prevDate: string | null = null;

  for (const dateKey of hitDates) {
    if (prevDate && shiftDateKey(prevDate, 1) === dateKey) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > longestStreak) {
      longestStreak = running;
    }
    prevDate = dateKey;
  }

  const last7Keys = getLastNDateKeys(7, endDate);
  const hitDaysLast7 = last7Keys.reduce((sum, key) => {
    return sum + (didHitDailyGoal(logsByDate[key], fallbackTargetG, hitThreshold) ? 1 : 0);
  }, 0);

  return {
    currentStreak,
    longestStreak,
    hitDaysLast7,
  };
}

/** แปลงเป้าหมายโปรตีน (กรัม) เป็นจำนวนอาหารจริงเพื่อให้เห็นภาพเข้าใจง่าย */
export function calculateFoodEquivalents(targetGrams: number): Array<{
  id: string;
  name: string;
  unitLabel: string;
  proteinPerUnit: number;
  count: number;
}> {
  const safeTarget = Number.isFinite(targetGrams) ? Math.max(0, targetGrams) : 0;
  return EQUIVALENT_ANCHORS.map((anchor) => ({
    ...anchor,
    count: Math.round((safeTarget / anchor.proteinPerUnit) * 10) / 10,
  }));
}

/** สร้างข้อความสรุปผลภาษาไทยสำหรับแชร์ผ่าน LINE / โซเชียล หรือคัดลอก */
export function formatShareSummary(
  profile: UserProfile,
  result: ProteinResult,
  macros: MacroBreakdown,
  water: WaterIntakeResult,
): string {
  const safe = clampProfile(profile);
  const sexText = safe.sex === 'male' ? 'ผู้ชาย' : 'ผู้หญิง';
  const lines = [
    'สรุปเป้าหมายโปรตีนต่อวัน (โปรตีนพอดี — Smart Hybrid)',
    `• ข้อมูล: ${sexText} อายุ ${result.age} ปี | ${result.weight} กก. | ${result.height} ซม. (BMI ${result.bmi.toFixed(1)} · ${result.bmiCategory.text})`,
    `• กิจกรรม: ${ACTIVITY_LABEL_TH[safe.activity]} | เป้าหมาย: ${GOAL_LABEL_TH[safe.goal]}`,
    `• สูตรที่ใช้: ${result.methodLabel} (น้ำหนักอ้างอิง ${result.refWeight.toFixed(1)} กก. × ${result.targetMult.toFixed(2)} ${result.multUnit})`,
    `• เป้าหมายโปรตีน: ${result.targetRounded} ก./วัน (ช่วงแนะนำ ${result.minRounded}–${result.maxRounded} ก.)`,
    `• แบ่งทาน ${result.meals} มื้อ: เฉลี่ย ${result.perMeal} ก./มื้อ (ช่วง ${result.perMealMin}–${result.perMealMax} ก.)`,
    `• พลังงานแนะนำ: ~${macros.targetCalories.toLocaleString('en-US')} kcal/วัน (โปรตีน ${macros.proteinG} ก. · คาร์บ ${macros.carbG} ก. · ไขมัน ${macros.fatG} ก.)`,
    `• น้ำดื่มแนะนำ: ~${water.liters.toFixed(1)} ลิตร/วัน (~${water.glasses250ml} แก้ว)`,
  ];

  if (result.adjustments.length > 0) {
    lines.push(`• การปรับเฉพาะบุคคล: ${result.adjustments.join(', ')}`);
  }

  return lines.join('\n');
}
