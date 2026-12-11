export const EDITORIAL_EASE = [0.22, 1, 0.36, 1] as const;

export const HERO_IMAGE_TRANSITION = {
  duration: 0.8,
  ease: EDITORIAL_EASE,
} as const;

export const REVEAL_TRANSITION = {
  duration: 0.55,
  ease: EDITORIAL_EASE,
} as const;

export const CROSSFADE_TRANSITION = {
  duration: 0.3,
  ease: EDITORIAL_EASE,
} as const;

export const DRAWER_TRANSITION = {
  duration: 0.25,
  ease: EDITORIAL_EASE,
} as const;
