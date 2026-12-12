/**
 * QUIZ QUESTIONS + SCORING CONFIGURATION
 * --------------------------------------
 * Each answer option carries a `points` map: how many points it adds to each
 * personality. This file IS the scoring configuration: edit the numbers here to
 * retune results. The scoring engine (scoring.ts) only adds the numbers up.
 *
 * Design rules used when writing these:
 *  - 2 points = the option is a strong signal of that personality.
 *  - 1 point  = a weaker, secondary signal.
 *  - Every question offers 4 options for 4 DIFFERENT personalities, and each
 *    personality is left out of a different question, so no type is favoured.
 *  - Each personality is the 2-point answer in 6–7 questions; a few 1-point
 *    secondary signals even things out. Across all 65,536 possible answer
 *    combinations every result comes up 18–21% of the time.
 *    `npm test` re-checks this and that all five results are reachable.
 *  - No option is "correct". Each describes a normal thing students do.
 *
 * IDs (q1, q1a…) are stable keys used in the Excel data. If you rewrite a
 * question's text, keep its id so earlier responses stay comparable.
 */

import type { PersonalityId } from './personalities.js';

export type Points = Partial<Record<PersonalityId, number>>;

export interface AnswerOption {
  id: string;
  label: string;
  emoji: string;
  points: Points;
}

export interface Question {
  id: string;
  /** A small situation label shown above the question */
  scene: string;
  text: string;
  options: AnswerOption[];
}

export const QUESTIONS: Question[] = [
  {
    id: 'q1',
    scene: 'The grand entrance',
    text: 'You walk into the mess and the counter is fully loaded today. First move?',
    options: [
      { id: 'q1a', emoji: '👀', label: 'Scan the entire spread. I need to see all my options.', points: { foodCollector: 2 } },
      { id: 'q1b', emoji: '🧪', label: "Beeline for the dish I've never seen before.", points: { experimentalist: 2 } },
      { id: 'q1c', emoji: '👯', label: 'Check what my friends are grabbing first.', points: { copycat: 2 } },
      { id: 'q1d', emoji: '🚀', label: "I'm starving. Load up. I've got this.", points: { optimist: 2 } },
    ],
  },
  {
    id: 'q2',
    scene: 'The queue',
    text: 'Your friends are ahead of you in the line. How do you decide how much to take?',
    options: [
      { id: 'q2a', emoji: '🪞', label: 'Roughly what they took. They seem to know the vibe.', points: { copycat: 2 } },
      { id: 'q2b', emoji: '🎒', label: "Enough to last me. I don't want to come back mid-meal.", points: { overestimator: 2 } },
      { id: 'q2c', emoji: '🥄', label: "A spoonful of everything that looks good until the plate's full.", points: { foodCollector: 2, experimentalist: 1 } },
      { id: 'q2d', emoji: '🔥', label: 'Whatever my hunger says right now. And it says A LOT.', points: { optimist: 2 } },
    ],
  },
  {
    id: 'q3',
    scene: 'The hungry day',
    text: "Long day, back-to-back classes, and you're properly hungry. Your plate looks like…",
    options: [
      { id: 'q3a', emoji: '⛰️', label: 'A small mountain. Today I could eat for two.', points: { optimist: 2, overestimator: 1 } },
      { id: 'q3b', emoji: '🍚', label: 'The usual, plus extra rice and dal just to be safe.', points: { overestimator: 2 } },
      { id: 'q3c', emoji: '🎨', label: 'Tiny portions of about seven different things.', points: { foodCollector: 2 } },
      { id: 'q3d', emoji: '✨', label: "A big helping of today's special. Hunger is the perfect excuse to try it.", points: { experimentalist: 2 } },
    ],
  },
  {
    id: 'q4',
    scene: 'The mystery dish',
    text: "There's a dish at the counter you have never tried. What do you do?",
    options: [
      { id: 'q4a', emoji: '🔬', label: 'Take a proper serving. How else will I know if I like it?', points: { experimentalist: 2 } },
      { id: 'q4b', emoji: '➕', label: 'Squeeze a spoonful in next to everything else on my plate.', points: { foodCollector: 2, experimentalist: 1 } },
      { id: 'q4c', emoji: '🤔', label: 'Wait and see if my friends take it first.', points: { copycat: 2 } },
      { id: 'q4d', emoji: '🛟', label: 'Stick to the safe dishes, and take a bit extra of those.', points: { overestimator: 2 } },
    ],
  },
  {
    id: 'q5',
    scene: 'The halfway point',
    text: "Halfway through your meal, you're starting to feel full. What's usually left on your plate?",
    options: [
      { id: 'q5a', emoji: '😅', label: 'A fair bit. I was SO sure I would finish it.', points: { optimist: 2 } },
      { id: 'q5b', emoji: '🧩', label: "Little bits of several dishes I didn't get around to.", points: { foodCollector: 2 } },
      { id: 'q5c', emoji: '🫣', label: "Mostly that new dish. Turns out it wasn't my thing.", points: { experimentalist: 2 } },
      { id: 'q5d', emoji: '🍚', label: "The 'just in case' extra rice, still sitting there.", points: { overestimator: 2 } },
    ],
  },
  {
    id: 'q6',
    scene: 'Rice & dal decisions',
    text: 'What decides how much rice or dal goes on your plate?',
    options: [
      { id: 'q6a', emoji: '👀', label: 'How much the people around me are taking.', points: { copycat: 2 } },
      { id: 'q6b', emoji: '⏰', label: 'Whether I might get hungry again before the next meal.', points: { overestimator: 2 } },
      { id: 'q6c', emoji: '😋', label: 'How hungry I feel at the counter, right that second.', points: { optimist: 2 } },
      { id: 'q6d', emoji: '🧭', label: "Less of the basics. I'm saving room for whatever's new.", points: { experimentalist: 2 } },
    ],
  },
  {
    id: 'q7',
    scene: 'The recommendation',
    text: "Your friend says, “You HAVE to try this!” about something you've never had. You…",
    options: [
      { id: 'q7a', emoji: '🙌', label: 'Grab some immediately. Adventure calls.', points: { experimentalist: 2, copycat: 1 } },
      { id: 'q7b', emoji: '🤝', label: 'Take exactly the amount they took.', points: { copycat: 2 } },
      { id: 'q7c', emoji: '🍽️', label: 'Add it to the plate. The more dishes, the better.', points: { foodCollector: 2 } },
      { id: 'q7d', emoji: '💯', label: "Take a generous helping. If they love it, I'll definitely love it.", points: { optimist: 2 } },
    ],
  },
  {
    id: 'q8',
    scene: 'The uncertain stomach',
    text: "You're not sure how hungry you'll be later. What's the move?",
    options: [
      { id: 'q8a', emoji: '📦', label: 'Take more now. Future me will thank me.', points: { overestimator: 2 } },
      { id: 'q8b', emoji: '💪', label: "Take a big plate. I'm always hungrier than I think.", points: { optimist: 2, overestimator: 1 } },
      { id: 'q8c', emoji: '👥', label: 'See what everyone else is doing and go with the flow.', points: { copycat: 2 } },
      { id: 'q8d', emoji: '🧺', label: 'A little of a lot of things, to keep my options open.', points: { foodCollector: 2, experimentalist: 1 } },
    ],
  },
];

export const QUESTION_COUNT = QUESTIONS.length;
