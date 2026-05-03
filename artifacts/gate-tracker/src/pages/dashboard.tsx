import { useUser } from "@/lib/store";
import { useGetDashboard, useGetTasks, useCompleteTask, useGetStreakCalendar, getGetDashboardQueryKey, getGetTasksQueryKey, getGetStreakCalendarQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Clock, Target, CalendarDays, BookOpen, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export default function Dashboard() {
  const { userId } = useUser();
  const queryClient = useQueryClient();

  const { data: dashboard, isLoading: isLoadingDashboard } = useGetDashboard(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetDashboardQueryKey({ userId: userId! }) } }
  );

  const { data: tasks, isLoading: isLoadingTasks } = useGetTasks(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetTasksQueryKey({ userId: userId! }) } }
  );

  const { data: calendar, isLoading: isLoadingCalendar } = useGetStreakCalendar(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetStreakCalendarQueryKey({ userId: userId! }) } }
  );

  const completeTaskMutation = useCompleteTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey({ userId: userId! }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey({ userId: userId! }) });
        queryClient.invalidateQueries({ queryKey: getGetStreakCalendarQueryKey({ userId: userId! }) });
      }
    }
  });

  const handleToggleTask = (taskId: string) => {
    if (!userId || completeTaskMutation.isPending) return;
    completeTaskMutation.mutate({ taskId, data: { userId } });
  };

  if (isLoadingDashboard || isLoadingTasks || isLoadingCalendar) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-96 rounded-xl" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!dashboard || !tasks || !calendar) return null;

  const progressPercent = dashboard.weeklyGoalHours > 0 ? Math.min(100, (dashboard.weeklyActualHours / dashboard.weeklyGoalHours) * 100) : 0;
  const tasksPercent = dashboard.tasksTotal > 0 ? (dashboard.tasksCompleted / dashboard.tasksTotal) * 100 : 0;

  // Chunk flat days array into weeks of 7 for the grid
  const allDays = calendar.days ?? [];
  const weeks: typeof allDays[] = [];
  for (let i = 0; i < allDays.length; i += 7) {
    weeks.push(allDays.slice(i, i + 7));
  }
  const colorMap: Record<number, string> = {
    0: "bg-secondary",
    1: "bg-primary/30",
    2: "bg-primary/60",
    3: "bg-primary/90 glow",
    4: "bg-accent glow"
  };

  return (
    <div className="p-6 md:p-8 max-w-[1600px] mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Command Center</h1>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground font-mono">OP: {userId}</span>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase tracking-widest text-[10px] glow">
              {dashboard.mindsetType}
            </Badge>
          </div>
        </div>
      </header>

      {/* Top Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card/40 backdrop-blur border-border hover:border-primary/30 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">Streak</p>
              <Flame className="w-4 h-4 text-primary" />
            </div>
            <div className="flex items-baseline gap-2">
              <motion.span 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-4xl font-black font-mono text-primary drop-shadow-[0_0_10px_hsl(var(--primary)_/_0.5)]"
              >
                {dashboard.streak}
              </motion.span>
              <span className="text-sm text-muted-foreground uppercase">Days</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/40 backdrop-blur border-border hover:border-primary/30 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">Weekly Hrs</p>
              <Clock className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex items-baseline gap-2 mb-3">
              <span className="text-4xl font-black font-mono">{dashboard.weeklyActualHours}</span>
              <span className="text-sm text-muted-foreground font-mono">/ {dashboard.weeklyGoalHours}h</span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }} 
                animate={{ width: `${progressPercent}%` }} 
                className="h-full bg-primary" 
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/40 backdrop-blur border-border hover:border-primary/30 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">Total Time</p>
              <Target className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-black font-mono">{dashboard.totalStudyHours}</span>
              <span className="text-sm text-muted-foreground uppercase">Hours</span>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/40 backdrop-blur border-border hover:border-primary/30 transition-colors">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider font-mono">Today's Tasks</p>
              <Check className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="flex items-center gap-4">
              <div className="relative w-12 h-12 flex items-center justify-center">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                  <path
                    className="text-secondary stroke-current"
                    strokeWidth="4"
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <motion.path
                    className="text-primary stroke-current"
                    strokeWidth="4"
                    strokeDasharray={`${tasksPercent}, 100`}
                    fill="none"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                    initial={{ strokeDasharray: "0, 100" }}
                    animate={{ strokeDasharray: `${tasksPercent}, 100` }}
                    transition={{ duration: 1, ease: "easeOut" }}
                  />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-2xl font-black font-mono">{dashboard.tasksCompleted}/{dashboard.tasksTotal}</span>
                <span className="text-xs text-muted-foreground uppercase">Done</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Streak Calendar */}
      <Card className="bg-card/40 backdrop-blur border-border overflow-hidden">
        <CardHeader className="pb-4">
          <CardTitle className="text-sm font-bold flex items-center text-muted-foreground uppercase tracking-wider">
            <CalendarDays className="w-4 h-4 mr-2" />
            Activity Network
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col">
            <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-none">
              <div className="flex flex-col gap-[3px] mt-[14px] text-[10px] text-muted-foreground pr-2 font-mono h-[105px] justify-between">
                <span>Mon</span>
                <span>Wed</span>
                <span>Fri</span>
              </div>
              <div className="flex-1">
                <div className="flex gap-1 mb-1 text-[10px] text-muted-foreground font-mono">
                  {/* Simplified month labels, skipping exact alignment for now */}
                  <span className="w-8">Jan</span>
                  <span className="w-8 ml-10">Feb</span>
                  <span className="w-8 ml-10">Mar</span>
                  <span className="w-8 ml-10">Apr</span>
                  <span className="w-8 ml-10">May</span>
                  <span className="w-8 ml-10">Jun</span>
                  <span className="w-8 ml-10">Jul</span>
                  <span className="w-8 ml-10">Aug</span>
                  <span className="w-8 ml-10">Sep</span>
                  <span className="w-8 ml-10">Oct</span>
                  <span className="w-8 ml-10">Nov</span>
                  <span className="w-8 ml-10">Dec</span>
                </div>
                <div className="flex gap-[3px]">
                  {weeks.map((week, wi) => (
                    <div key={wi} className="flex flex-col gap-[3px]">
                      {week.map((day, di) => (
                        <Tooltip key={`${wi}-${di}`}>
                          <TooltipTrigger asChild>
                            <div 
                              className={`w-[10px] h-[10px] rounded-sm ${colorMap[day.level as keyof typeof colorMap] || 'bg-secondary'}`}
                            />
                          </TooltipTrigger>
                          <TooltipContent side="top" className="font-mono text-xs">
                            {day.date}: {day.hours}h
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground mt-4 pt-4 border-t border-border/50">
              <span className="text-primary">{calendar.currentStreak} day streak</span>
              <span>•</span>
              <span>{calendar.longestStreak} longest</span>
              <span>•</span>
              <span>{calendar.totalActiveDays} active days</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Today's Tasks */}
        <Card className="bg-card/40 backdrop-blur border-border flex flex-col h-[500px]">
          <CardHeader className="pb-4 border-b border-border/50 shrink-0">
            <CardTitle className="text-sm font-bold flex items-center text-muted-foreground uppercase tracking-wider">
              <Target className="w-4 h-4 mr-2" />
              Daily Objectives
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-y-auto">
            {tasks.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
                <Target className="w-12 h-12 mb-4 opacity-20" />
                <p>No missions defined for today.</p>
              </div>
            ) : (
              <ul className="divide-y divide-border/50">
                <AnimatePresence>
                  {tasks.map((task) => (
                    <motion.li 
                      key={task.id}
                      layoutId={task.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, height: 0 }}
                      className={`p-4 transition-colors hover:bg-secondary/30 ${task.completed ? 'opacity-40' : ''}`}
                    >
                      <button 
                        onClick={() => handleToggleTask(task.id)}
                        disabled={completeTaskMutation.isPending}
                        className="w-full text-left flex items-start gap-4 group"
                        data-testid={`task-${task.id}`}
                      >
                        <div className={`mt-1 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${task.completed ? 'bg-primary border-primary' : 'border-muted-foreground group-hover:border-primary'}`}>
                          {task.completed && <Check className="w-3 h-3 text-primary-foreground" />}
                        </div>
                        <div className="flex-1 space-y-1">
                          <div className="flex items-center justify-between">
                            <span className={`font-medium ${task.completed ? 'line-through' : ''}`}>
                              {task.subject}
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground bg-secondary px-2 py-0.5 rounded uppercase tracking-wider">
                              {task.timeSlot}
                            </span>
                          </div>
                          <p className="text-sm text-muted-foreground">{task.description}</p>
                        </div>
                      </button>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Study Plan */}
        <Card className="bg-card/40 backdrop-blur border-border flex flex-col h-[500px]">
          <CardHeader className="pb-4 border-b border-border/50 shrink-0">
            <CardTitle className="text-sm font-bold flex items-center text-muted-foreground uppercase tracking-wider">
              <BookOpen className="w-4 h-4 mr-2" />
              Dynamic Plan
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-y-auto">
            {dashboard.studyPlan.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
                <BookOpen className="w-12 h-12 mb-4 opacity-20" />
                <p>Plan empty. Consult AI Coach.</p>
              </div>
            ) : (
              <div className="p-2 space-y-2">
                {dashboard.studyPlan.map((item, i) => (
                  <div 
                    key={i} 
                    className="bg-card border border-border/50 rounded-lg p-4 flex items-center justify-between relative overflow-hidden"
                  >
                    {/* Priority Indicator */}
                    <div className={`absolute left-0 top-0 bottom-0 w-1 ${
                      item.priority === 'high' ? 'bg-destructive' :
                      item.priority === 'medium' ? 'bg-amber-500' :
                      'bg-green-500'
                    }`}></div>

                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-bold">{item.subject}</span>
                        {item.isWeak && (
                          <Badge variant="outline" className="bg-destructive/10 text-destructive border-destructive/20 text-[9px] uppercase tracking-wider py-0 px-1.5 h-4">
                            Weak
                          </Badge>
                        )}
                      </div>
                      <div className="text-xs font-mono text-muted-foreground flex gap-3">
                        <span>{item.timeSlot}</span>
                        <span>{item.duration}h</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}