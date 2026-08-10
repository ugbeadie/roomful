import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Thumb } from "./Thumb";
import { NoMatches } from "./NoMatches";
import { formatNaira } from "../lib/money";
import { searchItems } from "../lib/search";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { gridItem, listContainer, snap, spring, swap } from "../lib/motion";
import type { Item, Room } from "../lib/types";

type CaptureRequest = { initialName?: string };

type Props = {
  room: Room;
  rooms: Room[];
  /** Every item in the house — search reaches past this room. */
  allItems: Item[];
  items: Item[];
  activeItemId?: string;
  onSelect: (itemId: string) => void;
  onSelectElsewhere: (roomId: string, itemId: string) => void;
  onCapture: (req?: CaptureRequest) => void;
  onBack?: () => void;
  onDeleteRoom: () => void;
  onRenameRoom: (name: string) => void;
};

/** Three columns once the tiles would otherwise run off the bottom. */
const DENSE_AT = 40;

function CameraIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d="M2.5 7.5h3.4l1.7-2.6h8.8l1.7 2.6h3.4v12.2H2.5z" />
      <circle cx="12" cy="13.6" r="3.6" />
    </svg>
  );
}

function SearchIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden>
      <circle cx="11" cy="11" r="6" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M16 16l4 4"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ItemsPane({
  room,
  rooms,
  allItems,
  items,
  activeItemId,
  onSelect,
  onSelectElsewhere,
  onCapture,
  onBack,
  onDeleteRoom,
  onRenameRoom,
}: Props) {
  const isDesktop = useIsDesktop();
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(room.name);

  const { inRoom, elsewhere } = useMemo(
    () => searchItems(allItems, rooms, room.id, query),
    [allItems, rooms, room.id, query],
  );

  const subtotal = items.reduce((sum, i) => sum + i.valueNaira, 0);
  const columns = items.length > DENSE_AT ? 3 : 2;
  const searched = query.trim().length > 0;

  function closeSearch() {
    setQuery("");
    setSearching(false);
  }

  const tiles = (cols: number) => (
    <motion.div
      variants={listContainer}
      initial="hidden"
      animate="shown"
      className="grid gap-3"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      <AnimatePresence initial={false}>
        {inRoom.map((item) => {
          const active = item.id === activeItemId;
          return (
            <motion.button
              key={item.id}
              layout
              variants={gridItem}
              exit={{ opacity: 0, scale: 0.94 }}
              transition={spring}
              whileTap={{ scale: 0.96 }}
              onClick={() => onSelect(item.id)}
              className="flex flex-col gap-2 text-left"
            >
              <Thumb
                photoId={item.photoId}
                alt={item.name}
                className={`aspect-square w-full rounded-xl ${
                  active
                    ? "ring-2 ring-accent-soft ring-offset-2 ring-offset-page"
                    : ""
                }`}
              />
              <span className="line-clamp-2 text-[13.5px] font-medium leading-[1.28] tracking-[-0.005em] text-pretty">
                {item.name}
              </span>
              <span className="-mt-1.5 text-base font-semibold tracking-[-0.02em] tabular-nums">
                {formatNaira(item.valueNaira)}
              </span>
            </motion.button>
          );
        })}
      </AnimatePresence>
    </motion.div>
  );

  const noMatches = (
    <NoMatches
      query={query.trim()}
      elsewhere={elsewhere}
      onPhotograph={() => onCapture({ initialName: query.trim() })}
      onClear={closeSearch}
      onSelect={onSelectElsewhere}
    />
  );

  // An empty room happens on every new room, so it cannot read like an
  // announcement — it points at the camera and gets out of the way.
  const emptyRoom = (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={spring}
      className="flex h-full flex-col items-center justify-center gap-[22px] px-8 text-center"
    >
      <div className="flex h-24 w-24 items-center justify-center rounded-[20px] border-[1.5px] border-dashed border-line">
        <CameraIcon className="h-10 w-10 text-faint" />
      </div>
      <p className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-pretty">
        Start with the biggest thing in this room.
      </p>
      <p className="text-[14.5px] leading-[1.45] text-muted">
        Work down from there. You can fix the values later.
      </p>
    </motion.div>
  );

  const renameForm = (
    <motion.form
      key="rename"
      variants={swap}
      initial="hidden"
      animate="shown"
      exit="exit"
      onSubmit={(e) => {
        e.preventDefault();
        onRenameRoom(draft);
        setRenaming(false);
      }}
      className="flex min-w-0 flex-1 gap-2"
    >
      <input
        autoFocus
        value={draft}
        enterKeyHint="done"
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            setDraft(room.name);
            setRenaming(false);
          }
        }}
        className="min-w-0 flex-1 rounded-[10px] border border-line bg-raised px-2.5 py-1.5 text-base outline-none focus:border-accent-soft"
      />
      <motion.button
        type="submit"
        disabled={!draft.trim()}
        whileTap={{ scale: 0.95 }}
        transition={snap}
        className="shrink-0 rounded-[10px] bg-accent px-3 text-xs font-semibold text-white disabled:bg-hairline disabled:text-faint"
      >
        Rename
      </motion.button>
    </motion.form>
  );

  const deleteRoom = (
    <AnimatePresence mode="wait" initial={false}>
      {confirming ? (
        <motion.div
          key="confirm"
          variants={swap}
          initial="hidden"
          animate="shown"
          exit="exit"
          className="flex shrink-0 items-center gap-2"
        >
          <motion.button
            onClick={onDeleteRoom}
            whileTap={{ scale: 0.95 }}
            transition={snap}
            className="rounded-[10px] bg-danger-fill px-3 py-1.5 text-xs font-semibold text-white"
          >
            Delete room
          </motion.button>
          <motion.button
            onClick={() => setConfirming(false)}
            whileTap={{ scale: 0.95 }}
            transition={snap}
            className="rounded-[10px] border border-line px-3 py-1.5 text-xs"
          >
            Keep
          </motion.button>
        </motion.div>
      ) : (
        <motion.button
          key="delete"
          variants={swap}
          initial="hidden"
          animate="shown"
          exit="exit"
          onClick={() => setConfirming(true)}
          className="shrink-0 text-sm font-medium text-muted transition hover:text-danger"
        >
          Delete
        </motion.button>
      )}
    </AnimatePresence>
  );

  const searchField = (
    <div className="flex items-center gap-3.5">
      <div className="flex h-[46px] flex-1 items-center gap-2.5 rounded-xl border-[1.5px] border-accent-soft bg-raised px-3.5">
        <SearchIcon className="h-3.5 w-3.5 shrink-0 text-muted" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && closeSearch()}
          placeholder="Name or serial"
          className="min-w-0 flex-1 bg-transparent text-[15.5px] font-medium outline-none placeholder:font-normal placeholder:text-faint"
        />
        {query && (
          <button
            onClick={() => setQuery("")}
            aria-label="Clear"
            className="shrink-0 text-base text-faint"
          >
            ×
          </button>
        )}
      </div>
      <button
        onClick={closeSearch}
        className="shrink-0 text-[15px] font-medium text-accent-soft"
      >
        Cancel
      </button>
    </div>
  );

  if (!isDesktop) {
    return (
      <div className="relative flex h-full flex-col">
        {searching ? (
          <div className="shrink-0 px-[22px] pb-[18px] pt-0.5">
            {searchField}
            {searched && (
              <p className="mt-3.5 font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                Searched {allItems.length}{" "}
                {allItems.length === 1 ? "item" : "items"} in {rooms.length}{" "}
                {rooms.length === 1 ? "room" : "rooms"}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="flex shrink-0 items-center justify-between gap-3 px-[22px] pt-0.5">
              {onBack ? (
                <motion.button
                  onClick={onBack}
                  whileTap={{ scale: 0.94, x: -3 }}
                  transition={snap}
                  className="text-[15px] font-medium text-accent-soft"
                >
                  ← Rooms
                </motion.button>
              ) : (
                <span />
              )}

              <div className="flex shrink-0 items-center gap-4">
                <button
                  onClick={() => setSearching(true)}
                  aria-label="Search items"
                  className="text-muted"
                >
                  <SearchIcon className="h-[18px] w-[18px]" />
                </button>
                {!renaming && (
                  <button
                    onClick={() => {
                      setDraft(room.name);
                      setRenaming(true);
                    }}
                    className="text-sm font-medium text-muted"
                  >
                    Rename
                  </button>
                )}
                {deleteRoom}
              </div>
            </div>

            <div className="flex shrink-0 items-end justify-between gap-3.5 px-[22px] pb-4 pt-[18px]">
              <AnimatePresence mode="wait" initial={false}>
                {renaming ? (
                  renameForm
                ) : (
                  <motion.div
                    key="title"
                    variants={swap}
                    initial="hidden"
                    animate="shown"
                    exit="exit"
                    className="min-w-0"
                  >
                    <h1 className="truncate text-2xl font-semibold tracking-[-0.02em]">
                      {room.name}
                    </h1>
                    <p className="mt-[3px] text-[12.5px] text-muted">
                      {items.length === 0
                        ? "No items"
                        : `${items.length} ${items.length === 1 ? "item" : "items"}`}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>

              {!renaming && (
                <span
                  className={`shrink-0 text-[22px] font-semibold tracking-[-0.02em] tabular-nums ${
                    subtotal === 0 ? "text-ghost" : ""
                  }`}
                >
                  {formatNaira(subtotal)}
                </span>
              )}
            </div>
          </>
        )}

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-surface px-3.5 pb-36 pt-3.5">
          {items.length === 0 && !searched ? (
            emptyRoom
          ) : inRoom.length === 0 ? (
            <div className="px-[18px]">{noMatches}</div>
          ) : (
            tiles(columns)
          )}
        </div>

        {/* The shutter sits where the thumb already is. It steps aside while
            searching — that screen has its own two exits. */}
        {!searching && (
          <>
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-surface from-[62%] to-transparent"
              aria-hidden
            />

            <motion.button
              onClick={() => onCapture()}
              aria-label="Photograph an item"
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{
                type: "spring",
                stiffness: 420,
                damping: 20,
                delay: 0.1,
              }}
              whileTap={{ scale: 0.88 }}
              style={{ bottom: "calc(2.125rem + env(safe-area-inset-bottom))" }}
              className="absolute right-6 flex h-[72px] w-[72px] items-center justify-center rounded-full bg-accent text-white shadow-[0_10px_24px_-6px_rgba(43,55,214,.55)] active:bg-accent-hover"
            >
              <CameraIcon className="h-[26px] w-[26px]" />
            </motion.button>
          </>
        )}
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-line bg-surface px-[22px] py-[18px]">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0 flex-1">
            <AnimatePresence mode="wait" initial={false}>
              {renaming ? (
                renameForm
              ) : (
                <motion.div
                  key="title"
                  variants={swap}
                  initial="hidden"
                  animate="shown"
                  exit="exit"
                  className="min-w-0"
                >
                  <h1 className="truncate text-xl font-semibold tracking-[-0.02em]">
                    {room.name}
                  </h1>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    {items.length === 0
                      ? "No items"
                      : `${items.length} ${items.length === 1 ? "item" : "items"}`}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {!renaming && (
            <span
              className={`shrink-0 text-xl font-semibold tracking-[-0.02em] tabular-nums ${
                subtotal === 0 ? "text-ghost" : ""
              }`}
            >
              {formatNaira(subtotal)}
            </span>
          )}
        </div>

        <div className="mt-3.5 flex items-center gap-4">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === "Escape" && setQuery("")}
              placeholder="Search names and serials, every room"
              className="w-full rounded-[10px] border border-line bg-raised py-2 pl-9 pr-3 text-sm outline-none transition placeholder:text-faint focus:border-accent-soft"
            />
          </div>

          {!renaming && (
            <button
              onClick={() => {
                setDraft(room.name);
                setRenaming(true);
              }}
              className="shrink-0 text-sm font-medium text-muted transition hover:text-ink"
            >
              Rename
            </button>
          )}
          {deleteRoom}
        </div>

        {searched && (
          <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.13em] text-faint">
            Searched {allItems.length}{" "}
            {allItems.length === 1 ? "item" : "items"} in {rooms.length}{" "}
            {rooms.length === 1 ? "room" : "rooms"}
          </p>
        )}
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-[22px] py-[18px]">
        {items.length === 0 && !searched ? (
          emptyRoom
        ) : inRoom.length === 0 ? (
          <div className="max-w-md">{noMatches}</div>
        ) : (
          tiles(4)
        )}
      </div>

      <div className="shrink-0 border-t border-line px-[22px] py-3.5">
        <motion.button
          onClick={() => onCapture()}
          whileTap={{ scale: 0.98 }}
          transition={snap}
          className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-accent py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover"
        >
          <CameraIcon className="h-5 w-5" />
          Add an item
        </motion.button>
      </div>
    </div>
  );
}
