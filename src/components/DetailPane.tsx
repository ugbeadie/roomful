import { useState } from "react";
import { Thumb } from "./Thumb";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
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
    <label className="mb-3 block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      <input
        type={type}
        value={draft}
        placeholder={placeholder}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={() => onCommit(draft)}
        onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
        className="w-full rounded-lg border border-line bg-panel px-3 py-2 text-sm outline-none transition placeholder:text-muted focus:border-accent"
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
  const [confirming, setConfirming] = useState(false);

  return (
    <div className="flex h-full flex-col">
      {onClose && (
        <button
          onClick={onClose}
          className="mb-3 self-start text-sm text-muted transition hover:text-white"
        >
          ← Back
        </button>
      )}

      <Thumb
        photoId={item.photoId}
        alt={item.name}
        className="mb-4 aspect-[4/3] w-full"
      />

      <div className="min-h-0 flex-1 overflow-y-auto">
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

      <div className="mt-3 border-t border-line pt-3">
        {confirming ? (
          <div className="flex gap-2">
            <button
              onClick={async () => {
                await removeItem(item.id);
                onDeleted?.();
              }}
              className="flex-1 rounded-lg bg-red-600 py-2 text-sm text-white transition hover:bg-red-500"
            >
              Delete for good
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="rounded-lg border border-line px-3 py-2 text-sm text-white/80"
            >
              Keep
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="text-sm text-red-400 transition hover:text-red-300"
          >
            Delete item
          </button>
        )}
      </div>
    </div>
  );
}
