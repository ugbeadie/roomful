import { useEffect, useRef, useState } from "react";
import { compressImage } from "../lib/image";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
import { useIsDesktop } from "../hooks/useMediaQuery";
import type { Photo, Room } from "../lib/types";

type Props = {
  room: Room;
  onClose: () => void;
};

export function CaptureSheet({ room, onClose }: Props) {
  const addItem = useStore((s) => s.addItem);
  const error = useStore((s) => s.error);
  const clearError = useStore((s) => s.clearError);
  const isDesktop = useIsDesktop();

  const fileRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);

  const [photo, setPhoto] = useState<Photo | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(0);
  const [failure, setFailure] = useState<string | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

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

    await addItem({
      roomId: room.id,
      name,
      valueNaira: parseNaira(value),
      photo: photo ?? undefined,
    });

    if (useStore.getState().error) return;

    setPhoto(null);
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
    setName("");
    setValue("");
    setSaved((n) => n + 1);
  }

  const ready = Boolean(name.trim()) && !busy;

  return (
    <div className="fixed inset-0 z-50 flex bg-black/70 sm:items-center sm:justify-center">
      <div className="flex h-full w-full flex-col bg-page px-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] pt-[calc(1.5rem+env(safe-area-inset-top))] sm:h-auto sm:max-w-md sm:rounded-2xl sm:bg-panel sm:p-6">
        <div className="mb-5 flex items-baseline justify-between gap-3">
          <h2 className="truncate text-2xl font-medium tracking-tight">
            Add to {room.name.toLowerCase()}
          </h2>
          <button
            onClick={onClose}
            className="shrink-0 text-sm text-muted transition hover:text-white"
          >
            Done{saved > 0 ? ` · ${saved}` : ""}
          </button>
        </div>

        <input
          id="roomful-capture"
          ref={fileRef}
          type="file"
          accept="image/*"
          {...(isDesktop ? {} : { capture: "environment" as const })}
          onChange={onFile}
          className="sr-only"
        />

        <div className="min-h-0 flex-1 overflow-y-auto">
          <button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="mb-5 flex aspect-[4/3] w-full flex-col items-center justify-center gap-2.5 overflow-hidden rounded-2xl border border-line bg-panel text-muted transition hover:border-muted disabled:opacity-50 sm:bg-page"
          >
            {preview ? (
              <img
                src={preview}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <>
                {isDesktop ? (
                  <svg viewBox="0 0 24 24" fill="none" className="h-9 w-9">
                    <path
                      d="M12 4v11m0-11l-4 4m4-4l4 4"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg viewBox="0 0 24 24" fill="none" className="h-9 w-9">
                    <path
                      d="M4 8h3l1.5-2h7L17 8h3v11H4z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                      strokeLinejoin="round"
                    />
                    <circle
                      cx="12"
                      cy="13"
                      r="3.4"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                  </svg>
                )}
                <span className="text-xs">
                  {busy
                    ? "Processing…"
                    : isDesktop
                      ? "Choose a photo"
                      : "Tap to photograph"}
                </span>
              </>
            )}
          </button>

          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs text-muted">Item</span>
            <input
              ref={nameRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Name of item"
              className="w-full rounded-xl border border-line bg-panel px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-accent sm:bg-page"
            />
          </label>

          <label className="mb-4 block">
            <span className="mb-1.5 block text-xs text-muted">Value</span>
            <input
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && save()}
              inputMode="numeric"
              enterKeyHint="done"
              placeholder="Cost of item"
              className="w-full rounded-xl border border-line bg-panel px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-accent sm:bg-page"
            />
          </label>

          <p className="text-xs text-center text-muted">
            Serial, receipt date — optional
          </p>

          {(failure ?? error) && (
            <p className="mt-4 rounded-xl bg-red-950 px-3.5 py-2.5 text-xs text-red-200">
              {failure ?? error}
            </p>
          )}
        </div>

        <div className="mt-5 flex gap-2.5">
          <button
            onClick={save}
            disabled={!ready}
            className="shrink-0 rounded-xl border border-line px-5 py-3.5 text-sm font-medium text-white/90 transition hover:border-muted disabled:opacity-40"
          >
            Save
          </button>

          <label
            htmlFor={ready ? "roomful-capture" : undefined}
            onClick={() => ready && void save()}
            aria-disabled={!ready}
            className={`flex-1 rounded-xl bg-accent py-3.5 text-center text-sm font-medium text-white transition ${
              ready ? "cursor-pointer hover:bg-accent-deep" : "opacity-40"
            }`}
          >
            {isDesktop ? "Save and add next" : "Save and photograph next"}
          </label>
        </div>
      </div>
    </div>
  );
}
