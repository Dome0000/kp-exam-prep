import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  ArrowRight,
  Bookmark,
  Brain,
  CheckCircle2,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { useActiveExamPack } from '@/hooks/useExamPack';
import {
  getActiveMistakes,
  getAllSrsCards,
  getDueSrsCards,
  getPackBookmarks,
  recordQuestionAttempt,
  reviewSrsCard,
} from '@/db/repository';
import type { SrsGrade } from '@/engine/srs';
import { PassageGroupCard } from '@/components/content/PassageGroupCard';
import { QuestionCard } from '@/components/content/QuestionCard';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/states';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { cn } from '@/lib/utils';

const srsGradeButtons: Array<{ grade: SrsGrade; label: string; hint: string; className: string }> = [
  { grade: 0, label: 'ลืม', hint: 'ทบทวนใหม่พรุ่งนี้', className: 'border-destructive/40 text-destructive hover:bg-destructive/10' },
  { grade: 1, label: 'ยาก', hint: 'ทบทวนเร็วขึ้น', className: 'border-warning/40 text-warning hover:bg-warning/10' },
  { grade: 2, label: 'พอจำได้', hint: 'ตามรอบปกติ', className: 'border-primary/40 text-primary hover:bg-primary/10' },
  { grade: 3, label: 'แม่นมาก', hint: 'เว้นระยะนานขึ้น', className: 'border-success/40 text-success hover:bg-success/10' },
];

export function ReviewHubPage() {
  const { pack, isLoading, error } = useActiveExamPack();
  const [searchParams, setSearchParams] = useSearchParams();
  const packId = pack?.manifest.id ?? 'pak-kor';

  const activeTab = searchParams.get('tab') ?? 'mistakes';

  const mistakes = useLiveQuery(() => getActiveMistakes(packId), [packId], []);
  const bookmarks = useLiveQuery(() => getPackBookmarks(packId), [packId], []);
  const dueQuestionSrs = useLiveQuery(() => getDueSrsCards(packId, 'question'), [packId], []);
  const allSrs = useLiveQuery(() => getAllSrsCards(packId), [packId], []);

  // Interactive SRS Question state
  const [srsSelectedAnswer, setSrsSelectedAnswer] = useState<number | undefined>(undefined);

  // Interactive Law Flashcard state
  const [flashcardTopic, setFlashcardTopic] = useState<string>('all');
  const [flashcardIndex, setFlashcardIndex] = useState<number>(0);
  const [isFlipped, setIsFlipped] = useState<boolean>(false);

  const srsByFlashcardId = useMemo(() => {
    const map = new Map<string, { intervalDays: number; repetitions: number; dueAt: number }>();
    for (const card of allSrs) {
      if (card.kind === 'flashcard') {
        map.set(card.itemId, {
          intervalDays: card.intervalDays,
          repetitions: card.repetitions,
          dueAt: card.dueAt,
        });
      }
    }
    return map;
  }, [allSrs]);

  if (isLoading) return <LoadingState message="กำลังโหลดศูนย์ทบทวน..." />;
  if (error || !pack) return <ErrorState message={error ?? 'ไม่พบข้อมูลทบทวน'} />;

  const civicsSubject = pack.manifest.subjects.find((s) => s.id === 'civics');
  const filteredFlashcards = pack.flashcards.filter(
    (fc) => flashcardTopic === 'all' || fc.topic === flashcardTopic,
  );
  const safeCardIndex =
    filteredFlashcards.length > 0 ? flashcardIndex % filteredFlashcards.length : 0;
  const activeFlashcard = filteredFlashcards[safeCardIndex];
  const activeFlashcardSrs = activeFlashcard ? srsByFlashcardId.get(activeFlashcard.id) : undefined;

  const currentDueCard = dueQuestionSrs[0];
  const currentSrsQuestion = currentDueCard ? pack.questionsById[currentDueCard.itemId] : undefined;
  const currentSrsPassage = currentSrsQuestion?.passageGroupId
    ? pack.passagesById[currentSrsQuestion.passageGroupId]
    : undefined;

  const handleSelectSrsAnswer = async (choiceIdx: number) => {
    if (!currentSrsQuestion || srsSelectedAnswer !== undefined) return;
    setSrsSelectedAnswer(choiceIdx);
    await recordQuestionAttempt({
      packId: pack.manifest.id,
      questionId: currentSrsQuestion.id,
      subjectId: currentSrsQuestion.subject,
      topicId: currentSrsQuestion.topic,
      selectedAnswer: choiceIdx,
      isCorrect: choiceIdx === currentSrsQuestion.answer,
      mode: 'srs',
    });
  };

  const handleGradeSrsQuestion = async (grade: SrsGrade) => {
    if (!currentSrsQuestion) return;
    await reviewSrsCard({
      packId: pack.manifest.id,
      kind: 'question',
      itemId: currentSrsQuestion.id,
      subjectId: currentSrsQuestion.subject,
      topicId: currentSrsQuestion.topic,
      grade,
    });
    setSrsSelectedAnswer(undefined);
  };

  const handleGradeFlashcard = async (grade: SrsGrade) => {
    if (!activeFlashcard) return;
    await reviewSrsCard({
      packId: pack.manifest.id,
      kind: 'flashcard',
      itemId: activeFlashcard.id,
      subjectId: activeFlashcard.subject,
      topicId: activeFlashcard.topic,
      grade,
    });
    setIsFlipped(false);
    setFlashcardIndex((i) => i + 1);
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          ศูนย์ทบทวนความจำและแฟลชการ์ดกฎหมาย
        </h1>
        <p className="text-sm text-muted-foreground">
          เก็บตกข้อที่ตอบผิด ทบทวนด้วยระบบเว้นระยะ SM-2 เปิดดูข้อที่บันทึกไว้ และท่องแฟลชการ์ดมาตรากฎหมาย
        </p>
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setSearchParams({ tab: v })}
      >
        <TabsList>
          <TabsTrigger value="mistakes" className="gap-1.5">
            <RotateCcw className="h-3.5 w-3.5" />
            <span>คลังข้อที่ทำผิด ({mistakes.length})</span>
          </TabsTrigger>
          <TabsTrigger value="srs" className="gap-1.5">
            <Brain className="h-3.5 w-3.5" />
            <span>ทบทวน SM-2 ({dueQuestionSrs.length})</span>
          </TabsTrigger>
          <TabsTrigger value="flashcards" className="gap-1.5">
            <Layers className="h-3.5 w-3.5" />
            <span>แฟลชการ์ดกฎหมาย ({pack.flashcards.length})</span>
          </TabsTrigger>
          <TabsTrigger value="bookmarks" className="gap-1.5">
            <Bookmark className="h-3.5 w-3.5" />
            <span>บันทึกไว้ ({bookmarks.length})</span>
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Wrong-Answer Notebook */}
        <TabsContent value="mistakes" className="space-y-4">
          {mistakes.length === 0 ? (
            <EmptyState
              title="ยังไม่มีข้อที่ค้างทบทวนในคลังข้อที่ทำผิด"
              description="ยอดเยี่ยมมาก! เมื่อคุณตอบผิดในโหมดฝึกทำโจทย์หรือจำลองสอบ ระบบจะรวบรวมข้อเหล่านั้นมาไว้ที่นี่โดยอัตโนมัติ"
              action={
                <Button asChild>
                  <Link to="/practice">ไปฝึกทำโจทย์</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4">
                <div>
                  <div className="font-semibold text-foreground">
                    มีข้อสอบที่รอแก้ตัวทั้งหมด {mistakes.length} ข้อ
                  </div>
                  <div className="text-xs text-muted-foreground">
                    เมื่อตอบถูกในโหมดฝึกทบทวน ระบบจะทำเครื่องหมายว่าแก้ไขแล้วโดยอัตโนมัติ
                  </div>
                </div>
                <Button asChild>
                  <Link to="/practice/run?mode=mistakes">
                    <span>เริ่มทบทวนทั้งหมด</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>

              <div className="grid gap-3">
                {mistakes.map((m) => {
                  const q = pack.questionsById[m.questionId];
                  if (!q) return null;
                  const topicName = pack.manifest.subjects
                    .flatMap((s) => s.topics)
                    .find((t) => t.id === q.topic)?.name;
                  return (
                    <Card key={m.id}>
                      <CardContent className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant="destructive">พลาด {m.wrongCount} ครั้ง</Badge>
                            {topicName && <Badge variant="secondary">{topicName}</Badge>}
                          </div>
                          <p className="line-clamp-2 text-sm font-medium text-foreground">{q.stem}</p>
                        </div>
                        <Button asChild size="sm" variant="outline" className="shrink-0">
                          <Link to={`/practice/run?mode=mistakes`}>ทบทวน →</Link>
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>

        {/* Tab 2: SM-2 Spaced Repetition Queue */}
        <TabsContent value="srs" className="space-y-4">
          {!currentSrsQuestion ? (
            <EmptyState
              title="ทบทวนคิว SM-2 ของวันนี้ครบแล้ว"
              description="เมื่อมีข้อสอบที่คุณเคยตอบผิดหรือถึงกำหนดทบทวนรอบใหม่ ระบบจะนำมาแสดงในคิวนี้โดยอัตโนมัติ"
              action={
                <Button asChild variant="outline">
                  <Link to="/practice">ฝึกทำโจทย์เพิ่มเติม</Link>
                </Button>
              }
            />
          ) : (
            <div className="mx-auto max-w-3xl space-y-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>เหลือคิวทบทวนวันนี้ {dueQuestionSrs.length} ข้อ</span>
                <Badge variant="secondary">
                  ทบทวนแล้ว {currentDueCard?.repetitions ?? 0} รอบ
                </Badge>
              </div>

              {currentSrsPassage && <PassageGroupCard group={currentSrsPassage} />}

              <QuestionCard
                question={currentSrsQuestion}
                questionNumber={1}
                totalQuestions={dueQuestionSrs.length}
                selectedAnswer={srsSelectedAnswer}
                showAnswer={srsSelectedAnswer !== undefined}
                onSelectAnswer={
                  srsSelectedAnswer === undefined
                    ? (idx) => void handleSelectSrsAnswer(idx)
                    : undefined
                }
              />

              {srsSelectedAnswer !== undefined && (
                <Card className="border-primary/25 bg-primary/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">ประเมินระดับความเข้าใจของคุณ (SM-2)</CardTitle>
                    <CardDescription className="text-xs">
                      เลือกความมั่นใจเพื่อให้ระบบคำนวณวันทบทวนรอบถัดไปอย่างเหมาะสม
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {srsGradeButtons.map((btn) => (
                      <button
                        key={btn.grade}
                        type="button"
                        onClick={() => void handleGradeSrsQuestion(btn.grade)}
                        className={cn(
                          'flex flex-col items-center rounded-xl border bg-card p-3 text-center transition-colors',
                          btn.className,
                        )}
                      >
                        <span className="text-sm font-bold">{btn.label}</span>
                        <span className="text-[11px] opacity-80">{btn.hint}</span>
                      </button>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </TabsContent>

        {/* Tab 3: Law Flashcards */}
        <TabsContent value="flashcards" className="space-y-5">
          {civicsSubject && (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant={flashcardTopic === 'all' ? 'default' : 'outline'}
                onClick={() => {
                  setFlashcardTopic('all');
                  setFlashcardIndex(0);
                  setIsFlipped(false);
                }}
              >
                กฎหมายทั้งหมด ({pack.flashcards.length})
              </Button>
              {civicsSubject.topics.map((t) => {
                const cnt = pack.flashcards.filter((f) => f.topic === t.id).length;
                if (cnt === 0) return null;
                return (
                  <Button
                    key={t.id}
                    type="button"
                    size="sm"
                    variant={flashcardTopic === t.id ? 'default' : 'outline'}
                    onClick={() => {
                      setFlashcardTopic(t.id);
                      setFlashcardIndex(0);
                      setIsFlipped(false);
                    }}
                  >
                    {t.name} ({cnt})
                  </Button>
                );
              })}
            </div>
          )}

          {!activeFlashcard ? (
            <EmptyState
              title="ไม่พบแฟลชการ์ดในหมวดหมู่นี้"
              description="เลือกกฎหมายฉบับอื่นเพื่อเริ่มทบทวน"
            />
          ) : (
            <div className="mx-auto max-w-2xl space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>
                  ใบที่ {safeCardIndex + 1} / {filteredFlashcards.length}
                </span>
                <div className="flex items-center gap-2">
                  {activeFlashcardSrs && (
                    <Badge variant="success" className="gap-1">
                      <CheckCircle2 className="h-3 w-3" />
                      รอบถัดไปอีก {activeFlashcardSrs.intervalDays} วัน
                    </Badge>
                  )}
                  {activeFlashcard.reviewStatus === 'needs-review' && (
                    <Badge variant="warning" className="gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      รอตรวจสอบข้อกฎหมาย
                    </Badge>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                aria-label={isFlipped ? 'พลิกกลับด้านคำถาม' : 'พลิกดูคำตอบ'}
                className="w-full text-left"
              >
                <Card className="min-h-[260px] border-2 border-primary/25 transition-all hover:border-primary/50">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge variant="secondary">{activeFlashcard.lawTitle}</Badge>
                      <Badge variant="outline">{activeFlashcard.section}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="flex min-h-[180px] flex-col justify-between gap-4 p-6 pt-3">
                    {!isFlipped ? (
                      <>
                        <div className="thai-prose text-lg font-semibold text-foreground sm:text-xl">
                          {activeFlashcard.front}
                        </div>
                        <div className="text-center text-xs font-medium text-primary">
                          แตะการ์ดเพื่อพลิกดูหลักกฎหมายและคำตอบ
                        </div>
                      </>
                    ) : (
                      <div className="space-y-3">
                        <div className="text-xs font-semibold uppercase tracking-wide text-success">
                          คำตอบและสาระสำคัญ
                        </div>
                        <div className="thai-prose whitespace-pre-line text-base font-medium text-foreground">
                          {activeFlashcard.back}
                        </div>
                        {activeFlashcard.tip && (
                          <div className="rounded-lg bg-accent/15 p-3 text-xs text-foreground">
                            <strong>เทคนิคช่วยจำ: </strong>
                            {activeFlashcard.tip}
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </button>

              {isFlipped ? (
                <div className="space-y-2">
                  <div className="text-center text-xs text-muted-foreground">
                    ประเมินความจำของคุณเพื่อบันทึกคิวทบทวน SM-2 และไปยังการ์ดถัดไป
                  </div>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {srsGradeButtons.map((btn) => (
                      <button
                        key={btn.grade}
                        type="button"
                        onClick={() => void handleGradeFlashcard(btn.grade)}
                        className={cn(
                          'flex flex-col items-center rounded-xl border bg-card p-3 text-center transition-colors',
                          btn.className,
                        )}
                      >
                        <span className="text-sm font-bold">{btn.label}</span>
                        <span className="text-[11px] opacity-80">{btn.hint}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setFlashcardIndex(
                        (i) => (i - 1 + filteredFlashcards.length) % filteredFlashcards.length,
                      )
                    }
                  >
                    ใบก่อนหน้า
                  </Button>
                  <Button type="button" onClick={() => setIsFlipped(true)}>
                    ดูคำตอบ
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setFlashcardIndex((i) => (i + 1) % filteredFlashcards.length)}
                  >
                    ใบถัดไป
                  </Button>
                </div>
              )}
            </div>
          )}
        </TabsContent>

        {/* Tab 4: Bookmarks */}
        <TabsContent value="bookmarks" className="space-y-4">
          {bookmarks.length === 0 ? (
            <EmptyState
              title="ยังไม่มีข้อสอบที่บันทึกไว้"
              description="กดปุ่ม 'บันทึก' หรือกดคีย์ F ขณะฝึกทำโจทย์เพื่อเก็บข้อสำคัญไว้ทบทวนก่อนสอบ"
              action={
                <Button asChild variant="outline">
                  <Link to="/practice">ไปหน้าฝึกทำโจทย์</Link>
                </Button>
              }
            />
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-accent/40 bg-accent/10 p-4">
                <div className="font-semibold text-foreground">
                  ข้อสอบที่คุณบันทึกไว้ทั้งหมด {bookmarks.length} ข้อ
                </div>
                <Button asChild>
                  <Link to="/practice/run?mode=bookmarks">
                    <span>เปิดฝึกทั้งหมด</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
              <div className="grid gap-3">
                {bookmarks.map((b) => {
                  const q = pack.questionsById[b.questionId];
                  if (!q) return null;
                  return (
                    <Card key={b.id}>
                      <CardContent className="p-4">
                        <p className="line-clamp-2 text-sm font-medium text-foreground">{q.stem}</p>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
