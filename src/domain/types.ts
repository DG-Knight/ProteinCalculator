/**
 * สัญญา TypeScript หลักของ ProteinCalculator PWA v2.0.0
 * เป็นแหล่งความจริงเดียว (Single Source of Truth) ที่ใช้ร่วมกันระหว่างโดเมน, ข้อมูลอาหาร, Storage และ UI
 */

export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type Goal = 'lose' | 'maintain' | 'gain';
export type FemaleState = 'none' | 'pregnant' | 'breastfeeding';
export type MealCount = 2 | 3 | 4 | 5;
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppTab = 'calculator' | 'tracker' | 'meals' | 'profile';
export type CalculationMethod = 'lbm' | 'adjusted' | 'actual';

export type FoodCategory =
  | 'one-dish' // อาหารจานเดียว
  | 'clean' // อาหารคลีน/สุขภาพ
  | 'convenience' // สินค้า 7-11 / ร้านสะดวกซื้อ
  | 'meat-seafood' // เนื้อสัตว์และซีฟู้ด
  | 'egg-dairy' // ไข่ นม และโยเกิร์ต
  | 'plant' // โปรตีนพืช/มังสวิรัติ
  | 'whey-snack'; // เวย์โปรตีนและของว่าง

export interface NavyMeasurements {
  neckCm: number | '';
  waistCm: number | '';
  hipCm: number | ''; // ใช้เฉพาะเพศหญิง
}

export interface NavyBodyFatResult {
  isValid: boolean;
  bodyFatPct: number | null; // ปัด 1 ตำแหน่ง, clamp [3, 60]
  categoryLabel: string | null;
  errorMessage?: string;
}

export interface UserProfile {
  sex: Sex;
  weight: number; // 25..250 กก.
  height: number; // 120..230 ซม.
  age: number; // 13..100 ปี
  bodyFat: number | ''; // '' หรือ 3..60
  activity: ActivityLevel;
  goal: Goal;
  femaleState: FemaleState;
  meals: MealCount;
  theme: ThemePreference;
  navyMeasurements?: NavyMeasurements;
}

export interface BmiCategory {
  key: 'underweight' | 'normal' | 'chubby' | 'overweight' | 'obese';
  text: string;
  tone: 'sky' | 'emerald' | 'amber' | 'orange' | 'rose';
}

export interface ProteinResult {
  weight: number;
  height: number;
  age: number;
  bmi: number; // ค่าทศนิยมดิบ (raw float) สำหรับเปรียบเทียบเกณฑ์ BMI เอเชีย/ไทย
  bmiCategory: BmiCategory;
  method: CalculationMethod;
  methodLabel: string;
  refWeight: number; // น้ำหนักอ้างอิง (กก.)
  targetMult: number;
  minMult: number;
  maxMult: number;
  multUnit: 'ก./กก.' | 'ก./กก. LBM';
  targetRounded: number;
  minRounded: number;
  maxRounded: number;
  meals: MealCount;
  perMeal: number;
  perMealMin: number;
  perMealMax: number;
  proteinCalories: number; // targetRounded * 4
  formulaNote: string;
  adjustments: string[];
}

export interface MacroBreakdown {
  bmr: number;
  tdee: number;
  targetCalories: number;
  proteinG: number;
  carbG: number;
  fatG: number;
  proteinPct: number;
  carbPct: number;
  fatPct: number;
  calorieNote?: string; // คำแนะนำพิเศษ เช่น ห้ามลดแคลอรีช่วงตั้งครรภ์/ให้นมบุตร
}

export interface WaterIntakeResult {
  totalMl: number; // ปัดเป็นพหุคูณของ 50 มล.
  liters: number; // ทศนิยม 1 ตำแหน่ง
  glasses250ml: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  servingLabel: string; // เช่น '1 จาน (~350 ก.)'
  proteinG: number;
  calories: number;
  carbsG?: number;
  fatG?: number;
  tags: string[]; // เช่น ['7-11', 'plant', 'quick', 'high-protein']
  aliases?: string[]; // คำค้นเพิ่มเติม ไทย/อังกฤษ
  isCustom?: boolean;
  approximate: true; // กำกับชัดเจนว่าเป็นค่าประมาณการทางโภชนาการ
}

export interface MealTemplate {
  id: string;
  title: string;
  subtitle: string;
  goalTag: 'lose' | 'gain' | 'plant' | 'convenience' | 'budget' | 'senior';
  items: Array<{ foodId: string; servings: number }>;
}

export interface FoodLogEntry {
  id: string; // unique id เช่น crypto.randomUUID() หรือ fallback id
  foodId: string;
  name: string; // snapshot เผื่ออาหาร custom ถูกลบ
  servingLabel: string;
  servings: number; // 0.25..20
  proteinG: number; // ต่อ 1 หน่วยบริโภค
  calories: number; // ต่อ 1 หน่วยบริโภค
  loggedAt: string; // ISO timestamp
  mealSlot?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface DailyLog {
  date: string; // 'YYYY-MM-DD' ตามเวลาท้องถิ่น (UTC+7 safe)
  targetProteinG: number; // snapshot เป้าหมาย ณ วันที่บันทึก
  entries: FoodLogEntry[];
}

export interface DailyHistoryPoint {
  date: string;
  label: string; // เช่น 'จ.', 'อ.', หรือ '20 ธ.ค.'
  totalProteinG: number;
  targetProteinG: number;
  ratio: number; // 0..1+
  hitGoal: boolean; // totalProteinG >= Math.round(targetProteinG * 0.8)
}

export interface SmartNudgeSuggestion {
  food: FoodItem;
  suggestedServings: number;
  coveredGrams: number;
}

export interface SmartNudge {
  status: 'complete' | 'almost' | 'mid' | 'start';
  headline: string;
  message: string;
  remainingGrams: number;
  suggestions: SmartNudgeSuggestion[];
}

export interface PwaMetaState {
  installDismissedAt?: string;
  hasSeenOnboarding?: boolean;
  lastBackupAt?: string;
}

export interface AppStateV2 {
  schemaVersion: 2;
  updatedAt: string;
  profile: UserProfile;
  logsByDate: Record<string, DailyLog>;
  waterByDate: Record<string, number>;
  customFoods: FoodItem[];
  favoriteFoodIds: string[];
  pwaState: PwaMetaState;
}

export interface BackupEnvelopeV2 {
  app: 'protein-calculator-pwa';
  exportVersion: 2;
  exportedAt: string;
  data: AppStateV2;
}

export type StorageLoadSource = 'v2' | 'migrated-v1' | 'default' | 'memory-fallback';

export interface LoadStateResult {
  state: AppStateV2;
  source: StorageLoadSource;
  storageAvailable: boolean;
  warning?: string;
}
