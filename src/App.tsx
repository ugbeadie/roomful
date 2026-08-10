import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { RoomsPane } from "./components/RoomsPane";
import { ItemsPane } from "./components/ItemsPane";
import { DetailPane } from "./components/DetailPane";
import { CaptureSheet } from "./components/CaptureSheet";
import { EmptyState } from "./components/EmptyState";
import { SkeletonScreen } from "./components/Skeletons";
import { TopBar } from "./components/TopBar";
import { useIsDesktop } from "./hooks/useMediaQuery";
import { glide, spring } from "./lib/motion";
import { grandTotal, itemsInRoom, useStore } from "./lib/store";

const paneVariants = {
  enter: (dir: number) => ({ opacity: 0, x: dir > 0 ? 40 : -40 }),
  center: { opacity: 1, x: 0, transition: glide },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir > 0 ? -32 : 32,
    transition: { duration: 0.18 },
  }),
};

/** Capture can arrive with a name already in mind — from a search that missed. */
export type CaptureRequest = { initialName?: string };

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

  const [capturing, setCapturing] = useState<CaptureRequest | null>(null);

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

  if (!loaded) return <SkeletonScreen />;

  if (rooms.length === 0) {
    return (
      <div className="h-full pt-[env(safe-area-inset-top)]">
        <EmptyState onCreated={(id) => navigate(`/r/${id}`)} />
      </div>
    );
  }

  const room = rooms.find((r) => r.id === roomId);
  const item = items.find((i) => i.id === itemId);
  const itemRoom = item ? rooms.find((r) => r.id === item.roomId) : undefined;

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
      rooms={rooms}
      allItems={items}
      items={itemsInRoom(items, room.id)}
      activeItemId={itemId}
      onSelect={(id) => navigate(`/r/${room.id}/${id}`)}
      onSelectElsewhere={(rid, iid) => navigate(`/r/${rid}/${iid}`)}
      onCapture={(req) => setCapturing(req ?? {})}
      onBack={isDesktop ? undefined : () => navigate("/")}
      onRenameRoom={(name) => renameRoom(room.id, name)}
      onDeleteRoom={async () => {
        await removeRoom(room.id);
        navigate("/", { replace: true });
      }}
    />
  ) : null;

  const placeholder = (text: string) => (
    <div className="grid h-full place-items-center px-6">
      <p className="max-w-[26ch] text-center font-mono text-[11px] uppercase leading-[1.9] tracking-[0.14em] text-muted">
        {text}
      </p>
    </div>
  );

  return (
    <>
      {isDesktop ? (
        <div className="flex h-full flex-col">
          <TopBar
            total={grandTotal(items)}
            onExport={() => navigate("/export")}
          />

          {/* Flush panes: no gap, no container padding. Each pane draws the
              rule on its own right edge and owns its internal scroll. */}
          <div className="flex min-h-0 flex-1">
            <div className="min-h-0 w-72 shrink-0 border-r border-line bg-surface">
              {roomsPane}
            </div>

            {/* The items take the room that is going spare; the form is a
                form, and stays a form's width. */}
            <div className="min-h-0 min-w-0 flex-1 border-r border-line">
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={room?.id ?? "none"}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.2 }}
                  className="h-full"
                >
                  {itemsPane ?? placeholder("No room selected")}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="min-h-0 w-100 shrink-0 bg-surface">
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
                      roomName={itemRoom?.name ?? "Room"}
                      onDeleted={() =>
                        navigate(`/r/${roomId}`, { replace: true })
                      }
                    />
                  </motion.div>
                ) : (
                  <motion.div
                    key="none"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="h-full"
                  >
                    {placeholder("Select an item to edit")}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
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
              className="absolute inset-0 pt-[env(safe-area-inset-top)]"
            >
              {item ? (
                <DetailPane
                  item={item}
                  roomName={itemRoom?.name ?? "Room"}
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
          <CaptureSheet
            room={room}
            initialName={capturing.initialName}
            onClose={() => setCapturing(null)}
          />
        )}
      </AnimatePresence>
    </>
  );
}
