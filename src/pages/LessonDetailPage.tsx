import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, BookMarked, CheckCircle2, Clock, PenTool, Sparkles } from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { getPackLessonProgress, markLessonRead, setLessonCompleted } from '@/db/repository';
import { MarkdownRenderer } from '@/components/content/MarkdownRenderer';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorState, LoadingState } from '@/components/ui/states';

export function LessonDetailPage() {
  const { lessonId } = useParams<{ packId?: string; lessonId: string }>();
  const { pack, isLoading, error } = useActiveExamPack();
  const packId = pack?.manifest.id ?? 'pak-kor';

  const progressList = useLiveQuery(() => getPackLessonProgress(packId), [packId], []);

  useEffect(() => {
    if (pack && lessonId) {
      void markLessonRead(pack.manifest.id, lessonId);
    }
  }, [pack, lessonId]);

  if (isLoading) return <LoadingState message="กำลังโหลดบทเรียน..." />;
  if (error || !pack) return <ErrorState message={error ?? 'ไม่พบข้อมูลบทเรียน'} />;

  const lesson = pack.lessons.find((l) => l.id === lessonId);
  if (!lesson) {
    return (
      <ErrorState
        title="ไม่พบบทเรียนที่ต้องการ"
        message="ไม่พบไฟล์บทเรียนตามรหัสที่ระบุ"
        action={
          <Button asChild variant="outline">
            <Link to="/learn">กลับไปยังคลังบทเรียน</Link>
          </Button>
        }
      />
    );
  }

  const subject = pack.manifest.subjects.find((s) => s.id === lesson.subject);
  const topic = subject?.topics.find((t) => t.id === lesson.topic);
  const isCompleted = progressList.some((p) => p.lessonId === lesson.id && p.completed);

  const handleToggleComplete = async () => {
    await setLessonCompleted(pack.manifest.id, lesson.id, !isCompleted);
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button asChild variant="ghost" size="sm">
          <Link to={`/learn?subject=${lesson.subject}`}>
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>กลับไปคลังบทเรียน</span>
          </Link>
        </Button>

        <Button
          type="button"
          variant={isCompleted ? 'success' : 'outline'}
          size="sm"
          onClick={handleToggleComplete}
        >
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          <span>{isCompleted ? 'เรียนจบบทนี้แล้ว' : 'ทำเครื่องหมายว่าเรียนจบ'}</span>
        </Button>
      </div>

      <article className="space-y-6 rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <header className="space-y-3 border-b border-border pb-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{subject?.name}</Badge>
            {topic && <Badge variant="outline">{topic.name}</Badge>}
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              ประมาณ {lesson.estimatedMinutes} นาที
            </span>
          </div>
          <h1 className="text-2xl font-bold leading-snug text-foreground sm:text-3xl">
            {lesson.title}
          </h1>
          <p className="thai-prose text-base text-muted-foreground">{lesson.summary}</p>
        </header>

        <MarkdownRenderer content={lesson.bodyMarkdown} />

        {lesson.references.length > 0 && (
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs">
            <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-primary">
              <BookMarked className="h-4 w-4" aria-hidden="true" />
              <span>กฎหมายและแหล่งอ้างอิงที่เกี่ยวข้อง</span>
            </div>
            <ul className="space-y-1 text-foreground/90">
              {lesson.references.map((ref, idx) => (
                <li key={idx}>• {ref}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
          <Button
            type="button"
            variant={isCompleted ? 'outline' : 'success'}
            onClick={handleToggleComplete}
          >
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            <span>{isCompleted ? 'เรียนจบบทนี้แล้ว' : 'บันทึกว่าเรียนจบบทนี้'}</span>
          </Button>

          <div className="flex flex-wrap gap-2">
            {topic?.supportsGenerator && (
              <Button asChild variant="secondary">
                <Link to={`/practice/run?generator=${topic.supportsGenerator}&count=10`}>
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                  <span>ฝึกโจทย์สุ่มไม่จำกัด</span>
                </Link>
              </Button>
            )}
            <Button asChild>
              <Link to={`/practice/run?subject=${lesson.subject}&topic=${lesson.topic}`}>
                <PenTool className="h-4 w-4" aria-hidden="true" />
                <span>ฝึกทำโจทย์หัวข้อนี้</span>
              </Link>
            </Button>
          </div>
        </div>
      </article>
    </div>
  );
}
