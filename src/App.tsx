import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { RoomsPane } from "./components/RoomsPane";
import { ItemsPane } from "./components/ItemsPane";
import { DetailPane } from "./components/DetailPane";
import { CaptureSheet } from "./components/CaptureSheet";
import { EmptyState } from "./components/EmptyState";
import { useIsDesktop } from "./hooks/useMediaQuery";
import { glide, spring } from "./lib/motion";
import { itemsInRoom, useStore } from "./lib/store";

const paneVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
  center: { opacity: 1, x: 0, transition: glide },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -32 : 32,
    transition: { duration: 0.18 },
  }),
};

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

  // Mobile panes stack rooms → items → detail. Which way the incoming pane
  // slides in from depends on whether we went deeper or came back.
  const depth = itemId ? 2 : roomId ? 1 : 0;
  const [seen, setSeen] = useState({ depth, direction: 1 });
  if (seen.depth !== depth) {
    setSeen({ depth, direction: depth > seen.depth ? 1 : -1 });
  }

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
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.15 }}
        className="grid h-full place-items-center text-sm text-muted"
      >
        Loading…
      </motion.div>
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
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={room?.id ?? "none"}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                {itemsPane ?? (
                  <p className="text-sm text-muted">Pick a room.</p>
                )}
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="min-h-0">
            <AnimatePresence mode="wait" initial={false}>
              {item ? (
                <motion.div
                  key={item.id}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={spring}
                  className="h-full"
                >
                  <DetailPane
                    item={item}
                    onDeleted={() => navigate(`/r/${roomId}`, { replace: true })}
                  />
                </motion.div>
              ) : (
                <motion.p
                  key="none"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="text-sm text-muted"
                >
                  Select an item to edit its details.
                </motion.p>
              )}
            </AnimatePresence>
          </div>
        </div>
      ) : (
        <div className="relative h-full overflow-hidden">
          <AnimatePresence initial={false} custom={seen.direction}>
            <motion.div
              key={item ? `item-${item.id}` : room ? `room-${room.id}` : "rooms"}
              custom={seen.direction}
              variants={paneVariants}
              initial="enter"
              animate="center"
              exit="exit"
              className="absolute inset-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))]"
            >
              {item ? (
                <DetailPane
                  item={item}
                  onClose={() => navigate(`/r/${roomId}`)}
                  onDeleted={() => navigate(`/r/${roomId}`, { replace: true })}
                />
              ) : room ? (
                itemsPane
              ) : (
                roomsPane
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      )}

      <AnimatePresence>
        {capturing && room && (
          <CaptureSheet room={room} onClose={() => setCapturing(false)} />
        )}
      </AnimatePresence>
    </>
  );
}
