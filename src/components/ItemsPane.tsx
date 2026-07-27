import { useMemo, useState } from "react";
import { Thumb } from "./Thumb";
import { formatNaira } from "../lib/money";
import { useIsDesktop } from "../hooks/useMediaQuery";
import type { Item, Room } from "../lib/types";

type Props = {
  room: Room;
  items: Item[];
  activeItemId?: string;
  onSelect: (itemId: string) => void;
  onCapture: () => void;
  onBack?: () => void;
  onDeleteRoom: () => void;
  onRenameRoom: (name: string) => void;
};

function CameraIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M4 8h3l1.5-2h7L17 8h3v11H4z"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="13" r="3.2" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function FileIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className}>
      <path
        d="M12 4v11m0-11l-4 4m4-4l4 4"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ItemsPane({
  room,
  items,
  activeItemId,
  onSelect,
  onCapture,
  onBack,
  onDeleteRoom,
  onRenameRoom,
}: Props) {
  const isDesktop = useIsDesktop();
  const [query, setQuery] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(room.name);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, query]);

  const subtotal = items.reduce((sum, i) => sum + i.valueNaira, 0);

  const heading = (
    <div className="min-w-0">
      <div className="flex items-center gap-2">
        {onBack && (
          <button
            onClick={onBack}
            aria-label="Back to rooms"
            className="-ml-1 shrink-0 text-muted transition hover:text-white"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </button>
        )}

        {renaming ? (
          <form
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
              className="min-w-0 flex-1 rounded-lg border border-line bg-panel px-2.5 py-1.5 text-base outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="shrink-0 rounded-lg bg-accent px-3 text-xs font-medium text-white disabled:opacity-40"
            >
              Rename
            </button>
          </form>
        ) : (
          <button
            onClick={() => {
              setDraft(room.name);
              setRenaming(true);
            }}
            title="Rename room"
            className={`group flex min-w-0 items-center gap-1.5 truncate font-medium ${
              isDesktop ? "text-lg" : "text-2xl tracking-tight"
            }`}
          >
            <span className="truncate">{room.name}</span>
            <svg
              viewBox="0 0 24 24"
              fill="none"
              className="h-4 w-4 shrink-0 text-muted opacity-0 transition group-hover:opacity-100"
            >
              <path
                d="M4 20h4l10-10-4-4L4 16z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinejoin="round"
              />
              <path d="M13.5 6.5l4 4" stroke="currentColor" strokeWidth="1.6" />
            </svg>
          </button>
        )}
      </div>
      <p className={`text-xs text-muted ${isDesktop ? "mt-0.5" : "mt-1.5"}`}>
        {items.length} {items.length === 1 ? "item" : "items"} ·{" "}
        {formatNaira(subtotal)}
      </p>
    </div>
  );

  const deleteRoom = confirming ? (
    <div className="flex shrink-0 items-center gap-2">
      <button
        onClick={onDeleteRoom}
        className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white"
      >
        Delete room
      </button>
      <button
        onClick={() => setConfirming(false)}
        className="rounded-lg border border-line px-3 py-1.5 text-xs text-white/80"
      >
        Keep
      </button>
    </div>
  ) : (
    <button
      onClick={() => setConfirming(true)}
      aria-label={`Delete ${room.name}`}
      className="shrink-0 rounded-lg p-2 text-muted transition hover:text-red-400"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </button>
  );

  const empty = (
    <p className="py-12 text-center text-sm text-muted">
      {items.length === 0
        ? "Nothing here yet. Photograph the first thing you see."
        : `Nothing matching "${query}".`}
    </p>
  );

  if (!isDesktop) {
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-start justify-between gap-3">
          {heading}
          {deleteRoom}
        </div>

        <div className="-mx-1 mt-5 min-h-0 flex-1 overflow-y-auto px-1 pb-24">
          {visible.length === 0 ? (
            empty
          ) : (
            <div className="grid grid-cols-2 gap-3">
              {visible.map((item) => (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className="text-left"
                >
                  <Thumb
                    photoId={item.photoId}
                    alt={item.name}
                    className="aspect-square w-full rounded-xl"
                  />
                  <p className="mt-2 truncate text-sm font-medium">
                    {item.name}
                  </p>
                  <p className="text-xs text-muted">
                    {formatNaira(item.valueNaira)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={onCapture}
          aria-label="Add item"
          style={{ bottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
          className="fixed right-6 flex h-14 w-14 items-center justify-center rounded-full bg-accent text-white shadow-lg shadow-black/40 active:bg-accent-deep"
        >
          <CameraIcon className="h-6 w-6" />
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="mb-4 flex items-start justify-between gap-3">
        {heading}

        <div className="relative shrink-0">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          >
            <circle
              cx="11"
              cy="11"
              r="6"
              stroke="currentColor"
              strokeWidth="1.8"
            />
            <path
              d="M16 16l4 4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="w-32 rounded-lg border border-line bg-transparent py-1.5 pl-8 pr-2 text-sm outline-none transition placeholder:text-muted focus:w-48 focus:border-accent"
          />
        </div>

        {deleteRoom}
      </div>

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {visible.length === 0
          ? empty
          : visible.map((item) => {
              const active = item.id === activeItemId;
              return (
                <button
                  key={item.id}
                  onClick={() => onSelect(item.id)}
                  className={`flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition ${
                    active ? "bg-accent-deep" : "hover:bg-panel"
                  }`}
                >
                  <Thumb
                    photoId={item.photoId}
                    alt={item.name}
                    className="h-9 w-9 shrink-0"
                  />
                  <span className="min-w-0 flex-1 truncate text-sm">
                    {item.name}
                  </span>
                  <span
                    className={`text-sm ${active ? "text-accent-soft" : "text-muted"}`}
                  >
                    {formatNaira(item.valueNaira)}
                  </span>
                </button>
              );
            })}
      </div>

      <button
        onClick={onCapture}
        className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-medium text-white transition hover:bg-accent-deep"
      >
        <FileIcon className="h-4 w-4" />
        Add item
      </button>
    </div>
  );
}
