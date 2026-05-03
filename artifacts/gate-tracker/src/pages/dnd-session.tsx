import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "wouter";
import { useUser } from "@/lib/store";
import {
  useGetDndChat,
  useSendDndChat,
  useGetDndResources,
  useGetDndQuiz,
  useSubmitDndQuiz,
  useGetDndTopics,
  getGetDndChatQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Checkbox } from "@/components/ui/checkbox";
import { AssessmentForm } from "@/components/assessment-form";
import {
  ArrowLeft,
  Send,
  Bot,
  User,
  FileText,
  Youtube,
  Code,
  ShieldAlert,
  Loader2,
  Play,
  Moon,
  Clock,
  BookOpen,
  Target,
  Zap,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function DndSession() {
  const params = useParams();
  const topicId = params.topicId!;
  const { userId } = useUser();
  const queryClient = useQueryClient();

  const [sessionId] = useState(() => {
    const key = `dnd_session_${topicId}`;
    const stored = localStorage.getItem(key);
    if (stored) return stored;
    const id = crypto.randomUUID();
    localStorage.setItem(key, id);
    return id;
  });

  const [view, setView] = useState<"overview" | "chat">("overview");
  const [chatInput, setChatInput] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const [quizActive, setQuizActive] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string[]>>({});
  const [quizResult, setQuizResult] = useState<ReturnType<typeof useSubmitDndQuiz>["data"] | null>(null);
  const [suggestQuiz, setSuggestQuiz] = useState(false);
  const [assessmentActive, setAssessmentActive] = useState<string | null>(null);
  const [assessmentSubmitting, setAssessmentSubmitting] = useState(false);

  const { data: topics } = useGetDndTopics({ query: { queryKey: ["getDndTopics"] } });
  const currentTopic = topics?.find((t) => t.id === topicId);

  const { data: chatMessages, isLoading: isLoadingChat } = useGetDndChat(
    { userId: userId!, sessionId },
    { query: { enabled: !!userId, queryKey: getGetDndChatQueryKey({ userId: userId!, sessionId }) } }
  );

  const { data: resources } = useGetDndResources(
    { topicId },
    { query: { queryKey: ["getDndResources", topicId] } }
  );

  const sendChatMutation = useSendDndChat({
    mutation: {
      onSuccess: (data) => {
        setChatInput("");
        if (data.suggestQuiz) setSuggestQuiz(true);
        queryClient.invalidateQueries({
          queryKey: getGetDndChatQueryKey({ userId: userId!, sessionId }),
        });
      },
    },
  });

  const quizMutation = useGetDndQuiz();
  const submitQuizMutation = useSubmitDndQuiz();

  const messages = chatMessages || [];

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, sendChatMutation.isPending]);

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !userId) return;
    sendChatMutation.mutate({
      data: { userId, sessionId, topicId, content: chatInput.trim() },
    });
  };

  const handleStartQuiz = () => {
    setQuizActive(true);
    setQuizResult(null);
    setQuizAnswers({});
    quizMutation.mutate({ data: { topicId, userId: userId! } });
  };

  const handleSubmitQuiz = () => {
    if (!quizMutation.data) return;
    const answers = Object.entries(quizAnswers).map(([questionId, selectedOptions]) => ({
      questionId,
      selectedOptions,
    }));
    submitQuizMutation.mutate(
      { data: { topicId, userId: userId!, answers } },
      { onSuccess: (data) => setQuizResult(data) }
    );
  };

  const handleAnswerToggle = (qId: string, optionIndex: string, isMultiple: boolean) => {
    setQuizAnswers((prev) => {
      const current = prev[qId] || [];
      if (!isMultiple) return { ...prev, [qId]: [optionIndex] };
      if (current.includes(optionIndex)) {
        return { ...prev, [qId]: current.filter((id) => id !== optionIndex) };
      }
      return { ...prev, [qId]: [...current, optionIndex] };
    });
  };

  const detectAssessmentInMessage = (content: string): boolean => {
    return (
      /^\d+\.\s+\*?\*?/.test(content.trim()) &&
      (content.includes("check") ||
        content.includes("definition") ||
        content.includes("differences") ||
        content.includes("minimum") ||
        content.includes("represent") ||
        content.includes("regular or not") ||
        content.includes("trap") ||
        content.includes("Answer these"))
    );
  };

  const extractAssessmentQuestions = (content: string) => {
    const lines = content.split("\n");
    const questions: Array<{ id: string; number: number; title: string; type: "short" | "long" }> = [];
    let currentQuestion = "";
    let qNum = 1;

    for (const line of lines) {
      const match = line.match(/^(\d+)\.\s+\*?\*?([^*]+)\*?\*?/);
      if (match) {
        if (currentQuestion) {
          questions.push({
            id: `q${qNum - 1}`,
            number: qNum - 1,
            title: currentQuestion.replace(/\*+/g, "").trim(),
            type: questions.length < 3 ? "short" : "long",
          });
        }
        currentQuestion = match[2].trim();
        qNum++;
      } else if (line.trim() && currentQuestion) {
        currentQuestion += " " + line.trim();
      }
    }
    if (currentQuestion) {
      questions.push({
        id: `q${qNum - 1}`,
        number: qNum - 1,
        title: currentQuestion.replace(/\*+/g, "").trim(),
        type: questions.length < 3 ? "short" : "long",
      });
    }
    return questions;
  };

  const handleAssessmentSubmit = (answers: Record<string, string>) => {
    if (!userId) return;
    setAssessmentSubmitting(true);
    const answerText = Object.entries(answers)
      .map(([qId, ans]) => `${qId}: ${ans}`)
      .join("\n");
    setTimeout(() => {
      sendChatMutation.mutate({
        data: { userId: userId!, sessionId, topicId, content: answerText },
      });
      setAssessmentActive(null);
      setAssessmentSubmitting(false);
    }, 50);
  };

  const getResourceIcon = (type: string) => {
    switch (type) {
      case "video": return <Youtube className="w-4 h-4 text-red-500" />;
      case "article": return <FileText className="w-4 h-4 text-blue-400" />;
      default: return <Code className="w-4 h-4 text-accent" />;
    }
  };

  // Render overview page first
  if (view === "overview" && currentTopic) {
    return (
      <div className="h-screen w-full bg-background flex flex-col overflow-y-auto">
        {/* Header with back button */}
        <div className="h-14 border-b border-border/50 flex items-center px-6 bg-card/40 backdrop-blur shrink-0 gap-3 sticky top-0 z-10">
          <Link href="/dnd">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
            Deep Focus
          </span>
        </div>

        <ScrollArea className="flex-1">
          <div className="max-w-5xl mx-auto p-8 space-y-12">
            {/* Topic Header */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
              <div className="flex items-start justify-between">
                <div className="space-y-3">
                  <Badge variant="outline" className="bg-secondary/50 text-muted-foreground border-border/50 w-fit">
                    {currentTopic.subject}
                  </Badge>
                  <h1 className="text-4xl font-bold">{currentTopic.title}</h1>
                  <p className="text-lg text-muted-foreground max-w-2xl">{currentTopic.description}</p>
                </div>
              </div>
              <div className="flex flex-wrap gap-4">
                <div className="flex items-center gap-2 text-sm">
                  <Clock className="w-4 h-4 text-primary" />
                  <span>{currentTopic.estimatedMinutes} min estimated</span>
                </div>
                <Badge
                  variant="outline"
                  className={
                    currentTopic.difficulty === "easy"
                      ? "bg-green-500/10 text-green-500 border-green-500/20"
                      : currentTopic.difficulty === "medium"
                        ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                        : "bg-red-500/10 text-red-500 border-red-500/20"
                  }
                >
                  {currentTopic.difficulty}
                </Badge>
              </div>
            </motion.div>

            {/* Resources Section */}
            {resources && resources.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="space-y-5">
                <div className="flex items-center gap-2">
                  <Youtube className="w-5 h-5 text-primary" />
                  <h2 className="text-2xl font-bold">Learning Resources</h2>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {resources.map((res, i) => (
                    <a
                      key={i}
                      href={res.url}
                      target="_blank"
                      rel="noreferrer"
                      className="group bg-card border border-border/50 rounded-xl overflow-hidden hover:border-primary/50 hover:shadow-[0_0_15px_hsl(var(--primary)_/_0.1)] transition-all"
                    >
                      {res.thumbnailUrl && (
                        <div className="h-40 bg-secondary relative overflow-hidden">
                          <img
                            src={res.thumbnailUrl}
                            alt={res.title}
                            className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                          />
                          {res.durationMinutes && (
                            <span className="absolute bottom-2 right-2 bg-black/80 text-white text-xs font-mono px-2 py-1 rounded">
                              {res.durationMinutes}m
                            </span>
                          )}
                        </div>
                      )}
                      <div className="p-4">
                        <div className="flex items-center gap-2 text-xs text-muted-foreground mb-2 font-mono">
                          {res.type === "video" && <Youtube className="w-3 h-3 text-red-500" />}
                          {res.type === "article" && <FileText className="w-3 h-3 text-blue-400" />}
                          {res.channel && <span className="uppercase">{res.channel}</span>}
                        </div>
                        <h3 className="font-medium text-sm group-hover:text-primary transition-colors leading-snug">
                          {res.title}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-2 line-clamp-2">{res.description}</p>
                      </div>
                    </a>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Quiz Preview */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="space-y-5">
              <div className="flex items-center gap-2">
                <ShieldAlert className="w-5 h-5 text-primary" />
                <h2 className="text-2xl font-bold">Combat Quiz Preview</h2>
              </div>
              <div className="bg-card border border-border/50 rounded-xl p-6">
                <div className="flex items-center gap-3 text-sm text-muted-foreground mb-4 font-mono">
                  <Target className="w-4 h-4" />
                  <span>MCQ (Single Select) and MSQ (Multiple Select) questions with detailed explanations</span>
                </div>
                <div className="text-sm text-muted-foreground mb-6">
                  You'll encounter carefully curated questions testing conceptual understanding, formula application, and GATE-level numerical problem-solving. Detailed explanations provided for every question.
                </div>
                <Button
                  size="lg"
                  className="w-full h-12 font-bold tracking-widest uppercase glow"
                  onClick={() => setView("chat")}
                >
                  <Zap className="w-5 h-5 mr-2" />
                  Start Deep Focus Session
                </Button>
              </div>
            </motion.div>

            {/* Learning Path */}
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="space-y-5">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-primary" />
                <h2 className="text-2xl font-bold">Guided Learning Path</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { step: 1, title: "Deep Focus Chat", desc: "Ask your AI guide anything about this topic. Socratic questioning, examples, exam patterns." },
                  { step: 2, title: "Explore Resources", desc: "Video lectures (Abdul Bari, NPTEL), articles, and curated PDFs for deeper understanding." },
                  { step: 3, title: "Combat Quiz", desc: "Test yourself with MCQ/MSQ and numerical problems. Get instant feedback and explanations." },
                ].map((item, i) => (
                  <div key={i} className="bg-card border border-border/50 rounded-lg p-5 space-y-3">
                    <div className="w-8 h-8 rounded-full bg-primary/20 text-primary font-bold text-sm flex items-center justify-center border border-primary/30">
                      {item.step}
                    </div>
                    <h3 className="font-bold text-sm">{item.title}</h3>
                    <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
                  </div>
                ))}
              </div>
            </motion.div>

            <div className="pb-8" />
          </div>
        </ScrollArea>
      </div>
    );
  }

  return (
    <div className="h-screen w-full bg-background flex overflow-hidden">
      {/* LEFT PANEL */}
      <div className="w-[38%] border-r border-border/50 bg-card/20 hidden md:flex flex-col">
        <div className="p-4 border-b border-border/50 flex items-center gap-3 shrink-0 justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 rounded-md"
              onClick={() => setView("overview")}
            >
              <ArrowLeft className="w-4 h-4" />
            </Button>
            <span className="font-mono text-xs text-muted-foreground uppercase tracking-widest">
              Deep Focus
            </span>
          </div>
          <Badge variant="outline" className="text-[10px] font-mono uppercase tracking-wider bg-accent/10 text-accent border-accent/30">
            Active
          </Badge>
        </div>

        <ScrollArea className="flex-1 p-6">
          <div className="mb-8">
            <h1 className="text-2xl font-bold mb-2 capitalize">
              {topicId.replace(/-/g, " ")}
            </h1>
            <p className="text-muted-foreground text-sm">
              Study materials for this session
            </p>
          </div>

          {resources && resources.length > 0 && (
            <>
              <h2 className="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-4">
                Study Materials
              </h2>
              <div className="space-y-4 mb-8">
                {resources.map((res, i) => (
                  <a
                    key={i}
                    href={res.url}
                    target="_blank"
                    rel="noreferrer"
                    className="block bg-card border border-border/50 rounded-xl overflow-hidden hover:border-primary/50 hover:shadow-[0_0_15px_hsl(var(--primary)_/_0.1)] transition-all group"
                  >
                    {res.thumbnailUrl && (
                      <div className="h-28 bg-secondary relative overflow-hidden">
                        <img
                          src={res.thumbnailUrl}
                          alt={res.title}
                          className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity"
                        />
                        {res.durationMinutes && (
                          <span className="absolute bottom-2 right-2 bg-black/80 text-white text-[10px] font-mono px-1.5 py-0.5 rounded">
                            {res.durationMinutes}m
                          </span>
                        )}
                      </div>
                    )}
                    <div className="p-4">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1.5 font-mono">
                        {getResourceIcon(res.type)}
                        {res.channel && <span className="uppercase">{res.channel}</span>}
                      </div>
                      <h3 className="font-medium text-sm group-hover:text-primary transition-colors leading-snug">
                        {res.title}
                      </h3>
                    </div>
                  </a>
                ))}
              </div>
            </>
          )}

          {(!resources || resources.length === 0) && !isLoadingChat && (
            <div className="text-center py-8 text-muted-foreground text-sm">
              <FileText className="w-8 h-8 mx-auto mb-2 opacity-20" />
              <p>Resources load as you chat with your guide.</p>
            </div>
          )}
        </ScrollArea>

        <div className="p-4 border-t border-border/50 shrink-0">
          <Button
            className="w-full h-11 font-bold tracking-widest uppercase"
            variant="secondary"
            onClick={handleStartQuiz}
            disabled={messages.length < 3}
            data-testid="start-quiz-btn"
          >
            <ShieldAlert className="w-4 h-4 mr-2" />
            Initiate Combat Quiz
          </Button>
          {messages.length < 3 && (
            <p className="text-[10px] text-center text-muted-foreground mt-2 font-mono uppercase">
              Requires min. 3 exchanges with guide
            </p>
          )}
        </div>
      </div>

      {/* RIGHT PANEL - CHAT */}
      <div className="flex-1 flex flex-col min-w-0">
        <div className="h-14 border-b border-border/50 flex items-center px-6 bg-card/40 backdrop-blur shrink-0 gap-3">
          <Link href="/dnd" className="md:hidden">
            <Button variant="ghost" size="icon" className="h-8 w-8 rounded-md">
              <ArrowLeft className="w-4 h-4" />
            </Button>
          </Link>
          <div className="w-8 h-8 rounded bg-primary/20 flex items-center justify-center border border-primary/30 glow shrink-0">
            <Bot className="w-4 h-4 text-primary" />
          </div>
          <div>
            <h2 className="font-bold text-sm leading-tight">Subject Guide</h2>
            <p className="text-[10px] text-muted-foreground font-mono uppercase leading-none">Online</p>
          </div>
        </div>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5"
        >
          {messages.length === 0 && !isLoadingChat ? (
            <div className="h-full flex flex-col items-center justify-center text-muted-foreground gap-4">
              <Moon className="w-14 h-14 opacity-10" />
              <p className="text-center max-w-xs text-sm">
                Deep focus initialized. Ask me to explain concepts, provide examples, or test your understanding.
              </p>
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {messages.map((msg, idx) => {
                const isUser = msg.role === "user";
                const isAssessment = !isUser && detectAssessmentInMessage(msg.content);
                const assessmentQuestions = isAssessment ? extractAssessmentQuestions(msg.content) : [];
                const isLastMessage = idx === messages.length - 1 && !sendChatMutation.isPending;
                const shouldShowForm = isAssessment && isLastMessage && !assessmentActive;

                return (
                  <motion.div
                    key={msg.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
                    className={`flex ${isUser ? "justify-end" : "justify-start"} flex-col`}
                  >
                    <div
                      className={`flex max-w-[85%] md:max-w-[78%] ${
                        isUser ? "flex-row-reverse" : "flex-row"
                      } items-end gap-2.5`}
                    >
                      <div
                        className={`shrink-0 w-7 h-7 rounded flex items-center justify-center ${
                          isUser
                            ? "bg-accent/20 text-accent border border-accent/30"
                            : "bg-primary/20 text-primary border border-primary/30 glow"
                        }`}
                      >
                        {isUser ? <User className="w-3.5 h-3.5" /> : <Bot className="w-3.5 h-3.5" />}
                      </div>
                      <div
                        className={`px-4 py-3 text-sm rounded-2xl leading-relaxed whitespace-pre-wrap ${
                          isUser
                            ? "bg-accent/10 border border-accent/20 rounded-br-sm"
                            : "bg-card border border-border/50 rounded-bl-sm"
                        }`}
                      >
                        {msg.content}
                      </div>
                    </div>

                    {shouldShowForm && assessmentQuestions.length > 0 && (
                      <div className="mt-4 ml-9 w-[85%] md:w-[78%]">
                        <AssessmentForm
                          questions={assessmentQuestions}
                          onSubmit={handleAssessmentSubmit}
                          isLoading={assessmentSubmitting}
                        />
                      </div>
                    )}
                  </motion.div>
                );
              })}

              {sendChatMutation.isPending && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex justify-start"
                >
                  <div className="flex gap-2.5 items-end">
                    <div className="shrink-0 w-7 h-7 rounded bg-primary/20 border border-primary/30 flex items-center justify-center glow">
                      <Bot className="w-3.5 h-3.5 text-primary" />
                    </div>
                    <div className="bg-card px-4 py-3 rounded-2xl rounded-bl-sm border border-border/50 flex items-center gap-1.5">
                      <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                      <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                      <div className="w-1.5 h-1.5 bg-primary/60 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                    </div>
                  </div>
                </motion.div>
              )}

              {suggestQuiz && !quizActive && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex justify-center my-6"
                >
                  <Button
                    size="lg"
                    className="h-12 px-8 rounded-full font-bold tracking-widest uppercase glow animate-pulse"
                    onClick={handleStartQuiz}
                    data-testid="suggest-quiz-btn"
                  >
                    <Play className="w-4 h-4 mr-2" />
                    Take Combat Quiz
                  </Button>
                </motion.div>
              )}
            </AnimatePresence>
          )}
        </div>

        <div className="p-4 border-t border-border/50 bg-background shrink-0">
          <form
            onSubmit={handleSendChat}
            className="max-w-3xl mx-auto flex items-center gap-2 bg-card rounded-xl border border-border focus-within:border-primary/40 transition-colors p-1.5"
          >
            <Input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder={!!assessmentActive ? "Answer the assessment form above..." : "Query your guide..."}
              className="flex-1 bg-transparent border-0 focus-visible:ring-0 shadow-none px-3 h-10"
              disabled={sendChatMutation.isPending || quizActive || !!assessmentActive}
              data-testid="dnd-chat-input"
            />
            <Button
              type="submit"
              size="icon"
              disabled={!chatInput.trim() || sendChatMutation.isPending || quizActive || !!assessmentActive}
              className="shrink-0 rounded-lg h-10 w-10 bg-primary/20 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/50"
              data-testid="dnd-chat-send"
            >
              {sendChatMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </Button>
          </form>
        </div>
      </div>

      {/* QUIZ OVERLAY */}
      <AnimatePresence>
        {quizActive && (
          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", bounce: 0, duration: 0.4 }}
            className="absolute inset-0 z-50 bg-background flex flex-col md:inset-y-0 md:left-auto md:right-0 md:w-[580px] border-l border-border shadow-2xl"
          >
            <div className="h-14 border-b border-border/50 flex items-center justify-between px-6 bg-card shrink-0">
              <h2 className="font-bold flex items-center gap-2 text-primary font-mono uppercase tracking-widest text-sm">
                <ShieldAlert className="w-4 h-4" />
                Combat Quiz
              </h2>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuizActive(false)}
                className="text-muted-foreground hover:text-foreground text-xs font-mono uppercase"
              >
                Abort
              </Button>
            </div>

            <ScrollArea className="flex-1 p-6">
              {quizMutation.isPending ? (
                <div className="flex flex-col items-center justify-center py-24">
                  <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin glow mb-4" />
                  <p className="font-mono uppercase text-xs text-primary tracking-widest">
                    Generating questions...
                  </p>
                </div>
              ) : quizResult ? (
                <div className="space-y-8">
                  <div
                    className={`p-8 rounded-2xl border text-center ${
                      quizResult.passed
                        ? "bg-primary/10 border-primary/50"
                        : "bg-destructive/10 border-destructive/50"
                    }`}
                  >
                    <h2
                      className={`text-5xl font-black mb-2 font-mono ${
                        quizResult.passed ? "text-primary" : "text-destructive"
                      }`}
                    >
                      {quizResult.percentage}%
                    </h2>
                    <p className="font-mono uppercase tracking-widest text-xs text-muted-foreground">
                      {quizResult.passed ? "Mission Success" : "Mission Failed"}
                    </p>
                    <p className="text-sm text-muted-foreground mt-2">{quizResult.feedback}</p>
                  </div>

                  <div className="space-y-5">
                    {quizResult.results.map((res, i) => {
                      const question = quizMutation.data?.questions.find((q) => q.id === res.questionId);
                      return (
                        <div key={i} className="bg-card border border-border rounded-xl p-5">
                          <div className="flex items-start gap-3 mb-3">
                            <div
                              className={`shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-white text-xs font-bold ${
                                res.correct ? "bg-green-500" : "bg-destructive"
                              }`}
                            >
                              {res.correct ? "✓" : "✗"}
                            </div>
                            <p className="font-medium text-sm pt-0.5 leading-snug">{question?.question}</p>
                          </div>
                          <div className="ml-8 bg-secondary/50 p-3 rounded-lg text-xs text-muted-foreground border border-border/30 leading-relaxed">
                            {res.explanation}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <Button
                    className="w-full h-11 font-bold uppercase tracking-widest"
                    onClick={() => setQuizActive(false)}
                  >
                    Return to Session
                  </Button>
                </div>
              ) : quizMutation.data ? (
                <div className="space-y-10">
                  {quizMutation.data.questions.map((q, i) => {
                    const isMultiple = q.type === "msq";
                    return (
                      <div key={q.id} className="space-y-4">
                        <div className="flex items-start gap-3">
                          <span className="font-mono text-primary font-bold text-sm mt-0.5 shrink-0">
                            {i + 1}.
                          </span>
                          <div>
                            <h3 className="font-bold leading-snug">{q.question}</h3>
                            {isMultiple && (
                              <p className="text-xs text-muted-foreground font-mono mt-1 uppercase">
                                Select all that apply
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="ml-6 space-y-2.5">
                          {q.options.map((opt, oi) => {
                            const optKey = String(oi);
                            const isSelected = quizAnswers[q.id]?.includes(optKey);
                            return (
                              <div
                                key={oi}
                                onClick={() => handleAnswerToggle(q.id, optKey, isMultiple)}
                                className={`flex items-center gap-3 p-3 rounded-lg border transition-colors cursor-pointer ${
                                  isSelected
                                    ? "bg-primary/10 border-primary/40"
                                    : "bg-secondary/30 border-border/50 hover:bg-secondary"
                                }`}
                              >
                                {isMultiple ? (
                                  <Checkbox
                                    checked={isSelected}
                                    onCheckedChange={() => handleAnswerToggle(q.id, optKey, true)}
                                    className="shrink-0"
                                  />
                                ) : (
                                  <RadioGroup value={quizAnswers[q.id]?.[0]}>
                                    <RadioGroupItem value={optKey} className="shrink-0" />
                                  </RadioGroup>
                                )}
                                <span className="text-sm">{opt}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-4 border-t border-border">
                    <Button
                      className="w-full h-12 font-bold tracking-widest uppercase glow"
                      onClick={handleSubmitQuiz}
                      disabled={
                        submitQuizMutation.isPending ||
                        Object.keys(quizAnswers).length < quizMutation.data.questions.length
                      }
                      data-testid="submit-quiz-btn"
                    >
                      {submitQuizMutation.isPending ? (
                        <Loader2 className="w-5 h-5 animate-spin" />
                      ) : (
                        "Submit Answers"
                      )}
                    </Button>
                  </div>
                </div>
              ) : null}
            </ScrollArea>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
