import { Router } from "express";

export const roadmapRouter = Router();

const roadmap = [
  {
    id: "math",
    name: "Engineering Mathematics",
    color: "#6366f1",
    totalWeightage: 13,
    topics: [
      { id: "math-1", title: "Linear Algebra", estimatedHours: 12, difficulty: "medium", weightage: 4 },
      { id: "math-2", title: "Calculus & Differential Equations", estimatedHours: 14, difficulty: "hard", weightage: 4 },
      { id: "math-3", title: "Probability & Statistics", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "math-4", title: "Discrete Mathematics", estimatedHours: 10, difficulty: "medium", weightage: 2 },
    ],
  },
  {
    id: "aptitude",
    name: "General Aptitude",
    color: "#f59e0b",
    totalWeightage: 15,
    topics: [
      { id: "apt-1", title: "Verbal Ability", estimatedHours: 6, difficulty: "easy", weightage: 5 },
      { id: "apt-2", title: "Numerical Ability", estimatedHours: 8, difficulty: "medium", weightage: 5 },
      { id: "apt-3", title: "Analytical & Logical Reasoning", estimatedHours: 8, difficulty: "medium", weightage: 5 },
    ],
  },
  {
    id: "ds",
    name: "Data Structures & Algorithms",
    color: "#10b981",
    totalWeightage: 12,
    topics: [
      { id: "ds-1", title: "Arrays, Linked Lists & Stacks", estimatedHours: 10, difficulty: "easy", weightage: 3 },
      { id: "ds-2", title: "Trees & Graphs", estimatedHours: 14, difficulty: "hard", weightage: 4 },
      { id: "ds-3", title: "Sorting & Searching Algorithms", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "ds-4", title: "Dynamic Programming & Greedy", estimatedHours: 16, difficulty: "hard", weightage: 2 },
    ],
  },
  {
    id: "os",
    name: "Operating Systems",
    color: "#ef4444",
    totalWeightage: 10,
    topics: [
      { id: "os-1", title: "Process Management & Scheduling", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "os-2", title: "Memory Management & Virtual Memory", estimatedHours: 10, difficulty: "hard", weightage: 3 },
      { id: "os-3", title: "Deadlocks & Synchronization", estimatedHours: 8, difficulty: "hard", weightage: 2 },
      { id: "os-4", title: "File Systems & I/O", estimatedHours: 6, difficulty: "easy", weightage: 2 },
    ],
  },
  {
    id: "coa",
    name: "Computer Organization & Architecture",
    color: "#8b5cf6",
    totalWeightage: 8,
    topics: [
      { id: "coa-1", title: "Number Systems & Boolean Algebra", estimatedHours: 8, difficulty: "easy", weightage: 2 },
      { id: "coa-2", title: "Combinational & Sequential Circuits", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "coa-3", title: "CPU Design & Pipelining", estimatedHours: 10, difficulty: "hard", weightage: 2 },
      { id: "coa-4", title: "Memory Hierarchy & Cache", estimatedHours: 8, difficulty: "medium", weightage: 1 },
    ],
  },
  {
    id: "dbms",
    name: "Database Management Systems",
    color: "#06b6d4",
    totalWeightage: 8,
    topics: [
      { id: "db-1", title: "ER Model & Relational Algebra", estimatedHours: 8, difficulty: "easy", weightage: 2 },
      { id: "db-2", title: "SQL & Normalization", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "db-3", title: "Transactions & Concurrency Control", estimatedHours: 8, difficulty: "hard", weightage: 2 },
      { id: "db-4", title: "Indexing & Hashing", estimatedHours: 6, difficulty: "medium", weightage: 1 },
    ],
  },
  {
    id: "cn",
    name: "Computer Networks",
    color: "#f97316",
    totalWeightage: 8,
    topics: [
      { id: "cn-1", title: "OSI & TCP/IP Model", estimatedHours: 8, difficulty: "easy", weightage: 2 },
      { id: "cn-2", title: "Data Link & Network Layer", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "cn-3", title: "Transport & Application Layer", estimatedHours: 8, difficulty: "medium", weightage: 2 },
      { id: "cn-4", title: "Routing Algorithms & Subnetting", estimatedHours: 8, difficulty: "hard", weightage: 1 },
    ],
  },
  {
    id: "toc",
    name: "Theory of Computation",
    color: "#ec4899",
    totalWeightage: 8,
    topics: [
      { id: "toc-1", title: "Regular Languages & Finite Automata", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "toc-2", title: "Context-Free Grammars & PDAs", estimatedHours: 10, difficulty: "hard", weightage: 3 },
      { id: "toc-3", title: "Turing Machines & Decidability", estimatedHours: 8, difficulty: "hard", weightage: 2 },
    ],
  },
  {
    id: "compiler",
    name: "Compiler Design",
    color: "#84cc16",
    totalWeightage: 6,
    topics: [
      { id: "comp-1", title: "Lexical Analysis & Parsing", estimatedHours: 10, difficulty: "medium", weightage: 3 },
      { id: "comp-2", title: "Semantic Analysis & IR", estimatedHours: 6, difficulty: "hard", weightage: 1 },
      { id: "comp-3", title: "Code Optimization & Generation", estimatedHours: 8, difficulty: "hard", weightage: 2 },
    ],
  },
  {
    id: "algo",
    name: "Algorithms",
    color: "#14b8a6",
    totalWeightage: 12,
    topics: [
      { id: "algo-1", title: "Divide & Conquer", estimatedHours: 8, difficulty: "medium", weightage: 3 },
      { id: "algo-2", title: "Graph Algorithms (BFS, DFS, Dijkstra, Kruskal)", estimatedHours: 12, difficulty: "hard", weightage: 4 },
      { id: "algo-3", title: "NP-Completeness & Complexity", estimatedHours: 8, difficulty: "hard", weightage: 2 },
      { id: "algo-4", title: "Backtracking & Branch & Bound", estimatedHours: 6, difficulty: "medium", weightage: 3 },
    ],
  },
];

roadmapRouter.get("/roadmap", (_req, res): void => {
  res.json(roadmap);
});
