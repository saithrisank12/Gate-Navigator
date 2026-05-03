import { Router } from "express";
import { db, studyLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetStudyLogsQueryParams, CreateStudyLogBody, GetStudyLogsSummaryQueryParams } from "@workspace/api-zod";
import { randomUUID } from "crypto";

export const studyLogsRouter = Router();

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

function calculateLongestStreak(logs: { date: string }[]): number {
  if (logs.length === 0) return 0;
  const dates = [...new Set(logs.map((l) => l.date))].sort();
  let longest = 1, current = 1;
  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1]);
    const curr = new Date(dates[i]);
    const diff = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 1) {
      current++;
      longest = Math.max(longest, current);
    } else {
      current = 1;
    }
  }
  return longest;
}

studyLogsRouter.get("/study-logs", async (req, res): Promise<void> => {
  const parse = GetStudyLogsQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;
  const logs = await db.select().from(studyLogsTable).where(eq(studyLogsTable.userId, userId));
  res.json(logs.map((l) => ({ ...l, loggedAt: l.loggedAt.toISOString() })));
});

studyLogsRouter.post("/study-logs", async (req, res): Promise<void> => {
  const parse = CreateStudyLogBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { userId, subject, hours, notes, date } = parse.data;
  const now = new Date();
  const id = randomUUID();

  const [created] = await db
    .insert(studyLogsTable)
    .values({ id, userId, subject, hours, notes: notes ?? null, date, loggedAt: now })
    .returning();

  res.status(201).json({ ...created, loggedAt: created.loggedAt.toISOString() });
});

studyLogsRouter.get("/study-logs/summary", async (req, res): Promise<void> => {
  const parse = GetStudyLogsSummaryQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;
  const logs = await db.select().from(studyLogsTable).where(eq(studyLogsTable.userId, userId));

  const totalHours = logs.reduce((sum, l) => sum + l.hours, 0);
  const subjectMap = new Map<string, { totalHours: number; sessions: number }>();
  for (const log of logs) {
    const existing = subjectMap.get(log.subject) ?? { totalHours: 0, sessions: 0 };
    subjectMap.set(log.subject, { totalHours: existing.totalHours + log.hours, sessions: existing.sessions + 1 });
  }
  const bySubject = Array.from(subjectMap.entries()).map(([subject, stats]) => ({
    subject,
    totalHours: Math.round(stats.totalHours * 10) / 10,
    sessions: stats.sessions,
  }));

  res.json({
    userId,
    totalHours: Math.round(totalHours * 10) / 10,
    totalSessions: logs.length,
    bySubject,
    streak: calculateStreak(logs),
    longestStreak: calculateLongestStreak(logs),
  });
});
