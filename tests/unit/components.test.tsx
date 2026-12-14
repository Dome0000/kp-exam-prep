import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QuestionCard } from '@/components/content/QuestionCard';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import type { PassageGroup, Question } from '@/packs/schema';

const sampleLawQuestion: Question = {
  id: 'q-test-law',
  packId: 'pak-kor',
  subject: 'civics',
  topic: 'admin-org',
  subtopic: 'พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534',
  difficulty: 1,
  type: 'single-choice',
  stem: 'หน่วยงานใดไม่มีฐานะเป็นนิติบุคคล',
  choices: ['กระทรวง', 'กรม', 'จังหวัด', 'อำเภอ'],
  answer: 3,
  explanation: 'ตามมาตรา 7 และมาตรา 52 จังหวัดและกรมเป็นนิติบุคคล แต่อำเภอไม่เป็นนิติบุคคล',
  references: [
    {
      label: 'พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534 มาตรา 7, มาตรา 52',
      lawTitle: 'พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534',
      year: 'พ.ศ. 2534',
      section: 'มาตรา 7, มาตรา 52',
    },
  ],
  tags: ['กฎหมาย'],
  source: 'original',
  reviewStatus: 'needs-review',
  version: 1,
};

const sampleTableGroup: PassageGroup = {
  id: 'pg-test-table',
  packId: 'pak-kor',
  subject: 'analytical',
  topic: 'data-table',
  kind: 'table',
  title: 'ตารางทดสอบงบประมาณ',
  tableData: {
    headers: ['ภูมิภาค', '2567'],
    rows: [
      ['ภาคเหนือ', '150'],
      ['ภาคใต้', '120'],
    ],
  },
};

describe('Content UI components', () => {
  it('renders (1)-(4) choices, law review badge, explanation, and law references', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();

    const { rerender } = render(
      <QuestionCard
        question={sampleLawQuestion}
        questionNumber={1}
        totalQuestions={25}
        showAnswer={false}
        onSelectAnswer={onSelect}
      />,
    );

    expect(screen.getByText('รอตรวจสอบความถูกต้องทางกฎหมาย')).toBeInTheDocument();
    expect(screen.getByText('(4)')).toBeInTheDocument();

    await user.click(screen.getByRole('radio', { name: /อำเภอ/ }));
    expect(onSelect).toHaveBeenCalledWith(3);

    rerender(
      <QuestionCard
        question={sampleLawQuestion}
        questionNumber={1}
        totalQuestions={25}
        selectedAnswer={3}
        showAnswer={true}
      />,
    );

    expect(screen.getByText('ตอบถูกต้อง')).toBeInTheDocument();
    expect(screen.getByText(/พ.ร.บ.ระเบียบบริหารราชการแผ่นดิน พ.ศ. 2534/)).toBeInTheDocument();
  });

  it('renders structured table passage groups', () => {
    render(<PassageGroupCard group={sampleTableGroup} />);
    expect(screen.getByText('ตารางทดสอบงบประมาณ')).toBeInTheDocument();
    expect(screen.getByText('ภาคเหนือ')).toBeInTheDocument();
    expect(screen.getByText('150')).toBeInTheDocument();
  });

  it('renders inline figureSvg when present on a question', () => {
    const svgQuestion: Question = {
      id: 'q-svg-ui-test',
      packId: 'pak-kor',
      subject: 'analytical',
      topic: 'number-series',
      subtopic: 'อนุกรมรูปภาพ',
      difficulty: 1,
      type: 'single-choice',
      stem: 'พจน์ถัดไปมีวงกลมกี่วง?',
      figureSvg:
        "<svg viewBox='0 0 100 40' xmlns='http://www.w3.org/2000/svg' role='img' aria-label='ภาพอนุกรมวงกลม'><circle cx='20' cy='20' r='8' stroke='currentColor'/></svg>",
      choices: ['1 วง', '2 วง', '3 วง', '4 วง'],
      answer: 3,
      explanation: 'จำนวนวงกลมเพิ่มขึ้นทีละ 1 วงในแต่ละพจน์',
      references: [],
      tags: ['analytical'],
      source: 'original',
      reviewStatus: 'verified',
      version: 1,
    };

    render(<QuestionCard question={svgQuestion} questionNumber={1} totalQuestions={5} showAnswer={false} />);
    expect(screen.getByRole('img', { name: 'ภาพอนุกรมวงกลม' })).toBeInTheDocument();
  });
});
