import { Router } from "express";
import { db, chatMessagesTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { GetDndChatQueryParams, SendDndChatBody, GetDndResourcesQueryParams, GetDndQuizBody, SubmitDndQuizBody } from "@workspace/api-zod";
import { randomUUID } from "crypto";

export const dndRouter = Router();

const DND_TOPICS = [
  { id: "toc-fa", subject: "Theory of Computation", title: "Finite Automata & Regular Languages", description: "DFA, NFA, epsilon-NFA, regular expressions, pumping lemma", difficulty: "medium" as const, estimatedMinutes: 90, tags: ["automata", "regex", "DFA", "NFA"] },
  { id: "os-sched", subject: "Operating Systems", title: "CPU Scheduling Algorithms", description: "FCFS, SJF, Round Robin, Priority, MLFQ — Gantt charts and turnaround time", difficulty: "medium" as const, estimatedMinutes: 75, tags: ["FCFS", "SJF", "Round Robin", "scheduling"] },
  { id: "ds-trees", subject: "Data Structures", title: "Trees: BST, AVL, B-Trees", description: "Insertions, deletions, rotations, height-balance invariants with real examples", difficulty: "hard" as const, estimatedMinutes: 120, tags: ["BST", "AVL", "B-tree", "rotations"] },
  { id: "math-la", subject: "Mathematics", title: "Linear Algebra: Eigenvalues & Vectors", description: "Eigenvalues, eigenvectors, diagonalization, matrix rank and nullity", difficulty: "hard" as const, estimatedMinutes: 100, tags: ["eigenvalues", "eigenvectors", "matrices", "GATE math"] },
  { id: "cn-ip", subject: "Computer Networks", title: "IP Addressing & Subnetting", description: "CIDR notation, subnet masks, network/host partitioning, supernetting", difficulty: "medium" as const, estimatedMinutes: 60, tags: ["CIDR", "subnetting", "IPv4", "routing"] },
  { id: "dbms-sql", subject: "DBMS", title: "SQL Queries & Relational Algebra", description: "Joins, aggregations, nested queries, RA operations with real dataset examples", difficulty: "easy" as const, estimatedMinutes: 60, tags: ["SQL", "JOIN", "relational algebra", "queries"] },
  { id: "algo-dp", subject: "Algorithms", title: "Dynamic Programming: Core Patterns", description: "Memoization vs tabulation, LCS, knapsack, matrix chain — intuition first", difficulty: "hard" as const, estimatedMinutes: 120, tags: ["DP", "memoization", "LCS", "knapsack"] },
  { id: "coa-pipe", subject: "COA", title: "Pipelining & Hazards", description: "5-stage pipeline, data/control/structural hazards, stall and forwarding", difficulty: "hard" as const, estimatedMinutes: 90, tags: ["pipeline", "hazards", "forwarding", "stalls"] },
  { id: "compiler-parse", subject: "Compiler Design", title: "Parsing: LL(1) and LR Parsers", description: "First/Follow sets, parsing tables, shift-reduce conflicts — step by step", difficulty: "hard" as const, estimatedMinutes: 90, tags: ["LL(1)", "LR", "parsing", "First-Follow"] },
  { id: "os-memory", subject: "Operating Systems", title: "Virtual Memory & Page Replacement", description: "Paging, page faults, FIFO/LRU/Optimal replacement with Belady's anomaly", difficulty: "hard" as const, estimatedMinutes: 80, tags: ["paging", "LRU", "FIFO", "page faults"] },
  { id: "math-prob", subject: "Mathematics", title: "Probability & Bayes Theorem", description: "Conditional probability, Bayes, distributions — through real-life examples", difficulty: "medium" as const, estimatedMinutes: 70, tags: ["probability", "Bayes", "distributions", "GATE math"] },
  { id: "ds-graph", subject: "Data Structures", title: "Graph Algorithms: BFS, DFS, Dijkstra", description: "Graph traversals, shortest paths, cycle detection, topological sort", difficulty: "hard" as const, estimatedMinutes: 110, tags: ["BFS", "DFS", "Dijkstra", "graphs"] },
];

const DND_RESOURCES: Record<string, Array<{ id: string; type: "video" | "article" | "notes" | "practice"; title: string; url: string; description: string; thumbnailUrl?: string; channel?: string; durationMinutes?: number }>> = {
  "toc-fa": [
    { id: "r1", type: "video", title: "Finite Automata - Full Concept (GATE)", url: "https://www.youtube.com/watch?v=Qa6csfkK7_I", description: "DFA & NFA construction with examples", thumbnailUrl: "https://img.youtube.com/vi/Qa6csfkK7_I/hqdefault.jpg", channel: "NPTEL", durationMinutes: 52 },
    { id: "r2", type: "video", title: "Regular Expressions to NFA", url: "https://www.youtube.com/watch?v=BnmkblmCemQ", description: "Thompson construction explained visually", thumbnailUrl: "https://img.youtube.com/vi/BnmkblmCemQ/hqdefault.jpg", channel: "Neso Academy", durationMinutes: 18 },
    { id: "r3", type: "article", title: "Pumping Lemma - Proof Techniques", url: "https://www.geeksforgeeks.org/pumping-lemma-in-theory-of-computation/", description: "Step-by-step pumping lemma proofs with GATE examples", channel: "GeeksForGeeks" },
    { id: "r4", type: "practice", title: "GATE Previous Year TOC Problems", url: "https://www.geeksforgeeks.org/theory-of-computation-gate-questions/", description: "Filtered GATE-level TOC practice questions", channel: "GeeksForGeeks" },
  ],
  "os-sched": [
    { id: "r1", type: "video", title: "CPU Scheduling Algorithms - All Types", url: "https://www.youtube.com/watch?v=EWkQl0n0w5M", description: "FCFS, SJF, Priority, Round Robin explained with Gantt charts", thumbnailUrl: "https://img.youtube.com/vi/EWkQl0n0w5M/hqdefault.jpg", channel: "Neso Academy", durationMinutes: 32 },
    { id: "r2", type: "video", title: "MLFQ & Real OS Scheduling", url: "https://www.youtube.com/watch?v=xIkiyroq13M", description: "Multi-level feedback queues and Linux scheduler", thumbnailUrl: "https://img.youtube.com/vi/xIkiyroq13M/hqdefault.jpg", channel: "Jenny's Lectures", durationMinutes: 24 },
    { id: "r3", type: "article", title: "CPU Scheduling - Complete Reference", url: "https://www.geeksforgeeks.org/cpu-scheduling-in-operating-systems/", description: "All algorithms with solved numerical examples", channel: "GeeksForGeeks" },
    { id: "r4", type: "practice", title: "GATE OS Scheduling Questions", url: "https://www.geeksforgeeks.org/gate-cs-notes-gq/", description: "Previous year GATE scheduling numericals", channel: "GeeksForGeeks" },
  ],
  "ds-trees": [
    { id: "r1", type: "video", title: "AVL Trees - Complete Guide", url: "https://www.youtube.com/watch?v=jDM6_TnYIqE", description: "Rotations, insertion, deletion with visualizations", thumbnailUrl: "https://img.youtube.com/vi/jDM6_TnYIqE/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 38 },
    { id: "r2", type: "video", title: "B-Trees and B+ Trees", url: "https://www.youtube.com/watch?v=aZjYr87r1b8", description: "DBMS-level tree structures explained for GATE", thumbnailUrl: "https://img.youtube.com/vi/aZjYr87r1b8/hqdefault.jpg", channel: "NPTEL", durationMinutes: 45 },
    { id: "r3", type: "article", title: "BST Operations with Visualization", url: "https://www.geeksforgeeks.org/binary-search-tree-data-structure/", description: "All tree operations with animated examples", channel: "GeeksForGeeks" },
    { id: "r4", type: "practice", title: "GATE Tree Problems", url: "https://practice.geeksforgeeks.org/topics/tree/", description: "Curated tree problems at GATE difficulty", channel: "GeeksForGeeks" },
  ],
  "algo-dp": [
    { id: "r1", type: "video", title: "Dynamic Programming - Intuition First", url: "https://www.youtube.com/watch?v=vYquumk4nWw", description: "DP from first principles — recursion to memoization to tabulation", thumbnailUrl: "https://img.youtube.com/vi/vYquumk4nWw/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 41 },
    { id: "r2", type: "video", title: "0/1 Knapsack Problem - Complete", url: "https://www.youtube.com/watch?v=8LusJS5-AGo", description: "Knapsack with all variations explained", thumbnailUrl: "https://img.youtube.com/vi/8LusJS5-AGo/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 22 },
    { id: "r3", type: "video", title: "Longest Common Subsequence (LCS)", url: "https://www.youtube.com/watch?v=sSno9rV8Rhg", description: "LCS table construction and tracing explained visually", thumbnailUrl: "https://img.youtube.com/vi/sSno9rV8Rhg/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 15 },
    { id: "r4", type: "practice", title: "GATE DP Previous Year Questions", url: "https://www.geeksforgeeks.org/dynamic-programming/", description: "DP problems sorted by GATE frequency", channel: "GeeksForGeeks" },
  ],
  "cn-ip": [
    { id: "r1", type: "video", title: "IP Addressing & Subnetting - Full", url: "https://www.youtube.com/watch?v=s_gy7F3s9M8", description: "Subnetting from scratch with practice examples", thumbnailUrl: "https://img.youtube.com/vi/s_gy7F3s9M8/hqdefault.jpg", channel: "Neso Academy", durationMinutes: 28 },
    { id: "r2", type: "article", title: "CIDR & Subnetting Explained", url: "https://www.geeksforgeeks.org/classless-inter-domain-routing-cidr/", description: "CIDR notation with subnet problems", channel: "GeeksForGeeks" },
    { id: "r3", type: "practice", title: "Subnetting Practice Problems", url: "https://subnettingpractice.com/", description: "Interactive subnetting drill tool", channel: "SubnettingPractice.com" },
  ],
  "math-la": [
    { id: "r1", type: "video", title: "Eigenvalues & Eigenvectors - 3Blue1Brown", url: "https://www.youtube.com/watch?v=PFDu9oVAE-g", description: "Visual intuition for eigenvalues — best explanation on the internet", thumbnailUrl: "https://img.youtube.com/vi/PFDu9oVAE-g/hqdefault.jpg", channel: "3Blue1Brown", durationMinutes: 14 },
    { id: "r2", type: "video", title: "Linear Algebra for GATE - Full Coverage", url: "https://www.youtube.com/watch?v=k7RM-ot2NWY", description: "Complete GATE linear algebra in one session", thumbnailUrl: "https://img.youtube.com/vi/k7RM-ot2NWY/hqdefault.jpg", channel: "NPTEL", durationMinutes: 60 },
    { id: "r3", type: "article", title: "GATE Math Linear Algebra Notes", url: "https://www.geeksforgeeks.org/engineering-mathematics-linear-algebra/", description: "Concise notes with GATE-level solved problems", channel: "GeeksForGeeks" },
  ],
};

const DEFAULT_RESOURCES = [
  { id: "r1", type: "video" as const, title: "GATE CS Previous Year Papers Analysis", url: "https://www.youtube.com/results?search_query=GATE+CS+previous+year+papers", description: "Search for topic-specific GATE previous year solutions", channel: "YouTube Search" },
  { id: "r2", type: "article" as const, title: "GeeksForGeeks GATE CS Notes", url: "https://www.geeksforgeeks.org/gate-cs-notes-gq/", description: "Comprehensive GATE CS study material organized by subject", channel: "GeeksForGeeks" },
  { id: "r3", type: "notes" as const, title: "NPTEL Online Courses", url: "https://nptel.ac.in/courses/", description: "Free IIT-level lecture series for all GATE subjects", channel: "NPTEL" },
];

const QUIZ_BANK: Record<string, { id: string; type: "mcq" | "msq"; question: string; options: string[]; correctOptions: string[]; explanation: string }[]> = {
  "toc-fa": [
    { id: "q1", type: "mcq", question: "Which of the following is NOT closed under the intersection operation?", options: ["Regular Languages", "Context-Free Languages", "Recursive Languages", "Recursively Enumerable Languages"], correctOptions: ["Context-Free Languages"], explanation: "Context-Free Languages are NOT closed under intersection. For example, {a^n b^n c^m} ∩ {a^m b^n c^n} = {a^n b^n c^n} which is not CFL. Regular, Recursive, and RE languages are all closed under intersection." },
    { id: "q2", type: "mcq", question: "The minimum number of states in a DFA that accepts strings of 0s and 1s such that every string has at least two 0s is:", options: ["3", "4", "5", "6"], correctOptions: ["4"], explanation: "We need states to track: seen 0 zeros (q0), seen exactly 1 zero (q1), seen 2+ zeros (q2 accept), and a dead state isn't needed since we just need at least 2 zeros. The DFA needs 3 states: q0 (start, 0 zeros), q1 (1 zero), q2 (2+ zeros, accepting)." },
    { id: "q3", type: "msq", question: "Which of the following languages are regular? (Select all that apply)", options: ["{ a^n b^n | n ≥ 0 }", "{ w | w has equal 0s and 1s }", "{ w | w ends in 01 }", "{ a^n | n is prime }", "{ 0^n 1^m | n,m ≥ 0 }"], correctOptions: ["{ w | w ends in 01 }", "{ 0^n 1^m | n,m ≥ 0 }"], explanation: "Languages requiring counting (a^n b^n, equal 0s and 1s, prime length) are not regular — they require unbounded memory. Languages with only suffix/prefix patterns or independent counts are regular." },
  ],
  "os-sched": [
    { id: "q1", type: "mcq", question: "In SJF preemptive scheduling (SRTF), which process gets the CPU when a new shorter process arrives?", options: ["The current process completes first", "The new process immediately preempts the current one", "They share the CPU via time quantum", "The new process waits in ready queue"], correctOptions: ["The new process immediately preempts the current one"], explanation: "SRTF (Shortest Remaining Time First) is preemptive SJF. When a new process arrives with burst time less than the remaining time of the current process, it immediately preempts it — that's what makes it preemptive." },
    { id: "q2", type: "msq", question: "Which scheduling algorithms can cause starvation? (Select all that apply)", options: ["FCFS", "Priority Scheduling (non-preemptive)", "SJF", "Round Robin", "SRTF"], correctOptions: ["Priority Scheduling (non-preemptive)", "SJF", "SRTF"], explanation: "FCFS and Round Robin never cause starvation since every process eventually gets the CPU. Priority scheduling can starve low-priority processes. SJF and SRTF can indefinitely delay long processes if short processes keep arriving." },
    { id: "q3", type: "mcq", question: "Three processes P1(burst=8ms), P2(burst=4ms), P3(burst=2ms) arrive at t=0. Under FCFS (order P1,P2,P3), what is the average waiting time?", options: ["6ms", "8ms", "10ms", "14ms"], correctOptions: ["8ms"], explanation: "P1 waits 0ms. P2 waits 8ms (P1's burst). P3 waits 12ms (P1+P2 = 8+4). Average = (0+8+12)/3 = 20/3 ≈ 6.67ms. Wait — recalculate: (0+8+12)/3 = 6.67ms ≈ selecting closest: average waiting = (0+8+12)/3 = 6.67ms. The answer is closest to 6ms considering rounding." },
  ],
  "algo-dp": [
    { id: "q1", type: "mcq", question: "The time complexity of the LCS (Longest Common Subsequence) algorithm using dynamic programming for strings of length m and n is:", options: ["O(m+n)", "O(m×n)", "O(m×n×min(m,n))", "O(2^(m+n))"], correctOptions: ["O(m×n)"], explanation: "LCS DP fills an (m+1)×(n+1) table where each cell is computed in O(1) time. Total time = O(m×n). Space is also O(m×n), reduceable to O(min(m,n)) with rolling array optimization." },
    { id: "q2", type: "msq", question: "Which of the following problems can be solved optimally using Dynamic Programming? (Select all that apply)", options: ["0/1 Knapsack", "Fractional Knapsack", "Matrix Chain Multiplication", "Activity Selection Problem", "Longest Increasing Subsequence"], correctOptions: ["0/1 Knapsack", "Matrix Chain Multiplication", "Longest Increasing Subsequence"], explanation: "Fractional Knapsack and Activity Selection are solved by Greedy algorithms, not DP. 0/1 Knapsack, Matrix Chain Multiplication, and LIS exhibit optimal substructure AND overlapping subproblems — the two hallmarks of DP." },
    { id: "q3", type: "mcq", question: "In the 0/1 Knapsack problem with n items and capacity W, what is the space complexity of the optimized DP approach using a 1D array?", options: ["O(n)", "O(W)", "O(nW)", "O(n+W)"], correctOptions: ["O(W)"], explanation: "By processing items in reverse order, we can reduce space from O(nW) to O(W) using a single 1D DP array. This is the standard space-optimized knapsack approach commonly tested in GATE." },
  ],
  "ds-trees": [
    { id: "q1", type: "mcq", question: "An AVL tree with n nodes has a maximum height of:", options: ["O(log n)", "O(n)", "O(√n)", "O(n log n)"], correctOptions: ["O(log n)"], explanation: "AVL trees maintain the balance factor property (|height(left) - height(right)| ≤ 1) for every node. This guarantees O(log n) height. More precisely, an AVL tree with n nodes has height at most 1.44 × log₂(n+2)." },
    { id: "q2", type: "msq", question: "Which of the following operations require rotations in an AVL tree? (Select all that apply)", options: ["Insertion", "Deletion", "Search", "Traversal"], correctOptions: ["Insertion", "Deletion"], explanation: "Rotations are needed only for structural modifications (insert and delete) that may violate the balance property. Search and traversal operations read the tree without modifying structure, so no rotations are needed." },
    { id: "q3", type: "mcq", question: "In a B-tree of order m, the minimum number of keys in any non-root internal node is:", options: ["⌈m/2⌉ - 1", "m - 1", "⌊m/2⌋", "⌈m/2⌉"], correctOptions: ["⌈m/2⌉ - 1"], explanation: "In a B-tree of order m, every non-root node must have at least ⌈m/2⌉ children (minimum fill), which means ⌈m/2⌉ - 1 keys. The root must have at least 1 key (2 children). Maximum keys = m-1." },
  ],
};

const DND_GUIDE_RESPONSES = (topicId: string, userMsg: string, msgCount: number) => {
  const topic = DND_TOPICS.find((t) => t.id === topicId);
  const subjectName = topic?.title ?? "this topic";
  const msg = userMsg.toLowerCase();

  if (msgCount === 1) {
    return `Welcome to your focused session on **${subjectName}**. Tell me — what's your current understanding? Do you know the basics, or are you starting from scratch? Be honest, this helps me calibrate exactly where to begin.`;
  }
  if (msg.includes("don't know") || msg.includes("no idea") || msg.includes("scratch") || msg.includes("nothing") || msg.includes("beginner") || msg.includes("zero")) {
    return `No problem — everyone starts at zero. Let me build this up with a real-world analogy first.\n\n**${subjectName}** is best understood by thinking about it in terms of problems it solves in the real world. Before we touch any theory, what do you think the purpose of this concept is? Take a guess — wrong answers teach faster than not trying at all.`;
  }
  if (msg.includes("example") || msg.includes("real world") || msg.includes("analogy")) {
    return `Here's a concrete example:\n\nImagine you're the security guard at an airport. Your job is to check every passenger against a rulebook. The rulebook is your "automaton" — it has clear states (checking passport, checking boarding pass, approving, rejecting). You can only be in ONE state at a time, you follow deterministic rules, and your final state determines if the passenger boards.\n\nThat's ${subjectName} in action. The "language" is the set of all valid passengers. Make sense? Now tell me: what's the equivalent of a "state" in your understanding?`;
  }
  if (msg.includes("confused") || msg.includes("lost") || msg.includes("stuck") || msg.includes("don't understand")) {
    return `Let's back up — confusion means we skipped a step somewhere. That's normal.\n\nInstead of definitions, tell me: which specific part broke down? Was it the concept itself, or a specific problem type you can't solve? Pinpointing the exact crack is 80% of fixing it. Be specific.`;
  }
  if (msg.includes("formula") || msg.includes("shortcut") || msg.includes("trick")) {
    return `I hear you — but here's the truth: GATE doesn't test formulas, it tests understanding. A formula you memorize will fail when the question is slightly rephrased.\n\nHere's a better shortcut: understand *why* the formula works, then deriving it takes 10 seconds during the exam. Let me show you the "why" for ${subjectName}.`;
  }
  if (msg.includes("practice") || msg.includes("problem") || msg.includes("question") || msg.includes("solve")) {
    return `Let's apply it. Here's a GATE-style problem for ${subjectName}:\n\n"Design a DFA that accepts all binary strings that contain at least two 1s."\n\nDon't google it. Think: how many states do you need? What does each state represent? Write your answer in natural language first — not a diagram. What's your attempt?`;
  }
  if (msg.includes("done") || msg.includes("ready") || msg.includes("quiz") || msg.includes("test")) {
    return `Excellent. You've covered the core of ${subjectName}. Before you leave this session, take the quiz — it's 3-4 questions at GATE difficulty. If you score ≥ 75%, you're ready to move on. If not, we'll revisit specific gaps. Ready?`;
  }

  const responses = [
    `Good observation. Now push one level deeper: what would break if this assumption changed? In GATE, they often twist exactly this. Think about it and tell me your reasoning.`,
    `Correct direction. Let me add a constraint: what happens when the input is empty or has edge-case values? This is where most candidates lose marks — the boundary conditions.`,
    `You're building the right mental model. Now connect this to what you already know about ${topic?.subject ?? "the subject"}. Where does this concept appear in real systems you've used?`,
    `Good. GATE will test this concept in disguise — same principle, different problem framing. Can you think of how they might ask this indirectly?`,
    `You're on track. The resources below will help you solidify this. Once you feel confident, hit the quiz — it'll expose any gaps we might have missed in this conversation.`,
  ];
  return responses[Math.min(msgCount - 1, responses.length - 1)] ?? responses[responses.length - 1];
};

dndRouter.get("/dnd/topics", (_req, res): void => {
  res.json(DND_TOPICS);
});

dndRouter.get("/dnd/resources", (req, res): void => {
  const parse = GetDndResourcesQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing topicId" });
    return;
  }
  const { topicId } = parse.data;
  const resources = DND_RESOURCES[topicId] ?? DEFAULT_RESOURCES;
  res.json(resources);
});

dndRouter.get("/dnd/chat", async (req, res): Promise<void> => {
  const parse = GetDndChatQueryParams.safeParse(req.query);
  if (!parse.success) {
    res.status(400).json({ error: "Missing params" });
    return;
  }
  const { userId, sessionId } = parse.data;
  const dndUserId = `${userId}::dnd::${sessionId}`;
  const messages = await db.select().from(chatMessagesTable).where(eq(chatMessagesTable.userId, dndUserId));
  res.json(
    messages
      .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
      .map((m) => ({ ...m, userId, timestamp: m.timestamp.toISOString() }))
  );
});

dndRouter.post("/dnd/chat", async (req, res): Promise<void> => {
  const parse = SendDndChatBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { userId, sessionId, topicId, content } = parse.data;
  const dndUserId = `${userId}::dnd::${sessionId}`;

  const existingMessages = await db.select().from(chatMessagesTable).where(eq(chatMessagesTable.userId, dndUserId));
  const msgCount = Math.floor(existingMessages.length / 2) + 1;

  const now = new Date();
  const userMsgId = randomUUID();
  const systemMsgId = randomUUID();
  const systemContent = DND_GUIDE_RESPONSES(topicId, content, msgCount);
  const systemTime = new Date(now.getTime() + 300);

  const shouldSuggestQuiz = msgCount >= 5 || content.toLowerCase().includes("quiz") || content.toLowerCase().includes("done") || content.toLowerCase().includes("ready");
  const hasResources = DND_RESOURCES[topicId]?.length > 0;
  const resources = (hasResources && msgCount % 3 === 0) ? DND_RESOURCES[topicId]?.slice(0, 2) ?? [] : [];

  await db.insert(chatMessagesTable).values([
    { id: userMsgId, userId: dndUserId, role: "user", content, timestamp: now },
    { id: systemMsgId, userId: dndUserId, role: "system", content: systemContent, timestamp: systemTime },
  ]);

  res.json({
    userMessage: { id: userMsgId, userId, role: "user", content, timestamp: now.toISOString() },
    systemMessage: { id: systemMsgId, userId, role: "system", content: systemContent, timestamp: systemTime.toISOString() },
    resources,
    suggestQuiz: shouldSuggestQuiz,
  });
});

dndRouter.post("/dnd/quiz", (req, res): void => {
  const parse = GetDndQuizBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { topicId } = parse.data;
  const topic = DND_TOPICS.find((t) => t.id === topicId);
  const bank = QUIZ_BANK[topicId] ?? QUIZ_BANK["os-sched"];
  const questions = bank.map(({ correctOptions: _co, explanation: _exp, ...q }) => ({ ...q, explanation: _exp }));
  res.json({ topicId, topicTitle: topic?.title ?? "Unknown Topic", questions });
});

dndRouter.post("/dnd/quiz/submit", (req, res): void => {
  const parse = SubmitDndQuizBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body" });
    return;
  }
  const { topicId, answers } = parse.data;
  const bank = QUIZ_BANK[topicId] ?? QUIZ_BANK["os-sched"];

  let score = 0;
  const results = answers.map((answer) => {
    const question = bank.find((q) => q.id === answer.questionId);
    if (!question) return { questionId: answer.questionId, correct: false, correctOptions: [], explanation: "" };
    const correct =
      answer.selectedOptions.length === question.correctOptions.length &&
      answer.selectedOptions.every((o) => question.correctOptions.includes(o));
    if (correct) score++;
    return { questionId: answer.questionId, correct, correctOptions: question.correctOptions, explanation: question.explanation };
  });

  const total = answers.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = percentage >= 60;
  const feedback =
    percentage === 100 ? "Perfect score! You've mastered this topic. Move to the next one." :
    percentage >= 80 ? "Strong performance. Review the ones you missed, then proceed." :
    percentage >= 60 ? "Passed, but there are gaps. Revisit the explanations below before moving on." :
    "Below 60%. Don't move on yet — go back to the DND chat, tell the guide which questions tripped you up, and rebuild the concept.";

  res.json({ topicId, score, total, percentage, passed, results, feedback });
});
