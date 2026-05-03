import { useState } from "react";
import { Link } from "wouter";
import { useGetRoadmap } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Map, ChevronDown, Clock, ChevronRight } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function Roadmap() {
  const { data: roadmap, isLoading } = useGetRoadmap({ query: { queryKey: ["getRoadmap"] } });
  const [expandedSubjectId, setExpandedSubjectId] = useState<string | null>(null);

  const toggleSubject = (id: string) => {
    setExpandedSubjectId(prev => prev === id ? null : id);
  };

  if (isLoading) {
    return (
      <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
        <Skeleton className="h-12 w-64 mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {[1, 2, 3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}
          </div>
          <div className="lg:col-span-1">
            <Skeleton className="h-64 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  if (!roadmap) return null;

  return (
    <div className="p-6 md:p-8 max-w-[1400px] mx-auto space-y-8">
      <header className="flex items-center gap-4">
        <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 glow">
          <Map className="w-6 h-6 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Mastery Roadmap</h1>
          <p className="text-muted-foreground">Strategic path for GATE CSE.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        
        {/* Timeline */}
        <div className="lg:col-span-2 space-y-4">
          {roadmap.map((subject, index) => {
            const isExpanded = expandedSubjectId === subject.id;
            
            return (
              <Card key={subject.id} className={`bg-card/40 backdrop-blur transition-colors border ${isExpanded ? 'border-primary/50 shadow-[0_0_15px_hsl(var(--primary)_/_0.1)]' : 'border-border/50 hover:border-border'}`}>
                <button 
                  onClick={() => toggleSubject(subject.id)}
                  className="w-full p-5 flex items-center justify-between"
                  data-testid={`subject-${subject.id}`}
                >
                  <div className="flex items-center gap-4">
                    <div 
                      className="w-4 h-4 rounded-full" 
                      style={{ backgroundColor: subject.color, boxShadow: `0 0 10px ${subject.color}` }}
                    />
                    <div className="text-left">
                      <h3 className="text-lg font-bold">{subject.name}</h3>
                      <p className="text-xs text-muted-foreground font-mono">{subject.totalWeightage}% of GATE</p>
                    </div>
                  </div>
                  <ChevronDown className={`w-5 h-5 text-muted-foreground transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <CardContent className="pt-0 pb-5 pl-14 pr-5 relative">
                        {/* Vertical line connecting topics */}
                        <div className="absolute left-[31px] top-0 bottom-8 w-px bg-border/50" />
                        
                        <div className="space-y-6 pt-4">
                          {subject.topics.map((topic, i) => (
                            <div key={topic.id} className="relative">
                              {/* Timeline dot */}
                              <div className="absolute -left-[32px] top-2 w-2 h-2 rounded-full bg-secondary border border-border z-10" />
                              
                              <div className="bg-secondary/30 rounded-lg p-4 border border-border/30 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-secondary/50 transition-colors">
                                <div>
                                  <div className="flex items-center gap-2 mb-1">
                                    <h4 className="font-bold text-sm">{topic.title}</h4>
                                    <Badge 
                                      variant="outline" 
                                      className={
                                        topic.difficulty === 'easy' ? 'bg-green-500/10 text-green-500 border-green-500/20 text-[10px]' :
                                        topic.difficulty === 'medium' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20 text-[10px]' :
                                        'bg-red-500/10 text-red-500 border-red-500/20 text-[10px]'
                                      }
                                    >
                                      {topic.difficulty}
                                    </Badge>
                                  </div>
                                  <div className="flex items-center gap-4 text-xs font-mono text-muted-foreground">
                                    <span className="flex items-center"><Clock className="w-3 h-3 mr-1" /> {topic.estimatedHours}h</span>
                                    <span>{topic.weightage}% weight</span>
                                  </div>
                                </div>

                                <Link href={`/dnd/${topic.id}`} className="shrink-0">
                                  <Button size="sm" variant="outline" className="w-full md:w-auto text-xs font-bold tracking-wide uppercase hover:bg-primary/20 hover:text-primary hover:border-primary/50 group">
                                    Start DND 
                                    <ChevronRight className="w-3 h-3 ml-1 group-hover:translate-x-1 transition-transform" />
                                  </Button>
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </motion.div>
                  )}
                </AnimatePresence>
              </Card>
            );
          })}
        </div>

        {/* Sidebar Stats */}
        <div className="lg:col-span-1 sticky top-8">
          <Card className="bg-card/40 backdrop-blur border-border/50">
            <CardContent className="p-6">
              <h3 className="text-sm font-bold uppercase tracking-wider text-muted-foreground mb-6">Weightage Distribution</h3>
              
              {/* Horizontal stacked bar */}
              <div className="h-4 rounded-full flex overflow-hidden mb-6">
                {roadmap.map((subject) => (
                  <div 
                    key={subject.id} 
                    style={{ width: `${subject.totalWeightage}%`, backgroundColor: subject.color }} 
                    className="h-full border-r border-background last:border-0"
                    title={`${subject.name}: ${subject.totalWeightage}%`}
                  />
                ))}
              </div>

              {/* Legend */}
              <div className="space-y-3">
                {roadmap.map((subject) => (
                  <div key={subject.id} className="flex items-center justify-between text-sm">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-sm" style={{ backgroundColor: subject.color }} />
                      <span className="font-medium text-foreground">{subject.name}</span>
                    </div>
                    <span className="font-mono text-muted-foreground">{subject.totalWeightage}%</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

      </div>
    </div>
  );
}