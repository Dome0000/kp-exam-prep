---
id: pbc-lesson-cloud-emerging
packId: phase-b-computer-core
subject: software-data
topic: cloud-emerging
taxonomyTag: cloud-emerging.cloud-virtualization
title: คลาวด์คอมพิวติ้ง ปัญญาประดิษฐ์ (AI), Big Data และ Blockchain
summary: สรุป IaaS/PaaS/SaaS, GDCC, Container vs VM, Machine Learning/RAG/ธรรมาภิบาล AI, Big Data 5Vs/ETL และ Blockchain/IoT
estimatedMinutes: 14
order: 8
tags:
  - Cloud
  - AI
  - Big Data
  - Blockchain
references: []
---

## 1. Cloud Computing, GDCC และ Containerization
- **ระดับบริการคลาวด์:**
  - **IaaS:** เช่า VM/เครือข่าย/สตอเรจ (ผู้เช่าดูแล OS + แอปเอง)
  - **PaaS:** เช่าแพลตฟอร์มรันโค้ด (ผู้เช่าดูแลเฉพาะแอปและข้อมูล)
  - **SaaS:** ซอฟต์แวร์พร้อมใช้งานทันทีผ่านเว็บ (เช่น อีเมลองค์กร)
- **รูปแบบติดตั้ง:** Public Cloud, Private Cloud และ **Hybrid Cloud** (เก็บข้อมูลลับในองค์กร + ใช้ Public Cloud รองรับโหลด)
- **GDCC (Government Data Center and Cloud Service):** คลาวด์กลางภาครัฐ สนับสนุนนโยบาย Cloud First Policy ลดการลงทุนซ้ำซ้อน
- **Container (Docker) vs VM:** Container แชร์ Host OS Kernel จึงเบาและเปิดทำงานเร็วมาก ส่วน VM จำลองฮาร์ดแวร์และมี Guest OS แยกเต็มชุด

## 2. ปัญญาประดิษฐ์ (AI) และ Generative AI ในภาครัฐ
- **Machine Learning 3 กลุ่ม:** **Supervised Learning** (มีป้ายเฉลย: Classification/Regression), **Unsupervised Learning** (ไม่มีเฉลย: Clustering), **Reinforcement Learning** (เรียนรู้จากรางวัล)
- **Overfitting:** โมเดลท่องจำข้อมูลฝึกดีเกินไปแต่ทำนายข้อมูลใหม่ผิดพลาดสูง
- **RAG (Retrieval-Augmented Generation):** ดึงเอกสารระเบียบจริงของหน่วยงานมาเป็นบริบทให้ LLM ช่วยลดอาการ **Hallucination** (แต่งข้อมูลเท็จ)
- **ธรรมาภิบาล AI ภาครัฐ:** ห้ามป้อนข้อมูลส่วนบุคคล/ความลับราชการลงบริการ AI สาธารณะ และต้องมีมนุษย์ตรวจสอบผล (Human-in-the-loop)

## 3. Big Data, Blockchain และ IoT
- **5Vs ของ Big Data:** **Volume** (ปริมาณ), **Velocity** (ความเร็ว), **Variety** (ความหลากหลาย), **Veracity** (ความน่าเชื่อถือ), **Value** (คุณค่า)
- **ETL:** `Extract` (ดึง) → `Transform` (แปลง/ทำความสะอาด) → `Load` (นำเข้าคลังข้อมูล)
- **Open Government Data:** ต้องเป็นรูปแบบ Machine-readable (CSV/JSON/API) มี Metadata และไม่เปิดเผยข้อมูลส่วนบุคคล
- **Blockchain:** เชื่อมบล็อกด้วยค่า Cryptographic Hash ของบล็อกก่อนหน้าและกระจายสำเนา ทำให้ปลอมแปลงย้อนหลังได้ยาก
- **IoT & GDX:** โปรโตคอล **MQTT** (Publish/Subscribe) น้ำหนักเบาเหมาะกับเซนเซอร์; **GDX** เป็นศูนย์กลางเชื่อมโยง API ระหว่างหน่วยงานรัฐ
