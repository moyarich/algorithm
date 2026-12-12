import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";
import "./AnimatedSequence.css";

/** A read-only indexed sequence driven by the current algorithm frame. */
export function AnimatedSequence({ values, active, highlighted = [], label = "Indexed sequence" }: {
  values: readonly ReactNode[];
  active?: number | null;
  highlighted?: readonly number[];
  label?: string;
}) {
  const reduced = useReducedMotion();
  return <div className="animated-sequence" role="list" aria-label={label}>
    {values.map((value, index) => <motion.div key={index} role="listitem"
      className="animated-sequence-cell" data-active={(active === index || highlighted.includes(index))}
      aria-current={(active === index || highlighted.includes(index)) ? "step" : undefined}
      initial={false} animate={{ scale: (active === index || highlighted.includes(index)) && !reduced ? 1.06 : 1 }}
      transition={{ duration: reduced ? 0 : 0.18 }}>
      <small>{index}</small><div>{value}</div>
    </motion.div>)}
  </div>;
}
