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
- **คลังข้อสอบ ภาค ก. (830 ข้อ + 16 บทเรียน + 41 passage groups) และ ภาค ข. นักวิชาการคอมพิวเตอร์ปฏิบัติการ (Core Bank 424 ข้อ + 3 Add-ons 76 ข้อ = รวม 500 ข้อปรนัย รองรับสุ่มชุดสอบไม่ซ้ำ ≥ 5 ชุดทุกโปรไฟล์ + 15 บทเรียน + 12 โจทย์อัตนัย/ปฏิบัติการ + 20 แฟลชการ์ดกฎหมายดิจิทัล):** รองรับการสลับภาคสอบและปรับสัดส่วนข้อสอบตามหน่วยงานจริงทันที
- **สถาปัตยกรรม Core Bank + Agency Profile + Add-on (ภาค ข. คอมพิวเตอร์):** มาพร้อม 5 โปรไฟล์หน่วยงานจากประกาศจริง พ.ศ. 2566–2569 (`ส่วนกลาง (ทั่วไป)`, `ท้องถิ่น (กสถ.)`, `กรมสรรพากร 2568`, `กระทรวงดีอี 2569`, `กทม. 2568`) พร้อม **Custom Profile Builder** วางข้อความประกาศเพื่อจับคู่หัวข้อแบบออฟไลน์และส่งออก/นำเข้า JSON ได้
- **ฝึกทำโจทย์รายหัวข้อ + โจทย์สุ่มไม่จำกัด (Procedural Generators):** กรองตามวิชา หัวข้อ แท็ก (`taxonomyTag`) ระดับความยาก และจำนวนข้อ พร้อมระบบสร้างโจทย์สุ่มอัตโนมัติแบบกำหนด Seed สำหรับ **ภาค ก.** (อนุกรม 12 รูปแบบ, ร้อยละ 9 รูปแบบ) และ **ภาค ข. คอมพิวเตอร์** (**Subnetting/CIDR/VLSM**, **SQL พร้อมตัวประเมินผลลัพธ์จากตารางภาษาไทย**, **เลขฐาน/หน่วยข้อมูล/คำนวณ Log 90 วัน**)
- **โหมดอัตนัย/ปฏิบัติการ (Self-Check Rubric) และโหมดสอบรวม ภาค ก. + ภาค ข. (Combined Mode):** ฝึกเขียนตอบโจทย์อัตนัย/ปฏิบัติการพร้อมแนวคำตอบและเช็กลิสต์ Rubric ประเมินตนเอง (ระบุชัดเจนว่าไม่มีการตรวจอัตโนมัติ) และจำลองสอบรวม 2 ช่วงต่อเนื่อง (เช่น สนามท้องถิ่น กสถ.) ที่แยกจับเวลาและคิดเกณฑ์ผ่านอิสระทั้งสองภาค
- **ความพร้อมรายหัวข้อตามน้ำหนักโปรไฟล์ (Weighted Topic Coverage):** แสดงความแม่นยำเทียบกับน้ำหนักคะแนนของโปรไฟล์ที่เลือก พร้อมชี้เป้าหมวดน้ำหนักสูงที่ควรเร่งฝึก
- **จำลองสอบเสมือนจริงโหมดโฟกัส (Mock Exam Focus Mode):** สุ่มข้อสอบตาม `blueprint.json` หรือโปรไฟล์หน่วยงาน จับเวลาจริง รองรับคีย์ลัด (`1–4` เลือกตอบ, `F` ปักธง, `←/→` เปลี่ยนข้อ) ระบบป้องกันการปิดหน้าต่างโดยไม่ตั้งใจ บันทึกอัตโนมัติลง IndexedDB และ **แชร์ชุดสอบผ่านลิงก์ Seed** ได้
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

## วิธีเพิ่มโปรไฟล์หน่วยงาน (ภาค ข.) โดยไม่ต้องแก้โค้ดแกนกลาง

สำหรับตำแหน่งที่ใช้สถาปัตยกรรม **Core Bank + Agency Profile** (เช่น `phase-b-computer-core`) การเพิ่มสนามสอบของหน่วยงานใหม่ทำได้เพียงสร้างไฟล์ JSON เดียวที่ `content/profiles/phase-b-computer/<profile-id>.json`:

```json
{
  "id": "dss-2568",
  "packId": "phase-b-computer-core",
  "nameTh": "กรมวิทยาศาสตร์บริการ (พ.ศ. 2568) — นักวิชาการคอมพิวเตอร์ปฏิบัติการ",
  "shortNameTh": "กรมวิทย์ฯ 2568",
  "agencyType": "central-ocsc",
  "examYearBe": "2568",
  "sourceUrls": ["https://www.dss.go.th/images/hr/2568/2568-06-04-1.pdf"],
  "verifiedAt": "2026-12-13",
  "sections": [
    { "id": "sec-hw-os", "labelTh": "ระบบคอมพิวเตอร์ ระบบปฏิบัติการ และเครื่องแม่ข่าย", "tagPattern": "hardware.*|os.*", "items": 8, "scorePerItem": 4 },
    { "id": "sec-net", "labelTh": "ระบบเครือข่ายคอมพิวเตอร์", "tagPattern": "network.*", "items": 7, "scorePerItem": 4 },
    { "id": "sec-cloud-ai", "labelTh": "ระบบคลาวด์และการประยุกต์ใช้ปัญญาประดิษฐ์ (AI)", "tagPattern": "cloud-emerging.*", "items": 8, "scorePerItem": 4 },
    { "id": "sec-db", "labelTh": "ระบบบริหารจัดการฐานข้อมูล", "tagPattern": "database.*", "items": 7, "scorePerItem": 4 },
    { "id": "sec-sad", "labelTh": "การวิเคราะห์ ออกแบบ และพัฒนาระบบสารสนเทศ", "tagPattern": "sad.*|programming.*", "items": 7, "scorePerItem": 4 },
    { "id": "sec-sec", "labelTh": "ระบบรักษาความมั่นคงปลอดภัยไซเบอร์", "tagPattern": "security.*", "items": 6, "scorePerItem": 4 },
    { "id": "sec-laws", "labelTh": "กฎหมายดิจิทัลที่เกี่ยวข้อง", "tagPattern": "law.computer-crime.*|law.cybersecurity.*|law.pdpa.*|law.digital-government.*", "items": 7, "scorePerItem": 4 }
  ],
  "addons": [],
  "timeLimitMin": 180,
  "passCriteria": {
    "overallPercent": 60,
    "descriptionTh": "สอบข้อเขียน คะแนนเต็ม 200 คะแนน เกณฑ์ผ่านไม่ต่ำกว่าร้อยละ 60"
  },
  "includesPhaseA": false,
  "phaseAPackId": "pak-kor",
  "hasWrittenOrPracticalComponent": false,
  "notes": "อ้างอิงประกาศรับสมัครกรมวิทยาศาสตร์บริการ พ.ศ. 2568 สัดส่วนจำนวนข้อรายหัวข้อเป็นการประมาณการเพื่อจำลองสอบ"
}
```

จากนั้นรัน `npm run validate:content` สคริปต์จะตรวจสอบสกีมา Zod, แท็ก `tagPattern` และยืนยันว่าคลังข้อสอบกลาง + Add-on มีข้อสอบเพียงพอแบบไม่ซ้ำข้อสำหรับทุกหมวดทันที และโปรไฟล์ใหม่จะปรากฏในหน้า `/profiles` อัตโนมัติ

---

## วิธีสร้าง Add-on Module (เนื้อหาเฉพาะหน่วยงาน)

หากหน่วยงานมีกฎหมายเฉพาะภารกิจหรือระเบียบเฉพาะทาง ให้สร้างโฟลเดอร์ใหม่ที่ `content/addons/<addon-id>/` เช่น `content/addons/rd-tax-basics/`:

1. **`content/addons/<addon-id>/manifest.json`**:
```json
{
  "id": "rd-tax-basics",
  "targetPackId": "phase-b-computer-core",
  "nameTh": "ชุดเสริมกรมสรรพากร — ความรู้เบื้องต้นประมวลรัษฎากรและภารกิจกรมสรรพากร",
  "shortNameTh": "เสริมกรมสรรพากร",
  "descriptionTh": "ข้อสอบเฉพาะหน่วยงานตามประกาศรับสมัครกรมสรรพากร พ.ศ. 2568",
  "version": "1.0.0",
  "extraTaxonomyTags": [
    {
      "id": "agency-specific.rd-tax",
      "parentTopicId": "agency-specific",
      "nameTh": "ความรู้เบื้องต้นเกี่ยวกับประมวลรัษฎากรและภารกิจกรมสรรพากร",
      "nameEn": "Revenue Code Basics & Revenue Department Mission"
    }
  ],
  "sourceUrls": ["https://www.rd.go.th/fileadmin/download/jortor/53360/announce_RD_19022568.pdf"],
  "verifiedAt": "2026-12-13"
}
```
2. **`content/addons/<addon-id>/questions/*.json`**: ใช้ Question Schema เดียวกับคลังกลาง โดยตั้ง `packId` เป็น `"phase-b-computer-core"` และระบุ `taxonomyTag` ให้ตรงกับ `extraTaxonomyTags` (ข้อสอบกฎหมายต้องระบุ `references` และ `"reviewStatus": "needs-review"`)
3. **`content/addons/<addon-id>/lessons/*.md`** *(ไม่บังคับ)*: บทเรียนสรุปเฉพาะหน่วยงาน
4. อ้างอิง `"addons": ["rd-tax-basics"]` ในโปรไฟล์หน่วยงานที่ต้องการ แล้วรัน `npm run validate:content`

---

## โครงสร้างโฟลเดอร์ (Folder Structure)

```text
content/
  packs/
    pak-kor/                 # ชุดข้อสอบ ภาค ก. (830 ข้อ, 16 บทเรียน, 41 passage groups, 25 แฟลชการ์ด)
    phase-b-computer-core/   # คลังกลาง ภาค ข. คอมพิวเตอร์ (taxonomy, keyword-dictionary, 424 ข้อ, 12 อัตนัย, 15 บทเรียน, 20 แฟลชการ์ด)
  addons/                    # ชุดเสริมเฉพาะหน่วยงาน (local-dla-laws 22 ข้อ, rd-tax-basics 22 ข้อ, public-admin-digital-laws 32 ข้อ)
  profiles/phase-b-computer/ # โปรไฟล์หน่วยงาน (central-general, local-dla, rd-2568, mdes-2569, bma-2568)
docs/research/phase-b-computer/ # งานวิจัยหลักสูตร ภาค ข. จาก 12 ประกาศทางการจริง พ.ศ. 2566–2569
scripts/                     # สคริปต์ validate-content.ts ตรวจสอบ Packs, Add-ons และ Profiles ด้วย Zod
src/components/              # UI Components (shadcn/ui, WrittenRubricCard, TopicCoveragePanel, ProfileSummaryBadge)
src/db/                      # IndexedDB (Dexie v3 + customProfiles), Repository และ Backup/Import JSON
src/engine/                  # Scoring (Blueprint/Profile/Combined), Samplers, Syllabus Parser, Topic Coverage, SM-2, Generators
src/packs/                   # Zod Schemas, Taxonomy Matcher, Profile Resolver และ Auto-discovery Registry
src/pages/                   # หน้าจอหลักทั้งหมดรวม ProfilesPage และ CustomProfileBuilderPage
tests/                       # Unit Tests (Vitest) และ E2E Tests (Playwright)
```

---

## English Summary

**kp-exam-prep (`พร้อมสอบ ก.พ.`)** is a static, offline-ready PWA for Thai Civil Service Exam (**สอบ ก.พ. ภาค ก.** and **ภาค ข. Computer Technical Officer / นักวิชาการคอมพิวเตอร์ปฏิบัติการ**) preparation hosted on GitHub Pages. It features a modular **Core Bank + Add-on Modules + Agency Profiles** architecture (`content/packs/`, `content/addons/`, `content/profiles/`) allowing new positions, agencies, and agency-specific law modules to be added with zero core code changes. Highlights include 5 evidence-backed Phase B agency profiles (grounded in 12 verified B.E. 2566–2569 official announcements), an offline client-side **Custom Profile Builder** with Thai/EN keyword-to-taxonomy mapping, weighted topic coverage analytics, **Combined ภาค ก. + ภาค ข. 2-phase mock exams**, written/practical self-check rubric mode, seeded self-verifying procedural generators (**Number Series, Percentages, IPv4 Subnetting, Thai-table SQL, Number Systems & Data Units**), Markdown lessons, SM-2 spaced repetition, Law Flashcards, focus-mode exam UX with keyboard shortcuts (`1–4`, `F`, `←/→`), and local IndexedDB v3 storage with JSON export/import.

> **Disclaimer:** This website is **not** an official website of the Office of the Civil Service Commission (สำนักงาน ก.พ.). All questions and lessons are original educational materials.

## License

MIT License. See [CONTRIBUTING.md](./CONTRIBUTING.md) for content authoring and contribution guidelines.
