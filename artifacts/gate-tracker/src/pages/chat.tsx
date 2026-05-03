import React, { useState, useRef, useEffect } from "react";
import { useUser } from "@/lib/store";
import { useGetChatMessages, useSendChatMessage, getGetChatMessagesQueryKey, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Send, ShieldAlert, User, Bot, Loader2 } from "lucide-react";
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
      <div className="h-[calc(100vh-theme(spacing.16))] md:h-full p-4 flex flex-col max-w-4xl mx-auto">
        <Skeleton className="h-10 w-48 mb-6" />
        <div className="flex-1 space-y-4">
          <Skeleton className="h-20 w-2/3 rounded-xl rounded-tl-none" />
          <Skeleton className="h-20 w-2/3 rounded-xl rounded-tr-none ml-auto" />
          <Skeleton className="h-32 w-3/4 rounded-xl rounded-tl-none" />
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-theme(spacing.16))] md:h-screen flex flex-col max-w-4xl mx-auto relative">
      <header className="p-4 md:p-6 border-b border-border/50 bg-background/80 backdrop-blur shrink-0 z-10">
        <h1 className="text-2xl font-bold tracking-tight flex items-center">
          <Bot className="w-6 h-6 mr-2 text-primary" />
          Tactical AI Coach
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Discuss strategy, refine your schedule, or clarify concepts.
        </p>
      </header>

      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-4 md:p-6 space-y-6 scroll-smooth pb-32"
      >
        {(!messages || messages.length === 0) ? (
          <div className="h-full flex flex-col items-center justify-center text-center text-muted-foreground">
            <ShieldAlert className="w-16 h-16 text-muted-foreground/30 mb-4" />
            <p className="max-w-sm">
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
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div className={`flex max-w-[85%] md:max-w-[75%] ${isUser ? 'flex-row-reverse' : 'flex-row'} items-end gap-2`}>
                    <div className={`shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isUser ? 'bg-primary/20 text-primary' : 'bg-secondary text-foreground'}`}>
                      {isUser ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4 text-primary" />}
                    </div>
                    <div className={`relative px-4 py-3 text-sm md:text-base rounded-2xl ${
                      isUser 
                        ? 'bg-primary text-primary-foreground rounded-br-sm' 
                        : 'bg-secondary/80 text-foreground rounded-bl-sm border border-border/50'
                    }`}>
                      <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      <span className={`text-[10px] mt-2 block font-mono ${isUser ? 'text-primary-foreground/70 text-right' : 'text-muted-foreground'}`}>
                        {format(new Date(msg.timestamp), 'HH:mm')}
                      </span>
                    </div>
                  </div>
                </motion.div>
              );
            })}
            
            {sendMessageMutation.isPending && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex justify-start"
              >
                <div className="flex gap-2 items-end">
                  <div className="shrink-0 w-8 h-8 rounded-full bg-secondary flex items-center justify-center">
                    <Bot className="w-4 h-4 text-primary" />
                  </div>
                  <div className="bg-secondary/50 px-4 py-4 rounded-2xl rounded-bl-sm border border-border/50 flex gap-1">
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

      <div className="absolute bottom-0 left-0 right-0 p-4 bg-gradient-to-t from-background via-background to-transparent pt-12">
        <form 
          onSubmit={handleSubmit}
          className="relative max-w-4xl mx-auto flex items-end gap-2 bg-card p-2 rounded-xl border border-border/50 shadow-xl"
        >
          <Input
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Send a transmission..."
            className="flex-1 bg-transparent border-0 focus-visible:ring-0 shadow-none px-4"
            disabled={sendMessageMutation.isPending}
            autoFocus
          />
          <Button 
            type="submit" 
            size="icon"
            disabled={!content.trim() || sendMessageMutation.isPending}
            className="shrink-0 rounded-lg h-10 w-10"
          >
            {sendMessageMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
          </Button>
        </form>
      </div>
    </div>
  );
}