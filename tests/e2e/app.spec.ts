import { expect, test } from '@playwright/test';

test.describe('พร้อมสอบ ก.พ. E2E user journey', () => {
  test('onboarding -> practice -> mock exam (focus mode & shortcuts) -> result -> review', async ({
    page,
  }) => {
    await page.goto('./');

    // 1. Onboarding
    await expect(page.getByRole('heading', { name: /เตรียมสอบ ก\.พ\./ })).toBeVisible();
    await page.getByRole('button', { name: 'ข้ามไปหน้าแดชบอร์ดก่อน' }).click();

    // Dashboard loads
    await expect(page.getByText('งานแนะนำวันนี้')).toBeVisible();
    await expect(page.getByText('3 หัวข้อที่ควรเร่งปรับปรุง')).toBeVisible();

    // 2. Practice (including procedural generator)
    await page.getByRole('link', { name: 'ฝึกทำโจทย์' }).first().click();
    await expect(page.getByText('โจทย์สุ่มอัตโนมัติไม่จำกัด')).toBeVisible();
    await page.getByRole('link', { name: 'สุ่มโจทย์อนุกรม 10 ข้อ' }).click();
    await expect(page.getByText('ข้อที่ 1 / 10')).toBeVisible();
    await page.keyboard.press('1');
    await expect(page.getByText('คำอธิบายเหตุผล:')).toBeVisible();

    // 3. Mock Exam (Mini Mock 20q in Focus Mode with keyboard shortcut + submit)
    await page.getByRole('link', { name: 'จำลองสอบ' }).first().click();
    await expect(page.getByRole('heading', { name: /จำลองสอบเสมือนจริง/ })).toBeVisible();

    const miniCard = page
      .locator('div', { hasText: 'มินิเทสต์รวม 3 วิชา' })
      .filter({ has: page.getByRole('button', { name: 'เริ่มทำข้อสอบ' }) })
      .last();
    await miniCard.getByRole('button', { name: 'เริ่มทำข้อสอบ' }).click();

    await expect(page.getByText('ข้อที่ 1 / 20')).toBeVisible();
    await page.keyboard.press('2');
    await page.keyboard.press('f');

    // 4. Submit -> Result
    await page.getByRole('button', { name: 'ส่งคำตอบ' }).click();
    await page.getByRole('button', { name: 'ยืนยันส่งคำตอบ' }).click();
    await expect(page.getByText('ผลคะแนนแยกตามรายวิชา')).toBeVisible();
    await expect(page.getByText(/เวลาเฉลี่ยต่อข้อ:/)).toBeVisible();

    // 5. Review Hub & Law Flashcards
    await page.getByRole('link', { name: 'ทบทวน' }).first().click();
    await expect(page.getByRole('heading', { name: /ศูนย์ทบทวนความจำและแฟลชการ์ดกฎหมาย/ })).toBeVisible();
    await page.getByRole('tab', { name: /แฟลชการ์ดกฎหมาย/ }).click();
    await page.getByRole('button', { name: 'ดูคำตอบ', exact: true }).click();
    await expect(page.getByText('คำตอบและสาระสำคัญ')).toBeVisible();
  });

  test('phase B computer: profile picker -> weighted coverage -> CS generator -> written rubric -> custom builder', async ({
    page,
  }) => {
    await page.goto('./#/profiles');
    await expect(
      page.getByRole('heading', { name: /เลือกภาคสอบ ตำแหน่ง และโปรไฟล์หน่วยงาน/ }),
    ).toBeVisible();

    // Activate local-dla (กสถ.) profile
    const dlaCard = page
      .locator('div', { hasText: 'ท้องถิ่น (กสถ. / อปท. ทั่วประเทศ)' })
      .filter({ has: page.getByRole('button', { name: /เลือกใช้โปรไฟล์นี้/ }) })
      .last();
    await dlaCard.getByRole('button', { name: /เลือกใช้โปรไฟล์นี้/ }).click();

    // Dashboard adapts with TopicCoveragePanel
    await expect(page.getByText('ความพร้อมรายหัวข้อตามน้ำหนักโปรไฟล์')).toBeVisible();

    // Practice Hub shows CS procedural generators + Written Rubric
    await page.getByRole('link', { name: 'ฝึกทำโจทย์' }).first().click();
    await expect(page.getByText(/Subnetting, SQL และเลขฐาน/)).toBeVisible();
    await page.getByRole('link', { name: /สุ่มโจทย์ Subnetting/ }).click();
    await expect(page.getByText('ข้อที่ 1 / 10')).toBeVisible();
    await page.keyboard.press('1');
    await expect(page.getByText('คำอธิบายเหตุผล:')).toBeVisible();

    // Written/Practical self-check rubric mode
    await page.goto('./#/practice/run?mode=written');
    await expect(page.getByText(/โหมดฝึกเขียนตอบและประเมินตนเองด้วยเกณฑ์ Rubric/)).toBeVisible();
    await page.getByRole('button', { name: /เปิดดูแนวคำตอบมาตรฐาน/ }).click();
    await expect(page.getByText('เกณฑ์การประเมินตนเอง (Self-Check Rubric)')).toBeVisible();

    // Custom Profile Builder offline parser
    await page.goto('./#/profiles/builder');
    await page.getByRole('button', { name: /โหลดตัวอย่างข้อความประกาศ/ }).click();
    await page.getByRole('button', { name: /วิเคราะห์และจับคู่หัวข้ออัตโนมัติ/ }).click();
    await expect(page.getByText(/ขั้นตอนที่ 2: ตรวจสอบและปรับแท็กหัวข้อ/)).toBeVisible();
  });
});
