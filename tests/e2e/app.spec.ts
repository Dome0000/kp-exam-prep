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
});
