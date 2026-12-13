import type { LoadedExamPack } from '@/packs/schema';
import type { TopicAccuracyStat } from '@/db/repository';

export interface DailyTaskItem {
  id: string;
  title: string;
  subtitle: string;
  to: string;
  completed: boolean;
  priority: 'high' | 'normal';
}

export interface WeeklyPlanDay {
  dayIndex: number;
  focusSubjectId: string;
  recommendedMinutes: number;
  tasks: DailyTaskItem[];
}

/**
 * Future-phase extension hook for auto-generated weekly study plans.
 */
export interface StudyPlanGenerator {
  buildTodayTasks(context: TodayTasksContext): DailyTaskItem[];
  buildWeeklyPlan?(targetExamDate: string | null, context: TodayTasksContext): WeeklyPlanDay[];
}

export interface TodayTasksContext {
  pack: LoadedExamPack;
  dueSrsCount: number;
  activeMistakeCount: number;
  topicStats: TopicAccuracyStat[];
  todayQuestionsAnswered: number;
  dailyGoalItems: number;
  completedLessonIds: Set<string>;
}

export function buildTodayTasks(ctx: TodayTasksContext): DailyTaskItem[] {
  const tasks: DailyTaskItem[] = [];

  if (ctx.dueSrsCount > 0) {
    tasks.push({
      id: 'task-srs',
      title: `ทบทวนข้อสอบครบกำหนด SRS (${ctx.dueSrsCount} ข้อ)`,
      subtitle: 'ทบทวนตามช่วงเวลาเพื่อช่วยให้จำระยะยาวก่อนวันสอบ',
      to: '/review?tab=srs',
      completed: false,
      priority: 'high',
    });
  } else if (ctx.activeMistakeCount > 0) {
    tasks.push({
      id: 'task-mistakes',
      title: `เก็บตกคลังข้อที่ทำผิด (${ctx.activeMistakeCount} ข้อ)`,
      subtitle: 'แก้ข้อที่เคยพลาดให้ถูกต้องเพื่อปิดจุดอ่อน',
      to: '/review?tab=mistakes',
      completed: false,
      priority: 'high',
    });
  }

  const weakestTopic = [...ctx.topicStats]
    .filter((t) => t.attempts >= 1)
    .sort((a, b) => a.accuracy - b.accuracy)[0];

  if (weakestTopic && weakestTopic.accuracy < 80) {
    const subj = ctx.pack.manifest.subjects.find((s) => s.id === weakestTopic.subjectId);
    const topic = subj?.topics.find((t) => t.id === weakestTopic.topicId);
    tasks.push({
      id: `task-weak-${weakestTopic.topicId}`,
      title: `ฝึกเจาะหัวข้ออ่อน: ${topic?.name ?? weakestTopic.topicId}`,
      subtitle: `ความแม่นยำปัจจุบัน ${Math.round(weakestTopic.accuracy)}% — แนะนำทำเพิ่มอย่างน้อย 5 ข้อ`,
      to: `/practice/run?subject=${weakestTopic.subjectId}&topic=${weakestTopic.topicId}&limit=5`,
      completed: false,
      priority: 'high',
    });
  } else {
    tasks.push({
      id: 'task-daily-drill',
      title: `ฝึกทำโจทย์ตามเป้าหมายรายวัน (${ctx.todayQuestionsAnswered}/${ctx.dailyGoalItems} ข้อ)`,
      subtitle: 'ฝึกอย่างสม่ำเสมอทุกวันเพื่อสร้างความคุ้นเคยกับรูปแบบข้อสอบ',
      to: '/practice',
      completed: ctx.todayQuestionsAnswered >= ctx.dailyGoalItems,
      priority: 'normal',
    });
  }

  const nextLesson = ctx.pack.lessons.find((l) => !ctx.completedLessonIds.has(l.id));
  if (nextLesson) {
    tasks.push({
      id: `task-lesson-${nextLesson.id}`,
      title: `อ่านบทเรียน: ${nextLesson.title}`,
      subtitle: `ใช้เวลาประมาณ ${nextLesson.estimatedMinutes} นาที`,
      to: `/learn/${ctx.pack.manifest.id}/${nextLesson.id}`,
      completed: false,
      priority: 'normal',
    });
  }

  if (ctx.pack.flashcards.length > 0) {
    tasks.push({
      id: 'task-flashcards',
      title: 'ทบทวนแฟลชการ์ดมาตรากฎหมาย (5–10 ใบ)',
      subtitle:
        ctx.pack.manifest.type === 'phase-b'
          ? 'ย้ำมาตราสำคัญด้าน PDPA, พ.ร.บ.คอมพิวเตอร์ฯ, ไซเบอร์, ธุรกรรมฯ และรัฐบาลดิจิทัล'
          : 'ย้ำมาตราสำคัญทั้ง 6 ฉบับของวิชาความรู้และลักษณะการเป็นข้าราชการที่ดี',
      to: '/review?tab=flashcards',
      completed: false,
      priority: 'normal',
    });
  }

  return tasks.slice(0, 4);
}
