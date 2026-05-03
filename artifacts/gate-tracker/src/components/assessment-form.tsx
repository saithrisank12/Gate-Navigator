import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Send, CheckCircle2 } from "lucide-react";
import { motion } from "framer-motion";

interface AssessmentQuestion {
  id: string;
  number: number;
  title: string;
  type: "short" | "long";
}

interface AssessmentFormProps {
  questions: AssessmentQuestion[];
  onSubmit: (answers: Record<string, string>) => void;
  isLoading?: boolean;
}

export function AssessmentForm({ questions, onSubmit, isLoading = false }: AssessmentFormProps) {
  const [answers, setAnswers] = useState<Record<string, string>>(
    Object.fromEntries(questions.map((q) => [q.id, ""]))
  );

  const handleChange = (qId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [qId]: value }));
  };

  const allAnswered = questions.every((q) => answers[q.id]?.trim().length > 0);

  const handleSubmit = () => {
    if (allAnswered) {
      onSubmit(answers);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-secondary/30 border border-primary/20 rounded-xl p-5 space-y-4 my-4"
    >
      <div className="flex items-center gap-2 text-sm font-mono uppercase text-primary">
        <CheckCircle2 className="w-4 h-4" />
        <span>Assessment</span>
      </div>

      <div className="space-y-4">
        {questions.map((q, idx) => (
          <div key={q.id} className="space-y-2">
            <label className="text-sm font-semibold flex items-start gap-2">
              <span className="text-primary font-mono shrink-0 mt-0.5">{q.number}.</span>
              <span className="leading-relaxed">{q.title}</span>
            </label>
            {q.type === "short" ? (
              <Input
                type="text"
                placeholder="Your answer (1-2 lines)..."
                value={answers[q.id]}
                onChange={(e) => handleChange(q.id, e.target.value)}
                className="bg-background/60 border-border/50 text-sm"
                disabled={isLoading}
              />
            ) : (
              <Textarea
                placeholder="Your detailed answer..."
                value={answers[q.id]}
                onChange={(e) => handleChange(q.id, e.target.value)}
                className="bg-background/60 border-border/50 text-sm resize-none h-20"
                disabled={isLoading}
              />
            )}
          </div>
        ))}
      </div>

      <div className="flex gap-2 pt-3 border-t border-border/30">
        <Button
          onClick={handleSubmit}
          disabled={!allAnswered || isLoading}
          size="sm"
          className="ml-auto font-bold tracking-widest uppercase glow"
        >
          {isLoading ? (
            <>Loading...</>
          ) : (
            <>
              <Send className="w-3.5 h-3.5 mr-2" />
              Submit Assessment
            </>
          )}
        </Button>
      </div>
    </motion.div>
  );
}
