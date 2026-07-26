import { useEffect, useState } from "react";
import { RoomsPane } from "./components/RoomsPane";
import { ItemsPane } from "./components/ItemsPane";
import { DetailPane } from "./components/DetailPane";
import { CaptureSheet } from "./components/CaptureSheet";
import { itemsInRoom, useStore } from "./lib/store";

export default function App() {
  const load = useStore((s) => s.load);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const loaded = useStore((s) => s.loaded);

  const [activeRoomId, setActiveRoomId] = useState<string>();
  const [activeItemId, setActiveItemId] = useState<string>();
  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  if (!loaded) return <div className="p-8 text-sm text-muted">Loading…</div>;

  const room = rooms.find((r) => r.id === activeRoomId);
  const item = items.find((i) => i.id === activeItemId);

  return (
    <div className="grid h-full grid-cols-[170px_minmax(0,1fr)_300px] gap-5 p-5">
      <RoomsPane
        rooms={rooms}
        items={items}
        activeRoomId={activeRoomId}
        onSelect={(id) => {
          setActiveRoomId(id);
          setActiveItemId(undefined);
        }}
        onExport={() => alert("Export comes later")}
      />

      <div className="min-h-0 border-x border-line px-5">
        {room ? (
          <ItemsPane
            room={room}
            items={itemsInRoom(items, room.id)}
            activeItemId={activeItemId}
            onSelect={setActiveItemId}
            onCapture={() => setCapturing(true)}
          />
        ) : (
          <p className="text-sm text-muted">Pick a room.</p>
        )}
      </div>

      <div className="min-h-0">
        {item ? (
          <DetailPane
            key={item.id}
            item={item}
            onDeleted={() => setActiveItemId(undefined)}
          />
        ) : (
          <p className="text-sm text-muted">
            Select an item to edit its details.
          </p>
        )}
      </div>

      {capturing && room && (
        <CaptureSheet room={room} onClose={() => setCapturing(false)} />
      )}
    </div>
  );
}
