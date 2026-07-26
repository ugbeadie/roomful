import { useState } from "react";
import { loadSampleHome } from "../lib/seed";
import { useStore } from "../lib/store";

type Props = {
  onCreated: (roomId: string) => void;
};

export function EmptyState({ onCreated }: Props) {
  const load = useStore((s) => s.load);
  const addRoom = useStore((s) => s.addRoom);

  const [naming, setNaming] = useState(false);
  const [draft, setDraft] = useState("");
  const [progress, setProgress] = useState<string | null>(null);

  async function createRoom() {
    const name = draft.trim();
    if (!name) return;
    const room = await addRoom(name);
    onCreated(room.id);
  }

  async function loadSample() {
    setProgress("Furnishing…");
    try {
      await loadSampleHome((done, total) =>
        setProgress(`Adding item ${done} of ${total}…`),
      );
      await load();
    } finally {
      setProgress(null);
    }
  }

  return (
    <div className="flex h-full flex-col items-center justify-center px-6 text-center">
      <svg viewBox="0 0 96 96" fill="none" className="mb-6 h-24 w-24">
        <path
          d="M14 42L48 18l34 24v34a4 4 0 01-4 4H18a4 4 0 01-4-4z"
          stroke="var(--color-line)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <rect
          x="30"
          y="52"
          width="16"
          height="14"
          rx="2"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
        />
        <rect
          x="52"
          y="52"
          width="16"
          height="14"
          rx="2"
          stroke="var(--color-line)"
          strokeWidth="2.5"
        />
        <path
          d="M38 44h4M60 44h4"
          stroke="var(--color-line)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>

      <h1 className="text-2xl font-medium tracking-tight">
        Nothing catalogued yet
      </h1>
      <p className="mt-2 max-w-xs text-sm text-muted">
        Photograph what you own, room by room, so you have proof of contents if
        you ever need to claim. Nothing leaves this device.
      </p>

      <div className="mt-7 w-full max-w-xs">
        {naming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              createRoom();
            }}
            className="flex gap-2"
          >
            <input
              autoFocus
              value={draft}
              placeholder="Kitchen"
              enterKeyHint="done"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  setDraft("");
                  setNaming(false);
                }
              }}
              className="min-w-0 flex-1 rounded-xl border border-line bg-panel px-3.5 py-3 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
            <button
              type="submit"
              disabled={!draft.trim()}
              className="shrink-0 rounded-xl bg-accent px-5 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-40"
            >
              Add
            </button>
          </form>
        ) : (
          <div className="flex flex-col gap-2.5">
            <button
              onClick={() => setNaming(true)}
              disabled={Boolean(progress)}
              className="w-full rounded-xl bg-accent py-3 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-40"
            >
              Start with the room you're in
            </button>

            <button
              onClick={loadSample}
              disabled={Boolean(progress)}
              className="w-full rounded-xl border border-line py-3 text-sm text-white/80 transition hover:border-muted hover:text-white disabled:opacity-40"
            >
              {progress ?? "Load a sample home"}
            </button>
          </div>
        )}
      </div>

      <p className="mt-5 max-w-xs text-xs text-muted">
        {naming
          ? "Name it whatever you call it — Kitchen, Boys quarters, Upstairs."
          : "The sample is 37 items across four rooms, handy for seeing how the export looks."}
      </p>
    </div>
  );
}
