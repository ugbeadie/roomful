import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { StorageFull } from "./StorageFull";
import { compressImage } from "../lib/image";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
import { useIsDesktop, useMediaQuery } from "../hooks/useMediaQuery";
import { glide, reveal, snap, spring } from "../lib/motion";
import type { Photo, Room } from "../lib/types";

type Props = {
  room: Room;
  onClose: () => void;
  initialName?: string;
};

export function CaptureSheet({ room, onClose, initialName }: Props) {
  const navigate = useNavigate();
  const addItem = useStore((s) => s.addItem);
  const error = useStore((s) => s.error);
  const clearError = useStore((s) => s.clearError);
  const isDesktop = useIsDesktop();
  // The sheet becomes a centred card at `sm`, so that — not the desktop
  // breakpoint — decides whether it rises or scales in.
  const isCard = useMediaQuery("(min-width: 640px)");

  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState(initialName ?? "");
  const [value, setValue] = useState("");
  const [serial, setSerial] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [extra, setExtra] = useState(false);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // Tracked here rather than read off the store, so a quota failure raised by
  // some other pane cannot take this one over.
  const [outOfSpace, setOutOfSpace] = useState(false);

  // A failed save must not follow the sheet out and surface in the detail pane.
  const dismiss = useCallback(() => {
    clearError();
    onClose();
  }, [clearError, onClose]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dismiss]);

  useEffect(() => {
    return () => {
      if (preview) URL.revokeObjectURL(preview);
    };
  }, [preview]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setFailure(null);
    clearError();
    try {
      const compressed = await compressImage(file);
      setPhoto(compressed);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(compressed.blob);
      });
      nameRef.current?.focus();
    } catch (err) {
      setFailure(
        err instanceof Error ? err.message : "Could not read that photo",
      );
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!name.trim()) return;

    const attempted = name.trim();
    await addItem({
      roomId: room.id,
      name,
      valueNaira: parseNaira(value),
      photo: photo ?? undefined,
      serial,
      purchaseDate,
    });

    const failed = useStore.getState();
    if (failed.error) {
      setLastSaved(attempted);
      if (failed.errorKind === "quota") setOutOfSpace(true);
      return;
    }

    setPhoto(null);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setName("");
    setValue("");
    setSerial("");
    setPurchaseDate("");
    setExtra(false);
    setSaved((n) => n + 1);
  }

  const ready = Boolean(name.trim()) && !busy;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex bg-black/70 sm:items-center sm:justify-center"
    >
      <motion.div
        initial={isCard ? { opacity: 0, y: 20, scale: 0.96 } : { y: "100%" }}
        animate={isCard ? { opacity: 1, y: 0, scale: 1 } : { y: 0 }}
        exit={isCard ? { opacity: 0, y: 14, scale: 0.97 } : { y: "100%" }}
        transition={glide}
        className={`flex h-full w-full flex-col sm:h-auto sm:max-h-[92vh] sm:max-w-md sm:overflow-hidden sm:rounded-2xl sm:border sm:border-line ${
          outOfSpace ? "bg-surface text-ink" : "bg-page text-ink"
        }`}
      >
        {outOfSpace ? (
          <StorageFull
            itemName={lastSaved ?? undefined}
            onRetry={() => {
              clearError();
              setOutOfSpace(false);
            }}
            onExport={() => {
              dismiss();
              navigate("/export");
            }}
          />
        ) : (
          <>
            <input
              id="roomful-capture"
              ref={fileRef}
              type="file"
              accept="image/*"
              {...(isDesktop ? {} : { capture: "environment" as const })}
              onChange={onFile}
              className="sr-only"
            />

            {/* The phone stops being an app and becomes a viewfinder. */}
            <div className="relative h-[352px] shrink-0 pt-[env(safe-area-inset-top)] sm:h-[260px]">
              <button
                onClick={() => fileRef.current?.click()}
                disabled={busy}
                aria-label={isDesktop ? "Add a photo" : "Take a photo"}
                className="absolute inset-0 overflow-hidden bg-[repeating-linear-gradient(135deg,var(--color-hairline)_0_9px,var(--color-raised)_9px_18px)] disabled:opacity-60"
              >
                <AnimatePresence initial={false}>
                  {preview && (
                    <motion.img
                      key={preview}
                      src={preview}
                      alt=""
                      initial={{ opacity: 0, scale: 1.04 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0 }}
                      transition={spring}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                  )}
                </AnimatePresence>

                <span className="absolute left-[18px] top-3.5 rounded-full bg-black/40 px-2.5 py-2 font-mono text-[11px] uppercase leading-none tracking-[0.08em]">
                  {room.name} · item {saved + 1}
                </span>

                {/* A shutter only means anything where there is a camera. */}
                {!isDesktop && (
                  <span className="absolute inset-x-0 bottom-0 flex justify-center pb-4">
                    <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] border-ink">
                      <span className="h-[60px] w-[60px] rounded-full bg-ink" />
                    </span>
                  </span>
                )}

                <span className="absolute bottom-[38px] left-5 font-mono text-[11px] leading-none text-secondary">
                  {busy
                    ? "Processing…"
                    : isDesktop
                      ? preview
                        ? "Click to replace"
                        : "Click to upload"
                      : preview
                        ? "Tap to retake"
                        : "Tap to shoot"}
                </span>
              </button>

              <button
                onClick={dismiss}
                aria-label="Close"
                className="absolute right-4 top-[calc(0.75rem+env(safe-area-inset-top))] z-10 flex h-[34px] w-[34px] items-center justify-center rounded-full bg-black/40 text-[17px] text-ink"
              >
                ×
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-[22px] pt-[22px]">
              <label className="block">
                <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                  What is it
                </span>
                <input
                  ref={nameRef}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Microwave"
                  className="mt-[7px] w-full border-b-[1.5px] border-line bg-transparent pb-2.5 text-[19px] font-medium outline-none transition placeholder:text-faint focus:border-accent-soft"
                />
              </label>

              <label className="mt-[18px] block">
                <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                  What it would cost to replace
                </span>
                <span className="mt-[7px] flex items-baseline gap-2 border-b-[1.5px] border-line pb-2 transition focus-within:border-accent-soft">
                  <span className="text-[34px] font-semibold tracking-[-0.02em] text-faint">
                    ₦
                  </span>
                  <input
                    value={value}
                    onChange={(e) => setValue(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && save()}
                    inputMode="numeric"
                    enterKeyHint="done"
                    placeholder="0"
                    className="min-w-0 flex-1 bg-transparent text-[34px] font-semibold tracking-[-0.03em] tabular-nums outline-none placeholder:text-faint"
                  />
                </span>
              </label>

              <div className="mt-3.5 flex items-center justify-between gap-3 py-0.5">
                <span className="text-sm text-secondary">
                  Serial number, purchase date
                </span>
                <button
                  onClick={() => setExtra((open) => !open)}
                  className="shrink-0 text-sm font-medium text-accent-soft"
                >
                  {extra ? "Hide ▴" : "Add ▾"}
                </button>
              </div>

              <AnimatePresence initial={false}>
                {extra && (
                  <motion.div
                    variants={reveal}
                    initial="hidden"
                    animate="shown"
                    exit="exit"
                    className="overflow-hidden"
                  >
                    <div className="flex gap-4 pt-2">
                      <label className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                          Serial
                        </span>
                        <input
                          value={serial}
                          onChange={(e) => setSerial(e.target.value)}
                          placeholder="DCD771C2"
                          className="mt-1.5 w-full border-b-[1.5px] border-line bg-transparent pb-2 font-mono text-[15px] outline-none transition placeholder:text-faint focus:border-accent-soft"
                        />
                      </label>
                      <label className="min-w-0 flex-1">
                        <span className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
                          Bought
                        </span>
                        <input
                          type="date"
                          value={purchaseDate}
                          onChange={(e) => setPurchaseDate(e.target.value)}
                          className="mt-1.5 w-full border-b-[1.5px] border-line bg-transparent pb-2 font-mono text-[15px] outline-none transition focus:border-accent-soft"
                        />
                      </label>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence>
                {(failure ?? error) && (
                  <motion.p
                    variants={reveal}
                    initial="hidden"
                    animate="shown"
                    exit="exit"
                    className="mt-4 overflow-hidden rounded-xl border border-danger-line bg-danger-bg px-3.5 py-2.5 text-xs text-danger-ink"
                  >
                    {failure ?? error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            <div className="shrink-0 px-[22px] pb-[calc(1.875rem+env(safe-area-inset-bottom))] pt-4">
              {/* Saving and reopening the picker have to happen inside one
                  user gesture, or iOS refuses to show the camera. */}
              <motion.label
                htmlFor={ready ? "roomful-capture" : undefined}
                onClick={() => ready && void save()}
                aria-disabled={!ready}
                whileTap={ready ? { scale: 0.98 } : undefined}
                transition={snap}
                className={`flex h-[60px] items-center justify-center rounded-[15px] text-[17px] font-semibold transition ${
                  ready
                    ? "cursor-pointer bg-accent text-white hover:bg-accent-hover"
                    : "bg-raised text-faint"
                }`}
              >
                {isDesktop ? "Save and add next" : "Save and photograph next"}
              </motion.label>

              <motion.button
                onClick={async () => {
                  await save();
                  if (!useStore.getState().error) onClose();
                }}
                disabled={!ready}
                whileTap={ready ? { scale: 0.98 } : undefined}
                transition={snap}
                className="mt-3 flex h-[46px] w-full items-center justify-center text-[15px] font-medium text-secondary transition hover:text-ink disabled:text-faint"
              >
                {saved > 0 ? `Save and stop · ${saved} saved` : "Save and stop"}
              </motion.button>
            </div>
          </>
        )}
      </motion.div>
    </motion.div>
  );
}
