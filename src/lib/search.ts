import { itemsInRoom } from "./store";
import type { Item, Room } from "./types";

export type Match = { item: Item; room: Room };

export type SearchResult = {
  /** Matches inside the room being viewed, in the room's own order. */
  inRoom: Item[];
  /** Matches anywhere else, so a dead end can still point somewhere. */
  elsewhere: Match[];
};

function hits(item: Item, query: string): boolean {
  if (item.name.toLowerCase().includes(query)) return true;
  return item.serial ? item.serial.toLowerCase().includes(query) : false;
}

/**
 * Names and serial numbers, in every room. A search that finds nothing here
 * still has somewhere to send you, so misses carry the rest of the house.
 */
export function searchItems(
  items: Item[],
  rooms: Room[],
  roomId: string,
  query: string,
): SearchResult {
  const q = query.trim().toLowerCase();
  if (!q) return { inRoom: itemsInRoom(items, roomId), elsewhere: [] };

  const byRoom = new Map(rooms.map((room) => [room.id, room]));
  const inRoom = itemsInRoom(items, roomId).filter((item) => hits(item, q));

  const elsewhere: Match[] = [];
  for (const item of items) {
    if (item.roomId === roomId || !hits(item, q)) continue;
    const room = byRoom.get(item.roomId);
    if (room) elsewhere.push({ item, room });
  }
  elsewhere.sort((a, b) => b.item.createdAt - a.item.createdAt);

  return { inRoom, elsewhere };
}
