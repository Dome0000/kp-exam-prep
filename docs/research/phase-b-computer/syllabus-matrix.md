# ภาค ข. Syllabus Matrix — นักวิชาการคอมพิวเตอร์ปฏิบัติการ

> **Date checked:** 2026-12-13
> **Sources:** 12 official announcements (B.E. 2566–2569) documented in [announcements.md](./announcements.md).
> **Note on denominators:**
> - **Itemized Syllabi (`n = 9`):** `RD-2568`, `MFA-2569`, `MDES-2569`, `ONAB-2569`, `DSS-2568`, `MOC-2566`, `MOAC-2566`, `THACHANG-2568`, `BMA-2568` — announcements with complete, itemized ภาค ข. written syllabus bullets verified directly from official PDFs. This is the primary apples-to-apples denominator for **Core (≥ 70%)** classification.
> - **All Sources (`n = 12`):** Includes `DLA-2568` (only item 3 amendment retrieved publicly; remaining annex items `NEEDS CONFIRMATION`), `PNRU-2569` (broad written scope + annexed technical competencies), and `NIETS-2566` (explicit 20%/70%/10% split + annexed JD duties).

### Legend
| Symbol | Meaning |
|---|---|
| `✓` | Explicitly listed in the itemized ภาค ข. written syllabus (verified verbatim). |
| `✓†` | Not itemized in written-exam bullets, but explicitly specified in the official annexed technical competencies / Job Description (`PNRU-2569`, `NIETS-2566`). |
| `✓ (X%)` | Explicitly listed with an official published section weight (never invented). |
| `?` | **`NEEDS CONFIRMATION`** — either the announcement says generic `"กฎหมาย/ระเบียบที่เกี่ยวข้อง"` without naming specific acts (`MFA-2569`), or the full separate annex PDF was not publicly retrievable (`DLA-2568`). Never counted in verified numerators. |
| `—` | Not mentioned in the retrieved official announcement. |

---

## 1. Topic × Agency Coverage Matrix

| Normalized Tag ID | Verbatim Thai Topic Names (Representative) | RD-2568 | MFA-2569 | MDES-2569 | ONAB-2569 | DSS-2568 | MOC-2566 | MOAC-2566 | THACHANG-2568 | BMA-2568 | **Itemized (`n=9`)** | DLA-2568* | PNRU-2569† | NIETS-2566† | **All Verified (`n=12`)** | Tier (by `n=9`) |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|
| `security` | ความมั่นคงปลอดภัยไซเบอร์ / ความปลอดภัยด้านสารสนเทศ / การรักษาความปลอดภัยคอมพิวเตอร์ | ✓ | ✓ (MC+E) | ✓ | ✓ | ✓ | ✓ (MC+E) | ✓ | ✓ | ✓ | **9/9 (100.0%)** | ✓ (log reg) | — | ✓† | **11/12 (91.7%)** | **Core** |
| `database` | ระบบฐานข้อมูล / ระบบบริหารจัดการฐานข้อมูล (DBMS) / โครงสร้างข้อมูล | ✓ | ✓ (E) | — | — | ✓ | ✓ (MC+E) | ✓ | ✓ | ✓ | **7/9 (77.8%)** | ? | ✓† | ✓† | **9/12 (75.0%)** | **Core** |
| `sad` | การวิเคราะห์และออกแบบระบบ / ระบบสารสนเทศ / พัฒนาระบบงานประยุกต์ | ✓ | ✓ (MC) | — | — | ✓ | ✓ (E) | ✓ | ✓ | ✓ | **7/9 (77.8%)** | ? | ✓† | ✓† | **9/12 (75.0%)** | **Core** |
| `programming` | การเขียนโปรแกรมภาษาคอมพิวเตอร์ / พัฒนาระบบงานประยุกต์ / Web & Mobile App | ✓ | ✓ (E) | — | — | ✓ | ✓ (MC+E) | ✓ | ✓ | ✓ | **7/9 (77.8%)** | ? | ✓† | ✓† | **9/12 (75.0%)** | **Core** |
| `hardware` | ฮาร์ดแวร์ / คอมพิวเตอร์แม่ข่าย (Server) / การติดตั้งเครื่อง / อุปกรณ์นำเข้า-แสดงผล | ✓ | — | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | **7/9 (77.8%)** | ? | ✓† | — | **8/12 (66.7%)** | **Core** |
| `cloud-emerging` | ระบบคลาวด์ (Cloud Computing) / ปัญญาประดิษฐ์ (AI) / Big Data / Blockchain / เทคโนโลยีดิจิทัล | — | ✓ (AI) | ✓ (Cloud) | ✓ (Cloud) | ✓ (Cloud+AI) | ✓ (Cloud+BD+BC) | — | ✓ (AI) | ✓ (AI) | **7/9 (77.8%)** | ? | — | — | **7/12 (58.3%)** | **Core** |
| `law.pdpa` | พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. ๒๕๖๒ | ✓ | ? | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | **7/9 (77.8%)** | ? | — | — | **7/12 (58.3%)** | **Core** |
| `agency-specific` | วิสัยทัศน์ พันธกิจ โครงสร้าง ภารกิจหน่วยงาน / กฎหมายเฉพาะหน่วยงาน / ภาษาอังกฤษ | ✓ | ✓ (Eng) | ✓ (พ.ร.ก.๖๖) | ✓ | ✓ | — | ✓ | ✓ | — | **7/9 (77.8%)** | ? | — | ✓ (20%) | **8/12 (66.7%)** | **Core (Contextual)** |
| `network` | ระบบเครือข่ายคอมพิวเตอร์และการสื่อสารข้อมูล (Data Communication) / อินเทอร์เน็ต | ✓ | ✓ (MC+E) | — | — | ✓ | ✓ (MC+E) | ✓ | — | ✓ | **6/9 (66.7%)** | ? | ✓† | — | **7/12 (58.3%)** | **Common** |
| `law.computer-crime` | พระราชบัญญัติว่าด้วยการกระทำความผิดเกี่ยวกับคอมพิวเตอร์ พ.ศ. ๒๕๕๐ฯ + ประกาศข้อมูลจราจรฯ | ✓ | ? | ✓ | ✓ | ✓ | — | ✓ | ✓ | — | **6/9 (66.7%)** | ✓ (พ.ศ.๖๔) | — | — | **7/12 (58.3%)** | **Common** |
| `law.cybersecurity` | พระราชบัญญัติการรักษาความมั่นคงปลอดภัยไซเบอร์ พ.ศ. ๒๕๖๒ | ✓ | ? | ✓ | ✓ | ✓ | — | ✓ | — | ✓ | **6/9 (66.7%)** | ? | — | — | **6/12 (50.0%)** | **Common** |
| `os` | ระบบปฏิบัติการ (Operating System) / ชุดคำสั่งสำเร็จรูป / ระบบซอฟต์แวร์ | ✓ | — | — | — | ✓ | — | ✓ | ✓ | ✓ | **5/9 (55.6%)** | ? | ✓† | ✓† (10%) | **7/12 (58.3%)** | **Common** |
| `law.e-transactions` | พระราชบัญญัติว่าด้วยธุรกรรมทางอิเล็กทรอนิกส์ พ.ศ. ๒๕๔๔ และที่แก้ไขเพิ่มเติม | ✓ | ? | ✓ | ✓ | — | — | — | ✓ | — | **4/9 (44.4%)** | ? | — | — | **4/12 (33.3%)** | **Common** |
| `law.digital-government` | พ.ร.บ.การปฏิบัติราชการทางอิเล็กทรอนิกส์ พ.ศ. ๒๕๖๕ / พ.ร.บ.การบริหารงานฯ ผ่านระบบดิจิทัล พ.ศ. ๒๕๖๒ | — | ? | ✓ (๒๕๖๕) | ✓ (๒๕๖๕) | ✓ (๖๒+๖๕) | — | — | — | ✓ (๒๕๖๕) | **4/9 (44.4%)** | ? | — | — | **4/12 (33.3%)** | **Common (Rising)** |
| `it-management` | การบริหารโครงการด้านสารสนเทศ (Project Management) / การบริหารความเสี่ยงด้าน IT (Risk Management) | ✓ | — | — | — | — | ✓ (E) | — | — | ✓ | **3/9 (33.3%)** | ? | — | ✓† | **4/12 (33.3%)** | **Specialized** |
| `law.public-admin-info` | พ.ร.บ.ข้อมูลข่าวสารฯ ๒๕๔๐ / พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน ๒๕๓๔ / พ.ร.ฎ.บ้านเมืองที่ดี ๒๕๔๖ / ระเบียบรักษาความลับฯ ๒๕๔๔ | ✓ | ? | ✓ | ✓ | — | — | — | — | — | **3/9 (33.3%)** | ? | — | — | **3/12 (25.0%)** | **Specialized** |
| *(Aggregate)* `law.*` | **Any IT / Digital Statute (at least 1 digital law or generic "กฎหมายที่เกี่ยวข้อง")** | ✓ | ✓ (gen.) | ✓ | ✓ | ✓ | — | ✓ | ✓ | ✓ | **8/9 (88.9%)** | ✓ | — | — | **9/12 (75.0%)** | **Core (Aggregate)** |

> **Abbreviations in cells:** `MC` = ข้อสอบปรนัย (Multiple Choice), `E` = ข้อสอบอัตนัย (Written/Essay), `BD` = Big Data, `BC` = Blockchain, `Eng` = ภาษาอังกฤษ, `gen.` = generic `"กฎหมาย/ระเบียบที่เกี่ยวข้อง"`.
> **Note on `RD-2568` & `cloud-emerging`:** `RD-2568` lists `(๙) ความรู้เกี่ยวกับเครื่องมือและเทคโนโลยีการจัดการสมัยใหม่` and `(๑๒) ข่าวสารด้านเศรษฐกิจ สังคม และเทคโนโลยี...ในปัจจุบัน`, but does not explicitly name Cloud, AI, Big Data, or Blockchain; it is conservatively scored `—` for `cloud-emerging` and `✓` for `it-management`.

---

## 2. Published Section Weights (Only Where Officially Stated)

Most Thai government agencies publish a bulleted syllabus with a single ภาค ข. total score (`200` or `100`) and do **not** publish per-topic weights (`NEEDS CONFIRMATION` for all 8 other announcements). Only **4 of 12 announcements** publish explicit section weights:

| Agency | Total Written/Practical Score | Published Weight Breakdown (Verbatim Scope) |
|---|---:|---|
| **MFA-2569** | 200 pts | **50% (100 pts) Multiple Choice:** Network, IS, InfoSec, Related Laws/Regs, English.<br>**50% (100 pts) Essay:** Network, Programming + Database + AI, InfoSec. |
| **MOC-2566** | 200 pts | **40% (80 pts, 40 MC items):** Network, Cybersecurity, DB/DBMS, Programming, Big Data, Blockchain + Cloud.<br>**30% (60 pts) Essay Block 1:** Network + InfoSec + Cloud Computing + IT Risk Management.<br>**30% (60 pts) Essay Block 2:** Systems Analysis & Design + Database Management + Programming. |
| **NIETS-2566** | 100 pts | **20% (20 pts):** ความรู้ทั่วไปเกี่ยวกับ สทศ. (`agency-specific`).<br>**70% (70 pts):** ความรู้ความสามารถเฉพาะตำแหน่ง (Programming, DB, Security, Action Plan — sub-weights `NEEDS CONFIRMATION`).<br>**10% (10 pts):** ทักษะการใช้คอมพิวเตอร์ (practical/general OS & office/IT skills). |
| **PNRU-2569** | 100 pts (Part A+B) | **20% (20 pts):** ภาค ก. ข้อเขียนทั่วไป.<br>**20% (20 pts):** ภาค ก. ทดสอบความรู้ความสามารถในการใช้คอมพิวเตอร์.<br>**60% (60 pts):** ภาค ข. สอบข้อเขียนเนื้อหาสาขาวิชาเอกที่เกี่ยวข้องกับตำแหน่ง (sub-weights `NEEDS CONFIRMATION`). |

---

## 3. Synthesis & Key Findings

### 3.1 Topic Tiers (Based on Itemized Syllabi, `n = 9`)

1. **Core Topics (≥ 70% of itemized announcements — MUST be in the default ภาค ข. pack):**
   - **`security` (9/9 = 100.0%; 11/12 overall):** The single universal topic across every itemized central, local, and BMA syllabus. Spans CIA triad, network/system security, cyber threats, security management, and traffic-log retention.
   - **`law.*` Aggregate (8/9 = 88.9%; 9/12 overall):** Only `MOC-2566` omits IT laws. Within laws, **`law.pdpa` (7/9 = 77.8%)** is now the #1 explicitly named statute, closely followed by **`law.computer-crime` (6/9 = 66.7%; 7/12 incl. `DLA-2568`)** and **`law.cybersecurity` (6/9 = 66.7%)**.
   - **Core CS Trio — `database`, `sad`, `programming` (each 7/9 = 77.8%; 9/12 overall):** Present in every technical syllabus (only omitted by the two Law-and-Cloud governance syllabi, `MDES-2569` and `ONAB-2569`). Note that `MOAC-2566` and `PNRU-2569` explicitly extend programming to **Web Applications (HTML/JS/PHP/Frameworks)** and **Mobile Applications (Android/iOS/Cross-Platform)**, while `PNRU-2569` adds **NoSQL** alongside SQL.
   - **`hardware` (7/9 = 77.8%; 8/12 overall):** Shifting visibly from legacy desktop PC assembly/I/O (`RD-2568`, `THACHANG-2568`) to **Server Infrastructure & Administration (`เครื่องคอมพิวเตอร์แม่ข่าย`)** (`MDES-2569`, `ONAB-2569`, `DSS-2568`).
   - **`cloud-emerging` (7/9 = 77.8%; 7/12 overall):** Rapidly became a core pillar in 2568–2569. Specifically, **AI (`ปัญญาประดิษฐ์ / AI`)** appears explicitly in **4/9** announcements (`MFA-2569`, `DSS-2568`, `THACHANG-2568`, `BMA-2568` — all from 2568–2569!), and **Cloud Computing (`ระบบคลาวด์`)** appears in **4/9** (`MDES-2569`, `ONAB-2569`, `DSS-2568`, `MOC-2566`).
   - **`agency-specific` (7/9 = 77.8%; 8/12 overall):** High frequency, but non-transferable across agencies (e.g., agency mission/vision/structure, `ประมวลรัษฎากร` for RD, `พ.ร.ก.ปราบปรามอาชญากรรมทางเทคโนโลยี พ.ศ. 2566` for MDES, English for MFA). Best handled as an optional agency-overlay module rather than core shared content.

2. **Common Topics (40%–69% of itemized announcements — include in standard ภาค ข. core pack):**
   - **`network` (6/9 = 66.7%; 7/12 overall):** Standard across technical agencies (`RD`, `MFA`, `DSS`, `MOC`, `MOAC`, `BMA`); omitted by `MDES`, `ONAB`, and `THACHANG` (though `THACHANG` tests log retention and hardware/security).
   - **`law.computer-crime` (6/9 = 66.7%; 7/12 overall)** & **`law.cybersecurity` (6/9 = 66.7%):** Just below 70% only because `MFA-2569` uses generic `"กฎหมาย/ระเบียบที่เกี่ยวข้อง"`, `BMA-2568` omits the Computer Crime Act in favor of e-Gov + PDPA + Cybersecurity, and `THACHANG-2568` omits the Cybersecurity Act. Crucially, both `DLA-2568` (via 18 Feb 2568 amendment) and `THACHANG-2568` now cite **ประกาศกระทรวงดีอี พ.ศ. 2564** (replacing the repealed พ.ศ. 2550 MICT traffic-log notice).
   - **`os` (5/9 = 55.6%; 7/12 overall):** Operating systems (Windows/Linux/Server OS) and packaged software (`ชุดคำสั่งสำเร็จรูป`).
   - **`law.e-transactions` (4/9 = 44.4%):** Electronic Transactions Act B.E. 2544 (+ Royal Decree B.E. 2549 in `RD-2568`).
   - **`law.digital-government` (4/9 = 44.4% — strong upward trend):** **พ.ร.บ.การปฏิบัติราชการทางอิเล็กทรอนิกส์ พ.ศ. 2565** appeared in **4 of the 6 announcements from 2568–2569** (`MDES-2569`, `ONAB-2569`, `DSS-2568`, `BMA-2568`) vs. 0 of the 2566 announcements! `DSS-2568` also explicitly includes **พ.ร.บ.การบริหารงานและการให้บริการภาครัฐผ่านระบบดิจิทัล พ.ศ. 2562**.

3. **Specialized / Lower-Frequency Topics (< 40%):**
   - **`it-management` (3/9 = 33.3%; 4/12 overall):** IT Risk Management (`RD-2568`, `MOC-2566`) and IT Project Management (`BMA-2568`), plus annual Action Plan (`NIETS-2566`).
   - **`law.public-admin-info` (3/9 = 33.3%):** Public administration & official information laws (`พ.ร.บ.ข้อมูลข่าวสารของราชการ พ.ศ. 2540`, `พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534`, `พ.ร.ฎ.บ้านเมืองที่ดี พ.ศ. 2546`, `ระเบียบว่าด้วยการรักษาความลับของทางราชการ พ.ศ. 2544`) — heavily concentrated in Law-and-Cloud governance syllabi (`MDES-2569`, `ONAB-2569`) and `RD-2568` (Official Information Act).

---

### 3.2 Three Observed Syllabus Archetypes

1. **Archetype A — Full-Stack Technical CS + Digital Laws** (`RD-2568`, `DSS-2568`, `MOAC-2566`, `BMA-2568`, `THACHANG-2568`, `MFA-2569`, `MOC-2566`):
   Covers core CS fundamentals (Security, DB, SAD, Programming, Network, Hardware/OS), increasingly paired with Cloud/AI and 3–5 Thai digital statutes. (`MOC-2566` is a pure-technical variant with zero statutes.)
2. **Archetype B — Digital Governance, Law & Cloud-Infrastructure** (`MDES-2569`, `ONAB-2569`; also observed in `SOC-2565`):
   65%–75% of bullet items are Thai statutes (public administration + digital laws + secrecy regulations) combined with Cybersecurity, Server (`เครื่องคอมพิวเตอร์แม่ข่าย`), Cloud (`ระบบคลาวด์`), and general Digital Tech — explicitly omitting Programming, Database, SAD, and Networking.
3. **Archetype C — Practical / Competency-Driven University & Public Org** (`PNRU-2569`, `NIETS-2566`, and supplemental `KKU-2569`):
   Publishes a high-level exam weight table (often pairing written exams with practical computer tests) and specifies modern engineering stacks (Web Frameworks, iOS/Android/Cross-Platform Mobile, SQL/NoSQL, Git/Docker/Linux/LLM) in the qualification annex rather than an itemized legal syllabus.

---

### 3.3 How Exam Formats Differ Across Agency Tiers

| Dimension | Central Government (ก.พ.) | Local Government (อปท. / กสถ.) | กรุงเทพมหานคร (กทม.) | Universities & Public Orgs |
|---|---|---|---|---|
| **ภาค ก. Prerequisite** | Mandatory prior ก.พ. ภาค ก. (ปริญญาตรีขึ้นไป) | Tested **together** with ภาค ข. on the same day (100 pts, 09.00–11.00) | Prior กทม. or ก.พ. ภาค ก. required | **Not required** (agency runs its own Part A or omits it) |
| **ภาค ข. Max Score** | **200 คะแนน** (universal across all 7) | **100 คะแนน** (universal across both) | **200 คะแนน** | **60–100 คะแนน** (`PNRU` 60; `NIETS` 100; `KKU` 100+100) |
| **ภาค ข. Pass Threshold** | **≥ 60%** (universal across all 7) | **≥ 60%** (`DLA-2568`; `THACHANG` `NEEDS CONFIRMATION`) | **≥ 60%** | **≥ 50% per part & ≥ 60% overall** (`PNRU`, `KKU`); `NIETS` ≥ 60% & ≥ 40/70 specific |
| **ภาค ข. Question Format** | Mostly written (typically MC); **2/7 explicitly hybrid MC + Essay** (`MFA` 100+100; `MOC` 80+120) | **MC (ปรนัย)** for nationwide `DLA-2568`; MC or Essay for municipal `THACHANG-2568` | Written (MC vs. essay `NEEDS CONFIRMATION`) | **Written + Practical Computer Test** (`PNRU` 20-pt computer test; `NIETS` written/practical; `KKU` 100-pt lab) |
| **ภาค ข. Duration** | 3 hrs (`RD-2568`) to 4 hrs split morning/afternoon (`MFA` 2568 round); others `NEEDS CONFIRMATION` | 2.5 hrs (`DLA-2568`) / 1.5 hrs (`THACHANG-2568`) | `NEEDS CONFIRMATION` | `NEEDS CONFIRMATION` |
| **ภาค ค. Structure** | Interview / assessment (**100 คะแนน**, ≥ 60%) *(DSS adds mental health screening)* | Interview (**100 คะแนน**, ≥ 60%) | **Unique 3-part ภาค ค. (100 pts):** Written Competency (30) + Written Attitude/Psych (20) + Interview (50) | Interview (**100 คะแนน**) |

---

### 3.4 Implications for Designing the Future `phase-b-computer` Exam Pack

1. **Multi-Blueprint Support (already supported by `kp-exam-prep`'s `blueprint.json`):** Ship at least **3 preset mock blueprints** inside one `phase-b-computer` pack:
   - `central-technical` (200 pts, 180 min, pass ≥ 60% — modeled on `RD-2568` / `DSS-2568` / `BMA-2568`)
   - `central-governance-cloud` (200 pts, 180 min, pass ≥ 60% — modeled on `MDES-2569` / `ONAB-2569`)
   - `local-dla` (100 pts, 150 min, pass ≥ 60% — modeled on `DLA-2568` / `THACHANG-2568`)
2. **Keep `agency-specific` modular:** Core question bank should cover the 14 shared technical + legal tags (`security`, `database`, `sad`, `programming`, `hardware`, `cloud-emerging`, `network`, `os`, `it-management`, `law.pdpa`, `law.computer-crime`, `law.cybersecurity`, `law.e-transactions`, `law.digital-government`), with an optional filterable `law.public-admin-info` module and guidance notes for agency-specific missions.
3. **Prioritize 2568–2569 curriculum shifts:** Ensure strong coverage of **AI application**, **Cloud & Server architecture**, **PDPA (พ.ศ. 2562)**, **e-Administrative Act (พ.ร.บ.การปฏิบัติราชการทางอิเล็กทรอนิกส์ พ.ศ. 2565)**, and **DE Traffic-Log Retention Notice B.E. 2564 (ประกาศกระทรวงดีอี พ.ศ. 2564)** rather than outdated 2550-era syllabi.
