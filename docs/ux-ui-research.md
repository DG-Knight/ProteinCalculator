# เอกสารวิจัย UX/UI และสเปกการออกแบบระบบ (Design System Spec)
**โครงการ:** ProteinCalculator PWA v2.0 ("โปรตีนพอดี" / Smart Hybrid Protein Calculator)  
**ผู้จัดทำ:** พลอย (Principal UI/UX & Product Designer)  
**วันที่จัดทำ:** 20 ธันวาคม 2026  
**สถานะ:** พร้อมส่งมอบให้ทีมพัฒนา (Wave 2 — เมย์ / นนท์ / ธีร์) และทีมตรวจคุณภาพ (มิ้นท์ / เบลล์)  
**อ้างอิงเอกสารโครงการ:** `docs/Requirement.md`, `docs/STATE.md`, `index.html` (v1.0.0)

---

## 1. บทสรุปผู้บริหารและทิศทางดีไซน์ (Executive Summary & Aesthetic Direction)

### 1.1 สรุปผลการตรวจประเมินแอปต้นแบบ (`index.html` v1.0.0)
จากไฟล์ต้นแบบเดิมพบ **จุดแข็งที่ต้องรักษาไว้ 100%** และ **ข้อจำกัดที่ต้องยกระดับเป็นโปรดักชัน v2.0**:

| ด้าน | สิ่งที่ทำได้ดีอยู่แล้ว (รักษาไว้) | จุดอ่อนใน v1.0.0 (แก้ใน v2.0) |
| :--- | :--- | :--- |
| **สูตรคำนวณ** | สูตร Smart Hybrid 3 โหมด (LBM / Adjusted BMI ≥ 25 / Actual Weight), เกณฑ์ BMI เอเชีย/ไทย, แยกชาย–หญิง, วัย 60+, ตั้งครรภ์ (+15 ก.) / ให้นม (+25 ก.), 5 ระดับกิจกรรม, 3 เป้าหมาย | ยังไม่มีตัวช่วยประเมิน % ไขมัน (US Navy) สำหรับคนที่ไม่รู้ค่า BF%, แบ่งมื้อได้แค่ 2–4 มื้อ (ขยายเป็น 2–5 มื้อ), ยังไม่มีข้อมูลเสริม BMR/TDEE/น้ำดื่ม |
| **การใช้งานต่อเนื่อง** | มี `localStorage` (`smart_protein_calc_v1`) บันทึกค่าที่คำนวณไว้ | ไม่มี Daily Tracker, ไม่มีคลังอาหารไทย/7-11, ไม่มีคำแนะนำการจัดมื้อ, ไม่มี Backup/Restore JSON (เสี่ยงหายจาก iOS ITP 7 วัน) |
| **PWA & Offline** | มี `manifest.json`, `sw.js`, `icons/`, `beforeinstallprompt` modal | ใช้ **Tailwind CDN** พังทันทีเมื่อออฟไลน์, ไม่มี `viewport-fit=cover` และ `env(safe-area-inset-*)`, `manifest` รวม `any maskable` ในไฟล์เดียว, ไอคอนเดิมเป็นรูปเครื่องคิดเลขสีฟ้าทั่วไป, `sw.js` ใช้ fallback แบบเก่าและไม่มีแจ้งเตือนอัปเดต |
| **UI / Brand Aesthetic** | โครงสร้าง 2 คอลัมน์บน Desktop อ่านง่าย, ใช้ `tabular-nums`, มี Dark/Light mode | สีฟ้า–ชมพูม่วง (`#e11d48 → #9333ea`) ค่อนข้างซ้ำและฉูดฉาด, ไม่มีปุ่ม `+/-` Stepper ข้าง Slider (ลาก Slider ยากบนมือถือ), พื้นขาว/slate เย็นชาขาดความรู้สึก Wellness |

### 1.2 ทิศทางดีไซน์ใหม่: **"Botanical Vitality"**
> **1-Line Creative Vision:** *สตูดิโอโภชนาการร่วมสมัยที่อบอุ่น สดชื่น น่าเชื่อถือ เหมือนมีนักกำหนดอาหารส่วนตัวที่พูดจาใจดีและไม่กดดัน*

- **ไม่ใช้โทนม่วง–ขาวเกร่อๆ แบบ AI ทั่วไป** และ **ไม่ใช้ฟ้า/ชมพูจัดแบบแอปเครื่องคิดเลขรุ่นเก่า**
- **Light Mode:** พื้น Warm Linen / Alabaster (`#F7F5F0`) คู่การ์ดกระดาษขาวนวล (`#FFFFFF`), สีหลัก Botanical Deep Emerald/Teal (`#0F6B5D`), สีเน้นรอง Warm Terracotta Coral (`#C24933`)
- **Dark Mode:** Deep Mineral / Night Forest (`#0D1513` & `#15211E`) สบายตาตอนเปิดเช็กโปรตีนก่อนนอน
- **Sex Differentiation แบบประณีต:** ใช้โทนสีเดียวกันในตระกูล Wellness อบอุ่น ไม่กระโดดข้ามโทน:
  - ผู้ชาย (`data-sex="male"`): Botanical Teal (`#0F6B5D` → `#124F4A`)
  - ผู้หญิง (`data-sex="female"`): Terracotta Rose-Clay (`#AE443D` → `#8C3630`) — สุภาพ อบอุ่น มีชีวิตชีวา และ **ไม่ติดม่วง**
- **ความต่างที่จดจำได้:** ทุกหน้าจอวาง **Hero ตัวเลขหรือ Progress Ring** ไว้เด่นชัดเหนือข้อมูลรอง, ใช้ฟอนต์ไทยไม่มีหัวสมัยใหม่ (`Anuphan` แบบ self-hosted ออฟไลน์ 100%) และใช้ภาษาให้กำลังใจ (Positive Reinforcement) ไม่มีสีแดงตำหนิเวลาทานโปรตีนไม่ครบ

---

## 2. การวิจัยผู้ใช้งานกลุ่มเป้าหมายในไทย (Thai Wellness User Research)

### 2.1 Personas ทั้ง 5 กลุ่มหลัก

| Persona | บริบท & พฤติกรรม | Pain Points สำคัญ | โอกาสทาง UX (Opportunities) |
| :--- | :--- | :--- | :--- |
| **1. "บีม" อายุ 27 ปี**<br>สายฟิตเนส / เวทเทรนนิง | ออกกำลังกาย 4–5 วัน/สัปดาห์ รู้ % ไขมันคร่าวๆ จากเครื่องชั่ง Smart Scale กินเวย์และอกไก่ปั่นเป็นประจำ | แอปต่างชาติไม่มีเมนูไทย/7-11 ต้องกรอกเองทีละอย่างจนท้อ; อยากเห็นกรัมโปรตีนต่อมื้อเพื่อแบ่งกินให้สม่ำเสมอ | โหมด **LBM** แม่นยำ + เลือกแบ่งมื้อ 4–5 มื้อ + ปุ่ม **Quick Add** เวย์/อกไก่ใน 1 แตะ + ดู **7-Day Consistency** |
| **2. "แพร" อายุ 32 ปี**<br>คนลดไขมัน / คุมหุ่น | อยากลดไขมันโดยไม่เสียกล้ามเนื้อ **ไม่รู้ % ไขมันตัวเอง** มีสายวัดตัวอยู่บ้าน คุมแคลอรีและชอบกินข้าวกล่องคลีน/เต้าหู้ | กลัวกินโปรตีนน้อยไปแล้วเหี่ยว หรือกินเยอะเกินไปจากน้ำหนักตัวจริงเมื่อ BMI ≥ 25; รู้สึกผิดเมื่อหลุดเป้าในวันหยุด | ตัวช่วย **US Navy BF%** แบบพับเก็บได้ + อธิบายสูตร **Adjusted Weight** ให้เข้าใจง่าย + **Smart Nudge** แนะนำของว่างเบาๆ ปิดเป้า + **Flexible Weekly Goal** ไม่ตำหนิ |
| **3. "ต้น" อายุ 29 ปี**<br>พนักงานออฟฟิศรักสุขภาพ | เร่งรีบตอนเช้า–เที่ยง ฝากท้องกับ 7-11 และอาหารตามสั่ง ใช้มือถือกดมือเดียวระหว่างรอรถไฟฟ้า | ไม่มีเวลานั่งชั่งอาหารหรือเสิร์ชแคลอรียาวๆ เลิกบันทึกภายใน 3 วันเพราะ **Tracking Fatigue** | **ชุดเมนู 7-11** กดบันทึกทีเดียว + ปุ่ม **"คัดลอกจากเมื่อวาน"** + Touch Target ≥ 44px ใช้งานมือเดียวได้ลื่น + ติดตั้งเป็น **PWA หน้าจอหลัก** |
| **4. "ฝ้าย" อายุ 33 ปี**<br>คุณแม่ตั้งครรภ์ / ให้นมบุตร | กังวลว่ากินโปรตีนพอให้ลูกไหม ชอบเมนูย่อยง่าย เช่น ไข่ต้ม นม เต้าหู้ ปลา เน้นความปลอดภัย | ไม่มั่นใจว่าต้องบวกเพิ่มเท่าไร และสับสนกับข้อมูลในอินเทอร์เน็ตที่บอกตัวเลขไม่ตรงกัน | ปุ่มเลือก **ตั้งครรภ์ (+15 ก.) / ให้นมบุตร (+25 ก.)** เด่นชัด พร้อมหมายเหตุอ้างอิง **Thai DRI 2020** (กรมอนามัย) + คำแนะนำเมนูย่อยง่าย + **การ์ดสรุปสำหรับส่งปรึกษาหมอ/สามี** |
| **5. "ลุงสมชาย" อายุ 66 ปี**<br>ผู้สูงอายุ 60+ (หรือลูกหลานช่วยตั้งค่าให้) | ต้องการรักษากล้ามเนื้อไม่ให้ล้มง่าย ชอบตัวหนังสือใหญ่ อ่านง่าย ปุ่มชัดเจน และอาจมีโรคประจำตัว | ลาก Slider บนมือถือลำบาก, ตัวหนังสือเล็กอ่านไม่เห็น, ไม่รู้ว่าควรระวังเรื่อง **โรคไต** | ปุ่ม **`+/-` Stepper** ขนาดใหญ่ข้าง Slider + คอนทราสต์สูง ≥ 4.5:1 + ป้ายเตือนอัตโนมัติ **วัย 60+** + **ข้อควรระวังโรคไตเรื้อรัง** ชัดเจน อ่านเข้าใจง่าย |

### 2.2 หลักการ UX หลักที่ได้จากการวิจัย (Core UX Principles)
1. **Visual Hierarchy: Protein First, Macros Second**
   - สายตาผู้ใช้ต้องเห็น **เป้าหมายกรัมโปรตีน / วงแหวนความคืบหน้า / กรัมที่เหลือ** ภายใน 1 วินาทีแรก
   - แคลอรี, BMR, TDEE, น้ำดื่ม และสัดส่วนมาโคร วางเป็นการ์ดข้อมูลเสริมระดับรอง ไม่แย่งความโดดเด่น
2. **Defeat Tracking Fatigue (< 10 วินาทีต่อการบันทึก)**
   - งานวิจัย UX แอปสุขภาพชี้ว่า *แรงเสียดทานในการบันทึก (logging friction)* คือสาเหตุอันดับ 1 ที่คนเลิกใช้แอป
   - ทางแก้: **1-Tap Quick Add**, **Favorites & Recent**, **ปุ่ม "คัดลอกจากเมื่อวาน"**, **ตัวคูณปริมาณเร็ว (`0.5× / 1× / 1.5× / 2×`)**, และ **บันทึกทั้งชุดเมนูในคลิกเดียว**
3. **Smart Nudge ปิดช่องว่างแบบลงมือทำได้จริง**
   - แทนที่จะบอกว่า "ยังขาดอีก 30 ก." เฉยๆ ให้แนะนำชุดอาหารที่ซื้อได้จริงใกล้ตัว เช่น:
     > *"วันนี้ขาดอีก **30 ก.** แนะนำ **อกไก่นุ่มซองเล็ก 7-11 (18 ก.) + ไข่ต้ม 2 ฟอง (12 ก.)** หรือ **นมโปรตีนสูง 1 ขวด (28 ก.)**"* พร้อมปุ่ม **`+ เพิ่มคู่นี้เลย`**
4. **Positive Reinforcement & Resilient Consistency (ห้ามสร้างความรู้สึกผิด)**
   - **ห้ามใช้สีแดง** สำหรับวันที่ยังกินไม่ครบเป้า ให้ใช้สีกลางอบอุ่น (`Warm Stone`) หรือสีเขียวอ่อนแสดงความคืบหน้า
   - นับความสม่ำเสมอเป็น **จำนวนวันที่ทำได้ตามเป้า** และเป้าหมายยืดหยุ่นรายสัปดาห์ (เช่น *"สัปดาห์นี้ถึงเป้าแล้ว 4/5 วัน เยี่ยมมาก!"*) เพื่อตัดวงจร "หลุดวันเดียวแล้วเลิกใช้ถาวร"
5. **PWA Native Feel & ป้องกันข้อมูลหายบน iOS**
   - ต้องรองรับ `viewport-fit=cover` + `env(safe-area-inset-*)` เต็มรูปแบบบน iPhone มี Dynamic Island / Notch และ Home Indicator
   - จากข้อจำกัด **Apple ITP**: Safari จะล้าง `localStorage` / `IndexedDB` หากผู้ใช้เปิด Safari ใช้เว็บอื่นต่อเนื่อง 7 วันโดยไม่กลับมาเปิดเว็บแอป (ข้อมูลจะไม่ถูกล้างหากติดตั้งลง Home Screen ในโหมด Standalone หรือเมื่อระบบอนุมัติ `navigator.storage.persist()`) → จึงต้องมี **3 ชั้นป้องกัน**:
     1. กระตุ้นให้ติดตั้งแอปลงหน้าจอหลัก (Home Screen)
     2. เรียก `navigator.storage?.persist()` แบบเงียบ
     3. มีปุ่มและแบนเนอร์อ่อนโยนชวน **สำรองข้อมูล JSON** ในแท็บโปรไฟล์ (เตือนเมื่อมีการบันทึก ≥ 7 วันแต่ยังไม่เคยสำรอง)

---

## 3. โครงสร้างสารสนเทศและการนำทาง (Information Architecture)

### 3.1 แผนผังเส้นทางการใช้งาน (User Flow)

```mermaid
flowchart TD
    A["เปิดแอปครั้งแรก / เปิดจาก Home Screen"] --> B{"มีข้อมูลเดิมใน localStorage?"}
    B -- "มี (v1 หรือ v2)" --> C["แท็บ 2: บันทึกวันนี้ (Daily Tracker)"]
    B -- "ยังไม่มี" --> D["แท็บ 1: คำนวณเป้าหมาย (Calculator)"]
    D --> D1["ปรับเพศ / น้ำหนัก / ส่วนสูง / อายุ (Stepper + Slider)"]
    D1 --> D2{"รู้ % ไขมัน?"}
    D2 -- "รู้" --> D3["กรอก % ไขมัน → สูตร LBM"]
    D2 -- "ไม่รู้" --> D4["เปิด US Navy Helper หรือปล่อยว่างให้สูตรตัดสินใจ"]
    D3 --> E["Live Result Card + BMR/TDEE/น้ำดื่ม"]
    D4 --> E
    E --> F["กด 'เริ่มบันทึกวันนี้'"]
    F --> C
    C --> C1["Hero Protein Ring + Smart Nudge"]
    C1 --> C2["Quick Add / คัดลอกเมื่อวาน / ค้นหา 50+ เมนู / เพิ่มเอง"]
    C2 --> C3{"ถึงเป้าหมาย ≥ 100%?"}
    C3 -- "ครบเป้า" --> C4["Celebration Animation + นับความสม่ำเสมอ"]
    C3 -- "ยังไม่ครบ" --> C1
    C --> G["แท็บ 3: ไอเดียจัดมื้อ (Meal Guide)"]
    G --> G1["เทียบโปรตีนจริง / เลือกชุดเมนู 4 ธีม → กดบันทึกทั้งชุดเข้าวันนี้"]
    G1 --> C
    C --> H["แท็บ 4: โปรไฟล์ & ติดตั้งแอป (Profile & PWA)"]
    H --> H1["แชร์การ์ดสรุป / ติดตั้ง PWA / สำรอง-กู้คืน JSON / โหมดมืด-สว่าง"]
```

> **Smart Landing Rule:** ผู้ใช้ใหม่เข้าที่แท็บ **คำนวณเป้าหมาย** เพื่อให้เห็นคุณค่าทันทีใน 5 วินาที ส่วนผู้ใช้ที่มีข้อมูลโปรไฟล์แล้ว (หรือมีข้อมูล v1 เดิม) เปิดแอปเข้ามาที่แท็บ **บันทึกวันนี้** เพื่อให้กดบันทึกอาหารได้ไวที่สุด (สามารถสลับไปมาผ่าน Tab Bar ได้ตลอดเวลา)

### 3.2 ระบบนำทาง (Responsive Navigation)
- **Mobile (`< 768px`):** **Native Bottom Tab Bar** ยึดติดด้านล่าง สูง `64px + env(safe-area-inset-bottom)` แบ่งเท่ากัน 4 ปุ่ม (ไม่เกิน 4 เพื่อให้แต่ละปุ่มกว้างและกดง่ายด้วยนิ้วโป้ง Touch Target > 52px) พื้นโปร่งเบลอ (`backdrop-blur-md`) พร้อมเส้นขอบบนบางๆ
  1. `คำนวณ` (Icon: SlidersHorizontal / Calculator)
  2. `วันนี้` (Icon: CircleDashed / Target Ring — มี mini dot แสดงว่าวันนี้บันทึกแล้วหรือยัง)
  3. `จัดมื้อ` (Icon: UtensilsCrossed)
  4. `โปรไฟล์` (Icon: UserCheck / Settings2 — มีจุดเตือนสี amber เล็กๆ เมื่อมี PWA update หรือยังไม่เคย backup > 14 วัน)
- **Tablet & Desktop (`≥ 768px`):** **Clean Top Navigation Bar** สูง `64px` (เต็มความกว้าง max-w-6xl):
  - ซ้าย: โลโก้ + ชื่อแอป **"โปรตีนพอดี"**
  - กลาง: Segmented Pill Navigation 4 แท็บแบบเดียวกับมือถือ
  - ขวา: ปุ่ม **สลับโหมดมืด/สว่าง** + ปุ่ม **ติดตั้งแอป** (ซ่อนอัตโนมัติเมื่อเปิดในโหมด `standalone`)

### 3.3 โครงร่างหน้าจอ (Wireframe Blueprints)

#### Mobile Portrait (390 × 844) — แท็บ 2: บันทึกวันนี้
```text
┌───────────────────────────────────────┐
│  Safe Area Top (Dynamic Island/Notch) │
├───────────────────────────────────────┤
│  สวัสดีวันอาทิตย์              [🌙]   │
│  อาทิตย์ 20 ธ.ค.       (⟨) วันนี้ (⟩) │
├───────────────────────────────────────┤
│  ┌─────────────────────────────────┐  │
│  │        ╭──────────────╮         │  │
│  │       ╱   72 / 99 ก.   ╲        │  │  ← Hero Protein Ring (เด่นสุด)
│  │      │     เหลือ 27 ก.  │       │  │
│  │       ╲     (73%)      ╱        │  │
│  │        ╰──────────────╯         │  │
│  │   มื้อ 1✓  มื้อ 2✓  มื้อ 3○     │  │
│  └─────────────────────────────────┘  │
│  ┌─────────────────────────────────┐  │
│  │ ✨ Smart Nudge                  │  │
│  │ ขาดอีก 27 ก. แนะนำ นมโปรตีนสูง  │  │
│  │ 1 ขวด (28 ก.)  [+ เพิ่มทันที]   │  │
│  └─────────────────────────────────┘  │
│  [🔍 ค้นหา 50+ เมนู] [📋 คัดลอกเมื่อวาน] │
│  หมวด: [แนะนำ] [7-11] [คลีน] [พืช]    │
│  ┌───────────┐ ┌───────────┐          │
│  │ อกไก่นุ่ม  │ │ ไข่ต้ม 2  │  ← 1-Tap │
│  │ +18 ก.  + │ │ +12 ก.  + │          │
│  └───────────┘ └───────────┘          │
│  รายการวันนี้ (3 รายการ)   [+ เพิ่มเอง] │
│  • อกไก่กระเทียม   18 ก.  [1×] [×]   │
│  • ข้าวไข่เจียว     14 ก.  [1×] [×]   │
│  [ กราฟย้อนหลัง 7 วัน + ความสม่ำเสมอ ] │
├───────────────────────────────────────┤
│  [คำนวณ]  [●วันนี้]  [จัดมื้อ]  [โปรไฟล์] │
│  Safe Area Bottom (Home Indicator)    │
└───────────────────────────────────────┘
```

#### Desktop (≥ 1024px) — แท็บ 1: คำนวณเป้าหมาย (2-Column Asymmetric 7/5)
```text
┌────────────────────────────────────────────────────────────────┐
│ [โลโก้] โปรตีนพอดี      [คำนวณ] [วันนี้] [จัดมื้อ] [โปรไฟล์]    [ติดตั้ง] [🌙] │
├────────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────┐  ┌─────────────────────┐  │
│  │ 1. ข้อมูลร่างกาย                 │  │  Sticky Hero Card   │  │
│  │ [  ผู้ชาย  ]   [  ผู้หญิง  ]      │  │  เป้าหมายต่อวัน      │  │
│  │ น้ำหนัก  [-] [68.0] [+]  กก.     │  │      99 กรัม/วัน     │  │
│  │ ─────────●───────────           │  │  Optimal Range Bar  │  │
│  │ ส่วนสูง  [-] [172]  [+]  ซม.     │  │  88 ───●─── 109 ก.  │  │
│  │ อายุ     [-] [30]   [+]  ปี      │  │  แบ่ง [2][3][4][5]  │  │
│  │ ▸ เปอร์เซ็นต์ไขมัน / ตัวช่วย US Navy│  │   ~33 ก./มื้อ       │  │
│  │   (ภาวะหญิง: ปกติ/ท้อง/ให้นม)    │  │  สูตร | BMI | ตัวคูณ  │  │
│  ├─────────────────────────────────┤  │  [ไปบันทึกวันนี้ →]   │  │
│  │ 2. ระดับการออกกำลังกาย (5 ระดับ) │  └─────────────────────┘  │
│  ├─────────────────────────────────┤  ┌─────────────────────┐  │
│  │ 3. เป้าหมายหลัก (3 การ์ด)        │  │ ข้อมูลเสริม (รอง)    │  │
│  └─────────────────────────────────┘  │ BMR | TDEE | น้ำดื่ม │  │
│                                       │ แนวทางสัดส่วนมาโคร   │  │
│                                       └─────────────────────┘  │
└────────────────────────────────────────────────────────────────┘
```

---

## 4. สเปกเชิงลึกทั้ง 4 แท็บหลัก (Detailed Tab Specs)

### 4.1 แท็บ 1: คำนวณเป้าหมาย (`Calculator`)
- **Card 1: ข้อมูลร่างกาย**
  - **Sex Toggle:** 2 ปุ่มใหญ่ (`ผู้ชาย` / `ผู้หญิง`) สูง `52px` สลับธีม Accent อ่อนโยนตามเพศทันที
  - **น้ำหนัก / ส่วนสูง / อายุ:** แต่ละแถวมี **Stepper `[-]` `[input tabular-nums]` `[+]`** (ปุ่มขนาด `44×44px` แตะซ้ำได้ง่าย, ขั้นละ `0.5` กก., `1` ซม., `1` ปี) **คู่กับ Range Slider** ข้างใต้
  - **วัย 60+ Badge:** แสดงอัตโนมัติเมื่ออายุ ≥ 60 ปี พร้อมคำอธิบายสั้นๆ: *"ปรับเพิ่มอัตโนมัติเพื่อช่วยรักษามวลกล้ามเนื้อ"*
  - **Female State Selector:** แสดงเมื่อเลือก `ผู้หญิง`: `ปกติ` / `ตั้งครรภ์ (+15 ก./วัน)` / `ให้นมบุตร (+25 ก./วัน)` พร้อมลิงก์Tooltip ดูหมายเหตุ Thai DRI 2020
  - **Optional BF% + Collapsible US Navy Estimator:**
    - ช่องกรอก % ไขมัน (3–60%) + ปุ่ม `ล้าง`
    - ปุ่มพับเก็บ/เปิด: **"ไม่รู้ % ไขมัน? คำนวณด้วยสายวัด (สูตร US Navy)"**
    - ด้านในมีฟิลด์ `รอบคอ (ซม.)`, `รอบเอว (ซม.)`, และ `รอบสะโพก (ซม.)` (แสดงเฉพาะผู้หญิง) พร้อมคำแนะนำสั้นๆ เป็นจุดวัดแบบข้อความ+ไอคอนเข้าใจง่าย และปุ่ม **"นำค่านี้ไปใช้"**
    - สูตรอ้างอิง Metric (cm):
      - ชาย: `495 / (1.0324 - 0.19077 * log10(waist - neck) + 0.15456 * log10(height)) - 450`
      - หญิง: `495 / (1.29579 - 0.35004 * log10(waist + hip - neck) + 0.22100 * log10(height)) - 450`
    - *Guard:* ตรวจสอบ `waist > neck` (ชาย) หรือ `waist + hip > neck` (หญิง) และ clamp ผลให้อยู่ในช่วงสมเหตุสมผล พร้อมข้อความเตือนสุภาพหากค่าผิดปกติ
- **Card 2: ระดับการออกกำลังกาย** (5 ตัวเลือกเดิม: นั่งทำงาน / เบา / ปานกลาง / หนัก / นักกีฬา)
- **Card 3: เป้าหมายหลัก** (3 ตัวเลือกเดิม: ลดไขมัน / รักษาน้ำหนัก / สร้างกล้ามเนื้อ)
- **Sticky Live Result Card (Hero):**
  - แสดงตัวเลขเป้าหมายหลักขนาดใหญ่ (`48–60px`, `tabular-nums`, animation transition นุ่มๆ) + Badge เพศ + Badge สูตรที่ใช้ (`LBM` / `น้ำหนักปรับค่าตาม BMI` / `น้ำหนักตัวจริง`)
  - **Optimal Range Gauge:** กราฟแท่งแนวนอนแสดง `ต่ำสุด – เป้าหมาย – สูงสุด` พร้อมจุดมาร์กเกอร์ตรงกลาง
  - **Per-Meal Breakdown:** Segmented Control เลือกได้ **`2 / 3 / 4 / 5 มื้อ`** (เพิ่ม 5 มื้อสำหรับสายสร้างกล้าม/กินจุกจิก) แสดงกรัมต่อมื้อและช่วงต่อมื้อ
  - **Detail Grid 2×2:** BMI (เกณฑ์เอเชีย/ไทย), น้ำหนักอ้างอิง, ตัวคูณโปรตีน, พลังงานจากโปรตีน (`kcal`)
  - **Formula Note + Adjustment Tags:** ข้อความภาษาคนเข้าใจง่าย + CTA หลัก **"เริ่มบันทึกวันนี้ →"** (พาไปแท็บ 2) และปุ่มรอง **"รีเซ็ตค่าเริ่มต้น"**
- **การ์ดข้อมูลเสริมระดับรอง (Secondary Wellness Card):**
  - **BMR** (Mifflin-St Jeor): ชาย `10W + 6.25H - 5A + 5` / หญิง `10W + 6.25H - 5A - 161`
  - **TDEE:** `BMR × Activity Multiplier` (1.2 / 1.375 / 1.55 / 1.725 / 1.9) + แนะนำแคลอรีตามเป้าหมาย (เช่น ลดไขมัน `-300 ถึง -500 kcal` พอดีๆ / สร้างกล้าม `+250 kcal`)
  - **น้ำดื่มแนะนำ:** `33 ml/กก.` (ชาย) หรือ `30 ml/กก.` (หญิง) หรือช่วงมาตรฐาน `30–35 ml/กก./วัน` + หมายเหตุ `(+400–500 มล. ต่อชั่วโมงที่ออกกำลังกาย)`
  - **สัดส่วนมาโครโดยประมาณ:** แถบ horizontal bar โปรตีน (เน้นสีหลัก) / คาร์บ / ไขมัน (สีอ่อนไม่แย่งซีน)

### 4.2 แท็บ 2: บันทึกวันนี้ (`Daily Tracker`)
- **Date Header:** แสดงวันที่ภาษาไทย + ปุ่มย้อนกลับ/ไปข้างหน้าดูประวัติแต่ละวันได้ (แต่วันในอนาคต disable หรือเตือน)
- **Hero Protein Ring Card:**
  - SVG Circular Progress Ring ขนาดใหญ่ (`180px` บนมือถือ, `200px` บน desktop), Stroke โค้งมน (`stroke-linecap="round"`), Gradient สีตามเพศ/แบรนด์
  - ตรงกลางวงแหวน: ตัวเลขโปรตีนที่กินแล้ว **`72`** / `/ 99 ก.`, บรรทัดล่าง **`เหลือ 27 ก.`** (เมื่อครบ ≥ 100% เปลี่ยนเป็น **`ครบเป้าแล้ว! (+X ก.)`** สีเขียว Botanical Success)
  - ด้านล่างวงแหวน: **Meal Slot Dots** ตามจำนวนมื้อที่เลือก (เช่น 3 มื้อ: แสดงเป้า `~33 ก./มื้อ` และติ๊ก ✓ เมื่อบันทึกแล้ว) + ตัวเลขพลังงานรวมจากรายการที่บันทึก (ตัวเล็กเป็นข้อมูลเสริม)
- **Smart Nudge Card (Dynamic Gap Closer):**
  - คำนวณส่วนต่าง `remaining = target - consumed`
  - เมื่อ `remaining > 0`: เลือก 1–2 รายการจากคลังอาหาร (เน้น `7-11` และเมนูง่ายๆ) ที่รวมกันแล้วใกล้ `remaining` มากที่สุด (ไม่เกิน `+8 ก.` ถ้าทำได้) แสดงการ์ดอบอุ่นพร้อมปุ่ม **`+ เพิ่มชุดนี้เลย`**
  - เมื่อ `remaining <= 0`: เปลี่ยนเป็นข้อความชื่นชม + มุมมองแนะนำ **"วันนี้ครบเป้าแล้ว! ดื่มน้ำเพิ่มอีกสักแก้วเพื่อช่วยฟื้นฟูร่างกาย"**
  - *Anti-annoyance:* ถ้า `remaining <= 5` แสดงข้อความให้กำลังใจเบาๆ *"อีกนิดเดียวก็ครบเป้าแล้ว เช่น ไข่ต้ม 1 ฟองหรือน้ำเต้าหู้ครึ่งแก้ว"*
- **Quick Action Bar:**
  - ช่องค้นหาอาหาร (instant filter, รองรับภาษาไทย/คำพ้อง เช่น "ไก่", "ไข่", "เวย์", "7-11")
  - ปุ่ม **"คัดลอกจากเมื่อวาน"** (แสดง Badge บอกจำนวนรายการ/กรัมของเมื่อวาน กดครั้งเดียวคัดลอกทั้งหมดพร้อม **Undo Toast 5 วินาที** — หากเมื่อวานไม่มีข้อมูลให้ซ่อนหรือเป็น state แนะนำสั้นๆ)
  - ปุ่ม **"+ เพิ่มอาหารเอง"** (เปิด Bottom Sheet / Modal ให้กรอกชื่อ, ปริมาณโปรตีน ก., แคลอรี kcal (ไม่บังคับ), เลือกหน่วย/หมวด, Checkbox `บันทึกเป็นรายการโปรด`)
- **Category Filter Pills (Horizontal Scroll, no wrap):**
  - `รายการโปรด` | `แนะนำ` | `7-11` | `อาหารจานเดียว` | `อาหารคลีน` | `เนื้อสัตว์` | `ไข่-นม` | `โปรตีนพืช` | `เวย์/ของว่าง`
- **Quick Add Grid (1-Tap):**
  - การ์ดกระชับแสดง **ชื่อเมนู**, **ปริมาณเสิร์ฟ** (เช่น *1 ซอง 85 ก.*, *1 ขวด 350 มล.*), **+XX ก. โปรตีน** (ตัวหนาชัดเจน), **แคลอรี** (ตัวเล็กเทา), ปุ่ม `★` ปักหมุดโปรด และปุ่ม `+` ขนาด `44×44px`
  - แตะ `+` → บันทึกทันที, Ring เติมทันที, ปุ่มเปลี่ยนเป็น `✓` ชั่วคราว 800ms + Toast **"เพิ่ม [ชื่อ] +XX ก. แล้ว · [เลิกทำ]"**
- **รายการที่บันทึกวันนี้ (Logged Entries List):**
  - เรียงล่าสุดอยู่บน หรือจัดกลุ่มตามมื้อ
  - แต่ละแถวปรับจำนวนเสิร์ฟได้เร็วด้วย Chip **`0.5×` / `1×` / `1.5×` / `2×`** หรือปุ่ม `+/-` และลบได้ทันที (มี **Undo Toast** ไม่ต้องเปิด confirm modal กวนใจ)
- **กราฟย้อนหลัง 7 วัน & แบดจ์ความสม่ำเสมอ (Consistency Card):**
  - กราฟแท่ง 7 วัน (SVG, น้ำหนักเบา ไม่ต้องพึ่ง charting library ใหญ่!) มีเส้นประเป้าหมาย (Target Dashed Line)
  - แท่งที่ถึงเป้า (≥ 90%–100%): สี Primary เต็ม + ดาวเล็กๆ
  - แท่งที่กำลังบันทึก / ไม่ถึงเป้า: สี Soft Mineral (`#DDD7C9` / `#283D38`) — **ไม่ใช้สีแดง**
  - แบดจ์ Positive Reinforcement: *"สัปดาห์นี้ถึงเป้า **4 / 5 วัน** (ตั้งเป้าแบบยืดหยุ่น)"* และ *"รวมทั้งหมดที่ทำสำเร็จ **12 วัน**"* (เก็บสถิติเป็น Milestone เช่น 3 วัน, 7 วัน, 14 วัน, 30 วัน)

### 4.3 แท็บ 3: ไอเดียจัดมื้อ (`Meal Guide`)
- **Section A: แปลงเป้าหมายให้เห็นภาพจริง (Protein Equivalents):**
  - อัปเดตสดตาม `targetRounded` และ `perMeal` ของผู้ใช้ เช่น สำหรับเป้า **99 ก./วัน** (`~33 ก./มื้อ`):
    - "1 วันของคุณเทียบเท่ากับ..." การ์ดภาพ/ไอคอนสะอาดๆ เช่น `อกไก่นุ่มชิ้นใหญ่ ~3 ชิ้น (160 ก./ชิ้น)` / `ไข่ต้ม ~14 ฟอง` / `นมโปรตีนสูง 7-11 ~3.5 ขวด` / `เต้าหู้แข็ง ~4–5 ก้อน` / `เวย์โปรตีน ~4 สกู๊ป`
    - *Microcopy สำคัญ:* ใส่คำแนะนำ *"ไม่ต้องกินอย่างเดียว แนะนำผสมผสาน 2–3 แหล่งเพื่อให้ได้สารอาหารครบและไม่เบื่อ"*
- **Section B: ชุดเมนูไทยตัวอย่าง (Curated Thai Meal Plans):**
  - แท็บย่อย/Filter 4 ธีม:
    1. **ลดไขมัน** (โปรตีนสูง แคลอรีเบา อิ่มนาน)
    2. **สร้างกล้าม** (โปรตีนแน่น + คาร์บฟื้นฟูแรง)
    3. **โปรตีนพืช / มังสวิรัติ** (เต้าหู้, ถั่วเหลืองโทฟุซัง, เทมเป้, ถั่วแระญี่ปุ่น)
    4. **สะดวก 7-11 ทั้งวัน** (ซื้อครบได้ในเซเว่นสาขาหน้าปากซอย)
  - แต่ละชุดแสดงรายการ 3–4 มื้อ (เช้า / กลางวัน / ว่าง / เย็น) พร้อมกรัมโปรตีนต่อมื้อและรวมทั้งวัน + เปอร์เซ็นต์เทียบกับเป้าผู้ใช้ (เช่น *"ได้ ~98% ของเป้าคุณ"*)
  - ปุ่ม **`+ บันทึกทั้งชุดเข้าวันนี้`** (primary) และ **`+ เพิ่ม`** ข้างแต่ละมื้อแยกได้ (secondary) — แนบ Undo Toast และตัวเลื่อนดูรายการที่เพิ่ม

### 4.4 แท็บ 4: โปรไฟล์ & ติดตั้งแอป (`Profile & PWA`)
- **Summary Card สำหรับแชร์:**
  - การ์ดดีไซน์สวยสไตล์ Wellness พร้อมเป้าหมายโปรตีนต่อวัน, ช่วงค่าเหมาะสม, จำนวนมื้อ, สูตรที่ใช้, BMI, และ TDEE/น้ำดื่ม
  - ปุ่ม **"แชร์สรุป"** (เรียก `navigator.share` หากรองรับ เช่น มือถือส่งเข้า LINE ได้ทันที) + ปุ่ม **"คัดลอกข้อความ"** (Clipboard API + fallback `execCommand` เดิม)
- **PWA Install Hub (Auto-Detect):**
  - ตรวจจับสถานะจริงอัตโนมัติ:
    - **ติดตั้งแล้ว (`standalone`):** แสดง Badge สีเขียว *"ติดตั้งแอปแล้ว พร้อมใช้งานออฟไลน์ 100%"*
    - **Android Chrome / Edge (มี `beforeinstallprompt`):** แสดงปุ่มใหญ่ **"ติดตั้งลงเครื่องนี้ทันที"** เด่นชัดที่สุด
    - **iOS Safari (ตรวจจับ iPhone/iPad + ไม่ใช่ standalone):** แสดงการ์ดคู่มือ 3 ขั้นตอนพร้อมไอคอน Share (`⬆️`) → เลื่อนหา **"เพิ่มไปยังหน้าจอโฮม" (Add to Home Screen)** → แตะ **"เพิ่ม"**
    - **Desktop:** แนะนำกดไอคอนติดตั้งบนแถบ URL หรือเมนูเบราว์เซอร์
- **App Settings:**
  - เลือกธีม: **สว่าง** / **มืด** / **ตามระบบ** (อัปเดต `<meta name="theme-color">` ให้ตรงพื้น header ทันที)
  - ตั้งเป้าหมายความสม่ำเสมอรายสัปดาห์ (`3 / 4 / 5 / 6 / 7 วันต่อสัปดาห์` — ค่าเริ่มต้น **5 วัน/สัปดาห์**)
  - แสดงเวอร์ชันแอปปัจจุบัน (`v2.0.0`) + ปุ่ม/แบนเนอร์ **"มีอัปเดตใหม่ — แตะเพื่อรีเฟรช"** เมื่อ Service Worker พบเวอร์ชันใหม่
- **Data Backup & Restore (JSON — สำคัญมากสำหรับ iOS!):**
  - แบนเนอร์อธิบายภาษาคน: *"ข้อมูลทั้งหมดเก็บไว้ในเครื่องของคุณเท่านั้น เพื่อป้องกันข้อมูลหายหากเบราว์เซอร์ล้างแคช (โดยเฉพาะ iPhone Safari เมื่อไม่ได้เปิดนานเกิน 7 วัน) แนะนำให้กดสำรองข้อมูลไว้เป็นระยะ"*
  - ปุ่ม **"สำรองข้อมูล (.json)"** (ดาวน์โหลดไฟล์ชื่อ `protein-pordee-backup-YYYY-MM-DD.json`) + แสดงวันที่สำรองล่าสุด
  - ปุ่ม **"กู้คืนข้อมูลจากไฟล์ (.json)"** (ตรวจสอบโครงสร้าง schema และแสดงสรุป *"พบโปรไฟล์ + บันทึก X วัน + อาหารที่สร้างเอง Y รายการ"* ให้ผู้ใช้กดยืนยันก่อนเขียนทับ)
  - ปุ่ม **"ล้างข้อมูลทั้งหมด"** (อยู่ล่างสุด สีอันตรายอ่อน ต้องมี Confirm dialog ป้องกันกดพลาด)
- **แหล่งอ้างอิง & ข้อควรระวังทางการแพทย์:**
  - อ้างอิง **Thai DRI 2020** (สำนักโภชนาการ กรมอนามัย), **Mifflin-St Jeor**, **US Navy Method**, **เกณฑ์ BMI เอเชีย/ไทย**
  - **หมายเหตุโปร่งใสเรื่องหญิงตั้งครรภ์:** แอปยังคงบวกค่าเฉลี่ย `+15 ก./วัน` สำหรับตั้งครรภ์ และ `+25 ก./วัน` สำหรับให้นมบุตร (ตามสูตรเดิม v1.0) พร้อมหมายเหตุว่า *ตาม Thai DRI 2020 แนะนำแยกไตรมาสที่ 1 (+1 ก.), 2 (+10 ก.), 3 (+31 ก.) ควรปรึกษาแพทย์/นักกำหนดอาหารเฉพาะบุคคล*
  - **คำเตือนโรคไตเรื้อรัง (Medical Disclaimer Card):** การ์ดกรอบ Amber อ่อนอ่านชัด แนะนำผู้ป่วยโรคไตเรื้อรังที่ยังไม่ได้ฟอกไตไม่ควรใช้เกณฑ์คนทั่วไป (มักจำกัดที่ ~0.6–0.8 ก./กก./วัน ตามคำสั่งแพทย์)

---

## 5. ระบบดีไซน์ฉบับสมบูรณ์ (Design System: "Botanical Vitality")

### 5.1 Design Tokens — สีที่ผ่านการตรวจ WCAG 2.2 AA จริง

> ทุกคู่สีด้านล่างผ่านการคำนวณ **Relative Luminance Contrast Ratio** จริงแล้ว (Text ≥ `4.5:1`, UI Borders ≥ `3.0:1`)

#### Light Mode (Warm Linen + Botanical Emerald + Terracotta)
| Token Name | Hex | การใช้งาน | Contrast Ratio (ตรวจแล้ว) |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F7F5F0` | พื้นหลังหน้าเว็บหลัก (Warm Linen) | — |
| `--bg-surface` | `#FFFFFF` | พื้นการ์ด / Modal / Bottom Sheet | — |
| `--bg-subtle` | `#EFECE4` | พื้น Segment / Input / Chip ไม่เลือก | — |
| `--border-default` | `#DDD7C9` | เส้นขอบการ์ดตกแต่ง (decorative) | — |
| `--border-strong` | `#8A8270` | เส้นขอบปุ่ม/input/focus ที่ต้องการความชัด | **3.50:1** (บน canvas), **3.52:1** (`#908876` บน white) |
| `--text-primary` | `#172522` | หัวข้อ / ตัวเลขหลัก (Deep Forest Ink) | **14.56:1** (canvas) / **15.86:1** (white) |
| `--text-secondary` | `#465853` | ข้อความเนื้อหา / label | **6.93:1** (canvas) / **7.55:1** (white) |
| `--text-muted` | `#5A6A65` | คำอธิบายรอง / metadata / placeholder | **5.23:1** (canvas) / **5.70:1** (white) / **4.83:1** (subtle) |
| `--brand-primary` | `#0F6B5D` | ปุ่มหลัก / Active / Male Accent (Botanical Teal) | **6.40:1** กับตัวหนังสือขาว |
| `--brand-grad-end` | `#124F4A` | ปลาย Gradient Hero (Male) | **9.36:1** กับตัวหนังสือขาว |
| `--brand-soft` | `#E1F1ED` | พื้น badge / active choice | **7.79:1** กับ `--brand-text` (`#0B5247`) |
| `--female-primary` | `#AE443D` | Accent ผู้หญิง (Terracotta Rose-Clay) | **5.68:1** กับตัวหนังสือขาว |
| `--female-grad-end` | `#8C3630` | ปลาย Gradient Hero (Female) | **7.82:1** กับตัวหนังสือขาว |
| `--female-soft` | `#FBEAE8` | พื้น badge / active choice (Female) | **6.68:1** กับ `#8F342E` |
| `--accent-coral` | `#C24933` | Smart Nudge / Streak / Highlight | **4.89:1** กับตัวหนังสือขาว |
| `--accent-coral-soft` | `#FCECE7` | พื้นแท็ก Smart Nudge | **6.05:1** กับ `#9E3724` |
| `--status-success` | `#166534` | ครบเป้าโปรตีน / สำรองสำเร็จ (บน `#E3F3EA`) | **6.20:1** |
| `--status-amber` | `#854D0E` | ป้ายวัย 60+ / คำเตือนโรคไต (บน `#FEF3DC`) | **6.22:1** |
| `--status-danger` | `#B42318` | ล้างข้อมูลทั้งหมด / ข้อผิดพลาดจริง (บน `#FDECEC`) | **5.76:1** |

#### Dark Mode (Deep Mineral + Luminous Seafoam + Warm Terracotta)
| Token Name | Hex | การใช้งาน | Contrast Ratio (ตรวจแล้ว) |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0D1513` | พื้นหลังหน้าเว็บหลัก (Night Forest) | — |
| `--bg-surface` | `#15211E` | พื้นการ์ดหลัก (Deep Moss) | — |
| `--bg-elevated` | `#1C2C28` | พื้น Modal / Bottom Sheet / Active card | — |
| `--border-default` | `#283D38` | เส้นขอบการ์ดตกแต่ง | — |
| `--border-strong` | `#557068` | เส้นขอบปุ่ม/input ที่ต้องการความชัด | **3.08:1** (บน surface) |
| `--text-primary` | `#F2F4F1` | หัวข้อ / ตัวเลขหลัก (Parchment White) | **16.75:1** (canvas) / **14.97:1** (surface) |
| `--text-secondary` | `#B8C7C2` | ข้อความเนื้อหา (Mist Sage) | **9.45:1** (surface) |
| `--text-muted` | `#8FA39C` | คำอธิบายรอง (Muted Lichen) | **6.22:1** (surface) / **6.96:1** (canvas) |
| `--brand-primary` | `#45B8A3` | ปุ่มหลัก / Active / Ring (Luminous Seafoam) | **7.02:1** กับ `#06201B` / **6.81:1** บน surface |
| `--brand-hero-bg` | `#0F5C50` | พื้น Hero Banner (Male Dark) กับตัวขาว | **7.87:1** |
| `--brand-soft` | `#19342F` | พื้น badge / active choice | **7.33:1** กับ `#6FD1BE` |
| `--female-primary` | `#EE8B80` | Accent ผู้หญิง (Warm Terracotta Rose) | **7.38:1** กับ `#2B0E0C` / **6.81:1** บน surface |
| `--female-hero-bg` | `#8F3933` | พื้น Hero Banner (Female Dark) กับตัวขาว | **7.50:1** |
| `--female-soft` | `#342322` | พื้น badge / active choice (Female) | **7.95:1** กับ `#F4ABA3` |
| `--accent-coral` | `#F08A6E` | Smart Nudge / Streak | **7.50:1** กับ `#260D06` / **6.75:1** บน surface |
| `--status-success` | `#5FD18E` | ครบเป้าโปรตีน (บน surface) | **8.67:1** |
| `--status-amber` | `#F5C451` | ป้ายวัย 60+ / คำเตือนโรคไต (บน surface) | **10.17:1** |
| `--status-danger` | `#F98080` | ล้างข้อมูลทั้งหมด / Error (บน surface) | **6.65:1** |

### 5.2 Typography (ไทย–อังกฤษ และ Offline-First)
- **Primary Font (แนะนำให้ติดตั้งใน bundle):** **`@fontsource/anuphan`** (Weights: `400`, `500`, `600`, `700`, self-hosted WOFF2)
  - *เหตุผลทางดีไซน์ & เทคนิค:* Anuphan เป็นฟอนต์ไทยไม่มีหัว (loopless) จาก Cadson Demak ที่มีทั้งอักษรไทยและ Latin/ตัวเลขในชุดเดียวกัน โครงสร้างสะอาด ทันสมัย คมชัดบนจอมือถือ รองรับออฟไลน์ 100% โดยไม่เรียก Google Fonts CDN และเบาขนาดกว่าการโหลด 2 ฟอนต์แยกกัน (หมายเหตุ: `Plus Jakarta Sans` ไม่มีอักษรไทย จึงแนะนำใช้ `Anuphan` เดี่ยวเพื่อประหยัด precache budget บน 4G)
- **Fallback Stack (เมื่อโหลดไม่ทัน):**
  ```css
  --font-sans: "Anuphan", "IBM Plex Sans Thai", "Noto Sans Thai", "Sarabun", system-ui, -apple-system, BlinkMacSystemFont, sans-serif;
  ```
- **Thai Typographic Safety Rules:**
  - ใช้ `line-height` เผื่อสระและวรรณยุกต์บน–ล่างเสมอ (Body `1.55–1.6`, Heading `1.25–1.35`, Button/Badge อย่างน้อย `1.25` ห้าม `leading-none` กับข้อความไทย!)
  - ตัวเลขทุกตัวใน Calculator / Ring / Tracker / Tables ต้องใส่ `font-variant-numeric: tabular-nums;` เพื่อไม่ให้ตัวเลขกระตุกเวลาลาก Slider หรือเปลี่ยนค่า
- **Type Scale:**
  - `Hero Number`: `3.25rem–3.75rem` (`52–60px`), Bold `700`, `-0.025em` tracking
  - `Ring Number`: `2.5rem–3rem` (`40–48px`), Bold `700`, `tabular-nums`
  - `Page Title (H1)`: `1.375rem–1.625rem` (`22–26px`), Bold `700`
  - `Section Title (H2)`: `1rem` (`16px`), SemiBold `600`
  - `Card Body`: `0.9375rem` (`15px`), Regular `400`
  - `Caption / Label`: `0.8125rem` (`13px`) — หลีกเลี่ยงตัวหนังสือต่ำกว่า `12px` เพื่อให้อ่านง่ายสำหรับวัย 60+

### 5.3 Spacing, Radius, Elevation & Surface Atmosphere
- **Spacing Scale:** ใช้ฐาน `4px` (`4, 8, 12, 16, 20, 24, 32, 40px`)
  - Mobile horizontal padding: `16px` (`px-4`), Card padding: `20px` (`p-5`), ระยะห่างระหว่างการ์ด: `16px` (`space-y-4`)
  - Desktop horizontal padding: `24px` (`px-6`), Card padding: `24px` (`p-6`), Gap: `24px` (`gap-6`)
- **Border Radius (อบอุ่น เป็นมิตร แบบ Wellness):**
  - Cards & Hero: `20px` (`rounded-[20px]`) / Bottom Sheet top corners: `24px`
  - Buttons / Choice Tiles / Inputs: `14px` (`rounded-[14px]`)
  - Chips / Pills / Filter Tags / Badges: `9999px` (`rounded-full`)
- **Elevation (Soft Mineral Shadows, ไม่ใช่เงาดำแข็ง):**
  - Light Card: `0 1px 2px rgba(23, 37, 34, 0.04), 0 8px 24px -12px rgba(23, 37, 34, 0.08)`
  - Light Hero: `0 16px 36px -14px rgba(15, 107, 93, 0.35)` (Male) / `rgba(174, 68, 61, 0.32)` (Female)
  - Dark Card: ใช้ `border: 1px solid var(--border-default)` เป็นหลัก + เงาบางมาก `0 12px 28px -12px rgba(0, 0, 0, 0.45)`
- **Subtle Atmospheric Texture (Optional Lightweight CSS):**
  - ใช้ `radial-gradient` อ่อนๆ 1–2 จุดตรงพื้นหลังส่วนบน (`rgba(15, 107, 93, 0.06)` ในโหมดสว่าง / `0.10` ในโหมดมืด) เพื่อสร้างมิติอบอุ่นโดยไม่ต้องโหลดไฟล์ภาพพื้นหลัง

### 5.4 CSS Tokens Blueprint (พร้อมใช้ใน `src/styles/tokens.css`)

```css
:root {
  --font-sans: "Anuphan", "IBM Plex Sans Thai", "Noto Sans Thai", "Sarabun", system-ui, -apple-system, sans-serif;
  --bg-canvas: #f7f5f0;
  --bg-surface: #ffffff;
  --bg-subtle: #efece4;
  --border-default: #ddd7c9;
  --border-strong: #8a8270;

  --text-primary: #172522;
  --text-secondary: #465853;
  --text-muted: #5a6a65;

  /* Brand / Male Default */
  --accent: #0f6b5d;
  --accent-hover: #0b5247;
  --accent-on: #ffffff;
  --accent-soft: #e1f1ed;
  --accent-text: #0b5247;
  --accent-ring: rgba(15, 107, 93, 0.24);
  --accent-grad-from: #0f6b5d;
  --accent-grad-to: #124f4a;

  /* Warm Secondary */
  --coral: #c24933;
  --coral-on: #ffffff;
  --coral-soft: #fcece7;
  --coral-text: #9e3724;

  /* Semantic */
  --success: #166534;
  --success-soft: #e3f3ea;
  --amber: #854d0e;
  --amber-soft: #fef3dc;
  --danger: #b42318;
  --danger-soft: #fdecec;

  /* Radius & Motion */
  --radius-card: 20px;
  --radius-control: 14px;
  --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
  --dur-fast: 150ms;
  --dur-base: 260ms;
  --dur-ring: 600ms;

  /* Safe Areas */
  --safe-top: env(safe-area-inset-top, 0px);
  --safe-bottom: env(safe-area-inset-bottom, 0px);
  --safe-left: env(safe-area-inset-left, 0px);
  --safe-right: env(safe-area-inset-right, 0px);
  --bottom-nav-height: 64px;
}

html[data-sex="female"] {
  --accent: #ae443d;
  --accent-hover: #8f342e;
  --accent-on: #ffffff;
  --accent-soft: #fbeae8;
  --accent-text: #8f342e;
  --accent-ring: rgba(174, 68, 61, 0.22);
  --accent-grad-from: #ae443d;
  --accent-grad-to: #8c3630;
}

html.dark {
  --bg-canvas: #0d1513;
  --bg-surface: #15211e;
  --bg-subtle: #1c2c28;
  --border-default: #283d38;
  --border-strong: #557068;

  --text-primary: #f2f4f1;
  --text-secondary: #b8c7c2;
  --text-muted: #8fa39c;

  --accent: #45b8a3;
  --accent-hover: #5ecab6;
  --accent-on: #06201b;
  --accent-soft: #19342f;
  --accent-text: #6fd1be;
  --accent-ring: rgba(69, 184, 163, 0.28);
  --accent-grad-from: #0f5c50;
  --accent-grad-to: #0b4139;

  --coral: #f08a6e;
  --coral-on: #260d06;
  --coral-soft: rgba(240, 138, 110, 0.16);
  --coral-text: #f7ae99;

  --success: #5fd18e;
  --success-soft: rgba(95, 209, 142, 0.15);
  --amber: #f5c451;
  --amber-soft: rgba(245, 196, 81, 0.15);
  --danger: #f98080;
  --danger-soft: rgba(249, 128, 128, 0.15);
}

html.dark[data-sex="female"] {
  --accent: #ee8b80;
  --accent-hover: #f3a49b;
  --accent-on: #2b0e0c;
  --accent-soft: #342322;
  --accent-text: #f4aba3;
  --accent-ring: rgba(238, 139, 128, 0.28);
  --accent-grad-from: #8f3933;
  --accent-grad-to: #6e2b27;
}
```

### 5.5 แนวทางปรับโฉมไอคอนแอป PWA (สำหรับธีร์)
- **ปัญหาของไอคอนเดิม:** เป็นรูปเครื่องคิดเลขสีขาวบนพื้นฟ้า–เขียวมินต์ (`icon-192.png`) ซึ่งดูเหมือนแอปคิดเลขทั่วไป ไม่สื่อถึงสุขภาพ/โภชนาการและไม่เข้ากับโทน **Botanical Vitality**
- **ดีไซน์ไอคอนใหม่ที่แนะนำ:**
  - พื้นหลัง Gradient สี Botanical Deep Emerald (`#0F6B5D` → `#124F4A`)
  - สัญลักษณ์ตรงกลาง: **วงแหวน Progress Ring สี Warm Linen (`#F7F5F0`)** (ปลายเปิดนิดนึงแบบความคืบหน้า ~75%) ล้อมรอบ **สัญลักษณ์ใบไม้/หยดโปรตีนหรือตัว `P` สไตล์ geometric อบอุ่น** + จุดเน้นสี Warm Coral (`#F08A6E`) ที่ปลายวงแหวน
  - แยกไฟล์ชัดเจนตามมาตรฐาน `Requirement.md`:
    - `icon-192.png` / `icon-512.png` (`purpose: "any"`)
    - `icon-maskable-192.png` / `icon-maskable-512.png` (`purpose: "maskable"`, โลโก้อยู่ใน **safe zone 80%** ตรงกลาง พื้นเต็มขอบไม่เว้นขอบขาว)
    - `apple-touch-icon.png` (`180×180`, พื้นทึบไม่มีความโปร่งใส)

---

## 6. มาตรฐาน PWA Mobile Native Feel, Accessibility & Motion

### 6.1 Safe Area & Viewport Rules
- ใน `<head>` ต้องระบุ:
  ```html
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <meta name="theme-color" content="#f7f5f0" id="themeColorMeta" />
  <meta name="apple-mobile-web-app-capable" content="yes" />
  <meta name="apple-mobile-web-app-status-bar-style" content="default" />
  <meta name="apple-mobile-web-app-title" content="โปรตีนพอดี" />
  ```
- *หมายเหตุ:* ใน Light mode ตั้ง `theme-color` เป็น `#f7f5f0` (ตรงพื้น canvas), Dark mode เป็น `#0d1513` เพื่อรอยต่อเนียนกับ status bar มือถือ
- CSS Rules:
  - Header บน: `padding-top: max(12px, env(safe-area-inset-top));`
  - Bottom Tab Bar: `padding-bottom: max(8px, env(safe-area-inset-bottom));`
  - พื้นที่ scroll หลัก (`main`): `padding-bottom: calc(var(--bottom-nav-height) + var(--safe-bottom) + 28px);` บนมือถือ เพื่อไม่ให้เนื้อหาท้ายหน้าถูกบังใต้ Tab Bar
  - Toast Notification: วางเหนือ Bottom Tab Bar `bottom: calc(var(--bottom-nav-height) + var(--safe-bottom) + 12px);`
  - ปิด `overscroll-behavior-y: contain;` บน modal/sheet เพื่อไม่ให้ดึงรีเฟรชหน้าซ้อน
  - Input font-size **≥ `16px`** บนมือถือเสมอ (ป้องกัน iOS Safari ซูมหน้าจออัตโนมัติเวลาแตะช่องกรอก!)

### 6.2 Accessibility (WCAG 2.2 Level AA+)
- **Touch Target:** ปุ่ม interactive ทุกปุ่ม (โดยเฉพาะ `+/-`, Quick Add `+`, Bottom Tab, Filter Pills, Close Modal) ≥ **`44×44 px`**
- **Focus Visible:** วง Focus ring `outline: 2px solid var(--accent); outline-offset: 2px;` สำหรับ Keyboard / Switch Control
- **Screen Reader & Live Updates:**
  - ปุ่ม toggle ทุกปุ่มใช้ `aria-pressed="true/false"`
  - Progress Ring ใช้ `role="progressbar"` พร้อม `aria-valuenow`, `aria-valuemin="0"`, `aria-valuemax`, `aria-label`
  - Toast / การบันทึกอาหารใช้ `role="status" aria-live="polite"`
  - Navigation Bottom Bar ใช้ `<nav aria-label="เมนูหลัก">` และแท็บที่เปิดอยู่ใช้ `aria-current="page"`
- **Reduced Motion:** เคารพ `@media (prefers-reduced-motion: reduce)` โดยลด transition และปิด celebration confetti/bounce

### 6.3 Motion & Micro-interactions
- **Hero Ring Fill:** `stroke-dashoffset` transition `600ms cubic-bezier(0.22, 1, 0.36, 1)`
- **Quick Add Tap Feedback:** ปุ่ม `+` ยุบเล็กน้อย (`scale(0.92)` 120ms) แล้วเด้งเป็นเครื่องหมาย `✓` สี Success พร้อม Toast ที่มีปุ่ม **`เลิกทำ`** อยู่ `5 วินาที`
- **Goal Reached (100%):** แอนิเมชัน Ring Pulse นุ่มๆ 1 ครั้ง + จุดประกาย CSS เล็กๆ (ไม่ต้องลงไลบรารี confetti หนักๆ) + ข้อความชื่นชม
- **Tab Transition:** Fade + subtle translateY (`8px → 0`, `200ms`) เพื่อความรู้สึกแอป Native โดยไม่หน่วง
- **Numeric Value Change:** สลับตัวเลขแบบลื่นๆ (smooth lerp หรือ subtle flash highlight `150ms`) ไม่กระตุกด้วย `tabular-nums`

### 6.4 Empty, Offline, Success & Error States (Tone of Voice อบอุ่น ไม่กดดัน)
| สถานะ | ข้อความแนะนำ (Copywriting) | CTA |
| :--- | :--- | :--- |
| **Tracker ว่าง (ยังไม่ได้บันทึกวันนี้)** | *"พร้อมเริ่มต้นวันใหม่แล้ว! แตะเพิ่มเมนูแรกด้านล่าง หรือคัดลอกจากเมื่อวานได้เลย"* | `ดูเมนู 7-11` / `คัดลอกเมื่อวาน` |
| **ค้นหาอาหารไม่เจอ** | *"ยังไม่พบเมนูนี้ในคลัง เพิ่มเก็บไว้ใช้ครั้งต่อไปได้เลยนะ"* | `+ เพิ่มอาหารเอง` |
| **ครบเป้า 100%** | *"เยี่ยมมาก! วันนี้เติมโปรตีนครบเป้าแล้ว กล้ามเนื้อขอบคุณแน่นอน"* | `ดูสรุป 7 วัน` |
| **ออฟไลน์ (Offline Badge)** | *"ออฟไลน์อยู่ — ยังคำนวณและบันทึกได้ตามปกติ"* (Pill เล็กๆ ไม่บังหน้า) | — |
| **มีเวอร์ชันใหม่ (SW Update)** | *"มีเวอร์ชันใหม่พร้อมฟีเจอร์ที่ดียิ่งขึ้น"* | `อัปเดตเลย` |
| **ยังไม่ได้สำรองข้อมูล > 14 วัน** | *"บันทึกมาครบหลายวันแล้ว สำรองข้อมูลเก็บไว้กันหายสักนิดไหม?"* | `สำรอง JSON` |
| **Import JSON ผิดรูปแบบ** | *"อ่านไฟล์นี้ไม่สำเร็จ กรุณาเลือกไฟล์สำรอง (.json) ที่ดาวน์โหลดจากแอปนี้"* | `เลือกไฟล์ใหม่` |

---

## 7. สเปกส่งมอบงานให้ทีมพัฒนา (Handoff Checklist)

### 7.1 สำหรับ **เมย์** (Principal Frontend Engineer)
- ติดตั้ง **`@fontsource/anuphan`** (weights 400, 500, 600, 700) เพื่อออฟไลน์ 100% — ไม่ใช้ `<link>` Google Fonts หรือ Tailwind CDN
- สร้างไฟล์ token จาก Section 5.4 (`src/styles/tokens.css`) และผูกกับ Tailwind CSS config
- พัฒนา 4 แท็บ + Responsive Navigation (Mobile Bottom Tab Bar + Desktop Top Segmented Pill Bar)
- เคารพกฎ: Safe-area (`viewport-fit=cover` + `env(safe-area-inset-*)`), Touch target `≥ 44px`, Input font-size `≥ 16px` บนมือถือ, `tabular-nums`, Undo Toast 5 วินาที, และ `prefers-reduced-motion`
- ใช้ **inline SVG** สำหรับ Progress Ring และ 7-Day Bar Chart (เบา ไม่ต้องลง chart library หนัก)
- รักษาความสะอาดของ visual hierarchy: Hero Ring / Target Grams เด่นสุดเสมอ และ **ห้ามใช้สีแดงตำหนิเวลาทานโปรตีนไม่ครบเป้า**

### 7.2 สำหรับ **นนท์** (Principal Backend & Full-stack Engineer — Domain / Data)
- รักษาสูตร **Smart Hybrid Protein** เดิม 100% และ migrate `localStorage` key `smart_protein_calc_v1` มาได้โดยไม่ทำข้อมูลผู้ใช้เดิมหาย
- รองรับฟังก์ชันเพิ่มเติมตามที่ออกแบบ:
  - `estimateBodyFatUsNavy(sex, heightCm, waistCm, neckCm, hipCm?)` พร้อม guard validation
  - `calculateWellnessMetrics()` → BMR (Mifflin-St Jeor), TDEE, Suggested Water (ml/day), Macro Split
  - `suggestSmartNudge(remainingGrams, foods)` → เลือก 1–2 รายการ (เน้น `7-11` / easy items) ให้ใกล้ `remainingGrams` ที่สุด
  - `getProteinEquivalents(targetGrams, perMealGrams)` → เทียบอาหารจริง 4–6 รายการ
  - `exportBackupJson()` / `validateAndImportBackupJson(raw)` พร้อม schema version check
- คลังอาหารไทย (`50+` รายการ) ครอบคลุม 7 หมวด: `7-11`, `อาหารจานเดียว`, `อาหารคลีน`, `เนื้อสัตว์`, `ไข่-นม`, `โปรตีนพืช`, `เวย์/ของว่าง` (ตัวอย่างค่า 7-11 อ้างอิงคร่าวๆ: อกไก่นุ่มชิ้นใหญ่ `34 ก. / 160 kcal`, อกไก่นุ่มซองเล็ก `18 ก. / 85 kcal`, สันในไก่นุ่ม `16 ก. / 80 kcal`, ไข่ต้ม 2 ฟอง `13 ก. / 150 kcal`, นมโปรตีนสูง 350 มล. `28–30 ก. / 180 kcal`, นมถั่วเหลืองโปรตีนสูง `28 ก. / 160 kcal`, ไข่ตุ๋นคัพ `8 ก. / 110 kcal`)
- ชุดเมนูตัวอย่าง **4 ธีม** (`ลดไขมัน`, `สร้างกล้าม`, `โปรตีนพืช`, `สะดวก 7-11`) พร้อม mapping `foodId` และ `servings` ที่กดบันทึกทั้งชุดได้ทันที

### 7.3 สำหรับ **ธีร์** (Principal DevOps & Cloud Engineer)
- ออกแบบ/เจนไอคอน PWA ใหม่ตามแนวทาง **Botanical Vitality** (Section 5.5): แยก `any` (`192`, `512`), `maskable` (`192`, `512`, safe zone 80%), และ `apple-touch-icon` (`180`)
- ตั้งค่า `manifest.json` (`background_color: "#f7f5f0"`, `theme_color: "#0f6b5d"`, `display: "standalone"`, `shortcuts`: คำนวณเป้าหมาย / บันทึกวันนี้)
- ตั้งค่า `vite-plugin-pwa` (Workbox) ให้ precache ไฟล์ `.woff2` ของ `@fontsource/anuphan` ทั้งหมดเพื่อให้ฟอนต์สวยแม้ออฟไลน์ 100%

### 7.4 เกณฑ์ตรวจรับสำหรับ **มิ้นท์** (QA/Security) & **เบลล์** (UAT)
- ทดสอบบน Viewport 4 ขนาด: `390×844` (iPhone 14/15), `360×800` (Android), `768×1024` (iPad), `1440×900` (Desktop)
- ตรวจ Zero Overflow แนวนอน, ไม่บังเนื้อหาใต้ Bottom Tab Bar, ไม่มี iOS zoom เมื่อแตะ input
- ทดสอบ **Offline Mode 100%** (ตัด Network ใน DevTools แล้ว reload — ฟอนต์, สี, สูตร, คลังอาหาร, Tracker ต้องทำงานครบ)
- ทดสอบ Export/Import JSON (รวมเคสไฟล์เสีย / XSS payload ในชื่ออาหารที่เพิ่มเองต้อง escape ปลอดภัย)
- ตรวจ Contrast และ Keyboard navigation (Tab / Enter / Space / Focus ring ชัด) ทั้ง Light & Dark, Male & Female

---

## 8. แหล่งอ้างอิงที่ใช้ในการวิจัย
1. สำนักโภชนาการ กรมอนามัย กระทรวงสาธารณสุข — *ปริมาณสารอาหารอ้างอิงที่ควรได้รับประจำวันสำหรับคนไทย พ.ศ. 2563 (Thai DRI 2020)*
2. Mifflin MD, St Jeor ST et al. (1990) — *A new predictive equation for resting energy expenditure in healthy individuals*
3. Hodgdon & Beckett — *US Navy Circumference-Based Body Fat Estimation (Metric cm)*
4. Apple WebKit ITP / PWA Documentation — *7-day cap on script-writable storage & Home Screen standalone exception*
5. W3C **WCAG 2.2 Level AA** — *Success Criterion 1.4.3 (Contrast Minimum), 1.4.11 (Non-text Contrast), 2.5.8 (Target Size)* + iOS HIG `44pt` touch targets
6. Cadson Demak / Fontsource — **`@fontsource/anuphan`** (Loopless Thai+Latin bilingual UI typeface)
