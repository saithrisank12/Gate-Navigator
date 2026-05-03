import { useState } from "react";
import { useUser } from "@/lib/store";
import {
  useGetTasks,
  useCreateTask,
  useCompleteTask,
  useDeleteTask,
  useGetDndTopics,
  useGetDndNotes,
  getGetTasksQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CheckCircle2,
  Circle,
  Plus,
  Trash2,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clock,
  Target,
  Flame,
  CalendarDays,
  Link2,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "wouter";

const SUBJECTS = [
  "Theory of Computation",
  "Operating Systems",
  "Data Structures",
  "Algorithms",
  "Computer Networks",
  "DBMS",
  "Mathematics",
  "COA",
  "Compiler Design",
];

const TOPIC_OPTIONS = [
  { id: "toc-fa", label: "Finite Automata & Regular Languages", subject: "Theory of Computation" },
  { id: "os-sched", label: "CPU Scheduling Algorithms", subject: "Operating Systems" },
  { id: "os-memory", label: "Virtual Memory & Page Replacement", subject: "Operating Systems" },
  { id: "ds-trees", label: "Trees: BST, AVL, B-Trees", subject: "Data Structures" },
  { id: "ds-graph", label: "Graph Algorithms: BFS, DFS, Dijkstra", subject: "Data Structures" },
  { id: "algo-dp", label: "Dynamic Programming: Core Patterns", subject: "Algorithms" },
  { id: "cn-ip", label: "IP Addressing & Subnetting", subject: "Computer Networks" },
  { id: "dbms-sql", label: "SQL Queries & Relational Algebra", subject: "DBMS" },
  { id: "math-la", label: "Linear Algebra: Eigenvalues & Vectors", subject: "Mathematics" },
  { id: "math-prob", label: "Probability & Bayes Theorem", subject: "Mathematics" },
  { id: "coa-pipe", label: "Pipelining & Hazards", subject: "COA" },
  { id: "compiler-parse", label: "Parsing: LL(1) and LR Parsers", subject: "Compiler Design" },
];

const TIME_SLOTS = [
  "06:00 – 08:00",
  "08:00 – 10:00",
  "10:00 – 12:00",
  "12:00 – 14:00",
  "14:00 – 16:00",
  "16:00 – 18:00",
  "18:00 – 20:00",
  "20:00 – 22:00",
];

type NotesPanelProps = { topicId: string };

function NotesPanel({ topicId }: NotesPanelProps) {
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const { data: notes, isLoading } = useGetDndNotes(
    { topicId },
    { query: { queryKey: ["getDndNotes", topicId] } }
  );

  if (isLoading) {
    return (
      <div className="py-6 flex items-center justify-center text-muted-foreground text-sm">
        <div className="w-4 h-4 border-2 border-primary/40 border-t-primary rounded-full animate-spin mr-2" />
        Loading notes…
      </div>
    );
  }

  if (!notes || notes.length === 0) {
    return <p className="text-sm text-muted-foreground py-4 text-center">No notes found for this topic.</p>;
  }

  return (
    <div className="space-y-2 mt-3">
      {notes.map((note, idx) => (
        <div key={note.id} className="border border-border/50 rounded-lg overflow-hidden bg-background/50">
          <button
            className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-secondary/30 transition-colors"
            onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
          >
            <span className="font-medium text-sm text-foreground">{note.title}</span>
            {openIdx === idx ? (
              <ChevronUp className="w-4 h-4 text-muted-foreground shrink-0" />
            ) : (
              <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
            )}
          </button>
          <AnimatePresence>
            {openIdx === idx && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-4 pt-1 text-xs leading-relaxed text-muted-foreground whitespace-pre-wrap font-mono border-t border-border/30">
                  {note.content}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ))}
    </div>
  );
}

type TaskCardProps = {
  task: {
    id: string;
    subject: string;
    description: string;
    timeSlot: string;
    estimatedMinutes: number;
    completed: boolean;
    priority: string;
    topicId?: string | null;
    notes?: string | null;
  };
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
};

function TaskCard({ task, onComplete, onDelete }: TaskCardProps) {
  const [notesOpen, setNotesOpen] = useState(false);

  const priorityColor =
    task.priority === "high"
      ? "bg-red-500/10 text-red-400 border-red-500/20"
      : task.priority === "medium"
        ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
        : "bg-green-500/10 text-green-400 border-green-500/20";

  const topicLabel = TOPIC_OPTIONS.find((t) => t.id === task.topicId)?.label;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className={`bg-card border rounded-xl overflow-hidden transition-all ${
        task.completed ? "border-border/30 opacity-60" : "border-border/60 hover:border-primary/30"
      }`}
    >
      <div className="p-4">
        <div className="flex items-start gap-3">
          <button
            onClick={() => !task.completed && onComplete(task.id)}
            className={`mt-0.5 shrink-0 transition-colors ${
              task.completed ? "text-primary" : "text-muted-foreground hover:text-primary"
            }`}
          >
            {task.completed ? (
              <CheckCircle2 className="w-5 h-5" />
            ) : (
              <Circle className="w-5 h-5" />
            )}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 mb-1">
              <Badge variant="outline" className={`text-[10px] font-mono uppercase border ${priorityColor}`}>
                {task.priority}
              </Badge>
              <Badge variant="outline" className="text-[10px] text-muted-foreground border-border/40">
                {task.subject}
              </Badge>
            </div>
            <p className={`text-sm font-medium leading-snug ${task.completed ? "line-through text-muted-foreground" : ""}`}>
              {task.description}
            </p>
            <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground font-mono">
              <span className="flex items-center gap-1">
                <Clock className="w-3 h-3" />
                {task.timeSlot}
              </span>
              <span className="flex items-center gap-1">
                <Target className="w-3 h-3" />
                {task.estimatedMinutes}m
              </span>
            </div>
            {task.notes && (
              <p className="text-xs text-muted-foreground mt-2 italic border-l-2 border-border/50 pl-2">
                {task.notes}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0">
            {task.topicId && (
              <Button
                variant="ghost"
                size="icon"
                className={`h-8 w-8 rounded-lg ${notesOpen ? "bg-primary/10 text-primary" : "text-muted-foreground hover:text-primary"}`}
                onClick={() => setNotesOpen(!notesOpen)}
                title="View subject notes"
              >
                <BookOpen className="w-4 h-4" />
              </Button>
            )}
            {task.topicId && (
              <Link href={`/dnd/${task.topicId}`}>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 rounded-lg text-muted-foreground hover:text-accent"
                  title="Open Deep Focus session"
                >
                  <Link2 className="w-4 h-4" />
                </Button>
              </Link>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-lg text-muted-foreground hover:text-destructive"
              onClick={() => onDelete(task.id)}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      </div>

      {task.topicId && notesOpen && (
        <div className="border-t border-border/40 px-4 pb-4">
          <div className="flex items-center gap-2 pt-3 mb-1">
            <BookOpen className="w-3.5 h-3.5 text-primary" />
            <span className="text-xs font-bold uppercase tracking-widest text-primary">
              {topicLabel ?? task.topicId} — Notes
            </span>
          </div>
          <NotesPanel topicId={task.topicId} />
        </div>
      )}
    </motion.div>
  );
}

export default function Today() {
  const { userId } = useUser();
  const queryClient = useQueryClient();
  const today = new Date().toISOString().split("T")[0];
  const todayDisplay = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({
    subject: "",
    description: "",
    timeSlot: TIME_SLOTS[0],
    estimatedMinutes: 60,
    priority: "medium" as "low" | "medium" | "high",
    topicId: "",
    notes: "",
  });

  const { data: tasks = [], isLoading } = useGetTasks(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetTasksQueryKey({ userId: userId! }) } }
  );

  const { data: topics } = useGetDndTopics({ query: { queryKey: ["getDndTopics"] } });

  const createMutation = useCreateTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey({ userId: userId! }) });
        setDialogOpen(false);
        setForm({
          subject: "",
          description: "",
          timeSlot: TIME_SLOTS[0],
          estimatedMinutes: 60,
          priority: "medium",
          topicId: "",
          notes: "",
        });
      },
    },
  });

  const completeMutation = useCompleteTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey({ userId: userId! }) });
      },
    },
  });

  const deleteMutation = useDeleteTask({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetTasksQueryKey({ userId: userId! }) });
      },
    },
  });

  const handleCreate = () => {
    if (!form.subject || !form.description || !userId) return;
    createMutation.mutate({
      data: {
        userId,
        subject: form.subject,
        description: form.description,
        timeSlot: form.timeSlot,
        estimatedMinutes: form.estimatedMinutes,
        date: today,
        priority: form.priority,
        topicId: form.topicId || null,
        notes: form.notes || null,
      },
    });
  };

  const handleTopicChange = (topicId: string) => {
    const topic = TOPIC_OPTIONS.find((t) => t.id === topicId);
    setForm((prev) => ({
      ...prev,
      topicId,
      subject: topic?.subject ?? prev.subject,
    }));
  };

  const pending = tasks.filter((t) => !t.completed);
  const done = tasks.filter((t) => t.completed);
  const completionPct = tasks.length > 0 ? Math.round((done.length / tasks.length) * 100) : 0;

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-border/50 bg-card/40 backdrop-blur shrink-0 px-6 py-5">
        <div className="flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <CalendarDays className="w-5 h-5 text-primary" />
              <h1 className="text-2xl font-bold">Today's Mission</h1>
            </div>
            <p className="text-sm text-muted-foreground font-mono">{todayDisplay}</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 font-bold uppercase tracking-wider glow" size="sm">
                <Plus className="w-4 h-4" />
                Add Task
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md bg-card border-border">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold">Create Task</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 pt-2">
                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                    Link to DND Topic (optional)
                  </label>
                  <Select value={form.topicId} onValueChange={handleTopicChange}>
                    <SelectTrigger className="bg-background border-border/60">
                      <SelectValue placeholder="Select topic for notes access…" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="">None</SelectItem>
                      {TOPIC_OPTIONS.map((t) => (
                        <SelectItem key={t.id} value={t.id}>
                          {t.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                    Subject
                  </label>
                  <Select
                    value={form.subject}
                    onValueChange={(v) => setForm((p) => ({ ...p, subject: v }))}
                  >
                    <SelectTrigger className="bg-background border-border/60">
                      <SelectValue placeholder="Select subject…" />
                    </SelectTrigger>
                    <SelectContent>
                      {SUBJECTS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {s}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                    Task Description
                  </label>
                  <Input
                    value={form.description}
                    onChange={(e) => setForm((p) => ({ ...p, description: e.target.value })}
                    placeholder="e.g. Solve 10 DFA problems from GATE PYQs"
                    className="bg-background border-border/60"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                      Time Slot
                    </label>
                    <Select
                      value={form.timeSlot}
                      onValueChange={(v) => setForm((p) => ({ ...p, timeSlot: v }))}
                    >
                      <SelectTrigger className="bg-background border-border/60">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {TIME_SLOTS.map((s) => (
                          <SelectItem key={s} value={s}>
                            {s}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                      Est. Minutes
                    </label>
                    <Input
                      type="number"
                      value={form.estimatedMinutes}
                      onChange={(e) =>
                        setForm((p) => ({ ...p, estimatedMinutes: parseInt(e.target.value) || 30 }))
                      }
                      className="bg-background border-border/60"
                      min={5}
                      max={240}
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                    Priority
                  </label>
                  <Select
                    value={form.priority}
                    onValueChange={(v) =>
                      setForm((p) => ({ ...p, priority: v as "low" | "medium" | "high" }))
                    }
                  >
                    <SelectTrigger className="bg-background border-border/60">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="high">High</SelectItem>
                      <SelectItem value="medium">Medium</SelectItem>
                      <SelectItem value="low">Low</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <label className="text-xs font-mono uppercase tracking-widest text-muted-foreground mb-1.5 block">
                    Personal Notes (optional)
                  </label>
                  <Input
                    value={form.notes}
                    onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                    placeholder="Any reminders or context for this task…"
                    className="bg-background border-border/60"
                  />
                </div>

                <Button
                  className="w-full font-bold uppercase tracking-wider"
                  onClick={handleCreate}
                  disabled={!form.subject || !form.description || createMutation.isPending}
                >
                  {createMutation.isPending ? "Creating…" : "Create Task"}
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Progress bar */}
        {tasks.length > 0 && (
          <div className="mt-4 space-y-1.5">
            <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
              <span>{done.length} / {tasks.length} completed</span>
              <span className="text-primary font-bold">{completionPct}%</span>
            </div>
            <div className="h-1.5 bg-secondary rounded-full overflow-hidden">
              <motion.div
                className="h-full bg-primary rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${completionPct}%` }}
                transition={{ duration: 0.5 }}
              />
            </div>
          </div>
        )}
      </div>

      <ScrollArea className="flex-1">
        <div className="p-6 space-y-8 max-w-3xl mx-auto">
          {isLoading ? (
            <div className="py-20 text-center text-muted-foreground">
              <div className="w-8 h-8 border-2 border-primary/40 border-t-primary rounded-full animate-spin mx-auto mb-4" />
              <p className="text-sm">Loading today's tasks…</p>
            </div>
          ) : tasks.length === 0 ? (
            <div className="py-20 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto border border-primary/20">
                <Flame className="w-8 h-8 text-primary opacity-50" />
              </div>
              <div>
                <p className="font-bold text-lg">No tasks yet</p>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
                  Add today's study tasks. Link them to DND topics to access notes instantly while working.
                </p>
              </div>
              <Button onClick={() => setDialogOpen(true)} className="gap-2 font-bold uppercase tracking-wider glow">
                <Plus className="w-4 h-4" />
                Create First Task
              </Button>
            </div>
          ) : (
            <>
              {pending.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-primary" />
                    <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      Pending — {pending.length}
                    </h2>
                  </div>
                  <AnimatePresence mode="popLayout">
                    {pending.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onComplete={(id) =>
                          completeMutation.mutate({ taskId: id, data: { userId: userId! } })
                        }
                        onDelete={(id) => deleteMutation.mutate({ taskId: id })}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}

              {done.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-green-500" />
                    <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                      Completed — {done.length}
                    </h2>
                  </div>
                  <AnimatePresence mode="popLayout">
                    {done.map((task) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        onComplete={() => {}}
                        onDelete={(id) => deleteMutation.mutate({ taskId: id })}
                      />
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
