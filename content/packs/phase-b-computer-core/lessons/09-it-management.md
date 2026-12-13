---
id: pbc-lesson-it-management
packId: phase-b-computer-core
subject: software-data
topic: it-management
taxonomyTag: it-management.project-management
title: การบริหารโครงการไอที (PMBOK/TOR) และการบริหารความเสี่ยง (BCP/DRP)
summary: สรุป WBS, Critical Path, Triple Constraint, หลักจัดทำ TOR ภาครัฐ, กลยุทธ์จัดการความเสี่ยง 4 แบบ, RPO/RTO และ ITIL vs COBIT
estimatedMinutes: 10
order: 9
tags:
  - Project Management
  - IT Risk
  - BCP
  - DRP
references: []
---

## 1. การบริหารโครงการด้านเทคโนโลยีสารสนเทศ
- **Triple Constraint (Iron Triangle):** ความสมดุลระหว่าง **Scope (ขอบเขต) – Time (เวลา) – Cost (ต้นทุน)** ซึ่งส่งผลต่อ Quality
- **WBS (Work Breakdown Structure):** แตกขอบเขตงานใหญ่ออกเป็นงานย่อย (Work Packages) ที่ประมาณการเวลา งบ และมอบหมายผู้รับผิดชอบได้
- **Critical Path (CPM):** เส้นทางงานต่อเนื่องที่ใช้เวลารวมนานที่สุด มีเวลาลอยตัว (**Float = 0**) หากงานใดบนเส้นทางนี้ช้า โครงการจะล่าช้าทันที
- **การจัดทำ TOR ภาครัฐ:** ต้องระบุขอบเขตงาน, ข้อกำหนด FR/NFR, มาตรฐานความปลอดภัย, งวดงาน/เกณฑ์ UAT, สิทธิ์ในซอร์สโค้ด และการรับประกัน โดย**ไม่ล็อกสเปก/กีดกันการแข่งขัน**

## 2. การบริหารความเสี่ยงและแผนความต่อเนื่อง (IT Risk, BCP/DRP)
- **กลยุทธ์ตอบสนองความเสี่ยง 4 แบบ:**
  1. **Avoidance** (หลีกเลี่ยง)
  2. **Mitigation / Reduction** (ลดโอกาส/ผลกระทบด้วยการควบคุม)
  3. **Transfer** (ถ่ายโอนความเสี่ยง เช่น ซื้อประกันภัยไซเบอร์ หรือสัญญา SLA)
  4. **Acceptance** (ยอมรับความเสี่ยงที่เหลืออยู่)
- **RPO vs RTO (ออกสอบบ่อยมาก):**
  - **RPO (Recovery Point Objective):** ช่วงข้อมูลสูงสุดที่ยอมให้สูญหายได้ (กำหนดความถี่การ Backup/Replicate)
  - **RTO (Recovery Time Objective):** ระยะเวลาหยุดให้บริการสูงสุดที่ยอมรับได้จนกว่าจะกู้คืนเสร็จ
- **DR Site:** `Cold Site` (อาคารเปล่า ถูกสุด/กู้ช้าสุด) → `Warm Site` (มีเครื่องพร้อมบางส่วน) → `Hot Site` (พร้อมสลับทันที แพงสุด)
- **ITIL vs COBIT:** **ITIL** เน้นงานบริการไอที (ITSM: Service Desk, Incident, Change); **COBIT** เน้นธรรมาภิบาลและการกำกับดูแลไอทีระดับองค์กร (IT Governance)
