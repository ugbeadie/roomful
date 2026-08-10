import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBackup, restoreBackup, type RestoreMode } from "../lib/backup";
import { download, toCsv } from "../lib/download";
import { formatNaira } from "../lib/money";
import { loadSampleHome } from "../lib/seed";
import { usePhotoUrl } from "../hooks/usePhotoUrl";
import {
  grandTotal,
  itemsInRoom,
  lastChange,
  useStore,
} from "../lib/store";
import type { Item } from "../lib/types";

function PrintThumb({ item }: { item: Item }) {
  const url = usePhotoUrl(item.photoId);
  return (
    <div className="h-[46px] w-[46px] shrink-0 overflow-hidden rounded-[3px] border border-paper-line bg-paper-hairline">
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
    </div>
  );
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
  const [showBackup, setShowBackup] = useState(false);

  useEffect(() => {
    load();
  }, [load]);

  const today = new Date().toLocaleDateString("en-GB", { dateStyle: "long" });
  const filledRooms = rooms.filter(
    (room) => itemsInRoom(items, room.id).length > 0,
  );
  const empty = items.length === 0;
  const changed = lastChange(items);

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

    const blob = new Blob(["﻿" + toCsv(rows)], {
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

  async function loadSample() {
    setBusy("Furnishing…");
    try {
      await loadSampleHome((done, total) =>
        setBusy(`Adding item ${done} of ${total}…`),
      );
      await load();
    } finally {
      setBusy(null);
    }
  }

  if (!loaded) {
    return (
      <div className="fixed inset-0 grid place-items-center bg-page font-mono text-[11px] uppercase tracking-[0.13em] text-faint">
        Loading
      </div>
    );
  }

  const backupBlock = (
    <div className="flex flex-col gap-3.5">
      <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-faint">
        Backup and restore
      </p>
      <p className="text-[13.5px] leading-[1.5] text-secondary">
        Nothing leaves this device on its own. To move your inventory to another
        phone or laptop, save a file here and open it there.
      </p>

      <button
        onClick={downloadBackup}
        disabled={Boolean(busy)}
        className="h-[46px] rounded-[11px] border border-line text-[14.5px] font-medium transition hover:border-secondary disabled:border-hairline disabled:text-faint"
      >
        Save backup file
      </button>

      <div className="flex flex-col gap-2.5 rounded-xl border border-hairline p-3.5">
        <p className="text-[14.5px] font-semibold">Restore from a file</p>

        <label className="flex items-start gap-2.5">
          <input
            type="radio"
            name="restore-mode"
            checked={mode === "merge"}
            onChange={() => setMode("merge")}
            className="mt-1 accent-accent-soft"
          />
          <span>
            <span className="block text-sm">Merge</span>
            <span className="block text-[12.5px] leading-[1.4] text-muted">
              Adds rooms and items. Keeps what's here.
            </span>
          </span>
        </label>

        <label className="flex items-start gap-2.5">
          <input
            type="radio"
            name="restore-mode"
            checked={mode === "replace"}
            onChange={() => setMode("replace")}
            className="mt-1 accent-accent-soft"
          />
          <span>
            <span className="block text-sm text-ink">
              Replace everything
            </span>
            <span className="block text-[12.5px] leading-[1.4] text-danger">
              Erases the {items.length}{" "}
              {items.length === 1 ? "item" : "items"} on this device first. Not
              undoable.
            </span>
          </span>
        </label>

        <label
          className={`mt-0.5 flex h-11 items-center justify-center rounded-[10px] bg-raised text-sm font-medium transition ${
            busy
              ? "text-faint"
              : "cursor-pointer text-secondary hover:text-ink"
          }`}
        >
          <input
            type="file"
            accept="application/json,.json"
            disabled={Boolean(busy)}
            onChange={onRestore}
            className="sr-only"
          />
          Choose a file
        </label>
      </div>

      {busy && <p className="text-[13px] text-secondary">{busy}</p>}
      {notice && <p className="text-[13px] text-ink">{notice}</p>}
      {problem && <p className="text-[13px] text-danger-ink">{problem}</p>}
    </div>
  );

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-page text-ink lg:flex-row print:static print:block print:overflow-visible print:bg-paper">
      <aside className="no-print flex shrink-0 flex-col gap-3.5 px-[26px] pb-5 pt-[calc(1rem+env(safe-area-inset-top))] lg:w-90 lg:gap-[26px] lg:overflow-y-auto lg:pb-[22px] lg:pt-[26px]">
        <div className="flex items-center justify-between gap-3 lg:flex-col lg:items-start lg:gap-5">
          <button
            onClick={() => navigate(-1)}
            className="text-sm font-medium text-secondary transition hover:text-ink"
          >
            ← Back to rooms
          </button>
          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-faint">
            <span className="lg:hidden">Screen only</span>
            <span className="hidden lg:inline">
              Screen only — none of this prints
            </span>
          </p>
        </div>

        <div className="flex flex-col gap-2.5 lg:gap-[11px]">
          <div className="flex gap-2.5 lg:flex-col lg:gap-[11px]">
            <button
              onClick={() => window.print()}
              disabled={empty}
              className="h-12 flex-1 rounded-xl bg-accent text-[15px] font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint lg:h-[50px]"
            >
              {/* Visibly off, not hidden. */}
              <span className="lg:hidden">Save as PDF</span>
              <span className="hidden lg:inline">Print or save as PDF</span>
            </button>
            <button
              onClick={downloadCsv}
              disabled={empty}
              className="h-12 w-[110px] rounded-xl border border-line text-[15px] font-medium transition hover:border-secondary disabled:border-hairline disabled:text-faint lg:h-[50px] lg:w-full"
            >
              <span className="lg:hidden">CSV</span>
              <span className="hidden lg:inline">Download CSV</span>
            </button>
          </div>

          {empty && (
            <p className="text-[13px] leading-[1.45] text-muted">
              Both switch on as soon as there's one item.
            </p>
          )}
        </div>

        <div className="hidden h-px bg-hairline lg:block" />

        {/* On a phone the backup block is a drawer; on a laptop it is just
            the rest of the column. */}
        <button
          onClick={() => setShowBackup((open) => !open)}
          className="flex items-center justify-between rounded-xl border border-hairline px-3.5 py-3 lg:hidden"
        >
          <span className="text-[13.5px] text-secondary">
            Backup and restore
          </span>
          <span className="text-lg text-faint">
            {showBackup ? "⌄" : "›"}
          </span>
        </button>

        <div className={showBackup ? "lg:contents" : "hidden lg:contents"}>
          {backupBlock}
        </div>

        <p className="mt-auto hidden font-mono text-[11px] leading-[1.5] text-faint lg:block">
          {items.length} {items.length === 1 ? "item" : "items"} ·{" "}
          {rooms.length} {rooms.length === 1 ? "room" : "rooms"}
          {changed && (
            <>
              <br />
              Last change{" "}
              {new Date(changed).toLocaleString("en-GB", {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </>
          )}
        </p>
      </aside>

      <div className="desk min-h-0 flex-1 overflow-y-auto bg-desk p-4 lg:px-10 lg:py-[34px] print:overflow-visible">
        <p className="no-print mb-3.5 hidden font-mono text-[10px] uppercase tracking-[0.13em] text-secondary lg:block">
          This page is the PDF
        </p>

        <div className="paper scroll-light mx-auto max-w-[820px] rounded-sm bg-paper p-6 text-paper-ink shadow-[0_18px_40px_-14px_#00000066] sm:p-10 lg:px-[52px] lg:py-[46px]">
          {empty ? (
            <div className="flex flex-col items-center gap-[18px] py-16 text-center">
              <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-paper-muted">
                Home contents inventory
              </p>
              <h1 className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-pretty">
                The report is empty because the inventory is.
              </h1>
              <p className="max-w-sm text-[14.5px] leading-[1.5] text-paper-secondary text-pretty">
                Photograph one thing and it appears here, under its room, with
                today's date on it.
              </p>
              <button
                onClick={() => navigate("/")}
                className="mt-1.5 h-12 rounded-xl bg-accent px-[22px] text-[15px] font-semibold text-white transition hover:bg-accent-hover"
              >
                Photograph something
              </button>
              {/* On paper the link has to be the deep ultramarine — the lifted
                  tint the rest of the app uses would vanish on white. */}
              <button
                onClick={loadSample}
                disabled={Boolean(busy)}
                className="text-[14.5px] font-medium text-accent transition hover:text-accent-hover disabled:text-paper-faint"
              >
                {busy ?? "Or load a sample home"}
              </button>
            </div>
          ) : (
            <>
              {/* Side by side on paper; stacked on a phone, where the title
                  would otherwise wrap to three lines beside the figure. */}
              <header className="flex flex-col gap-3 border-b-2 border-paper-ink pb-3 sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:pb-4">
                <div className="min-w-0">
                  <h1 className="text-lg font-semibold tracking-[-0.02em] sm:text-[25px]">
                    Home contents inventory
                  </h1>
                  <p className="mt-1 text-[11.5px] text-paper-secondary sm:mt-1.5 sm:text-[13px]">
                    Prepared {today} · {items.length}{" "}
                    {items.length === 1 ? "item" : "items"} in{" "}
                    {filledRooms.length}{" "}
                    {filledRooms.length === 1 ? "room" : "rooms"} · values in
                    naira
                  </p>
                </div>
                <div className="shrink-0 sm:text-right">
                  <p className="mb-1 font-mono text-[10px] uppercase tracking-[0.13em] text-paper-muted sm:mb-1.5">
                    Total
                  </p>
                  <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums sm:text-[26px]">
                    {formatNaira(grandTotal(items))}
                  </p>
                </div>
              </header>

              {rooms.map((room) => {
                const roomItems = itemsInRoom(items, room.id);
                if (roomItems.length === 0) return null;
                const subtotal = roomItems.reduce(
                  (sum, i) => sum + i.valueNaira,
                  0,
                );

                return (
                  <section key={room.id}>
                    <div className="flex items-baseline justify-between gap-4 border-b border-paper-line pb-2 pt-5">
                      <h2 className="truncate text-[15px] font-semibold uppercase tracking-[0.02em]">
                        {room.name}
                      </h2>
                      <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                        {formatNaira(subtotal)}
                      </span>
                    </div>

                    {roomItems.map((item) => (
                      <div
                        key={item.id}
                        className="print-row flex items-center gap-4 border-b border-paper-hairline py-2.5"
                      >
                        <PrintThumb item={item} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">
                            {item.name}
                          </p>
                          {/* Only when there is something to say — a column of
                              dashes reads as missing data, not as absent. */}
                          {(item.serial || item.purchaseDate) && (
                            <p className="mt-0.5 font-mono text-[11px] leading-[1.4] text-paper-muted">
                              {[
                                item.serial,
                                item.purchaseDate &&
                                  `bought ${item.purchaseDate}`,
                              ]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                          )}
                        </div>
                        <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                          {formatNaira(item.valueNaira)}
                        </span>
                      </div>
                    ))}
                  </section>
                );
              })}

              <div className="mt-[22px] flex items-center justify-between gap-4 border-t-2 border-paper-ink pt-3.5">
                <p className="text-[15px] font-semibold">Total, all rooms</p>
                <p className="text-2xl font-semibold tracking-[-0.03em] tabular-nums">
                  {formatNaira(grandTotal(items))}
                </p>
              </div>

              <p className="mt-4 font-mono text-[10.5px] leading-[1.5] text-paper-muted">
                Values are the owner's estimate of replacement cost.
                Photographs were taken on the device that holds this record.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
