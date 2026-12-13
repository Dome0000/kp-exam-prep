---
id: pbc-lesson-hardware
packId: phase-b-computer-core
subject: cs-core
topic: hardware
taxonomyTag: hardware.architecture-io
title: ฮาร์ดแวร์ คอมพิวเตอร์แม่ข่าย RAID และระบบเลขฐาน
summary: สรุปสถาปัตยกรรม Von Neumann ลำดับชั้นหน่วยความจำ RAID 0/1/5/6/10, NAS vs SAN และสูตรลัดแปลงเลขฐานกับหน่วยความจุข้อมูล
estimatedMinutes: 12
order: 1
tags:
  - ฮาร์ดแวร์
  - Server
  - RAID
  - เลขฐาน
references: []
---

## 1. สถาปัตยกรรมคอมพิวเตอร์และลำดับชั้นหน่วยความจำ
- **CPU (Von Neumann Architecture)** ประกอบด้วย **Control Unit (CU)** ทำหน้าที่ดึงและถอดรหัสคำสั่ง (Fetch-Decode-Execute) และ **ALU** ทำหน้าที่คำนวณคณิตศาสตร์และตรรกะ
- **ลำดับความเร็วหน่วยความจำ (เร็วสุด → ช้าสุด):** `Register` > `Cache (L1/L2/L3)` > `RAM` > `SSD/NVMe` > `HDD/Tape`
- **DMA (Direct Memory Access):** ให้อุปกรณ์ I/O ถ่ายโอนข้อมูลเข้า-ออก RAM โดยตรง ช่วยลดภาระ CPU
- **POST & UEFI:** เมื่อเปิดเครื่องเฟิร์มแวร์จะรัน **POST** ตรวจฮาร์ดแวร์ หากใช้ดิสก์เกิน 2 TB หรือต้องการ **Secure Boot** ต้องตั้งค่าเป็น **UEFI + GPT** (แทน Legacy BIOS + MBR)

## 2. เครื่องแม่ข่าย (Server), RAID และ Storage
| RAID | จำนวนดิสก์ขั้นต่ำ | พื้นที่สุทธิ (ดิสก์ N ลูก) | ทนดิสก์เสียได้ | จุดเด่น |
|---|---|---|---|---|
| **RAID 0** | 2 | N × ขนาด | 0 ลูก | เร็วสุด (Striping) แต่ไม่สำรองข้อมูล |
| **RAID 1** | 2 | (N/2) × ขนาด | 1 ลูก (ต่อคู่) | Mirroring ปลอดภัยสูง เสียพื้นที่ครึ่งหนึ่ง |
| **RAID 5** | 3 | **(N - 1) × ขนาด** | **1 ลูก** | Striping + Distributed Parity คุ้มค่ามาก |
| **RAID 6** | 4 | (N - 2) × ขนาด | 2 ลูก | Double Parity ทนเสียพร้อมกัน 2 ลูก |
| **RAID 10** | 4 | (N/2) × ขนาด | 1 ลูก/คู่ | เร็วและทนทาน เหมาะกับ Database |

- **NAS vs SAN:** **NAS** ให้บริการระดับไฟล์ (File-level: SMB/NFS) ผ่าน LAN; **SAN** ให้บริการระดับบล็อก (Block-level: Fibre Channel/iSCSI) ประสิทธิภาพสูงสำหรับเครื่องแม่ข่ายฐานข้อมูล
- **ECC RAM:** ตรวจจับ 2 บิต และแก้ไขความผิดพลาดระดับ 1 บิต (Single-bit Error) อัตโนมัติ ลดความเสี่ยงระบบล่ม
- **UPS:** แบบ **True Online Double-Conversion** มีเวลาสลับไฟ 0 ms เหมาะที่สุดสำหรับห้อง Data Center

## 3. สูตรลัดระบบเลขฐานและหน่วยความจุข้อมูล
- **แบ่ง 4 บิตแปลงฐาน 2 ↔ ฐาน 16:** จับกลุ่มทีละ 4 บิตจากขวาไปซ้าย เช่น `1101 0110₂` = `13 (D)` และ `6` → **`D6₁₆`** = `(13×16)+6 = 214₁₀`
- **Byte vs bit:** `1 Byte = 8 bits` เวลาคำนวณเวลาส่งไฟล์ผ่านเครือข่าย ต้องแปลง MB เป็น Mb (คูณ 8) ก่อนหารด้วยความเร็ว Mbps เสมอ!
- **SI (ฐาน 10) vs IEC (ฐาน 2):** `1 KB = 1,000 Bytes` ส่วน `1 KiB = 1,024 Bytes` (`1 MiB = 1,024 KiB`)
