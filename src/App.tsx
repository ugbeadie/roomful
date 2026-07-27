import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { RoomsPane } from "./components/RoomsPane";
import { ItemsPane } from "./components/ItemsPane";
import { DetailPane } from "./components/DetailPane";
import { CaptureSheet } from "./components/CaptureSheet";
import { EmptyState } from "./components/EmptyState";
import { useIsDesktop } from "./hooks/useMediaQuery";
import { itemsInRoom, useStore } from "./lib/store";

export default function App() {
  const { roomId, itemId } = useParams();
  const navigate = useNavigate();
  const isDesktop = useIsDesktop();

  const load = useStore((s) => s.load);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const loaded = useStore((s) => s.loaded);
  const removeRoom = useStore((s) => s.removeRoom);
  const renameRoom = useStore((s) => s.renameRoom);

  const [capturing, setCapturing] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (isDesktop && loaded && !roomId && rooms.length > 0) {
      navigate(`/r/${rooms[0].id}`, { replace: true });
    }
  }, [isDesktop, loaded, roomId, rooms, navigate]);

  if (!loaded) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  if (rooms.length === 0) {
    return (
      <div className="h-full px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
        <EmptyState onCreated={(id) => navigate(`/r/${id}`)} />
      </div>
    );
  }

  const room = rooms.find((r) => r.id === roomId);
  const item = items.find((i) => i.id === itemId);

  const roomsPane = (
    <RoomsPane
      rooms={rooms}
      items={items}
      activeRoomId={roomId}
      onSelect={(id) => navigate(`/r/${id}`)}
      onExport={() => navigate("/export")}
    />
  );

  const itemsPane = room ? (
    <ItemsPane
      room={room}
      items={itemsInRoom(items, room.id)}
      activeItemId={itemId}
      onSelect={(id) => navigate(`/r/${room.id}/${id}`)}
      onCapture={() => setCapturing(true)}
      onBack={isDesktop ? undefined : () => navigate("/")}
      onRenameRoom={(name) => renameRoom(room.id, name)}
      onDeleteRoom={async () => {
        await removeRoom(room.id);
        navigate("/", { replace: true });
      }}
    />
  ) : null;

  return (
    <>
      {isDesktop ? (
        <div className="grid h-full grid-cols-[190px_minmax(0,1fr)_320px] gap-6 p-6">
          <div className="min-h-0">{roomsPane}</div>

          <div className="min-h-0 border-x border-line px-6">
            {itemsPane ?? <p className="text-sm text-muted">Pick a room.</p>}
          </div>

          <div className="min-h-0">
            {item ? (
              <DetailPane
                key={item.id}
                item={item}
                onDeleted={() => navigate(`/r/${roomId}`, { replace: true })}
              />
            ) : (
              <p className="text-sm text-muted">
                Select an item to edit its details.
              </p>
            )}
          </div>
        </div>
      ) : (
        <div className="h-full px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]">
          {item ? (
            <DetailPane
              key={item.id}
              item={item}
              onClose={() => navigate(`/r/${roomId}`)}
              onDeleted={() => navigate(`/r/${roomId}`, { replace: true })}
            />
          ) : room ? (
            itemsPane
          ) : (
            roomsPane
          )}
        </div>
      )}

      {capturing && room && (
        <CaptureSheet room={room} onClose={() => setCapturing(false)} />
      )}
    </>
  );
}
