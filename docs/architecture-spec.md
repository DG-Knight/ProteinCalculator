# สถาปัตยกรรมและสัญญาไฟล์ (Architecture Specification) — ProteinCalculator PWA v2.0.0

- **ผู้จัดทำ:** คิน (Principal Software Architect & Tech Lead)
- **วันที่:** 2026-12-20
- **เวอร์ชันเป้าหมาย:** `2.0.0` (อัปเกรดจากต้นแบบไฟล์เดี่ยว `1.0.0`)
- **ฐานโปรเจกต์:** `D:\Project-tool\protein-calculator-pwa\ProteinCalculator`
- **Repository:** `https://github.com/DG-Knight/ProteinCalculator.git` (สาขา `main`)
- **สภาพแวดล้อมพัฒนา:** Node `v24.14.0`, npm `11.9.0`
- **สถานะ:** Draft พร้อมส่งต่อให้ Wave 2 (นนท์ / เมย์ / ธีร์) หลังเฟียตั้งค่า root scaffold

> [!NOTE]
> เอกสารฉบับนี้จัดทำในรอบ Wave 1 (Read-only โค้ดเดิม) ไม่มีการแก้ไขไฟล์โค้ดหรือสร้าง `package.json` ใดๆ และอ้างอิงจากโค้ดจริงใน `index.html`, `manifest.json`, `sw.js`, `README.txt`, `icons/*.png`, `docs/Requirement.md`, และ `docs/STATE.md`

---

## 1. ภาพรวมสถาปัตยกรรม (Architecture Overview)

ระบบออกแบบเป็น **Client-side Only, Local-First Production PWA** ไม่ต้องมี Backend หรือฐานข้อมูลบนคลาวด์ โฮสต์ฟรีได้ถาวรบน GitHub Pages, Vercel และ Netlify พร้อมทำงานออฟไลน์ 100%

```mermaid
flowchart TD
    subgraph UI["Presentation & PWA Shell (เมย์)"]
        App["App.tsx (Hash Nav: #calculator | #tracker | #meals | #profile)"]
        Hooks["Hooks: useAppStore, usePwaInstall, usePwaUpdate"]
        Features["Features: Calculator, Tracker, Meals, Profile"]
        Components["Shared UI: ProgressRing, WeeklyBarChart, Modal, Toast, ErrorBoundary"]
        App --> Hooks
        App --> Features
        Features --> Components
    end

    subgraph Domain["Core Domain & Data Layer (นนท์)"]
        Types["src/domain/types.ts (Single Source of Truth)"]
        Engine["src/domain/proteinEngine.ts (Pure Functions)"]
        Dates["src/domain/dateUtils.ts (UTC+7 Safe Local Dates)"]
        Foods["src/data/thaiFoods.ts (50+ Thai Foods + Meal Templates)"]
        Storage["src/services/storage.ts (Schema v2 + Migration + Backup)"]
    end

    subgraph Platform["PWA Assets, Build & Deploy (ธีร์)"]
        Icons["public/icons/* (any + maskable 80% + apple-touch + favicon.svg)"]
        SW["Workbox Service Worker (dist/sw.js + registerType: prompt)"]
        Manifest["manifest.webmanifest (relative ./ paths)"]
        Hosts["GitHub Pages | Vercel | Netlify Configs"]
    end

    Hooks --> Engine
    Hooks --> Storage
    Hooks --> Dates
    Features --> Foods
    Features --> Types
    Engine --> Types
    Storage --> Types
    Storage --> Dates
    Foods --> Types
    SW --> App
    Manifest --> Icons
    Hosts --> SW
```

### หลักการออกแบบสำคัญ (Core Architectural Decisions)
1. **Local-First & Zero Network Dependency:** ทุกไฟล์ CSS, JS, Icons, ข้อมูลอาหารไทย ถูก bundle เข้า `dist/` และ precache ด้วย Workbox ทั้งหมด ไม่มีการเรียก Tailwind CDN หรือ Google Fonts CDN
2. **Dual-Hosting Path Portability (`base: './'`):** ใช้ relative path ทั้งใน Vite, `manifest.webmanifest`, `sw.js` และ **Hash/State Navigation** (`#calculator`, `#tracker`, `#meals`, `#profile`) แทน nested path routing (`/tracker/today`) เพื่อให้รันได้เหมือนกัน 100% ทั้งบน subpath `/ProteinCalculator/` (GitHub Pages) และ root `/` (Vercel / Netlify)
3. **Strict Pure Domain Isolation:** สูตรคำนวณทั้งหมดอยู่ใน `src/domain/` เป็น pure functions ที่ไม่แตะ DOM หรือ `localStorage` ทำให้ทดสอบ Unit Test ได้ครบ 100% และนำกลับมาใช้ซ้ำได้ง่าย
4. **Backward Compatibility:** อ่านและ migrate ข้อมูลเดิมจาก `localStorage` key `smart_protein_calc_v1` โดยไม่ลบคีย์เดิม เพื่อรองรับการย้อนกลับได้อย่างปลอดภัย
5. **Safe Update Flow:** ใช้ `registerType: 'prompt'` ให้ผู้ใช้กดอัปเดตเวอร์ชันใหม่เองผ่าน Banner แทนการบังคับ `skipWaiting()` กลางคันซึ่งอาจทำให้ไฟล์ JS chunk เก่าพัง

---

## 2. การตรวจสอบสูตรและข้อมูลเดิม (Legacy v1.0.0 Audit)

อ้างอิงจาก `index.html` บรรทัดที่ `488–760` และ `827–864`:

### 2.1 ค่าเริ่มต้นและ `localStorage` เดิม
- **Storage Key:** `smart_protein_calc_v1`
- **ค่าเริ่มต้น (`DEFAULTS`):**
  - `sex`: `'male'` (`'male' | 'female'`)
  - `weight`: `68` กก. (clamp ช่วง `25..250`, slider `30..160`, step `0.5`)
  - `height`: `172` ซม. (clamp ช่วง `120..230`, slider `130..210`, step `1`)
  - `age`: `30` ปี (clamp ช่วง `13..100`, slider `15..85`, step `1`)
  - `bodyFat`: `''` (ค่าที่ใช้ได้จริงต้องเป็นตัวเลขในช่วง `3..60`)
  - `activity`: `'moderate'` (`'sedentary' | 'light' | 'moderate' | 'active' | 'athlete'`)
  - `goal`: `'maintain'` (`'lose' | 'maintain' | 'gain'`)
  - `femaleState`: `'none'` (`'none' | 'pregnant' | 'breastfeeding'`; บังคับ `'none'` เมื่อ `sex === 'male'`)
  - `meals`: `3` (เดิมมีปุ่ม `2 | 3 | 4` → v2.0 ขยายเป็น `2 | 3 | 4 | 5`)
  - `theme`: `'light'` (`'light' | 'dark'`; v2.0 ขยายเป็น `'light' | 'dark' | 'system'`)

### 2.2 เกณฑ์ BMI เอเชีย/ไทย (`getBmiCategory`)
คำนวณ `bmi = weight / ((height / 100) ** 2)` **เปรียบเทียบจากค่า float ดิบ** (ห้ามปัดเศษก่อนเปรียบเทียบ เพื่อให้ตรงกับค่าเดิม เช่น `68 / 1.72² = 22.985 → สมส่วน` แม้แสดงผล `23.0`)

| ช่วง BMI (float ดิบ) | ข้อความภาษาไทย | หมายเหตุสี UI |
|---|---|---|
| `< 18.5` | `น้ำหนักน้อย` | sky |
| `18.5 – < 23.0` | `สมส่วน` | emerald |
| `23.0 – < 25.0` | `ท้วมเล็กน้อย` | amber |
| `25.0 – < 30.0` | `น้ำหนักเกิน` | orange |
| `>= 30.0` | `อ้วน` | rose |

### 2.3 ลำดับโหมดและตารางตัวคูณ Smart Hybrid (Parity 100%)

1. **โหมด 1 — `lbm` (`มวลไร้ไขมัน (LBM)`):** เมื่อมีค่า `bodyFat` ถูกต้อง (`3 <= bf <= 60`)
   - `refWeight = weight * (1 - bf / 100)`
   - `multUnit = 'ก./กก. LBM'`
   - `lbmBase`: `sedentary: 1.15`, `light: 1.45`, `moderate: 1.75`, `active: 2.05`, `athlete: 2.35`
   - `lbmGoalMod`: `lose: +0.25`, `maintain: 0`, `gain: +0.20`
   - วัย `age >= 60`: `targetMult = clamp(targetMult + 0.15, 1.45, 2.60)` + badge `'วัย 60+ ปี (+รักษากล้ามเนื้อ)'`
   - `minMult = Math.max(1.0, targetMult - 0.15)`, `maxMult = targetMult + 0.20`

2. **โหมด 2 — `adjusted` (`น้ำหนักปรับค่าตาม BMI`):** เมื่อไม่มี `bodyFat` ที่ถูกต้อง และ `bmi >= 25.0`
   - `idealBmi = sex === 'male' ? 22.5 : 21.0`
   - `ibw = idealBmi * heightM * heightM`
   - `refWeight = ibw + 0.4 * (weight - ibw)`

3. **โหมด 3 — `actual` (`น้ำหนักตัวจริง`):** เมื่อไม่มี `bodyFat` ที่ถูกต้อง และ `bmi < 25.0`
   - `refWeight = weight`

ตารางตัวคูณร่วมสำหรับโหมด 2 และ 3 (`multUnit = 'ก./กก.'`):

| ระดับกิจกรรม | ชาย (`baseTable`) | หญิง (`baseTable`) |
|---|---|---|
| `sedentary` | `0.85` | `0.80` |
| `light` | `1.15` | `1.10` |
| `moderate` | `1.45` | `1.35` |
| `active` | `1.75` | `1.65` |
| `athlete` | `2.00` | `1.85` |

- `goalMod`: `lose: +0.25`, `maintain: 0`, `gain: +0.20`
- วัย `age >= 60`: `targetMult = clamp(targetMult + 0.15, 1.10, 2.20)` + badge `'วัย 60+ ปี (+รักษากล้ามเนื้อ)'`
- `minMult = Math.max(0.80, targetMult - 0.15)`, `maxMult = targetMult + 0.15`

4. **การปรับเฉพาะเพศหญิง (บวกหลังคูณ `refWeight * mult`):**
   - `pregnant`: `+15` กรัม/วัน (บวกทั้ง `targetG`, `minG`, `maxG`) + badge `'ตั้งครรภ์ (+15 ก./วัน)'`
   - `breastfeeding`: `+25` กรัม/วัน (บวกทั้ง `targetG`, `minG`, `maxG`) + badge `'ให้นมบุตร (+25 ก./วัน)'`

5. **การปัดเศษและค่าต่อเนื่อง:**
   - `targetRounded = Math.round(targetG)`
   - `minRounded = Math.round(minG)`
   - `maxRounded = Math.round(maxG)`
   - `perMeal = Math.round(targetRounded / meals)`
   - `perMealMin = Math.round(minRounded / meals)`
   - `perMealMax = Math.round(maxRounded / meals)`
   - `calories = targetRounded * 4`

### 2.4 Golden Reference Vector (ใช้ยืนยันใน Unit Test)
- ค่าเริ่มต้น (ชาย, `68` กก., `172` ซม., อายุ `30`, ไม่ระบุ BF%, `moderate`, `maintain`, `3` มื้อ):
  - `bmi = 22.985...` (แสดง `23.0`, สถานะ `สมส่วน`), `method = 'actual'`, `refWeight = 68.0`, `targetMult = 1.45`
  - `targetRounded = 99`, `minRounded = 88`, `maxRounded = 109`
  - `perMeal = 33`, `perMealMin = 29`, `perMealMax = 36`, `calories = 396`

### 2.5 ข้อบกพร่องในต้นแบบ v1.0.0 ที่ต้องแก้ใน v2.0.0
1. `index.html:16` ใช้ `https://cdn.tailwindcss.com/3.4.17` → **พังทันทีเมื่อออฟไลน์**
2. `manifest.json:17,23` รวม `"purpose": "any maskable"` ในไฟล์เดียว → ไอคอนโดนตัดขอบบน Android Launcher
3. `manifest.json` ขาด `id`, `categories`, `shortcuts` และ `start_url` ใช้ `./index.html` แทน `./`
4. `index.html:5` ขาด `viewport-fit=cover` และไม่มี CSS `env(safe-area-inset-*)` → ชน notch/Dynamic Island/Home Indicator บน iPhone
5. `index.html:1072-1096` มีโค้ดสร้าง fallback blob manifest ที่ระบุ `type: 'image/jpeg'` ผิดพลาดสำหรับไฟล์ PNG → ลบทิ้งและใช้ `manifest.webmanifest` จริง
6. `sw.js` ใช้ `skipWaiting()` + `clients.claim()` ทันทีและ cache ทุก GET request โดยไม่แยกเวอร์ชัน/ประเภท → เสี่ยงหน้าแอปพังระหว่างอัปเดตเวอร์ชันใหม่ และไม่มี Offline Update Prompt

---

## 3. Tech Stack และกลยุทธ์ออฟไลน์

| หมวด | เทคโนโลยี | เหตุผล / หมายเหตุ |
|---|---|---|
| Build Tool | **Vite** (latest stable ที่เข้ากันได้กับ Node 24) | เร็วมาก, รองรับ `base: './'`, tree-shaking ดี |
| UI Library | **React 19 + TypeScript (strict)** | Component-based, Type safety สูง, ดูแลง่าย |
| Styling | **Tailwind CSS (compiled local)** | ยกเลิก CDN ทั้งหมด, CSS bundle เบา (~10–25 KB gzip) |
| PWA / SW | **`vite-plugin-pwa` (Workbox)** | Precache ครบอัตโนมัติ + `registerType: 'prompt'` + `manifest.webmanifest` |
| Icons (UI) | **`lucide-react`** | Tree-shakable SVG icons คมชัดทุกระดับ DPI ออฟไลน์ 100% |
| Testing | **Vitest + `@testing-library/react` + `@testing-library/jest-dom` + `jsdom`** | เร็ว รันใน Node 24 ได้ตรง |
| Fonts | **Self-hosted subset หรือ System Thai Font Stack** | **ห้ามใช้ Google Fonts CDN** แนะนำยึดตามผล `docs/ux-ui-research.md`: หากต้องการฟอนต์ไทยเฉพาะเจาะจง ให้ใช้ `@fontsource/ibm-plex-sans-thai` หรือ `@fontsource/noto-sans-thai` (weights 400/500/600/700) เพื่อให้ Workbox precache woff2 ได้ในโปรเจกต์ หรือใช้ system stack เพื่อขนาด bundle เบาที่สุด |

### นโยบาย Content Security Policy (CSP)
ไม่ใช้ inline `<script>` ใน `index.html` (apply theme ผ่าน helper ใน `src/main.tsx` ก่อน `createRoot().render()`) เพื่อให้ CSP เข้มงวดได้จริง:
```text
default-src 'self';
script-src 'self';
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob:;
font-src 'self' data:;
connect-src 'self';
manifest-src 'self';
worker-src 'self';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
```
*(หมายเหตุ: `style-src 'unsafe-inline'` เผื่อสำหรับ inline style attribute ของ Progress Ring / Chart bar width ที่คำนวณแบบไดนามิก และ `img-src blob:` เผื่อสำหรับอนาคตหากมีการสร้างรูปแชร์ canvas)*

---

## 4. โครงสร้างโปรเจกต์และตารางแบ่งสิทธิ์ไฟล์ (File Ownership Matrix)

เพื่อให้ Wave 2 ทำงานขนานกันได้โดย **ไม่ชนไฟล์กันเด็ดขาด**:

### 4.1 Root Scaffold (ตั้งค่าครั้งเดียวโดยเฟียก่อนเริ่ม Wave 2)
- `package.json`, `package-lock.json`
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`
- `vite.config.ts`
- `index.html` (Meta tags ครบ Android/iOS, `viewport-fit=cover`, ไม่มี CDN, ไม่มี inline script)
- `src/main.tsx` (Apply saved theme + `data-sex` แบบ synchronous แล้ว mount `<App />`)
- `src/vite-env.d.ts` (`/// <reference types="vite/client" />` และ `/// <reference types="vite-plugin-pwa/client" />`)
- `src/test/setup.ts` (ตั้งค่า `@testing-library/jest-dom` และ mock `matchMedia`)
- *(หมายเหตุ: เมื่อ build ผ่านแล้ว ให้ย้าย/ลบไฟล์ v1 ที่ root ได้แก่ `manifest.json`, `sw.js`, `icons/` เดิม เพื่อไม่ให้สับสนกับ `public/icons/` และไฟล์ที่ Vite build ออกใน `dist/`)*

### 4.2 ตารางแบ่งงานชัดเจน (ห้ามแก้ไฟล์นอกขอบเขตตัวเอง)

| ผู้รับผิดชอบ | ไฟล์และโฟลเดอร์ที่รับผิดชอบ | สิ่งที่ห้ามแตะ |
|---|---|---|
| **นนท์** (Core Domain & Data) | `src/domain/types.ts`<br>`src/domain/dateUtils.ts` + `.test.ts`<br>`src/domain/proteinEngine.ts` + `.test.ts`<br>`src/data/thaiFoods.ts` + `.test.ts`<br>`src/services/storage.ts` + `.test.ts` | `src/App.tsx`, `src/hooks/*`, `src/components/*`, `src/features/*`, `src/index.css`, `public/*`, deploy configs |
| **เมย์** (UI/UX & PWA Shell) | `src/index.css`<br>`src/App.tsx` + `src/App.test.tsx`<br>`src/hooks/useAppStore.ts`<br>`src/hooks/usePwaInstall.ts`<br>`src/hooks/usePwaUpdate.ts`<br>`src/components/*`<br>`src/features/calculator/*`<br>`src/features/tracker/*`<br>`src/features/meals/*`<br>`src/features/profile/*`<br>`src/features/**/*.test.tsx` | `src/domain/*`, `src/data/*`, `src/services/*`, `public/icons/*`, deploy configs |
| **ธีร์** (PWA Assets & Deploy) | `public/icons/icon-192.png`<br>`public/icons/icon-512.png`<br>`public/icons/icon-maskable-192.png`<br>`public/icons/icon-maskable-512.png`<br>`public/icons/apple-touch-icon.png`<br>`public/icons/favicon.svg`<br>`.github/workflows/deploy-pages.yml`<br>`vercel.json`<br>`netlify.toml` | `src/domain/*`, `src/data/*`, `src/services/*`, `src/features/*`, `src/components/*` |

---

## 5. สัญญา TypeScript หลัก (`src/domain/types.ts`)

`src/domain/types.ts` เป็น Single Source of Truth ที่เมย์และนนท์ยึดร่วมกัน:

```ts
export type Sex = 'male' | 'female';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'active' | 'athlete';
export type Goal = 'lose' | 'maintain' | 'gain';
export type FemaleState = 'none' | 'pregnant' | 'breastfeeding';
export type MealCount = 2 | 3 | 4 | 5;
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppTab = 'calculator' | 'tracker' | 'meals' | 'profile';
export type CalculationMethod = 'lbm' | 'adjusted' | 'actual';

export type FoodCategory =
  | 'one-dish'      // อาหารจานเดียว
  | 'clean'         // อาหารคลีน/สุขภาพ
  | 'convenience'   // สินค้า 7-11 / ร้านสะดวกซื้อ
  | 'meat-seafood'  // เนื้อสัตว์และซีฟู้ด
  | 'egg-dairy'     // ไข่ นม และโยเกิร์ต
  | 'plant'         // โปรตีนพืช/มังสวิรัติ
  | 'whey-snack';   // เวย์โปรตีนและของว่าง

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
  weight: number;          // 25..250 กก.
  height: number;          // 120..230 ซม.
  age: number;             // 13..100 ปี
  bodyFat: number | '';    // '' หรือ 3..60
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
  bmi: number;              // raw float สำหรับเปรียบเทียบเกณฑ์
  bmiCategory: BmiCategory;
  method: CalculationMethod;
  methodLabel: string;
  refWeight: number;        // กก.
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
  proteinCalories: number;  // targetRounded * 4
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
  calorieNote?: string;     // เช่น คำเตือนไม่แนะนำให้ลดแคลอรีช่วงตั้งครรภ์/ให้นม
}

export interface WaterIntakeResult {
  totalMl: number;          // ปัดเป็นพหุคูณของ 50 มล.
  liters: number;           // ทศนิยม 1 ตำแหน่ง
  glasses250ml: number;
}

export interface FoodItem {
  id: string;
  name: string;
  category: FoodCategory;
  servingLabel: string;     // เช่น '1 จาน (~350 ก.)'
  proteinG: number;
  calories: number;
  carbsG?: number;
  fatG?: number;
  tags: string[];           // เช่น ['7-11', 'plant', 'quick', 'high-protein']
  aliases?: string[];       // คำค้นเพิ่มเติม ไทย/อังกฤษ
  isCustom?: boolean;
  approximate: true;        // กำกับชัดเจนว่าเป็นค่าประมาณการทางโภชนาการ
}

export interface MealTemplate {
  id: string;
  title: string;
  subtitle: string;
  goalTag: 'lose' | 'gain' | 'plant' | 'convenience' | 'budget' | 'senior';
  items: Array<{ foodId: string; servings: number }>;
}

export interface FoodLogEntry {
  id: string;               // unique id เช่น crypto.randomUUID() หรือ fallback id
  foodId: string;
  name: string;             // snapshot เผื่ออาหาร custom ถูกลบ
  servingLabel: string;
  servings: number;         // 0.25..20
  proteinG: number;         // ต่อ 1 หน่วยบริโภค
  calories: number;         // ต่อ 1 หน่วยบริโภค
  loggedAt: string;         // ISO timestamp
  mealSlot?: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export interface DailyLog {
  date: string;             // 'YYYY-MM-DD' ตามเวลาท้องถิ่น (UTC+7 safe)
  targetProteinG: number;   // snapshot เป้าหมาย ณ วันที่บันทึก
  entries: FoodLogEntry[];
}

export interface DailyHistoryPoint {
  date: string;
  label: string;            // เช่น 'จ.', 'อ.', หรือ '20 ธ.ค.'
  totalProteinG: number;
  targetProteinG: number;
  ratio: number;            // 0..1+
  hitGoal: boolean;         // totalProteinG >= Math.round(targetProteinG * 0.8)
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
```

### 5.1 รายการฟังก์ชันสาธารณะที่ต้องส่งออก (Module API Contracts)

#### `src/domain/dateUtils.ts`
- `toLocalDateKey(date?: Date): string` — คืน `'YYYY-MM-DD'` ตาม local timezone เท่านั้น (**ห้ามใช้ `toISOString().slice(0, 10)`**)
- `shiftDateKey(dateKey: string, deltaDays: number): string`
- `getLastNDateKeys(days: number, endDate?: Date): string[]`
- `formatThaiShortDate(dateKey: string): string` (เช่น `'20 ธ.ค.'`)
- `formatThaiWeekday(dateKey: string): string` (เช่น `'อา.'`, `'จ.'`)

#### `src/domain/proteinEngine.ts`
- `DEFAULT_PROFILE: UserProfile`
- `clampProfile(profile: Partial<UserProfile>): UserProfile`
- `getBmiCategory(bmi: number): BmiCategory`
- `calculateProtein(profile: UserProfile): ProteinResult` *(Smart Hybrid v1.0.0 parity 100%)*
- `estimateBodyFatUsNavy(sex: Sex, heightCm: number, measurements: NavyMeasurements): NavyBodyFatResult`
- `calculateEnergyAndMacros(profile: UserProfile, proteinResult: ProteinResult): MacroBreakdown`
- `calculateWaterIntake(profile: UserProfile): WaterIntakeResult`
- `buildSmartNudge(params: { remainingGrams: number; currentHour: number; foods: FoodItem[]; goal: Goal; filter?: 'all' | 'plant' | 'convenience' }): SmartNudge`
- `calculateDailyTotals(log?: DailyLog): { totalProteinG: number; totalCalories: number; entryCount: number }`
- `buildHistorySeries(logsByDate: Record<string, DailyLog>, fallbackTargetG: number, days: 7 | 30, endDate?: Date, hitThreshold?: number): DailyHistoryPoint[]`
- `calculateStreak(logsByDate: Record<string, DailyLog>, fallbackTargetG: number, endDate?: Date, hitThreshold?: number): { currentStreak: number; longestStreak: number; hitDaysLast7: number }`
- `calculateFoodEquivalents(targetGrams: number): Array<{ id: string; name: string; unitLabel: string; proteinPerUnit: number; count: number }>`
- `formatShareSummary(profile: UserProfile, result: ProteinResult, macros: MacroBreakdown, water: WaterIntakeResult): string`

#### `src/data/thaiFoods.ts`
- `FOOD_CATEGORIES: Array<{ id: FoodCategory; label: string }>`
- `THAI_FOODS: FoodItem[]` *(อย่างน้อย 55 รายการ ครบทั้ง 7 หมวด, มี id ไม่ซ้ำ, ค่าโภชนาการสมเหตุสมผลและระบุ `approximate: true`)*
- `MEAL_TEMPLATES: MealTemplate[]` *(5–6 ชุดเมนูตามเป้าหมาย: ลดไขมัน / สร้างกล้าม / โปรตีนพืช / 7-11 / ออฟฟิศประหยัด / วัย 60+)*
- `EQUIVALENT_ANCHORS: Array<{ id: string; name: string; unitLabel: string; proteinPerUnit: number }>` *(ไข่ต้ม, อกไก่นึ่ง, นมโปรตีนสูง 7-11, กรีกโยเกิร์ต, เต้าหู้ขาวแข็ง, เวย์ 1 สกู๊ป)*

#### `src/services/storage.ts`
- `LEGACY_STORAGE_KEY = 'smart_protein_calc_v1'`
- `STORAGE_KEY_V2 = 'protein_calculator_app_v2'`
- `MAX_BACKUP_BYTES = 2 * 1024 * 1024` (2MB)
- `MAX_CUSTOM_FOODS = 200`
- `MAX_LOG_DAYS = 180`
- `loadAppState(storage?: Storage): LoadStateResult` *(รองรับ inject mock storage เพื่อเทสต์ง่าย)*
- `saveAppState(state: AppStateV2, storage?: Storage): { ok: boolean; error?: string }`
- `migrateFromLegacyV1(rawJson: string): AppStateV2 | null`
- `exportBackupJson(state: AppStateV2): string`
- `parseAndValidateBackup(rawJson: string): { ok: true; envelope: BackupEnvelopeV2 } | { ok: false; error: string }`
- `mergeBackupState(current: AppStateV2, incoming: AppStateV2): AppStateV2`
- `copyYesterdayLog(state: AppStateV2, todayKey: string): { nextState: AppStateV2; copiedCount: number }`
- `createDefaultAppState(): AppStateV2`

---

## 6. ข้อกำหนดสูตรสุขภาพเพิ่มเติม (Health Feature Formulas)

### 6.1 US Navy Body Fat % Estimator (หน่วย cm)
- ตรวจสอบก่อนคำนวณ: `heightCm >= 120`, `neckCm > 0`, ชายต้องมี `waistCm > neckCm`, หญิงต้องมี `waistCm + hipCm > neckCm`
- **ชาย:** `495 / (1.0324 - 0.19077 * log10(waistCm - neckCm) + 0.15456 * log10(heightCm)) - 450`
- **หญิง:** `495 / (1.29579 - 0.35004 * log10(waistCm + hipCm - neckCm) + 0.22100 * log10(heightCm)) - 450`
- ตรวจสอบ `Number.isFinite(result)` และ clamp ผลลัพธ์แสดงผลในช่วง `3..60%` พร้อมข้อความเตือนหากค่าอยู่นอกช่วงปกติ

### 6.2 Mifflin-St Jeor BMR / TDEE / Macro Split
- **ชาย:** `BMR = 10 * weight + 6.25 * height - 5 * age + 5`
- **หญิง:** `BMR = 10 * weight + 6.25 * height - 5 * age - 161`
- **Activity Factor:** `sedentary: 1.2`, `light: 1.375`, `moderate: 1.55`, `active: 1.725`, `athlete: 1.9`
- `TDEE = Math.round(BMR * factor)`
- **Target Calories ตามเป้าหมาย (พร้อม Safety Guardrail):**
  - ถ้า `sex === 'female' && femaleState === 'pregnant'`: `targetCalories = TDEE + 300` (งดลดแคลอรีและแสดง `calorieNote`)
  - ถ้า `sex === 'female' && femaleState === 'breastfeeding'`: `targetCalories = TDEE + 450` (งดลดแคลอรีและแสดง `calorieNote`)
  - กรณีปกติ:
    - `lose`: `Math.max(sex === 'female' ? 1200 : 1500, TDEE - 400)` (หาก `TDEE` ต่ำกว่า floor ให้ใช้ `Math.round(TDEE * 0.9)`)
    - `maintain`: `TDEE`
    - `gain`: `TDEE + 300`
- **Macro Split:**
  - `proteinG = proteinResult.targetRounded` (`proteinKcal = proteinG * 4`)
  - `fatKcal = Math.round(targetCalories * 0.25)` → `fatG = Math.max(0, Math.round(fatKcal / 9))`
  - `carbG = Math.max(0, Math.round((targetCalories - proteinKcal - fatG * 9) / 4))`
  - คำนวณ `%` ให้รวมกันได้ `100` (ปรับ drift ที่ `carbPct`)

### 6.3 ปริมาณน้ำดื่มแนะนำต่อวัน (Water Intake)
- ฐาน: `weight * 33` มล.
- เพิ่มตามกิจกรรม: `sedentary: 0`, `light: +250`, `moderate: +500`, `active: +750`, `athlete: +1000` มล.
- ปรับเพศหญิง: `pregnant: +300`, `breastfeeding: +700` มล.
- ปัดเป็นพหุคูณของ `50` มล., คำนวณ `liters` (1 ตำแหน่ง) และ `glasses250ml = Math.round(totalMl / 250)`

### 6.4 Smart Nudge & Streak
- **Smart Nudge:** คัดอาหารที่ `proteinG` ใกล้เคียง `remainingGrams` ที่สุด 3 อันดับแรก โดยหาก `remainingGrams <= 0` แสดงสถานะ `'complete'` เชิงบวก, `<= 20` แนะนำของว่าง/เครื่องดื่มโปรตีนสูง (1 หน่วยบริโภค), `> 20` แนะนำอาหารจานหลักหรือโปรตีนคู่
- **Streak:** นับวันที่ทำโปรตีนได้อย่างน้อย `80%` ของเป้าหมาย (`hitThreshold = 0.8`) ต่อเนื่องกัน — หากวันนี้ยังบันทึกไม่ถึงเป้าแต่ยังไม่จบวัน ให้นับต่อเนื่องจากเมื่อวานเพื่อไม่ให้กำลังใจผู้ใช้หายตั้งแต่เช้า

---

## 7. สถาปัตยกรรม PWA, Assets และ Config การดีพลอย

### 7.1 `vite.config.ts` (`vite-plugin-pwa` contract)
```ts
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      injectRegister: null, // ลงทะเบียนผ่าน useRegisterSW ใน usePwaUpdate.ts เพื่อไม่ซ้ำ
      manifestFilename: 'manifest.webmanifest',
      includeAssets: ['icons/favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'คำนวณโปรตีนต่อวัน — Smart Hybrid Protein',
        short_name: 'คำนวณโปรตีน',
        description: 'คำนวณโปรตีนที่เหมาะกับร่างกาย บันทึกโปรตีนประจำวัน พร้อมคลังอาหารไทย ใช้งานออฟไลน์ได้ 100%',
        lang: 'th',
        dir: 'ltr',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#0284c7',
        background_color: '#f8fafc',
        categories: ['health', 'fitness', 'lifestyle'],
        icons: [
          { src: './icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: './icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: './icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: './icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          {
            name: 'บันทึกโปรตีนวันนี้',
            short_name: 'บันทึก',
            url: './#tracker',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'คำนวณเป้าหมาย',
            short_name: 'คำนวณ',
            url: './#calculator',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
          {
            name: 'ไอเดียจัดมื้อ',
            short_name: 'จัดมื้อ',
            url: './#meals',
            icons: [{ src: './icons/icon-192.png', sizes: '192x192', type: 'image/png' }],
          },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2,webmanifest}'],
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: false,
      },
    }),
  ],
});
```

> [!WARNING]
> หลัง `npm run build` ต้องตรวจไฟล์ `dist/sw.js` และ `dist/manifest.webmanifest` เสมอว่าไม่มี URL เริ่มต้นด้วย `/` ที่ทำให้ subpath `/ProteinCalculator/` พัง และไม่มีรายการ precache ซ้ำกัน

### 7.2 มาตรฐานไอคอน (`public/icons/` โดยธีร์)
จากไอคอนเดิม (`icons/icon-192.png` พื้นไล่สีฟ้า `#0ea5e9` → เขียวน้ำทะเล `#0d9488` พร้อมรูปเครื่องคิดเลขสีขาว):
- `icon-192.png` (192×192 PNG, `purpose: 'any'`)
- `icon-512.png` (512×512 PNG, `purpose: 'any'`, แนะนำ optimize ขนาดจากเดิม 240KB ให้เล็กลงถ้าทำได้โดยไม่เสียความคม)
- `icon-maskable-192.png` (192×192 PNG, `purpose: 'maskable'`): พื้นหลัง gradient เต็มกรอบ (opaque 100%) และย่อตัวเครื่องคิดเลขให้อยู่ในวงกลมกลาง **ไม่เกิน 68–72% (อยู่ใน safe zone 80% เหลือขอบปลอดภัยกัน Android circle/squircle crop)**
- `icon-maskable-512.png` (512×512 PNG, `purpose: 'maskable'`): กฎเดียวกันที่ความละเอียด 512×512
- `apple-touch-icon.png` (180×180 PNG, **opaque background ไม่มีช่องโปร่งใส** กัน iOS เติมพื้นสีดำ)
- `favicon.svg` (SVG คมชัด, เบา `< 2KB`)

### 7.3 `index.html` สำหรับ Android + iOS
- `<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />`
- `<meta name="theme-color" content="#0284c7" id="themeColorMeta" />` (อัปเดตไดนามิกเมื่อสลับโหมดมืด/เพศ)
- `<meta name="mobile-web-app-capable" content="yes" />`
- `<meta name="apple-mobile-web-app-capable" content="yes" />`
- `<meta name="apple-mobile-web-app-status-bar-style" content="default" />` *(ปลอดภัยต่อการอ่านนาฬิกา/แบตเตอรี่บน iOS; หากใช้ `black-translucent` ต้องจัดการ padding header เพิ่มเติมเป็นพิเศษ)*
- `<meta name="apple-mobile-web-app-title" content="คำนวณโปรตีน" />`
- `<link rel="icon" type="image/svg+xml" href="./icons/favicon.svg" />`
- `<link rel="icon" type="image/png" sizes="192x192" href="./icons/icon-192.png" />`
- `<link rel="apple-touch-icon" sizes="180x180" href="./icons/apple-touch-icon.png" />`
- Safe-area CSS (`src/index.css`): ใช้ `env(safe-area-inset-top)`, `env(safe-area-inset-bottom)`, `env(safe-area-inset-left)`, `env(safe-area-inset-right)` กับ header, bottom navigation bar และ toast/modal

### 7.4 การตั้งค่าโฮสติ้งฟรี (โดยธีร์)
- **GitHub Pages (`.github/workflows/deploy-pages.yml`):** Trigger บน push `main` + `workflow_dispatch`, ใช้ Node 24, `npm ci`, `npm run build`, `actions/upload-pages-artifact@v3` (path `dist`), `actions/deploy-pages@v4`, permissions `pages: write`, `id-token: write`, `contents: read`
- **Cache-Control Matrix (`vercel.json` & `netlify.toml`):**
  - `/sw.js`, `/manifest.webmanifest`, `/index.html`, `/` → `Cache-Control: no-cache, no-store, must-revalidate` (กันผู้ใช้ค้างเวอร์ชันเก่า)
  - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`
  - `/icons/*` → `Cache-Control: public, max-age=86400, must-revalidate`
- **Security Headers (`vercel.json` & `netlify.toml`):** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, และ CSP ตามข้อ 3
- **Netlify Redirect:** ห้าม rewrite ทับ `/sw.js`, `/manifest.webmanifest`, `/assets/*`, `/icons/*` (ใช้ static files serve ปกติ + fallback `/* /index.html 200` เป็นกฎสุดท้าย)

---

## 8. จุดเสี่ยง PWA และวิธีป้องกัน (Risk & Mitigation Matrix)

| จุดเสี่ยง | ผลกระทบ | มาตรการป้องกัน |
|---|---|---|
| **Subpath `/ProteinCalculator/` vs Root `/`** | 404 ของ icon, manifest, JS chunk หรือ SW scope พลาด | ใช้ `base: './'`, relative `./` ใน manifest/shortcuts, `navigateFallback: 'index.html'`, และ **Hash Navigation** เท่านั้น |
| **iOS WebKit ล้าง `localStorage` (~7 วันใน Safari tab)** | ประวัติการกินและอาหารที่เพิ่มเองหาย | มีฟีเจอร์ Export/Import JSON Backup ชัดเจนในหน้า Profile พร้อมแสดงวันสำรองล่าสุด + แนะนำติดตั้งลง Home Screen |
| **iOS ไม่มี `beforeinstallprompt`** | ปุ่มติดตั้งแอปใช้งานไม่ได้บน iPhone | `usePwaInstall` ตรวจจับ iOS Safari แล้วเปิดคู่มือ Add to Home Screen แบบ step-by-step อัตโนมัติ |
| **Timezone UTC+7 Date Drift** | หลังเที่ยงคืน–07:00 น. บันทึกผิดวันถ้าใช้ `toISOString()` | บังคับใช้ `toLocalDateKey()` ใน `src/domain/dateUtils.ts` ทุกจุด |
| **Update ค้างหรือ Chunk Error หลัง Deploy** | ผู้ใช้เปิดแอปเจอหน้าขาวหรือเวอร์ชันเก่า | ตั้ง `no-cache` ให้ `sw.js`/`index.html`/`manifest.webmanifest` และใช้ `registerType: 'prompt'` ให้กดอัปเดตอย่างปลอดภัย |
| **Maskable Icon ถูกตัดขอบบน Android** | รูปเครื่องคิดเลขแหว่งเป็นวงกลม/หยดน้ำ | แยกไฟล์ `any` กับ `maskable` ชัดเจน และจัดองค์ประกอบหลักอยู่ในวงกลมกลาง `<= 72%` |
| **Offline Font / CDN Leak** | ฟอนต์/CSS พังตอนปิดเน็ต | ห้ามมี `https://` CDN ใน `index.html` หรือ `src/`; ตรวจด้วย DevTools Offline + audit `dist/` |
| **Corrupt / Tampered JSON Import** | แอปพังหรือข้อมูลถูกเขียนทับผิดพลาด | Validate schema, type, numeric bounds, array cap, file size cap `<= 2MB` และใช้ `'merge'` เป็นค่าเริ่มต้น |
| **Legacy `smart_protein_calc_v1` migration error** | ผู้ใช้เดิมเสียค่าที่ตั้งไว้ | แปลงอย่างระมัดระวัง + fallback default + **ไม่ลบ key เก่า** |

---

## 9. เกณฑ์การทดสอบและยืนยันคุณภาพ (Validation Plan)

1. **Unit Tests (นนท์ — Vitest):**
   - `proteinEngine.test.ts`: ทดสอบครบ 3 โหมด (`lbm`, `adjusted`, `actual`), golden reference vector, BMI ขอบเขต `18.5/23.0/25.0/30.0`, ชาย/หญิง, วัย `59` vs `60+` (ทั้ง clamp ต่ำสุด/สูงสุด), `pregnant` (+15), `breastfeeding` (+25), มื้อ `2..5`, US Navy valid/invalid/male/female, Mifflin-St Jeor + pregnancy safety guardrail, Water intake, Smart Nudge ครบ 4 สถานะ, Streak edge case (เช้าวันใหม่ยังไม่ได้บันทึก)
   - `dateUtils.test.ts`: ทดสอบขอบเขตข้ามเที่ยงคืน UTC+7, ข้ามเดือน/ปี
   - `thaiFoods.test.ts`: ยืนยันจำนวน `>= 50` รายการ, ครบ 7 หมวด, ไม่มี `id` ซ้ำ, ค่าโภชนาการไม่ติดลบ
   - `storage.test.ts`: migrate จาก `smart_protein_calc_v1`, corrupt JSON, quota exceeded, export/import valid & malicious/invalid payload, merge mode, copy yesterday
2. **Component Tests (เมย์ — Vitest + RTL):**
   - สลับแท็บ 4 หน้า (`#calculator`, `#tracker`, `#meals`, `#profile`)
   - เปลี่ยน input ใน Calculator แล้วผลลัพธ์อัปเดตทันที + คำนวณ US Navy
   - กดเพิ่มอาหารใน Tracker แล้ว Progress Ring/จำนวนกรัม/Smart Nudge อัปเดต + เพิ่มอาหารเอง
   - Backup JSON Export/Import UI และ Install Modal (Android mock vs iOS UA mock)
3. **Build & PWA Audit (ธีร์ / มิ้นท์):**
   - `npx tsc --noEmit` ผ่าน 0 error
   - `npm run build` ผ่าน และตรวจ `dist/` ไม่มี external CDN URL, `dist/manifest.webmanifest` ถูกต้อง, `dist/sw.js` precache ครบและ path เป็น relative
   - ทดสอบ serve `dist/` ทั้งที่ root `/` และ subpath `/ProteinCalculator/`
4. **QA / Security & Browser UAT (มิ้นท์ / เบลล์):**
   - ตรวจ XSS (ชื่ออาหาร custom ที่ผู้ใช้กรอกต้อง render ผ่าน React text escaping เท่านั้น ห้ามใช้ `dangerouslySetInnerHTML`)
   - ตรวจ Offline mode จริง (ปิด network แล้วโหลดซ้ำยังทำงานได้ 100%)
   - ตรวจ responsive Desktop และ Mobile `390×844` (safe-area, touch target `>= 44px`, dark/light mode, contrast)
