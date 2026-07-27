import type { Transition, Variants } from "motion/react";

// Quick and tight: button presses, small state swaps.
export const snap: Transition = {
  type: "spring",
  stiffness: 480,
  damping: 34,
  mass: 0.7,
};

//  The house default: settles fast, no visible bounce.
export const spring: Transition = {
  type: "spring",
  stiffness: 320,
  damping: 32,
  mass: 0.9,
};

// For anything large crossing the screen — sheets, panes.
export const glide: Transition = {
  type: "spring",
  stiffness: 240,
  damping: 30,
  mass: 1,
};

export const ease = [0.22, 1, 0.36, 1] as const;

// Stagger children as a list paints in
export const listContainer: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.03, delayChildren: 0.03 } },
};

export const listItem: Variants = {
  hidden: { opacity: 0, y: 8 },
  shown: { opacity: 1, y: 0, transition: spring },
};

export const gridItem: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.97 },
  shown: { opacity: 1, y: 0, scale: 1, transition: spring },
};

// Revealing or collapsing a block of content in place
export const reveal: Variants = {
  hidden: { opacity: 0, height: 0 },
  shown: {
    opacity: 1,
    height: "auto",
    transition: { height: spring, opacity: { duration: 0.18, delay: 0.04 } },
  },
  exit: {
    opacity: 0,
    height: 0,
    transition: {
      height: { duration: 0.18, ease },
      opacity: { duration: 0.1 },
    },
  },
};

// Swapping one control for another in the same slot
export const swap: Variants = {
  hidden: { opacity: 0, y: 5 },
  shown: { opacity: 1, y: 0, transition: snap },
  exit: { opacity: 0, y: -5, transition: { duration: 0.12 } },
};
