import { useState } from "react";
import { formatNaira } from "../lib/money";
import { grandTotal, useStore } from "../lib/store";
import type { Item, Room } from "../lib/types";

type Props = {
  rooms: Room[];
  items: Item[];
  activeRoomId?: string;
  onSelect: (roomId: string) => void;
  onExport: () => void;
};

export function RoomsPane({
  rooms,
  items,
  activeRoomId,
  onSelect,
  onExport,
}: Props) {
  const addRoom = useStore((s) => s.addRoom);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");

  async function commit() {
    const name = draft.trim();
    setDraft("");
    setAdding(false);
    if (!name) return;
    const room = await addRoom(name);
    onSelect(room.id);
  }

  return (
    <div className="flex h-full flex-col">
      <p className="px-1 pb-2 text-xs text-muted">Rooms</p>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {rooms.map((room) => {
          const count = items.reduce(
            (n, i) => (i.roomId === room.id ? n + 1 : n),
            0,
          );
          const active = room.id === activeRoomId;

          return (
            <button
              key={room.id}
              onClick={() => onSelect(room.id)}
              className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left transition ${
                active
                  ? "bg-accent-deep text-white"
                  : "text-white/80 hover:bg-panel"
              }`}
            >
              <span className="truncate text-sm">{room.name}</span>
              <span
                className={`ml-3 text-xs ${active ? "text-accent-soft" : "text-muted"}`}
              >
                {count}
              </span>
            </button>
          );
        })}

        {adding ? (
          <input
            autoFocus
            value={draft}
            placeholder="Room name"
            onChange={(e) => setDraft(e.target.value)}
            onBlur={commit}
            onKeyDown={(e) => {
              if (e.key === "Enter") commit();
              if (e.key === "Escape") {
                setDraft("");
                setAdding(false);
              }
            }}
            className="mt-1 w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
          />
        ) : (
          <button
            onClick={() => setAdding(true)}
            className="mt-1 w-full rounded-lg px-3 py-2 text-left text-sm text-muted transition hover:bg-panel hover:text-white"
          >
            + Add room
          </button>
        )}
      </div>

      <div className="mt-4 border-t border-line pt-4">
        <p className="text-xs text-muted">Total</p>
        <p className="text-2xl font-medium tracking-tight">
          {formatNaira(grandTotal(items))}
        </p>
        <button
          onClick={onExport}
          className="mt-3 w-full rounded-lg border border-line px-3 py-2 text-sm text-white/80 transition hover:border-muted hover:text-white"
        >
          Export
        </button>
      </div>
    </div>
  );
}
