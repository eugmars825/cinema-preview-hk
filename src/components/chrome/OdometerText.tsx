import type { CSSProperties } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { RUST_LETTERBOX_TOKENS } from '../../theme/tokens';

interface OdometerTextProps {
  value: string;
  className?: string;
  style?: CSSProperties;
}

export function OdometerText({ value, className = '', style }: OdometerTextProps) {
  const reducedMotion = useReducedMotion();

  if (reducedMotion) {
    return (
      <span className={`rl-tabular inline-block ${className}`} style={style}>
        {value}
      </span>
    );
  }

  return (
    <span className={`rl-tabular relative inline-flex overflow-hidden align-baseline ${className}`} style={style}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: '60%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-60%', opacity: 0 }}
          transition={RUST_LETTERBOX_TOKENS.motion.springSnappy}
          className="inline-block"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}
