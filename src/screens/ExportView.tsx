import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { formatNaira } from "../lib/money";
import { usePhotoUrl } from "../lib/usePhotoUrl";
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

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "long" });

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

  if (!loaded) {
    return (
      <div className="grid h-full place-items-center text-sm text-muted">
        Loading…
      </div>
    );
  }

  return (
    <div className="min-h-full bg-white text-black">
      <div className="no-print sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-neutral-200 bg-white px-5 py-3">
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
        <header className="mb-8 border-b border-neutral-300 pb-4">
          <h1 className="text-2xl font-medium tracking-tight">
            Home contents inventory
          </h1>
          <p className="mt-1 text-sm text-neutral-600">
            {items.length} {items.length === 1 ? "item" : "items"} across{" "}
            {rooms.length} {rooms.length === 1 ? "room" : "rooms"} · prepared{" "}
            {today}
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

        <p className="no-print mt-10 rounded-lg bg-neutral-100 px-4 py-3 text-sm text-neutral-600">
          In the print dialog, set <strong>Destination</strong> to{" "}
          <strong>Save as PDF</strong>, then Save. Turn on background graphics
          if the photos come out blank.
        </p>

        <p className="mt-6 border-t border-neutral-300 pt-4 text-xs text-neutral-500">
          Compiled with Roomful. Values are owner estimates, not a professional
          valuation.
        </p>
      </div>
    </div>
  );
}
