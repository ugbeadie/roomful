import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { Thumb } from "./Thumb";
import { StorageFull } from "./StorageFull";
import { compressImage } from "../lib/image";
import { parseNaira } from "../lib/money";
import { useStore } from "../lib/store";
import { useIsDesktop } from "../hooks/useMediaQuery";
import { listContainer, listItem, reveal, snap, spring } from "../lib/motion";
import type { Item, Photo } from "../lib/types";

type FieldProps = {
  label: string;
  value: string;
  placeholder?: string;
  type?: string;
  inputClassName?: string;
  /** Rendered inside the field, ahead of the value — the ₦ on a price. */
  prefix?: string;
  onChange: (next: string) => void;
  onEnter: () => void;
};

function Field({
  label,
  value,
  placeholder,
  type = "text",
  inputClassName = "text-[17px] font-medium",
  prefix,
  onChange,
  onEnter,
}: FieldProps) {
  return (
    <motion.label
      variants={listItem}
      className="block border-b border-hairline py-4"
    >
      <span className="mb-2 block font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
        {label}
      </span>
      <span className="flex items-baseline gap-1.5">
        {prefix && (
          <span className={`shrink-0 text-faint ${inputClassName}`}>
            {prefix}
          </span>
        )}
        <input
          type={type}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onEnter()}
          className={`min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint ${inputClassName}`}
        />
      </span>
    </motion.label>
  );
}

type Props = {
  item: Item;
  roomName: string;
  onClose?: () => void;
  onDeleted?: () => void;
};

export function DetailPane({ item, roomName, onClose, onDeleted }: Props) {
  const navigate = useNavigate();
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
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  // Tracked here rather than read off the store, so a quota failure raised by
  // some other pane cannot take this one over.
  const [outOfSpace, setOutOfSpace] = useState(false);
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
      const failed = useStore.getState();
      if (failed.error) {
        if (failed.errorKind === "quota") setOutOfSpace(true);
        return;
      }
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

    setSavedAt(
      new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    );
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

  if (outOfSpace) {
    return (
      <StorageFull
        itemName={item.name}
        onRetry={() => {
          clearError();
          setOutOfSpace(false);
        }}
        onExport={() => {
          clearError();
          navigate("/export");
        }}
      />
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex shrink-0 items-center justify-between gap-3 px-[22px] pb-3.5 pt-0.5">
        {onClose ? (
          <motion.button
            onClick={onClose}
            whileTap={{ scale: 0.94, x: -3 }}
            transition={snap}
            className="min-w-0 truncate text-[15px] font-medium text-accent-soft"
          >
            ← {roomName}
          </motion.button>
        ) : (
          <span className="min-w-0 truncate font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
            {roomName}
          </span>
        )}

        <AnimatePresence>
          {dirty && (
            <motion.span
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={snap}
              className="shrink-0 font-mono text-[10px] uppercase tracking-[0.1em] text-danger"
            >
              Unsaved
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        variants={listContainer}
        initial="hidden"
        animate="shown"
        className="min-h-0 flex-1 overflow-y-auto border-t border-line bg-surface"
      >
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          {...(isDesktop ? {} : { capture: "environment" as const })}
          onChange={onFile}
          className="sr-only"
        />

        <motion.button
          type="button"
          variants={listItem}
          onClick={() => fileRef.current?.click()}
          disabled={busy}
          whileTap={{ scale: 0.995 }}
          transition={snap}
          className={`relative block w-full overflow-hidden ${
            isDesktop ? "mx-auto mt-5 w-[calc(100%-3.25rem)] rounded-xl" : ""
          } ${busy ? "opacity-60" : ""}`}
        >
          <div className="relative aspect-square w-full">
            <AnimatePresence initial={false}>
              {pendingPreview ? (
                <motion.img
                  key="pending"
                  src={pendingPreview}
                  alt=""
                  initial={{ opacity: 0, scale: 1.03 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={spring}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              ) : (
                <motion.div
                  key={item.photoId ?? "none"}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="absolute inset-0"
                >
                  <Thumb
                    photoId={item.photoId}
                    alt={item.name}
                    className="h-full w-full"
                  />
                </motion.div>
              )}
            </AnimatePresence>

            {/* The pill is dark now, and so is half of any photo it lands on,
                so it carries its own edge to stay a pill. */}
            {item.photoId && !pendingPreview && (
              <span className="absolute bottom-3 right-3 rounded-lg border border-line bg-surface/90 px-3 py-2 text-[13px] font-semibold text-ink">
                {busy ? "Processing…" : "Replace"}
              </span>
            )}
          </div>
        </motion.button>

        {/* Red only ever means gone or unsaved. */}
        <AnimatePresence>
          {pendingPhoto && (
            <motion.div
              variants={reveal}
              initial="hidden"
              animate="shown"
              exit="exit"
              className="overflow-hidden"
            >
              <div className="flex items-center justify-between gap-3 border-b border-danger-line bg-danger-bg px-[22px] py-3">
                <p className="text-[13px] leading-[1.35] text-danger-ink">
                  New photo. It replaces the old one when you save.
                </p>
                <button
                  onClick={clearPending}
                  className="shrink-0 text-[13.5px] font-semibold text-danger-ink"
                >
                  Discard
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence>
          {(failure ?? storeError) && (
            <motion.div
              variants={reveal}
              initial="hidden"
              animate="shown"
              exit="exit"
              className="overflow-hidden"
            >
              <p className="border-b border-danger-line bg-danger-bg px-[22px] py-3 text-[13px] leading-[1.35] text-danger-ink">
                {failure ?? storeError}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="px-[22px] pb-2">
          <Field label="Name" value={name} onChange={setName} onEnter={save} />
          <Field
            label="Replacement value"
            value={value}
            prefix="₦"
            inputClassName="text-[30px] font-semibold tracking-[-0.03em] tabular-nums"
            onChange={setValue}
            onEnter={save}
          />
          <div className="flex gap-[22px]">
            <div className="min-w-0 flex-1">
              <Field
                label="Serial"
                value={serial}
                placeholder="DCD771C2"
                inputClassName="font-mono text-[15px]"
                onChange={setSerial}
                onEnter={save}
              />
            </div>
            <div className="min-w-0 flex-1">
              <Field
                label="Bought"
                type="date"
                value={purchaseDate}
                inputClassName="font-mono text-[15px]"
                onChange={setPurchaseDate}
                onEnter={save}
              />
            </div>
          </div>

          <motion.button
            variants={listItem}
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="pt-[18px] text-[14.5px] font-medium text-accent-soft transition hover:text-accent-soft-hover disabled:text-faint"
          >
            {item.photoId ? "Replace photo" : "Add a photo"}
          </motion.button>
        </div>
      </motion.div>

      <div className="shrink-0 border-t border-line bg-surface px-[22px] pb-[calc(1.875rem+env(safe-area-inset-bottom))] pt-3.5">
        <div className="flex items-center gap-4">
          <motion.button
            onClick={save}
            disabled={!dirty || !name.trim() || busy}
            whileTap={dirty && !busy ? { scale: 0.98 } : undefined}
            transition={snap}
            className="h-[54px] flex-1 rounded-[14px] bg-accent text-base font-semibold text-white transition hover:bg-accent-hover disabled:bg-hairline disabled:text-faint"
          >
            Save
          </motion.button>

          {savedAt && !dirty && (
            <span className="shrink-0 text-sm text-muted">Saved {savedAt}</span>
          )}

          <AnimatePresence mode="wait" initial={false}>
            {confirming ? (
              <motion.span
                key="confirm"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={snap}
                className="flex shrink-0 items-center gap-2"
              >
                <button
                  onClick={async () => {
                    await removeItem(item.id);
                    onDeleted?.();
                  }}
                  className="rounded-[10px] bg-danger-fill px-3 py-2 text-[13px] font-semibold text-white"
                >
                  Delete for good
                </button>
                <button
                  onClick={() => setConfirming(false)}
                  className="rounded-[10px] border border-line px-3 py-2 text-[13px]"
                >
                  Keep
                </button>
              </motion.span>
            ) : (
              <motion.button
                key="delete"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -5 }}
                transition={snap}
                onClick={() => setConfirming(true)}
                className="shrink-0 px-2 text-[15px] font-medium text-danger"
              >
                Delete
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
