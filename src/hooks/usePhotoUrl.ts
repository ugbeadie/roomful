import { useEffect, useState } from "react";
import { store as db } from "../lib/db";

const urls = new Map<string, string>();

export function usePhotoUrl(photoId?: string): string | undefined {
  const [url, setUrl] = useState(() =>
    photoId ? urls.get(photoId) : undefined,
  );

  useEffect(() => {
    if (!photoId) {
      setUrl(undefined);
      return;
    }

    const cached = urls.get(photoId);
    if (cached) {
      setUrl(cached);
      return;
    }

    let cancelled = false;
    db.getPhoto(photoId).then((photo) => {
      if (!photo || cancelled) return;
      const objectUrl = URL.createObjectURL(photo.blob);
      urls.set(photoId, objectUrl);
      setUrl(objectUrl);
    });

    return () => {
      cancelled = true;
    };
  }, [photoId]);

  return url;
}

export function releaseAllPhotoUrls() {
  for (const url of urls.values()) URL.revokeObjectURL(url);
  urls.clear();
}

export function releasePhotoUrl(photoId: string) {
  const url = urls.get(photoId);
  if (!url) return;
  URL.revokeObjectURL(url);
  urls.delete(photoId);
}
