import { store as db } from "./db";
import { newId } from "./id";
import type { Item, Photo, Room } from "./types";

const TILES = [
  "#1e3a5f",
  "#3f3a2e",
  "#2e3f36",
  "#3f2e36",
  "#2e2e3f",
  "#3f352e",
];

async function placeholder(label: string, index: number): Promise<Photo> {
  const size = 320;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;

  const context = canvas.getContext("2d")!;
  context.fillStyle = TILES[index % TILES.length];
  context.fillRect(0, 0, size, size);
  context.fillStyle = "rgba(255,255,255,0.5)";
  context.font = "600 132px ui-sans-serif, system-ui, sans-serif";
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(label.charAt(0).toUpperCase(), size / 2, size / 2 + 6);

  const blob: Blob = await new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b!), "image/webp", 0.8),
  );

  return { id: newId(), blob, width: size, height: size, bytes: blob.size };
}

type Seed = [string, Array<[string, number, string?]>];

const SAMPLE: Seed[] = [
  [
    "Living room",
    [
      ["Sofa", 1800000],
      ["Television", 1450000],
      ["Armchair", 650000],
      ["Soundbar", 420000],
      ["Coffee table", 320000],
      ["Rug", 280000],
      ["Bookshelf", 240000],
      ["Console table", 220000],
      ["Wall art", 180000],
      ["Side table", 150000],
      ["Floor lamp", 120000],
      ["Curtains", 120000],
    ],
  ],
  [
    "Kitchen",
    [
      ["Refrigerator", 1200000, "LG-GR-B242"],
      ["Gas cooker", 650000],
      ["Stand mixer", 380000],
      ["Coffee machine", 320000],
      ["Cookware set", 240000],
      ["Microwave", 180000],
      ["Air fryer", 140000],
      ["Knife block", 140000],
      ["Blender", 85000],
      ["Toaster", 60000],
      ["Kettle", 45000],
    ],
  ],
  [
    "Bedroom",
    [
      ["Mattress", 950000],
      ["Bed frame", 850000],
      ["Wardrobe", 420000],
      ["Chest of drawers", 280000],
      ["Desk chair", 220000],
      ["Desk", 180000],
      ["Bedside table", 120000],
      ["Mirror", 80000],
    ],
  ],
  [
    "Garage",
    [
      ["Lawn mower", 420000],
      ["Pressure washer", 310000],
      ["Toolbox", 260000],
      ["DeWalt drill", 180000, "DCD771C2"],
      ["Bicycle", 125000],
      ["Extension ladder", 95000],
    ],
  ],
];

export async function loadSampleHome(
  onProgress?: (done: number, total: number) => void,
): Promise<void> {
  const existing = await db.allRooms();
  let order = existing.length;
  let tile = 0;

  const total = SAMPLE.reduce((n, [, items]) => n + items.length, 0);
  let done = 0;

  for (const [roomName, entries] of SAMPLE) {
    const room: Room = {
      id: newId(),
      name: roomName,
      order: order++,
      createdAt: Date.now(),
    };
    await db.putRoom(room);

    for (const [name, valueNaira, serial] of entries) {
      const photo = await placeholder(name, tile++);
      await db.putPhoto(photo);

      const item: Item = {
        id: newId(),
        roomId: room.id,
        name,
        valueNaira,
        photoId: photo.id,
        serial,
        purchaseDate: serial ? "2024-03-11" : undefined,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      };
      await db.putItem(item);

      done++;
      onProgress?.(done, total);
    }
  }
}
