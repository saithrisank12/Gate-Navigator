import { Router, type IRouter } from "express";
import healthRouter from "./health";
import { scenariosRouter } from "./scenarios";
import { mindsetRouter } from "./mindset";
import { dashboardRouter } from "./dashboard";
import { tasksRouter } from "./tasks";
import { chatRouter } from "./chat";
import { studyLogsRouter } from "./studyLogs";
import { roadmapRouter } from "./roadmap";
import { streakRouter } from "./streak";
import { dndRouter } from "./dnd";

const router: IRouter = Router();

router.use(healthRouter);
router.use(scenariosRouter);
router.use(mindsetRouter);
router.use(dashboardRouter);
router.use(tasksRouter);
router.use(chatRouter);
router.use(studyLogsRouter);
router.use(roadmapRouter);
router.use(streakRouter);
router.use(dndRouter);

export default router;
