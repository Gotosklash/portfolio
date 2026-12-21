/** The forms the particle core can take. */
export const SHAPES = ['core', 'code', 'network', 'bars', 'chip', 'laptop'] as const
export type Shape = (typeof SHAPES)[number]
