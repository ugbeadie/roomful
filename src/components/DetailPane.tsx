import { useEffect, useRef, useState } from "react";
import { Thumb } from "./Thumb";
import { compressImage } from "../lib/image";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
import { useIsDesktop } from "../hooks/useMediaQuery";
import type { Item, Photo } from "../lib/types";

type FieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  onChange: (next: string) => void;
  onEnter: () => void;
};

function Field({
  label,
  value,
  placeholder,
  type = "text",
  onChange,
  onEnter,
}: FieldProps) {
  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      <input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === "Enter" && onEnter()}
        className="w-full rounded-xl border border-line bg-panel px-3.5 py-2.5 text-sm outline-none transition placeholder:text-muted focus:border-accent"
      />
    </label>
  );
}

type Props = {
  item: Item;
  onClose?: () => void;
  onDeleted?: () => void;
};

export function DetailPane({ item, onClose, onDeleted }: Props) {
  const updateItem = useStore((s) => s.updateItem);
  const removeItem = useStore((s) => s.removeItem);
  const replacePhoto = useStore((s) => s.replacePhoto);
  const storeError = useStore((s) => s.error);
  const clearError = useStore((s) => s.clearError);
  const isDesktop = useIsDesktop();

  const [name, setName] = useState(item.name);
  const [value, setValue] = useState(String(item.valueNaira));
  const [serial, setSerial] = useState(item.serial ?? "");
  const [purchaseDate, setPurchaseDate] = useState(item.purchaseDate ?? "");

  const [pendingPhoto, setPendingPhoto] = useState<Photo | null>(null);
  const [pendingPreview, setPendingPreview] = useState<string | null>(null);

  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (pendingPreview) URL.revokeObjectURL(pendingPreview);
    };
  }, [pendingPreview]);

  const fieldsDirty =
    name.trim() !== item.name ||
    parseNaira(value) !== item.valueNaira ||
    (serial.trim() || undefined) !== item.serial ||
    (purchaseDate || undefined) !== item.purchaseDate;

  const dirty = fieldsDirty || pendingPhoto !== null;

  function clearPending() {
    setPendingPhoto(null);
    setPendingPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return null;
    });
  }

  async function save() {
    if (!name.trim() || !dirty) return;

    if (pendingPhoto) {
      await replacePhoto(item.id, pendingPhoto);
      if (useStore.getState().error) return;
      clearPending();
    }

    if (fieldsDirty) {
      await updateItem(item.id, {
        name: name.trim(),
        valueNaira: parseNaira(value),
        serial: serial.trim() || undefined,
        purchaseDate: purchaseDate || undefined,
      });
    }

    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 2000);
  }

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setFailure(null);
    clearError();
    try {
      const compressed = await compressImage(file);
      setPendingPhoto(compressed);
      setPendingPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(compressed.blob);
      });
    } catch (err) {
      setFailure(
        err instanceof Error ? err.message : "Could not read that photo",
      );
    } finally {
      setBusy(false);
    }
  }

  const aspect = isDesktop ? "aspect-[4/3]" : "aspect-square";

  return (
    <div className="flex h-full flex-col">
      {onClose && (
        <button
          onClick={onClose}
          aria-label="Back"
          className="-ml-1 mb-4 flex items-center gap-1.5 self-start text-sm text-muted transition hover:text-white"
        >
          <svg viewBox="0 0 24 24" fill="none" className="h-6 w-6">
            <path
              d="M15 6l-6 6 6 6"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
          Back
        </button>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto">
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          {...(isDesktop ? {} : { capture: "environment" as const })}
          onChange={onFile}
          className="sr-only"
        />

        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className={`relative mb-5 block w-full overflow-hidden rounded-2xl disabled:opacity-50 ${
            pendingPhoto ? "ring-2 ring-accent" : ""
          }`}
        >
          {pendingPreview ? (
            <img
              src={pendingPreview}
              alt=""
              className={`w-full object-cover ${aspect}`}
            />
          ) : (
            <Thumb
              photoId={item.photoId}
              alt={item.name}
              className={`w-full ${aspect}`}
            />
          )}

          <span className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-xs text-white/90">
            {busy
              ? "Processing…"
              : pendingPhoto
                ? "New photo — save to keep it"
                : item.photoId
                  ? isDesktop
                    ? "Choose a different photo"
                    : "Replace photo"
                  : isDesktop
                    ? "Choose a photo"
                    : "Add photo"}
          </span>
        </button>

        {pendingPhoto && (
          <div className="mb-4 flex justify-center">
            <button
              onClick={clearPending}
              className="flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-xs font-medium text-white/80 transition hover:border-red-400 hover:text-red-300"
            >
              <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              Discard new photo
            </button>
          </div>
        )}

        {(failure ?? storeError) && (
          <p className="mb-4 rounded-xl bg-red-950 px-3.5 py-2.5 text-xs text-red-200">
            {failure ?? storeError}
          </p>
        )}

        <Field label="Item" value={name} onChange={setName} onEnter={save} />
        <Field label="Value" value={value} onChange={setValue} onEnter={save} />
        <Field
          label="Serial"
          value={serial}
          placeholder="DCD771C2"
          onChange={setSerial}
          onEnter={save}
        />
        <Field
          label="Purchased"
          type="date"
          value={purchaseDate}
          onChange={setPurchaseDate}
          onEnter={save}
        />
      </div>

      <div className="mt-4 space-y-3 border-t border-line pt-4">
        <button
          onClick={save}
          disabled={!dirty || !name.trim() || busy}
          className={`w-full rounded-xl py-3 text-sm font-medium transition ${
            justSaved
              ? "bg-green-700 text-white"
              : "bg-accent text-white hover:bg-accent-deep disabled:opacity-40"
          }`}
        >
          {justSaved ? "Saved" : "Save changes"}
        </button>

        {confirming ? (
          <div className="flex gap-2">
            <button
              onClick={async () => {
                await removeItem(item.id);
                onDeleted?.();
              }}
              className="flex-1 rounded-xl bg-red-600 py-2.5 text-sm font-medium text-white transition hover:bg-red-500"
            >
              Delete for good
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="rounded-xl border border-line px-4 py-2.5 text-sm text-white/80"
            >
              Keep
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="flex items-center gap-1.5 text-sm text-red-400 transition hover:text-red-300"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4">
              <path
                d="M5 7h14M9 7V5h6v2M7 7l1 13h8l1-13"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Delete
          </button>
        )}
      </div>
    </div>
  );
}
