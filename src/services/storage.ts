/**
 * ระบบจัดเก็บข้อมูลในเครื่อง (localStorage Schema v2) พร้อมระบบ Migrate จาก v1
 * และระบบสำรอง/กู้คืนไฟล์ JSON แบบตรวจสอบความปลอดภัยครบถ้วน
 */

import { isValidDateKey, shiftDateKey, toLocalDateKey } from '../domain/dateUtils';
import { clampProfile, DEFAULT_PROFILE } from '../domain/proteinEngine';
import type {
  AppStateV2,
  BackupEnvelopeV2,
  DailyLog,
  FoodCategory,
  FoodItem,
  FoodLogEntry,
  LoadStateResult,
  PwaMetaState,
} from '../domain/types';

export const LEGACY_STORAGE_KEY = 'smart_protein_calc_v1';
export const STORAGE_KEY_V2 = 'protein_calculator_app_v2';
export const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // จำกัดขนาดไฟล์สำรองไม่เกิน 2MB
export const MAX_CUSTOM_FOODS = 200;
export const MAX_LOG_DAYS = 180;

const VALID_FOOD_CATEGORIES: readonly FoodCategory[] = [
  'one-dish',
  'clean',
  'convenience',
  'meat-seafood',
  'egg-dairy',
  'plant',
  'whey-snack',
];

const VALID_MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

/** ที่เก็บข้อมูลสำรองในหน่วยความจำ เมื่อเบราว์เซอร์ปิดกั้น localStorage หรือพื้นที่เต็ม */
let memoryFallbackState: AppStateV2 | null = null;

/** สร้าง ID ไม่ซ้ำแบบปลอดภัยทั้งในเบราว์เซอร์และสภาพแวดล้อมทดสอบ */
function generateId(prefix = 'id'): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** ตรวจสอบว่าเป็น plain object (ไม่ใช่ null และไม่ใช่ array) */
function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** ทำความสะอาด string และจำกัดความยาวเพื่อป้องกันข้อมูลบวม */
function cleanText(value: unknown, maxLength: number, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  return value.trim().slice(0, maxLength);
}

/** จำกัดตัวเลขในช่วง [min, max] อย่างเข้มงวด (ปฏิเสธ null, boolean, string ว่าง) หากไม่ถูกต้องคืนค่า null */
function boundNumber(value: unknown, min: number, max: number): number | null {
  let num: number;
  if (typeof value === 'number') {
    num = value;
  } else if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    num = Number(trimmed);
  } else {
    return null;
  }
  if (!Number.isFinite(num) || num < min || num > max) {
    return null;
  }
  return num;
}

/** ตรวจสอบว่า ISO timestamp เป็นรูปแบบวันที่ที่ใช้ได้จริง */
function sanitizeIsoString(value: unknown, fallback: string): string {
  if (typeof value !== 'string' || value.length > 40) return fallback;
  const parsed = Date.parse(value);
  return Number.isNaN(parsed) ? fallback : new Date(parsed).toISOString();
}

/** คัดเลือก storage เป้าหมาย (รองรับการ inject mock storage ใน Unit Test) */
function resolveStorage(injected?: Storage): Storage | null {
  if (injected) return injected;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/** สร้างสถานะเริ่มต้นของแอป v2 */
export function createDefaultAppState(): AppStateV2 {
  return {
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    profile: { ...DEFAULT_PROFILE },
    logsByDate: {},
    waterByDate: {},
    customFoods: [],
    favoriteFoodIds: [],
    pwaState: {},
  };
}

/** ตรวจสอบและทำความสะอาดรายการอาหารที่ผู้ใช้เพิ่มเอง */
function sanitizeFoodItem(raw: unknown): FoodItem | null {
  if (!isPlainObject(raw)) return null;
  const id = cleanText(raw.id, 100);
  const name = cleanText(raw.name, 120);
  const servingLabel = cleanText(raw.servingLabel, 80, '1 หน่วย');
  const proteinG = boundNumber(raw.proteinG, 0, 500);
  const calories = boundNumber(raw.calories, 0, 5000);

  if (!id || !name || proteinG === null || calories === null) {
    return null;
  }

  const category: FoodCategory = VALID_FOOD_CATEGORIES.includes(raw.category as FoodCategory)
    ? (raw.category as FoodCategory)
    : 'whey-snack';

  const carbsG = raw.carbsG === undefined ? undefined : (boundNumber(raw.carbsG, 0, 1000) ?? undefined);
  const fatG = raw.fatG === undefined ? undefined : (boundNumber(raw.fatG, 0, 500) ?? undefined);

  const tags = Array.isArray(raw.tags)
    ? raw.tags
        .map((t) => cleanText(t, 40))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const aliases = Array.isArray(raw.aliases)
    ? raw.aliases
        .map((a) => cleanText(a, 60))
        .filter(Boolean)
        .slice(0, 12)
    : undefined;

  return {
    id,
    name,
    category,
    servingLabel,
    proteinG: Math.round(proteinG * 10) / 10,
    calories: Math.round(calories),
    ...(carbsG !== undefined ? { carbsG: Math.round(carbsG * 10) / 10 } : {}),
    ...(fatG !== undefined ? { fatG: Math.round(fatG * 10) / 10 } : {}),
    tags,
    ...(aliases && aliases.length > 0 ? { aliases } : {}),
    isCustom: true,
    approximate: true,
  };
}

/** ตรวจสอบและทำความสะอาด 1 รายการบันทึกการกิน */
function sanitizeLogEntry(raw: unknown, fallbackIso: string): FoodLogEntry | null {
  if (!isPlainObject(raw)) return null;
  const id = cleanText(raw.id, 100);
  const foodId = cleanText(raw.foodId, 100);
  const name = cleanText(raw.name, 120);
  const servingLabel = cleanText(raw.servingLabel, 80, '1 หน่วย');
  const servings = boundNumber(raw.servings, 0.25, 20);
  const proteinG = boundNumber(raw.proteinG, 0, 500);
  const calories = boundNumber(raw.calories, 0, 5000);

  if (!id || !foodId || !name || servings === null || proteinG === null || calories === null) {
    return null;
  }

  const mealSlot =
    typeof raw.mealSlot === 'string' &&
    VALID_MEAL_SLOTS.includes(raw.mealSlot as (typeof VALID_MEAL_SLOTS)[number])
      ? (raw.mealSlot as FoodLogEntry['mealSlot'])
      : undefined;

  return {
    id,
    foodId,
    name,
    servingLabel,
    servings: Math.round(servings * 100) / 100,
    proteinG: Math.round(proteinG * 10) / 10,
    calories: Math.round(calories),
    loggedAt: sanitizeIsoString(raw.loggedAt, fallbackIso),
    ...(mealSlot ? { mealSlot } : {}),
  };
}

/** ตัดข้อมูลบันทึกและน้ำดื่มเก่ากว่า maxDays วัน (เก็บไว้เฉพาะ maxDays วันล่าสุด) */
function trimRecordByDays<T>(record: Record<string, T>, maxDays: number): Record<string, T> {
  const keys = Object.keys(record).sort();
  if (keys.length <= maxDays) {
    return { ...record };
  }
  const keepKeys = keys.slice(keys.length - maxDays);
  const next: Record<string, T> = {};
  for (const key of keepKeys) {
    next[key] = record[key];
  }
  return next;
}

/** ตรวจสอบและทำความสะอาด AppStateV2 ทั้งก้อน (ใช้ทั้งตอนโหลดจาก Storage และ Import JSON) */
function sanitizeAppStateV2(raw: unknown): AppStateV2 | null {
  if (!isPlainObject(raw) || raw.schemaVersion !== 2) {
    return null;
  }

  const nowIso = new Date().toISOString();
  const updatedAt = sanitizeIsoString(raw.updatedAt, nowIso);
  const profile = isPlainObject(raw.profile)
    ? clampProfile(raw.profile)
    : { ...DEFAULT_PROFILE };

  // ทำความสะอาด logsByDate
  const logsByDate: Record<string, DailyLog> = {};
  if (isPlainObject(raw.logsByDate)) {
    for (const [dateKey, logValue] of Object.entries(raw.logsByDate)) {
      if (FORBIDDEN_KEYS.has(dateKey) || !isValidDateKey(dateKey) || !isPlainObject(logValue)) {
        continue;
      }
      const targetProteinG = boundNumber(logValue.targetProteinG, 10, 600);
      if (targetProteinG === null || !Array.isArray(logValue.entries)) {
        continue;
      }
      const seenEntryIds = new Set<string>();
      const entries: FoodLogEntry[] = [];
      for (const rawEntry of logValue.entries.slice(0, 100)) {
        const cleanEntry = sanitizeLogEntry(rawEntry, nowIso);
        if (cleanEntry && !seenEntryIds.has(cleanEntry.id)) {
          seenEntryIds.add(cleanEntry.id);
          entries.push(cleanEntry);
        }
      }
      logsByDate[dateKey] = {
        date: dateKey,
        targetProteinG: Math.round(targetProteinG),
        entries,
      };
    }
  }

  // ทำความสะอาด waterByDate
  const waterByDate: Record<string, number> = {};
  if (isPlainObject(raw.waterByDate)) {
    for (const [dateKey, mlValue] of Object.entries(raw.waterByDate)) {
      if (FORBIDDEN_KEYS.has(dateKey) || !isValidDateKey(dateKey)) {
        continue;
      }
      const ml = boundNumber(mlValue, 0, 15000);
      if (ml !== null) {
        waterByDate[dateKey] = Math.round(ml);
      }
    }
  }

  // ทำความสะอาด customFoods (จำกัดไม่เกิน 200 รายการและไม่ให้ id ซ้ำ)
  const customFoods: FoodItem[] = [];
  const seenFoodIds = new Set<string>();
  if (Array.isArray(raw.customFoods)) {
    for (const item of raw.customFoods) {
      if (customFoods.length >= MAX_CUSTOM_FOODS) break;
      const cleanFood = sanitizeFoodItem(item);
      if (cleanFood && !seenFoodIds.has(cleanFood.id)) {
        seenFoodIds.add(cleanFood.id);
        customFoods.push(cleanFood);
      }
    }
  }

  // ทำความสะอาด favoriteFoodIds
  const favoriteFoodIds: string[] = [];
  const seenFavIds = new Set<string>();
  if (Array.isArray(raw.favoriteFoodIds)) {
    for (const fav of raw.favoriteFoodIds) {
      if (favoriteFoodIds.length >= MAX_CUSTOM_FOODS) break;
      const cleanFav = cleanText(fav, 100);
      if (cleanFav && !seenFavIds.has(cleanFav)) {
        seenFavIds.add(cleanFav);
        favoriteFoodIds.push(cleanFav);
      }
    }
  }

  // ทำความสะอาด pwaState
  const pwaState: PwaMetaState = {};
  if (isPlainObject(raw.pwaState)) {
    if (typeof raw.pwaState.installDismissedAt === 'string') {
      const valid = sanitizeIsoString(raw.pwaState.installDismissedAt, '');
      if (valid) pwaState.installDismissedAt = valid;
    }
    if (typeof raw.pwaState.hasSeenOnboarding === 'boolean') {
      pwaState.hasSeenOnboarding = raw.pwaState.hasSeenOnboarding;
    }
    if (typeof raw.pwaState.lastBackupAt === 'string') {
      const valid = sanitizeIsoString(raw.pwaState.lastBackupAt, '');
      if (valid) pwaState.lastBackupAt = valid;
    }
  }

  return {
    schemaVersion: 2,
    updatedAt,
    profile,
    logsByDate: trimRecordByDays(logsByDate, MAX_LOG_DAYS),
    waterByDate: trimRecordByDays(waterByDate, MAX_LOG_DAYS),
    customFoods,
    favoriteFoodIds,
    pwaState,
  };
}

const MAX_ENTRIES_PER_DAY = 100;
const MAX_JSON_TRAVERSAL_DEPTH = 64;

/** ตรวจสอบ prototype pollution keys ใน parsed JSON แบบ iterative ไม่จำกัดแค่ระดับตื้น และปฏิเสธโครงสร้างซ้อนลึกเกินปลอดภัย */
function hasForbiddenKey(root: unknown): boolean {
  const stack: Array<{ node: unknown; depth: number }> = [{ node: root, depth: 0 }];
  while (stack.length > 0) {
    const current = stack.pop();
    if (!current) continue;
    const { node, depth } = current;
    if (typeof node !== 'object' || node === null) {
      continue;
    }
    if (depth > MAX_JSON_TRAVERSAL_DEPTH) {
      return true;
    }
    if (Array.isArray(node)) {
      for (const item of node) {
        stack.push({ node: item, depth: depth + 1 });
      }
      continue;
    }
    for (const key of Object.keys(node)) {
      if (FORBIDDEN_KEYS.has(key)) {
        return true;
      }
      stack.push({ node: (node as Record<string, unknown>)[key], depth: depth + 1 });
    }
  }
  return false;
}

/** ตรวจสอบว่าฟิลด์ตัวเลขหลักใน profile ของไฟล์สำรองเป็นชนิดตัวเลขถูกต้อง ไม่ใช่ null/boolean/string ว่าง */
function hasValidBackupProfileTypes(rawData: unknown): boolean {
  if (!isPlainObject(rawData) || !isPlainObject(rawData.profile)) {
    return false;
  }
  const p = rawData.profile;
  const requiredNumbers = [p.weight, p.height, p.age, p.meals];
  for (const field of requiredNumbers) {
    if (field === undefined) continue;
    if (boundNumber(field, -1e9, 1e9) === null) {
      return false;
    }
  }
  if (p.bodyFat !== undefined && p.bodyFat !== '') {
    if (boundNumber(p.bodyFat, 0, 100) === null) {
      return false;
    }
  }
  return true;
}

/**
 * แปลงข้อมูลโปรไฟล์เดิมจาก `smart_protein_calc_v1` มาเป็น AppStateV2
 * ไม่ลบคีย์เก่าใน localStorage เพื่อให้ย้อนกลับได้อย่างปลอดภัย
 */
export function migrateFromLegacyV1(rawJson: string): AppStateV2 | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (!isPlainObject(parsed)) {
      return null;
    }
    const base = createDefaultAppState();
    base.profile = clampProfile(parsed);
    return base;
  } catch {
    return null;
  }
}

/**
 * โหลดสถานะแอปจาก storage โดยเรียงลำดับ: v2 → migrate จาก v1 → default
 * หากเข้าถึง storage ไม่ได้จะสลับไปใช้ memory-fallback โดยไม่ทำให้แอปพัง
 */
export function loadAppState(storage?: Storage): LoadStateResult {
  const target = resolveStorage(storage);
  if (!target) {
    const state = memoryFallbackState ?? createDefaultAppState();
    memoryFallbackState = state;
    return {
      state,
      source: 'memory-fallback',
      storageAvailable: false,
      warning: 'เบราว์เซอร์จำกัดการจัดเก็บข้อมูลในเครื่อง ระบบกำลังทำงานแบบชั่วคราวในหน่วยความจำ',
    };
  }

  let rawV2: string | null = null;
  try {
    rawV2 = target.getItem(STORAGE_KEY_V2);
  } catch {
    const state = memoryFallbackState ?? createDefaultAppState();
    memoryFallbackState = state;
    return {
      state,
      source: 'memory-fallback',
      storageAvailable: false,
      warning: 'ไม่สามารถอ่านข้อมูลจาก localStorage ได้ ระบบกำลังทำงานในหน่วยความจำชั่วคราว',
    };
  }

  if (rawV2) {
    try {
      const parsed: unknown = JSON.parse(rawV2);
      const sanitized = sanitizeAppStateV2(parsed);
      if (sanitized) {
        memoryFallbackState = sanitized;
        return { state: sanitized, source: 'v2', storageAvailable: true };
      }
    } catch {
      // หากข้อมูล v2 เสีย จะไปลองกู้จาก v1 ต่อด้านล่าง
    }
  }

  // ลอง migrate จากคีย์เก่า smart_protein_calc_v1 โดยไม่ลบคีย์เก่าทิ้ง
  let rawV1: string | null = null;
  try {
    rawV1 = target.getItem(LEGACY_STORAGE_KEY);
  } catch {
    rawV1 = null;
  }

  if (rawV1) {
    const migrated = migrateFromLegacyV1(rawV1);
    if (migrated) {
      memoryFallbackState = migrated;
      saveAppState(migrated, target);
      return {
        state: migrated,
        source: 'migrated-v1',
        storageAvailable: true,
        ...(rawV2
          ? { warning: 'ข้อมูลเวอร์ชันล่าสุดเสียหาย ระบบจึงกู้ค่าโปรไฟล์จากเวอร์ชันเดิมให้อัตโนมัติ' }
          : {}),
      };
    }
  }

  const defaultState = createDefaultAppState();
  memoryFallbackState = defaultState;
  return {
    state: defaultState,
    source: 'default',
    storageAvailable: true,
    ...(rawV2
      ? { warning: 'ไม่สามารถอ่านข้อมูลเดิมที่บันทึกไว้ได้ ระบบจึงเริ่มด้วยค่าเริ่มต้นใหม่' }
      : {}),
  };
}

/**
 * บันทึกสถานะแอปลง storage พร้อมตัดบันทึกเก่าเกิน 180 วัน และจำกัดรายการอาหารที่สร้างเอง
 */
export function saveAppState(
  state: AppStateV2,
  storage?: Storage,
): { ok: boolean; error?: string } {
  const normalized: AppStateV2 = {
    ...state,
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    profile: clampProfile(state.profile),
    logsByDate: trimRecordByDays(state.logsByDate, MAX_LOG_DAYS),
    waterByDate: trimRecordByDays(state.waterByDate, MAX_LOG_DAYS),
    customFoods: state.customFoods.slice(0, MAX_CUSTOM_FOODS),
    favoriteFoodIds: Array.from(new Set(state.favoriteFoodIds)).slice(0, MAX_CUSTOM_FOODS),
  };

  memoryFallbackState = normalized;

  const target = resolveStorage(storage);
  if (!target) {
    return {
      ok: false,
      error: 'ไม่สามารถเข้าถึงพื้นที่จัดเก็บข้อมูลของเบราว์เซอร์ได้',
    };
  }

  try {
    target.setItem(STORAGE_KEY_V2, JSON.stringify(normalized));
    return { ok: true };
  } catch (err) {
    const message =
      err instanceof Error && err.name === 'QuotaExceededError'
        ? 'พื้นที่จัดเก็บข้อมูลในเบราว์เซอร์เต็ม แนะนำให้สำรองข้อมูลเป็นไฟล์ JSON'
        : 'บันทึกข้อมูลลงเครื่องไม่สำเร็จ กรุณาลองสำรองข้อมูลเป็นไฟล์ JSON';
    return { ok: false, error: message };
  }
}

/** สร้างข้อความ JSON สำหรับส่งออกเป็นไฟล์สำรองข้อมูล */
export function exportBackupJson(state: AppStateV2): string {
  const envelope: BackupEnvelopeV2 = {
    app: 'protein-calculator-pwa',
    exportVersion: 2,
    exportedAt: new Date().toISOString(),
    data: {
      ...state,
      schemaVersion: 2,
      profile: clampProfile(state.profile),
      logsByDate: trimRecordByDays(state.logsByDate, MAX_LOG_DAYS),
      waterByDate: trimRecordByDays(state.waterByDate, MAX_LOG_DAYS),
      customFoods: state.customFoods.slice(0, MAX_CUSTOM_FOODS),
      favoriteFoodIds: Array.from(new Set(state.favoriteFoodIds)).slice(0, MAX_CUSTOM_FOODS),
    },
  };
  return JSON.stringify(envelope, null, 2);
}

/**
 * ตรวจสอบความถูกต้องของไฟล์สำรอง JSON ก่อนนำเข้า
 * ตรวจขนาดไฟล์ (≤ 2MB), รูปแบบ schema, prototype pollution, ช่วงตัวเลข และตัดความยาวข้อมูลเกินกำหนด
 */
export function parseAndValidateBackup(
  rawJson: string,
): { ok: true; envelope: BackupEnvelopeV2 } | { ok: false; error: string } {
  if (typeof rawJson !== 'string' || rawJson.trim().length === 0) {
    return { ok: false, error: 'ไฟล์สำรองว่างเปล่า' };
  }

  const byteLength = new TextEncoder().encode(rawJson).byteLength;
  if (byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'ไฟล์สำรองมีขนาดใหญ่เกิน 2MB' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: 'รูปแบบไฟล์ JSON ไม่ถูกต้อง ไม่สามารถอ่านข้อมูลได้' };
  }

  if (hasForbiddenKey(parsed)) {
    return { ok: false, error: 'ตรวจพบคีย์ข้อมูลที่ไม่ปลอดภัยในไฟล์สำรอง' };
  }

  if (!isPlainObject(parsed)) {
    return { ok: false, error: 'โครงสร้างไฟล์สำรองไม่ถูกต้อง' };
  }

  if (parsed.app !== 'protein-calculator-pwa' || parsed.exportVersion !== 2) {
    return {
      ok: false,
      error: 'ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอปคำนวณโปรตีน (เวอร์ชัน 2)',
    };
  }

  if (!hasValidBackupProfileTypes(parsed.data)) {
    return {
      ok: false,
      error: 'ข้อมูลโปรไฟล์ภายในไฟล์สำรองมีรูปแบบตัวเลขไม่ถูกต้อง',
    };
  }

  const sanitizedData = sanitizeAppStateV2(parsed.data);
  if (!sanitizedData) {
    return {
      ok: false,
      error: 'โครงสร้างข้อมูลภายในไฟล์สำรองไม่สมบูรณ์',
    };
  }

  const exportedAt = sanitizeIsoString(parsed.exportedAt, new Date().toISOString());

  return {
    ok: true,
    envelope: {
      app: 'protein-calculator-pwa',
      exportVersion: 2,
      exportedAt,
      data: sanitizedData,
    },
  };
}

/** ตรวจสอบว่าสถานะปัจจุบันยังเป็นค่าว่าง (เช่น เพิ่งรีเซ็ตหรือเปิดบนเครื่องใหม่) */
function isEmptyUserState(state: AppStateV2): boolean {
  const hasEntries = Object.values(state.logsByDate).some((log) => log.entries.length > 0);
  const hasWater = Object.values(state.waterByDate).some((ml) => ml > 0);
  return (
    !hasEntries &&
    !hasWater &&
    state.customFoods.length === 0 &&
    state.favoriteFoodIds.length === 0
  );
}

/** ผสานข้อมูลสำรองเข้ากับข้อมูลปัจจุบันโดยไม่ทำให้รายการที่มีอยู่หาย */
export function mergeBackupState(
  current: AppStateV2,
  incoming: AppStateV2,
  options?: { preferIncomingProfile?: boolean },
): AppStateV2 {
  const currentTime = Date.parse(current.updatedAt) || 0;
  const incomingTime = Date.parse(incoming.updatedAt) || 0;
  const preferIncoming =
    Boolean(options?.preferIncomingProfile) ||
    incomingTime >= currentTime ||
    isEmptyUserState(current);

  const profile = preferIncoming
    ? clampProfile(incoming.profile)
    : clampProfile(current.profile);

  // ผสานบันทึกประจำวัน (รวม entries แบบไม่ซ้ำ id และเรียงตามเวลาที่บันทึก)
  const mergedLogs: Record<string, DailyLog> = {};
  const allLogDates = new Set([
    ...Object.keys(current.logsByDate),
    ...Object.keys(incoming.logsByDate),
  ]);

  for (const dateKey of allLogDates) {
    const curLog = current.logsByDate[dateKey];
    const incLog = incoming.logsByDate[dateKey];

    if (curLog && !incLog) {
      mergedLogs[dateKey] = curLog;
      continue;
    }
    if (!curLog && incLog) {
      mergedLogs[dateKey] = incLog;
      continue;
    }
    if (curLog && incLog) {
      const seenIds = new Set<string>();
      const entries: FoodLogEntry[] = [];
      for (const entry of [...curLog.entries, ...incLog.entries]) {
        if (!seenIds.has(entry.id)) {
          seenIds.add(entry.id);
          entries.push(entry);
        }
      }
      entries.sort((a, b) => a.loggedAt.localeCompare(b.loggedAt));
      mergedLogs[dateKey] = {
        date: dateKey,
        targetProteinG: preferIncoming ? incLog.targetProteinG : curLog.targetProteinG,
        entries,
      };
    }
  }

  // ผสานปริมาณน้ำดื่ม (เลือกค่าที่มากกว่าในวันเดียวกัน)
  const mergedWater: Record<string, number> = { ...current.waterByDate };
  for (const [dateKey, ml] of Object.entries(incoming.waterByDate)) {
    mergedWater[dateKey] = Math.max(mergedWater[dateKey] ?? 0, ml);
  }

  // ผสานอาหารที่เพิ่มเองแบบไม่ซ้ำ id
  const foodMap = new Map<string, FoodItem>();
  for (const food of current.customFoods) {
    foodMap.set(food.id, food);
  }
  for (const food of incoming.customFoods) {
    if (!foodMap.has(food.id) && foodMap.size < MAX_CUSTOM_FOODS) {
      foodMap.set(food.id, food);
    } else if (foodMap.has(food.id) && preferIncoming) {
      foodMap.set(food.id, food);
    }
  }

  // ผสานรายการโปรดแบบไม่ซ้ำ
  const favoriteFoodIds = Array.from(
    new Set([...current.favoriteFoodIds, ...incoming.favoriteFoodIds]),
  ).slice(0, MAX_CUSTOM_FOODS);

  // ผสาน metadata ของ PWA โดยเลือกวันสำรองข้อมูลล่าสุด
  const curBackup = current.pwaState.lastBackupAt;
  const incBackup = incoming.pwaState.lastBackupAt;
  const latestBackup =
    curBackup && incBackup
      ? Date.parse(incBackup) >= Date.parse(curBackup)
        ? incBackup
        : curBackup
      : incBackup ?? curBackup;

  const pwaState: PwaMetaState = {
    ...current.pwaState,
    ...incoming.pwaState,
    ...(current.pwaState.hasSeenOnboarding || incoming.pwaState.hasSeenOnboarding
      ? { hasSeenOnboarding: true }
      : {}),
    ...(latestBackup ? { lastBackupAt: latestBackup } : {}),
  };

  return {
    schemaVersion: 2,
    updatedAt: new Date().toISOString(),
    profile,
    logsByDate: trimRecordByDays(mergedLogs, MAX_LOG_DAYS),
    waterByDate: trimRecordByDays(mergedWater, MAX_LOG_DAYS),
    customFoods: Array.from(foodMap.values()).slice(0, MAX_CUSTOM_FOODS),
    favoriteFoodIds,
    pwaState,
  };
}

/**
 * คัดลอกรายการอาหารที่บันทึกไว้เมื่อวานมายังวันนี้ (ต่อท้ายรายการเดิมที่มีอยู่โดยไม่ทับ)
 */
export function copyYesterdayLog(
  state: AppStateV2,
  todayKey: string = toLocalDateKey(),
): { nextState: AppStateV2; copiedCount: number } {
  if (!isValidDateKey(todayKey)) {
    return { nextState: state, copiedCount: 0 };
  }

  const yesterdayKey = shiftDateKey(todayKey, -1);
  const yesterdayLog = state.logsByDate[yesterdayKey];
  if (!yesterdayLog || yesterdayLog.entries.length === 0) {
    return { nextState: state, copiedCount: 0 };
  }

  const existingToday = state.logsByDate[todayKey];
  const existingEntries = existingToday?.entries ?? [];
  const remainingSlots = Math.max(0, MAX_ENTRIES_PER_DAY - existingEntries.length);
  if (remainingSlots === 0) {
    return { nextState: state, copiedCount: 0 };
  }

  const nowIso = new Date().toISOString();
  const copiedEntries: FoodLogEntry[] = yesterdayLog.entries
    .slice(0, remainingSlots)
    .map((entry) => ({
      ...entry,
      id: generateId('entry'),
      loggedAt: nowIso,
    }));

  const nextTodayLog: DailyLog = {
    date: todayKey,
    targetProteinG: existingToday?.targetProteinG ?? yesterdayLog.targetProteinG,
    entries: [...existingEntries, ...copiedEntries],
  };

  return {
    nextState: {
      ...state,
      updatedAt: nowIso,
      logsByDate: {
        ...state.logsByDate,
        [todayKey]: nextTodayLog,
      },
    },
    copiedCount: copiedEntries.length,
  };
}
