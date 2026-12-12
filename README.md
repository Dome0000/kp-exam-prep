# พร้อมสอบ ก.พ. (`kp-exam-prep`)

> **คำชี้แจงสำคัญ:** เว็บไซต์นี้ไม่ใช่เว็บไซต์ทางการของสำนักงาน ก.พ. เนื้อหา บทเรียน และข้อสอบทั้งหมดจัดทำขึ้นใหม่เพื่อการศึกษาและฝึกฝนด้วยตนเองเท่านั้น

เว็บแอปพลิเคชันติวข้อสอบ ฝึกทำโจทย์ แฟลชการ์ดกฎหมาย และจำลองสอบเสมือนจริงสำหรับการสอบแข่งขันเพื่อวัดความรู้ความสามารถทั่วไป (**สอบ ก.พ. ภาค ก.**) พัฒนาเป็น Static SPA ไม่ต้องใช้เซิร์ฟเวอร์หลังบ้าน รองรับการใช้งานออฟไลน์ (PWA) และออกแบบด้วยสถาปัตยกรรม **Exam Pack** เพื่อให้เพิ่มชุดข้อสอบ **ภาค ข.** (ความรู้ความสามารถที่ใช้เฉพาะตำแหน่ง) ได้ในอนาคตโดยไม่ต้องแก้ไขโค้ดแกนกลาง

- **Live Demo (GitHub Pages):** [https://dome0000.github.io/kp-exam-prep/](https://dome0000.github.io/kp-exam-prep/)

---

## ภาพหน้าจอการใช้งานจริง (Screenshots)

| แดชบอร์ดเตรียมสอบ (Desktop) | ฝึกทำโจทย์ตารางข้อมูล (Split-View) |
| :---: | :---: |
| ![แดชบอร์ดเตรียมสอบ](docs/screenshots/dashboard-desktop.png) | ![ฝึกทำโจทย์ตารางข้อมูล](docs/screenshots/practice-split-view.png) |

| ห้องสอบจำลองโหมดโฟกัส (Focus Mode) | แฟลชการ์ดมาตรากฎหมาย (SM-2) |
| :---: | :---: |
| ![ห้องสอบจำลองโหมดโฟกัส](docs/screenshots/mock-exam-focus.png) | ![แฟลชการ์ดมาตรากฎหมาย](docs/screenshots/law-flashcards.png) |

<details>
<summary>มุมมองมือถือ (Mobile 390px)</summary>

![มุมมองมือถือ](docs/screenshots/dashboard-mobile.png)

</details>

---

## ความสามารถหลัก

- **ตั้งเป้าหมายและทดสอบวัดระดับ (Onboarding & Placement Test):** กำหนดวันสอบเป้าหมาย ระดับวุฒิ (ป.ตรี / ป.โท) และทำแบบทดสอบวัดระดับ 18 ข้อ เพื่อวิเคราะห์จุดอ่อนตั้งแต่วันแรก
- **แดชบอร์ดอัจฉริยะ (Dashboard):** นับถอยหลังวันสอบ ความต่อเนื่องในการอ่าน (Streak) **งานแนะนำวันนี้ (Today's Tasks)** และ **3 หัวข้อที่ควรเร่งปรับปรุง**
- **คลังข้อสอบจัดทำใหม่ 500 ข้อ + บทเรียน 16 บทเรียน (Markdown):** รองรับการสุ่มชุดสอบเต็มรูปแบบไม่ซ้ำกันอย่างน้อย 5 ชุดตาม `blueprint.json` พร้อมบทเรียนสรุปหลักการ สูตรลัด เทคนิคทำโจทย์ให้เร็ว และตัวอย่างโจทย์ครบทั้ง 3 วิชาหลัก
- **ฝึกทำโจทย์รายหัวข้อ + โจทย์สุ่มไม่จำกัด (Procedural Generator):** กรองตามวิชา หัวข้อ ระดับความยาก (1–3) และจำนวนข้อ พร้อมระบบสร้างโจทย์สุ่ม **อนุกรม** (12 รูปแบบ) และ **ร้อยละ** (9 รูปแบบ) แบบกำหนด Seed และตรวจคำตอบอัตโนมัติได้ไม่จำกัด
- **จำลองสอบเสมือนจริงโหมดโฟกัส (Mock Exam Focus Mode):** สุ่มข้อสอบตาม `blueprint.json` จับเวลาจริง 180 นาที (หรือมินิเทสต์/แยกวิชา) รองรับคีย์ลัด (`1–4` เลือกตอบ, `F` ปักธง, `←/→` เปลี่ยนข้อ) ระบบป้องกันการปิดหน้าต่างโดยไม่ตั้งใจ บันทึกอัตโนมัติลง IndexedDB และ **แชร์ชุดสอบผ่านลิงก์ Seed** ได้
- **รายงานผลสอบละเอียด:** แสดงผลผ่าน/ไม่ผ่านรายวิชาตามเกณฑ์ ก.พ. คะแนนรายหัวข้อ **เวลาเฉลี่ยต่อข้อ** และเฉลยละเอียดทุกข้อ
- **ศูนย์ทบทวน (Review Hub):** คลังข้อที่ทำผิด, ระบบทบทวนแบบเว้นระยะ **SM-2 Spaced Repetition**, ข้อสอบที่บันทึกไว้ และ **แฟลชการ์ดมาตรากฎหมาย 25 ใบ**
- **รองรับการอ่านและออฟไลน์ (PWA):** โหมดสว่าง/มืด ปรับขนาดตัวอักษร 3 ระดับ ฟอนต์ `IBM Plex Sans Thai` แบบออฟไลน์ และส่งออก/นำเข้าข้อมูลสำรองแบบ JSON

---

## เทคโนโลยีที่ใช้ (Tech Stack)

- **Frontend:** Vite + React 19 + TypeScript (Strict Mode)
- **Styling & UI:** Tailwind CSS + shadcn/ui (Radix UI Primitives) + Lucide Icons + `@fontsource/ibm-plex-sans-thai`
- **Routing & State:** React Router (`HashRouter`) + Zustand
- **Persistence & Validation:** IndexedDB via Dexie + Zod
- **PWA & Testing:** `vite-plugin-pwa` + Vitest + Testing Library + Playwright + ESLint + Prettier

---

## การติดตั้ง รัน และ Deploy

```bash
# 1. ติดตั้งแพ็กเกจ
npm install

# 2. รันเซิร์ฟเวอร์สำหรับพัฒนา
npm run dev

# 3. ตรวจสอบความถูกต้องทั้งหมดก่อนส่งโค้ด
npm run lint
npm run test
npm run validate:content
npm run build

# 4. รัน E2E Test ด้วย Playwright (ติดตั้งเบราว์เซอร์ครั้งแรกด้วย npx playwright install chromium)
npm run test:e2e
```

สำหรับการ Deploy ขึ้น **GitHub Pages** เพียงเปิดใช้งาน Pages ด้วยแหล่งที่มา **GitHub Actions** ใน Settings ของ Repository เมื่อ Push ขึ้น branch `main` เวิร์กโฟลว์ `.github/workflows/deploy.yml` จะสร้างและเผยแพร่อัตโนมัติ

---

## วิธีเพิ่มข้อสอบ

1. เปิดไฟล์ข้อสอบใน `content/packs/<pack-id>/questions/<subject>.json`
2. เพิ่มรายการข้อสอบใหม่ตามรูปแบบ Zod Schema (ข้อสอบกฎหมายต้องระบุ `references` ที่มีชื่อกฎหมาย ปี และมาตรา พร้อมตั้ง `"reviewStatus": "needs-review"` เสมอ):

```json
{
  "id": "q-ana-51",
  "packId": "pak-kor",
  "subject": "analytical",
  "topic": "number-series",
  "subtopic": "อนุกรมผลต่างสองชั้น",
  "difficulty": 1,
  "type": "single-choice",
  "stem": "จงหาจำนวนถัดไปของอนุกรม: 2, 6, 12, 20, 30, ?",
  "choices": ["40", "42", "44", "46"],
  "answer": 1,
  "explanation": "ผลต่างของแต่ละพจน์คือ 4, 6, 8, 10 ซึ่งเพิ่มขึ้นทีละ 2 พจน์ถัดไปจึงเท่ากับ 30 + 12 = 42",
  "references": [],
  "tags": ["analytical", "number-series"],
  "source": "original",
  "reviewStatus": "verified",
  "version": 1
}
```

3. รัน `npm run validate:content` เพื่อตรวจสอบสกีมา รหัสซ้ำ ช่วงคำตอบ และโควตาข้อสอบ

---

## วิธีสร้าง Exam Pack ภาค ข. (โดยไม่ต้องแก้ไขโค้ดแกนกลาง)

สร้างโฟลเดอร์ใหม่ที่ `content/packs/<pack-id>/` เช่น `content/packs/pak-khor-policy/` พร้อมไฟล์ต่อไปนี้:

1. **`manifest.json`** — กำหนด `"type": "phase-b"` รายวิชา และหัวข้อ:
```json
{
  "id": "pak-khor-policy",
  "name": "ภาค ข. — นักวิเคราะห์นโยบายและแผนปฏิบัติการ",
  "shortName": "ภาค ข. นโยบายฯ",
  "type": "phase-b",
  "version": "1.0.0",
  "description": "คลังบทเรียนและข้อสอบจำลองเฉพาะตำแหน่งนักวิเคราะห์นโยบายและแผนปฏิบัติการ",
  "positionCode": "policy-analyst",
  "subjects": [
    {
      "id": "strategic-planning",
      "name": "ความรู้ด้านการจัดทำแผนยุทธศาสตร์และนโยบาย",
      "shortName": "แผนยุทธศาสตร์",
      "description": "ยุทธศาสตร์ชาติ แผนแม่บท และการติดตามประเมินผล",
      "order": 1,
      "isLawSubject": false,
      "topics": [
        {
          "id": "national-strategy",
          "name": "ยุทธศาสตร์ชาติ 20 ปี",
          "description": "โครงสร้างและเป้าหมายยุทธศาสตร์ชาติ 6 ด้าน",
          "order": 1
        }
      ]
    }
  ]
}
```
2. **`blueprint.json`** — กำหนดเกณฑ์ผ่าน จำนวนข้อ คะแนน และเวลาสอบ
3. **`lessons/*.md`** — บทเรียนภาษาไทยรูปแบบ Markdown + YAML Frontmatter
4. **`questions/*.json`** — คลังข้อสอบ
5. รัน `npm run validate:content` แพ็กใหม่จะปรากฏในแอปอัตโนมัติผ่าน `src/packs/registry.ts`

---

## โครงสร้างโฟลเดอร์ (Folder Structure)

```text
content/packs/pak-kor/   # ชุดข้อสอบ ภาค ก. (manifest, blueprint, passages, flashcards, lessons/*.md, questions/*.json)
scripts/                 # สคริปต์ validate-content.ts ตรวจสอบข้อมูลด้วย Zod
src/components/          # UI Components (shadcn/ui, MarkdownRenderer, PassageGroupCard, QuestionCard, AppShell)
src/db/                  # IndexedDB (Dexie), Repository และระบบสำรองข้อมูล JSON
src/engine/              # Scoring, Blueprint Sampler, SM-2 SRS, Study Plan, Procedural Generators
src/packs/               # Zod Schemas, Frontmatter Parser และ Auto-discovery Registry
src/pages/               # หน้าจอหลักทั้งหมด (Onboarding, Dashboard, Learn, Practice, Mock, Review, Settings)
tests/                   # Unit Tests (Vitest) และ E2E Tests (Playwright)
```

---

## English Summary

**kp-exam-prep (`พร้อมสอบ ก.พ.`)** is a static, offline-ready PWA for Thai Civil Service Exam (**สอบ ก.พ. ภาค ก.**) preparation hosted on GitHub Pages. It features an extensible **Exam Pack** plugin architecture (`content/packs/<pack-id>/`) allowing **ภาค ข.** position-specific packs to be added with zero core code changes, seeded blueprint-driven mock exams with shareable URLs, deterministic procedural generators for number series and percentages, Markdown lessons, SM-2 spaced repetition, Law Flashcards, focus-mode exam UX with keyboard shortcuts (`1–4`, `F`, `←/→`), and local IndexedDB storage with JSON export/import.

> **Disclaimer:** This website is **not** an official website of the Office of the Civil Service Commission (สำนักงาน ก.พ.). All questions and lessons are original educational materials.

## License

MIT License. See [CONTRIBUTING.md](./CONTRIBUTING.md) for content authoring and contribution guidelines.
