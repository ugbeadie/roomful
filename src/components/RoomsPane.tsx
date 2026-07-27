import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatNaira } from "../lib/money";
import { grandTotal, roomTotal, useStore } from "../lib/store";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { formatBytes, useStorageUsage } from "../hooks/useStorageUsage";
import { listContainer, listItem, reveal, snap, spring } from "../lib/motion";
import { Wordmark } from "./Woodmark";
import type { Item, Room } from "../lib/types";

type Props = {
  rooms: Room[];
  items: Item[];
  activeRoomId?: string;
  onSelect: (roomId: string) => void;
  onExport: () => void;
};

function PlusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function ExportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
      <path
        d="M12 3v11m0 0l-4-4m4 4l4-4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 17v2a1 1 0 001 1h14a1 1 0 001-1v-2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function RoomsPane({
  rooms,
  items,
  activeRoomId,
  onSelect,
  onExport,
}: Props) {
  const addRoom = useStore((s) => s.addRoom);
  const isDesktop = useIsDesktop();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const usage = useStorageUsage(items.length);

  async function commit() {
    const name = draft.trim();
    if (!name) return;
    setDraft("");
    setAdding(false);
    const room = await addRoom(name);
    onSelect(room.id);
  }

  const form = (
    <motion.form
      variants={reveal}
      initial="hidden"
      animate="shown"
      exit="exit"
      onSubmit={(e) => {
        e.preventDefault();
        commit();
      }}
      className="overflow-hidden"
    >
      <div className="mt-2 flex gap-2">
        <input
          autoFocus
          value={draft}
          placeholder="Room name"
          enterKeyHint="done"
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setDraft("");
              setAdding(false);
            }
          }}
          className="min-w-0 flex-1 rounded-lg border border-line bg-panel px-3 py-2.5 text-sm outline-none placeholder:text-muted focus:border-accent"
        />
        <motion.button
          type="submit"
          disabled={!draft.trim()}
          whileTap={{ scale: 0.95 }}
          transition={snap}
          className="shrink-0 rounded-lg bg-accent px-4 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-40"
        >
          Add
        </motion.button>
      </div>
    </motion.form>
  );

  if (!isDesktop) {
    return (
      <div className="flex h-full flex-col">
        <Wordmark className="mb-5" />
        <h1 className="text-2xl font-medium tracking-tight">Your home</h1>

        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
          className="mt-4 rounded-2xl bg-accent-surface px-4 py-3.5"
        >
          <p className="text-xs text-accent-soft">Total value</p>
          <p className="mt-1 text-3xl font-medium tracking-tight text-accent-soft">
            {formatNaira(grandTotal(items))}
          </p>
        </motion.div>

        <div className="mt-5 min-h-0 flex-1 overflow-y-auto">
          {rooms.length === 0 && !adding ? (
            <p className="py-10 text-center text-sm text-muted">
              No rooms yet. Start with the one you're standing in.
            </p>
          ) : (
            <motion.div
              variants={listContainer}
              initial="hidden"
              animate="shown"
            >
              <AnimatePresence initial={false}>
                {rooms.map((room) => {
                  const count = items.reduce(
                    (n, i) => (i.roomId === room.id ? n + 1 : n),
                    0,
                  );
                  return (
                    <motion.button
                      key={room.id}
                      layout
                      variants={listItem}
                      exit={{ opacity: 0, x: -16, height: 0 }}
                      transition={spring}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => onSelect(room.id)}
                      className="flex w-full items-center justify-between overflow-hidden border-b border-line/60 py-3.5 text-left active:bg-panel"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium">
                          {room.name}
                        </span>
                        <span className="mt-0.5 block text-xs text-muted">
                          {count} {count === 1 ? "item" : "items"}
                        </span>
                      </span>
                      <span className="ml-3 shrink-0 text-sm text-muted">
                        {formatNaira(roomTotal(items, room.id))}
                      </span>
                    </motion.button>
                  );
                })}
              </AnimatePresence>
            </motion.div>
          )}

          <AnimatePresence>{adding && form}</AnimatePresence>
        </div>

        {usage && (
          <p className="mt-3 text-center text-[11px] text-muted">
            {formatBytes(usage.used)} stored on this device
          </p>
        )}

        <div className="mt-4 flex gap-2.5">
          <motion.button
            onClick={onExport}
            whileTap={{ scale: 0.97 }}
            transition={snap}
            className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-line py-3 text-sm font-medium text-white/90 active:bg-panel"
          >
            <ExportIcon />
            Export / import
          </motion.button>
          <motion.button
            onClick={() => setAdding(true)}
            aria-label="Add room"
            whileTap={{ scale: 0.92, rotate: 90 }}
            transition={snap}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-accent text-white active:bg-accent-deep"
          >
            <PlusIcon />
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <Wordmark className="mb-5 px-1" />
      <p className="px-1 pb-2 text-xs uppercase tracking-wide text-muted">
        Rooms
      </p>

      <motion.div
        variants={listContainer}
        initial="hidden"
        animate="shown"
        className="min-h-0 flex-1 overflow-y-auto"
      >
        <AnimatePresence initial={false}>
          {rooms.map((room) => {
            const count = items.reduce(
              (n, i) => (i.roomId === room.id ? n + 1 : n),
              0,
            );
            const active = room.id === activeRoomId;

            return (
              <motion.button
                key={room.id}
                layout
                variants={listItem}
                exit={{ opacity: 0, x: -12, height: 0 }}
                transition={spring}
                whileTap={{ scale: 0.985 }}
                onClick={() => onSelect(room.id)}
                className={`relative flex w-full items-center justify-between overflow-hidden rounded-lg px-3 py-2.5 text-left transition ${
                  active ? "text-white" : "text-white/80 hover:bg-panel"
                }`}
              >
                {/* The selection glides between rooms rather than blinking. */}
                {active && (
                  <motion.span
                    layoutId="room-active"
                    transition={spring}
                    className="absolute inset-0 rounded-lg bg-accent-deep"
                  />
                )}

                <span className="relative truncate text-sm">{room.name}</span>
                <span
                  className={`relative ml-3 text-xs ${active ? "text-accent-soft" : "text-muted"}`}
                >
                  {count}
                </span>
              </motion.button>
            );
          })}
        </AnimatePresence>

        <AnimatePresence mode="wait" initial={false}>
          {adding ? (
            <div key="form">{form}</div>
          ) : (
            <motion.button
              key="add"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={() => setAdding(true)}
              className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-muted transition hover:bg-panel hover:text-white"
            >
              + Add room
            </motion.button>
          )}
        </AnimatePresence>
      </motion.div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-xs text-muted">Total</p>
        <p className="mt-0.5 text-2xl font-medium tracking-tight">
          {formatNaira(grandTotal(items))}
        </p>
        <motion.button
          onClick={onExport}
          whileTap={{ scale: 0.98 }}
          transition={snap}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg border border-line py-2 text-sm text-white/80 transition hover:border-muted hover:text-white"
        >
          <ExportIcon />
          Export / import
        </motion.button>

        {usage && (
          <p className="mt-2.5 text-[11px] text-muted">
            {formatBytes(usage.used)} stored on this device
          </p>
        )}
      </div>
    </div>
  );
}
