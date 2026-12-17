export function NavArrowButton({
  direction,
  ariaLabel,
  pulse = false,
  onClick,
}: {
  direction: 'prev' | 'next';
  ariaLabel: string;
  pulse?: boolean;
  onClick: () => void;
}) {
  const isNext = direction === 'next';
  const fill = pulse ? '#FFFFFF' : '#2D2A32';

  return (
    <button
      type="button"
      className={`nav-arrow-btn${isNext ? ' nav-arrow-btn--next' : ' nav-arrow-btn--prev'}${
        pulse ? ' nav-arrow-btn--pulse' : ''
      }`}
      aria-label={ariaLabel}
      onClick={onClick}
    >
      <svg width="38" height="32" viewBox="0 0 44 36" fill="none" aria-hidden="true">
        {isNext ? (
          <path
            d="M8 14 H24 V6 C24 3.5 27 2.2 28.8 3.9 L40.8 15.9 C42 17.1 42 18.9 40.8 20.1 L28.8 32.1 C27 33.8 24 32.5 24 30 V22 H8 C5.8 22 4 20.2 4 18 C4 15.8 5.8 14 8 14 Z"
            fill={fill}
          />
        ) : (
          <path
            d="M36 14 H20 V6 C20 3.5 17 2.2 15.2 3.9 L3.2 15.9 C2 17.1 2 18.9 3.2 20.1 L15.2 32.1 C17 33.8 20 32.5 20 30 V22 H36 C38.2 22 40 20.2 40 18 C40 15.8 38.2 14 36 14 Z"
            fill={fill}
          />
        )}
      </svg>
    </button>
  );
}
