import { useRef, useState } from "react";
import { Thumb } from "./Thumb";
import { compressImage } from "../lib/image";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
import { useIsDesktop } from "../lib/useMediaQuery";
import type { Item } from "../lib/types";

type FieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  onCommit: (next: string) => void;
};

function Field({
  label,
  value,
  placeholder,
  type = "text",
  onCommit,
}: FieldProps) {
  const [draft, setDraft] = useState(value);

  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-xs text-muted">{label}</span>
      <input
        type={type}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onCommit(draft)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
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
  const isDesktop = useIsDesktop();

  const fileRef = useRef<HTMLInputElement>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    try {
      const compressed = await compressImage(file);
      await replacePhoto(item.id, compressed);
    } finally {
      setBusy(false);
    }
  }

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
          capture="environment"
          onChange={onFile}
          className="sr-only"
        />

        <button
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          className="relative mb-5 block w-full overflow-hidden rounded-2xl disabled:opacity-50"
        >
          <Thumb
            photoId={item.photoId}
            alt={item.name}
            className={`w-full ${isDesktop ? "aspect-[4/3]" : "aspect-square"}`}
          />
          <span className="absolute inset-x-0 bottom-0 bg-black/60 py-2 text-center text-xs text-white/90">
            {busy
              ? "Processing…"
              : item.photoId
                ? "Replace photo"
                : "Add photo"}
          </span>
        </button>

        <Field
          label="Item"
          value={item.name}
          onCommit={(v) => v.trim() && updateItem(item.id, { name: v.trim() })}
        />
        <Field
          label="Value"
          value={String(item.valueNaira)}
          onCommit={(v) => updateItem(item.id, { valueNaira: parseNaira(v) })}
        />
        <Field
          label="Serial"
          value={item.serial ?? ""}
          placeholder="DCD771C2"
          onCommit={(v) =>
            updateItem(item.id, { serial: v.trim() || undefined })
          }
        />
        <Field
          label="Purchased"
          type="date"
          value={item.purchaseDate ?? ""}
          onCommit={(v) =>
            updateItem(item.id, { purchaseDate: v || undefined })
          }
        />
      </div>

      <div className="mt-4 border-t border-line pt-4">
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
