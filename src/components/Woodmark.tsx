type Props = {
  className?: string;
};

export function Wordmark({ className = "" }: Props) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      🏠
      <span className="text-[15px] font-semibold tracking-tight">Roomful</span>
    </div>
  );
}
