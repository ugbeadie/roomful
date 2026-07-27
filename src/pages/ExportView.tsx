import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBackup, restoreBackup, type RestoreMode } from "../lib/backup";
import { formatNaira } from "../lib/money";
import { usePhotoUrl } from "../hooks/usePhotoUrl";
import { grandTotal, itemsInRoom, useStore } from "../lib/store";
import type { Item } from "../lib/types";

function PrintThumb({ item }: { item: Item }) {
  const url = usePhotoUrl(item.photoId);
  return (
    <div className="h-14 w-14 shrink-0 overflow-hidden rounded border border-neutral-300 bg-neutral-100">
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
    </div>
  );
}

function toCsv(rows: string[][]): string {
  return rows
    .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
    .join("\r\n");
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export default function ExportView() {
  const navigate = useNavigate();
  const load = useStore((s) => s.load);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const loaded = useStore((s) => s.loaded);

  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [mode, setMode] = useState<RestoreMode>("merge");

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "long" });
  const filledRooms = rooms.filter(
    (room) => itemsInRoom(items, room.id).length > 0,
  );
  const emptyCount = rooms.length - filledRooms.length;

  function downloadCsv() {
    const rows: string[][] = [
      ["Room", "Item", "Value (NGN)", "Serial", "Purchased"],
    ];
    for (const room of rooms) {
      for (const item of itemsInRoom(items, room.id)) {
        rows.push([
          room.name,
          item.name,
          String(item.valueNaira),
          item.serial ?? "",
          item.purchaseDate ?? "",
        ]);
      }
    }

    const blob = new Blob(["\ufeff" + toCsv(rows)], {
      type: "text/csv;charset=utf-8",
    });
    download(
      blob,
      `roomful-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
    );
  }

  async function downloadBackup() {
    setProblem(null);
    setNotice(null);
    setBusy("Packing photos…");
    try {
      const blob = await createBackup((done, total) =>
        setBusy(total ? `Packing photo ${done} of ${total}…` : "Packing…"),
      );
      download(
        blob,
        `roomful-backup-${new Date().toISOString().slice(0, 10)}.json`,
      );
      setNotice(`Backup saved · ${(blob.size / 1024 / 1024).toFixed(1)} MB`);
    } catch (err) {
      setProblem(
        err instanceof Error ? err.message : "Could not create that backup",
      );
    } finally {
      setBusy(null);
    }
  }

  async function onRestore(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setProblem(null);
    setNotice(null);
    setBusy("Restoring…");
    try {
      const result = await restoreBackup(file, mode);
      await load();
      setNotice(
        `Restored ${result.items} items and ${result.photos} photos into ${result.rooms} rooms` +
          (result.mergedRooms
            ? ` · ${result.mergedRooms} matched a room already here by name.`
            : "."),
      );
    } catch (err) {
      setProblem(
        err instanceof Error ? err.message : "Could not read that backup",
      );
    } finally {
      setBusy(null);
    }
  }

  if (!loaded) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-white text-sm text-neutral-500">
        Loading…
      </div>
    );
  }

  return (
    <div className="scroll-light fixed inset-0 overflow-y-auto bg-white text-black print:static print:overflow-visible">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white px-5 pb-3 pt-[calc(0.75rem+env(safe-area-inset-top))]">
        <button
          onClick={() => navigate(-1)}
          className="text-sm text-neutral-500 transition hover:text-black"
        >
          ← Back
        </button>

        <div className="flex gap-2">
          <button
            onClick={downloadCsv}
            className="rounded-lg border border-neutral-300 px-3 py-1.5 text-sm transition hover:border-neutral-500"
          >
            Download CSV
          </button>
          <button
            onClick={() => window.print()}
            className="rounded-lg bg-accent px-3 py-1.5 text-sm text-white transition hover:bg-accent-deep"
          >
            Print / Save as PDF
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-6 py-10 sm:px-10">
        <div className="no-print mb-8 space-y-4">
          <p className="rounded-lg bg-neutral-100 px-4 py-3 text-xs text-neutral-600">
            <strong>Print / Save as PDF</strong> opens your browser's print
            dialog — set Destination to <strong>Save as PDF</strong>, then Save.{" "}
            <strong>Download CSV</strong> gives you a spreadsheet.
          </p>

          <section className="rounded-xl border border-neutral-300 p-5">
            <h2 className="text-base font-medium">
              Move this inventory to another device
            </h2>
            <p className="mt-1 text-sm text-neutral-600">
              Nothing is stored on a server, so each device keeps its own copy.
              A backup file carries everything — rooms, items and photos — to a
              different phone or laptop.
            </p>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                onClick={downloadBackup}
                disabled={Boolean(busy)}
                className="rounded-lg bg-neutral-900 px-3 py-1.5 text-sm text-white transition hover:bg-neutral-700 disabled:opacity-40"
              >
                Download backup
              </button>

              <label
                className={`rounded-lg border border-neutral-300 px-3 py-1.5 text-sm transition ${
                  busy
                    ? "opacity-40"
                    : "cursor-pointer hover:border-neutral-500"
                }`}
              >
                <input
                  type="file"
                  accept="application/json,.json"
                  disabled={Boolean(busy)}
                  onChange={onRestore}
                  onClick={(e) => e.stopPropagation()}
                  className="sr-only"
                />
                {mode === "replace"
                  ? "Replace with backup"
                  : "Restore from backup"}
              </label>
            </div>

            <label className="mt-3 flex items-start gap-2 text-xs text-neutral-600">
              <input
                type="checkbox"
                checked={mode === "replace"}
                onChange={(e) =>
                  setMode(e.target.checked ? "replace" : "merge")
                }
                className="mt-0.5"
              />
              <span>
                Wipe this device first, then restore. Use this when moving an
                inventory across and you want an exact copy.
              </span>
            </label>

            {busy && <p className="mt-3 text-sm text-neutral-600">{busy}</p>}
            {notice && <p className="mt-3 text-sm text-green-700">{notice}</p>}
            {problem && <p className="mt-3 text-sm text-red-600">{problem}</p>}

            <p className="mt-4 text-xs text-neutral-500">
              {mode === "replace"
                ? "Everything currently on this device will be deleted before the backup is loaded."
                : "Merging keeps what is already here. Rooms with the same name are combined rather than duplicated."}
            </p>
          </section>
        </div>

        <header className="mb-8 border-b border-neutral-300 pb-4">
          <h1 className="text-2xl font-medium tracking-tight">
            Home contents inventory
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {items.length} {items.length === 1 ? "item" : "items"} across{" "}
            {filledRooms.length} {filledRooms.length === 1 ? "room" : "rooms"} ·
            prepared {today}
            {emptyCount > 0 && (
              <span className="no-print">
                {" "}
                · {emptyCount} empty {emptyCount === 1 ? "room" : "rooms"} not
                listed
              </span>
            )}
          </p>
          <p className="mt-3 text-3xl font-medium">
            {formatNaira(grandTotal(items))}
          </p>
        </header>

        {rooms.map((room) => {
          const roomItems = itemsInRoom(items, room.id);
          if (roomItems.length === 0) return null;
          const subtotal = roomItems.reduce((sum, i) => sum + i.valueNaira, 0);

          return (
            <section key={room.id} className="mb-8">
              <div className="mb-2 flex items-baseline justify-between border-b border-neutral-200 pb-1">
                <h2 className="text-lg font-medium">{room.name}</h2>
                <span className="text-sm text-neutral-600">
                  {roomItems.length} {roomItems.length === 1 ? "item" : "items"}{" "}
                  · {formatNaira(subtotal)}
                </span>
              </div>

              {roomItems.map((item) => (
                <div
                  key={item.id}
                  className="print-row flex items-center gap-3 border-b border-neutral-100 py-2"
                >
                  <PrintThumb item={item} />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">{item.name}</p>
                    {(item.serial || item.purchaseDate) && (
                      <p className="text-xs text-neutral-500">
                        {[item.serial, item.purchaseDate]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    )}
                  </div>
                  <span className="text-sm tabular-nums">
                    {formatNaira(item.valueNaira)}
                  </span>
                </div>
              ))}
            </section>
          );
        })}

        <p className="mt-10 border-t border-neutral-300 pt-4 text-xs text-neutral-500">
          Compiled with Roomful. Values are owner estimates, not a professional
          valuation.
        </p>
      </div>
    </div>
  );
}
