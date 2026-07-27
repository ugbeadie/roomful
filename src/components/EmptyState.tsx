import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { loadSampleHome } from "../lib/seed";
import { useStore } from "../lib/store";
import { ease, snap, spring, swap } from "../lib/motion";

type Props = {
  onCreated: (roomId: string) => void;
};

export function EmptyState({ onCreated }: Props) {
  const load = useStore((s) => s.load);
  const addRoom = useStore((s) => s.addRoom);

  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [progress, setProgress] = useState<string | null>(null);

  async function createRoom() {
    const name = draft.trim();
    if (!name) return;
    const room = await addRoom(name);
    onCreated(room.id);
  }

  async function loadSample() {
    setProgress("Furnishing…");
    try {
      await loadSampleHome((done, total) =>
        setProgress(`Adding item ${done} of ${total}…`),
      );
      await load();
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <svg viewBox="0 0 96 96" fill="none" className="mb-6 h-24 w-24">
        <motion.path
          d="M14 42L48 18l34 24v34a4 4 0 01-4 4H18a4 4 0 01-4-4z"
          stroke="var(--color-line)"
          strokeWidth="2.5"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1, ease }}
        />
        <motion.rect
          x="30"
          y="52"
          width="16"
          height="14"
          rx="2"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.7 }}
        />
        <motion.rect
          x="52"
          y="52"
          width="16"
          height="14"
          rx="2"
          stroke="var(--color-line)"
          strokeWidth="2.5"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.8 }}
        />
        <path
          d="M38 44h4M60 44h4"
          stroke="var(--color-line)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      <motion.h1
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.1 }}
        className="text-2xl font-medium tracking-tight"
      >
        Nothing catalogued yet
      </motion.h1>
      <motion.p
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.16 }}
        className="mt-2 max-w-xs text-sm text-muted"
      >
        Photograph what you own, room by room, so you have proof of contents if
        you ever need to claim. Nothing leaves this device.
      </motion.p>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.22 }}
        className="mt-7 w-full max-w-xs"
      >
        <AnimatePresence mode="wait" initial={false}>
        {naming ? (
          <motion.form
            key="naming"
            variants={swap}
            initial="hidden"
            animate="shown"
            exit="exit"
            onSubmit={(e) => {
              e.preventDefault();
              createRoom();
            }}
            className="flex gap-2"
          >
            <input
              autoFocus
              value={draft}
              placeholder="Kitchen"
              enterKeyHint="done"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setDraft("");
                  setNaming(false);
                }
              }}
              className="min-w-0 flex-1 rounded-xl border border-line bg-panel px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            <motion.button
              type="submit"
              disabled={!draft.trim()}
              whileTap={{ scale: 0.95 }}
              transition={snap}
              className="shrink-0 rounded-xl bg-accent px-5 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-40"
            >
              Add
            </motion.button>
          </motion.form>
        ) : (
          <motion.div
            key="choices"
            variants={swap}
            initial="hidden"
            animate="shown"
            exit="exit"
            className="flex flex-col gap-2.5"
          >
            <motion.button
              onClick={() => setNaming(true)}
              disabled={Boolean(progress)}
              whileTap={progress ? undefined : { scale: 0.98 }}
              transition={snap}
              className="w-full rounded-xl bg-accent py-3 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-40"
            >
              Start with the room you're in
            </motion.button>

            <motion.button
              onClick={loadSample}
              disabled={Boolean(progress)}
              whileTap={progress ? undefined : { scale: 0.98 }}
              transition={snap}
              className="w-full rounded-xl border border-line py-3 text-sm text-white/80 transition hover:border-muted hover:text-white disabled:opacity-40"
            >
              {progress ?? "Load a sample home"}
            </motion.button>
          </motion.div>
        )}
        </AnimatePresence>
      </motion.div>

      <p className="mt-5 max-w-xs text-xs text-muted">
        {naming
          ? "Name it whatever you call it — Kitchen, Boys quarters, Upstairs."
          : "The sample is 37 items across four rooms, handy for seeing how the export looks."}
      </p>
    </div>
  );
}
