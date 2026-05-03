import React from "react";
import { Switch, Route, Router as WouterRouter, useLocation } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import { useUser } from "@/lib/store";
import { Layout } from "@/components/layout";

// Pages
import Onboarding from "@/pages/onboarding";
import Dashboard from "@/pages/dashboard";
import Tracker from "@/pages/tracker";
import Chat from "@/pages/chat";
import Roadmap from "@/pages/roadmap";
import Dnd from "@/pages/dnd";
import DndSession from "@/pages/dnd-session";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component, ...rest }: any) {
  const { userId } = useUser();
  const [, setLocation] = useLocation();

  React.useEffect(() => {
    if (!userId) {
      setLocation("/");
    }
  }, [userId, setLocation]);

  if (!userId) return null;

  // DndSession has its own full screen layout
  if (Component === DndSession) {
    return <Component {...rest} />;
  }

  return (
    <Layout>
      <Component {...rest} />
    </Layout>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/" component={Onboarding} />
      <Route path="/dashboard">
        {() => <ProtectedRoute component={Dashboard} />}
      </Route>
      <Route path="/tracker">
        {() => <ProtectedRoute component={Tracker} />}
      </Route>
      <Route path="/chat">
        {() => <ProtectedRoute component={Chat} />}
      </Route>
      <Route path="/roadmap">
        {() => <ProtectedRoute component={Roadmap} />}
      </Route>
      <Route path="/dnd">
        {() => <ProtectedRoute component={Dnd} />}
      </Route>
      <Route path="/dnd/:topicId">
        {() => <ProtectedRoute component={DndSession} />}
      </Route>
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <Router />
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
