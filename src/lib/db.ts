import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import type { Item, Photo, Room } from "./types";

interface RoomfulDB extends DBSchema {
  rooms: { key: string; value: Room };
  items: { key: string; value: Item; indexes: { byRoom: string } };
  photos: { key: string; value: Photo };
}

let connection: Promise<IDBPDatabase<RoomfulDB>> | null = null;

function db() {
  if (!connection) {
    connection = openDB<RoomfulDB>("roomful", 1, {
      upgrade(database) {
        database.createObjectStore("rooms", { keyPath: "id" });
        const items = database.createObjectStore("items", { keyPath: "id" });
        items.createIndex("byRoom", "roomId");
        database.createObjectStore("photos", { keyPath: "id" });
      },
    });
  }
  return connection;
}

export class QuotaError extends Error {
  constructor() {
    super("Storage is full. Export your inventory, then delete some items.");
    this.name = "QuotaError";
  }
}

async function guard<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (err) {
    if (err instanceof DOMException && err.name === "QuotaExceededError")
      throw new QuotaError();
    throw err;
  }
}

export const store = {
  async allRooms() {
    const rooms = await (await db()).getAll("rooms");
    return rooms.sort((a, b) => a.order - b.order);
  },

  async allItems() {
    return (await db()).getAll("items");
  },

  async itemsInRoom(roomId: string) {
    return (await db()).getAllFromIndex("items", "byRoom", roomId);
  },

  putRoom(room: Room) {
    return guard(async () => {
      await (await db()).put("rooms", room);
    });
  },

  putItem(item: Item) {
    return guard(async () => {
      await (await db()).put("items", item);
    });
  },

  putPhoto(photo: Photo) {
    return guard(async () => {
      await (await db()).put("photos", photo);
    });
  },

  async getPhoto(id: string) {
    return (await db()).get("photos", id);
  },

  async deletePhoto(id: string) {
    return (await db()).delete("photos", id);
  },

  async deleteItem(item: Item) {
    const database = await db();
    const tx = database.transaction(["items", "photos"], "readwrite");
    await tx.objectStore("items").delete(item.id);
    if (item.photoId) await tx.objectStore("photos").delete(item.photoId);
    await tx.done;
  },

  async deleteRoom(roomId: string) {
    const database = await db();
    const items = await database.getAllFromIndex("items", "byRoom", roomId);
    const tx = database.transaction(["rooms", "items", "photos"], "readwrite");
    await tx.objectStore("rooms").delete(roomId);
    for (const item of items) {
      await tx.objectStore("items").delete(item.id);
      if (item.photoId) await tx.objectStore("photos").delete(item.photoId);
    }
    await tx.done;
  },

  async clearAll() {
    const database = await db();
    const tx = database.transaction(["rooms", "items", "photos"], "readwrite");
    await tx.objectStore("rooms").clear();
    await tx.objectStore("items").clear();
    await tx.objectStore("photos").clear();
    await tx.done;
  },

  async usage() {
    if (!navigator.storage?.estimate) return null;
    const { usage = 0, quota = 0 } = await navigator.storage.estimate();
    return { used: usage, quota };
  },
};
