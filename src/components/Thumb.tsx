import { motion } from "motion/react";
import { usePhotoUrl } from "../hooks/usePhotoUrl";
import { ease } from "../lib/motion";

type Props = {
  photoId?: string;
  alt: string;
  className?: string;
  /** Drops the caption for the small sizes that cannot carry it. */
  compact?: boolean;
};

export function Thumb({ photoId, alt, className = "", compact }: Props) {
  const url = usePhotoUrl(photoId);

  // No radius of its own — callers set it, so nothing has to fight a default.
  if (url) {
    return (
      <div className={`overflow-hidden bg-hairline ${className}`}>
        {/* Photos arrive from IndexedDB a beat after the row paints, so they
            ease in rather than popping. */}
        <motion.img
          key={url}
          src={url}
          alt={alt}
          initial={{ opacity: 0, scale: 1.04 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4, ease }}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  // A missing photo is a to-do, not a broken image — so it is drawn, not
  // defaulted: a dashed frame that says what is absent.
  return (
    <div
      className={`flex flex-col items-center justify-center gap-1.5 overflow-hidden border-[1.5px] border-dashed border-line bg-raised ${className}`}
    >
      <svg
        viewBox="0 0 26 20"
        fill="none"
        aria-hidden
        className={compact ? "w-1/2 max-w-[18px]" : "w-[26px]"}
      >
        <rect
          x="0.75"
          y="0.75"
          width="24.5"
          height="18.5"
          rx="3.25"
          stroke="var(--color-muted)"
          strokeWidth="1.5"
        />
      </svg>
      {!compact && (
        <span className="font-mono text-[10px] leading-none text-muted">
          No photo
        </span>
      )}
      <span className="sr-only">{alt}</span>
    </div>
  );
}
