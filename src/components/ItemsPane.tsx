import { useMemo, useState } from "react";
import { Thumb } from "./Thumb";
import { formatNaira } from "../lib/money";
import type { Item, Room } from "../lib/types";

type Props = {
  room: Room;
  items: Item[];
  activeItemId?: string;
  onSelect: (itemId: string) => void;
  onCapture: () => void;
  onBack?: () => void;
};

export function ItemsPane({
  room,
  items,
  activeItemId,
  onSelect,
  onCapture,
  onBack,
}: Props) {
  const [query, setQuery] = useState("");

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, query]);

  const subtotal = items.reduce((sum, i) => sum + i.valueNaira, 0);

  return (
    <div className="flex h-full flex-col">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            {onBack && (
              <button
                onClick={onBack}
                aria-label="Back to rooms"
                className="text-muted transition hover:text-white"
              >
                <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
                  <path
                    d="M15 6l-6 6 6 6"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            )}
            <h2 className="truncate text-lg font-medium">{room.name}</h2>
          </div>
          <p className="mt-0.5 text-xs text-muted">
            {items.length} {items.length === 1 ? "item" : "items"} ·{" "}
            {formatNaira(subtotal)}
          </p>
        </div>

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
            className="w-32 rounded-lg border border-line bg-transparent py-1.5 pl-8 pr-2 text-sm outline-none transition placeholder:text-muted focus:w-44 focus:border-accent"
          />
        </div>
      </div>

      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
        {visible.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted">
            {items.length === 0
              ? "Nothing here yet. Photograph the first thing you see."
              : `Nothing matching "${query}".`}
          </p>
        ) : (
          visible.map((item) => {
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
          })
        )}
      </div>

      <button
        onClick={onCapture}
        className="mt-3 flex items-center justify-center gap-2 rounded-lg bg-accent py-2.5 text-sm font-medium text-white transition hover:bg-accent-deep"
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
          <path
            d="M4 8h3l1.5-2h7L17 8h3v11H4z"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle
            cx="12"
            cy="13"
            r="3.2"
            stroke="currentColor"
            strokeWidth="1.6"
          />
        </svg>
        Add item
      </button>
    </div>
  );
}
