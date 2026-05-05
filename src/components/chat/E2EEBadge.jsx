export default function E2EEBadge({ variant = "full", className = "" }) {
  const LockIcon = () => (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className="w-3.5 h-3.5 shrink-0"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M12 1.5a5.25 5.25 0 00-5.25 5.25v3a3 3 0 00-3 3v6.75a3 3 0 003 3h10.5a3 3 0 003-3v-6.75a3 3 0 00-3-3v-3c0-2.9-2.35-5.25-5.25-5.25zm3.75 8.25v-3a3.75 3.75 0 10-7.5 0v3h7.5z"
        clipRule="evenodd"
      />
    </svg>
  );

  if (variant === "compact") {
    return (
      <span
        className={`inline-flex items-center gap-1 text-emerald-400 text-xs font-medium ${className}`}
        title="End-to-end encrypted — only you and the recipient can read these messages"
      >
        <LockIcon />
        SECURE LINK ACTIVE
      </span>
    );
  }

  if (variant === "pill") {
    return (
      <span
        className={`
          inline-flex items-center gap-1 px-2 py-0.5 rounded-full
          bg-emerald-400/10 text-emerald-400 text-[11px] font-semibold
          border border-emerald-400/20 ${className}
        `}
        title="End-to-end encrypted"
      >
        <LockIcon />
        E2EE
      </span>
    );
  }

  // variant === 'full'
  return (
    <span
      className={`
        inline-flex items-center gap-1.5
        text-emerald-400 text-xs font-medium ${className}
      `}
      title="End-to-end encrypted — only you and the recipient can read these messages"
    >
      <LockIcon />
      E2EE Verified
    </span>
  );
}
