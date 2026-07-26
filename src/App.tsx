import { useEffect, useState } from "react";
import { useStore, grandTotal } from "./lib/store";
import { formatNaira } from "./lib/money";
import { compressImage } from "./lib/image";

export default function App() {
  const load = useStore((s) => s.load);
  const addRoom = useStore((s) => s.addRoom);
  const rooms = useStore((s) => s.rooms);
  const items = useStore((s) => s.items);
  const loaded = useStore((s) => s.loaded);

  const [result, setResult] = useState<string>("");
  const [preview, setPreview] = useState<string>("");

  useEffect(() => {
    load();
  }, [load]);

  if (!loaded) return <div className="p-8 text-sm text-muted">Loading…</div>;

  return (
    <div className="p-8">
      <button
        onClick={() => addRoom("Garage")}
        className="rounded bg-accent px-3 py-1.5 text-sm"
      >
        Add room
      </button>

      <p className="mt-4 text-sm text-muted">
        {rooms.length} rooms · {items.length} items ·{" "}
        {formatNaira(grandTotal(items))}
      </p>

      <input
        type="file"
        accept="image/*"
        className="mt-6 block text-sm text-muted"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setResult("Working…");
          try {
            const photo = await compressImage(file);
            setResult(
              `${(file.size / 1024 / 1024).toFixed(2)} MB → ${(photo.bytes / 1024).toFixed(0)} KB · ${photo.width}×${photo.height} · ${photo.blob.type}`,
            );
            setPreview(URL.createObjectURL(photo.blob));
          } catch (err) {
            setResult(err instanceof Error ? err.message : "Failed");
          }
        }}
      />

      {result && <p className="mt-3 text-sm">{result}</p>}
      {preview && (
        <img
          src={preview}
          alt=""
          className="mt-3 max-w-xs rounded border border-line"
        />
      )}
    </div>
  );
}
