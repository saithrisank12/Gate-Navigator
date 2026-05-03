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
import { BarChart3, List, Plus, Activity } from "lucide-react";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { motion } from "framer-motion";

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
        toast({ title: "Log committed", description: "Database updated successfully." });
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
      <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <Skeleton className="h-[500px] lg:col-span-1 rounded-xl" />
          <Skeleton className="h-[500px] lg:col-span-2 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8">
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 glow">
          <BarChart2 className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Time Tracker</h1>
          <p className="text-muted-foreground">Log hours and monitor subject distribution.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Log Form */}
        <Card className="lg:col-span-1 bg-card/40 backdrop-blur border-border/50 border-t-2 border-t-primary shadow-[0_0_30px_hsl(var(--primary)_/_0.05)] h-fit sticky top-8">
          <CardHeader>
            <CardTitle className="text-sm font-bold flex items-center font-mono uppercase tracking-widest text-muted-foreground">
              <Plus className="w-4 h-4 mr-2 text-primary" />
              Manual Override
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="subject"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-mono uppercase text-muted-foreground">Subject Code</FormLabel>
                      <FormControl>
                        <Input placeholder="e.g. Algo" className="bg-secondary/30 h-12 font-mono" {...field} />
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
                      <FormLabel className="text-xs font-mono uppercase text-muted-foreground">Duration (Hrs)</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.5" className="bg-secondary/30 h-12 font-mono text-xl text-primary" {...field} />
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
                      <FormLabel className="text-xs font-mono uppercase text-muted-foreground">Field Notes</FormLabel>
                      <FormControl>
                        <Textarea placeholder="Topics covered..." className="bg-secondary/30 resize-none h-24" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button 
                  type="submit" 
                  className="w-full h-12 font-bold tracking-widest uppercase glow relative overflow-hidden group" 
                  disabled={createLogMutation.isPending}
                >
                  <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform"></div>
                  {createLogMutation.isPending ? "COMMITTING..." : "COMMIT TO DB"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>

        <div className="lg:col-span-2 space-y-8">
          
          {/* Summary Stats */}
          {summary && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="bg-card/40 border-border/50">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-widest mb-1">Total Hrs</span>
                  <span className="text-3xl font-black font-mono text-primary drop-shadow-[0_0_10px_hsl(var(--primary)_/_0.5)]">{summary.totalHours}</span>
                </CardContent>
              </Card>
              <Card className="bg-card/40 border-border/50">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-widest mb-1">Sessions</span>
                  <span className="text-3xl font-black font-mono text-foreground">{summary.totalSessions}</span>
                </CardContent>
              </Card>
              <Card className="bg-card/40 border-border/50">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-widest mb-1">Max Streak</span>
                  <span className="text-3xl font-black font-mono text-foreground">{summary.longestStreak}</span>
                </CardContent>
              </Card>
              <Card className="bg-card/40 border-border/50">
                <CardContent className="p-4 flex flex-col items-center justify-center text-center">
                  <span className="text-[10px] font-bold text-muted-foreground font-mono uppercase tracking-widest mb-1">Subjects</span>
                  <span className="text-3xl font-black font-mono text-foreground">{summary.bySubject.length}</span>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Subject Breakdown */}
          {summary && summary.bySubject.length > 0 && (
            <Card className="bg-card/40 backdrop-blur border-border/50">
              <CardHeader className="pb-6">
                <CardTitle className="text-sm font-bold flex items-center font-mono uppercase tracking-widest text-muted-foreground">
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Subject Distribution
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {summary.bySubject.map((sub, i) => {
                    const maxHours = Math.max(...summary.bySubject.map(s => s.totalHours));
                    const width = `${(sub.totalHours / maxHours) * 100}%`;
                    
                    return (
                      <div key={i} className="space-y-2">
                        <div className="flex justify-between items-end text-sm">
                          <span className="font-bold">{sub.subject}</span>
                          <span className="font-mono text-primary font-bold">{sub.totalHours}h</span>
                        </div>
                        <div className="h-2 bg-secondary rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width }}
                            transition={{ duration: 1, delay: i * 0.1, ease: "easeOut" }}
                            className="h-full bg-primary"
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground font-mono uppercase">{sub.sessions} sessions</p>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Recent Logs */}
          <Card className="bg-card/40 backdrop-blur border-border/50">
            <CardHeader className="pb-4">
              <CardTitle className="text-sm font-bold flex items-center font-mono uppercase tracking-widest text-muted-foreground">
                <Activity className="w-4 h-4 mr-2" />
                Raw Telemetry
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {(!logs || logs.length === 0) ? (
                <div className="p-12 text-center text-muted-foreground font-mono uppercase text-sm">
                  No telemetry data found.
                </div>
              ) : (
                <ul className="divide-y divide-border/50">
                  {logs.map((log) => (
                    <li key={log.id} className="p-5 hover:bg-secondary/30 transition-colors flex gap-4">
                      <div className="w-[80px] shrink-0 font-mono text-[10px] text-muted-foreground flex flex-col uppercase">
                        <span>{format(new Date(log.date), 'MMM dd')}</span>
                        <span>{format(new Date(log.date), 'yyyy')}</span>
                      </div>
                      <div className="w-1 bg-primary/20 rounded-full shrink-0 relative overflow-hidden">
                        <div className="absolute top-0 w-full h-1/2 bg-primary"></div>
                      </div>
                      <div className="flex-1">
                        <div className="flex justify-between items-start mb-2">
                          <span className="font-bold text-foreground text-lg">{log.subject}</span>
                          <span className="font-mono font-black text-primary bg-primary/10 px-2 py-0.5 rounded text-sm glow">
                            {log.hours}h
                          </span>
                        </div>
                        {log.notes && (
                          <p className="text-sm text-muted-foreground mt-2 bg-secondary/50 p-3 rounded border border-border/50 italic">
                            "{log.notes}"
                          </p>
                        )}
                      </div>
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

// Fix missing icon import
import { BarChart2 } from "lucide-react";