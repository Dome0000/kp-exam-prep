---
id: pbc-lesson-programming
packId: phase-b-computer-core
subject: software-data
topic: programming
taxonomyTag: programming.logic-algorithms
title: การเขียนโปรแกรม OOP, Web API และ Mobile Application
summary: สรุปผังงาน ตรรกะวนซ้ำ 4 เสาหลัก OOP, Compiler vs Interpreter, RESTful API/HTTP Status, CORS และ Mobile App (Native/Cross-Platform/PWA)
estimatedMinutes: 12
order: 7
tags:
  - การเขียนโปรแกรม
  - OOP
  - REST API
  - Mobile App
references: []
---

## 1. ตรรกะ ผังงาน และ 4 เสาหลัก OOP
- **สัญลักษณ์ Flowchart:** แคปซูล (เริ่มต้น/สิ้นสุด), สี่เหลี่ยมผืนผ้า (ประมวลผล), สี่เหลี่ยมด้านขนาน (Input/Output), **สี่เหลี่ยมข้าวหลามตัด (Decision/เงื่อนไข)**
- **Recursion:** ต้องมี **Base Case** (เงื่อนไขหยุด) มิฉะนั้นเกิด Stack Overflow
- **4 เสาหลัก OOP:**
  1. **Encapsulation:** ห่อหุ้มข้อมูลและเมธอด ซ่อนรายละเอียดภายในด้วย `private`
  2. **Inheritance:** สืบทอดคุณสมบัติจากคลาสแม่สู่คลาสลูก
  3. **Polymorphism:** เมธอดชื่อเดียวกันแสดงพฤติกรรมต่างกันตามออบเจกต์
  4. **Abstraction:** ซ่อนความซับซ้อน เผยเฉพาะส่วนจำเป็นผ่าน Interface/Abstract Class
- **Compiler vs Interpreter:** Compiler แปลทั้งโปรแกรมเป็นภาษาเครื่องก่อนรัน (เร็ว); Interpreter แปลและรันทีละคำสั่ง
- **Git:** `git init`, `git status`, `git add`, `git commit`, `git push`, `git pull` (fetch + merge)

## 2. การพัฒนา Web Application และ RESTful API
- **HTTP Methods:** `GET` (อ่าน — Safe & Idempotent), `POST` (สร้างใหม่), `PUT` (แทนที่ทั้งชุด), `PATCH` (แก้บางส่วน), `DELETE` (ลบ)
- **HTTP Status Codes ที่ออกสอบบ่อย:**
  - `200 OK`, `201 Created`, `204 No Content`
  - `400 Bad Request`, **`401 Unauthorized`** (ยังไม่ยืนยันตัวตน), **`403 Forbidden`** (ยืนยันตัวตนแล้วแต่ไม่มีสิทธิ์), `404 Not Found`
  - `500 Internal Server Error`, `503 Service Unavailable`
- **ความปลอดภัยเว็บ:** ต้องทำ **Server-side Input Validation เสมอ** (อย่าพึ่งแค่ JavaScript ฝั่งเบราว์เซอร์) และกำหนด **CORS** ให้เฉพาะโดเมนที่เชื่อถือได้

## 3. การพัฒนา Mobile Application
- **Native App:** Kotlin/Java (Android) และ Swift (iOS) — ประสิทธิภาพสูงสุดแต่ต้องดูแล 2 โค้ดเบส
- **Cross-Platform:** **Flutter** หรือ **React Native** — เขียนโค้ดเบสเดียวรันได้ทั้ง Android/iOS ประหยัดงบประมาณ
- **PWA (Progressive Web App):** ใช้ผ่านเบราว์เซอร์ได้ทันที ติดตั้งลงหน้าจอโฮมและทำงานออฟไลน์บางส่วนได้ด้วย Service Worker
