import { beforeEach, describe, expect, it } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '@/App';
import { clearAllUserData } from '@/db/repository';
import { useAppStore } from '@/store/useAppStore';

describe('Full App user journey integration', () => {
  beforeEach(async () => {
    await clearAllUserData();
    window.location.hash = '#/';
    useAppStore.setState({
      activePackId: 'pak-kor',
      selectedLevelByPack: { 'pak-kor': 'bachelor' },
      onboardingCompleted: false,
      targetExamDate: null,
      dailyGoalItems: 15,
      theme: 'light',
      fontSize: 'normal',
      verifiedOnlyPractice: false,
    });
  });

  it('walks through onboarding -> dashboard -> procedural practice -> review law flashcards', async () => {
    const user = userEvent.setup();
    render(<App />);

    // 1. Onboarding screen
    expect(await screen.findByText(/เตรียมสอบ ก\.พ\. อย่างเป็นระบบ/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'ข้ามไปหน้าแดชบอร์ดก่อน' }));

    // 2. Dashboard
    expect(await screen.findByText('งานแนะนำวันนี้')).toBeInTheDocument();
    expect(screen.getByText('3 หัวข้อที่ควรเร่งปรับปรุง')).toBeInTheDocument();

    // 3. Practice Hub -> Procedural generator
    const practiceLinks = screen.getAllByRole('link', { name: /ฝึกทำโจทย์/ });
    await user.click(practiceLinks[0]!);
    expect(await screen.findByText(/โจทย์สุ่มอัตโนมัติไม่จำกัด/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /สุ่มโจทย์อนุกรม 10 ข้อ/ }));
    expect(await screen.findByText('ข้อที่ 1 / 10')).toBeInTheDocument();

    const radios = screen.getAllByRole('radio');
    await user.click(radios[0]!);
    expect(await screen.findByText('คำอธิบายเหตุผล:')).toBeInTheDocument();

    // 4. Mock Exam -> Submit -> Result Report (regression test for unmount persistence race)
    const mockLinks = screen.getAllByRole('link', { name: /จำลองสอบ/ });
    await user.click(mockLinks[0]!);
    expect(await screen.findByText(/จำลองสอบเสมือนจริง/)).toBeInTheDocument();

    const startButtons = screen.getAllByRole('button', { name: 'เริ่มทำข้อสอบ' });
    // Second card is Mini Mock (20 items)
    await user.click(startButtons[1]!);
    expect(await screen.findByText('ข้อที่ 1 / 20')).toBeInTheDocument();

    const examRadios = screen.getAllByRole('radio');
    await user.click(examRadios[0]!);
    await user.click(screen.getByRole('button', { name: 'ส่งคำตอบ' }));
    await user.click(await screen.findByRole('button', { name: 'ยืนยันส่งคำตอบ' }));

    expect(await screen.findByText('ผลคะแนนแยกตามรายวิชา')).toBeInTheDocument();
    expect(screen.getByText(/เวลาเฉลี่ยต่อข้อ:/)).toBeInTheDocument();

    // 5. Review Hub -> Law Flashcards
    const reviewLinks = screen.getAllByRole('link', { name: /ทบทวน/ });
    await user.click(reviewLinks[0]!);
    expect(await screen.findByText('ศูนย์ทบทวนความจำและแฟลชการ์ดกฎหมาย')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /แฟลชการ์ดกฎหมาย/ }));
    await user.click(await screen.findByRole('button', { name: 'ดูคำตอบ' }));
    await waitFor(() => {
      expect(screen.getByText('คำตอบและสาระสำคัญ')).toBeInTheDocument();
    });
  });
});
