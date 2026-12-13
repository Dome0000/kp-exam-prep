---
id: pbc-lesson-security
packId: phase-b-computer-core
subject: cs-core
topic: security
taxonomyTag: security.cia-fundamentals
title: ความมั่นคงปลอดภัยสารสนเทศและไซเบอร์ (CIA, Crypto, ISO 27001, Backup)
summary: สรุป CIA Triad, MFA, Least Privilege, การเข้ารหัสและ Digital Signature, IDS vs IPS, Incident Response และกฎสำรองข้อมูล 3-2-1
estimatedMinutes: 14
order: 4
tags:
  - ความมั่นคงปลอดภัย
  - CIA Triad
  - Cryptography
  - ISO 27001
references: []
---

## 1. CIA Triad และการควบคุมการเข้าถึง
- **Confidentiality (ความลับ):** ป้องกันการเปิดเผยโดยมิชอบ (Encryption, Access Control)
- **Integrity (ความถูกต้องครบถ้วน):** ป้องกันการแก้ไขดัดแปลงโดยมิชอบ (Hashing, Digital Signature)
- **Availability (ความพร้อมใช้งาน):** ป้องกันระบบหยุดชะงัก (Redundancy, Backup/DR, DDoS Protection)
- **MFA:** ต้องใช้ปัจจัยอย่างน้อย 2 ประเภทต่างกัน (รู้: Password / มี: OTP-Token / เป็น: ลายนิ้วมือ)
- **Least Privilege & RBAC:** กำหนดสิทธิ์น้อยที่สุดเท่าที่จำเป็นโดยผูกกับบทบาทหน้าที่ (Role)
- **Zero Trust:** "Never Trust, Always Verify" ตรวจสอบทุกคำขอแม้มาจากเครือข่ายภายใน

## 2. การเข้ารหัส ลายมือชื่อดิจิทัล และป้องกันภัยคุกคาม
- **Symmetric (เช่น AES-256):** กุญแจเดียว ทำงานเร็ว เหมาะเข้ารหัสข้อมูลขนาดใหญ่
- **Asymmetric (เช่น RSA, ECC):** คู่กุญแจ Public/Private เหมาะแลกเปลี่ยนกุญแจและสร้าง **Digital Signature** (แฮชเอกสารแล้วลงนามด้วย **Private Key ผู้ส่ง** → ตรวจด้วย **Public Key ผู้ส่ง** เพื่อยืนยันตัวตนและ Non-repudiation)
- **รหัสผ่านในฐานข้อมูล:** ต้องแฮชด้วยอัลกอริทึมเฉพาะ (bcrypt/Argon2) + **Salt แบบสุ่มต่อบัญชี** เพื่อป้องกัน Rainbow Table
- **SQL Injection:** ป้องกันด้วย **Parameterized Queries / Prepared Statements**
- **IDS vs IPS:** IDS ตรวจจับและแจ้งเตือน (Passive) ส่วน IPS วางขวาง Inline และบล็อกทราฟฟิกอันตรายได้ทันที

## 3. ISO/IEC 27001, Incident Response และ Backup 3-2-1
- **ISO/IEC 27001:** มาตรฐานระบบบริหารจัดการความมั่นคงปลอดภัยสารสนเทศ (ISMS)
- **รับมือ Ransomware:** ขั้นแรกสุดคือ **Containment** (ตัดสาย LAN/แยก VLAN หยุดลุกลาม โดยรักษาพยานหลักฐาน) → ตรวจ Log → แจ้ง ThaiCERT และ สคส. (ภายใน 72 ชม. หากข้อมูลส่วนบุคคลรั่ว) → กู้คืนจาก Offline/Immutable Backup
- **กฎ 3-2-1 Backup:** เก็บ **3** ชุด / **2** ชนิดสื่อ / **1** ชุดนอกสถานที่หรือ Immutable
- **Incremental vs Differential:** Incremental สำรองไวสุดแต่ต้องใช้ Full + Incremental ทุกชุดตอนกู้คืน; Differential กู้คืนด้วย Full + Differential ชุดล่าสุดเท่านั้น
