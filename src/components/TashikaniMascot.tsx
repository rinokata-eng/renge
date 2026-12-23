interface TashikaniMascotProps {
  size?: number;
  className?: string;
  title?: string;
  pose?: 'sit' | 'stand' | 'walk';
}

/**
 * タシカニ（シオマネキ）仮SVG
 * pose="sit"：普段の座り姿（足が見えない）
 * pose="stand"：スクッと立ち上がった姿
 * pose="walk"：歩いてる姿
 * 本イラスト差し替え時はこのファイルの中身を置き換える。
 */
export function TashikaniMascot({
  size = 36,
  className = '',
  title = 'タシカニ',
  pose = 'sit',
}: TashikaniMascotProps) {
  const isStanding = pose === 'stand' || pose === 'walk';
  const isWalking = pose === 'walk';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className={`${className} ${pose === 'stand' ? 'tashikani-stand' : ''} ${pose === 'walk' ? 'tashikani-walk' : ''}`.trim()}
    >
      {isStanding && (
        <g stroke="#2B2426" strokeWidth="2.4" strokeLinecap="round">
          <g className={isWalking ? 'tashikani-leg-l' : ''}>
            <line x1="22" y1="48" x2="15" y2="57" />
            <line x1="27" y1="50" x2="23" y2="59" />
          </g>
          <g className={isWalking ? 'tashikani-leg-r' : ''}>
            <line x1="37" y1="50" x2="41" y2="59" />
            <line x1="42" y1="48" x2="49" y2="57" />
          </g>
        </g>
      )}
      <path
        d={isStanding ? 'M42 30 C49 16, 61 16, 59 28 C57 36, 47 38, 42 30 Z' : 'M42 36 C48 22, 60 22, 58 34 C56 42, 46 44, 42 36 Z'}
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d={isStanding ? 'M49 22 L57 25' : 'M49 28 L57 31'}
        stroke="#FFFFFF"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d={isStanding ? 'M21 32 C16 26, 9 28, 10 35 C11 39, 18 38, 21 32 Z' : 'M21 38 C16 32, 9 34, 10 41 C11 45, 18 44, 21 38 Z'}
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <ellipse
        cx="32"
        cy={isStanding ? 36 : 42}
        rx="16"
        ry="12"
        fill="var(--tashikani-red)"
        stroke="#2B2426"
        strokeWidth="2.5"
      />
      <line x1="25" y1={isStanding ? 25 : 31} x2="25" y2={isStanding ? 17 : 23} stroke="#2B2426" strokeWidth="2.5" strokeLinecap="round" />
      <line x1="39" y1={isStanding ? 25 : 31} x2="39" y2={isStanding ? 17 : 23} stroke="#2B2426" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="25" cy={isStanding ? 15 : 21} r="4" fill="#FFFFFF" stroke="#2B2426" strokeWidth="2" />
      <circle cx="39" cy={isStanding ? 15 : 21} r="4" fill="#FFFFFF" stroke="#2B2426" strokeWidth="2" />
      <circle cx="25" cy={isStanding ? 15 : 21} r="1.8" fill="#2B2426" />
      <circle cx="39" cy={isStanding ? 15 : 21} r="1.8" fill="#2B2426" />
      <line x1="29" y1={isStanding ? 37 : 43} x2="35" y2={isStanding ? 37 : 43} stroke="#2B2426" strokeWidth="2" strokeLinecap="round" />
      <ellipse cx="32" cy={isStanding ? 60 : 54} rx={isStanding ? 14 : 18} ry="3" fill="#EDDDE1" />
    </svg>
  );
}
