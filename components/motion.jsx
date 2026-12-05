'use client';

import { motion } from 'framer-motion';

const ease = [0.22, 1, 0.36, 1];

/** Fades + slides content up once it scrolls into view. */
export function FadeIn({ children, delay = 0, y = 12, className, as = 'div', ...props }) {
  const Comp = motion[as];
  return (
    <Comp
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.5, delay, ease }}
      {...props}>
      {children}
    </Comp>
  );
}

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06 } },
};
const item = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4, ease } },
};

/** Staggers its <StaggerItem> children in on mount. */
export function Stagger({ children, className, ...props }) {
  return (
    <motion.div className={className} variants={container} initial="hidden" animate="show" {...props}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({ children, className, ...props }) {
  return (
    <motion.div className={className} variants={item} {...props}>
      {children}
    </motion.div>
  );
}
