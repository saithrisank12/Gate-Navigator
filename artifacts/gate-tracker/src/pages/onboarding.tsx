import { useState } from "react";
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
    query: { enabled: started, queryKey: ["getScenarios"] },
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
    // @ts-ignore - type mismatch in generated code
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
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
        {/* Animated background dots */}
        <div className="absolute inset-0 pointer-events-none">
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute w-2 h-2 rounded-full bg-primary/30"
              initial={{ 
                x: Math.random() * window.innerWidth, 
                y: Math.random() * window.innerHeight 
              }}
              animate={{
                x: Math.random() * window.innerWidth,
                y: Math.random() * window.innerHeight,
              }}
              transition={{
                duration: 10 + Math.random() * 20,
                repeat: Infinity,
                ease: "linear"
              }}
            />
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="flex justify-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/20 flex items-center justify-center border border-primary/50 shadow-[0_0_20px_hsl(var(--primary)_/_0.3)]">
              <ShieldAlert className="w-8 h-8 text-primary" />
            </div>
          </div>
          
          <motion.h1 
            className="text-5xl font-bold text-center mb-4 tracking-tight"
            variants={{
              hidden: { opacity: 0 },
              show: {
                opacity: 1,
                transition: { staggerChildren: 0.05 }
              }
            }}
            initial="hidden"
            animate="show"
          >
            {"GATE_TRACKER".split("").map((char, index) => (
              <motion.span
                key={index}
                variants={{
                  hidden: { opacity: 0, y: 20 },
                  show: { opacity: 1, y: 0 }
                }}
              >
                {char}
              </motion.span>
            ))}
          </motion.h1>
          <p className="text-muted-foreground text-center mb-10 text-lg">
            Identify your study mindset before your first session.
          </p>

          <form onSubmit={handleStart} className="space-y-6">
            <div className="relative group">
              <Input
                value={localId}
                onChange={(e) => setLocalId(e.target.value)}
                placeholder="Enter callsign"
                className="h-14 text-lg text-center font-mono bg-card/50 backdrop-blur border-border focus:border-primary focus:ring-primary focus:glow transition-all transition-shadow"
                required
                data-testid="input-callsign"
              />
            </div>
            <Button 
              type="submit" 
              size="lg" 
              className="w-full h-14 text-lg font-bold tracking-wide group relative overflow-hidden"
              data-testid="button-initiate"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000"></div>
              INITIATE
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
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin glow"></div>
          <p className="mt-4 text-primary font-mono uppercase tracking-widest text-sm">Loading Scenario...</p>
        </div>
      </div>
    );
  }

  if (showResult && analyzeMutation.data) {
    const result = analyzeMutation.data;
    
    // Determine glow color
    const glowClass = 
      result.mindsetType === 'disciplined' ? 'shadow-[0_0_100px_hsl(var(--primary)_/_0.3)]' :
      result.mindsetType === 'avoider' ? 'shadow-[0_0_100px_hsl(var(--chart-5)_/_0.3)]' :
      'shadow-[0_0_100px_hsl(var(--accent)_/_0.3)]';
      
    const colorClass = 
      result.mindsetType === 'disciplined' ? 'text-primary' :
      result.mindsetType === 'avoider' ? 'text-amber-500' :
      'text-accent';

    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[80vh] h-[80vh] rounded-full ${glowClass} opacity-20 pointer-events-none`}></div>
        
        <motion.div
          initial={{ opacity: 0, scale: 0 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: "spring", bounce: 0.6, duration: 0.8 }}
          className="w-full max-w-lg relative z-10"
        >
          <Card className="border-border bg-card/80 backdrop-blur overflow-hidden">
            <div className="p-8 text-center border-b border-border bg-secondary/30">
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.3, type: "spring", bounce: 0.5 }}
                className="inline-flex items-center justify-center w-24 h-24 rounded-full bg-background border border-border mb-4 glow"
              >
                {result.mindsetType === 'disciplined' && <Target className="w-12 h-12 text-primary" />}
                {result.mindsetType === 'avoider' && <Brain className="w-12 h-12 text-amber-500" />}
                {result.mindsetType === 'distracted' && <Flame className="w-12 h-12 text-accent" />}
              </motion.div>
              <h2 className={`text-4xl font-bold mb-2 tracking-tight uppercase ${colorClass}`}>{result.title}</h2>
              <p className="text-muted-foreground font-medium">{result.description}</p>
            </div>
            
            <CardContent className="p-8 space-y-8">
              <div className="space-y-6">
                {[
                  { label: 'Discipline', score: result.disciplineScore },
                  { label: 'Focus', score: result.focusScore },
                  { label: 'Fear/Anxiety', score: result.fearScore }
                ].map((stat, i) => (
                  <div key={stat.label}>
                    <div className="flex justify-between text-sm mb-2 font-mono uppercase">
                      <span>{stat.label}</span>
                      <span className={colorClass}>{stat.score}%</span>
                    </div>
                    <div className="h-2 bg-secondary rounded-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${stat.score}%` }}
                        transition={{ delay: 0.5 + i * 0.2, type: "spring", bounce: 0.2 }}
                        className={`h-full ${
                          result.mindsetType === 'disciplined' ? 'bg-primary' :
                          result.mindsetType === 'avoider' ? 'bg-amber-500' :
                          'bg-accent'
                        }`}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-4 border-b border-border pb-2">Strengths</h3>
                <ul className="space-y-3">
                  {result.strengths.map((s, i) => (
                    <motion.li 
                      key={i} 
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 1 + i * 0.1 }}
                      className="flex items-start text-sm"
                    >
                      <CheckCircle2 className={`w-5 h-5 mr-3 shrink-0 mt-0.5 ${colorClass}`} />
                      <span className="leading-tight">{s}</span>
                    </motion.li>
                  ))}
                </ul>
              </div>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.5 }}
              >
                <Button 
                  className="w-full h-14 text-lg font-bold tracking-wide mt-4 glow" 
                  onClick={() => setLocation("/dashboard")}
                  data-testid="button-enter-dashboard"
                >
                  ENTER COMMAND CENTER
                  <ArrowRight className="ml-2 w-6 h-6" />
                </Button>
              </motion.div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const currentScenario = scenarios[currentIndex];
  const progress = ((currentIndex) / scenarios.length) * 100;
  const letterLabels = ['A', 'B', 'C', 'D'];

  return (
    <div className="min-h-screen bg-background flex flex-col p-4 md:p-8">
      <div className="w-full max-w-4xl mx-auto flex-1 flex flex-col">
        <header className="mb-12 pt-4">
          <div className="flex justify-between items-center mb-4">
            <span className="font-mono text-sm uppercase tracking-widest text-muted-foreground">
              Mission {currentIndex + 1} / {scenarios.length}
            </span>
            <span className="font-mono text-sm text-primary font-bold">{Math.round(progress)}%</span>
          </div>
          <div className="h-1 bg-secondary rounded-full overflow-hidden">
            <motion.div 
              initial={{ width: `${((currentIndex - 1) / scenarios.length) * 100}%` }}
              animate={{ width: `${progress}%` }}
              className="h-full bg-primary"
            />
          </div>
        </header>

        <main className="flex-1 flex flex-col justify-center">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentScenario.id}
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -50 }}
              transition={{ duration: 0.4, ease: "easeInOut" }}
              className="space-y-10"
            >
              <div>
                <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6 leading-tight">
                  {currentScenario.situation.split(" ").map((word, i) => (
                    <motion.span
                      key={i}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: i * 0.05 }}
                      className="inline-block mr-2"
                    >
                      {word}
                    </motion.span>
                  ))}
                </h2>
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="text-lg md:text-xl text-muted-foreground bg-card/40 backdrop-blur p-6 rounded-xl border border-border/50"
                >
                  {currentScenario.context}
                </motion.div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {currentScenario.choices.map((choice, i) => (
                  <motion.button
                    key={choice.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.6 + i * 0.1 }}
                    onClick={() => handleChoice(currentScenario.id, choice.id)}
                    className="p-6 text-left rounded-xl border border-border bg-card/50 hover:bg-card hover:border-primary/50 transition-all duration-200 active:scale-[0.98] hover:scale-[1.02] group flex items-start gap-4 hover:shadow-[0_0_15px_hsl(var(--primary)_/_0.2)]"
                    data-testid={`choice-${choice.id}`}
                  >
                    <div className="w-8 h-8 shrink-0 rounded bg-secondary text-muted-foreground group-hover:bg-primary group-hover:text-primary-foreground font-mono font-bold flex items-center justify-center transition-colors">
                      {letterLabels[i]}
                    </div>
                    <span className="text-foreground text-lg leading-snug">{choice.text}</span>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </main>
        
        <div className="flex justify-center gap-2 mt-8 pb-4">
          {scenarios.map((_, i) => (
            <div 
              key={i} 
              className={`w-2 h-2 rounded-full transition-colors ${i === currentIndex ? 'bg-primary glow' : i < currentIndex ? 'bg-primary/40' : 'bg-secondary'}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}