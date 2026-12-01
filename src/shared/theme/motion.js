/**
 * App-wide motion tokens (CLAUDE.md "Animation & Motion Plan"). The values are defined ONCE in tokens.js
 * (`motion`) and also exposed as CSS variables (--ee-dur-enter, --ee-dur-exit, --ee-ease-enter, --ee-ease-exit),
 * so CSS and framer-motion always agree. Enter = decelerate, exit = accelerate (always faster), springs for gestures,
 * transform/opacity only, stagger 40ms apart and never more than 400ms in total.
 */
import { motion } from './tokens';

export const EASE_ENTER = motion.easeEnter;
export const EASE_EXIT = motion.easeExit;
/** Durations in seconds (framer-motion). */
export const DUR_ENTER = motion.enterMs / 1000;
export const DUR_EXIT = motion.exitMs / 1000;

export const SPRING_SNAPPY = motion.springSnappy;
export const SPRING_MODAL = motion.springModal;
export const SPRING_PLAYFUL = motion.springPlayful;

/** Stagger delay (s) for the i-th item. */
export const staggerDelay = (i, step = motion.staggerStepMs / 1000, cap = motion.staggerCapMs / 1000) => Math.min(i * step, cap);
