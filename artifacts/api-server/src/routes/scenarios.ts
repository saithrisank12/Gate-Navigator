import { Router } from "express";

export const scenariosRouter = Router();

const scenarios = [
  {
    id: "s1",
    situation: "It's 10 PM. Your GATE exam is in 3 weeks.",
    context: "You just got home from college, tired. You have 2 chapters of Digital Logic left to cover. Your friends are online playing a game and invite you.",
    choices: [
      { id: "s1c1", text: "Study for 2 hours, then sleep at midnight.", discipline: 10, focus: 8, fear: 2 },
      { id: "s1c2", text: "Play for 30 mins as a break, then study.", discipline: 5, focus: 5, fear: 3 },
      { id: "s1c3", text: "Too tired. Skip today, study double tomorrow.", discipline: 2, focus: 3, fear: 8 },
      { id: "s1c4", text: "Panic-read for 15 mins then give up.", discipline: 1, focus: 2, fear: 10 },
    ],
  },
  {
    id: "s2",
    situation: "Mock test results just arrived.",
    context: "You scored 28/100. The GATE average for your branch last year was 55. You have 6 weeks left.",
    choices: [
      { id: "s2c1", text: "Analyze every wrong answer. Make a topic-wise gap list.", discipline: 10, focus: 10, fear: 2 },
      { id: "s2c2", text: "Feel bad for a day, then restart with a revised plan.", discipline: 7, focus: 7, fear: 5 },
      { id: "s2c3", text: "Ignore the score. Focus on completing the syllabus first.", discipline: 4, focus: 3, fear: 6 },
      { id: "s2c4", text: "Give up on GATE this year, try next year.", discipline: 1, focus: 1, fear: 10 },
    ],
  },
  {
    id: "s3",
    situation: "You're in the middle of studying Operating Systems.",
    context: "You've been reading for 45 minutes but the concepts aren't clicking. You keep re-reading the same paragraph.",
    choices: [
      { id: "s3c1", text: "Switch to a YouTube explanation, then return to the book.", discipline: 8, focus: 9, fear: 2 },
      { id: "s3c2", text: "Take a 10-min break and try again with fresh eyes.", discipline: 7, focus: 7, fear: 3 },
      { id: "s3c3", text: "Skip it and move to the next topic.", discipline: 4, focus: 4, fear: 6 },
      { id: "s3c4", text: "Close the book. You're clearly not smart enough.", discipline: 1, focus: 1, fear: 10 },
    ],
  },
  {
    id: "s4",
    situation: "A friend shares a 'GATE shortcut notes' PDF on WhatsApp.",
    context: "It's 200 pages. Your current study plan has 4 weeks of material left. The exam is in 5 weeks.",
    choices: [
      { id: "s4c1", text: "Quickly scan it — pick only what fills your gaps.", discipline: 9, focus: 8, fear: 2 },
      { id: "s4c2", text: "Save it for revision later. Stick to your plan.", discipline: 10, focus: 9, fear: 1 },
      { id: "s4c3", text: "Start reading it — more material can't hurt.", discipline: 3, focus: 3, fear: 7 },
      { id: "s4c4", text: "Feel anxious that others have better resources.", discipline: 2, focus: 2, fear: 10 },
    ],
  },
  {
    id: "s5",
    situation: "It's the morning of your final revision week.",
    context: "You've covered 70% of the syllabus. Your weak areas are Mathematics and COA. You have 7 days left.",
    choices: [
      { id: "s5c1", text: "Dedicate mornings to Math and COA, evenings to strong topics.", discipline: 10, focus: 9, fear: 2 },
      { id: "s5c2", text: "Do full-length mocks every day, revise errors each night.", discipline: 9, focus: 10, fear: 3 },
      { id: "s5c3", text: "Focus only on strong subjects to boost confidence.", discipline: 5, focus: 4, fear: 7 },
      { id: "s5c4", text: "Panic-study everything randomly without a plan.", discipline: 2, focus: 2, fear: 10 },
    ],
  },
  {
    id: "s6",
    situation: "Your phone keeps buzzing during study sessions.",
    context: "Instagram reels, college group chats, and news notifications are pulling you out every 10 minutes.",
    choices: [
      { id: "s6c1", text: "Phone on DND, face down. Check only after study block ends.", discipline: 10, focus: 10, fear: 1 },
      { id: "s6c2", text: "Use app timers. 25 min study, 5 min phone allowed.", discipline: 8, focus: 8, fear: 2 },
      { id: "s6c3", text: "Keep checking — quick replies won't hurt.", discipline: 3, focus: 3, fear: 5 },
      { id: "s6c4", text: "Scroll for 'just 5 minutes' which becomes 2 hours.", discipline: 1, focus: 1, fear: 8 },
    ],
  },
  {
    id: "s7",
    situation: "You haven't studied for 4 days straight.",
    context: "Life happened — family function, illness, a bad mental day. The guilt is building. Exam in 4 weeks.",
    choices: [
      { id: "s7c1", text: "Restart today. No guilt. Adjust the plan, keep going.", discipline: 10, focus: 9, fear: 2 },
      { id: "s7c2", text: "Do a light 1-hour session to break the inertia.", discipline: 8, focus: 7, fear: 3 },
      { id: "s7c3", text: "Spend the day planning how to recover instead of studying.", discipline: 3, focus: 3, fear: 7 },
      { id: "s7c4", text: "It's over. Give up for this year.", discipline: 1, focus: 1, fear: 10 },
    ],
  },
];

scenariosRouter.get("/scenarios", (_req, res): void => {
  res.json(scenarios);
});
