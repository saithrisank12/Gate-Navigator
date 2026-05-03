import { Router } from "express";
import { db, tasksTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { GetTasksQueryParams, CompleteTaskParams, CompleteTaskBody } from "@workspace/api-zod";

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
