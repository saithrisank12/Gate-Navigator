import React, { useState } from "react";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { useUser } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useGetScenarios, useAnalyzeMindset } from "@workspace/api-client-react";
import { ShieldAlert, ArrowRight, CheckCircle2, Target, Brain, Flame } from "lucide-react";

export default function Onboarding() {
  const [, setLocation] = useLocation();
  const { userId, setUserId } = useUser();
  const [localId, setLocalId] = useState("");
  const [started, setStarted] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<{ scenarioId: string; choiceId: string }[]>([]);
  const [showResult, setShowResult] = useState(false);

  const { data: scenarios, isLoading } = useGetScenarios({
    query: { enabled: started },
  });

  const analyzeMutation = useAnalyzeMindset();

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    if (localId.trim()) {
      setUserId(localId.trim());
      setStarted(true);
    }
  };

  const handleChoice = (scenarioId: string, choiceId: string) => {
    setAnswers((prev) => [...prev, { scenarioId, choiceId }]);
    
    if (scenarios && currentIndex < scenarios.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      submitAnswers();
    }
  };

  const submitAnswers = () => {
    if (!userId) return;
    analyzeMutation.mutate(
      { data: { userId, answers } },
      {
        onSuccess: () => {
          setShowResult(true);
        },
      }
    );
  };

  if (!started) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md"
        >
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center border border-primary/50">
              <ShieldAlert className="w-8 h-8 text-primary" />
            </div>
          </div>
          
          <h1 className="text-3xl font-bold text-center mb-2 tracking-tight">GATE_TRACKER</h1>
          <p className="text-muted-foreground text-center mb-8">
            Identify your study mindset. Enter your callsign to begin.
          </p>

          <form onSubmit={handleStart} className="space-y-4">
            <Input
              value={localId}
              onChange={(e) => setLocalId(e.target.value)}
              placeholder="Enter your name or callsign"
              className="h-12 text-lg text-center font-mono bg-card"
              required
            />
            <Button type="submit" size="lg" className="w-full h-12 text-lg font-bold tracking-wide">
              INITIATE ASSESSMENT
              <ArrowRight className="ml-2 w-5 h-5" />
            </Button>
          </form>
        </motion.div>
      </div>
    );
  }

  if (isLoading || !scenarios) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
          <p className="mt-4 text-muted-foreground font-mono uppercase tracking-widest text-sm">Loading Simulation</p>
        </div>
      </div>
    );
  }

  if (showResult && analyzeMutation.data) {
    const result = analyzeMutation.data;
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", bounce: 0.5 }}
          className="w-full max-w-lg"
        >
          <Card className="border-primary/50 bg-card/80 backdrop-blur overflow-hidden">
            <div className="bg-primary/10 p-8 text-center border-b border-primary/20">
              <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-primary/20 mb-4 shadow-[0_0_30px_hsl(var(--primary)_/_0.3)]">
                {result.mindsetType === 'disciplined' && <Target className="w-10 h-10 text-primary" />}
                {result.mindsetType === 'avoider' && <Brain className="w-10 h-10 text-primary" />}
                {result.mindsetType === 'distracted' && <Flame className="w-10 h-10 text-primary" />}
              </div>
              <h2 className="text-3xl font-bold mb-2 tracking-tight uppercase text-primary">{result.title}</h2>
              <p className="text-muted-foreground font-medium">{result.description}</p>
            </div>
            
            <CardContent className="p-6 space-y-6">
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3 border-b border-border pb-2">Analysis</h3>
                <div className="space-y-3">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Discipline</span>
                      <span className="font-mono">{result.disciplineScore}%</span>
                    </div>
                    <Progress value={result.disciplineScore} className="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Focus</span>
                      <span className="font-mono">{result.focusScore}%</span>
                    </div>
                    <Progress value={result.focusScore} className="h-1.5" />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span>Fear/Anxiety</span>
                      <span className="font-mono">{result.fearScore}%</span>
                    </div>
                    <Progress value={result.fearScore} className="h-1.5" />
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-3 border-b border-border pb-2">Strengths</h3>
                <ul className="space-y-2">
                  {result.strengths.map((s, i) => (
                    <li key={i} className="flex items-start text-sm">
                      <CheckCircle2 className="w-4 h-4 text-primary mr-2 shrink-0 mt-0.5" />
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Button 
                className="w-full h-12 text-lg font-bold tracking-wide mt-4" 
                onClick={() => setLocation("/dashboard")}
              >
                ENTER COMMAND CENTER
                <ArrowRight className="ml-2 w-5 h-5" />
              </Button>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const currentScenario = scenarios[currentIndex];
  const progress = ((currentIndex) / scenarios.length) * 100;

  return (
    <div className="min-h-screen bg-background flex flex-col p-4 md:p-8">
      <div className="w-full max-w-2xl mx-auto flex-1 flex flex-col">
        <header className="mb-8 pt-4">
          <div className="flex justify-between items-center mb-4">
            <span className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
              Scenario {currentIndex + 1} // {scenarios.length}
            </span>
            <span className="font-mono text-xs text-primary">{Math.round(progress)}% Complete</span>
          </div>
          <Progress value={progress} className="h-1" />
        </header>

        <main className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScenario.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="space-y-8"
            >
              <div>
                <h2 className="text-2xl md:text-3xl font-bold tracking-tight mb-4 leading-tight">
                  {currentScenario.situation}
                </h2>
                <p className="text-lg text-muted-foreground bg-card p-4 rounded-lg border border-border/50">
                  {currentScenario.context}
                </p>
              </div>

              <div className="grid gap-3">
                {currentScenario.choices.map((choice, i) => (
                  <motion.button
                    key={choice.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    onClick={() => handleChoice(currentScenario.id, choice.id)}
                    className="p-5 text-left rounded-xl border border-border bg-card hover:bg-secondary hover:border-primary/50 transition-all active:scale-[0.98] group flex items-center justify-between"
                  >
                    <span className="text-foreground font-medium pr-4">{choice.text}</span>
                    <ArrowRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
