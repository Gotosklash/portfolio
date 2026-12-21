/*
 * The animations a skill can have. To add one: name it here, draw it in animations.ts.
 * The caption says what is on screen, for people who can't see it, so it never claims anything about you.
 */
export const ANIMATIONS = ['clock', 'code', 'layout', 'chart', 'network', 'circuit', 'repair', 'puzzle', 'chat'] as const
export type Animation = (typeof ANIMATIONS)[number]

export const CAPTIONS: Record<Animation, string> = {
  clock: 'The clock runs through a day, and each task is done by its hour.',
  code: 'A small function gets written, then run.',
  layout: 'A page builds itself, then rearranges to fit a phone.',
  chart: 'Scattered points sort themselves into a chart with a clear trend.',
  network: 'A picture passes through a small network, which decides it is a cat.',
  circuit: 'Traces reach out from a chip, and a sensor reading appears on a screen.',
  repair: 'A probe follows the connection, finds the broken cable and joins it again.',
  puzzle: 'Loose pieces turn, find their places and lock together.',
  chat: 'A tangled idea is straightened into a clear message that the other person gets.',
}
