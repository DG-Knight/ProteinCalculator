/**
 * ยูทิลิตีจัดการวันที่ตามเขตเวลาท้องถิ่น (ป้องกันบัค UTC+7 วันที่เพี้ยนช่วงหลังเที่ยงคืนถึง 07:00 น.)
 * ห้ามใช้ date.toISOString().slice(0, 10) สำหรับ dateKey โดยเด็ดขาด
 */

const THAI_SHORT_MONTHS = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
] as const;

const THAI_SHORT_WEEKDAYS = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'] as const;

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** ตรวจสอบว่า string อยู่ในรูปแบบ YYYY-MM-DD และเป็นวันที่ที่มีอยู่จริงตามปฏิทิน */
export function isValidDateKey(value: string): boolean {
  if (!DATE_KEY_PATTERN.test(value)) {
    return false;
  }
  const [yearStr, monthStr, dayStr] = value.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);

  const date = new Date(year, month - 1, day);
  return (
    date.getFullYear() === year &&
    date.getMonth() === month - 1 &&
    date.getDate() === day
  );
}

/** แปลง Date key เป็น Date object ตามเวลาท้องถิ่น (เที่ยงวันเพื่อหลีกเลี่ยง DST edge case) */
function parseLocalDateKey(dateKey: string): Date {
  if (!isValidDateKey(dateKey)) {
    throw new Error(`รูปแบบวันที่ไม่ถูกต้อง: ${dateKey}`);
  }
  const [year, month, day] = dateKey.split('-').map(Number);
  return new Date(year, month - 1, day, 12, 0, 0, 0);
}

/** แปลง Date เป็น 'YYYY-MM-DD' ตามเวลาท้องถิ่นของอุปกรณ์ผู้ใช้ */
export function toLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** เลื่อน dateKey ไปข้างหน้าหรือย้อนหลังตามจำนวนวัน deltaDays (รองรับค่าบวก/ลบ/ศูนย์) */
export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const date = parseLocalDateKey(dateKey);
  date.setDate(date.getDate() + Math.trunc(deltaDays));
  return toLocalDateKey(date);
}

/** สร้างรายการ dateKey ย้อนหลัง N วัน โดยเรียงจากวันเก่าสุดไปถึง endDate (วันล่าสุด) */
export function getLastNDateKeys(days: number, endDate: Date = new Date()): string[] {
  const count = Math.floor(days);
  if (count <= 0) {
    return [];
  }
  const endKey = toLocalDateKey(endDate);
  const keys: string[] = [];
  for (let offset = count - 1; offset >= 0; offset -= 1) {
    keys.push(shiftDateKey(endKey, -offset));
  }
  return keys;
}

/** จัดรูปแบบวันที่สั้นภาษาไทย เช่น '20 ธ.ค.' */
export function formatThaiShortDate(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  const day = date.getDate();
  const monthLabel = THAI_SHORT_MONTHS[date.getMonth()];
  return `${day} ${monthLabel}`;
}

/** จัดรูปแบบชื่อวันย่อภาษาไทย เช่น 'อา.', 'จ.', 'อ.' */
export function formatThaiWeekday(dateKey: string): string {
  const date = parseLocalDateKey(dateKey);
  return THAI_SHORT_WEEKDAYS[date.getDay()];
}
