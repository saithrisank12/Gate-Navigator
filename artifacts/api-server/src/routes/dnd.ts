import { Router } from "express";
import { db, chatMessagesTable, knowledgeChunksTable } from "@workspace/db";
import { eq, or, sql } from "drizzle-orm";
import {
  GetDndChatQueryParams,
  SendDndChatBody,
  GetDndResourcesQueryParams,
  GetDndQuizBody,
  SubmitDndQuizBody,
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import { randomUUID } from "crypto";

export const dndRouter = Router();

// ─── Topic & Resource Registry ───────────────────────────────────────────────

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
  ],
  "ds-trees": [
    { id: "r1", type: "video", title: "AVL Trees - Complete Guide", url: "https://www.youtube.com/watch?v=jDM6_TnYIqE", description: "Rotations, insertion, deletion with visualizations", thumbnailUrl: "https://img.youtube.com/vi/jDM6_TnYIqE/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 38 },
    { id: "r2", type: "video", title: "B-Trees and B+ Trees", url: "https://www.youtube.com/watch?v=aZjYr87r1b8", description: "DBMS-level tree structures explained for GATE", thumbnailUrl: "https://img.youtube.com/vi/aZjYr87r1b8/hqdefault.jpg", channel: "NPTEL", durationMinutes: 45 },
    { id: "r3", type: "article", title: "BST Operations with Visualization", url: "https://www.geeksforgeeks.org/binary-search-tree-data-structure/", description: "All tree operations with animated examples", channel: "GeeksForGeeks" },
  ],
  "algo-dp": [
    { id: "r1", type: "video", title: "Dynamic Programming - Intuition First", url: "https://www.youtube.com/watch?v=vYquumk4nWw", description: "DP from first principles — recursion to memoization to tabulation", thumbnailUrl: "https://img.youtube.com/vi/vYquumk4nWw/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 41 },
    { id: "r2", type: "video", title: "0/1 Knapsack Problem - Complete", url: "https://www.youtube.com/watch?v=8LusJS5-AGo", description: "Knapsack with all variations explained", thumbnailUrl: "https://img.youtube.com/vi/8LusJS5-AGo/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 22 },
    { id: "r3", type: "video", title: "Longest Common Subsequence (LCS)", url: "https://www.youtube.com/watch?v=sSno9rV8Rhg", description: "LCS table construction and tracing explained visually", thumbnailUrl: "https://img.youtube.com/vi/sSno9rV8Rhg/hqdefault.jpg", channel: "Abdul Bari", durationMinutes: 15 },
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
];

// ─── Knowledge Base ───────────────────────────────────────────────────────────

const KNOWLEDGE_BASE: Record<string, Array<{ title: string; content: string; tags: string }>> = {
  "toc-fa": [
    {
      title: "What is a Finite Automaton (DFA)?",
      content: `A Deterministic Finite Automaton (DFA) is a 5-tuple (Q, Σ, δ, q0, F) where:
- Q = finite set of states
- Σ = input alphabet (finite set of symbols)
- δ: Q × Σ → Q = transition function (deterministic: exactly one transition per state per symbol)
- q0 ∈ Q = start state
- F ⊆ Q = set of accept/final states

A DFA processes input symbol by symbol, following exactly one transition at each step. A string is ACCEPTED if after reading all symbols, the machine is in an accept state. It is REJECTED if it ends in a non-accept state.

Key property: Every DFA state must have exactly |Σ| outgoing transitions (one for each symbol). No missing transitions. If a transition is "missing", it goes to an implicit dead/trap state from which acceptance is impossible.

GATE tip: DFA minimization using table-filling algorithm (Myhill-Nerode theorem) is frequently tested. States p and q are distinguishable if there exists some string w such that δ*(p,w) ∈ F but δ*(q,w) ∉ F (or vice versa). Equivalent states can be merged.`,
      tags: "DFA automaton state transition deterministic GATE",
    },
    {
      title: "NFA vs DFA — Key Differences",
      content: `A Nondeterministic Finite Automaton (NFA) differs from DFA:
- δ: Q × Σ → P(Q) — transition function returns a SET of states (possibly empty)
- Allows ε-transitions (moves without consuming input)
- Multiple transitions on same symbol are allowed

ACCEPTANCE: A string is accepted if THERE EXISTS at least one computation path that ends in an accept state. The NFA "guesses" the right path.

DFA and NFA EQUIVALENCE: Every NFA can be converted to an equivalent DFA (subset construction). The DFA may have up to 2^n states (exponential blowup), but accepts exactly the same language.

ε-NFA to NFA: Compute ε-closure(q) = all states reachable from q via zero or more ε-transitions. Then δ'(q, a) = ε-closure(δ(ε-closure(q), a)).

GATE pattern: Questions often ask minimum states in DFA for a given language. Always think about what information the DFA needs to "remember" — this determines the number of states.

Example: DFA for strings with even number of 0s: only 2 states needed — state tracks parity (even/odd count of 0s seen so far).`,
      tags: "NFA DFA subset construction epsilon closure equivalence states",
    },
    {
      title: "Regular Languages and Closure Properties",
      content: `Regular languages (recognized by DFAs/NFAs) are closed under:
1. UNION: L1 ∪ L2 — product construction or NFA union
2. CONCATENATION: L1·L2 — connect accept states of L1 to start of L2 via ε
3. KLEENE STAR: L* — add new start state (accept) with ε to old start
4. COMPLEMENT: Σ* - L — swap accept and non-accept states in DFA
5. INTERSECTION: L1 ∩ L2 — product construction (AND of accept states)
6. DIFFERENCE: L1 - L2 = L1 ∩ complement(L2)
7. REVERSAL: L^R — reverse all transitions, new start = old accept, new accept = old start

NOT closed under: infinite union, infinite intersection.

PUMPING LEMMA (for proving non-regularity):
For any regular language L, there exists a pumping length p such that for any string s ∈ L with |s| ≥ p, s = xyz where:
1. |xy| ≤ p
2. |y| ≥ 1
3. For all i ≥ 0, xy^i z ∈ L

To PROVE a language is NOT regular: assume it is, pick a specific string, show pumping fails for all decompositions.

Classic non-regular languages: {a^n b^n | n≥0}, {w | w = w^R (palindrome)}, {a^p | p is prime}`,
      tags: "regular language closure union intersection complement pumping lemma",
    },
    {
      title: "Regular Expressions",
      content: `Regular expressions (regex) describe exactly the regular languages. Built from:
- Base: ∅ (empty set), ε (empty string), a (single symbol for a ∈ Σ)
- Operations: union (R+S or R|S), concatenation (RS), Kleene star (R*)

Equivalence: DFA ↔ NFA ↔ ε-NFA ↔ Regular Expression ↔ Regular Grammar (all describe exactly regular languages).

Regex to NFA (Thompson's construction): mechanically convert each operator:
- a → two states, one transition labeled a
- R|S → new start with ε to both, new accept from both
- RS → connect accept of R to start of S via ε  
- R* → new start (accept) with ε to R's start, R's accept back to start

NFA to Regex (state elimination): systematically remove states and label remaining transitions with regex.

GATE frequently tests: given a regex, what language does it describe? Or: construct a minimal DFA for a given regex.

Important identities: R* = (R*)* | ε + RR* | R*R | (ε + R)* 
Arden's theorem: X = AX + B has solution X = A*B (useful for extracting regex from transition system)`,
      tags: "regular expression regex thompson NFA DFA Arden kleene star",
    },
  ],

  "os-sched": [
    {
      title: "CPU Scheduling Fundamentals",
      content: `CPU scheduling decides which process runs when. Key metrics:
- Arrival Time (AT): when process enters ready queue
- Burst Time (BT): CPU time needed
- Completion Time (CT): when process finishes
- Turnaround Time (TAT) = CT - AT
- Waiting Time (WT) = TAT - BT
- Response Time: time from arrival to first CPU allocation

PREEMPTIVE vs NON-PREEMPTIVE:
- Non-preemptive: once CPU given, process runs until it finishes or blocks for I/O
- Preemptive: CPU can be taken from a running process

FCFS (First Come First Served):
- Non-preemptive, process queue by arrival time
- Simple but suffers CONVOY EFFECT: short processes stuck behind long ones
- Average WT can be very high

SJF (Shortest Job First):
- Non-preemptive: picks shortest BURST TIME among available processes
- Optimal for minimizing average WT (among non-preemptive algorithms)
- Problem: requires knowing burst times in advance; can cause STARVATION of long processes`,
      tags: "FCFS SJF scheduling CPU turnaround waiting time burst preemptive",
    },
    {
      title: "Round Robin and Priority Scheduling",
      content: `ROUND ROBIN (RR):
- Preemptive, uses a time quantum q
- Processes placed in circular queue; each runs for q ms or until blocked
- Context switch happens every q ms
- No starvation (everyone gets a turn)
- Time quantum choice matters: small q → high overhead, large q → behaves like FCFS
- GATE formula: if q is very large → same as FCFS; if q=1 → max context switches

PRIORITY SCHEDULING:
- Each process assigned a priority (lower number = higher priority in most systems)
- Non-preemptive version: highest priority runs first until completion
- Preemptive version: new high-priority arrival can preempt current process
- STARVATION problem: low-priority processes may never run
- Solution: AGING — gradually increase priority of waiting processes

MULTILEVEL FEEDBACK QUEUE (MLFQ):
- Multiple queues with different priorities (Q1 highest, Q2 next, ...)
- New process enters Q1 (treated as short job)
- If it uses full time quantum, demoted to Q2 (assumed longer job)
- If blocked for I/O, promoted back
- Priority boost prevents starvation
- Most real OS schedulers (Linux CFS, Windows) are MLFQ variants`,
      tags: "Round Robin priority scheduling aging MLFQ starvation quantum",
    },
    {
      title: "GATE Numericals — Scheduling Calculations",
      content: `Step-by-step approach for GATE scheduling problems:

1. Draw a GANTT CHART: timeline showing which process runs at each instant
2. Fill CT (Completion Time) for each process from the Gantt chart
3. TAT = CT - AT for each process
4. WT = TAT - BT for each process
5. Average TAT = sum(TAT) / n, Average WT = sum(WT) / n

SRTF (Shortest Remaining Time First) — Preemptive SJF:
- At each arrival and each completion, select process with minimum remaining burst
- Optimal: minimizes average waiting time among all algorithms
- Complex to trace — update remaining times as you go

Example: P1(AT=0,BT=8), P2(AT=1,BT=4), P3(AT=2,BT=2)
Under SRTF:
- t=0: P1 starts (only process), remaining=8
- t=1: P2 arrives, remaining P1=7 vs P2=4, P2 shorter → preempt P1
- t=2: P3 arrives, remaining P1=7, P2=3, P3=2, P3 shortest → run P3
- t=4: P3 done. P2 remaining=3 vs P1 remaining=7 → P2 runs
- t=6: P2 done → P1 runs
- t=12: P1 done

GATE tip: In SRTF, when tie: convention usually says "continue current process" or use process ID as tiebreak — read the question carefully.`,
      tags: "Gantt chart SRTF SJF numerical turnaround waiting time calculation GATE",
    },
  ],

  "ds-trees": [
    {
      title: "Binary Search Tree (BST) — Core Operations",
      content: `A BST satisfies: for every node N, all keys in left subtree < N.key < all keys in right subtree.

SEARCH: O(h) — go left if key < node, right if key > node. h = height.

INSERTION: O(h) — search for position, insert as new leaf. BST property maintained.

DELETION (3 cases):
1. Node is a leaf → simply remove
2. Node has one child → replace node with child
3. Node has two children → replace with INORDER SUCCESSOR (leftmost node of right subtree) or INORDER PREDECESSOR (rightmost of left subtree), then delete that successor/predecessor

INORDER traversal of BST gives sorted order. This is why BST is also called "sorted binary tree."

WORST CASE: Inserting sorted data gives a skewed tree with h = O(n). Average case: O(log n).

GATE tip: Minimum and maximum number of nodes in a BST of height h:
- Minimum nodes at height h = h + 1 (right-skewed line)
- Maximum nodes at height h = 2^(h+1) - 1 (complete binary tree)
- Height of n-node BST: min = ⌈log₂(n+1)⌉ - 1, max = n-1`,
      tags: "BST binary search tree insertion deletion inorder height GATE",
    },
    {
      title: "AVL Trees — Balanced BST",
      content: `AVL tree is a self-balancing BST where for every node: |height(left) - height(right)| ≤ 1 (balance factor ∈ {-1, 0, 1}).

HEIGHT GUARANTEE: AVL tree with n nodes has height O(log n). More precisely, height ≤ 1.44 × log₂(n+2).

ROTATIONS (triggered when balance factor becomes ±2 after insertion/deletion):
1. LEFT ROTATION (for Right-Right case): pivot node rotated left
2. RIGHT ROTATION (for Left-Left case): pivot node rotated right
3. LEFT-RIGHT ROTATION (for Left-Right case): left rotate on child, then right rotate on pivot
4. RIGHT-LEFT ROTATION (for Right-Left case): right rotate on child, then left rotate on pivot

Balance Factor = height(left subtree) - height(right subtree)
- If BF becomes +2: left-heavy → right rotation (or left-right)
- If BF becomes -2: right-heavy → left rotation (or right-left)

MINIMUM nodes in AVL tree of height h:
N(h) = N(h-1) + N(h-2) + 1, with N(0)=1, N(1)=2 (Fibonacci-related!)

MAXIMUM height of AVL tree with n nodes ≈ 1.44 log₂(n)

GATE tip: After insertion, at most ONE rotation needed. After deletion, may need O(log n) rotations going up to root.`,
      tags: "AVL tree rotation balance factor height insertion deletion LL LR RL RR",
    },
    {
      title: "B-Trees — Multi-way Balanced Trees",
      content: `B-Tree of order m (also written as B-tree of degree ⌈m/2⌉):

PROPERTIES:
- Every node has at most m children
- Every non-root node has at least ⌈m/2⌉ children (i.e., at least ⌈m/2⌉ - 1 keys)
- Root has at least 2 children (if not a leaf)
- All leaves are at the same level (perfectly balanced)
- A node with k children has exactly k-1 keys

HEIGHT: For n keys, height h = O(log_{⌈m/2⌉} n)

B+ TREE (database variant):
- All data stored in LEAF nodes
- Internal nodes store only keys (for routing)
- Leaf nodes linked in a sorted linked list (enables range queries efficiently)
- Deletion simpler (modify only leaves for most operations)

INSERTION: If node overflows (has m keys), SPLIT: median key goes up to parent. Parent may then also split (propagates up).

DELETION: If node underflows (has < ⌈m/2⌉ - 1 keys after deletion): borrow from sibling (rotate through parent) or MERGE with sibling.

GATE questions often: minimum/maximum keys in a B-tree of height h and order m; number of disk accesses for search.`,
      tags: "B-tree B+ tree order height split merge overflow underflow database",
    },
  ],

  "algo-dp": [
    {
      title: "What is Dynamic Programming?",
      content: `Dynamic Programming (DP) solves problems with two key properties:
1. OPTIMAL SUBSTRUCTURE: optimal solution to problem contains optimal solutions to subproblems
2. OVERLAPPING SUBPROBLEMS: same subproblems appear repeatedly (unlike divide & conquer)

TWO APPROACHES:
- MEMOIZATION (top-down): recursive solution + cache results. Natural to code, lazy (computes only needed subproblems).
- TABULATION (bottom-up): fill table iteratively from base cases. Usually more space-efficient, no recursion overhead.

TEMPLATE for DP:
1. Define state: what parameters uniquely identify a subproblem?
2. Define recurrence: how does optimal solution of state depend on smaller states?
3. Identify base cases
4. Determine evaluation order (topological order of dependencies)
5. Extract final answer from table

RECOGNIZING DP PROBLEMS:
- Asks for minimum/maximum/count of ways
- Has natural recursive substructure
- Brute force exponential → DP reduces to polynomial

NOT DP (use Greedy instead):
- Fractional Knapsack (greedy: sort by value/weight ratio)
- Activity Selection (greedy: sort by finish time)
- Minimum Spanning Tree (Kruskal/Prim)`,
      tags: "dynamic programming DP memoization tabulation optimal substructure overlapping",
    },
    {
      title: "Classic DP Problems — LCS, Knapsack, Matrix Chain",
      content: `LONGEST COMMON SUBSEQUENCE (LCS):
State: dp[i][j] = LCS of X[1..i] and Y[1..j]
Recurrence:
- If X[i] == Y[j]: dp[i][j] = dp[i-1][j-1] + 1
- Else: dp[i][j] = max(dp[i-1][j], dp[i][j-1])
Time: O(mn), Space: O(mn), reducible to O(min(m,n))

0/1 KNAPSACK:
State: dp[i][w] = max value using items 1..i with capacity w
Recurrence:
- Don't take item i: dp[i][w] = dp[i-1][w]
- Take item i (if w_i ≤ w): dp[i][w] = dp[i-1][w-w_i] + v_i
- dp[i][w] = max of above two
Time: O(nW), Space: O(nW) → O(W) with 1D rolling array

MATRIX CHAIN MULTIPLICATION:
State: dp[i][j] = min multiplications to compute M_i × M_{i+1} × ... × M_j
Recurrence: dp[i][j] = min over all k from i to j-1 of:
  dp[i][k] + dp[k+1][j] + p_{i-1} × p_k × p_j
Time: O(n³), Space: O(n²)

LONGEST INCREASING SUBSEQUENCE (LIS):
State: dp[i] = length of LIS ending at index i
Recurrence: dp[i] = max(dp[j] + 1) for all j < i where arr[j] < arr[i]
Time: O(n²), reducible to O(n log n) with binary search`,
      tags: "LCS knapsack matrix chain LIS recurrence DP table GATE",
    },
  ],

  "cn-ip": [
    {
      title: "IP Addressing — Classes and CIDR",
      content: `IPv4 address = 32 bits, written in dotted-decimal (e.g., 192.168.1.1)

CLASSFUL addressing (legacy, mostly replaced by CIDR):
- Class A: 0xxxxxxx | 1-126 | Network: 8 bits, Host: 24 bits | /8
- Class B: 10xxxxxx | 128-191 | Network: 16 bits, Host: 16 bits | /16
- Class C: 110xxxxx | 192-223 | Network: 24 bits, Host: 8 bits | /24
- Class D: 1110xxxx | 224-239 | Multicast
- Class E: 11110xxx | 240-255 | Reserved

CIDR (Classless Inter-Domain Routing):
- Notation: IP/prefix-length (e.g., 192.168.1.0/24)
- Prefix length = number of network bits
- Subnet mask: prefix-length 1s followed by 0s
- Example: /24 → mask = 255.255.255.0 = 11111111.11111111.11111111.00000000

SUBNETTING CALCULATIONS:
- Number of hosts per subnet = 2^(host bits) - 2 (subtract network and broadcast)
- Number of subnets = 2^(borrowed bits)
- Network address: IP AND subnet mask
- Broadcast address: network address OR (inverted mask)
- First usable host = network address + 1
- Last usable host = broadcast address - 1

GATE formula: Given IP and mask, find network address, broadcast, valid host range.`,
      tags: "IP address CIDR subnet mask network broadcast host subnetting classful",
    },
    {
      title: "Subnetting Step-by-Step",
      content: `SUBNETTING EXAMPLE: Divide 192.168.1.0/24 into 4 subnets.

Step 1: Need 4 subnets → borrow ⌈log₂(4)⌉ = 2 bits from host portion
Step 2: New prefix = 24 + 2 = /26, new mask = 255.255.255.192
Step 3: Block size = 2^(32-26) = 64 addresses per subnet

Subnets:
- 192.168.1.0/26   → hosts: .1 to .62, broadcast: .63
- 192.168.1.64/26  → hosts: .65 to .126, broadcast: .127
- 192.168.1.128/26 → hosts: .129 to .190, broadcast: .191
- 192.168.1.192/26 → hosts: .193 to .254, broadcast: .255

VARIABLE LENGTH SUBNET MASKING (VLSM):
- Different subnets can have different sizes
- Allocate largest subnet first, then progressively smaller ones
- More efficient use of address space

SUPERNETTING (route aggregation):
- Combine multiple networks into one summary route
- New prefix length = original prefix - ⌈log₂(number of networks)⌉
- Only works if networks are contiguous and aligned on boundary

GATE tip: Always convert IP + mask to binary when confused. Bitwise AND gives network address. Bitwise OR with inverted mask gives broadcast.`,
      tags: "subnetting VLSM supernetting block size network broadcast GATE calculation",
    },
  ],

  "dbms-sql": [
    {
      title: "SQL Joins and Relational Algebra",
      content: `RELATIONAL ALGEBRA operations:
- Selection (σ): filter rows, σ_{condition}(R)
- Projection (π): filter columns, π_{cols}(R)
- Union (∪): combine rows, schemas must match
- Difference (−): rows in R but not S
- Cartesian Product (×): all combinations
- Join (⋈): natural join = ×  then select + project on common attributes
- Rename (ρ): rename relation or attributes

SQL JOINS:
INNER JOIN: only matching rows from both tables
LEFT OUTER JOIN: all rows from left, matching from right (NULL if no match)
RIGHT OUTER JOIN: all rows from right, matching from left (NULL if no match)
FULL OUTER JOIN: all rows from both, NULL where no match
CROSS JOIN: Cartesian product (no ON condition)
SELF JOIN: table joined with itself (useful for hierarchies)

NATURAL JOIN: automatically joins on all common column names. Dangerous if unintended common names exist.

GATE pattern: How many tuples in R ⋈ S? Depends on matching — could be 0 to |R|×|S|. If no common attributes, natural join = cross product.

Equivalences: σ_{p}(R × S) = R ⋈_{p} S. Commutative: R ⋈ S = S ⋈ R. Not commutative for difference.`,
      tags: "SQL join relational algebra selection projection natural join outer GATE",
    },
    {
      title: "SQL Aggregation and Subqueries",
      content: `AGGREGATE FUNCTIONS: COUNT, SUM, AVG, MIN, MAX

GROUP BY: partitions rows into groups, apply aggregate per group
HAVING: filter groups (like WHERE but after grouping)
ORDER: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY

NULL behavior: aggregate functions ignore NULLs (except COUNT(*))

SUBQUERIES:
- Scalar: returns single value → use with =, <, >
- Row: returns one row → compare with (a, b) 
- Table: returns multiple rows → use with IN, EXISTS, ANY, ALL

CORRELATED SUBQUERY: references outer query's columns → executes once per outer row (slow but powerful)

EXISTS vs IN:
- EXISTS: returns true if subquery returns any rows (uses correlation)
- IN: checks if value is in a list (better when list is small)
- NOT EXISTS is often more efficient than NOT IN (NULL handling differs!)

COMMON PATTERNS for GATE:
- "Find employees earning more than their manager" → self join
- "Find departments with no employees" → LEFT JOIN ... WHERE key IS NULL, or NOT EXISTS
- "Find second highest salary" → MAX(salary) WHERE salary < MAX(salary), or ROW_NUMBER()

Division in RA (for "find X that does ALL of Y"): R ÷ S = π_x(R) - π_x((π_x(R) × S) - R)`,
      tags: "GROUP BY HAVING aggregation subquery EXISTS IN correlated NULL SQL GATE",
    },
  ],

  "math-la": [
    {
      title: "Eigenvalues and Eigenvectors",
      content: `For a square matrix A, λ is an eigenvalue and v is its eigenvector if: Av = λv (v ≠ 0)

FINDING EIGENVALUES:
det(A - λI) = 0 → characteristic equation → solve for λ

FINDING EIGENVECTORS:
For each λ: solve (A - λI)v = 0 → null space of (A - λI)

PROPERTIES:
- Sum of eigenvalues = trace(A) = sum of diagonal elements
- Product of eigenvalues = det(A)
- Eigenvalues of A^k are λ^k (same eigenvectors)
- Eigenvalues of A^{-1} are 1/λ (if A invertible)
- Eigenvalues of A^T are same as A
- If A is symmetric (A = A^T): eigenvalues are real, eigenvectors are orthogonal

CAYLEY-HAMILTON THEOREM: Every matrix satisfies its own characteristic equation.
If characteristic polynomial is p(λ) = λ² - 3λ + 2, then A² - 3A + 2I = 0.
Use this to compute A^{-1} or powers of A efficiently!

GATE applications: Computing rank, trace, det using eigenvalues; checking if matrix is invertible (det≠0 iff no zero eigenvalue); symmetric positive definite matrices (all eigenvalues > 0).`,
      tags: "eigenvalues eigenvectors characteristic equation trace determinant Cayley-Hamilton GATE",
    },
    {
      title: "Rank, Nullity, and Linear Systems",
      content: `RANK: number of linearly independent rows (= number of linearly independent columns = number of non-zero rows in row echelon form)

NULLITY: dimension of null space = n - rank(A) for n×n matrix (RANK-NULLITY THEOREM: rank + nullity = number of columns)

ROW REDUCTION (Gaussian Elimination): transform to row echelon form using elementary row operations:
- Swap two rows
- Multiply row by non-zero scalar
- Add multiple of one row to another

SYSTEM Ax = b:
- Consistent (has solution) iff rank(A) = rank(A|b) [augmented matrix]
- Unique solution iff rank(A) = rank(A|b) = n (number of variables)
- Infinitely many solutions iff rank(A) = rank(A|b) < n
- No solution iff rank(A) < rank(A|b)

DETERMINANT PROPERTIES:
- det(AB) = det(A)det(B)
- det(A^T) = det(A)
- det(A^{-1}) = 1/det(A)
- det(kA) = k^n det(A) for n×n matrix
- Row swap: det changes sign
- Row with all zeros → det = 0

GATE pattern: Given a system, find for what value of k it has no/unique/infinite solutions → set up rank conditions.`,
      tags: "rank nullity linear system Gaussian elimination determinant rank-nullity theorem GATE",
    },
  ],

  "coa-pipe": [
    {
      title: "CPU Pipeline — 5-Stage Model",
      content: `Classic 5-stage RISC pipeline:
1. IF (Instruction Fetch): fetch instruction from memory using PC
2. ID (Instruction Decode): decode instruction, read registers
3. EX (Execute): ALU operation or address calculation
4. MEM (Memory Access): read/write data memory
5. WB (Write Back): write result to register file

Without pipelining: each instruction takes 5 clock cycles. Pipeline overlaps: while instruction n is in EX, instruction n+1 is in ID and n+2 is in IF. IDEAL speedup = 5x.

CPI (Cycles Per Instruction):
- Ideal pipelined: CPI = 1
- With hazards: CPI = 1 + stall_cycles_per_instruction

THROUGHPUT: instructions completed per unit time
LATENCY: time to complete one instruction (= pipeline depth × clock cycle)

Pipeline clock cycle = max stage delay (the slowest stage is the bottleneck).

GATE formula: Time for n instructions with k-stage pipeline = (k + n - 1) × clock_cycle
Without pipeline: n × k × clock_cycle
Speedup = n × k / (k + n - 1) → approaches k as n → ∞`,
      tags: "pipeline 5-stage IF ID EX MEM WB CPI clock cycle speedup throughput GATE",
    },
    {
      title: "Pipeline Hazards",
      content: `HAZARDS prevent the next instruction from executing in its expected clock cycle.

1. STRUCTURAL HAZARDS: Two instructions need same hardware at same time.
Solution: stall pipeline or duplicate hardware (e.g., separate instruction and data caches).

2. DATA HAZARDS: Instruction depends on result of previous instruction not yet written.
- RAW (Read After Write): most common — instruction tries to read before previous writes
- WAR (Write After Read): occurs in out-of-order execution
- WAW (Write After Write): occurs in out-of-order execution

Handling RAW hazards:
a) STALLING: insert NOPs (bubble) — simple but wastes cycles
b) FORWARDING (bypassing): route result directly from later stage to earlier stage
   - EX/MEM forwarding: result available after EX, forward to next instruction's EX
   - MEM/WB forwarding: result available after MEM

LOAD-USE HAZARD: cannot be resolved by forwarding alone — load result not available until after MEM stage, but next instruction needs it in EX stage. Must insert ONE stall.

3. CONTROL HAZARDS (branch hazards): Branch decision made in EX (or later), but PC already fetched next instructions.
- Stall until branch resolved (wastes 2-3 cycles per branch)
- Branch prediction (predict taken/not-taken)
- Delayed branching: always execute instruction AFTER branch (branch delay slot)

GATE pattern: Given a pipeline program, count total stall cycles. Stalls × instructions with hazards = total extra cycles.`,
      tags: "hazard RAW WAR WAW data hazard control hazard stall forwarding branch prediction GATE",
    },
  ],

  "compiler-parse": [
    {
      title: "First and Follow Sets",
      content: `FIRST set: FIRST(α) = set of terminal symbols that can appear as first symbol of any string derived from α. Also includes ε if α can derive ε.

Computing FIRST:
- FIRST(terminal a) = {a}
- FIRST(ε) = {ε}
- FIRST(A) for non-terminal A: 
  For each production A → X1 X2 ... Xk:
  - Add FIRST(X1) - {ε} to FIRST(A)
  - If ε ∈ FIRST(X1), add FIRST(X2) - {ε}, etc.
  - If ε ∈ FIRST(Xi) for all i, add ε to FIRST(A)

FOLLOW set: FOLLOW(A) = set of terminals that can appear immediately after A in any sentential form. Never contains ε.

Computing FOLLOW:
- Add $ to FOLLOW(start symbol) ($ = end of input marker)
- For production B → αAβ: add FIRST(β) - {ε} to FOLLOW(A)
- For production B → αAβ where ε ∈ FIRST(β), or B → αA: add FOLLOW(B) to FOLLOW(A)

GATE tip: First/Follow sets are the foundation of LL(1) and LR parsing. Must be computed correctly to build parsing tables.

Example: S → AB, A → a | ε, B → b | ε
FIRST(A)={a,ε}, FIRST(B)={b,ε}, FIRST(S)={a,b,ε}
FOLLOW(S)={$}, FOLLOW(A)={b,$}, FOLLOW(B)={$}`,
      tags: "FIRST FOLLOW set non-terminal grammar parsing LL(1) LR GATE",
    },
    {
      title: "LL(1) Parsing",
      content: `LL(1) parser: Left-to-right scan, Leftmost derivation, 1 lookahead symbol.

PREDICTIVE PARSING TABLE M[A,a]:
For each production A → α:
1. For each terminal a ∈ FIRST(α): add A → α to M[A,a]
2. If ε ∈ FIRST(α): for each terminal b ∈ FOLLOW(A): add A → α to M[A,b]

A grammar is LL(1) IFF the parsing table has NO multiple entries in any cell (no conflicts).

CONDITIONS for grammar to NOT be LL(1):
- Left recursion: A → Aα (infinite loop — must eliminate)
- Common prefixes: A → αβ | αγ (must left-factor)

ELIMINATING LEFT RECURSION: A → Aα | β becomes A → βA', A' → αA' | ε

LEFT FACTORING: A → αβ | αγ becomes A → αA', A' → β | γ

PARSING ALGORITHM using stack:
- Stack initialized with [S, $], input with [$]
- While stack not empty:
  - If top = current input token: match (pop stack, advance input)
  - If top = non-terminal A, input = a: use M[A,a] production
  - If M[A,a] = error: syntax error

GATE: Most parsing questions ask — is this grammar LL(1)? Construct FIRST/FOLLOW, build table, check for conflicts.`,
      tags: "LL(1) parsing table predictive left recursion left factoring conflict GATE",
    },
  ],

  "os-memory": [
    {
      title: "Virtual Memory and Paging",
      content: `VIRTUAL MEMORY: each process has illusion of large, private address space. Only frequently used pages kept in physical memory (RAM).

PAGING: 
- Physical memory divided into fixed-size FRAMES
- Logical/virtual memory divided into same-size PAGES
- Page table maps page numbers → frame numbers
- PAGE SIZE = 2^k bytes → lower k bits of address = page offset
- Upper bits = page number (index into page table)

ADDRESS TRANSLATION:
Virtual address: [page number | page offset]
Physical address: [frame number | page offset]
Frame number from page table[page number]

TRANSLATION LOOKASIDE BUFFER (TLB):
- Cache for page table entries
- TLB HIT: 1 memory access (for data)
- TLB MISS: 2 memory accesses (page table + data) — or more with multi-level paging

EFFECTIVE ACCESS TIME (EAT):
EAT = h × t_tlb + (1-h) × (t_mem + t_mem) + h × t_mem
where h = TLB hit ratio, simplified to:
EAT = h × (t + t_tlb) + (1-h) × (2t + t_tlb)
(t = memory access time, t_tlb = TLB lookup time, often 0 in simple GATE problems)

PAGE FAULT: page not in memory → load from disk (very expensive — millions of cycles)
Effective access time with page faults: EAT = (1-p) × t_mem + p × t_page_fault`,
      tags: "virtual memory paging TLB page fault EAT address translation frame GATE",
    },
    {
      title: "Page Replacement Algorithms",
      content: `When a page fault occurs and no free frame available, must REPLACE an existing page.

OPTIMAL (OPT / Belady's):
- Replace page that won't be used for longest time in future
- Impossible in practice (need future knowledge), but optimal → used as benchmark
- Minimum page faults among all algorithms

FIFO (First In First Out):
- Replace oldest page (longest in memory)
- Simple, but ignores usage frequency
- BELADY'S ANOMALY: more frames can cause MORE page faults with FIFO!

LRU (Least Recently Used):
- Replace page not used for longest time (uses past as proxy for future)
- No Belady's anomaly
- Implementation: maintain timestamps or stack — expensive in hardware

LRU APPROXIMATIONS:
- Clock Algorithm (Second Chance): each page has reference bit; if bit=1 give second chance, clear bit, move on; if bit=0, replace
- LFU (Least Frequently Used): replace page with fewest accesses
- MFU (Most Frequently Used): replace most-used page

GATE CALCULATIONS:
Given a reference string and number of frames, trace through each algorithm:
- Draw table showing pages in memory at each step
- Mark each miss (page fault)
- Count total page faults

Common reference strings in GATE: 7,0,1,2,0,3,0,4,2,3,0,3,2,1,2,0,1,7,0,1
With 3 frames: FIFO=15 faults, OPT=9 faults, LRU=12 faults`,
      tags: "page replacement FIFO LRU OPT Belady anomaly clock algorithm page fault GATE",
    },
  ],

  "math-prob": [
    {
      title: "Probability Fundamentals",
      content: `SAMPLE SPACE (S): set of all possible outcomes
EVENT (E): subset of sample space
PROBABILITY: P(E) = |E| / |S| (for equally likely outcomes)

AXIOMS:
1. 0 ≤ P(E) ≤ 1
2. P(S) = 1
3. P(A ∪ B) = P(A) + P(B) - P(A ∩ B) (inclusion-exclusion)
4. P(A ∪ B) = P(A) + P(B) if A,B mutually exclusive

CONDITIONAL PROBABILITY: P(A|B) = P(A ∩ B) / P(B)

INDEPENDENCE: A and B are independent iff P(A ∩ B) = P(A)P(B)
Equivalently: P(A|B) = P(A) (knowledge of B doesn't change probability of A)

TOTAL PROBABILITY THEOREM: If B1, B2, ..., Bn partition S:
P(A) = Σ P(A|Bi) × P(Bi)

BAYES' THEOREM: P(Bi|A) = P(A|Bi)P(Bi) / P(A) = P(A|Bi)P(Bi) / Σ P(A|Bj)P(Bj)

GATE tip: Bayes' theorem is about updating beliefs after observing evidence. "Given that we observed A, what's the probability the world is in state Bi?" Always identify prior P(Bi) and likelihood P(A|Bi).`,
      tags: "probability sample space conditional independence Bayes theorem total probability GATE",
    },
    {
      title: "Random Variables and Distributions",
      content: `RANDOM VARIABLE (RV): function from sample space to real numbers

DISCRETE RV: countable values
- Probability Mass Function (PMF): P(X = x)
- Expected Value: E[X] = Σ x × P(X=x)
- Variance: Var(X) = E[X²] - (E[X])²

CONTINUOUS RV: uncountable values
- Probability Density Function (PDF): f(x), where P(a≤X≤b) = ∫f(x)dx
- E[X] = ∫ x f(x) dx

IMPORTANT DISTRIBUTIONS:
Bernoulli(p): P(X=1)=p, P(X=0)=1-p; E[X]=p, Var=p(1-p)
Binomial(n,p): n trials, each success prob p; P(X=k) = C(n,k) p^k (1-p)^{n-k}; E[X]=np, Var=np(1-p)
Geometric(p): trials until first success; P(X=k) = (1-p)^{k-1} p; E[X]=1/p; memoryless!
Poisson(λ): events in time interval; P(X=k) = e^{-λ} λ^k / k!; E[X]=Var=λ
Uniform(a,b): f(x) = 1/(b-a); E[X]=(a+b)/2
Exponential(λ): time between events; f(x)=λe^{-λx}; E[X]=1/λ; memoryless!

LINEARITY OF EXPECTATION: E[aX + bY] = aE[X] + bE[Y] (always, even if dependent!)

GATE tip: Linearity of expectation is extremely powerful — often simplifies seemingly complex problems dramatically.`,
      tags: "random variable expectation variance binomial Poisson geometric uniform distribution GATE",
    },
  ],

  "ds-graph": [
    {
      title: "Graph Traversals — BFS and DFS",
      content: `GRAPH: G = (V, E), V = vertices, E = edges. Directed or undirected.
Representations: Adjacency Matrix (O(V²) space) or Adjacency List (O(V+E) space).

BFS (Breadth-First Search):
- Uses QUEUE, explores level by level
- Finds SHORTEST PATH in unweighted graphs (minimum number of edges)
- Time: O(V+E), Space: O(V)
- Detects if graph is connected (undirected) or reachable (directed)
- BFS tree: edges to first-visited nodes; cross edges go to same/adjacent levels

DFS (Depth-First Search):
- Uses STACK (or recursion), explores as deep as possible before backtracking
- Time: O(V+E), Space: O(V) for stack
- DFS tree has: tree edges, back edges (to ancestor), cross edges, forward edges

DFS TIMESTAMPS: discovery time d[v] and finish time f[v]
- Back edge: u→v where v is ancestor of u (d[v] < d[u] < f[u] < f[v])
- Back edge ↔ CYCLE (in directed graph)
- Undirected graph: only tree edges and back edges exist

APPLICATIONS:
- BFS: shortest path (unweighted), bipartite check, connected components
- DFS: topological sort, strongly connected components (Kosaraju/Tarjan), cycle detection`,
      tags: "BFS DFS graph traversal shortest path cycle detection bipartite DFS tree GATE",
    },
    {
      title: "Shortest Paths — Dijkstra and Bellman-Ford",
      content: `SINGLE-SOURCE SHORTEST PATH: given source s, find shortest path to all other vertices.

DIJKSTRA'S ALGORITHM:
- Works on graphs with NON-NEGATIVE edge weights
- Greedy: always process unvisited vertex with minimum distance
- Time: O((V+E) log V) with min-heap, O(V²) with array
- Does NOT work with negative weights (greedy fails: finalizing wrong distances)

DIJKSTRA STEPS:
1. dist[s]=0, dist[all others]=∞
2. Use priority queue (min-heap on dist)
3. Extract min vertex u, relax all neighbors: if dist[u]+w(u,v) < dist[v], update dist[v]
4. Repeat until all vertices processed

BELLMAN-FORD:
- Works with NEGATIVE weights, detects NEGATIVE CYCLES
- Time: O(VE), slower than Dijkstra
- Relax ALL edges V-1 times. After V-1 iterations, distances converge if no negative cycle.
- Check for negative cycle: if any edge can still be relaxed after V-1 iterations → negative cycle exists!

FLOYD-WARSHALL (All-pairs shortest paths):
- DP: dp[i][j][k] = shortest path from i to j using only vertices {1..k} as intermediaries
- dp[i][j][k] = min(dp[i][j][k-1], dp[i][k][k-1] + dp[k][j][k-1])
- Time: O(V³), Space: O(V²)
- Can detect negative cycles: if dp[i][i] < 0 for some i

TOPOLOGICAL SORT (DAG shortest path):
- BFS-based (Kahn's): count in-degrees, process zero in-degree vertices
- DFS-based: sort by decreasing finish time
- Only on DIRECTED ACYCLIC GRAPHS (DAGs)`,
      tags: "Dijkstra Bellman-Ford Floyd-Warshall shortest path negative cycle topological sort GATE",
    },
  ],
};

// ─── Seed Knowledge Base ──────────────────────────────────────────────────────

let knowledgeSeeded = false;

async function ensureKnowledgeSeeded(): Promise<void> {
  if (knowledgeSeeded) return;
  const existing = await db.select().from(knowledgeChunksTable).limit(1);
  if (existing.length > 0) {
    knowledgeSeeded = true;
    return;
  }

  const rows = [];
  for (const [topicId, chunks] of Object.entries(KNOWLEDGE_BASE)) {
    const topic = DND_TOPICS.find((t) => t.id === topicId);
    for (let i = 0; i < chunks.length; i++) {
      rows.push({
        id: `${topicId}-chunk-${i}`,
        subjectId: topic?.subject ?? topicId,
        topicId,
        title: chunks[i].title,
        content: chunks[i].content,
        tags: chunks[i].tags,
      });
    }
  }

  await db.insert(knowledgeChunksTable).values(rows);
  knowledgeSeeded = true;
}

// ─── RAG Retrieval ────────────────────────────────────────────────────────────

async function retrieveRelevantChunks(topicId: string, userQuery: string, limit = 3): Promise<string> {
  await ensureKnowledgeSeeded();

  const queryWords = userQuery
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 8);

  const topicChunks = await db
    .select()
    .from(knowledgeChunksTable)
    .where(eq(knowledgeChunksTable.topicId, topicId));

  if (topicChunks.length === 0) {
    return "";
  }

  const scored = topicChunks.map((chunk) => {
    const searchText = `${chunk.title} ${chunk.content} ${chunk.tags}`.toLowerCase();
    let score = 0;
    for (const word of queryWords) {
      const regex = new RegExp(word, "g");
      const matches = searchText.match(regex);
      score += matches ? matches.length : 0;
    }
    return { chunk, score };
  });

  scored.sort((a, b) => b.score - a.score);
  const top = scored.slice(0, limit);

  if (top.every((item) => item.score === 0)) {
    return topicChunks
      .slice(0, 2)
      .map((c) => `### ${c.title}\n${c.content}`)
      .join("\n\n---\n\n");
  }

  return top
    .map((item) => `### ${item.chunk.title}\n${item.chunk.content}`)
    .join("\n\n---\n\n");
}

// ─── Quiz Bank ────────────────────────────────────────────────────────────────

const QUIZ_BANK: Record<string, { id: string; type: "mcq" | "msq"; question: string; options: string[]; correctOptions: string[]; explanation: string }[]> = {
  "toc-fa": [
    { id: "q1", type: "mcq", question: "Which of the following is NOT closed under intersection?", options: ["Regular Languages", "Context-Free Languages", "Recursive Languages", "Recursively Enumerable Languages"], correctOptions: ["1"], explanation: "Context-Free Languages (CFLs) are NOT closed under intersection. Regular, Recursive, and RE languages all are." },
    { id: "q2", type: "mcq", question: "The minimum number of states in a DFA accepting strings over {0,1} with at least two 0s is:", options: ["2", "3", "4", "5"], correctOptions: ["1"], explanation: "3 states suffice: q0 (0 zeros seen), q1 (exactly 1 zero seen), q2 (2+ zeros seen, accepting). Dead state not needed since we just track count up to 2." },
    { id: "q3", type: "msq", question: "Which languages are regular? (Select all that apply)", options: ["{ a^n b^n | n ≥ 0 }", "{ w | w ends in 01 }", "{ a^n | n is prime }", "{ 0^n 1^m | n,m ≥ 0 }"], correctOptions: ["1", "3"], explanation: "Languages requiring counting (a^n b^n, prime length) need unbounded memory — not regular. Suffix patterns and independent counts are regular." },
  ],
  "os-sched": [
    { id: "q1", type: "mcq", question: "In SRTF scheduling, which process gets CPU when a new shorter process arrives?", options: ["Current process finishes first", "New process immediately preempts", "They share via time quantum", "New process waits in queue"], correctOptions: ["1"], explanation: "SRTF is preemptive SJF. When a new process arrives with remaining time less than current process's remaining time, it immediately preempts the current process." },
    { id: "q2", type: "msq", question: "Which scheduling algorithms can cause starvation? (Select all that apply)", options: ["FCFS", "Priority Scheduling", "SJF (non-preemptive)", "Round Robin", "SRTF"], correctOptions: ["1", "2", "4"], explanation: "FCFS and Round Robin never starve processes. Priority Scheduling can starve low-priority processes indefinitely. SJF and SRTF can starve long processes if short ones keep arriving." },
    { id: "q3", type: "mcq", question: "P1(BT=8), P2(BT=4), P3(BT=2) all arrive at t=0, served in order P1,P2,P3 under FCFS. Average waiting time?", options: ["4ms", "6ms", "8ms", "10ms"], correctOptions: ["1"], explanation: "P1 waits 0ms. P2 waits 8ms (after P1). P3 waits 12ms (after P1+P2=12ms). Average = (0+8+12)/3 = 20/3 ≈ 6.67ms, closest to 6ms. Exact avg WT = 6.67ms." },
  ],
  "algo-dp": [
    { id: "q1", type: "mcq", question: "Time complexity of LCS using DP for strings of length m and n:", options: ["O(m+n)", "O(m×n)", "O(m×n×min(m,n))", "O(2^(m+n))"], correctOptions: ["1"], explanation: "LCS DP fills an (m+1)×(n+1) table in O(1) per cell. Total time = O(mn). Space = O(mn), reducible to O(min(m,n)) with rolling array." },
    { id: "q2", type: "msq", question: "Which problems are solved by Dynamic Programming? (Select all that apply)", options: ["0/1 Knapsack", "Fractional Knapsack", "Matrix Chain Multiplication", "Activity Selection", "Longest Increasing Subsequence"], correctOptions: ["0", "2", "4"], explanation: "Fractional Knapsack and Activity Selection use Greedy. 0/1 Knapsack, Matrix Chain Multiplication, and LIS have overlapping subproblems and optimal substructure — hallmarks of DP." },
    { id: "q3", type: "mcq", question: "Space complexity of optimized 0/1 Knapsack using 1D array:", options: ["O(n)", "O(W)", "O(nW)", "O(n+W)"], correctOptions: ["1"], explanation: "Using a 1D DP array of size W+1 and processing items in reverse order reduces space from O(nW) to O(W)." },
  ],
  "ds-trees": [
    { id: "q1", type: "mcq", question: "An AVL tree with n nodes has maximum height:", options: ["O(log n)", "O(n)", "O(√n)", "O(n log n)"], correctOptions: ["0"], explanation: "AVL trees maintain |height(left) - height(right)| ≤ 1 at every node, guaranteeing O(log n) height. More precisely, height ≤ 1.44 × log₂(n+2)." },
    { id: "q2", type: "msq", question: "Which operations require rotations in AVL trees?", options: ["Insertion", "Deletion", "Search", "Inorder Traversal"], correctOptions: ["0", "1"], explanation: "Rotations maintain balance after structural modifications: insert and delete. Search and traversal only read the tree — no rotations needed." },
    { id: "q3", type: "mcq", question: "In a B-tree of order m, minimum keys in any non-root internal node:", options: ["⌈m/2⌉ - 1", "m - 1", "⌊m/2⌋", "⌈m/2⌉"], correctOptions: ["0"], explanation: "Non-root nodes need at least ⌈m/2⌉ children, meaning ⌈m/2⌉ - 1 keys. Root needs at least 1 key. Maximum is always m-1 keys." },
  ],
  "cn-ip": [
    { id: "q1", type: "mcq", question: "How many usable hosts are in a /26 subnet?", options: ["62", "63", "64", "126"], correctOptions: ["0"], explanation: "A /26 has 6 host bits → 2^6 = 64 addresses. Subtract 2 (network + broadcast) = 62 usable hosts." },
    { id: "q2", type: "mcq", question: "What is the subnet mask for /20?", options: ["255.255.240.0", "255.255.248.0", "255.255.252.0", "255.255.255.0"], correctOptions: ["0"], explanation: "/20 = 20 bits of 1s. First 16 bits = 255.255, next 4 bits = 1111 = 240, remaining = 0. So mask = 255.255.240.0." },
  ],
  "math-la": [
    { id: "q1", type: "mcq", question: "If eigenvalues of A are 2, 3, 5, then det(A) =", options: ["10", "30", "15", "25"], correctOptions: ["1"], explanation: "The product of all eigenvalues equals the determinant. det(A) = 2 × 3 × 5 = 30." },
    { id: "q2", type: "mcq", question: "For system Ax = b to have infinitely many solutions:", options: ["rank(A) = rank(A|b) = n", "rank(A) = rank(A|b) < n", "rank(A) < rank(A|b)", "rank(A) > n"], correctOptions: ["1"], explanation: "Infinite solutions occur when rank(A) = rank(A|b) but both are less than n (number of variables). Free variables exist." },
  ],
  "coa-pipe": [
    { id: "q1", type: "mcq", question: "In a 5-stage pipeline, time for 100 instructions if each stage takes 2ns:", options: ["1000ns", "208ns", "200ns", "512ns"], correctOptions: ["1"], explanation: "Time = (k + n - 1) × clock_cycle = (5 + 100 - 1) × 2 = 104 × 2 = 208ns. Without pipeline: 100 × 5 × 2 = 1000ns." },
    { id: "q2", type: "msq", question: "Which hazards can be resolved by forwarding (bypassing)?", options: ["RAW hazard between EX and ID stages", "WAW hazard", "Structural hazard", "Load-use RAW hazard (always)"], correctOptions: ["0"], explanation: "Forwarding resolves most RAW hazards by routing results directly. WAW and structural hazards need other solutions. Load-use RAW requires 1 stall even with forwarding." },
  ],
  "compiler-parse": [
    { id: "q1", type: "mcq", question: "A grammar is LL(1) if its parsing table has:", options: ["At most one entry per cell", "Exactly one entry per cell", "Multiple entries in some cells", "No entries for FOLLOW symbols"], correctOptions: ["0"], explanation: "LL(1) grammar: no conflicts in parsing table. At most one entry per M[A,a] cell. If any cell has multiple entries, the grammar is not LL(1)." },
    { id: "q2", type: "mcq", question: "Left recursion in a grammar makes it:", options: ["Non-LL(1) but possibly LR(1)", "Both LL(1) and LR(1)", "Ambiguous", "Non-context-free"], correctOptions: ["0"], explanation: "Left recursion (A→Aα) prevents LL(1) parsing (infinite loop in predictive parser). But left-recursive grammars can still be LR parsable after removal, or directly in LR." },
  ],
  "os-memory": [
    { id: "q1", type: "mcq", question: "With TLB hit ratio 90%, memory access 100ns, TLB access 10ns. EAT =", options: ["111ns", "120ns", "119ns", "200ns"], correctOptions: ["2"], explanation: "EAT = 0.9×(10+100) + 0.1×(10+100+100) = 0.9×110 + 0.1×210 = 99 + 21 = 120ns. Wait — EAT = hit_ratio × (tlb + mem) + (1-hit_ratio) × (tlb + 2×mem) = 0.9×110 + 0.1×210 = 99+21 = 120ns." },
    { id: "q2", type: "mcq", question: "Which page replacement algorithm suffers from Belady's anomaly?", options: ["OPT", "LRU", "FIFO", "Clock"], correctOptions: ["2"], explanation: "FIFO can have more page faults with MORE frames — Belady's anomaly. OPT and LRU are stack algorithms and never suffer this anomaly." },
  ],
  "math-prob": [
    { id: "q1", type: "mcq", question: "P(A)=0.6, P(B)=0.5, P(A∩B)=0.3. P(A|B) =", options: ["0.5", "0.6", "0.3", "0.8"], correctOptions: ["1"], explanation: "P(A|B) = P(A∩B)/P(B) = 0.3/0.5 = 0.6. Also note A and B are independent since P(A|B) = P(A) = 0.6." },
    { id: "q2", type: "mcq", question: "X ~ Binomial(10, 0.3). E[X] and Var(X):", options: ["3 and 2.1", "3 and 0.3", "3 and 9", "0.3 and 2.1"], correctOptions: ["0"], explanation: "E[X] = np = 10×0.3 = 3. Var(X) = np(1-p) = 10×0.3×0.7 = 2.1." },
  ],
  "ds-graph": [
    { id: "q1", type: "mcq", question: "BFS gives shortest path in:", options: ["Weighted directed graphs", "Unweighted graphs only", "Graphs with negative weights", "Complete graphs only"], correctOptions: ["1"], explanation: "BFS finds shortest path (minimum edges) in UNWEIGHTED graphs. For weighted graphs, use Dijkstra (non-negative) or Bellman-Ford (with negatives)." },
    { id: "q2", type: "mcq", question: "Dijkstra's algorithm fails when:", options: ["Graph is directed", "Graph has cycles", "Graph has negative edge weights", "Graph is disconnected"], correctOptions: ["2"], explanation: "Dijkstra's greedy property (finalize minimum distance node) breaks with negative weights. A later path through a negative edge could improve an already-finalized distance." },
  ],
};

// ─── Routes ───────────────────────────────────────────────────────────────────

dndRouter.get("/dnd/topics", (_req, res): void => {
  res.json(DND_TOPICS);
});

dndRouter.get("/dnd/notes", async (req, res): Promise<void> => {
  const topicId = String(req.query.topicId ?? "");
  if (!topicId) {
    res.status(400).json({ error: "Missing topicId" });
    return;
  }
  await ensureKnowledgeSeeded();
  const { knowledgeChunksTable } = await import("@workspace/db");
  const { db: dbInst } = await import("@workspace/db");
  const chunks = await dbInst
    .select()
    .from(knowledgeChunksTable)
    .where(eq(knowledgeChunksTable.topicId, topicId));
  res.json(chunks.map((c) => ({ id: c.id, topicId: c.topicId, title: c.title, content: c.content, tags: c.tags })));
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
  const messages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, dndUserId));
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

  const topic = DND_TOPICS.find((t) => t.id === topicId);
  const topicTitle = topic?.title ?? "this topic";
  const subject = topic?.subject ?? "Computer Science";

  const existingMessages = await db
    .select()
    .from(chatMessagesTable)
    .where(eq(chatMessagesTable.userId, dndUserId));

  const msgCount = Math.floor(existingMessages.length / 2) + 1;

  const retrievedContext = await retrieveRelevantChunks(topicId, content);

  const conversationHistory = existingMessages
    .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())
    .slice(-10)
    .map((m) => ({
      role: m.role === "user" ? ("user" as const) : ("assistant" as const),
      content: m.content,
    }));

  const systemPrompt = `You are a focused GATE CSE exam guide for the topic: "${topicTitle}" (Subject: ${subject}).

Your role: Help the student deeply understand this topic, one concept at a time, like a personal tutor. You are concise, precise, and pedagogically smart — you don't lecture, you guide.

STYLE:
- Use Socratic questioning when appropriate
- Build from first principles
- Use concrete examples and analogies before theory
- Point out GATE exam patterns and traps
- Keep responses focused (150-250 words max per response)
- Use markdown for clarity (bold key terms, bullet lists for steps)
- Do NOT repeat what's already been said in the conversation

${retrievedContext ? `KNOWLEDGE BASE (use this as your primary reference for accuracy):\n${retrievedContext}` : ""}

CONVERSATION PHASE: This is message ${msgCount} from this student. 
${msgCount === 1 ? "Start by assessing their current level — ask what they already know about this topic." : ""}
${msgCount >= 6 ? "The student has been engaged for a while. Gently suggest they test themselves with the quiz." : ""}`;

  let systemContent = "";
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.1",
      max_completion_tokens: 512,
      messages: [
        { role: "system", content: systemPrompt },
        ...conversationHistory,
        { role: "user", content },
      ],
    });
    systemContent = completion.choices[0]?.message?.content ?? "I couldn't generate a response. Please try again.";
    
    // Clean up unwanted artifacts: remove /*, */, code fences, etc
    systemContent = systemContent
      .replace(/\/\*[\s\S]*?\*\//g, "")  // Remove /* */ comments
      .replace(/```[\s\S]*?```/g, "")     // Remove code fences
      .replace(/`[^`]*`/g, (match) => match.slice(1, -1))  // Remove backticks but keep content
      .replace(/\n\s*\n/g, "\n")         // Remove excessive blank lines
      .trim();
  } catch {
    systemContent = `Let's work through "${topicTitle}" together. What's your current understanding of this topic? Tell me what you know, and I'll fill in the gaps.`;
  }

  const now = new Date();
  const userMsgId = randomUUID();
  const systemMsgId = randomUUID();
  const systemTime = new Date(now.getTime() + 300);

  await db.insert(chatMessagesTable).values([
    { id: userMsgId, userId: dndUserId, role: "user", content, timestamp: now },
    { id: systemMsgId, userId: dndUserId, role: "system", content: systemContent, timestamp: systemTime },
  ]);

  const shouldSuggestQuiz =
    msgCount >= 6 ||
    content.toLowerCase().includes("quiz") ||
    content.toLowerCase().includes("done") ||
    content.toLowerCase().includes("test me") ||
    content.toLowerCase().includes("ready");

  const hasResources = DND_RESOURCES[topicId]?.length > 0;
  const resources = hasResources && msgCount === 2 ? DND_RESOURCES[topicId]?.slice(0, 2) ?? [] : [];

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
    res.status(400).json({ error: "Invalid body", details: parse.error.issues });
    return;
  }
  const { topicId } = parse.data;
  const topic = DND_TOPICS.find((t) => t.id === topicId);
  const bank = QUIZ_BANK[topicId] ?? QUIZ_BANK["os-sched"];
  const questions = bank.map(({ correctOptions: _co, explanation: _exp, ...q }) => ({
    ...q,
    explanation: _exp,
  }));
  res.json({ topicId, topicTitle: topic?.title ?? "Unknown Topic", questions });
});

dndRouter.post("/dnd/quiz/submit", (req, res): void => {
  const parse = SubmitDndQuizBody.safeParse(req.body);
  if (!parse.success) {
    res.status(400).json({ error: "Invalid body", details: parse.error.issues });
    return;
  }
  const { topicId, answers } = parse.data;
  const bank = QUIZ_BANK[topicId] ?? QUIZ_BANK["os-sched"];

  let score = 0;
  const results = answers.map((answer) => {
    const question = bank.find((q) => q.id === answer.questionId);
    if (!question) {
      return { questionId: answer.questionId, correct: false, correctOptions: [], explanation: "" };
    }
    const correct =
      answer.selectedOptions.length === question.correctOptions.length &&
      answer.selectedOptions.every((o) => question.correctOptions.includes(o));
    if (correct) score++;
    return {
      questionId: answer.questionId,
      correct,
      correctOptions: question.correctOptions,
      explanation: question.explanation,
    };
  });

  const total = answers.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;
  const passed = percentage >= 60;
  const feedback =
    percentage === 100
      ? "Perfect score. You have mastered this topic. Move to the next one."
      : percentage >= 80
        ? "Strong performance. Review the ones you missed, then proceed."
        : percentage >= 60
          ? "Passed, but gaps remain. Revisit the explanations below before moving on."
          : "Below 60%. Return to the DND chat, tell the guide which questions tripped you up, and rebuild the concept.";

  res.json({ topicId, score, total, percentage, passed, results, feedback });
});
