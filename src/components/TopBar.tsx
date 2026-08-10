import { motion } from "motion/react";
import { formatNaira } from "../lib/money";
import { snap } from "../lib/motion";
import { Wordmark } from "./Wordmark";

type Props = {
  total: number;
  onExport: () => void;
};

export function TopBar({ total, onExport }: Props) {
  return (
    <header className="flex h-[66px] shrink-0 items-center gap-6 border-b border-line bg-surface px-6">
      <Wordmark size="sm" />

      <div className="ml-auto flex items-baseline gap-3">
        <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
          Total
        </span>
        <span className="text-[25px] font-semibold tracking-[-0.03em] tabular-nums">
          {formatNaira(total)}
        </span>
      </div>

      <motion.button
        onClick={onExport}
        whileTap={{ scale: 0.97 }}
        transition={snap}
        className="h-[38px] shrink-0 rounded-[10px] bg-accent px-[18px] text-sm font-semibold text-white transition hover:bg-accent-hover"
      >
        Export
      </motion.button>
    </header>
  );
}
