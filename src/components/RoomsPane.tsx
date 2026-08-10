import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { formatNaira } from "../lib/money";
import { grandTotal, lastChange, roomTotal, useStore } from "../lib/store";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { formatBytes, useStorageUsage } from "../hooks/useStorageUsage";
import { listContainer, listItem, reveal, snap, spring } from "../lib/motion";
import { Wordmark } from "./Wordmark";
import type { Item, Room } from "../lib/types";

type Props = {
  rooms: Room[];
  items: Item[];
  activeRoomId?: string;
  onSelect: (roomId: string) => void;
  onExport: () => void;
};

const countLabel = (n: number) =>
  n === 0 ? "Nothing here yet" : `${n} ${n === 1 ? "item" : "items"}`;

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

  const changed = lastChange(items);
  const changedLabel =
    changed === null
      ? null
      : new Date(changed).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "short",
        });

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
      <div className="flex gap-2 pb-2.5">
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
          className="min-w-0 flex-1 rounded-[10px] border border-line bg-raised px-3 py-2.5 text-sm outline-none placeholder:text-faint focus:border-accent-soft"
        />
        <motion.button
          type="submit"
          disabled={!draft.trim()}
          whileTap={{ scale: 0.95 }}
          transition={snap}
          className="shrink-0 rounded-[10px] bg-accent px-4 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint"
        >
          Add
        </motion.button>
      </div>
    </motion.form>
  );

  const storageLine = usage && (
    <p className="font-mono text-[11px] text-muted">
      {formatBytes(usage.used)} stored on this device
    </p>
  );

  if (!isDesktop) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex shrink-0 items-center justify-between px-[22px] pt-1.5">
          <Wordmark />
          <button
            onClick={onExport}
            className="text-sm font-medium text-accent-soft transition hover:text-accent-soft-hover"
          >
            Export
          </button>
        </div>

        <div className="shrink-0 px-[22px] pb-[22px] pt-6">
          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
            Everything, at your values
          </p>
          <motion.p
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={spring}
            className="mt-1.5 text-[46px] font-semibold leading-[1.05] tracking-[-0.03em] tabular-nums"
          >
            {formatNaira(grandTotal(items))}
          </motion.p>
          <p className="mt-1.5 text-[13px] text-muted">
            {countLabel(items.length)} in {rooms.length}{" "}
            {rooms.length === 1 ? "room" : "rooms"}
            {changedLabel && ` · last change ${changedLabel}`}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-surface">
          <motion.div variants={listContainer} initial="hidden" animate="shown">
            <AnimatePresence initial={false}>
              {rooms.map((room) => {
                const count = items.reduce(
                  (n, i) => (i.roomId === room.id ? n + 1 : n),
                  0,
                );
                const total = roomTotal(items, room.id);
                return (
                  <motion.button
                    key={room.id}
                    layout
                    variants={listItem}
                    exit={{ opacity: 0, x: -16, height: 0 }}
                    transition={spring}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => onSelect(room.id)}
                    className="flex w-full items-center gap-3.5 overflow-hidden border-b border-hairline px-[22px] py-[17px] text-left active:bg-hairline"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-base font-semibold tracking-[-0.01em]">
                        {room.name}
                      </span>
                      <span className="mt-[3px] block text-[12.5px] text-muted">
                        {countLabel(count)}
                      </span>
                    </span>
                    {/* Names get the ellipsis; figures never truncate. */}
                    <span
                      className={`shrink-0 text-[19px] font-semibold tracking-[-0.02em] tabular-nums ${
                        total === 0 ? "text-ghost" : ""
                      }`}
                    >
                      {formatNaira(total)}
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </motion.div>

          <p className="px-[22px] py-4 text-[12.5px] text-muted">
            Rooms stay in the order you made them.
          </p>
        </div>

        <div className="shrink-0 border-t border-line bg-surface px-[22px] pb-[calc(1.875rem+env(safe-area-inset-bottom))] pt-3.5">
          <AnimatePresence>{adding && form}</AnimatePresence>

          <motion.button
            onClick={() => setAdding(true)}
            whileTap={{ scale: 0.98 }}
            transition={snap}
            className="h-[54px] w-full rounded-[14px] bg-accent text-base font-semibold text-white transition hover:bg-accent-hover"
          >
            Add a room
          </motion.button>

          {storageLine && <div className="mt-3 text-center">{storageLine}</div>}
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <p className="shrink-0 px-5 pb-3 pt-[18px] font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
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
                className={`relative flex w-full items-center gap-3 overflow-hidden px-5 py-3 text-left transition ${
                  active ? "" : "hover:bg-hairline"
                }`}
              >
                {/* The selection glides between rooms rather than blinking. */}
                {active && (
                  <motion.span
                    layoutId="room-active"
                    transition={spring}
                    className="absolute inset-0 border-l-[3px] border-accent-soft bg-accent-tint"
                  />
                )}

                <span className="relative min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium">
                    {room.name}
                  </span>
                  <span className="mt-0.5 block text-xs text-muted">
                    {countLabel(count)}
                  </span>
                </span>
                <span
                  className={`relative shrink-0 text-sm font-semibold tabular-nums ${
                    roomTotal(items, room.id) === 0
                      ? "text-ghost"
                      : active
                        ? "text-accent-soft"
                        : "text-secondary"
                  }`}
                >
                  {formatNaira(roomTotal(items, room.id))}
                </span>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </motion.div>

      <div className="shrink-0 border-t border-hairline px-5 pb-5 pt-3.5">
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
              className="text-sm font-semibold text-accent-soft transition hover:text-accent-soft-hover"
            >
              + Add a room
            </motion.button>
          )}
        </AnimatePresence>

        {storageLine && <div className="mt-3">{storageLine}</div>}
      </div>
    </div>
  );
}
