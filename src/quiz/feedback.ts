/**
 * Post-quiz research survey options. Shared by the website and the API
 * (the API only accepts these exact values). Import-free on purpose.
 *
 * Research note:
 *  - REFLECTION measures awareness ("did it make you think?")
 *  - INTENTION measures intention to change ("will you try?")
 *  Neither is evidence that food waste actually went down; that needs a
 *  follow-up after students have eaten another meal.
 */

export const REFLECTION_QUESTION =
  'Did discovering your mess personality make you think about how much food you usually take?';
export const REFLECTION_OPTIONS = ['Yes, definitely!', 'A little.', 'Not really.', 'Not at all.'] as const;

export const INTENTION_QUESTION =
  "Do you think you'll try changing your portion-taking habits during your next meal?";
export const INTENTION_OPTIONS = ['Yes, definitely.', "Maybe, I'll try.", 'Probably not.', 'No.'] as const;

export const PLAN_QUESTION = "What's one small thing you might try doing differently?";
export const PLAN_MAX_LENGTH = 280;

export type Reflection = (typeof REFLECTION_OPTIONS)[number];
export type Intention = (typeof INTENTION_OPTIONS)[number];
