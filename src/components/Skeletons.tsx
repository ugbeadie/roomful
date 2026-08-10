import { motion } from "motion/react";

type GridProps = {
  count?: number;
  columns?: number;
};

/** The item grid while IndexedDB is still handing rows over. */
export function SkeletonGrid({ count = 6, columns = 2 }: GridProps) {
  return (
    <div
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      aria-hidden
    >
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="shimmer aspect-square rounded-xl" />
          <div className="h-3 rounded bg-hairline" />
          <div className="h-4 w-2/3 rounded bg-line" />
        </div>
      ))}
    </div>
  );
}

/** The whole-app loading gate. Nothing here is fetched — say so. */
export function SkeletonScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.15 }}
      className="flex h-full flex-col justify-center px-6"
    >
      <div className="mx-auto w-full max-w-sm">
        <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
          Loading
        </p>
        <div className="mt-3 rounded-2xl border border-line bg-surface p-4">
          <div className="shimmer h-3 w-[58%] rounded" />
          <div className="shimmer mt-2.5 h-6 w-[44%] rounded-md" />
          <p className="mt-3 text-[12.5px] text-faint">
            Opening your inventory from this device.
          </p>
        </div>
      </div>
    </motion.div>
  );
}
