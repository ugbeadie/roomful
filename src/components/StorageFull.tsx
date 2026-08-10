import { useState } from "react";
import { motion } from "motion/react";
import { createBackup } from "../lib/backup";
import { download } from "../lib/download";
import { formatBytes, useStorageUsage } from "../hooks/useStorageUsage";
import { listContainer, listItem, snap } from "../lib/motion";
import { useStore } from "../lib/store";

type Props = {
  /** What was kept, so the sentence can name it. */
  itemName?: string;
  onRetry: () => void;
  onExport: () => void;
};

/**
 * The only failure with numbers on it, because it is the only one where
 * somebody has to choose what goes.
 */
export function StorageFull({ itemName, onRetry, onExport }: Props) {
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const usage = useStorageUsage(items.length);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  const used = usage?.used ?? 0;
  const quota = usage?.quota ?? 0;
  const filled = quota > 0 ? Math.min(100, (used / quota) * 100) : 100;

  // The room that would free the most is the one worth naming.
  const biggest = rooms
    .map((room) => ({
      room,
      count: items.reduce((n, i) => (i.roomId === room.id ? n + 1 : n), 0),
    }))
    .sort((a, b) => b.count - a.count)[0];

  async function saveBackup() {
    setProblem(null);
    setBusy("Packing photos…");
    try {
      const blob = await createBackup((done, total) =>
        setBusy(total ? `Packing photo ${done} of ${total}…` : "Packing…"),
      );
      download(
        blob,
        `roomful-backup-${new Date().toISOString().slice(0, 10)}.json`,
      );
      setBusy(null);
    } catch (err) {
      setProblem(
        err instanceof Error ? err.message : "Could not create that backup",
      );
      setBusy(null);
    }
  }

  return (
    <motion.div
      variants={listContainer}
      initial="hidden"
      animate="shown"
      className="flex h-full flex-col gap-[18px] overflow-y-auto border-t-[3px] border-danger bg-surface px-[22px] py-6"
    >
      <motion.div variants={listItem} className="flex flex-col gap-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-danger">
          Photo not saved
        </p>
        <h2 className="text-[23px] font-semibold leading-[1.22] tracking-[-0.02em] text-pretty">
          This browser won't hold any more photos on this device.
        </h2>
        <p className="text-[14.5px] leading-[1.5] text-secondary text-pretty">
          {itemName ? `“${itemName}” and its value were saved.` : "Your item and its value were saved."}{" "}
          Only its photo was dropped. Everything catalogued before this is
          untouched.
        </p>
      </motion.div>

      <motion.div
        variants={listItem}
        className="flex flex-col gap-2.5 rounded-xl border border-line bg-raised p-4"
      >
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-sm font-semibold">
            {formatBytes(used)}
            {quota > 0 && ` of ${formatBytes(quota)}`} used
          </p>
          <p className="shrink-0 font-mono text-xs text-muted">
            {items.length} {items.length === 1 ? "item" : "items"}
          </p>
        </div>
        <div className="h-2.5 overflow-hidden rounded-full bg-hairline">
          <div className="h-full bg-danger" style={{ width: `${filled}%` }} />
        </div>
        <p className="font-mono text-[11.5px] leading-[1.5] text-muted">
          Photos are nearly all of it · text under 1 MB
        </p>
      </motion.div>

      {biggest && biggest.count > 0 && (
        <motion.div variants={listItem} className="flex flex-col gap-2.5">
          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
            Free up space
          </p>
          <button
            onClick={onExport}
            className="flex items-center gap-3.5 border-b border-hairline py-3 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-medium">
                Export {biggest.room.name}, then remove it
              </span>
              <span className="mt-0.5 block text-[12.5px] text-muted">
                {biggest.count} {biggest.count === 1 ? "item goes" : "items go"}{" "}
                to a file first
              </span>
            </span>
          </button>
        </motion.div>
      )}

      <motion.div variants={listItem} className="mt-auto flex flex-col gap-2.5">
        <motion.button
          onClick={saveBackup}
          disabled={Boolean(busy)}
          whileTap={busy ? undefined : { scale: 0.98 }}
          transition={snap}
          className="h-[52px] rounded-[13px] bg-accent text-[15.5px] font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint"
        >
          {busy ?? "Save a backup file first"}
        </motion.button>

        <motion.button
          onClick={onRetry}
          whileTap={{ scale: 0.98 }}
          transition={snap}
          className="h-[50px] rounded-[13px] border border-line text-[15px] font-medium transition hover:border-faint"
        >
          Take the photo again
        </motion.button>

        {problem && (
          <p className="text-[13px] text-danger">{problem}</p>
        )}

        <p className="text-center text-[12.5px] leading-[1.45] text-faint">
          A backup is one file. Deleting after you've saved it loses nothing.
        </p>
      </motion.div>
    </motion.div>
  );
}
