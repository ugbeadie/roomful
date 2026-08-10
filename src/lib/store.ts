import { create } from "zustand";
import { QuotaError, store as db } from "./db";
import { releasePhotoUrl } from "../hooks/usePhotoUrl";
import { newId } from "./id";
import type { Item, Photo, Room } from "./types";

/** Running out of room is the one failure worth its own screen. */
export type ErrorKind = "quota" | "generic";

type State = {
  rooms: Room[];
  items: Item[];
  loaded: boolean;
  error: string | null;
  errorKind: ErrorKind | null;
};

type Actions = {
  load: () => Promise<void>;
  addRoom: (name: string) => Promise<Room>;
  renameRoom: (id: string, name: string) => Promise<void>;
  removeRoom: (id: string) => Promise<void>;
  addItem: (input: {
    roomId: string;
    name: string;
    valueNaira: number;
    photo?: Photo;
    serial?: string;
    purchaseDate?: string;
  }) => Promise<void>;
  updateItem: (id: string, patch: Partial<Item>) => Promise<void>;
  replacePhoto: (itemId: string, photo: Photo) => Promise<void>;
  removeItem: (id: string) => Promise<void>;
  clearError: () => void;
};

export const useStore = create<State & Actions>((set, get) => ({
  rooms: [],
  items: [],
  loaded: false,
  error: null,
  errorKind: null,

  async load() {
    const [rooms, items] = await Promise.all([db.allRooms(), db.allItems()]);
    set({ rooms, items, loaded: true });
  },

  async addRoom(name) {
    const room: Room = {
      id: newId(),
      name: name.trim(),
      order: get().rooms.length,
      createdAt: Date.now(),
    };
    await db.putRoom(room);
    set({ rooms: [...get().rooms, room] });
    return room;
  },

  async renameRoom(id, name) {
    const room = get().rooms.find((r) => r.id === id);
    const trimmed = name.trim();
    if (!room || !trimmed || trimmed === room.name) return;
    const next = { ...room, name: trimmed };
    await db.putRoom(next);
    set({ rooms: get().rooms.map((r) => (r.id === id ? next : r)) });
  },

  async removeRoom(id) {
    const doomed = get().items.filter((i) => i.roomId === id);
    await db.deleteRoom(id);
    for (const item of doomed) if (item.photoId) releasePhotoUrl(item.photoId);
    set({
      rooms: get().rooms.filter((r) => r.id !== id),
      items: get().items.filter((i) => i.roomId !== id),
    });
  },

  async addItem({ roomId, name, valueNaira, photo, serial, purchaseDate }) {
    try {
      if (photo) await db.putPhoto(photo);
      const item: Item = {
        id: newId(),
        roomId,
        name: name.trim(),
        valueNaira,
        photoId: photo?.id,
        serial: serial?.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await db.putItem(item);
      set({ items: [...get().items, item] });
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not save that item",
        errorKind: err instanceof QuotaError ? "quota" : "generic",
      });
    }
  },

  async updateItem(id, patch) {
    const current = get().items.find((i) => i.id === id);
    if (!current) return;
    const next = { ...current, ...patch, updatedAt: Date.now() };
    await db.putItem(next);
    set({ items: get().items.map((i) => (i.id === id ? next : i)) });
  },

  async replacePhoto(itemId, photo) {
    const item = get().items.find((i) => i.id === itemId);
    if (!item) return;
    const previousPhotoId = item.photoId;

    try {
      await db.putPhoto(photo);
      const next = { ...item, photoId: photo.id, updatedAt: Date.now() };
      await db.putItem(next);
      set({ items: get().items.map((i) => (i.id === itemId ? next : i)) });

      if (previousPhotoId) {
        await db.deletePhoto(previousPhotoId);
        releasePhotoUrl(previousPhotoId);
      }
    } catch (err) {
      set({
        error: err instanceof Error ? err.message : "Could not save that photo",
        errorKind: err instanceof QuotaError ? "quota" : "generic",
      });
    }
  },

  async removeItem(id) {
    const item = get().items.find((i) => i.id === id);
    if (!item) return;
    await db.deleteItem(item);
    if (item.photoId) releasePhotoUrl(item.photoId);
    set({ items: get().items.filter((i) => i.id !== id) });
  },

  clearError: () => set({ error: null, errorKind: null }),
}));

export const roomTotal = (items: Item[], roomId: string) =>
  items.reduce((sum, i) => (i.roomId === roomId ? sum + i.valueNaira : sum), 0);

export const grandTotal = (items: Item[]) =>
  items.reduce((sum, i) => sum + i.valueNaira, 0);

/** When the inventory last moved. Null while there is nothing in it. */
export const lastChange = (items: Item[]): number | null =>
  items.reduce<number | null>(
    (latest, i) => (latest === null || i.updatedAt > latest ? i.updatedAt : latest),
    null,
  );

export const itemsInRoom = (items: Item[], roomId: string) =>
  items
    .filter((i) => i.roomId === roomId)
    .sort((a, b) => b.createdAt - a.createdAt);
