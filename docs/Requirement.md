# ข้อกำหนดโครงการ (Requirement) — ProteinCalculator PWA v2.0

## 1. เป้าหมายโครงการ
ยกระดับเว็บแอปต้นแบบ `ProteinCalculator` (`D:\Project-tool\protein-calculator-pwa\ProteinCalculator`) ให้เป็นเว็บแอปพลิเคชันแบบ **Progressive Web App (PWA) ระดับโปรดักชัน** ที่:
- ใช้งานได้ลื่นไหลทั้งบนเบราว์เซอร์ (Desktop, Tablet, Mobile) และติดตั้งลงหน้าจอหลักของมือถือ **Android (Chrome/Edge)** และ **iOS (Safari)** ได้เสมือนแอปเนทีฟ
- ทำงานได้ **ออฟไลน์ 100%** (ไม่มีการพึ่งพา Tailwind CDN หรือทรัพยากรภายนอกที่ทำให้หน้าเว็บพังเมื่อไม่มีอินเทอร์เน็ต)
- ผ่านการวิจัย UX/UI สำหรับ **กลุ่มผู้รักสุขภาพในไทย** ให้ใช้งานง่าย สวยงาม ทันสมัย น่าเปิดใช้งานทุกวัน
- รักษาความแม่นยำของ **สูตรไฮบริดอัจฉริยะ (Smart Hybrid Protein Formula)** เดิมครบถ้วน และคงความเข้ากันได้กับข้อมูลเดิมใน `localStorage` (`smart_protein_calc_v1`)
- เสริมฟีเจอร์ที่มีคุณค่าจริงสำหรับคนรักสุขภาพ และพร้อมสำหรับดีพลอยขึ้นโฮสติ้งฟรี (GitHub Pages / Vercel / Netlify) ทันที

## 2. ขอบเขตฟีเจอร์หลัก (v2.0.0)
1. **เครื่องคำนวณโปรตีนสูตรไฮบริด (Smart Calculator):**
   - สูตรเดิม 3 โหมด (LBM เมื่อกรอก % ไขมัน / Adjusted Body Weight เมื่อ BMI ≥ 25 / Actual Weight เมื่อ BMI < 25) + เกณฑ์ BMI เอเชีย/ไทย + แยกชาย-หญิง + ปรับเพิ่มวัย 60+ + ภาวะตั้งครรภ์ (+15 ก.) / ให้นมบุตร (+25 ก.) + 5 ระดับกิจกรรม + 3 เป้าหมาย + แบ่งมื้อ 2–5 มื้อ
   - เพิ่มตัวช่วยประเมิน % ไขมัน (US Navy Method) สำหรับคนที่ไม่ทราบ % ไขมันตัวเอง
   - เพิ่มข้อมูลเสริมที่เป็นประโยชน์: BMR / TDEE / แนวทางสัดส่วนพลังงาน และปริมาณน้ำดื่มแนะนำต่อวัน
2. **บันทึกโปรตีนประจำวัน (Daily Protein Tracker):**
   - Progress Ring แสดงปริมาณโปรตีนที่กินแล้วเทียบกับเป้าหมาย + กรัมที่เหลือ
   - Smart Nudge แนะนำเมนูที่ช่วยเติมโปรตีนส่วนที่ขาดให้ครบเป้า
   - คลังอาหารไทยโปรตีนสูง 50+ รายการ (อาหารจานเดียว, อาหารคลีน, สินค้า 7-11, เนื้อสัตว์, ไข่-นม, โปรตีนพืช/มังสวิรัติ, เวย์และของว่าง) กดบันทึกใน 1 แตะ + ค้นหา/กรองหมวด + เพิ่มอาหารเอง + คัดลอกรายการจากเมื่อวาน
   - กราฟย้อนหลัง 7 วัน + สถิติความสม่ำเสมอ (Positive Reinforcement)
3. **ไอเดียจัดมื้อและเทียบอาหาร (Meal Guide & Equivalents):**
   - แปลงเป้าหมายต่อวัน/ต่อมื้อให้เห็นภาพจริงในหน่วยอาหารไทยที่คุ้นเคย
   - ชุดตัวอย่างมื้ออาหารตามเป้าหมาย (ลดไขมัน / สร้างกล้าม / โปรตีนพืช / สะดวก 7-11) พร้อมปุ่มบันทึกเข้าวันนี้ได้ทันที
4. **โปรไฟล์ แชร์ สำรองข้อมูล และติดตั้งแอป (Profile & PWA Hub):**
   - แชร์/คัดลอกสรุปเป้าหมาย (Web Share API + Clipboard fallback)
   - สำรองและกู้คืนข้อมูลเป็นไฟล์ JSON (ป้องกัน iOS WebKit ล้างแคช)
   - คู่มือติดตั้งแอปแบบตรวจจับอุปกรณ์อัตโนมัติ (Android Chrome native prompt / iOS Safari Add to Home Screen / Desktop)
   - สลับโหมดสว่าง/มืด และแจ้งเตือนเมื่อมีอัปเดตเวอร์ชันใหม่

## 3. มาตรฐานคุณภาพและการดีพลอย
- **Performance & Lightweight:** Vite + React + TypeScript + Tailwind CSS compiled local (bundle เบา โหลดไวบน 4G)
- **PWA Compliance:** Manifest ครบ (`any` + `maskable` icons แยกกัน, `shortcuts`, `standalone`), iOS `apple-touch-icon` + `viewport-fit=cover` + `safe-area-inset`, Service Worker Workbox precache ออฟไลน์ 100%
- **Testing & QA:** Unit tests ครบทุกสูตรคำนวณ/Storage + Component tests + Typecheck + Production build + QA & Security review + Browser UAT ทั้ง Desktop และ Mobile viewport (390×844)
- **Deploy Ready:** รองรับ GitHub Pages (`.github/workflows/deploy-pages.yml`), Vercel (`vercel.json`), และ Netlify (`netlify.toml`) ด้วย relative base `./`
