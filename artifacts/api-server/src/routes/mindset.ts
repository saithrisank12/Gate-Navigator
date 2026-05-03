import { Router } from "express";
import { db, mindsetResultsTable, tasksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetMindsetQueryParams, AnalyzeMindsetBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

export const mindsetRouter = Router();

const MINDSET_META: Record<string, { title: string; description: string; strengths: string[]; improvements: string[] }> = {
  disciplined: {
    title: "The Iron Scholar",
    description: "You have a warrior's mindset. You show up even when tired, push through distractions, and take failures as data — not disasters. GATE is built for people like you.",
    strengths: ["Consistent daily study habit", "Strong stress tolerance", "Analytical problem-solving approach"],
    improvements: ["Avoid perfectionism that slows you down", "Take planned breaks to prevent burnout", "Balance speed with accuracy in mock tests"],
  },
  avoider: {
    title: "The Overthinker",
    description: "Fear is your biggest opponent — not the exam. You have the capability, but anxiety and procrastination are eating your time. The good news? Awareness is step one.",
    strengths: ["Deep thinking and analysis ability", "Strong motivation when focused", "Good conceptual understanding"],
    improvements: ["Break tasks into micro-goals to reduce overwhelm", "Start sessions with your easiest topic to build momentum", "Replace 'I can't do this' with 'I haven't done this yet'"],
  },
  distracted: {
    title: "The Wandering Mind",
    description: "Your biggest challenge is focus, not intelligence. You start strong but external pulls — phone, friends, random rabbit holes — derail your sessions. Systems beat willpower.",
    strengths: ["High curiosity and learning appetite", "Creative problem approaches", "Adaptable to new formats"],
    improvements: ["Use Pomodoro technique: 25 min study, 5 min break", "Phone must be in another room during study blocks", "Set a single clear goal per session before you start"],
  },
};

const STUDY_PLAN_TEMPLATES: Record<string, { subject: string; timeSlot: string; duration: number; priority: "high" | "medium" | "low"; isWeak: boolean }[]> = {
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

function classifyMindset(d: number, f: number, fear: number): "disciplined" | "avoider" | "distracted" {
  if (fear > d && fear > f) return "avoider";
  if (f < d - 2) return "distracted";
  return "disciplined";
}

function generateTasks(userId: string, mindsetType: string) {
  const today = new Date().toISOString().split("T")[0];
  const plan = STUDY_PLAN_TEMPLATES[mindsetType] || STUDY_PLAN_TEMPLATES.disciplined;
  return plan.map((item) => ({
    id: randomUUID(),
    userId,
    subject: item.subject,
    description: `${item.isWeak ? "[PRIORITY] " : ""}Study ${item.subject} as per your ${mindsetType} plan`,
    timeSlot: item.timeSlot,
    estimatedMinutes: item.duration,
    completed: false,
    date: today,
  }));
}

mindsetRouter.get("/mindset", async (req, res): Promise<void> => {
  const parse = GetMindsetQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;
  const [result] = await db.select().from(mindsetResultsTable).where(eq(mindsetResultsTable.userId, userId));
  if (!result) {
    res.status(404).json({ error: "Mindset not found" });
    return;
  }
  res.json({
    ...result,
    analyzedAt: result.analyzedAt.toISOString(),
  });
});

mindsetRouter.post("/mindset", async (req, res): Promise<void> => {
  const parse = AnalyzeMindsetBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { userId, answers } = parse.data;

  const scenarios = [
    { id: "s1", choices: [
      { id: "s1c1", discipline: 10, focus: 8, fear: 2 },
      { id: "s1c2", discipline: 5, focus: 5, fear: 3 },
      { id: "s1c3", discipline: 2, focus: 3, fear: 8 },
      { id: "s1c4", discipline: 1, focus: 2, fear: 10 },
    ]},
    { id: "s2", choices: [
      { id: "s2c1", discipline: 10, focus: 10, fear: 2 },
      { id: "s2c2", discipline: 7, focus: 7, fear: 5 },
      { id: "s2c3", discipline: 4, focus: 3, fear: 6 },
      { id: "s2c4", discipline: 1, focus: 1, fear: 10 },
    ]},
    { id: "s3", choices: [
      { id: "s3c1", discipline: 8, focus: 9, fear: 2 },
      { id: "s3c2", discipline: 7, focus: 7, fear: 3 },
      { id: "s3c3", discipline: 4, focus: 4, fear: 6 },
      { id: "s3c4", discipline: 1, focus: 1, fear: 10 },
    ]},
    { id: "s4", choices: [
      { id: "s4c1", discipline: 9, focus: 8, fear: 2 },
      { id: "s4c2", discipline: 10, focus: 9, fear: 1 },
      { id: "s4c3", discipline: 3, focus: 3, fear: 7 },
      { id: "s4c4", discipline: 2, focus: 2, fear: 10 },
    ]},
    { id: "s5", choices: [
      { id: "s5c1", discipline: 10, focus: 9, fear: 2 },
      { id: "s5c2", discipline: 9, focus: 10, fear: 3 },
      { id: "s5c3", discipline: 5, focus: 4, fear: 7 },
      { id: "s5c4", discipline: 2, focus: 2, fear: 10 },
    ]},
    { id: "s6", choices: [
      { id: "s6c1", discipline: 10, focus: 10, fear: 1 },
      { id: "s6c2", discipline: 8, focus: 8, fear: 2 },
      { id: "s6c3", discipline: 3, focus: 3, fear: 5 },
      { id: "s6c4", discipline: 1, focus: 1, fear: 8 },
    ]},
    { id: "s7", choices: [
      { id: "s7c1", discipline: 10, focus: 9, fear: 2 },
      { id: "s7c2", discipline: 8, focus: 7, fear: 3 },
      { id: "s7c3", discipline: 3, focus: 3, fear: 7 },
      { id: "s7c4", discipline: 1, focus: 1, fear: 10 },
    ]},
  ];

  let totalD = 0, totalF = 0, totalFear = 0, count = 0;
  for (const answer of answers) {
    const scenario = scenarios.find((s) => s.id === answer.scenarioId);
    if (!scenario) continue;
    const choice = scenario.choices.find((c) => c.id === answer.choiceId);
    if (!choice) continue;
    totalD += choice.discipline;
    totalF += choice.focus;
    totalFear += choice.fear;
    count++;
  }
  const disciplineScore = count > 0 ? Math.round((totalD / count) * 10) : 50;
  const focusScore = count > 0 ? Math.round((totalF / count) * 10) : 50;
  const fearScore = count > 0 ? Math.round((totalFear / count) * 10) : 50;
  const mindsetType = classifyMindset(disciplineScore, focusScore, fearScore);
  const meta = MINDSET_META[mindsetType];
  const now = new Date();

  await db
    .insert(mindsetResultsTable)
    .values({
      userId,
      mindsetType,
      disciplineScore,
      focusScore,
      fearScore,
      title: meta.title,
      description: meta.description,
      strengths: meta.strengths,
      improvements: meta.improvements,
      analyzedAt: now,
    })
    .onConflictDoUpdate({
      target: mindsetResultsTable.userId,
      set: {
        mindsetType,
        disciplineScore,
        focusScore,
        fearScore,
        title: meta.title,
        description: meta.description,
        strengths: meta.strengths,
        improvements: meta.improvements,
        analyzedAt: now,
      },
    });

  // Generate and upsert today's tasks
  const todayTasks = generateTasks(userId, mindsetType);
  for (const task of todayTasks) {
    await db.insert(tasksTable).values(task).onConflictDoNothing();
  }

  res.json({
    userId,
    mindsetType,
    disciplineScore,
    focusScore,
    fearScore,
    title: meta.title,
    description: meta.description,
    strengths: meta.strengths,
    improvements: meta.improvements,
    analyzedAt: now.toISOString(),
  });
});
