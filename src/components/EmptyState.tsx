import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Wordmark } from "./Wordmark";
import { loadSampleHome } from "../lib/seed";
import { useStore } from "../lib/store";
import { snap, spring, swap } from "../lib/motion";

type Props = {
  onCreated: (roomId: string) => void;
};

const PILLS = ["No account", "Works offline"];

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
    <div className="mx-auto flex h-full max-w-md flex-col">
      <div className="shrink-0 px-[26px] pt-10">
        <Wordmark />
      </div>

      <div className="flex flex-1 flex-col justify-center gap-[18px] px-[26px]">
        <motion.h1
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.1 }}
          className="text-[34px] font-semibold leading-[1.12] tracking-[-0.03em] text-pretty"
        >
          Photograph what you own, one room at a time.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.16 }}
          className="text-base leading-[1.5] text-secondary text-pretty"
        >
          Start with the room you're standing in. Photo, name, value — about
          eight seconds each. Everything stays on this device.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...spring, delay: 0.22 }}
          className="mt-1.5 flex gap-2.5"
        >
          {PILLS.map((pill) => (
            <span
              key={pill}
              className="rounded-full border border-line px-[11px] py-2 font-mono text-[11px] leading-none text-muted"
            >
              {pill}
            </span>
          ))}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...spring, delay: 0.28 }}
        className="shrink-0 px-[26px] pb-[calc(2.125rem+env(safe-area-inset-bottom))]"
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
              className="flex gap-2.5"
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
                className="min-w-0 flex-1 rounded-[14px] border border-line bg-surface px-3.5 py-3 text-base outline-none placeholder:text-faint focus:border-accent-soft"
              />
              <motion.button
                type="submit"
                disabled={!draft.trim()}
                whileTap={{ scale: 0.95 }}
                transition={snap}
                className="shrink-0 rounded-[14px] bg-accent px-5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint"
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
              className="flex flex-col gap-3.5"
            >
              <motion.button
                onClick={() => setNaming(true)}
                disabled={Boolean(progress)}
                whileTap={progress ? undefined : { scale: 0.98 }}
                transition={snap}
                className="h-14 w-full rounded-[14px] bg-accent text-base font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint"
              >
                Add your first room
              </motion.button>

              <button
                onClick={loadSample}
                disabled={Boolean(progress)}
                className="text-center text-[15px] font-medium text-accent-soft transition hover:text-accent-soft-hover disabled:text-faint"
              >
                {progress ?? "Load a sample home instead"}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <p className="mt-3.5 text-center text-[12.5px] leading-[1.4] text-faint">
          {naming
            ? "Name it whatever you call it — Kitchen, Boys quarters, Upstairs."
            : "Four furnished rooms you can delete in one tap."}
        </p>
      </motion.div>
    </div>
  );
}
