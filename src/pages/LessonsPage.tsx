import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, BookOpen, CheckCircle2, Clock } from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import { getPackLessonProgress } from '@/db/repository';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

export function LessonsPage() {
  const { pack, isLoading, error } = useActiveExamPack();
  const [searchParams, setSearchParams] = useSearchParams();
  const packId = pack?.manifest.id ?? 'pak-kor';

  const progress = useLiveQuery(() => getPackLessonProgress(packId), [packId], []);

  if (isLoading) return <LoadingState message="กำลังโหลดคลังบทเรียน..." />;
  if (error || !pack) return <ErrorState message={error ?? 'ไม่พบข้อมูลบทเรียน'} />;

  const completedIds = new Set(progress.filter((p) => p.completed).map((p) => p.lessonId));
  const activeSubject = searchParams.get('subject') ?? 'all';

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          คลังบทเรียนสรุปสาระสำคัญ ({pack.manifest.shortName})
        </h1>
        <p className="text-sm text-muted-foreground">
          ศึกษาหลักการ สูตรลัด เทคนิคทำโจทย์ให้เร็ว ข้อกฎหมายสำคัญ และตัวอย่างโจทย์พร้อมวิธีคิดครบทุกหัวข้อ
        </p>
      </div>

      {pack.lessons.length === 0 ? (
        <EmptyState
          title="ยังไม่มีบทเรียนในชุดข้อสอบนี้"
          description="ชุดข้อสอบนี้ยังไม่ได้เพิ่มไฟล์บทเรียน Markdown"
        />
      ) : (
        <Tabs
          value={activeSubject}
          onValueChange={(value) => {
            if (value === 'all') setSearchParams({});
            else setSearchParams({ subject: value });
          }}
        >
          <TabsList>
            <TabsTrigger value="all">ทุกวิชา ({pack.lessons.length})</TabsTrigger>
            {pack.manifest.subjects.map((subject) => {
              const count = pack.lessons.filter((l) => l.subject === subject.id).length;
              return (
                <TabsTrigger key={subject.id} value={subject.id}>
                  {subject.shortName} ({count})
                </TabsTrigger>
              );
            })}
          </TabsList>

          {['all', ...pack.manifest.subjects.map((s) => s.id)].map((tabKey) => {
            const lessons =
              tabKey === 'all'
                ? pack.lessons
                : pack.lessons.filter((l) => l.subject === tabKey);

            return (
              <TabsContent key={tabKey} value={tabKey}>
                <div className="grid gap-4 md:grid-cols-2">
                  {lessons.map((lesson) => {
                    const subject = pack.manifest.subjects.find((s) => s.id === lesson.subject);
                    const topic = subject?.topics.find((t) => t.id === lesson.topic);
                    const isDone = completedIds.has(lesson.id);

                    return (
                      <Card key={lesson.id} className="flex flex-col justify-between">
                        <CardHeader className="pb-3">
                          <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant="secondary">{subject?.shortName}</Badge>
                              {topic && <Badge variant="outline">{topic.name}</Badge>}
                            </div>
                            {isDone && (
                              <Badge variant="success" className="gap-1">
                                <CheckCircle2 className="h-3 w-3" />
                                เรียนจบแล้ว
                              </Badge>
                            )}
                          </div>
                          <CardTitle className="text-base">{lesson.title}</CardTitle>
                          <CardDescription className="thai-prose pt-1">
                            {lesson.summary}
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="flex items-center justify-between pt-0">
                          <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            ประมาณ {lesson.estimatedMinutes} นาที
                          </span>
                          <Button asChild size="sm" variant={isDone ? 'outline' : 'default'}>
                            <Link to={`/learn/${pack.manifest.id}/${lesson.id}`}>
                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>{isDone ? 'ทบทวนบทเรียน' : 'เริ่มเรียน'}</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </Button>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      )}
    </div>
  );
}
