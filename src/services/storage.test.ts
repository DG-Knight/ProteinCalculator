import { describe, expect, it } from 'vitest';
import {
  copyYesterdayLog,
  createDefaultAppState,
  exportBackupJson,
  LEGACY_STORAGE_KEY,
  loadAppState,
  MAX_BACKUP_BYTES,
  MAX_CUSTOM_FOODS,
  MAX_LOG_DAYS,
  mergeBackupState,
  migrateFromLegacyV1,
  parseAndValidateBackup,
  saveAppState,
  STORAGE_KEY_V2,
} from './storage';
import { shiftDateKey } from '../domain/dateUtils';
import type { AppStateV2, DailyLog } from '../domain/types';

function createMemoryStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map<string, string>(Object.entries(initial));
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function makeSampleLog(date: string, id = 'e1'): DailyLog {
  return {
    date,
    targetProteinG: 99,
    entries: [
      {
        id,
        foodId: '711-chicken-breast-small',
        name: 'อกไก่นุ่ม 7-11 (ซองเล็ก)',
        servingLabel: '1 ซอง (~85 ก.)',
        servings: 1,
        proteinG: 18,
        calories: 85,
        loggedAt: `${date}T04:00:00.000Z`,
      },
    ],
  };
}

describe('storage', () => {
  it('migrate ข้อมูลเดิมจาก smart_protein_calc_v1 โดยไม่ลบคีย์เก่า', () => {
    const legacy = JSON.stringify({
      sex: 'female',
      weight: 56,
      height: 162,
      age: 29,
      bodyFat: 24,
      activity: 'active',
      goal: 'lose',
      femaleState: 'none',
      meals: 4,
      theme: 'dark',
    });

    const mockStorage = createMemoryStorage({ [LEGACY_STORAGE_KEY]: legacy });
    const loaded = loadAppState(mockStorage);

    expect(loaded.source).toBe('migrated-v1');
    expect(loaded.storageAvailable).toBe(true);
    expect(loaded.state.schemaVersion).toBe(2);
    expect(loaded.state.profile.sex).toBe('female');
    expect(loaded.state.profile.weight).toBe(56);
    expect(loaded.state.profile.meals).toBe(4);
    expect(loaded.state.profile.theme).toBe('dark');

    // ยืนยันว่าคีย์เก่ายังอยู่ครบ และบันทึก v2 ใหม่แล้ว
    expect(mockStorage.getItem(LEGACY_STORAGE_KEY)).toBe(legacy);
    expect(mockStorage.getItem(STORAGE_KEY_V2)).not.toBeNull();

    // เปิดครั้งถัดไปต้องโหลดจาก v2
    const secondLoad = loadAppState(mockStorage);
    expect(secondLoad.source).toBe('v2');
  });

  it('migrateFromLegacyV1 คืน null เมื่อ JSON เสียหรือไม่ใช่ object', () => {
    expect(migrateFromLegacyV1('{broken')).toBeNull();
    expect(migrateFromLegacyV1('[]')).toBeNull();
  });

  it('สลับไปใช้ memory-fallback เมื่อ localStorage ถูกบล็อก', () => {
    const blockedStorage: Storage = {
      length: 0,
      clear: () => {},
      key: () => null,
      removeItem: () => {},
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
    };

    const loaded = loadAppState(blockedStorage);
    expect(loaded.source).toBe('memory-fallback');
    expect(loaded.storageAvailable).toBe(false);
    expect(loaded.warning).toBeTruthy();
  });

  it('saveAppState ตัด log ที่เกิน 180 วัน และแจ้งเตือนเมื่อพื้นที่เต็ม (QuotaExceededError)', () => {
    const state = createDefaultAppState();
    for (let i = 0; i < MAX_LOG_DAYS + 20; i += 1) {
      const date = shiftDateKey('2026-12-20', -i);
      state.logsByDate[date] = makeSampleLog(date, `e-${i}`);
    }

    const mockStorage = createMemoryStorage();
    const res = saveAppState(state, mockStorage);
    expect(res.ok).toBe(true);

    const savedRaw = mockStorage.getItem(STORAGE_KEY_V2)!;
    const saved = JSON.parse(savedRaw) as AppStateV2;
    expect(Object.keys(saved.logsByDate)).toHaveLength(MAX_LOG_DAYS);
    expect(saved.logsByDate['2026-12-20']).toBeDefined();

    const quotaStorage = createMemoryStorage();
    quotaStorage.setItem = () => {
      const err = new Error('quota exceeded');
      err.name = 'QuotaExceededError';
      throw err;
    };
    const quotaRes = saveAppState(state, quotaStorage);
    expect(quotaRes.ok).toBe(false);
    expect(quotaRes.error).toContain('JSON');
  });

  it('loadAppState จัดการข้อมูล v2 ที่เสียได้อย่างปลอดภัยและกู้จาก v1 หากมี', () => {
    const mockStorage = createMemoryStorage({
      [STORAGE_KEY_V2]: '{not-valid-json',
    });
    const fallbackDefault = loadAppState(mockStorage);
    expect(fallbackDefault.source).toBe('default');
    expect(fallbackDefault.warning).toBeTruthy();
  });

  it('exportBackupJson และ parseAndValidateBackup ผ่านกรณีถูกต้องและบล็อกกรณีอันตราย', () => {
    const state = createDefaultAppState();
    state.logsByDate['2026-12-20'] = makeSampleLog('2026-12-20');
    state.waterByDate['2026-12-20'] = 2000;
    state.customFoods = [
      {
        id: 'custom-1',
        name: 'ข้าวมันไก่อาม่า',
        category: 'one-dish',
        servingLabel: '1 จาน',
        proteinG: 25,
        calories: 520,
        tags: ['custom'],
        isCustom: true,
        approximate: true,
      },
    ];
    state.favoriteFoodIds = ['custom-1'];

    const json = exportBackupJson(state);
    const parsed = parseAndValidateBackup(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.envelope.app).toBe('protein-calculator-pwa');
      expect(parsed.envelope.data.customFoods).toHaveLength(1);
      expect(parsed.envelope.data.waterByDate['2026-12-20']).toBe(2000);
    }

    // ใหญ่เกิน 2MB
    const oversized = 'x'.repeat(MAX_BACKUP_BYTES + 10);
    expect(parseAndValidateBackup(oversized).ok).toBe(false);

    // prototype pollution key
    const polluted = '{"app":"protein-calculator-pwa","exportVersion":2,"data":{"schemaVersion":2,"__proto__":{"polluted":true}}}';
    expect(parseAndValidateBackup(polluted).ok).toBe(false);

    // app / version ผิด
    expect(
      parseAndValidateBackup(JSON.stringify({ app: 'other-app', exportVersion: 1, data: {} })).ok,
    ).toBe(false);

    // ทดสอบ sanitize และ cap customFoods <= 200 + กรองค่าหลุดช่วง
    const manyFoods = Array.from({ length: MAX_CUSTOM_FOODS + 25 }, (_, idx) => ({
      id: `cf-${idx}`,
      name: `อาหาร ${idx}`,
      category: 'whey-snack',
      servingLabel: '1 หน่วย',
      proteinG: idx === 0 ? 9999 : 10, // รายการแรกเกิน 500 ต้องถูกตัดออก
      calories: 100,
      tags: [],
      approximate: true,
    }));
    const rawMany = JSON.stringify({
      app: 'protein-calculator-pwa',
      exportVersion: 2,
      exportedAt: '2026-12-20T05:00:00.000Z',
      data: {
        schemaVersion: 2,
        updatedAt: '2026-12-20T05:00:00.000Z',
        profile: { weight: 500, height: 170, age: 30, sex: 'male' },
        logsByDate: {
          'not-a-date': makeSampleLog('2026-12-20'),
          '2026-12-20': {
            date: '2026-12-20',
            targetProteinG: 100,
            entries: [
              {
                id: 'ok-1',
                foodId: 'f1',
                name: 'ปกติ',
                servingLabel: '1 จาน',
                servings: 1,
                proteinG: 20,
                calories: 200,
                loggedAt: '2026-12-20T05:00:00.000Z',
              },
              {
                id: 'bad-1',
                foodId: 'f2',
                name: 'เกินขอบเขต',
                servingLabel: '1 จาน',
                servings: 50,
                proteinG: 20,
                calories: 200,
                loggedAt: '2026-12-20T05:00:00.000Z',
              },
            ],
          },
        },
        waterByDate: { '2026-12-20': 1500, '2026-12-19': 999999 },
        customFoods: manyFoods,
        favoriteFoodIds: ['cf-1', 'cf-1', 'cf-2'],
        pwaState: {},
      },
    });
    const validatedMany = parseAndValidateBackup(rawMany);
    expect(validatedMany.ok).toBe(true);
    if (validatedMany.ok) {
      expect(validatedMany.envelope.data.profile.weight).toBe(250);
      expect(validatedMany.envelope.data.customFoods.length).toBeLessThanOrEqual(MAX_CUSTOM_FOODS);
      expect(
        validatedMany.envelope.data.customFoods.some((f) => f.id === 'cf-0'),
      ).toBe(false);
      expect(validatedMany.envelope.data.logsByDate['not-a-date']).toBeUndefined();
      expect(validatedMany.envelope.data.logsByDate['2026-12-20'].entries).toHaveLength(1);
      expect(validatedMany.envelope.data.waterByDate['2026-12-19']).toBeUndefined();
      expect(validatedMany.envelope.data.favoriteFoodIds).toEqual(['cf-1', 'cf-2']);
    }
  });

  it('mergeBackupState ผสานรายการโดยไม่ทำข้อมูลเดิมหาย', () => {
    const current = createDefaultAppState();
    current.updatedAt = '2026-12-20T01:00:00.000Z';
    current.logsByDate['2026-12-20'] = makeSampleLog('2026-12-20', 'cur-1');
    current.waterByDate['2026-12-20'] = 1500;
    current.favoriteFoodIds = ['a'];

    const incoming = createDefaultAppState();
    incoming.updatedAt = '2026-12-20T06:00:00.000Z';
    incoming.profile.weight = 72;
    incoming.logsByDate['2026-12-19'] = makeSampleLog('2026-12-19', 'inc-prev');
    incoming.logsByDate['2026-12-20'] = {
      date: '2026-12-20',
      targetProteinG: 105,
      entries: [
        ...current.logsByDate['2026-12-20'].entries,
        {
          id: 'inc-2',
          foodId: 'dairy-boiled-egg-1',
          name: 'ไข่ต้ม',
          servingLabel: '1 ฟอง',
          servings: 2,
          proteinG: 6.5,
          calories: 75,
          loggedAt: '2026-12-20T05:00:00.000Z',
        },
      ],
    };
    incoming.waterByDate['2026-12-20'] = 2200;
    incoming.favoriteFoodIds = ['a', 'b'];

    const merged = mergeBackupState(current, incoming);
    expect(merged.profile.weight).toBe(72);
    expect(merged.logsByDate['2026-12-19']).toBeDefined();
    expect(merged.logsByDate['2026-12-20'].entries).toHaveLength(2);
    expect(merged.waterByDate['2026-12-20']).toBe(2200);
    expect(merged.favoriteFoodIds).toEqual(['a', 'b']);
  });

  it('copyYesterdayLog คัดลอกรายการเมื่อวานพร้อมสร้าง id ใหม่โดยไม่ลบรายการวันนี้', () => {
    const state = createDefaultAppState();
    state.logsByDate['2026-12-19'] = makeSampleLog('2026-12-19', 'y-1');
    state.logsByDate['2026-12-20'] = makeSampleLog('2026-12-20', 't-1');

    const { nextState, copiedCount } = copyYesterdayLog(state, '2026-12-20');
    expect(copiedCount).toBe(1);
    const todayEntries = nextState.logsByDate['2026-12-20'].entries;
    expect(todayEntries).toHaveLength(2);
    expect(todayEntries[0].id).toBe('t-1');
    expect(todayEntries[1].id).not.toBe('y-1');

    // กรณีเมื่อวานไม่มีข้อมูล
    const emptyRes = copyYesterdayLog(state, '2026-12-10');
    expect(emptyRes.copiedCount).toBe(0);
  });

  it('Regression: ปฏิเสธชนิดตัวเลขผิด (null/boolean/string ว่าง), __proto__ ซ้อนลึก > 8 และจำกัด copyYesterdayLog <= 100', () => {
    // 1. ปฏิเสธ null/boolean/string ว่างใน profile
    const invalidTypeBackup = JSON.stringify({
      app: 'protein-calculator-pwa',
      exportVersion: 2,
      exportedAt: '2026-12-20T05:00:00.000Z',
      data: {
        schemaVersion: 2,
        updatedAt: '2026-12-20T05:00:00.000Z',
        profile: { weight: null, height: false, age: '', sex: 'male', meals: true },
        logsByDate: {},
        waterByDate: { '2026-12-20': false },
        customFoods: [],
        favoriteFoodIds: [],
        pwaState: {},
      },
    });
    expect(parseAndValidateBackup(invalidTypeBackup).ok).toBe(false);

    // 2. ปฏิเสธ __proto__ แม้ซ้อนลึกเกิน 8 ชั้น
    const deepPolluted =
      '{"app":"protein-calculator-pwa","exportVersion":2,"data":{"schemaVersion":2,"a":{"b":{"c":{"d":{"e":{"f":{"g":{"h":{"i":{"__proto__":{"x":1}}}}}}}}}}}}';
    expect(parseAndValidateBackup(deepPolluted).ok).toBe(false);

    // 3. copyYesterdayLog คุมเพดานรวมไม่เกิน 100 รายการต่อวัน
    const heavyState = createDefaultAppState();
    const makeMany = (prefix: string, count: number) =>
      Array.from({ length: count }, (_, idx) => ({
        id: `${prefix}-${idx}`,
        foodId: 'f1',
        name: 'อาหาร',
        servingLabel: '1 จาน',
        servings: 1,
        proteinG: 10,
        calories: 100,
        loggedAt: '2026-12-19T05:00:00.000Z',
      }));
    heavyState.logsByDate['2026-12-19'] = {
      date: '2026-12-19',
      targetProteinG: 100,
      entries: makeMany('y', 60),
    };
    heavyState.logsByDate['2026-12-20'] = {
      date: '2026-12-20',
      targetProteinG: 100,
      entries: makeMany('t', 80),
    };
    const capped = copyYesterdayLog(heavyState, '2026-12-20');
    expect(capped.copiedCount).toBe(20);
    expect(capped.nextState.logsByDate['2026-12-20'].entries).toHaveLength(100);

    // 4. Export -> Reset (fresh default state updatedAt ใหม่กว่า) -> Import ต้องกู้คืน profile กลับมาครบ
    const oldBackup = createDefaultAppState();
    oldBackup.updatedAt = '2026-12-01T00:00:00.000Z';
    oldBackup.profile = {
      ...oldBackup.profile,
      sex: 'female',
      weight: 55,
      height: 160,
      femaleState: 'pregnant',
    };
    const freshAfterReset = createDefaultAppState();
    freshAfterReset.updatedAt = '2026-12-20T12:00:00.000Z';
    const restored = mergeBackupState(freshAfterReset, oldBackup);
    expect(restored.profile.sex).toBe('female');
    expect(restored.profile.weight).toBe(55);
    expect(restored.profile.femaleState).toBe('pregnant');
  });
});
