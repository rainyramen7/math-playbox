export function HomeButton({ onHome }: { onHome: () => void }) {
  return (
    <button type="button" className="home-btn" aria-label="Home" onClick={onHome}>
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path
          d="M5 19 L20 6 L35 19"
          stroke="#FF4D6D"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M10 18 V33 C10 34.1 10.9 35 12 35 H28 C29.1 35 30 34.1 30 33 V18"
          fill="#FFCA3A"
          stroke="#2D2A32"
          strokeWidth="3.5"
          strokeLinejoin="round"
        />
        <rect
          x="16.5"
          y="23"
          width="7"
          height="12"
          rx="3"
          fill="#38B6FF"
          stroke="#2D2A32"
          strokeWidth="3"
        />
      </svg>
    </button>
  );
}
