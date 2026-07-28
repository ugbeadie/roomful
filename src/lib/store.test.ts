import { describe, expect, it } from "vitest";
import { grandTotal, itemsInRoom, roomTotal } from "./store";
import type { Item } from "./types";

function item(
  partial: Partial<Item> & { id: string; roomId: string; valueNaira: number },
): Item {
  return {
    name: "Thing",
    createdAt: 0,
    updatedAt: 0,
    ...partial,
  };
}

const garage = "room-garage";
const kitchen = "room-kitchen";

const items: Item[] = [
  item({ id: "1", roomId: garage, valueNaira: 180000, name: "DeWalt drill" }),
  item({
    id: "2",
    roomId: garage,
    valueNaira: 95000,
    name: "Extension ladder",
  }),
  item({ id: "3", roomId: kitchen, valueNaira: 1200000, name: "Refrigerator" }),
  item({ id: "4", roomId: kitchen, valueNaira: 45000, name: "Kettle" }),
];

describe("roomTotal", () => {
  it("sums only the items in that room", () => {
    expect(roomTotal(items, garage)).toBe(275000);
    expect(roomTotal(items, kitchen)).toBe(1245000);
  });

  it("returns 0 for a room with no items", () => {
    expect(roomTotal(items, "room-empty")).toBe(0);
  });

  it("returns 0 for an empty inventory", () => {
    expect(roomTotal([], garage)).toBe(0);
  });
});

describe("grandTotal", () => {
  it("sums every item across every room", () => {
    expect(grandTotal(items)).toBe(1520000);
  });

  // The number in the sidebar has to equal the numbers beside each room, or
  // the inventory doesn't reconcile and nobody should trust it.
  it("equals the sum of the room totals", () => {
    const rooms = [garage, kitchen, "room-empty"];
    const summed = rooms.reduce((total, id) => total + roomTotal(items, id), 0);
    expect(summed).toBe(grandTotal(items));
  });

  it("returns 0 for an empty inventory", () => {
    expect(grandTotal([])).toBe(0);
  });
});

describe("itemsInRoom", () => {
  it("returns only that room, in order", () => {
    expect(itemsInRoom(items, garage).map((i) => i.name)).toEqual([
      "DeWalt drill",
      "Extension ladder",
    ]);
  });

  it("returns an empty array rather than undefined for an unknown room", () => {
    expect(itemsInRoom(items, "room-missing")).toEqual([]);
  });

  it("does not mutate the original list", () => {
    const before = items.length;
    itemsInRoom(items, garage);
    expect(items).toHaveLength(before);
  });
});
