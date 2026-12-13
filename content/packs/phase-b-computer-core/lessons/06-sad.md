---
id: pbc-lesson-sad
packId: phase-b-computer-core
subject: software-data
topic: sad
taxonomyTag: sad.sdlc-agile
title: การวิเคราะห์ ออกแบบ และพัฒนาระบบสารสนเทศ (SDLC, DFD, UML, Testing)
summary: สรุป SDLC, Agile/Scrum, DFD/Context Diagram, UML Diagram ที่สำคัญ, FR vs NFR และการทดสอบระบบจนถึง UAT
estimatedMinutes: 12
order: 6
tags:
  - SAD
  - SDLC
  - DFD
  - UML
references: []
---

## 1. วงจรพัฒนาระบบ (SDLC) และ Agile / DevOps
- **Waterfall:** วางแผน → วิเคราะห์ → ออกแบบ → พัฒนาและทดสอบ → ติดตั้งใช้งานและบำรุงรักษา (เหมาะกับขอบเขตที่ชัดเจนคงที่)
- **Agile / Scrum:** ส่งมอบงานเป็นรอบสั้น (Sprint) โดยมี 3 บทบาท: **Product Owner** (จัดลำดับ Product Backlog), **Scrum Master** (ดูแลกระบวนการ/แก้ปัญหาอุปสรรค) และ **Developers**
- **Feasibility Study:** ประเมินความเป็นไปได้ด้าน Technical, **Economic (ความคุ้มค่า/ROI)**, Operational และ Legal/Schedule
- **DevOps & CI/CD:** รวมโค้ด ทดสอบอัตโนมัติ และส่งมอบซอฟต์แวร์อย่างต่อเนื่องรวดเร็ว

## 2. แผนภาพวิเคราะห์และออกแบบ (DFD และ UML)
- **DFD (Data Flow Diagram):**
  - **Context Diagram (Level 0):** มีเพียง **1 Process** แทนระบบทั้งระบบ + External Entities โดย**ไม่มี Data Store**
  - **กฎเหล็ก DFD:** ห้ามลากเส้นเชื่อมตรงระหว่าง `Data Store ↔ Data Store`, `Entity ↔ Data Store` หรือ `Entity ↔ Entity` ต้องผ่าน `Process` เสมอ
- **UML ที่ออกสอบบ่อย:**
  - **Use Case Diagram:** แสดง Actor กับฟังก์ชันของระบบ ใช้สื่อสารกับผู้ใช้ได้ดีที่สุด
  - **Class Diagram:** แสดงโครงสร้างคลาส แอตทริบิวต์ เมธอด และความสัมพันธ์
  - **Sequence Diagram:** แสดงลำดับการส่งข้อความระหว่างออบเจกต์ตามแกนเวลาจากบนลงล่าง

## 3. ข้อกำหนด การทดสอบ และเปลี่ยนผ่านระบบ
- **Functional vs Non-Functional (NFR):** FR คือระบบต้องทำอะไรได้ ส่วน NFR คือคุณภาพ/ข้อจำกัด เช่น เวลาตอบสนอง ความปลอดภัย รองรับผู้ใช้พร้อมกัน
- **ลำดับการทดสอบ:** Unit Testing → Integration Testing → System Testing → **User Acceptance Testing (UAT)** โดยผู้ใช้จริงก่อนตรวจรับงาน
- **Black-box vs White-box:** Black-box ทดสอบจาก Input/Output ตาม Spec ไม่ดูโค้ด; White-box ออกแบบกรณีทดสอบจากเส้นทางตรรกะในโค้ด
- **การเปลี่ยนผ่านระบบ:** **Parallel Conversion** เสี่ยงต่ำสุด (รันระบบเก่า-ใหม่คู่ขนาน) แต่เปลืองทรัพยากร; **Direct Cutover** ประหยัดสุดแต่เสี่ยงสูงสุด
