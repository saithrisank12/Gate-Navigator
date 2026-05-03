import React from "react";
import { useUser } from "@/lib/store";
import { useGetStudyLogs, useGetStudyLogsSummary, useCreateStudyLog, getGetStudyLogsQueryKey, getGetStudyLogsSummaryQueryKey, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { Plus, BarChart3, List, BrainCircuit } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

const logSchema = z.object({
  subject: z.string().min(2, "Subject is required"),
  hours: z.coerce.number().min(0.5, "Minimum 0.5 hours").max(24, "Invalid hours"),
  notes: z.string().optional(),
});

type LogFormValues = z.infer<typeof logSchema>;

export default function Tracker() {
  const { userId } = useUser();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const form = useForm<LogFormValues>({
    resolver: zodResolver(logSchema),
    defaultValues: {
      subject: "",
      hours: 1,
      notes: "",
    },
  });

  const { data: logs, isLoading: isLoadingLogs } = useGetStudyLogs(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetStudyLogsQueryKey({ userId: userId! }) } }
  );

  const { data: summary, isLoading: isLoadingSummary } = useGetStudyLogsSummary(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetStudyLogsSummaryQueryKey({ userId: userId! }) } }
  );

  const createLogMutation = useCreateStudyLog({
    mutation: {
      onSuccess: () => {
        toast({ title: "Study session logged", description: "Your progress has been updated." });
        form.reset();
        queryClient.invalidateQueries({ queryKey: getGetStudyLogsQueryKey({ userId: userId! }) });
        queryClient.invalidateQueries({ queryKey: getGetStudyLogsSummaryQueryKey({ userId: userId! }) });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey({ userId: userId! }) });
      },
      onError: () => {
        toast({ title: "Failed to log session", variant: "destructive" });
      }
    }
  });

  const onSubmit = (data: LogFormValues) => {
    if (!userId) return;
    createLogMutation.mutate({
      data: {
        userId,
        subject: data.subject,
        hours: data.hours,
        notes: data.notes,
        date: new Date().toISOString().split('T')[0]
      }
    });
  };

  if (isLoadingLogs || isLoadingSummary) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-[400px] lg:col-span-1" />
          <Skeleton className="h-[400px] lg:col-span-2" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <header>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Study Logger</h1>
        <p className="text-muted-foreground">Track your sessions and monitor subject mastery.</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Log Form */}
        <Card className="lg:col-span-1 bg-card/50 backdrop-blur border-border/50 border-t-primary h-fit">
          <CardHeader>
            <CardTitle className="text-lg font-bold flex items-center">
              <Plus className="w-5 h-5 mr-2 text-primary" />
              NEW ENTRY
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Subject</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g., Data Structures" className="bg-secondary/50" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="hours"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Hours Invested</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.5" className="bg-secondary/50 font-mono" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="notes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs uppercase tracking-wider text-muted-foreground">Field Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="What did you cover?" className="bg-secondary/50 resize-none h-24" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" className="w-full font-bold tracking-wide" disabled={createLogMutation.isPending}>
                  {createLogMutation.isPending ? "LOGGING..." : "COMMIT ENTRY"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-8">
          
          {/* Summary Stats */}
          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-card/50 border border-border/50 rounded-xl p-4 flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Total Hrs</span>
                <span className="text-2xl font-mono font-bold text-primary">{summary.totalHours}</span>
              </div>
              <div className="bg-card/50 border border-border/50 rounded-xl p-4 flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Sessions</span>
                <span className="text-2xl font-mono font-bold text-foreground">{summary.totalSessions}</span>
              </div>
              <div className="bg-card/50 border border-border/50 rounded-xl p-4 flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Max Streak</span>
                <span className="text-2xl font-mono font-bold text-foreground">{summary.longestStreak}</span>
              </div>
              <div className="bg-card/50 border border-border/50 rounded-xl p-4 flex flex-col justify-center items-center text-center">
                <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Subjects</span>
                <span className="text-2xl font-mono font-bold text-foreground">{summary.bySubject.length}</span>
              </div>
            </div>
          )}

          {/* Subject Breakdown */}
          {summary && summary.bySubject.length > 0 && (
            <Card className="bg-card/50 backdrop-blur border-border/50">
              <CardHeader className="pb-4 border-b border-border/50">
                <CardTitle className="text-sm font-bold flex items-center text-muted-foreground uppercase tracking-wider">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Subject Mastery Breakdown
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-border/50">
                  {summary.bySubject.map((sub, i) => (
                    <div key={i} className="bg-card p-4 flex justify-between items-center">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-secondary flex items-center justify-center">
                          <BrainCircuit className="w-4 h-4 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-sm">{sub.subject}</p>
                          <p className="text-xs text-muted-foreground">{sub.sessions} sessions</p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-mono font-bold text-lg">{sub.totalHours}<span className="text-xs font-sans text-muted-foreground ml-1">h</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Logs */}
          <Card className="bg-card/50 backdrop-blur border-border/50">
            <CardHeader className="pb-4 border-b border-border/50">
              <CardTitle className="text-sm font-bold flex items-center text-muted-foreground uppercase tracking-wider">
                <List className="w-4 h-4 mr-2" />
                Recent Transmissions
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {(!logs || logs.length === 0) ? (
                <div className="p-8 text-center text-muted-foreground">
                  No logs found. Start studying!
                </div>
              ) : (
                <ul className="divide-y divide-border/50 max-h-[400px] overflow-y-auto">
                  {logs.map((log) => (
                    <li key={log.id} className="p-4 hover:bg-secondary/20 transition-colors">
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <span className="font-medium text-primary">{log.subject}</span>
                          <span className="text-xs font-mono text-muted-foreground ml-3 bg-secondary px-2 py-1 rounded">
                            {format(new Date(log.date), 'MMM dd, yyyy')}
                          </span>
                        </div>
                        <span className="font-mono font-bold">{log.hours}h</span>
                      </div>
                      {log.notes && (
                        <p className="text-sm text-muted-foreground mt-1 bg-secondary/30 p-2 rounded-md border border-border/30">
                          {log.notes}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </div>
  );
}