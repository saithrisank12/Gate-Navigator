import { Router } from "express";
import { db, tasksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GetTasksQueryParams, CompleteTaskParams, CompleteTaskBody, CreateTaskBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

export const tasksRouter = Router();

tasksRouter.get("/tasks", async (req, res): Promise<void> => {
  const parse = GetTasksQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing userId" });
    return;
  }
  const { userId } = parse.data;
  const today = new Date().toISOString().split("T")[0];
  const tasks = await db
    .select()
    .from(tasksTable)
    .where(and(eq(tasksTable.userId, userId), eq(tasksTable.date, today)));

  res.json(tasks);
});

tasksRouter.post("/tasks", async (req, res): Promise<void> => {
  const parse = CreateTaskBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid task data", details: parse.error.issues });
    return;
  }
  const body = parse.data;

  const [task] = await db
    .insert(tasksTable)
    .values({
      id: randomUUID(),
      userId: body.userId,
      subject: body.subject,
      description: body.description,
      timeSlot: body.timeSlot,
      estimatedMinutes: body.estimatedMinutes,
      date: body.date,
      topicId: body.topicId ?? null,
      priority: body.priority,
      notes: body.notes ?? null,
      completed: false,
    })
    .returning();

  res.status(201).json(task);
});

tasksRouter.patch("/tasks/:taskId/complete", async (req, res): Promise<void> => {
  const paramsParse = CompleteTaskParams.safeParse(req.params);
  const bodyParse = CompleteTaskBody.safeParse(req.body);
  if (!paramsParse.success || !bodyParse.success) {
    res.status(400).json({ error: "Invalid request" });
    return;
  }
  const { taskId } = paramsParse.data;

  const [updated] = await db
    .update(tasksTable)
    .set({ completed: true })
    .where(eq(tasksTable.id, taskId))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Task not found" });
    return;
  }

  res.json(updated);
});

tasksRouter.delete("/tasks/:taskId", async (req, res): Promise<void> => {
  const { taskId } = req.params;
  if (!taskId) {
    res.status(400).json({ error: "Missing taskId" });
    return;
  }

  await db.delete(tasksTable).where(eq(tasksTable.id, taskId));
  res.json({ success: true });
});
