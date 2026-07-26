import { useEffect, useState } from "react";
import { RoomsPane } from "./components/RoomsPane";
import { useStore } from "./lib/store";

export default function App() {
  const load = useStore((s) => s.load);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const loaded = useStore((s) => s.loaded);

  const [activeRoomId, setActiveRoomId] = useState<string>();

  useEffect(() => {
    load();
  }, [load]);

  if (!loaded) return <div className="p-8 text-sm text-muted">Loading…</div>;

  return (
    <div className="h-full max-w-[200px] p-5">
      <RoomsPane
        rooms={rooms}
        items={items}
        activeRoomId={activeRoomId}
        onSelect={setActiveRoomId}
        onExport={() => alert("Export comes later")}
      />
    </div>
  );
}
