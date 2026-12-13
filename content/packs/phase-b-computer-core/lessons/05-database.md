---
id: pbc-lesson-database
packId: phase-b-computer-core
subject: software-data
topic: database
taxonomyTag: database.modeling-normalization
title: ระบบฐานข้อมูล Normalization ภาษา SQL และ NoSQL
summary: สรุป ER Diagram, กฎ 1NF–3NF, คำสั่ง SQL (DDL/DML/JOIN/GROUP BY/HAVING), คุณสมบัติ ACID และ NoSQL 4 ประเภท
estimatedMinutes: 14
order: 5
tags:
  - ฐานข้อมูล
  - SQL
  - Normalization
  - NoSQL
references: []
---

## 1. โมเดลเชิงสัมพันธ์และการปรับบรรทัดฐาน (Normalization)
- **Primary Key (Entity Integrity):** ห้ามซ้ำ (Unique) และห้ามว่าง (NOT NULL)
- **Foreign Key (Referential Integrity):** ต้องอ้างอิงค่า PK ที่มีอยู่จริงในตารางแม่ (หรือ NULL)
- **ความสัมพันธ์ M:N:** ต้องแตกเป็นตารางเชื่อมกลาง (Junction Table) ที่เก็บ FK ของทั้งสองฝั่ง
- **Normalization 1NF → 2NF → 3NF:**
  - **1NF:** ทุกช่องเก็บค่าเดี่ยว (Atomic) ไม่มีกลุ่มข้อมูลซ้ำ
  - **2NF:** เป็น 1NF + ไม่มี **Partial Dependency** (คอลัมน์ขึ้นกับเพียงบางส่วนของ Composite PK)
  - **3NF:** เป็น 2NF + ไม่มี **Transitive Dependency** (คอลัมน์ที่ไม่ใช่คีย์ขึ้นต่อกันเอง)

## 2. ภาษา SQL ที่ออกสอบบ่อย
- **หมวดคำสั่ง:** DDL (`CREATE`, `ALTER`, `DROP`, `TRUNCATE`) | DML (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) | DCL (`GRANT`, `REVOKE`) | TCL (`COMMIT`, `ROLLBACK`)
- **ลำดับการประมวลผลใน SQL:** `FROM/JOIN` → `WHERE` (กรองรายแถว) → `GROUP BY` → `HAVING` (กรองหลังจัดกลุ่มด้วย `COUNT/SUM/AVG`) → `SELECT` → `ORDER BY`
- **INNER JOIN vs LEFT JOIN:** `INNER JOIN` คืนเฉพาะแถวที่จับคู่กันได้ทั้งสองตาราง ส่วน `LEFT JOIN` คืนทุกแถวของตารางซ้ายแม้ฝั่งขวาไม่มีข้อมูล (เป็น `NULL`)
- **Index:** เร่งความเร็ว `SELECT/WHERE/JOIN` แต่เพิ่มพื้นที่จัดเก็บและทำให้ `INSERT/UPDATE/DELETE` ช้าลงเล็กน้อย

## 3. ACID, OLTP/OLAP และ NoSQL
- **ACID:** **A**tomicity (สำเร็จทั้งหมดหรือย้อนกลับทั้งหมด), **C**onsistency, **I**solation (ป้องกัน Dirty Read), **D**urability
- **OLTP vs OLAP:** OLTP รองรับธุรกรรมรายวัน (Normalized); OLAP วิเคราะห์ข้อมูลหลายมิติใน Data Warehouse
- **NoSQL 4 กลุ่ม:** Document (`MongoDB`), Key-Value (`Redis`), Column-Family (`Cassandra`), Graph (`Neo4j`)
- **โครงสร้างข้อมูลพื้นฐาน:** `Stack` = LIFO, `Queue` = FIFO, `Binary Search` บนข้อมูลที่เรียงแล้ว = `O(log n)`
