const PALETTE = [
  "bg-violet-600",
  "bg-blue-600",
  "bg-cyan-600",
  "bg-teal-600",
  "bg-emerald-600",
  "bg-amber-600",
  "bg-orange-600",
  "bg-rose-600",
  "bg-pink-600",
  "bg-indigo-600",
];

function hashUsername(username = "") {
  let hash = 0;
  for (let i = 0; i < username.length; i++) {
    hash = (hash * 31 + username.charCodeAt(i)) >>> 0;
  }
  return hash % PALETTE.length;
}

function getInitials(displayName, username) {
  const name = displayName || username || "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

const SIZE_MAP = {
  xs: "w-7 h-7 text-[10px]",
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
};

export default function Avatar({
  username,
  displayName,
  size = "md",
  className = "",
}) {
  const color = PALETTE[hashUsername(username)];
  const initials = getInitials(displayName, username);

  return (
    <span
      aria-label={displayName || username}
      className={`
        inline-flex items-center justify-center
        rounded-full font-semibold text-white select-none shrink-0
        ${color} ${SIZE_MAP[size]} ${className}
      `}
    >
      {initials}
    </span>
  );
}
