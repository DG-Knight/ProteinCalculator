import { describe, expect, it } from 'vitest';
import {
  formatThaiShortDate,
  formatThaiWeekday,
  getLastNDateKeys,
  isValidDateKey,
  shiftDateKey,
  toLocalDateKey,
} from './dateUtils';

describe('dateUtils', () => {
  it('แปลงวันที่เป็น YYYY-MM-DD ตามเวลาท้องถิ่นโดยไม่เพี้ยนจาก UTC', () => {
    // 00:30 น. ตามเวลาท้องถิ่น (หากใช้ toISOString() บน UTC+7 จะถอยกลับเป็นวันก่อนหน้า)
    const afterMidnight = new Date(2026, 11, 20, 0, 30, 0);
    expect(toLocalDateKey(afterMidnight)).toBe('2026-12-20');

    const beforeMidnight = new Date(2026, 0, 1, 23, 59, 59);
    expect(toLocalDateKey(beforeMidnight)).toBe('2026-01-01');
  });

  it('ตรวจสอบ dateKey ที่มีอยู่จริงตามปฏิทิน', () => {
    expect(isValidDateKey('2026-12-20')).toBe(true);
    expect(isValidDateKey('2024-02-29')).toBe(true); // ปีอธิกสุรทิน
    expect(isValidDateKey('2026-02-29')).toBe(false);
    expect(isValidDateKey('2026-13-01')).toBe(false);
    expect(isValidDateKey('20-12-2026')).toBe(false);
    expect(isValidDateKey('__proto__')).toBe(false);
  });

  it('เลื่อนวันที่ข้ามเดือน ข้ามปี และปีอธิกสุรทินได้ถูกต้อง', () => {
    expect(shiftDateKey('2026-12-31', 1)).toBe('2027-01-01');
    expect(shiftDateKey('2027-01-01', -1)).toBe('2026-12-31');
    expect(shiftDateKey('2024-02-28', 1)).toBe('2024-02-29');
    expect(shiftDateKey('2026-02-28', 1)).toBe('2026-03-01');
    expect(shiftDateKey('2026-12-20', 0)).toBe('2026-12-20');
  });

  it('โยน error เมื่อส่ง dateKey ผิดรูปแบบให้ shiftDateKey', () => {
    expect(() => shiftDateKey('invalid-date', 1)).toThrow();
  });

  it('คืนรายการ dateKey ย้อนหลัง N วันเรียงจากเก่าสุดถึงวันล่าสุด', () => {
    const endDate = new Date(2026, 11, 20, 12, 0, 0);
    expect(getLastNDateKeys(7, endDate)).toEqual([
      '2026-12-14',
      '2026-12-15',
      '2026-12-16',
      '2026-12-17',
      '2026-12-18',
      '2026-12-19',
      '2026-12-20',
    ]);
    expect(getLastNDateKeys(0, endDate)).toEqual([]);
    expect(getLastNDateKeys(-5, endDate)).toEqual([]);
  });

  it('จัดรูปแบบวันที่สั้นและชื่อวันย่อภาษาไทยได้ถูกต้อง', () => {
    // 20 ธ.ค. 2026 เป็นวันอาทิตย์
    expect(formatThaiShortDate('2026-12-20')).toBe('20 ธ.ค.');
    expect(formatThaiWeekday('2026-12-20')).toBe('อา.');
    expect(formatThaiWeekday('2026-12-21')).toBe('จ.');
    expect(formatThaiShortDate('2026-01-05')).toBe('5 ม.ค.');
  });
});
