import { motion } from "motion/react";
import { Thumb } from "./Thumb";
import { formatNaira } from "../lib/money";
import { listContainer, listItem, snap } from "../lib/motion";
import type { Match } from "../lib/search";

type Props = {
  query: string;
  elsewhere: Match[];
  onPhotograph: () => void;
  onClear: () => void;
  onSelect: (roomId: string, itemId: string) => void;
};

const NEAR_MISS_LIMIT = 4;

/** One heading per room, however many of its items came back. */
function groupByRoom(matches: Match[]): [Match["room"], Match["item"][]][] {
  const grouped: [Match["room"], Match["item"][]][] = [];
  for (const { item, room } of matches) {
    const existing = grouped.find(([r]) => r.id === room.id);
    if (existing) existing[1].push(item);
    else grouped.push([room, [item]]);
  }
  return grouped;
}

/**
 * A search that finds nothing is a dead end, so this names the query back,
 * says what was actually searched, and offers the two real ways out.
 */
export function NoMatches({
  query,
  elsewhere,
  onPhotograph,
  onClear,
  onSelect,
}: Props) {
  const near = elsewhere.slice(0, NEAR_MISS_LIMIT);

  return (
    <motion.div
      variants={listContainer}
      initial="hidden"
      animate="shown"
      className="flex flex-col gap-4 pt-2"
    >
      <motion.h2
        variants={listItem}
        className="text-[22px] font-semibold leading-[1.25] tracking-[-0.02em] text-pretty"
      >
        Nothing here is called “{query}”.
      </motion.h2>

      <motion.p
        variants={listItem}
        className="text-[15px] leading-[1.5] text-secondary text-pretty"
      >
        Names and serial numbers are searched, in every room. If you haven't
        catalogued it yet, this is where to add it.
      </motion.p>

      <motion.button
        variants={listItem}
        onClick={onPhotograph}
        whileTap={{ scale: 0.98 }}
        transition={snap}
        className="mt-1 h-[50px] truncate rounded-xl bg-accent px-4 text-[15px] font-semibold text-white transition hover:bg-accent-hover"
      >
        Photograph a {query} now
      </motion.button>

      <motion.button
        variants={listItem}
        onClick={onClear}
        whileTap={{ scale: 0.98 }}
        transition={snap}
        className="h-[50px] rounded-xl border border-line text-[15px] font-medium transition hover:border-faint"
      >
        Clear the search
      </motion.button>

      {groupByRoom(near).map(([room, found]) => (
        <motion.div
          key={room.id}
          variants={listItem}
          className="flex flex-col gap-2.5 border-t border-hairline pt-4"
        >
          <p className="font-mono text-[10px] uppercase tracking-[0.13em] text-muted">
            Close, in {room.name}
          </p>
          {found.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelect(room.id, item.id)}
              className="flex w-full items-center gap-3 text-left"
            >
              <Thumb
                photoId={item.photoId}
                alt={item.name}
                compact
                className="h-10 w-10 shrink-0 rounded-lg"
              />
              <span className="min-w-0 flex-1 truncate text-[14.5px] font-medium">
                {item.name}
              </span>
              <span className="shrink-0 text-[15px] font-semibold tabular-nums">
                {formatNaira(item.valueNaira)}
              </span>
            </button>
          ))}
        </motion.div>
      ))}
    </motion.div>
  );
}
