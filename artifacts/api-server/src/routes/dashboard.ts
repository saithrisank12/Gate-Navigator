import { Router } from "express";
import { db, mindsetResultsTable, tasksTable, studyLogsTable } from "@workspace/db";
import { eq, and, gte } from "drizzle-orm";
import { GetDashboardQueryParams } from "@workspace/api-zod";

export const dashboardRouter = Router();

const PLAN_TEMPLATES: Record<string, { subject: string; timeSlot: string; duration: number; priority: "high" | "medium" | "low"; isWeak: boolean }[]> = {
  disciplined: [
    { subject: "Mathematics", timeSlot: "6:00 AM - 7:30 AM", duration: 90, priority: "high", isWeak: true },
    { subject: "General Aptitude", timeSlot: "8:00 AM - 8:45 AM", duration: 45, priority: "medium", isWeak: false },
    { subject: "Core Subject (Primary)", timeSlot: "9:00 AM - 11:30 AM", duration: 150, priority: "high", isWeak: false },
    { subject: "Mock Test / Previous Papers", timeSlot: "2:00 PM - 3:30 PM", duration: 90, priority: "high", isWeak: false },
    { subject: "Weak Topic Revision", timeSlot: "4:00 PM - 5:30 PM", duration: 90, priority: "high", isWeak: true },
    { subject: "Error Analysis & Notes", timeSlot: "8:00 PM - 9:00 PM", duration: 60, priority: "medium", isWeak: false },
  ],
  avoider: [
    { subject: "Weak Subject (Warm-up)", timeSlot: "7:00 AM - 7:30 AM", duration: 30, priority: "high", isWeak: true },
    { subject: "Strong Subject (Confidence Build)", timeSlot: "8:00 AM - 9:30 AM", duration: 90, priority: "medium", isWeak: false },
    { subject: "Mathematics", timeSlot: "10:00 AM - 11:30 AM", duration: 90, priority: "high", isWeak: true },
    { subject: "Mindset Break + Light Reading", timeSlot: "12:30 PM - 1:00 PM", duration: 30, priority: "low", isWeak: false },
    { subject: "Core Subject Practice", timeSlot: "3:00 PM - 4:30 PM", duration: 90, priority: "high", isWeak: false },
    { subject: "Daily Goal Review", timeSlot: "9:00 PM - 9:30 PM", duration: 30, priority: "medium", isWeak: false },
  ],
  distracted: [
    { subject: "Mathematics (Pomodoro blocks)", timeSlot: "6:30 AM - 8:00 AM", duration: 90, priority: "high", isWeak: true },
    { subject: "Core Subject Block 1", timeSlot: "9:00 AM - 10:00 AM", duration: 60, priority: "high", isWeak: false },
    { subject: "Core Subject Block 2", timeSlot: "10:30 AM - 11:30 AM", duration: 60, priority: "high", isWeak: false },
    { subject: "Quick Revision Cards", timeSlot: "2:00 PM - 2:30 PM", duration: 30, priority: "medium", isWeak: false },
    { subject: "Weak Topic (Short Burst)", timeSlot: "3:00 PM - 4:00 PM", duration: 60, priority: "high", isWeak: true },
    { subject: "Practice Problems", timeSlot: "8:00 PM - 9:00 PM", duration: 60, priority: "medium", isWeak: false },
  ],
};

function calculateStreak(logs: { date: string }[]): number {
  if (logs.length === 0) return 0;
  const dates = [...new Set(logs.map((l) => l.date))].sort().reverse();
  const today = new Date().toISOString().split("T")[0];
  let streak = 0;
  let current = new Date(today);
  for (const date of dates) {
    const d = new Date(date);
    const diff = Math.round((current.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === streak) {
      streak++;
      current = d;
    } else {
      break;
    }
  }
  return streak;
}

dashboardRouter.get("/dashboard", async (req, res): Promise<void> => {
  const parse = GetDashboardQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;

  const [mindset] = await db.select().from(mindsetResultsTable).where(eq(mindsetResultsTable.userId, userId));
  const mindsetType = mindset?.mindsetType ?? "disciplined";

  const logs = await db.select().from(studyLogsTable).where(eq(studyLogsTable.userId, userId));
  const totalStudyHours = logs.reduce((sum, l) => sum + l.hours, 0);

  // Weekly hours
  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weeklyLogs = logs.filter((l) => new Date(l.date) >= weekAgo);
  const weeklyActualHours = weeklyLogs.reduce((sum, l) => sum + l.hours, 0);

  const streak = calculateStreak(logs);

  const tasks = await db.select().from(tasksTable).where(
    and(
      eq(tasksTable.userId, userId),
      eq(tasksTable.date, new Date().toISOString().split("T")[0]),
    )
  );
  const tasksCompleted = tasks.filter((t) => t.completed).length;

  const studyPlan = PLAN_TEMPLATES[mindsetType] ?? PLAN_TEMPLATES.disciplined;

  res.json({
    userId,
    streak,
    totalStudyHours: Math.round(totalStudyHours * 10) / 10,
    studyPlan,
    tasksCompleted,
    tasksTotal: tasks.length,
    mindsetType,
    weeklyGoalHours: 35,
    weeklyActualHours: Math.round(weeklyActualHours * 10) / 10,
  });
});
