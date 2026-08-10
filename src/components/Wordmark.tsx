type Props = {
  className?: string;
  /** Desktop chrome runs a touch smaller than the mobile screens. */
  size?: "sm" | "md";
};

export function Wordmark({ className = "", size = "md" }: Props) {
  const small = size === "sm";
  return (
    <span className={`flex items-center gap-2 ${className}`}>
      <span
        aria-hidden
        className={`leading-none ${small ? "text-[19px]" : "text-[21px]"}`}
      >
        🏠
      </span>
      <span
        className={`font-display font-bold tracking-[-0.01em] text-ink ${
          small ? "text-[20px]" : "text-[22px]"
        }`}
      >
        Roomful
      </span>
    </span>
  );
}
