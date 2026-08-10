import { Component, type ReactNode } from "react";
import { Wordmark } from "./Wordmark";
import { createBackup } from "../lib/backup";
import { download } from "../lib/download";
import { useStore } from "../lib/store";

type Props = { children: ReactNode };
type State = { error: Error | null; at: string | null };

/**
 * On-device storage is the reason this can be said plainly, so it leads with
 * the reassurance and puts the technical line last, small and in mono.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null, at: null };

  static getDerivedStateFromError(error: Error): State {
    return {
      error,
      at: new Date().toLocaleString("en-GB", {
        dateStyle: "medium",
        timeStyle: "short",
      }),
    };
  }

  componentDidCatch(error: Error) {
    console.error("Roomful render failed", error);
  }

  render() {
    const { error, at } = this.state;
    if (!error) return this.props.children;

    // The store is a plain subscription, so it is readable even though the
    // tree that was rendering it fell over.
    const { items, loaded } = useStore.getState();

    return (
      <div className="flex h-full flex-col pt-[env(safe-area-inset-top)]">
        <div className="shrink-0 px-[22px] pt-2">
          <Wordmark />
        </div>

        <div className="flex flex-1 items-center justify-center px-[22px] py-6">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-6">
            <h1 className="text-[23px] font-semibold leading-[1.22] tracking-[-0.02em] text-pretty">
              This screen didn't load. Your inventory is still here.
            </h1>

            <p className="mt-3.5 text-[14.5px] leading-[1.5] text-secondary text-pretty">
              {loaded
                ? `All ${items.length} ${items.length === 1 ? "item sits" : "items sit"} in this device's own storage.`
                : "Everything you have catalogued sits in this device's own storage."}{" "}
              Nothing was ever sent anywhere, so a screen that fails to draw
              can't take anything with it.
            </p>

            <button
              onClick={() => window.location.reload()}
              className="mt-4 h-[52px] w-full rounded-[13px] bg-accent text-[15.5px] font-semibold text-white transition hover:bg-accent-hover"
            >
              Reload
            </button>

            <button
              onClick={async () => {
                const blob = await createBackup();
                download(
                  blob,
                  `roomful-backup-${new Date().toISOString().slice(0, 10)}.json`,
                );
              }}
              className="mt-2.5 h-[50px] w-full rounded-[13px] border border-line text-[15px] font-medium transition hover:border-faint"
            >
              Save a backup file
            </button>

            <p className="mt-3.5 border-t border-hairline pt-3.5 font-mono text-[11.5px] leading-[1.6] text-muted">
              {at} · {error.name}
              {error.message ? `: ${error.message}` : ""}
            </p>
          </div>
        </div>
      </div>
    );
  }
}
