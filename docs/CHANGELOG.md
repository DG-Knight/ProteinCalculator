# บันทึกการเปลี่ยนแปลง (CHANGELOG) — ProteinCalculator PWA

## [2.0.0] — 2026-12-20
### เพิ่มฟีเจอร์ใหม่ (Added)
- **ยกระดับเป็น Production PWA เต็มรูปแบบ:** เปลี่ยนจากไฟล์ HTML เดี่ยวที่ใช้ Tailwind CDN เป็นระบบ build ด้วย Vite 8 + React 19 + TypeScript + Tailwind CSS v4 (compiled local) + `vite-plugin-pwa` (Workbox precache 27 ไฟล์, ทำงานออฟไลน์ 100%, แถบแจ้งเตือนอัปเดตเวอร์ชันใหม่)
- **Design System "Botanical Vitality":** โทนสีสายสุขภาพสบายตาผ่านเกณฑ์ Contrast WCAG 2.2 AA ทั้งโหมดสว่างและมืด พร้อมแยกโทนชาย (Botanical Teal) / หญิง (Terracotta Rose-Clay), ฟอนต์ไทย `@fontsource/anuphan` ฝังในเครื่อง, รองรับ `viewport-fit=cover` และ `env(safe-area-inset-*)` สำหรับ iPhone
- **แท็บคำนวณเป้าหมาย (`#calculator`):** เพิ่ม Stepper `+/-` คู่ Slider, ตัวช่วยประเมิน % ไขมันสูตร **US Navy** แบบพับเก็บได้, แบ่งมื้อ 2–5 มื้อ, และการ์ดข้อมูลเสริม **BMR / TDEE / Macro Split** (พร้อม guardrail งดลดแคลอรีช่วงตั้งครรภ์/ให้นม) + ปริมาณน้ำดื่มแนะนำต่อวัน
- **แท็บบันทึกวันนี้ (`#tracker`):** Hero Progress Ring, **Smart Nudge** แนะนำอาหารไทย/7-11 ปิดเป้า, บันทึกน้ำดื่ม `+250 มล.`, คลังอาหารไทยโปรตีนสูง **60 รายการ** (7 หมวด), เพิ่มอาหารเอง, คัดลอกจากเมื่อวาน (คุมเพดาน 100 รายการ/วัน), ปุ่มเลิกทำ (Undo 5 วินาที), และกราฟย้อนหลัง 7 วันพร้อมแบดจ์ความสม่ำเสมอ
- **แท็บไอเดียจัดมื้อ (`#meals`):** เทียบเป้าหมายเป็นอาหารไทยจริง (ต่อวัน / ต่อ 1 มื้อ) พร้อมชุดเมนูแนะนำ **6 ธีม** ที่กดบันทึกทั้งชุดเข้าวันนี้ได้ในแตะเดียว
- **แท็บโปรไฟล์ & ศูนย์ PWA (`#profile`):** แชร์สรุปผ่าน Web Share API (พร้อม Clipboard + `execCommand` fallback), คู่มือติดตั้งแยก Android Chrome / iOS Safari อัตโนมัติ, สลับธีม สว่าง/มืด/ตามระบบ, ระบบสำรอง/กู้คืนไฟล์ `.json` พร้อมกล่อง Preview & Confirm และตรวจความปลอดภัย (จำกัดขนาด ≤ 2MB, ป้องกัน prototype pollution ทุกระดับลึก, ตรวจชนิดตัวเลขเข้มงวด)
- **ชุดไอคอน PWA และไฟล์ดีพลอยครบ 3 แพลตฟอร์ม:** ไอคอนโทน Botanical Vitality ครบ 6 ไฟล์ (แยก `any` กับ `maskable` safe zone ~67% และ `apple-touch-icon` พื้นทึบ) พร้อม `.github/workflows/deploy-pages.yml` (GitHub Pages), `vercel.json` และ `netlify.toml` (Security Headers, CSP, Cache-Control)
- **ชุดทดสอบอัตโนมัติ (Automated Tests):** 42 tests ครอบคลุม Domain Engine (Parity 100% กับ v1.0.0), Date Utils (UTC+7 safe), Thai Foods, Storage/Migration/Backup Security และ Integration/Component Tests

### ปรับปรุงและแก้ไข (Changed & Fixed)
- **ปรับแก้ UI มือถือจากภาพใช้งานจริง (ทีมพลอย & คินร่วมออกแบบ):**
  - ย้ายแถบสรุปเป้าหมายย่อในหน้าคำนวณจาก Sticky ด้านบน (ที่ชนขอบ `TopNav` และบังการ์ด BMI) ลงมาเป็น **Floating Pill เหนือแถบล่าง** ในระยะนิ้วโป้ง พร้อมซ่อนอัตโนมัติทันทีเมื่อเลื่อนลงถึงการ์ดผลลัพธ์/BMI/BMR, ใช้ `--header-offset` วัดความสูงจริงของแถบหัวผ่าน `ResizeObserver` และแก้ข้อความไม่ให้วงเล็บซ้อน
  - เพิ่มช่องว่างด้านบน `8px` และขอบข้างใน `BottomNav` (ปรับ `--bottom-nav-height: 72px`) ให้ปุ่ม Active มีระยะห่างบน-ล่างสมดุลไม่ชนเส้นขอบบน
  - เพิ่มไอคอนหน้าหัวข้อ `BMR` ให้แนวตัวเลขเรียงเสมอกับ `TDEE` และ `น้ำดื่ม`
- **All-Hands Mobile Production Readiness Blitz (ทีม 7 คนทดสอบและแก้ครบทุกจุด):**
  - แก้ Blocker ข้ามแท็บ: เป้าโปรตีนของ **วันนี้** ใน `#tracker` ซิงค์ตามการแก้ข้อมูลใน `#calculator` ทันทีแม้มีรายการอาหารบันทึกแล้ว (โดยคง snapshot วันย้อนหลังไว้ไม่เปลี่ยน)
  - แก้ High Input UX: ช่องกรอกน้ำหนัก ส่วนสูง อายุ และ % ไขมัน รองรับการลบว่างและพิมพ์ตัวเลขตรงๆ โดยไม่เด้งกลับค่าต่ำสุดระหว่างพิมพ์
  - แก้ Medium Backup Restore: การกู้คืนไฟล์สำรอง `.json` หลังรีเซ็ตหรือบนอุปกรณ์ใหม่จะกู้คืนโปรไฟล์กลับมาครบทุกฟิลด์ และนับจำนวนวันใน Preview เฉพาะวันที่มีรายการจริง
  - แก้ Medium PWA/Mobile UX & A11y: เปิดแสดงป้าย **"ออฟไลน์"** บนจอมือถือ 390px, ใช้ `favicon.svg` คมชัดบนแถบหัว/Modal, เก็บ Browser History (`pushState`) ให้กด Back บนมือถือย้อนแท็บได้, ปุ่มเปลี่ยนวันใช้ functional updater รองรับการแตะรัว, เพิ่มแถบสรุปเป้าหมายย่อแบบ Sticky บนมือถือในหน้าคำนวณ, ขยาย Touch Target ทุกปุ่มหลักเป็น `≥ 44×44px` พร้อมปุ่ม `- / +` ปรับเสิร์ฟได้ถึง `10×`, จัดแถวรายการอาหารบนจอ 360px ไม่ให้ปุ่มลบตกบรรทัด, ทำหัว Modal sticky บนจอแนวนอนเตี้ยและขยาย dropdown หมวดหมู่เต็มแถว, ปรับ `--amber` (`#854d0e` Contrast 6.22:1) และปุ่มมื้ออาหาร (`rgba(0,0,0,0.22)`) ผ่าน WCAG AA ครบ 100%, clamp `aria-valuenow` ของ ProgressRing และแก้คำบรรยายชุดลดไขมันให้ตรง `~102 ก.`
- แก้ต้นเหตุไดอะลอก "เพิ่มอาหารเอง" ไปอยู่ด้านล่างสุดของหน้าจอมือถือ: ยกเลิก `transform` ค้างจาก `.animate-tab-enter` (`animation-fill-mode: both` ซึ่งสร้าง CSS containing block ทับ `position: fixed`), ย้าย Modal ทั้งหมด (`TrackerTab` เพิ่มอาหารเอง และ `PwaInstallModal`) ไปเรนเดอร์ผ่าน `ReactDOM.createPortal(..., document.body)` พร้อมล็อก scroll พื้นหลัง, `max-h-[calc(100dvh-2rem)] overflow-y-auto` และ safe-area padding เพื่อให้อยู่กลางหน้าจอทุกขนาดและทุกตำแหน่งการเลื่อน
- ปรับรองรับหน้าจอแท็บเล็ตเต็มรูปแบบ (iPad / Android Tablet ทั้งแนวตั้ง `768×1024`, `820×1180` และแนวนอน `1024×768`): เปลี่ยน `manifest.orientation` เป็น `'any'` ให้หมุนจอได้อิสระ, ปรับ `TopNav` ไม่ให้แบรนด์และปุ่มตัดบรรทัดที่ 768px, ปรับ `CalculatorTab` / `TrackerTab` / `MealsTab` ให้แสดงเลย์เอาต์ 2 คอลัมน์สมดุลตั้งแต่ `md:` (768px) พร้อมไม่ตัดชื่ออาหารใน Smart Nudge และปุ่ม CTA
- ลบการพึ่งพา Tailwind CDN และลบไฟล์ต้นแบบ v1 ซ้ำซ้อน (`manifest.json`, `sw.js`, `icons/`, `README.txt` → `README.md`)
- รักษา backward compatibility โดยโอนข้อมูลเก่าจาก `localStorage` คีย์ `smart_protein_calc_v1` มาเป็น schema v2 โดยไม่ลบคีย์เดิม
- ปรับ `workbox.globPatterns` ไม่ให้ precache ไอคอน/manifest ซ้ำซ้อน ลดขนาด precache ลงเหลือ 27 ไฟล์ (575.51 KiB)

## [1.0.0] — ต้นฉบับเดิม
- เว็บแอปคำนวณโปรตีนหน้าเดียว (`index.html`) สูตร Smart Hybrid 3 โหมด พร้อม `manifest.json` และ `sw.js` พื้นฐาน
