import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MEAL_TEMPLATES, THAI_FOODS } from '../data/thaiFoods';
import { shiftDateKey, toLocalDateKey } from '../domain/dateUtils';
import {
  buildHistorySeries,
  calculateDailyTotals,
  calculateEnergyAndMacros,
  calculateProtein,
  calculateStreak,
  calculateWaterIntake,
  clampProfile,
  DEFAULT_PROFILE,
} from '../domain/proteinEngine';
import type {
  AppStateV2,
  AppTab,
  FoodItem,
  FoodLogEntry,
  MealTemplate,
  ThemePreference,
  UserProfile,
} from '../domain/types';
import {
  copyYesterdayLog,
  createDefaultAppState,
  exportBackupJson,
  loadAppState,
  mergeBackupState,
  parseAndValidateBackup,
  saveAppState,
} from '../services/storage';

const VALID_TABS: readonly AppTab[] = ['calculator', 'tracker', 'meals', 'profile'];

/** อ่านแท็บเริ่มต้นจาก URL Hash (รองรับ subpath GitHub Pages โดยไม่พัง) */
function readHashTab(): AppTab | null {
  if (typeof window === 'undefined') return null;
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (VALID_TABS.includes(raw as AppTab)) {
    return raw as AppTab;
  }
  return null;
}

/** สร้าง ID เฉพาะสำหรับรายการบันทึกและอาหารที่สร้างเอง */
function createUniqueId(prefix: string): string {
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.randomUUID === 'function') {
    return `${prefix}-${globalThis.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'success' | 'warning' | 'danger';
  undoLabel?: string;
  onUndo?: () => void;
}

/**
 * Hook ศูนย์กลางจัดการสถานะแอปทั้งหมด, การซิงค์ธีม/เพศ, Hash Routing และ localStorage v2
 */
export function useAppStore() {
  // โหลดสถานะเริ่มต้นเพียงครั้งเดียวเพื่อความเร็วและป้องกันการอ่าน storage ซ้ำ
  const initialLoadRef = useRef<ReturnType<typeof loadAppState> | null>(null);
  if (!initialLoadRef.current) {
    initialLoadRef.current = loadAppState();
  }
  const initialLoad = initialLoadRef.current;

  const [state, setState] = useState<AppStateV2>(initialLoad.state);
  const [storageWarning, setStorageWarning] = useState<string | null>(initialLoad.warning ?? null);
  const [selectedDate, setSelectedDate] = useState<string>(() => toLocalDateKey());
  const [activeTab, setActiveTabState] = useState<AppTab>(() => {
    const hashTab = readHashTab();
    if (hashTab) return hashTab;
    // ผู้ใช้เดิมที่มีข้อมูลแล้วเปิดเข้าแท็บวันนี้ ส่วนผู้ใช้ใหม่เริ่มที่แท็บคำนวณ
    return initialLoad.source === 'v2' || initialLoad.source === 'migrated-v1'
      ? 'tracker'
      : 'calculator';
  });
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' && typeof navigator.onLine === 'boolean'
      ? navigator.onLine
      : true,
  );
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const dismissToast = useCallback(() => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    setToast(null);
  }, []);

  const showToast = useCallback(
    (input: Omit<ToastMessage, 'id'>, durationMs = 5000) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      const next: ToastMessage = { ...input, id: createUniqueId('toast') };
      setToast(next);
      toastTimerRef.current = window.setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
      }, durationMs);
    },
    [],
  );

  // เคลียร์ timer เมื่อ unmount
  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // แจ้งเตือนหากมี warning จากการโหลด storage ตอนเปิดแอป
  useEffect(() => {
    if (storageWarning) {
      showToast({ message: storageWarning, tone: 'warning' }, 6500);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ขอสิทธิ์จัดเก็บข้อมูลถาวรแบบเงียบ (ป้องกัน iOS/เบราว์เซอร์ล้างข้อมูลอัตโนมัติ)
  useEffect(() => {
    try {
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        void navigator.storage.persist().catch(() => {
          // ละเว้นหากเบราว์เซอร์ไม่รองรับหรือไม่อนุญาต
        });
      }
    } catch {
      // ละเว้นข้อผิดพลาดในโหมดส่วนตัว
    }
  }, []);

  // ตรวจจับสถานะออนไลน์/ออฟไลน์
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // ซิงค์สถานะลง localStorage v2 ทุกครั้งที่ state เปลี่ยน
  const isFirstRenderRef = useRef(true);
  useEffect(() => {
    if (isFirstRenderRef.current) {
      isFirstRenderRef.current = false;
      return;
    }
    const result = saveAppState(state);
    if (!result.ok && result.error) {
      setStorageWarning(result.error);
    }
  }, [state]);

  // ซิงค์คลาส light/dark, data-sex และ theme-color meta tag
  const applyAppearance = useCallback((theme: ThemePreference, sex: UserProfile['sex']) => {
    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;
    const isDark = theme === 'dark' || (theme === 'system' && prefersDark);

    const root = document.documentElement;
    root.classList.toggle('dark', isDark);
    root.classList.toggle('light', !isDark);
    root.setAttribute('data-sex', sex === 'female' ? 'female' : 'male');

    const meta = document.getElementById('themeColorMeta');
    if (meta) {
      meta.setAttribute('content', isDark ? '#0D1513' : sex === 'female' ? '#AE443D' : '#0F6B5D');
    }
  }, []);

  useEffect(() => {
    applyAppearance(state.profile.theme, state.profile.sex);
    if (state.profile.theme !== 'system' || typeof window.matchMedia !== 'function') {
      return;
    }
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyAppearance('system', state.profile.sex);
    media.addEventListener?.('change', onChange);
    return () => media.removeEventListener?.('change', onChange);
  }, [state.profile.theme, state.profile.sex, applyAppearance]);

  // ฟังการเปลี่ยน URL Hash จากปุ่ม Back/Forward หรือ PWA Shortcuts
  useEffect(() => {
    const onHashChange = () => {
      const next = readHashTab();
      if (next) setActiveTabState(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const setActiveTab = useCallback((tab: AppTab) => {
    setActiveTabState(tab);
    if (typeof window !== 'undefined') {
      const targetHash = `#${tab}`;
      if (window.location.hash !== targetHash) {
        window.history.pushState(null, '', targetHash);
      }
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  // เลื่อนวันที่แบบ functional updater เพื่อไม่ตกหล่นเมื่อแตะปุ่ม < / > รัวๆ บนมือถือ
  const shiftSelectedDate = useCallback((deltaDays: number) => {
    setSelectedDate((prev) => {
      const today = toLocalDateKey();
      const next = shiftDateKey(prev, deltaDays);
      if (deltaDays > 0 && next > today) return today;
      return next;
    });
  }, []);

  // คำนวณผลลัพธ์หลักจากโปรไฟล์ผู้ใช้
  const proteinResult = useMemo(() => calculateProtein(state.profile), [state.profile]);
  const macros = useMemo(
    () => calculateEnergyAndMacros(state.profile, proteinResult),
    [state.profile, proteinResult],
  );
  const waterIntake = useMemo(() => calculateWaterIntake(state.profile), [state.profile]);

  // รวมรายการอาหารไทยและอาหารที่ผู้ใช้สร้างเอง
  const allFoods = useMemo<FoodItem[]>(
    () => [...state.customFoods, ...THAI_FOODS],
    [state.customFoods],
  );

  // ข้อมูลบันทึกของวันที่เลือก (หากเป็นวันนี้ให้ซิงค์กับเป้าหมายปัจจุบันเสมอ ส่วนวันย้อนหลังคง snapshot เดิม)
  const todayKeyNow = toLocalDateKey();
  const currentLog = state.logsByDate[selectedDate];
  const dailyTotals = useMemo(() => calculateDailyTotals(currentLog), [currentLog]);
  const activeTargetG =
    selectedDate === todayKeyNow
      ? proteinResult.targetRounded
      : currentLog && currentLog.targetProteinG > 0
        ? currentLog.targetProteinG
        : proteinResult.targetRounded;
  const currentWaterMl = state.waterByDate[selectedDate] ?? 0;

  // กราฟ 7 วันและสถิติความสม่ำเสมอ
  const history7Days = useMemo(
    () => buildHistorySeries(state.logsByDate, proteinResult.targetRounded, 7),
    [state.logsByDate, proteinResult.targetRounded],
  );
  const streak = useMemo(
    () => calculateStreak(state.logsByDate, proteinResult.targetRounded),
    [state.logsByDate, proteinResult.targetRounded],
  );

  // ปรับค่าโปรไฟล์พร้อมซิงค์เป้าหมายของวันนี้ในบันทึกประจำวัน (ไม่แตะวันในอดีต)
  const updateProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((prev) => {
      const nextProfile = clampProfile({ ...prev.profile, ...patch });
      const todayKey = toLocalDateKey();
      const todayLog = prev.logsByDate[todayKey];
      const nextLogs = todayLog
        ? {
            ...prev.logsByDate,
            [todayKey]: {
              ...todayLog,
              targetProteinG: calculateProtein(nextProfile).targetRounded,
            },
          }
        : prev.logsByDate;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        profile: nextProfile,
        logsByDate: nextLogs,
      };
    });
  }, []);

  const resetProfile = useCallback(() => {
    setState((prev) => {
      const nextProfile = { ...DEFAULT_PROFILE, theme: prev.profile.theme };
      const todayKey = toLocalDateKey();
      const todayLog = prev.logsByDate[todayKey];
      const nextLogs = todayLog
        ? {
            ...prev.logsByDate,
            [todayKey]: {
              ...todayLog,
              targetProteinG: calculateProtein(nextProfile).targetRounded,
            },
          }
        : prev.logsByDate;
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        profile: nextProfile,
        logsByDate: nextLogs,
      };
    });
    showToast({ message: 'รีเซ็ตข้อมูลร่างกายกลับเป็นค่าเริ่มต้นแล้ว', tone: 'default' });
  }, [showToast]);

  const setTheme = useCallback(
    (theme: ThemePreference) => {
      updateProfile({ theme });
    },
    [updateProfile],
  );

  const cycleTheme = useCallback(() => {
    setState((prev) => {
      const prefersDark =
        typeof window !== 'undefined' &&
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-color-scheme: dark)').matches;
      const currentlyDark =
        prev.profile.theme === 'dark' || (prev.profile.theme === 'system' && prefersDark);
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        profile: {
          ...prev.profile,
          theme: currentlyDark ? 'light' : 'dark',
        },
      };
    });
  }, []);

  // เพิ่มอาหารเข้าบันทึกของวันที่เลือก
  const addFoodEntry = useCallback(
    (food: FoodItem, servings = 1, dateKey = selectedDate, silent = false) => {
      const safeServings = Math.max(0.25, Math.min(20, Math.round(servings * 100) / 100));
      const newEntry: FoodLogEntry = {
        id: createUniqueId('entry'),
        foodId: food.id,
        name: food.name,
        servingLabel: food.servingLabel,
        servings: safeServings,
        proteinG: food.proteinG,
        calories: food.calories,
        loggedAt: new Date().toISOString(),
      };

      setState((prev) => {
        const existing = prev.logsByDate[dateKey];
        const targetG =
          existing && existing.targetProteinG > 0
            ? existing.targetProteinG
            : calculateProtein(prev.profile).targetRounded;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          logsByDate: {
            ...prev.logsByDate,
            [dateKey]: {
              date: dateKey,
              targetProteinG: targetG,
              entries: [newEntry, ...(existing?.entries ?? [])],
            },
          },
        };
      });

      if (!silent) {
        const addedProtein = Math.round(food.proteinG * safeServings * 10) / 10;
        showToast({
          message: `เพิ่ม ${food.name} (+${addedProtein} ก.) แล้ว`,
          tone: 'success',
          undoLabel: 'เลิกทำ',
          onUndo: () => {
            setState((prev) => {
              const targetLog = prev.logsByDate[dateKey];
              if (!targetLog) return prev;
              return {
                ...prev,
                updatedAt: new Date().toISOString(),
                logsByDate: {
                  ...prev.logsByDate,
                  [dateKey]: {
                    ...targetLog,
                    entries: targetLog.entries.filter((item) => item.id !== newEntry.id),
                  },
                },
              };
            });
          },
        });
      }
    },
    [selectedDate, showToast],
  );

  // ปรับจำนวนเสิร์ฟของรายการที่บันทึกแล้ว
  const updateEntryServings = useCallback(
    (entryId: string, nextServings: number, dateKey = selectedDate) => {
      const clamped = Math.max(0.25, Math.min(20, Math.round(nextServings * 100) / 100));
      setState((prev) => {
        const log = prev.logsByDate[dateKey];
        if (!log) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          logsByDate: {
            ...prev.logsByDate,
            [dateKey]: {
              ...log,
              entries: log.entries.map((entry) =>
                entry.id === entryId ? { ...entry, servings: clamped } : entry,
              ),
            },
          },
        };
      });
    },
    [selectedDate],
  );

  // ลบรายการอาหารพร้อม Undo 5 วินาที
  const removeFoodEntry = useCallback(
    (entryId: string, dateKey = selectedDate) => {
      const logSnapshot = state.logsByDate[dateKey];
      const removedEntry = logSnapshot?.entries.find((item) => item.id === entryId);
      const removedIndex = logSnapshot?.entries.findIndex((item) => item.id === entryId) ?? 0;

      if (!removedEntry) return;

      setState((prev) => {
        const log = prev.logsByDate[dateKey];
        if (!log) return prev;
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          logsByDate: {
            ...prev.logsByDate,
            [dateKey]: {
              ...log,
              entries: log.entries.filter((item) => item.id !== entryId),
            },
          },
        };
      });

      showToast({
        message: `ลบ "${removedEntry.name}" แล้ว`,
        tone: 'default',
        undoLabel: 'เลิกทำ',
        onUndo: () => {
          setState((prev) => {
            const log = prev.logsByDate[dateKey];
            const baseEntries = log ? [...log.entries] : [];
            if (baseEntries.some((item) => item.id === removedEntry.id)) return prev;
            const insertAt = Math.min(Math.max(0, removedIndex), baseEntries.length);
            baseEntries.splice(insertAt, 0, removedEntry);
            return {
              ...prev,
              updatedAt: new Date().toISOString(),
              logsByDate: {
                ...prev.logsByDate,
                [dateKey]: {
                  date: dateKey,
                  targetProteinG:
                    log?.targetProteinG ??
                    logSnapshot?.targetProteinG ??
                    calculateProtein(prev.profile).targetRounded,
                  entries: baseEntries,
                },
              },
            };
          });
        },
      });
    },
    [selectedDate, state.logsByDate, showToast],
  );

  // คัดลอกรายการอาหารจากเมื่อวานมายังวันที่เลือก
  const copyFromYesterday = useCallback(() => {
    const prevSnapshot = state.logsByDate[selectedDate];
    const { nextState, copiedCount } = copyYesterdayLog(state, selectedDate);
    if (copiedCount === 0) {
      showToast({ message: 'เมื่อวานยังไม่มีรายการอาหารให้คัดลอก', tone: 'warning' });
      return;
    }
    setState(nextState);
    showToast({
      message: `คัดลอกรายการจากเมื่อวาน ${copiedCount} รายการแล้ว`,
      tone: 'success',
      undoLabel: 'เลิกทำ',
      onUndo: () => {
        setState((prev) => {
          const nextLogs = { ...prev.logsByDate };
          if (prevSnapshot) {
            nextLogs[selectedDate] = prevSnapshot;
          } else {
            delete nextLogs[selectedDate];
          }
          return {
            ...prev,
            updatedAt: new Date().toISOString(),
            logsByDate: nextLogs,
          };
        });
      },
    });
  }, [selectedDate, state, showToast]);

  // บันทึกชุดเมนูแนะนำทั้งชุดเข้าวันนี้ (หรือวันที่เลือก)
  const addMealTemplate = useCallback(
    (template: MealTemplate) => {
      const todayKey = toLocalDateKey();
      const targetDateKey = selectedDate;
      const prevSnapshot = state.logsByDate[targetDateKey];
      const foodLookup = new Map<string, FoodItem>(allFoods.map((f) => [f.id, f]));
      const nowIso = new Date().toISOString();

      const newEntries: FoodLogEntry[] = [];
      let totalAddedProtein = 0;

      for (const item of template.items) {
        const food = foodLookup.get(item.foodId);
        if (!food) continue;
        newEntries.push({
          id: createUniqueId('entry'),
          foodId: food.id,
          name: food.name,
          servingLabel: food.servingLabel,
          servings: item.servings,
          proteinG: food.proteinG,
          calories: food.calories,
          loggedAt: nowIso,
        });
        totalAddedProtein += food.proteinG * item.servings;
      }

      if (newEntries.length === 0) {
        showToast({ message: 'ไม่พบรายการอาหารในชุดเมนูนี้', tone: 'warning' });
        return;
      }

      setState((prev) => {
        const existing = prev.logsByDate[targetDateKey];
        const targetG =
          existing && existing.targetProteinG > 0
            ? existing.targetProteinG
            : calculateProtein(prev.profile).targetRounded;
        return {
          ...prev,
          updatedAt: nowIso,
          logsByDate: {
            ...prev.logsByDate,
            [targetDateKey]: {
              date: targetDateKey,
              targetProteinG: targetG,
              entries: [...newEntries, ...(existing?.entries ?? [])],
            },
          },
        };
      });

      const dateLabel = targetDateKey === todayKey ? 'วันนี้' : targetDateKey;
      showToast({
        message: `บันทึกชุด "${template.title}" (+${Math.round(totalAddedProtein)} ก.) เข้า${dateLabel}แล้ว`,
        tone: 'success',
        undoLabel: 'เลิกทำ',
        onUndo: () => {
          setState((prev) => {
            const nextLogs = { ...prev.logsByDate };
            if (prevSnapshot) {
              nextLogs[targetDateKey] = prevSnapshot;
            } else {
              delete nextLogs[targetDateKey];
            }
            return {
              ...prev,
              updatedAt: new Date().toISOString(),
              logsByDate: nextLogs,
            };
          });
        },
      });
    },
    [allFoods, selectedDate, state.logsByDate, showToast],
  );

  // ปรับปริมาณน้ำดื่มวันนี้ (+250 / -250 มล.)
  const adjustWater = useCallback(
    (deltaMl: number, dateKey = selectedDate) => {
      setState((prev) => {
        const current = prev.waterByDate[dateKey] ?? 0;
        const next = Math.max(0, Math.min(15000, current + deltaMl));
        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          waterByDate: {
            ...prev.waterByDate,
            [dateKey]: next,
          },
        };
      });
    },
    [selectedDate],
  );

  // เพิ่มอาหารเอง (Custom Food) และเลือกบันทึกลงรายการโปรด/บันทึกวันนี้ได้
  const addCustomFood = useCallback(
    (
      input: {
        name: string;
        proteinG: number;
        calories: number;
        servingLabel: string;
        category: FoodItem['category'];
        addToToday?: boolean;
        markFavorite?: boolean;
      },
    ) => {
      const cleanName = input.name.trim().slice(0, 120);
      if (!cleanName) return null;

      const food: FoodItem = {
        id: createUniqueId('custom'),
        name: cleanName,
        category: input.category,
        servingLabel: input.servingLabel.trim().slice(0, 80) || '1 หน่วย',
        proteinG: Math.max(0, Math.min(500, Math.round(input.proteinG * 10) / 10)),
        calories: Math.max(0, Math.min(5000, Math.round(input.calories))),
        tags: ['custom'],
        isCustom: true,
        approximate: true,
      };

      setState((prev) => {
        const nextFavs = input.markFavorite
          ? Array.from(new Set([food.id, ...prev.favoriteFoodIds]))
          : prev.favoriteFoodIds;

        const nextLogs = { ...prev.logsByDate };
        if (input.addToToday) {
          const existing = nextLogs[selectedDate];
          const targetG =
            existing && existing.targetProteinG > 0
              ? existing.targetProteinG
              : calculateProtein(prev.profile).targetRounded;
          nextLogs[selectedDate] = {
            date: selectedDate,
            targetProteinG: targetG,
            entries: [
              {
                id: createUniqueId('entry'),
                foodId: food.id,
                name: food.name,
                servingLabel: food.servingLabel,
                servings: 1,
                proteinG: food.proteinG,
                calories: food.calories,
                loggedAt: new Date().toISOString(),
              },
              ...(existing?.entries ?? []),
            ],
          };
        }

        return {
          ...prev,
          updatedAt: new Date().toISOString(),
          customFoods: [food, ...prev.customFoods].slice(0, 200),
          favoriteFoodIds: nextFavs,
          logsByDate: nextLogs,
        };
      });

      showToast({
        message: input.addToToday
          ? `สร้างและเพิ่ม "${food.name}" (+${food.proteinG} ก.) แล้ว`
          : `เพิ่ม "${food.name}" เข้าคลังอาหารแล้ว`,
        tone: 'success',
      });

      return food;
    },
    [selectedDate, showToast],
  );

  // สลับรายการโปรด
  const toggleFavoriteFood = useCallback((foodId: string) => {
    setState((prev) => {
      const exists = prev.favoriteFoodIds.includes(foodId);
      const next = exists
        ? prev.favoriteFoodIds.filter((id) => id !== foodId)
        : [foodId, ...prev.favoriteFoodIds];
      return {
        ...prev,
        updatedAt: new Date().toISOString(),
        favoriteFoodIds: next,
      };
    });
  }, []);

  // ส่งออกข้อมูล JSON Backup
  const exportBackup = useCallback((): { ok: boolean; json: string; filename: string } => {
    const nowIso = new Date().toISOString();
    const filename = `protein-pordee-backup-${toLocalDateKey()}.json`;
    const stateWithBackup: AppStateV2 = {
      ...state,
      pwaState: {
        ...state.pwaState,
        lastBackupAt: nowIso,
      },
    };
    const json = exportBackupJson(stateWithBackup);

    try {
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
    } catch {
      // ในสภาพแวดล้อมทดสอบที่ไม่มี createObjectURL ให้ยังคืน json ได้ปกติ
    }

    setState(stateWithBackup);
    showToast({ message: `สำรองข้อมูลไฟล์ ${filename} เรียบร้อยแล้ว`, tone: 'success' });
    return { ok: true, json, filename };
  }, [state, showToast]);

  // นำเข้าข้อมูลจากไฟล์ JSON Backup (ผสานข้อมูลโดยไม่ทำรายการเดิมหาย)
  const importBackupFromText = useCallback(
    (rawJson: string): { ok: boolean; message: string } => {
      const parsed = parseAndValidateBackup(rawJson);
      if (!parsed.ok) {
        showToast({ message: parsed.error, tone: 'danger' }, 6000);
        return { ok: false, message: parsed.error };
      }

      const incoming = parsed.envelope.data;
      const logDays = Object.values(incoming.logsByDate).filter((log) => log.entries.length > 0).length;
      const customCount = incoming.customFoods.length;

      setState((prev) => mergeBackupState(prev, incoming, { preferIncomingProfile: true }));
      const msg = `กู้คืนข้อมูลสำเร็จ (ผสานบันทึก ${logDays} วัน และอาหารเอง ${customCount} รายการ)`;
      showToast({ message: msg, tone: 'success' }, 6000);
      return { ok: true, message: msg };
    },
    [showToast],
  );

  // ล้างข้อมูลทั้งหมดกลับค่าเริ่มต้น
  const resetAllData = useCallback(() => {
    const fresh = createDefaultAppState();
    setState(fresh);
    setSelectedDate(toLocalDateKey());
    showToast({ message: 'ล้างข้อมูลทั้งหมดและกลับสู่ค่าเริ่มต้นแล้ว', tone: 'default' });
  }, [showToast]);

  return {
    state,
    storageWarning,
    activeTab,
    setActiveTab,
    selectedDate,
    setSelectedDate,
    shiftSelectedDate,
    isOnline,
    toast,
    dismissToast,
    showToast,
    proteinResult,
    macros,
    waterIntake,
    allFoods,
    mealTemplates: MEAL_TEMPLATES,
    currentLog,
    dailyTotals,
    activeTargetG,
    currentWaterMl,
    history7Days,
    streak,
    updateProfile,
    resetProfile,
    setTheme,
    cycleTheme,
    addFoodEntry,
    updateEntryServings,
    removeFoodEntry,
    copyFromYesterday,
    addMealTemplate,
    adjustWater,
    addCustomFood,
    toggleFavoriteFood,
    exportBackup,
    importBackupFromText,
    resetAllData,
  };
}
