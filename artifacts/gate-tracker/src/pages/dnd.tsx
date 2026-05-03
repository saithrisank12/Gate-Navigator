import React from "react";
import { Link } from "wouter";
import { useGetDndTopics } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Moon, Clock, Play } from "lucide-react";

export default function Dnd() {
  const { data: topics, isLoading } = useGetDndTopics({ query: { queryKey: ["getDndTopics"] } });

  return (
    <div className="p-6 md:p-8 max-w-7xl mx-auto space-y-8">
      <header className="flex flex-col items-center justify-center text-center space-y-4 py-12 mb-8">
        <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center border border-accent/20 shadow-[0_0_30px_hsl(var(--accent)_/_0.2)]">
          <Moon className="w-10 h-10 text-accent" />
        </div>
        <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Deep Focus Zone</h1>
        <p className="text-lg text-muted-foreground max-w-2xl">
          No distractions. Just you, the concept, and your guide. Choose a mission to begin.
        </p>
      </header>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-48 rounded-xl" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {topics?.map((topic) => (
            <Link key={topic.id} href={`/dnd/${topic.id}`}>
              <Card className="group h-full bg-card/40 backdrop-blur border-border/50 hover:border-accent/50 hover:bg-card transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_20px_hsl(var(--accent)_/_0.2)] cursor-pointer overflow-hidden relative">
                <div className="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
                <CardContent className="p-6 h-full flex flex-col relative z-10">
                  <div className="flex justify-between items-start mb-4">
                    <Badge variant="outline" className="bg-secondary/50 text-muted-foreground border-border/50">
                      {topic.subject}
                    </Badge>
                    <Badge 
                      variant="outline" 
                      className={
                        topic.difficulty === 'easy' ? 'bg-green-500/10 text-green-500 border-green-500/20' :
                        topic.difficulty === 'medium' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                        'bg-red-500/10 text-red-500 border-red-500/20'
                      }
                    >
                      {topic.difficulty}
                    </Badge>
                  </div>
                  
                  <h3 className="text-xl font-bold mb-2 group-hover:text-accent transition-colors">{topic.title}</h3>
                  
                  <div className="mt-auto pt-4 flex items-center justify-between text-sm text-muted-foreground font-mono">
                    <span className="flex items-center"><Clock className="w-4 h-4 mr-2" /> {topic.estimatedMinutes}m</span>
                    <span className="flex items-center text-accent opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 transition-all font-bold tracking-widest uppercase">
                      START <Play className="w-4 h-4 ml-1" />
                    </span>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
