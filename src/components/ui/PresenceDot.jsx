export default function PresenceDot({ online, size = "sm", className = "" }) {
  const sizeMap = {
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5",
  };

  return (
    <span
      aria-label={online ? "Online" : "Offline"}
      className={`
        inline-block rounded-full shrink-0
        ${online ? "bg-emerald-400" : "bg-zinc-600"}
        ${sizeMap[size]} ${className}
      `}
    />
  );
}
