import { store as db } from "./db";
import { releaseAllPhotoUrls } from "../hooks/usePhotoUrl";
import type { Item, Room } from "./types";

const FORMAT = "roomful-backup";
const VERSION = 1;

type BackupPhoto = {
  id: string;
  width: number;
  height: number;
  dataUrl: string;
};

type Backup = {
  format: string;
  version: number;
  createdAt: string;
  rooms: Room[];
  items: Item[];
  photos: BackupPhoto[];
};

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () =>
      reject(new Error("Could not read one of the photos"));
    reader.readAsDataURL(blob);
  });
}

async function dataUrlToBlob(dataUrl: string): Promise<Blob> {
  const response = await fetch(dataUrl);
  return response.blob();
}

export async function createBackup(
  onProgress?: (done: number, total: number) => void,
): Promise<Blob> {
  const [rooms, items] = await Promise.all([db.allRooms(), db.allItems()]);
  const photoIds = items
    .map((i) => i.photoId)
    .filter((id): id is string => Boolean(id));

  const photos: BackupPhoto[] = [];
  for (let i = 0; i < photoIds.length; i++) {
    const photo = await db.getPhoto(photoIds[i]);
    if (photo) {
      photos.push({
        id: photo.id,
        width: photo.width,
        height: photo.height,
        dataUrl: await blobToDataUrl(photo.blob),
      });
    }
    onProgress?.(i + 1, photoIds.length);
  }

  const backup: Backup = {
    format: FORMAT,
    version: VERSION,
    createdAt: new Date().toISOString(),
    rooms,
    items,
    photos,
  };

  return new Blob([JSON.stringify(backup)], { type: "application/json" });
}

export type RestoreMode = "merge" | "replace";

export type RestoreResult = {
  rooms: number;
  items: number;
  photos: number;
  mergedRooms: number;
};

const key = (name: string) => name.trim().toLowerCase();

export async function restoreBackup(
  file: File,
  mode: RestoreMode,
): Promise<RestoreResult> {
  const text = await file.text();

  let data: Backup;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("That file is not valid JSON");
  }

  if (data?.format !== FORMAT)
    throw new Error("That is not a Roomful backup file");
  if (data.version > VERSION)
    throw new Error("That backup was made by a newer version of Roomful");
  if (!Array.isArray(data.rooms) || !Array.isArray(data.items)) {
    throw new Error("That backup is missing rooms or items");
  }

  const photos = Array.isArray(data.photos) ? data.photos : [];

  if (mode === "replace") {
    await db.clearAll();
    releaseAllPhotoUrls();
  }

  for (const photo of photos) {
    const blob = await dataUrlToBlob(photo.dataUrl);
    await db.putPhoto({
      id: photo.id,
      blob,
      width: photo.width,
      height: photo.height,
      bytes: blob.size,
    });
  }

  const existing = await db.allRooms();
  const byName = new Map(existing.map((room) => [key(room.name), room]));
  const roomIdMap = new Map<string, string>();
  let mergedRooms = 0;
  let order = existing.length;

  for (const room of data.rooms) {
    const match = byName.get(key(room.name));
    if (match) {
      roomIdMap.set(room.id, match.id);
      mergedRooms++;
    } else {
      const created = { ...room, order: order++ };
      await db.putRoom(created);
      byName.set(key(created.name), created);
      roomIdMap.set(room.id, created.id);
    }
  }

  for (const item of data.items) {
    await db.putItem({
      ...item,
      roomId: roomIdMap.get(item.roomId) ?? item.roomId,
    });
  }

  return {
    rooms: data.rooms.length,
    items: data.items.length,
    photos: photos.length,
    mergedRooms,
  };
}
