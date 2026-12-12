import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { loadExamPack } from '@/packs/registry';
import { sampleExamByBlueprint } from '@/engine/blueprintSampler';
import { saveMockExamSession } from '@/db/repository';
import { useAppStore } from '@/store/useAppStore';
import { generateId } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/ui/states';

/**
 * Launches a reproducible mock exam set from a shared URL:
 * `#/mock/share?pack=pak-kor&exam=mini-mock&seed=48291`
 */
export function MockSharePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const selectedLevelByPack = useAppStore((s) => s.selectedLevelByPack);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const packId = searchParams.get('pack') ?? 'pak-kor';
    const examId = searchParams.get('exam') ?? 'mini-mock';
    const seedParam = Number(searchParams.get('seed'));
    const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 2569;

    loadExamPack(packId)
      .then(async (pack) => {
        const exam = pack.blueprint.exams.find((e) => e.id === examId);
        if (!exam) {
          throw new Error(`ไม่พบรูปแบบการสอบ "${examId}" ในชุดข้อสอบนี้`);
        }

        const levelId = selectedLevelByPack[pack.manifest.id] ?? pack.blueprint.defaultLevelId;
        const questionIds = sampleExamByBlueprint(pack, exam, seed);
        const now = Date.now();
        const id = generateId();
        const durationSeconds = exam.timeLimitMinutes * 60;

        await saveMockExamSession({
          id,
          packId: pack.manifest.id,
          examId: exam.id,
          levelId,
          seed,
          status: 'in-progress',
          timerMode: 'pauseable',
          questionIds,
          answers: {},
          itemTimeSpentMs: {},
          flaggedIds: [],
          currentIndex: 0,
          durationSeconds,
          remainingSeconds: durationSeconds,
          startedAt: now,
          updatedAt: now,
        });

        if (!cancelled) {
          navigate(`/mock/run/${id}`, { replace: true });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'ไม่สามารถเปิดชุดข้อสอบจากลิงก์ที่แชร์ได้');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [searchParams, navigate, selectedLevelByPack]);

  if (error) {
    return (
      <ErrorState
        title="ไม่สามารถเปิดชุดข้อสอบที่แชร์ได้"
        message={error}
        action={
          <Button asChild>
            <Link to="/mock">กลับหน้าจำลองสอบ</Link>
          </Button>
        }
      />
    );
  }

  return <LoadingState message="กำลังจัดเตรียมชุดข้อสอบจากรหัส Seed..." />;
}
