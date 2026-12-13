---
id: pbc-lesson-network
packId: phase-b-computer-core
subject: cs-core
topic: network
taxonomyTag: network.osi-tcpip
title: ระบบเครือข่ายคอมพิวเตอร์ OSI, TCP/IP และสูตรลัด Subnetting
summary: สรุป OSI 7 Layers, พอร์ตมาตรฐาน TCP/UDP, อุปกรณ์เครือข่าย, VLAN/DMZ และเทคนิคคำนวณ CIDR/Subnetting ให้เสร็จใน 30 วินาที
estimatedMinutes: 15
order: 3
tags:
  - เครือข่าย
  - OSI Model
  - Subnetting
  - CIDR
references: []
---

## 1. แบบจำลอง OSI 7 Layers และพอร์ตมาตรฐาน
| Layer | ชื่อชั้น | หน่วยข้อมูล (PDU) | ตัวอย่างโปรโตคอล / อุปกรณ์ |
|---|---|---|---|
| 7 | Application | Data | HTTP(80), HTTPS(443), DNS(53), SSH(22), SMTP(25), FTP(21) |
| 6 | Presentation | Data | TLS/SSL, JPEG, UTF-8 |
| 5 | Session | Data | NetBIOS, RPC |
| 4 | Transport | Segment / Datagram | **TCP** (3-Way Handshake: SYN→SYN-ACK→ACK), **UDP** (Low Latency) |
| 3 | Network | Packet | **IPv4/IPv6**, ICMP (`ping`/`traceroute`), **Router** |
| 2 | Data Link | Frame | Ethernet (MAC Address), **ARP**, **Switch**, VLAN (802.1Q) |
| 1 | Physical | Bit | Hub, สาย UTP (≤100 ม.), Fiber Optic (SMF ไกลหลาย กม. กัน EMI) |

## 2. สูตรลัด Subnetting IPv4 (ออกสอบบ่อยมาก!)
- **Private IPv4 (RFC 1918):** `10.0.0.0/8`, `172.16.0.0/12` (172.16–172.31), `192.168.0.0/16`
- **สูตรคำนวณจาก Prefix `/n` (สำหรับ `/24` ถึง `/30`):**
  - จำนวนบิต Host: $h = 32 - n$
  - **Block Size** = $2^h$
  - **Subnet Mask อ็อกเท็ตสุดท้าย** = $256 - \text{Block Size}$
  - **จำนวน Usable Hosts** = $2^h - 2$ (หัก Network ID และ Broadcast)

| Prefix | Subnet Mask | Block Size | Usable Hosts |
|---|---|---|---|
| `/24` | 255.255.255.0 | 256 | 254 |
| `/25` | 255.255.255.128 | 128 | 126 |
| `/26` | 255.255.255.192 | 64 | 62 |
| `/27` | 255.255.255.224 | 32 | 30 |
| `/28` | 255.255.255.240 | 16 | 14 |
| `/29` | 255.255.255.248 | 8 | 6 |
| `/30` | 255.255.255.252 | 4 | 2 (ลิงก์ Point-to-Point) |

## 3. การออกแบบเครือข่ายปลอดภัย
- **VLAN:** แยก Broadcast Domain เชิงตรรกะบน Switch เดียวกัน
- **DMZ (Demilitarized Zone):** เขตกันชนสำหรับวาง Public Web Server เพื่อไม่ให้ทราฟฟิกภายนอกเข้าถึงฐานข้อมูลภายในโดยตรง
