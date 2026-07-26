import { useState } from "react";
import { Thumb } from "./Thumb";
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
  const isDesktop = useIsDesktop();
  const [confirming, setConfirming] = useState(false);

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
        <Thumb
          photoId={item.photoId}
          alt={item.name}
          className={`mb-5 w-full rounded-2xl ${isDesktop ? "aspect-[4/3]" : "aspect-square"}`}
        />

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
