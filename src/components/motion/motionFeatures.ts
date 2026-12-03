import { domMax } from "motion/react";

/**
 * Motion's animation + layout features, loaded in a separate chunk after hydration (see
 * <LazyMotion> in MotionProvider). Components use `m.*`, which ships without them; domMax
 * (not domAnimation) because the work filter animates layout.
 */
export default domMax;
