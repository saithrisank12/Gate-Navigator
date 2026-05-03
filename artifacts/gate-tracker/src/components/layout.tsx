import React from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, BookOpen, MessageSquare, LogOut, ShieldAlert, Map, Moon, BarChart2 } from "lucide-react";
import { useUser } from "@/lib/store";
import { Button } from "@/components/ui/button";

export function Layout({ children }: { children: React.ReactNode }) {
  const [location, setLocation] = useLocation();
  const { userId, clearUserId } = useUser();

  const handleReset = () => {
    clearUserId();
    setLocation("/");
  };

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/roadmap", label: "Roadmap", icon: Map },
    { href: "/dnd", label: "DND Zone", icon: Moon },
    { href: "/tracker", label: "Tracker", icon: BarChart2 },
    { href: "/chat", label: "Coach", icon: MessageSquare },
  ];

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      {/* Sidebar - Desktop */}
      <aside className="border-r border-border bg-card/80 backdrop-blur hidden md:flex flex-col w-16 hover:w-56 transition-all duration-300 group z-50 overflow-hidden">
        <div className="h-16 flex items-center px-4 border-b border-border shrink-0">
          <ShieldAlert className="w-8 h-8 text-primary shrink-0" />
          <span className="font-bold text-lg tracking-tight ml-4 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">GATE_TRACKER</span>
        </div>
        
        <nav className="flex-1 py-6 px-2 space-y-2">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href === "/dnd" && location.startsWith("/dnd"));
            return (
              <Link key={item.href} href={item.href} className={`flex items-center px-3 py-3 rounded-lg transition-all relative ${isActive ? 'bg-primary/10 text-primary font-medium glow' : 'text-muted-foreground hover:text-foreground hover:bg-secondary'}`}>
                {isActive && <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary rounded-full shadow-[0_0_10px_hsl(var(--primary))]"></div>}
                <item.icon className={`w-6 h-6 shrink-0 ${isActive ? 'text-primary' : 'text-muted-foreground'}`} />
                <span className="ml-4 opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border mt-auto flex flex-col gap-2">
          <div className="flex items-center px-2 py-2">
            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center shrink-0 border border-accent/50">
              <span className="text-xs font-mono font-bold text-accent">{userId?.substring(0,2).toUpperCase()}</span>
            </div>
            <span className="ml-4 text-sm font-mono text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap truncate">{userId}</span>
          </div>
          <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground hover:text-destructive hover:bg-destructive/10 px-3 opacity-0 group-hover:opacity-100 transition-opacity" onClick={handleReset}>
            <LogOut className="w-5 h-5 shrink-0 mr-3" />
            <span className="whitespace-nowrap">Reset & Exit</span>
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto relative pb-16 md:pb-0">
        {children}
      </main>

      {/* Bottom Nav - Mobile */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border flex items-center justify-around p-2 z-50">
        {navItems.map((item) => {
          const isActive = location === item.href || (item.href === "/dnd" && location.startsWith("/dnd"));
          return (
            <Link key={item.href} href={item.href} className={`flex flex-col items-center justify-center p-2 rounded-lg ${isActive ? 'text-primary' : 'text-muted-foreground'}`}>
              <item.icon className="w-6 h-6 mb-1" />
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
