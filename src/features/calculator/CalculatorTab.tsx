import {
  Activity,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Copy,
  Droplets,
  Flame,
  Minus,
  Plus,
  RotateCcw,
  Ruler,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { estimateBodyFatUsNavy, formatShareSummary } from '../../domain/proteinEngine';
import type {
  ActivityLevel,
  FemaleState,
  Goal,
  MacroBreakdown,
  MealCount,
  ProteinResult,
  UserProfile,
  WaterIntakeResult,
} from '../../domain/types';

interface CalculatorTabProps {
  profile: UserProfile;
  result: ProteinResult;
  macros: MacroBreakdown;
  water: WaterIntakeResult;
  onUpdateProfile: (patch: Partial<UserProfile>) => void;
  onResetProfile: () => void;
  onGoToTracker: () => void;
  onNotify: (message: string, tone?: 'default' | 'success' | 'warning') => void;
}

const ACTIVITY_OPTIONS: Array<{ value: ActivityLevel; label: string; desc: string }> = [
  { value: 'sedentary', label: 'นั่งทำงานเป็นหลัก', desc: 'ออกกำลังกายน้อยมากหรือแทบไม่ได้ออก' },
  { value: 'light', label: 'ออกกำลังกายเบา', desc: 'เดินเร็ว / โยคะ 1–3 วัน/สัปดาห์' },
  { value: 'moderate', label: 'ออกกำลังกายปานกลาง', desc: 'คาร์ดิโอ / เวท 3–5 วัน/สัปดาห์' },
  { value: 'active', label: 'ออกกำลังกายหนัก', desc: 'ฝึกซ้อมจริงจัง 6–7 วัน/สัปดาห์' },
  { value: 'athlete', label: 'นักกีฬา / ซ้อมเข้มข้น', desc: 'ซ้อมหนักวันละ 1–2 รอบ หรือใช้แรงงานมาก' },
];

const GOAL_OPTIONS: Array<{ value: Goal; label: string; desc: string }> = [
  { value: 'lose', label: 'ลดไขมัน', desc: 'เน้นรักษากล้ามเนื้อให้อิ่มนาน' },
  { value: 'maintain', label: 'รักษาน้ำหนัก', desc: 'สมดุลสุขภาพและความแข็งแรง' },
  { value: 'gain', label: 'สร้างกล้ามเนื้อ', desc: 'เติมโปรตีนเพิ่มเพื่อฟื้นฟูกล้าม' },
];

const FEMALE_STATE_OPTIONS: Array<{ value: FemaleState; label: string; badge?: string }> = [
  { value: 'none', label: 'ปกติ' },
  { value: 'pregnant', label: 'ตั้งครรภ์', badge: '+15 ก.' },
  { value: 'breastfeeding', label: 'ให้นมบุตร', badge: '+25 ก.' },
];

const MEAL_COUNTS: MealCount[] = [2, 3, 4, 5];

/** แถวป้อนตัวเลขแบบ Stepper [- / +] คู่กับ Range Slider */
function NumberStepperField({
  id,
  label,
  unit,
  value,
  min,
  max,
  sliderMin,
  sliderMax,
  step,
  onChange,
}: {
  id: string;
  label: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  sliderMin: number;
  sliderMax: number;
  step: number;
  onChange: (next: number) => void;
}) {
  const clamp = (val: number) => Math.max(min, Math.min(max, Math.round(val * 10) / 10));
  const [draft, setDraft] = useState<string>(String(value));
  const [isFocused, setIsFocused] = useState(false);

  // ซิงค์ค่าจากปุ่ม Stepper/Slider/Reset เมื่อผู้ใช้ไม่ได้กำลังพิมพ์อยู่ในช่อง
  useEffect(() => {
    if (!isFocused) {
      setDraft(String(value));
    }
  }, [value, isFocused]);

  const commitDraft = (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed) {
      setDraft(String(value));
      return;
    }
    const parsed = Number(trimmed);
    if (Number.isFinite(parsed)) {
      const next = clamp(parsed);
      onChange(next);
      setDraft(String(next));
    } else {
      setDraft(String(value));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor={id} className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
          {label}
        </label>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => {
              const next = clamp(value - step);
              onChange(next);
              setDraft(String(next));
            }}
            className="touch-target inline-flex items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label={`ลด${label}`}
          >
            <Minus className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            className="flex min-h-[44px] min-w-[96px] items-center justify-center gap-1 rounded-xl border px-2.5 py-1.5"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-strong)',
            }}
          >
            <input
              id={id}
              type="number"
              inputMode="decimal"
              min={min}
              max={max}
              step={step}
              value={isFocused ? draft : String(value)}
              onFocus={() => {
                setIsFocused(true);
                setDraft(String(value));
              }}
              onChange={(event) => {
                const raw = event.target.value;
                setDraft(raw);
                if (raw.trim() === '') return;
                const parsed = Number(raw);
                if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
                  onChange(parsed);
                }
              }}
              onBlur={(event) => {
                setIsFocused(false);
                commitDraft(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  commitDraft((event.target as HTMLInputElement).value);
                  (event.target as HTMLInputElement).blur();
                }
              }}
              className="w-14 bg-transparent text-center font-bold outline-none tabular-nums"
              style={{ color: 'var(--text-primary)' }}
            />
            <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              {unit}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = clamp(value + step);
              onChange(next);
              setDraft(String(next));
            }}
            className="touch-target inline-flex items-center justify-center rounded-xl border transition-colors"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
              color: 'var(--text-primary)',
            }}
            aria-label={`เพิ่ม${label}`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        type="range"
        min={sliderMin}
        max={sliderMax}
        step={step}
        value={Math.max(sliderMin, Math.min(sliderMax, value))}
        onChange={(event) => {
          const next = Number(event.target.value);
          onChange(next);
          setDraft(String(next));
        }}
        className="botanical-slider"
        aria-label={`ปรับ${label}ด้วยแถบเลื่อน`}
      />
    </div>
  );
}

/** แท็บ 1: คำนวณเป้าหมายโปรตีนต่อวัน (Smart Hybrid + US Navy + BMR/TDEE/น้ำดื่ม) */
export function CalculatorTab({
  profile,
  result,
  macros,
  water,
  onUpdateProfile,
  onResetProfile,
  onGoToTracker,
  onNotify,
}: CalculatorTabProps) {
  const [navyOpen, setNavyOpen] = useState(false);
  const resultCardRef = useRef<HTMLElement | null>(null);
  const [showFloatingSummary, setShowFloatingSummary] = useState(true);
  const [bodyFatDraft, setBodyFatDraft] = useState<string>(
    profile.bodyFat === '' ? '' : String(profile.bodyFat),
  );
  const [bodyFatFocused, setBodyFatFocused] = useState(false);

  // ซ่อนแถบสรุปลอยด้านล่างบนมือถือทันทีเมื่อเลื่อนลงมาถึงการ์ดผลลัพธ์หรือการ์ด BMI/BMR ด้านล่าง
  useEffect(() => {
    const updateVisibility = () => {
      const el = resultCardRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      setShowFloatingSummary(rect.top > window.innerHeight - 96);
    };
    updateVisibility();
    window.addEventListener('scroll', updateVisibility, { passive: true });
    window.addEventListener('resize', updateVisibility, { passive: true });
    return () => {
      window.removeEventListener('scroll', updateVisibility);
      window.removeEventListener('resize', updateVisibility);
    };
  }, []);

  useEffect(() => {
    if (!bodyFatFocused) {
      setBodyFatDraft(profile.bodyFat === '' ? '' : String(profile.bodyFat));
    }
  }, [profile.bodyFat, bodyFatFocused]);

  // เก็บข้อความดิบของช่องวัดสายวัดใน local state กัน clampProfile ล้างค่าตอนกำลังพิมพ์หลักแรก
  const [neckDraft, setNeckDraft] = useState<string>(
    profile.navyMeasurements?.neckCm !== undefined && profile.navyMeasurements.neckCm !== ''
      ? String(profile.navyMeasurements.neckCm)
      : '',
  );
  const [waistDraft, setWaistDraft] = useState<string>(
    profile.navyMeasurements?.waistCm !== undefined && profile.navyMeasurements.waistCm !== ''
      ? String(profile.navyMeasurements.waistCm)
      : '',
  );
  const [hipDraft, setHipDraft] = useState<string>(
    profile.navyMeasurements?.hipCm !== undefined && profile.navyMeasurements.hipCm !== ''
      ? String(profile.navyMeasurements.hipCm)
      : '',
  );

  const navyMeasurements = useMemo(
    () => ({
      neckCm: neckDraft === '' ? ('' as const) : Number(neckDraft),
      waistCm: waistDraft === '' ? ('' as const) : Number(waistDraft),
      hipCm: hipDraft === '' ? ('' as const) : Number(hipDraft),
    }),
    [neckDraft, waistDraft, hipDraft],
  );

  const navyResult = useMemo(
    () => estimateBodyFatUsNavy(profile.sex, profile.height, navyMeasurements),
    [profile.sex, profile.height, navyMeasurements],
  );

  const hasNavyInput =
    neckDraft.trim() !== '' ||
    waistDraft.trim() !== '' ||
    (profile.sex === 'female' && hipDraft.trim() !== '');

  const handleCopySummary = async () => {
    const summary = formatShareSummary(profile, result, macros, water);
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        const area = document.createElement('textarea');
        area.value = summary;
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        document.execCommand('copy');
        document.body.removeChild(area);
      }
      onNotify('คัดลอกสรุปเป้าหมายโปรตีนแล้ว พร้อมวางแชร์ได้เลย', 'success');
    } catch {
      onNotify('ไม่สามารถคัดลอกข้อความได้ กรุณาลองอีกครั้ง', 'warning');
    }
  };

  // คำนวณตำแหน่งจุดเป้าหมายบน Optimal Range Bar
  const rangeSpan = Math.max(1, result.maxRounded - result.minRounded);
  const markerPct = Math.min(
    96,
    Math.max(4, ((result.targetRounded - result.minRounded) / rangeSpan) * 100),
  );

  const bmiToneColor =
    result.bmiCategory.tone === 'emerald'
      ? 'var(--success)'
      : result.bmiCategory.tone === 'amber'
        ? 'var(--amber)'
        : result.bmiCategory.tone === 'sky'
          ? 'var(--accent)'
          : 'var(--coral)';

  return (
    <div className="animate-tab-enter">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-12 lg:gap-6">
        {/* คอลัมน์ซ้าย: ฟอร์มข้อมูลร่างกาย กิจกรรม และเป้าหมาย */}
        <div className="space-y-5 md:col-span-7">
          {/* การ์ด 1: ข้อมูลร่างกาย */}
          <section className="botanical-card rounded-3xl p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h1 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  1. ข้อมูลร่างกายของคุณ
                </h1>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                  ปรับค่าแล้วเป้าหมายโปรตีนจะคำนวณให้อัตโนมัติทันที
                </p>
            </div>
            {profile.age >= 60 && (
              <span
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
              >
                วัย 60+ ปี
              </span>
            )}
          </div>

          {/* เลือกเพศ */}
          <div className="mb-5 grid grid-cols-2 gap-3" role="group" aria-label="เลือกเพศ">
            {(
              [
                { value: 'male', label: 'ผู้ชาย' },
                { value: 'female', label: 'ผู้หญิง' },
              ] as const
            ).map((item) => {
              const active = profile.sex === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateProfile({ sex: item.value })}
                  className="flex min-h-[52px] items-center justify-center rounded-2xl border text-base font-semibold transition-all"
                  style={{
                    backgroundColor: active ? 'var(--accent)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                    color: active ? 'var(--accent-on)' : 'var(--text-secondary)',
                  }}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {/* ภาวะเฉพาะเพศหญิง */}
          {profile.sex === 'female' && (
            <div
              className="mb-5 rounded-2xl border p-3.5"
              style={{
                backgroundColor: 'var(--accent-soft)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <div className="mb-2 text-xs font-semibold" style={{ color: 'var(--accent-text)' }}>
                ภาวะเฉพาะสำหรับผู้หญิง (อ้างอิง Thai DRI 2020)
              </div>
              <div className="grid grid-cols-3 gap-2">
                {FEMALE_STATE_OPTIONS.map((opt) => {
                  const active = profile.femaleState === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ femaleState: opt.value })}
                      className="flex min-h-[44px] flex-col items-center justify-center rounded-xl border px-2 py-1.5 text-xs font-semibold transition-colors sm:text-sm"
                      style={{
                        backgroundColor: active ? 'var(--accent)' : 'var(--bg-surface)',
                        borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                        color: active ? 'var(--accent-on)' : 'var(--text-primary)',
                      }}
                    >
                      <span>{opt.label}</span>
                      {opt.badge && <span className="text-[11px] opacity-90">{opt.badge}</span>}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Stepper + Slider */}
          <div className="space-y-5">
            <NumberStepperField
              id="weight-input"
              label="น้ำหนัก"
              unit="กก."
              value={profile.weight}
              min={25}
              max={250}
              sliderMin={30}
              sliderMax={160}
              step={0.5}
              onChange={(weight) => onUpdateProfile({ weight })}
            />
            <NumberStepperField
              id="height-input"
              label="ส่วนสูง"
              unit="ซม."
              value={profile.height}
              min={120}
              max={230}
              sliderMin={130}
              sliderMax={210}
              step={1}
              onChange={(height) => onUpdateProfile({ height })}
            />
            <NumberStepperField
              id="age-input"
              label="อายุ"
              unit="ปี"
              value={profile.age}
              min={13}
              max={100}
              sliderMin={15}
              sliderMax={85}
              step={1}
              onChange={(age) => onUpdateProfile({ age })}
            />
          </div>

          {/* ช่อง % ไขมัน + Accordion US Navy */}
          <div
            className="mt-6 space-y-3 rounded-2xl border p-4"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <label
                  htmlFor="bodyfat-input"
                  className="text-sm font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  เปอร์เซ็นต์ไขมันในร่างกาย (ไม่บังคับ)
                </label>
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  หากกรอก ระบบจะใช้สูตรมวลไร้ไขมัน (LBM) ที่แม่นยำขึ้น
                </p>
              </div>
              <div className="flex items-center gap-2">
                <input
                  id="bodyfat-input"
                  type="number"
                  inputMode="decimal"
                  min={3}
                  max={60}
                  step={0.1}
                  placeholder="เช่น 18"
                  value={bodyFatFocused ? bodyFatDraft : profile.bodyFat === '' ? '' : String(profile.bodyFat)}
                  onFocus={() => {
                    setBodyFatFocused(true);
                    setBodyFatDraft(profile.bodyFat === '' ? '' : String(profile.bodyFat));
                  }}
                  onChange={(event) => {
                    const raw = event.target.value;
                    setBodyFatDraft(raw);
                    if (raw.trim() === '') {
                      onUpdateProfile({ bodyFat: '' });
                      return;
                    }
                    const num = Number(raw);
                    if (Number.isFinite(num) && num >= 3 && num <= 60) {
                      onUpdateProfile({ bodyFat: num });
                    }
                  }}
                  onBlur={(event) => {
                    setBodyFatFocused(false);
                    const raw = event.target.value.trim();
                    if (!raw) {
                      onUpdateProfile({ bodyFat: '' });
                      setBodyFatDraft('');
                      return;
                    }
                    const num = Number(raw);
                    if (Number.isFinite(num) && num >= 3 && num <= 60) {
                      onUpdateProfile({ bodyFat: num });
                      setBodyFatDraft(String(num));
                    } else {
                      onUpdateProfile({ bodyFat: '' });
                      setBodyFatDraft('');
                    }
                  }}
                  className="min-h-[44px] w-24 rounded-xl border px-3 py-2 text-center font-semibold outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    color: 'var(--text-primary)',
                  }}
                />
                <span className="text-sm font-medium" style={{ color: 'var(--text-muted)' }}>
                  %
                </span>
                {profile.bodyFat !== '' && (
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ bodyFat: '' })}
                    className="touch-target rounded-xl border px-3 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    ล้าง
                  </button>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => setNavyOpen((prev) => !prev)}
              aria-expanded={navyOpen}
              className="flex w-full min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-left text-sm font-medium transition-colors"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--accent-text)',
              }}
            >
              <span className="inline-flex items-center gap-2">
                <Ruler className="h-4 w-4 shrink-0" aria-hidden="true" />
                ไม่รู้ % ไขมัน? ประเมินด้วยสายวัด (สูตร US Navy)
              </span>
              {navyOpen ? (
                <ChevronUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ChevronDown className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
            </button>

            {navyOpen && (
              <div
                className="space-y-3 rounded-xl border p-3.5"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                }}
              >
                <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  วัดสัดส่วนเป็นเซนติเมตร (ซม.) ระบบจะใช้ส่วนสูง {profile.height} ซม. ร่วมคำนวณ
                </p>

                <div
                  className={`grid gap-3 ${profile.sex === 'female' ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'}`}
                >
                  <label className="space-y-1 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    <span>รอบคอ (ซม.)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="เช่น 38"
                      value={neckDraft}
                      onChange={(event) => {
                        const raw = event.target.value;
                        setNeckDraft(raw);
                        if (raw === '' || Number(raw) >= 20) {
                          onUpdateProfile({
                            navyMeasurements: {
                              ...navyMeasurements,
                              neckCm: raw === '' ? '' : Number(raw),
                            },
                          });
                        }
                      }}
                      className="w-full rounded-xl border px-3 py-2 font-semibold outline-none tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>

                  <label className="space-y-1 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    <span>รอบเอว (ซม.)</span>
                    <input
                      type="number"
                      inputMode="decimal"
                      placeholder="เช่น 84"
                      value={waistDraft}
                      onChange={(event) => {
                        const raw = event.target.value;
                        setWaistDraft(raw);
                        if (raw === '' || Number(raw) >= 40) {
                          onUpdateProfile({
                            navyMeasurements: {
                              ...navyMeasurements,
                              waistCm: raw === '' ? '' : Number(raw),
                            },
                          });
                        }
                      }}
                      className="w-full rounded-xl border px-3 py-2 font-semibold outline-none tabular-nums"
                      style={{
                        backgroundColor: 'var(--bg-subtle)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--text-primary)',
                      }}
                    />
                  </label>

                  {profile.sex === 'female' && (
                    <label className="space-y-1 text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                      <span>รอบสะโพก (ซม.)</span>
                      <input
                        type="number"
                        inputMode="decimal"
                        placeholder="เช่น 96"
                        value={hipDraft}
                        onChange={(event) => {
                          const raw = event.target.value;
                          setHipDraft(raw);
                          if (raw === '' || Number(raw) >= 50) {
                            onUpdateProfile({
                              navyMeasurements: {
                                ...navyMeasurements,
                                hipCm: raw === '' ? '' : Number(raw),
                              },
                            });
                          }
                        }}
                        className="w-full rounded-xl border px-3 py-2 font-semibold outline-none tabular-nums"
                        style={{
                          backgroundColor: 'var(--bg-subtle)',
                          borderColor: 'var(--border-strong)',
                          color: 'var(--text-primary)',
                        }}
                      />
                    </label>
                  )}
                </div>

                {hasNavyInput && (
                  <div
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-sm"
                    style={{
                      backgroundColor: navyResult.isValid
                        ? 'var(--success-soft)'
                        : 'var(--amber-soft)',
                      color: navyResult.isValid ? 'var(--success)' : 'var(--amber)',
                    }}
                  >
                    <div>
                      {navyResult.isValid && navyResult.bodyFatPct !== null ? (
                        <span>
                          ประเมินได้ <strong className="tabular-nums">{navyResult.bodyFatPct}%</strong>{' '}
                          ({navyResult.categoryLabel})
                        </span>
                      ) : (
                        <span>{navyResult.errorMessage}</span>
                      )}
                    </div>
                    {navyResult.isValid && navyResult.bodyFatPct !== null && (
                      <button
                        type="button"
                        onClick={() => {
                          onUpdateProfile({ bodyFat: navyResult.bodyFatPct ?? '' });
                          onNotify(`นำค่า % ไขมัน ${navyResult.bodyFatPct}% ไปใช้แล้ว`, 'success');
                        }}
                        className="botanical-btn-primary rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                      >
                        นำค่านี้ไปใช้
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </section>

        {/* การ์ด 2: ระดับกิจกรรม */}
        <section className="botanical-card rounded-3xl p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            2. ระดับการออกกำลังกาย
          </h2>
          <div className="space-y-2" role="group" aria-label="ระดับการออกกำลังกาย">
            {ACTIVITY_OPTIONS.map((item) => {
              const active = profile.activity === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateProfile({ activity: item.value })}
                  className="flex w-full min-h-[52px] items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <div>
                    <div
                      className="text-sm font-semibold"
                      style={{ color: active ? 'var(--accent-text)' : 'var(--text-primary)' }}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {item.desc}
                    </div>
                  </div>
                  <span
                    className="h-4 w-4 shrink-0 rounded-full border-2"
                    style={{
                      borderColor: active ? 'var(--accent)' : 'var(--border-strong)',
                      backgroundColor: active ? 'var(--accent)' : 'transparent',
                    }}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* การ์ด 3: เป้าหมายหลัก */}
        <section className="botanical-card rounded-3xl p-5 sm:p-6">
          <h2 className="mb-3 text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            3. เป้าหมายหลักของคุณ
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3" role="group" aria-label="เป้าหมายหลัก">
            {GOAL_OPTIONS.map((item) => {
              const active = profile.goal === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onUpdateProfile({ goal: item.value })}
                  className="flex min-h-[68px] flex-col items-start justify-center rounded-2xl border p-3.5 text-left transition-colors"
                  style={{
                    backgroundColor: active ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                    borderColor: active ? 'var(--accent)' : 'var(--border-subtle)',
                  }}
                >
                  <span
                    className="text-sm font-bold"
                    style={{ color: active ? 'var(--accent-text)' : 'var(--text-primary)' }}
                  >
                    {item.label}
                  </span>
                  <span className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                    {item.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* คอลัมน์ขวา: Sticky Hero Result Card + การ์ดเสริม */}
      <div className="space-y-5 md:col-span-5">
        <div className="space-y-5 md:sticky md:top-20">
          {/* Hero Result Card */}
          <section
            ref={resultCardRef}
            id="calc-result-card"
            className="botanical-hero rounded-3xl p-6"
            style={{ scrollMarginTop: 'calc(var(--header-offset) + 12px)' }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium">
              <span className="rounded-full bg-white/18 px-3 py-1 backdrop-blur-xs">
                {profile.sex === 'male' ? 'ผู้ชาย' : 'ผู้หญิง'} · อายุ {result.age} ปี
              </span>
              <span className="rounded-full bg-white/18 px-3 py-1 backdrop-blur-xs">
                สูตร: {result.methodLabel}
              </span>
            </div>

            <div className="mt-5 text-center">
              <div className="text-sm font-medium text-white/85">เป้าหมายโปรตีนที่แนะนำต่อวัน</div>
              <div className="mt-1 flex items-baseline justify-center gap-2">
                <span
                  className="text-6xl font-bold leading-none tracking-tight tabular-nums"
                  data-testid="protein-target-value"
                >
                  {result.targetRounded}
                </span>
                <span className="text-lg font-medium text-white/90">กรัม/วัน</span>
              </div>
              <p className="mt-2 text-sm text-white/85 tabular-nums">
                ช่วงเหมาะสม {result.minRounded} – {result.maxRounded} ก./วัน
              </p>
            </div>

            {/* Range Gauge */}
            <div className="mt-5">
              <div className="relative h-2.5 w-full rounded-full bg-white/25">
                <div
                  className="absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
                  style={{ left: `${markerPct}%`, backgroundColor: 'var(--coral)' }}
                />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-white/80 tabular-nums">
                <span>{result.minRounded} ก.</span>
                <span>เป้าหมาย {result.targetRounded} ก.</span>
                <span>{result.maxRounded} ก.</span>
              </div>
            </div>

            {/* แบ่งมื้อ 2–5 มื้อ */}
            <div className="mt-5 rounded-2xl bg-white/14 p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-white/90">แบ่งทานกี่มื้อต่อวัน?</span>
                <span className="font-bold text-white tabular-nums">
                  ~{result.perMeal} ก./มื้อ
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="จำนวนมื้อต่อวัน">
                {MEAL_COUNTS.map((count) => {
                  const active = profile.meals === count;
                  return (
                    <button
                      key={count}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onUpdateProfile({ meals: count })}
                      className="min-h-[44px] rounded-xl text-xs font-bold transition-colors tabular-nums"
                      style={{
                        backgroundColor: active ? '#ffffff' : 'rgba(0,0,0,0.22)',
                        color: active ? 'var(--accent-grad-to)' : '#ffffff',
                      }}
                    >
                      {count} มื้อ
                    </button>
                  );
                })}
              </div>
              <div className="mt-1.5 text-center text-[11px] text-white/80 tabular-nums">
                ช่วงต่อมื้อ {result.perMealMin} – {result.perMealMax} ก.
              </div>
            </div>

            {/* CTA buttons */}
            <div className="mt-5 flex flex-col gap-2.5 sm:flex-row md:flex-col xl:flex-row">
              <button
                type="button"
                onClick={onGoToTracker}
                className="flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-white px-4 text-sm font-bold transition-transform active:scale-98"
                style={{ color: 'var(--accent-grad-to)' }}
              >
                เริ่มบันทึกวันนี้
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => void handleCopySummary()}
                className="flex min-h-[46px] items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl border border-white/35 bg-white/12 px-4 text-sm font-semibold text-white transition-colors hover:bg-white/20"
              >
                <Copy className="h-4 w-4 shrink-0" aria-hidden="true" />
                คัดลอกสรุป
              </button>
            </div>
          </section>

          {/* รายละเอียดสูตร 2x2 */}
          <section className="botanical-card rounded-3xl p-5">
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  ค่า BMI (เกณฑ์เอเชีย)
                </div>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="text-lg font-bold tabular-nums">{result.bmi.toFixed(1)}</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      color: bmiToneColor,
                    }}
                  >
                    {result.bmiCategory.text}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  น้ำหนักอ้างอิงที่ใช้
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  {result.refWeight.toFixed(1)} กก.
                </div>
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  ตัวคูณโปรตีน
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  {result.targetMult.toFixed(2)}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    {result.multUnit}
                  </span>
                </div>
              </div>

              <div className="rounded-2xl p-3" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  พลังงานจากโปรตีน
                </div>
                <div className="mt-1 text-lg font-bold tabular-nums">
                  {result.proteinCalories.toLocaleString('en-US')}{' '}
                  <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                    kcal
                  </span>
                </div>
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {result.formulaNote}
            </p>

            {result.adjustments.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {result.adjustments.map((adj) => (
                  <span
                    key={adj}
                    className="rounded-full px-2.5 py-1 text-xs font-medium"
                    style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-text)' }}
                  >
                    {adj}
                  </span>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={onResetProfile}
              className="mt-4 inline-flex min-h-[44px] items-center gap-1.5 text-xs font-semibold transition-opacity hover:opacity-80"
              style={{ color: 'var(--text-muted)' }}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              รีเซ็ตค่าเริ่มต้น
            </button>
          </section>

          {/* การ์ดเสริม: BMR / TDEE / น้ำดื่ม / สัดส่วนมาโคร */}
          <section className="botanical-card rounded-3xl p-5">
            <h2 className="mb-3 text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              ข้อมูลสุขภาพเสริม (ค่าประมาณการ)
            </h2>
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-2xl p-2.5" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="inline-flex items-center justify-center gap-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Activity className="h-3 w-3" aria-hidden="true" /> BMR
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {macros.bmr.toLocaleString('en-US')}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  kcal/วัน
                </div>
              </div>
              <div className="rounded-2xl p-2.5" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="inline-flex items-center gap-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Flame className="h-3 w-3" aria-hidden="true" /> TDEE
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {macros.tdee.toLocaleString('en-US')}
                </div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  kcal/วัน
                </div>
              </div>
              <div className="rounded-2xl p-2.5" style={{ backgroundColor: 'var(--bg-subtle)' }}>
                <div className="inline-flex items-center gap-0.5 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  <Droplets className="h-3 w-3" aria-hidden="true" /> น้ำดื่ม
                </div>
                <div className="mt-0.5 text-sm font-bold tabular-nums">
                  {water.liters.toFixed(1)} ลิตร
                </div>
                <div className="text-[10px] tabular-nums" style={{ color: 'var(--text-muted)' }}>
                  ~{water.glasses250ml} แก้ว
                </div>
              </div>
            </div>

            <div className="mt-4">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span style={{ color: 'var(--text-secondary)' }}>สัดส่วนสารอาหารหลักแนะนำ</span>
                <span className="font-semibold tabular-nums" style={{ color: 'var(--text-primary)' }}>
                  ~{macros.targetCalories.toLocaleString('en-US')} kcal
                </span>
              </div>
              <div className="flex h-3 w-full overflow-hidden rounded-full" style={{ backgroundColor: 'var(--bg-muted)' }}>
                <div
                  style={{ width: `${macros.proteinPct}%`, backgroundColor: 'var(--accent)' }}
                  title={`โปรตีน ${macros.proteinPct}%`}
                />
                <div
                  style={{ width: `${macros.carbPct}%`, backgroundColor: 'var(--coral)', opacity: 0.72 }}
                  title={`คาร์โบไฮเดรต ${macros.carbPct}%`}
                />
                <div
                  style={{ width: `${macros.fatPct}%`, backgroundColor: 'var(--amber)', opacity: 0.65 }}
                  title={`ไขมัน ${macros.fatPct}%`}
                />
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2 text-[11px] tabular-nums">
                <div style={{ color: 'var(--accent-text)' }}>
                  โปรตีน <strong>{macros.proteinG}ก.</strong> ({macros.proteinPct}%)
                </div>
                <div className="text-center" style={{ color: 'var(--coral-text)' }}>
                  คาร์บ <strong>{macros.carbG}ก.</strong> ({macros.carbPct}%)
                </div>
                <div className="text-right" style={{ color: 'var(--amber)' }}>
                  ไขมัน <strong>{macros.fatG}ก.</strong> ({macros.fatPct}%)
                </div>
              </div>
            </div>

            {macros.calorieNote && (
              <p
                className="mt-3 rounded-xl px-3 py-2 text-xs leading-relaxed"
                style={{ backgroundColor: 'var(--amber-soft)', color: 'var(--amber)' }}
              >
                {macros.calorieNote}
              </p>
            )}
          </section>
        </div>
      </div>
      </div>

      {/* Floating Summary Pill เหนือแถบนำทางล่างบนมือถือ — แสดงเฉพาะตอนปรับฟอร์ม และซ่อนอัตโนมัติเมื่อถึงส่วนผลลัพธ์ */}
      {showFloatingSummary &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="pointer-events-none fixed inset-x-4 z-20 flex justify-center md:hidden"
            style={{ bottom: 'calc(var(--bottom-nav-height) + var(--safe-bottom) + 10px)' }}
          >
            <div
              className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border px-4 py-2.5 shadow-lg backdrop-blur-md animate-modal-enter"
              style={{
                backgroundColor: 'color-mix(in srgb, var(--bg-surface) 96%, transparent)',
                borderColor: 'var(--border-strong)',
              }}
            >
              <div className="min-w-0">
                <div className="truncate text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  เป้าหมายวันนี้ · {result.methodLabel}
                </div>
                <div className="flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-lg font-bold" style={{ color: 'var(--accent-text)' }}>
                    {result.targetRounded} ก./วัน
                  </span>
                  <span className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                    (~{result.perMeal} ก./มื้อ)
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  resultCardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-xl px-3.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--accent)', color: 'var(--accent-on)' }}
              >
                ดูสรุป
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
