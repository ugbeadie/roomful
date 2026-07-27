import { motion } from "motion/react";
import { usePhotoUrl } from "../hooks/usePhotoUrl";
import { ease } from "../lib/motion";

type Props = {
  photoId?: string;
  alt: string;
  className?: string;
};

export function Thumb({ photoId, alt, className = "" }: Props) {
  const url = usePhotoUrl(photoId);

  return (
    <div
      className={`flex items-center justify-center overflow-hidden rounded-lg bg-panel ${className}`}
    >
      {url ? (
        // Photos arrive from IndexedDB a beat after the row paints, so they
        // ease in rather than popping.
        <motion.img
          key={url}
          src={url}
          alt={alt}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease }}
          className="h-full w-full object-cover"
        />
      ) : (
        <svg viewBox="0 0 24 24" fill="none" className="h-1/3 w-1/3 text-muted">
          <rect
            x="3"
            y="4"
            width="18"
            height="16"
            rx="2"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <circle
            cx="9"
            cy="10"
            r="1.6"
            stroke="currentColor"
            strokeWidth="1.5"
          />
          <path
            d="M4 17l4.5-4.5L12 16l3-3 5 5"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      )}
    </div>
  );
}
