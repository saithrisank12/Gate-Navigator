import { Router } from "express";
import { db, studyLogsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetStreakCalendarQueryParams } from "@workspace/api-zod";

export const streakRouter = Router();

function getLevelForHours(hours: number): number {
  if (hours === 0) return 0;
  if (hours < 1) return 1;
  if (hours < 2) return 2;
  if (hours < 4) return 3;
  return 4;
}

function calculateStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort().reverse();
  const today = new Date().toISOString().split("T")[0];
  let streak = 0;
  let current = new Date(today);
  for (const date of sorted) {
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

function calculateLongestStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const sorted = [...new Set(dates)].sort();
  let longest = 1, current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1]);
    const curr = new Date(sorted[i]);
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

streakRouter.get("/streak/calendar", async (req, res): Promise<void> => {
  const parse = GetStreakCalendarQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;

  const logs = await db.select().from(studyLogsTable).where(eq(studyLogsTable.userId, userId));

  // Build a map of date -> total hours
  const hoursMap = new Map<string, number>();
  for (const log of logs) {
    hoursMap.set(log.date, (hoursMap.get(log.date) ?? 0) + log.hours);
  }

  // Generate 365 days ending today
  const days: { date: string; hours: number; level: number }[] = [];
  const today = new Date();
  for (let i = 364; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const hours = hoursMap.get(dateStr) ?? 0;
    days.push({ date: dateStr, hours: Math.round(hours * 10) / 10, level: getLevelForHours(hours) });
  }

  const activeDates = logs.map((l) => l.date);
  const currentStreak = calculateStreak(activeDates);
  const longestStreak = calculateLongestStreak(activeDates);
  const totalActiveDays = new Set(activeDates).size;

  res.json({ userId, days, currentStreak, longestStreak, totalActiveDays });
});
