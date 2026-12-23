interface TashikaniMascotProps {
  size?: number;
  className?: string;
  title?: string;
}

/**
 * タシカニ（シオマネキ）の座り姿（仮SVG）
 * ※本番イラスト決定時はこのコンポーネントの中身だけ差し替える
 */
export function TashikaniMascot({
  size = 36,
  className = '',
  title = 'タシカニ',
}: TashikaniMascotProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <path
        d="M42 36 C48 22, 60 22, 58 34 C56 42, 46 44, 42 36 Z"
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M49 28 L57 31" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
      <path
        d="M21 38 C16 32, 9 34, 10 41 C11 45, 18 44, 21 38 Z"
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="32"
        cy="42"
        rx="16"
        ry="12"
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
      />
      <line x1="25" y1="31" x2="25" y2="23" stroke="#2B2426" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="39" y1="31" x2="39" y2="23" stroke="#2B2426" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="25" cy="21" r="4" fill="#FFFFFF" stroke="#2B2426" strokeWidth="2" />
      <circle cx="39" cy="21" r="4" fill="#FFFFFF" stroke="#2B2426" strokeWidth="2" />
      <circle cx="25" cy="21" r="1.8" fill="#2B2426" />
      <circle cx="39" cy="21" r="1.8" fill="#2B2426" />
      <line x1="29" y1="43" x2="35" y2="43" stroke="#2B2426" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="32" cy="54" rx="18" ry="3" fill="#EDDDE1" />
    </svg>
  );
}
