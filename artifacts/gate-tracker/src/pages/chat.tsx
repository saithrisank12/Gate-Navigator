import { useState, useRef, useEffect } from "react";
import { useUser } from "@/lib/store";
import { useGetChatMessages, useSendChatMessage, getGetChatMessagesQueryKey, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, User, Bot, Loader2, MessageSquare, Terminal } from "lucide-react";
import { format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

export default function Chat() {
  const { userId } = useUser();
  const queryClient = useQueryClient();
  const [content, setContent] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  const { data: messages, isLoading } = useGetChatMessages(
    { userId: userId! },
    { query: { enabled: !!userId, queryKey: getGetChatMessagesQueryKey({ userId: userId! }) } }
  );

  const sendMessageMutation = useSendChatMessage({
    mutation: {
      onSuccess: (data) => {
        setContent("");
        queryClient.invalidateQueries({ queryKey: getGetChatMessagesQueryKey({ userId: userId! }) });
        if (data.planUpdated) {
          queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey({ userId: userId! }) });
        }
      }
    }
  });

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sendMessageMutation.isPending]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim() || !userId) return;
    sendMessageMutation.mutate({ data: { userId, content: content.trim() } });
  };

  if (isLoading) {
    return (
      <div className="h-screen p-6 flex flex-col max-w-4xl mx-auto">
        <Skeleton className="h-10 w-48 mb-8" />
        <div className="flex-1 space-y-6">
          <Skeleton className="h-20 w-2/3 rounded-2xl rounded-tl-none" />
          <Skeleton className="h-20 w-2/3 rounded-2xl rounded-tr-none ml-auto" />
          <Skeleton className="h-32 w-3/4 rounded-2xl rounded-tl-none" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col max-w-5xl mx-auto relative overflow-hidden bg-background">
      <header className="p-6 border-b border-border/50 bg-background/80 backdrop-blur shrink-0 z-10 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center border border-primary/20 glow">
            <Bot className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tactical AI Coach</h1>
            <p className="text-xs text-muted-foreground font-mono uppercase tracking-widest mt-1 flex items-center">
              <span className="w-2 h-2 rounded-full bg-green-500 mr-2 animate-pulse"></span>
              Online & Ready
            </p>
          </div>
        </div>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 scroll-smooth pb-32"
      >
        {(!messages || messages.length === 0) ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground">
            <Terminal className="w-16 h-16 opacity-20 mb-6" />
            <p className="max-w-md text-lg font-medium text-foreground">
              Comm channel open. How is your preparation holding up? Do we need to adjust the plan?
            </p>
          </div>
        ) : (
          <AnimatePresence initial={false}>
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <motion.div 
                  key={msg.id}
                  initial={{ opacity: 0, y: 20, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 300, damping: 25 }}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[85%] md:max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-end gap-3`}>
                    <div className={`shrink-0 w-10 h-10 rounded-xl flex items-center justify-center ${isUser ? 'bg-accent/20 text-accent border border-accent/30 shadow-[0_0_15px_hsl(var(--accent)_/_0.2)]' : 'bg-primary/20 text-primary border border-primary/30 glow'}`}>
                      {isUser ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
                    </div>
                    <div className={`relative px-5 py-4 text-[15px] rounded-2xl ${
                      isUser 
                        ? 'bg-accent/10 text-foreground border border-accent/20 rounded-br-sm' 
                        : 'bg-card border border-border/50 rounded-bl-sm shadow-md'
                    }`}>
                      <div className="prose prose-sm dark:prose-invert max-w-none text-foreground/90">
                        {msg.content}
                      </div>
                      <span className={`text-[10px] mt-3 block font-mono ${isUser ? 'text-accent opacity-70 text-right' : 'text-muted-foreground'}`}>
                        {format(new Date(msg.timestamp), 'HH:mm')}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
            
            {sendMessageMutation.isPending && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex justify-start"
              >
                <div className="flex gap-3 items-end">
                  <div className="shrink-0 w-10 h-10 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center glow">
                    <Bot className="w-5 h-5 text-primary" />
                  </div>
                  <div className="bg-card px-5 py-4 rounded-2xl rounded-bl-sm border border-border/50 flex gap-1.5 h-[52px] items-center shadow-md">
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        )}
      </div>

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-12 pb-6">
        <form 
          onSubmit={handleSubmit}
          className="relative max-w-4xl mx-auto flex items-end gap-2 bg-card/80 backdrop-blur-md p-2 rounded-2xl border border-border/50 shadow-2xl focus-within:border-primary/50 focus-within:ring-1 focus-within:ring-primary/50 transition-all"
        >
          <Input
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Send transmission to guide..."
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 shadow-none px-4 h-12 text-[15px]"
            disabled={sendMessageMutation.isPending}
            autoFocus
          />
          <Button 
            type="submit" 
            size="icon"
            disabled={!content.trim() || sendMessageMutation.isPending}
            className="shrink-0 rounded-xl h-12 w-12 bg-primary/20 text-primary hover:bg-primary hover:text-primary-foreground border border-primary/50 transition-all"
          >
            {sendMessageMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </Button>
        </form>
      </div>
    </div>
  );
}