export function AudioToggleButton({
  enabled,
  onToggle,
}: {
  enabled: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={`audio-btn${enabled ? ' audio-btn--on' : ''}`}
      aria-label={enabled ? 'Turn sound off' : 'Turn sound on'}
      aria-pressed={enabled}
      onClick={onToggle}
    >
      <svg width="36" height="36" viewBox="0 0 40 40" fill="none" aria-hidden="true">
        <path
          d="M8 15 H14 L23 8 V32 L14 25 H8 C6.8 25 6 24.2 6 23 V17 C6 15.8 6.8 15 8 15 Z"
          fill={enabled ? '#2EC4B6' : '#C9C0B5'}
          stroke="#2D2A32"
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {enabled ? (
          <>
            <path
              d="M28 14.5 C30.5 17 30.5 23 28 25.5"
              stroke="#FF9F1C"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
            <path
              d="M32.5 10.5 C36.8 15 36.8 25 32.5 29.5"
              stroke="#FF4D6D"
              strokeWidth="3.5"
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d="M28 15 L35 25 M35 15 L28 25"
            stroke="#6E6778"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
        )}
      </svg>
    </button>
  );
}
