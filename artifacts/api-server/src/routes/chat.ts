import { Router } from "express";
import { db, chatMessagesTable, mindsetResultsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetChatMessagesQueryParams, SendChatMessageBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

export const chatRouter = Router();

function generateSystemResponse(userContent: string, mindsetType: string): string {
  const content = userContent.toLowerCase();

  if (content.includes("tired") || content.includes("exhausted") || content.includes("burnout")) {
    return "Feeling tired is normal — it means you've been working hard. Take a 20-min power nap or a short walk. Your brain needs rest to consolidate what you've learned. I've noted this; your plan will have lighter tasks this evening.";
  }
  if (content.includes("fail") || content.includes("can't") || content.includes("giving up") || content.includes("quit")) {
    return "Every GATE topper had moments of doubt. The difference? They showed up the next day anyway. You're here, which means you haven't given up. Let's break today into just ONE hour. What subject feels most manageable right now?";
  }
  if (content.includes("math") || content.includes("mathematics") || content.includes("calculus")) {
    return "Mathematics is the #1 differentiator in GATE. I've prioritized it in your morning slot when your brain is sharpest. Try 5 previous-year questions daily — pattern recognition builds faster than theory alone. Keep going.";
  }
  if (content.includes("distract") || content.includes("phone") || content.includes("focus")) {
    return "Focus is a skill, not a personality trait. Try this: put your phone in another room before starting. Set a timer for 25 minutes. Tell yourself you only need to start — not finish. Starting is the hardest part.";
  }
  if (content.includes("mock") || content.includes("test") || content.includes("score")) {
    return "Mock test scores are feedback, not verdicts. Every wrong answer is a topic that needs attention. I recommend analyzing each error: was it a concept gap, a silly mistake, or time pressure? Each needs a different fix.";
  }
  if (content.includes("plan") || content.includes("schedule") || content.includes("routine")) {
    return `Your current plan is optimized for a ${mindsetType} learner. The key is consistency, not perfection. Missing one day won't ruin your prep — missing a week without recovery might. Stick to the morning weak-subject blocks; that's where your gains will come from.`;
  }
  if (content.includes("done") || content.includes("completed") || content.includes("finished")) {
    return "Great work! Completing your tasks builds momentum. Consistency compounds — every session you complete makes the next one easier. Mark your progress and take a short break before your next block.";
  }

  const responses = [
    `Based on your ${mindsetType} profile, I'd suggest breaking your next session into 25-minute focused blocks. What topic are you working on?`,
    "Consistency beats intensity every time. One focused hour daily for 6 months beats panic-studying the last week. You're on the right track.",
    "Remember: GATE tests your understanding, not just memory. When you study a topic, ask yourself — can I explain this to someone else? If yes, you know it.",
    "Progress check: how many hours have you studied this week? Let's make sure you're on track for your weekly goal.",
    `As a ${mindsetType} learner, your strength is ${mindsetType === "disciplined" ? "consistency — use it to tackle your weakest subject first each morning" : mindsetType === "avoider" ? "deep thinking — channel it into mock test analysis rather than passive reading" : "curiosity — use it to explore concepts via multiple resources, then consolidate with practice problems"}.`,
  ];
  return responses[Math.floor(Math.random() * responses.length)];
}

chatRouter.get("/chat/messages", async (req, res): Promise<void> => {
  const parse = GetChatMessagesQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;
  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, userId));

  res.json(
    messages
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .map((m) => ({ ...m, timestamp: m.timestamp.toISOString() }))
  );
});

chatRouter.post("/chat/messages", async (req, res): Promise<void> => {
  const parse = SendChatMessageBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { userId, content } = parse.data;

  const [mindset] = await db.select().from(mindsetResultsTable).where(eq(mindsetResultsTable.userId, userId));
  const mindsetType = mindset?.mindsetType ?? "disciplined";

  const now = new Date();
  const userMsgId = randomUUID();
  const systemMsgId = randomUUID();
  const systemContent = generateSystemResponse(content, mindsetType);
  const systemTime = new Date(now.getTime() + 500);

  await db.insert(chatMessagesTable).values([
    { id: userMsgId, userId, role: "user", content, timestamp: now },
    { id: systemMsgId, userId, role: "system", content: systemContent, timestamp: systemTime },
  ]);

  res.json({
    userMessage: { id: userMsgId, userId, role: "user", content, timestamp: now.toISOString() },
    systemMessage: { id: systemMsgId, userId, role: "system", content: systemContent, timestamp: systemTime.toISOString() },
    planUpdated: false,
  });
});
