/**
 * THE FIVE MESS PERSONALITIES
 * ---------------------------
 * All result-screen copy lives here so it can be edited without touching UI code.
 * Tone rule: every personality is lovable. Nobody is "wasteful" — each type has a
 * superpower plus one tiny, doable next-meal challenge.
 *
 * NOTE: this file must stay import-free (it is also used by the serverless API
 * and the Excel workbook script).
 */

export const PERSONALITY_IDS = [
  'optimist',
  'foodCollector',
  'copycat',
  'overestimator',
  'experimentalist',
] as const;

export type PersonalityId = (typeof PERSONALITY_IDS)[number];

export interface Personality {
  id: PersonalityId;
  /** Display name, e.g. "The Optimist" */
  name: string;
  /** One-line hook shown under the name */
  tagline: string;
  /** The short, funny personality description */
  description: string;
  /** Relatable explanation of the food-taking behaviour */
  behaviour: string;
  /** A genuinely positive trait, so nobody feels judged */
  superpower: string;
  /** The next-meal behavioural challenge */
  challenge: string;
  /** A 3–5 word version of the challenge, easy to remember at the counter */
  mantra: string;
  /** Signature colours (base, deep = outlines/text accents, soft = backgrounds) */
  color: { base: string; deep: string; light: string; soft: string };
}

export const PERSONALITIES: Record<PersonalityId, Personality> = {
  optimist: {
    id: 'optimist',
    name: 'The Optimist',
    tagline: 'Your eyes are bigger than your appetite.',
    description: 'You came prepared for a feast. Your appetite had other plans.',
    behaviour:
      'You walk in hungry, the food smells amazing, and you just KNOW you can finish all of it. Your confidence is unmatched. Your stomach is a little more realistic.',
    superpower: 'Unshakeable enthusiasm. You make every meal feel like an occasion.',
    challenge:
      "Start with the amount you're confident you can finish. You can always go back for seconds!",
    mantra: 'Start small. Seconds exist.',
    color: { base: '#F9C63D', deep: '#B9850B', light: '#FFE48A', soft: '#FFF2C7' },
  },
  foodCollector: {
    id: 'foodCollector',
    name: 'The Food Collector',
    tagline: 'Why choose one when you can have it all?',
    description: 'One plate. Seven dishes. Zero ability to choose.',
    behaviour:
      'Every counter is a new possibility, so a little bit of everything ends up on your plate. It is less of a meal and more of a tasting menu, even when you only really wanted two things.',
    superpower: 'An open mind and a love for variety. You notice every dish on the menu.',
    challenge:
      "Choose the dishes you're most excited about. Try a small taste before taking a full serving.",
    mantra: 'Pick favourites. Taste the rest.',
    color: { base: '#F28B65', deep: '#C25432', light: '#FFB497', soft: '#FFE3D8' },
  },
  copycat: {
    id: 'copycat',
    name: 'The Copycat',
    tagline: 'Same plate as your bestie. Every. Single. Time.',
    description: "Your plate has a little identity crisis. It keeps following everyone else's.",
    behaviour:
      'You glance at what your friends are taking and somehow end up with the exact same plate. Their hunger is not always your hunger, but the group vibe is strong.',
    superpower: 'You are the social glue. Meals are better when you are at the table.',
    challenge: 'Before filling your plate, pause and check what YOU actually feel like eating.',
    mantra: 'Your hunger, your plate.',
    color: { base: '#83B9E8', deep: '#3C7DB8', light: '#B5D8F6', soft: '#E1EFFB' },
  },
  overestimator: {
    id: 'overestimator',
    name: 'The Overestimator',
    tagline: 'Always packing a little extra, just in case.',
    description: "Better safe than hungry. Except now there's a mountain of rice.",
    behaviour:
      'What if you get hungry later? What if the dal runs out? An extra scoop feels like a safety net, and sometimes that safety net is still on the plate at the end.',
    superpower: 'Always prepared. You plan ahead like nobody else.',
    challenge: "Take a comfortable first serving. If you're still hungry, you can always take more.",
    mantra: 'Comfortable first. More later.',
    color: { base: '#A88BD4', deep: '#6E4FA6', light: '#CDB9EE', soft: '#EEE6FA' },
  },
  experimentalist: {
    id: 'experimentalist',
    name: 'The Experimentalist',
    tagline: 'First in line for anything new.',
    description: "New dish? Must try. Whether you'll finish it is a different question.",
    behaviour:
      'An unfamiliar dish is basically an invitation. You take a proper serving in the name of science, and sometimes the experiment does not quite go to plan.',
    superpower: 'Fearless curiosity. You discover the hidden gems on the menu first.',
    challenge:
      'Take a tasting portion of something unfamiliar first. You can always get more if you like it.',
    mantra: 'Taste first. Then commit.',
    color: { base: '#83B98A', deep: '#3F7D48', light: '#B4DDB8', soft: '#E2F2E3' },
  },
};

export const PERSONALITY_LIST: Personality[] = PERSONALITY_IDS.map((id) => PERSONALITIES[id]);
