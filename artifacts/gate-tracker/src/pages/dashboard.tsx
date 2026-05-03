import React from "react";
import { useUser } from "@/lib/store";
import { useGetDashboard, useGetTasks, useCompleteTask, getGetDashboardQueryKey, getGetTasksQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Flame, Clock, Target, CalendarDays } from "lucide-react";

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

  const completeTaskMutation = useCompleteTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey({ userId: userId! }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey({ userId: userId! }) });
      }
    }
  });

  const handleToggleTask = (taskId: string) => {
    if (!userId) return;
    completeTaskMutation.mutate({ taskId, data: { userId } });
  };

  if (isLoadingDashboard || isLoadingTasks) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <Skeleton className="h-96" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  if (!dashboard || !tasks) return null;

  const progressPercent = Math.min(100, (dashboard.weeklyActualHours / dashboard.weeklyGoalHours) * 100);

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Command Center</h1>
          <div className="flex items-center gap-3">
            <span className="text-muted-foreground font-mono">ID: {userId}</span>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 uppercase tracking-widest text-[10px]">
              {dashboard.mindsetType}
            </Badge>
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wider">Current Streak</p>
              <h3 className="text-4xl font-bold font-mono text-primary flex items-baseline">
                {dashboard.streak} <span className="text-lg ml-1 text-muted-foreground">days</span>
              </h3>
            </div>
            <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
              <Flame className="w-6 h-6 text-primary" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-3">
              <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Weekly Target</p>
              <Target className="w-5 h-5 text-muted-foreground" />
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-end">
                <span className="text-2xl font-bold font-mono">{dashboard.weeklyActualHours}<span className="text-base text-muted-foreground ml-1">/ {dashboard.weeklyGoalHours}h</span></span>
                <span className="text-sm text-primary font-mono">{Math.round(progressPercent)}%</span>
              </div>
              <Progress value={progressPercent} className="h-2" />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50">
          <CardContent className="p-6 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-1 uppercase tracking-wider">Total Time</p>
              <h3 className="text-4xl font-bold font-mono flex items-baseline">
                {dashboard.totalStudyHours} <span className="text-lg ml-1 text-muted-foreground">hours</span>
              </h3>
            </div>
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
              <Clock className="w-6 h-6 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card className="bg-card/50 backdrop-blur border-border/50 h-[500px] flex flex-col">
          <CardHeader className="pb-4 border-b border-border/50">
            <CardTitle className="text-lg font-bold flex items-center">
              <CalendarDays className="w-5 h-5 mr-2 text-primary" />
              TODAY'S MISSION
              <span className="ml-auto text-sm font-normal text-muted-foreground">
                {dashboard.tasksCompleted} / {dashboard.tasksTotal} Done
              </span>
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
                {tasks.map((task) => (
                  <li key={task.id} className={`p-4 flex items-start gap-4 transition-colors hover:bg-secondary/30 ${task.completed ? 'opacity-50' : ''}`}>
                    <Checkbox 
                      checked={task.completed} 
                      onCheckedChange={() => handleToggleTask(task.id)}
                      disabled={completeTaskMutation.isPending}
                      className="mt-1"
                    />
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className={`font-medium ${task.completed ? 'line-through' : ''}`}>
                          {task.subject}
                        </span>
                        <span className="text-xs font-mono text-muted-foreground bg-secondary px-2 py-1 rounded">
                          {task.timeSlot}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">{task.description}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="bg-card/50 backdrop-blur border-border/50 h-[500px] flex flex-col">
          <CardHeader className="pb-4 border-b border-border/50">
            <CardTitle className="text-lg font-bold flex items-center">
              <BookOpen className="w-5 h-5 mr-2 text-primary" />
              DYNAMIC STUDY PLAN
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-y-auto">
            {dashboard.studyPlan.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-6 text-center">
                <BookOpen className="w-12 h-12 mb-4 opacity-20" />
                <p>Your plan is empty. Chat with the AI coach to generate one.</p>
              </div>
            ) : (
              <table className="w-full text-sm">
                <thead className="bg-secondary/50 text-xs uppercase tracking-wider text-muted-foreground sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Subject</th>
                    <th className="px-4 py-3 text-left font-medium">Time</th>
                    <th className="px-4 py-3 text-left font-medium">Duration</th>
                    <th className="px-4 py-3 text-right font-medium">Priority</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {dashboard.studyPlan.map((item, i) => (
                    <tr key={i} className="hover:bg-secondary/20">
                      <td className="px-4 py-3">
                        <span className="font-medium">{item.subject}</span>
                        {item.isWeak && (
                          <Badge variant="outline" className="ml-2 bg-destructive/10 text-destructive border-destructive/20 text-[10px] uppercase">
                            Focus
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3 font-mono text-muted-foreground">{item.timeSlot}</td>
                      <td className="px-4 py-3 font-mono">{item.duration}h</td>
                      <td className="px-4 py-3 text-right">
                        <Badge 
                          variant="outline" 
                          className={
                            item.priority === 'high' ? 'bg-destructive/10 text-destructive border-destructive/20' :
                            item.priority === 'medium' ? 'bg-accent/10 text-accent border-accent/20' :
                            'bg-muted/10 text-muted-foreground border-border'
                          }
                        >
                          {item.priority}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// Ensure BookOpen is imported
import { BookOpen } from "lucide-react";