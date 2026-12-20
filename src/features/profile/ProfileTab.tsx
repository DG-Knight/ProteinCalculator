import {
  CheckCircle2,
  Download,
  FileJson,
  Info,
  Laptop,
  Moon,
  RotateCcw,
  Share2,
  ShieldAlert,
  Smartphone,
  Sun,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { formatShareSummary } from '../../domain/proteinEngine';
import { parseAndValidateBackup } from '../../services/storage';
import type {
  MacroBreakdown,
  ProteinResult,
  ThemePreference,
  UserProfile,
  WaterIntakeResult,
} from '../../domain/types';

interface ProfileTabProps {
  profile: UserProfile;
  result: ProteinResult;
  macros: MacroBreakdown;
  water: WaterIntakeResult;
  lastBackupAt?: string;
  loggedDaysCount: number;
  customFoodsCount: number;
  isInstalled: boolean;
  isIos: boolean;
  canPromptInstall: boolean;
  onOpenInstallModal: () => void;
  onPromptInstall: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  onChangeTheme: (theme: ThemePreference) => void;
  onExportBackup: () => { ok: boolean; json: string; filename: string };
  onImportBackup: (rawJson: string) => { ok: boolean; message: string };
  onResetAllData: () => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'warning' | 'danger') => void;
}

const THEME_OPTIONS: Array<{ value: ThemePreference; label: string; icon: typeof Sun }> = [
  { value: 'light', label: 'สว่าง', icon: Sun },
  { value: 'dark', label: 'มืด', icon: Moon },
  { value: 'system', label: 'ตามระบบ', icon: Laptop },
];

/** แท็บ 4: โปรไฟล์, แชร์สรุป, ศูนย์ติดตั้ง PWA, สำรอง/กู้คืน JSON และอ้างอิงทางการแพทย์ */
export function ProfileTab({
  profile,
  result,
  macros,
  water,
  lastBackupAt,
  loggedDaysCount,
  customFoodsCount,
  isInstalled,
  isIos,
  canPromptInstall,
  onOpenInstallModal,
  onPromptInstall,
  onChangeTheme,
  onExportBackup,
  onImportBackup,
  onResetAllData,
  onNotify,
}: ProfileTabProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [pendingImport, setPendingImport] = useState<{
    rawJson: string;
    exportedAt: string;
    loggedDays: number;
    customFoods: number;
  } | null>(null);

  const fallbackCopyText = (text: string): boolean => {
    try {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      const copied = typeof document.execCommand === 'function' && document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const handleShareSummary = async () => {
    const text = formatShareSummary(profile, result, macros, water);
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: 'สรุปเป้าหมายโปรตีนต่อวัน — โปรตีนพอดี',
          text,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') return;
      }
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        onNotify('คัดลอกสรุปเป้าหมายโปรตีนแล้ว พร้อมแชร์ต่อได้เลย', 'success');
        return;
      }
      if (fallbackCopyText(text)) {
        onNotify('คัดลอกสรุปเป้าหมายโปรตีนแล้ว พร้อมแชร์ต่อได้เลย', 'success');
        return;
      }
      onNotify('ไม่สามารถแชร์หรือคัดลอกข้อความได้ในอุปกรณ์นี้', 'warning');
    } catch {
      if (fallbackCopyText(text)) {
        onNotify('คัดลอกสรุปเป้าหมายโปรตีนแล้ว พร้อมแชร์ต่อได้เลย', 'success');
      } else {
        onNotify('ไม่สามารถแชร์หรือคัดลอกข้อความได้ในอุปกรณ์นี้', 'warning');
      }
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      onNotify('ไฟล์มีขนาดใหญ่เกิน 2MB กรุณาเลือกไฟล์สำรองจากแอปนี้', 'danger');
      return;
    }
    try {
      const content = await file.text();
      const preview = parseAndValidateBackup(content);
      if (!preview.ok) {
        onNotify(preview.error, 'danger');
        return;
      }
      setPendingImport({
        rawJson: content,
        exportedAt: preview.envelope.exportedAt,
        loggedDays: Object.values(preview.envelope.data.logsByDate).filter(
          (log) => log.entries.length > 0,
        ).length,
        customFoods: preview.envelope.data.customFoods.length,
      });
    } catch {
      onNotify('อ่านไฟล์ไม่สำเร็จ กรุณาลองเลือกไฟล์ใหม่อีกครั้ง', 'danger');
    }
  };

  const formattedLastBackup = lastBackupAt
    ? new Date(lastBackupAt).toLocaleString('th-TH', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : 'ยังไม่เคยสำรองข้อมูล';

  return (
    <div className="mx-auto max-w-3xl space-y-5 animate-tab-enter">
      {/* การ์ดสรุปเป้าหมาย + แชร์ */}
      <section className="botanical-hero rounded-3xl p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold">สรุปเป้าหมายของคุณ</h1>
            <p className="mt-1 text-sm text-white/85">
              {profile.sex === 'male' ? 'ผู้ชาย' : 'ผู้หญิง'} อายุ {result.age} ปี · {result.weight} กก. · {result.height} ซม.
            </p>
            <div className="mt-3 flex items-baseline gap-2">
              <span className="text-4xl font-bold tabular-nums">{result.targetRounded}</span>
              <span className="text-sm text-white/90">ก./วัน (~{result.perMeal} ก./มื้อ)</span>
            </div>
            <p className="mt-1 text-xs text-white/80 tabular-nums">
              ช่วง {result.minRounded}–{result.maxRounded} ก. · BMI {result.bmi.toFixed(1)} ({result.bmiCategory.text}) · น้ำดื่ม ~{water.liters.toFixed(1)} ลิตร
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleShareSummary()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-white px-4 py-2.5 text-sm font-bold shadow-sm transition-transform active:scale-98"
            style={{ color: 'var(--accent-grad-to)' }}
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            แชร์ / คัดลอกสรุป
          </button>
        </div>
      </section>

      {/* ศูนย์ติดตั้ง PWA */}
      <section className="botanical-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: isInstalled ? 'var(--success-soft)' : 'var(--accent-soft)',
              color: isInstalled ? 'var(--success)' : 'var(--accent-text)',
            }}
          >
            {isInstalled ? (
              <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Smartphone className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              ศูนย์ติดตั้งแอป (PWA ออฟไลน์ 100%)
            </h2>
            <p className="mt-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
              {isInstalled
                ? 'ติดตั้งลงหน้าจอหลักเรียบร้อยแล้ว เปิดใช้งานได้แม้ออฟไลน์'
                : isIos
                  ? 'ตรวจพบอุปกรณ์ iOS — กดดูคู่มือเพิ่มลงหน้าจอโฮมผ่าน Safari ได้เลย'
                  : 'ติดตั้งลงหน้าจอหลักเพื่อเปิดใช้งานไวเหมือนแอปแท้ และลดความเสี่ยงเบราว์เซอร์ล้างแคช'}
            </p>
            {!isInstalled && (
              <div className="mt-3 flex flex-wrap gap-2">
                {canPromptInstall && (
                  <button
                    type="button"
                    onClick={() => void onPromptInstall()}
                    className="botanical-btn-primary inline-flex items-center gap-2 rounded-xl px-4 text-sm font-semibold"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    ติดตั้งทันที
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenInstallModal}
                  className="touch-target inline-flex items-center gap-2 rounded-xl border px-4 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-primary)',
                  }}
                >
                  ดูวิธีติดตั้งบนเครื่องนี้
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* การตั้งค่าธีม */}
      <section className="botanical-card rounded-3xl p-5 sm:p-6">
        <h2 className="mb-3 text-base font-bold" style={{ color: 'var(--text-primary)' }}>
          รูปแบบสีหน้าจอ
        </h2>
        <div className="grid grid-cols-3 gap-2.5" role="group" aria-label="เลือกธีมสี">
          {THEME_OPTIONS.map(({ value, label, icon: Icon }) => {
            const active = profile.theme === value;
            return (
              <button
                key={value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeTheme(value)}
                className="flex min-h-[48px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border px-2 text-sm font-semibold transition-colors"
                style={{
                  backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                  borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                }}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {label}
              </button>
            );
          })}
        </div>
      </section>

      {/* สำรองและกู้คืนข้อมูล JSON */}
      <section className="botanical-card rounded-3xl p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
          >
            <FileJson className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              สำรองและกู้คืนข้อมูล (.json)
            </h2>
            <p className="mt-1 text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
              ข้อมูลทั้งหมดเก็บในเครื่องของคุณเท่านั้น เพื่อป้องกันข้อมูลหายหากเบราว์เซอร์ล้างแคช
              (โดยเฉพาะ iPhone Safari เมื่อไม่ได้เปิดเว็บเกิน 7 วัน) แนะนำให้สำรองไฟล์เก็บไว้เป็นระยะ
            </p>
            <div className="mt-2 flex flex-wrap gap-3 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
              <span>บันทึกแล้ว {loggedDaysCount} วัน</span>
              <span>อาหารที่สร้างเอง {customFoodsCount} รายการ</span>
              <span>สำรองล่าสุด: {formattedLastBackup}</span>
            </div>

            <div className="mt-4 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onExportBackup();
                }}
                className="botanical-btn-primary inline-flex items-center gap-2 rounded-xl px-4 text-sm font-semibold"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                สำรองข้อมูล (.json)
              </button>

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="touch-target inline-flex items-center gap-2 rounded-xl border px-4 text-sm font-semibold"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-primary)',
                }}
              >
                <Upload className="h-4 w-4" aria-hidden="true" />
                กู้คืนจากไฟล์ (.json)
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={(event) => void handleImportFile(event)}
                className="hidden"
                aria-label="เลือกไฟล์สำรองข้อมูล JSON"
              />
            </div>

            {pendingImport && (
              <div
                className="mt-3 rounded-2xl border p-3.5 text-xs sm:text-sm"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--accent)',
                  color: 'var(--text-primary)',
                }}
              >
                <p className="font-semibold">
                  พบไฟล์สำรองพร้อมกู้คืน (ผสานเข้ากับข้อมูลปัจจุบันโดยไม่ลบของเดิม)
                </p>
                <p className="mt-1 text-xs tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  สำรองเมื่อ{' '}
                  {new Date(pendingImport.exportedAt).toLocaleString('th-TH', {
                    dateStyle: 'medium',
                    timeStyle: 'short',
                  })}{' '}
                  · บันทึก {pendingImport.loggedDays} วัน · อาหารที่สร้างเอง {pendingImport.customFoods}{' '}
                  รายการ
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onImportBackup(pendingImport.rawJson);
                      setPendingImport(null);
                    }}
                    className="botanical-btn-primary inline-flex min-h-[40px] items-center rounded-xl px-4 text-xs font-semibold"
                  >
                    ยืนยันผสานข้อมูล
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingImport(null)}
                    className="inline-flex min-h-[40px] items-center rounded-xl border px-3.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* อ้างอิง Thai DRI 2020 & ข้อควรระวังโรคไต */}
      <section className="botanical-card space-y-3 rounded-3xl p-5 sm:p-6">
        <div className="flex items-start gap-2.5">
          <Info className="mt-0.5 h-5 w-5 shrink-0" style={{ color: 'var(--accent-text)' }} aria-hidden="true" />
          <div className="text-xs leading-relaxed sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
            <strong className="font-semibold" style={{ color: 'var(--text-primary)' }}>
              แหล่งอ้างอิงทางโภชนาการ:
            </strong>{' '}
            แนวทางปริมาณสารอาหารอ้างอิงที่ควรได้รับประจำวันสำหรับคนไทย พ.ศ. 2563 (Thai DRI 2020)
            สำนักโภชนาการ กรมอนามัย กระทรวงสาธารณสุข, สมการ Mifflin-St Jeor (BMR/TDEE)
            และสูตร US Navy Circumference (ประเมิน % ไขมันเบื้องต้น)
          </div>
        </div>

        <div
          className="flex items-start gap-2.5 rounded-2xl p-3.5 text-xs leading-relaxed sm:text-sm"
          style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
        >
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p>
            <strong>ข้อควรระวังทางการแพทย์:</strong> ค่าจากแอปนี้ใช้สำหรับบุคคลทั่วไปที่สุขภาพแข็งแรง
            หากคุณมีโรคไตเรื้อรัง (CKD) โรคตับ หรือโรคประจำตัวที่ต้องจำกัดโปรตีน
            กรุณาปรึกษาแพทย์หรือนักกำหนดอาหารก่อนปรับปริมาณการรับประทานโปรตีน
          </p>
        </div>
      </section>

      {/* ล้างข้อมูลทั้งหมด & เวอร์ชันแอป */}
      <section className="botanical-card flex flex-wrap items-center justify-between gap-3 rounded-3xl p-5">
        <div>
          <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
            โปรตีนพอดี (ProteinCalculator PWA)
          </div>
          <div className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            เวอร์ชัน v2.0.0 · ทำงานออฟไลน์ 100%
          </div>
        </div>

        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--danger-soft)',
              borderColor: 'var(--danger)',
              color: 'var(--danger)',
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            รีเซ็ตข้อมูลทั้งหมด
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="touch-target rounded-xl border px-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-secondary)',
              }}
            >
              ยกเลิก
            </button>
            <button
              type="button"
              onClick={() => {
                onResetAllData();
                setConfirmReset(false);
              }}
              className="touch-target rounded-xl px-4 text-xs font-semibold text-white"
              style={{ backgroundColor: 'var(--danger)' }}
            >
              ยืนยันล้างข้อมูล
            </button>
          </div>
        )}
      </section>
    </div>
  );
}
