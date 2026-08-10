import { describe, expect, it } from "vitest";
import { searchItems } from "./search";
import type { Item, Room } from "./types";

function item(
  partial: Partial<Item> & { id: string; roomId: string; name: string },
): Item {
  return {
    valueNaira: 0,
    createdAt: Number(partial.id),
    updatedAt: 0,
    ...partial,
  };
}

const rooms: Room[] = [
  { id: "garage", name: "Garage", order: 0, createdAt: 0 },
  { id: "kitchen", name: "Kitchen", order: 1, createdAt: 0 },
];

const items: Item[] = [
  item({ id: "1", roomId: "garage", name: "DeWalt drill", serial: "DCD791D2" }),
  item({ id: "2", roomId: "garage", name: "Extension ladder" }),
  item({ id: "3", roomId: "kitchen", name: "Refrigerator", serial: "RF28K90" }),
  item({ id: "4", roomId: "kitchen", name: "Electric kettle" }),
];

describe("searchItems", () => {
  it("returns the whole room untouched for an empty query", () => {
    const { inRoom, elsewhere } = searchItems(items, rooms, "garage", "   ");
    expect(inRoom.map((i) => i.id).sort()).toEqual(["1", "2"]);
    expect(elsewhere).toEqual([]);
  });

  it("matches on name, case-insensitively", () => {
    const { inRoom } = searchItems(items, rooms, "garage", "DRILL");
    expect(inRoom.map((i) => i.name)).toEqual(["DeWalt drill"]);
  });

  // A serial is the one thing people search that they cannot see on the tile.
  it("matches on serial number too", () => {
    const { inRoom } = searchItems(items, rooms, "kitchen", "rf28k");
    expect(inRoom.map((i) => i.name)).toEqual(["Refrigerator"]);
  });

  it("splits hits in the current room from hits everywhere else", () => {
    const { inRoom, elsewhere } = searchItems(items, rooms, "kitchen", "r");
    expect(inRoom.map((i) => i.name)).toEqual([
      "Electric kettle",
      "Refrigerator",
    ]);
    expect(elsewhere.map((m) => [m.item.name, m.room.name])).toEqual([
      ["Extension ladder", "Garage"],
      ["DeWalt drill", "Garage"],
    ]);
  });

  // The dead end still has to point somewhere.
  it("can find nothing here and something there", () => {
    const { inRoom, elsewhere } = searchItems(items, rooms, "kitchen", "drill");
    expect(inRoom).toEqual([]);
    expect(elsewhere.map((m) => m.item.name)).toEqual(["DeWalt drill"]);
  });

  it("returns empty lists for an unknown room", () => {
    const { inRoom, elsewhere } = searchItems(items, rooms, "attic", "zzz");
    expect(inRoom).toEqual([]);
    expect(elsewhere).toEqual([]);
  });

  it("does not mutate the original list", () => {
    const before = items.map((i) => i.id);
    searchItems(items, rooms, "garage", "e");
    expect(items.map((i) => i.id)).toEqual(before);
  });
});
