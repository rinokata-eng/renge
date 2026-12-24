interface TashikaniMascotProps {
  size?: number;
  className?: string;
  title?: string;
  pose?: 'sit' | 'rise' | 'stand' | 'walk';
  /** 歩く向き。大きいハサミは常に左（反転しない）ので、脚の動きだけで向きを表す */
  direction?: 'left' | 'right';
}

/**
 * タシカニ（シオマネキ）ベクター版（2026-12-24 元案からトレース、承認済み）
 * pose="sit"：普段の座り姿 / "rise"：立ち上がりかけ / "stand"：立ち姿 / "walk"：歩き
 * 歩きは上半身（身体＋両ハサミ）の絵に脚だけを別に描いてバタバタさせる。
 * 身体は揺らさない。大きいハサミは常に左で、左右反転はしない。
 * 絵は public/tashikani/*.svg（キャッシュされるので繰り返し表示でも重くならない）。
 * size は横幅。表示ボックスは size×size で高さを固定し、ポーズが変わっても
 * 周りのレイアウトが跳ねない（絵自体は下揃えで、はみ出しは見える）。
 */
const POSE_SRC = {
  sit: '/tashikani/sit.svg',
  rise: '/tashikani/rise.svg',
  stand: '/tashikani/stand.svg',
} as const;

// 脚の付け根（upper.svg の viewBox 1058×1213 座標）
const LEGS = [
  { hipX: 455, kneeX: 428, toeX: 408 },
  { hipX: 698, kneeX: 726, toeX: 746 },
];
const HIP_Y = 692;
const KNEE_Y = 940;
const ANKLE_Y = 1168;

function WalkingLegs({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg
      viewBox="0 0 1058 1213"
      className="absolute inset-0 h-full w-full"
      aria-hidden="true"
      focusable="false"
    >
      {LEGS.map((leg, i) => {
        const d = `M ${leg.hipX} ${HIP_Y} L ${leg.kneeX} ${KNEE_Y} L ${leg.hipX} ${ANKLE_Y} L ${leg.toeX} ${ANKLE_Y + 12}`;
        return (
          <g
            key={leg.hipX}
            className={`tashikani-leg tashikani-leg-${direction}`}
            style={{
              transformOrigin: `${leg.hipX}px ${HIP_Y}px`,
              animationDelay: i === 0 ? '0ms' : '-150ms',
            }}
          >
            <path d={d} fill="none" stroke="#2B2320" strokeWidth="66" strokeLinecap="round" strokeLinejoin="round" />
            <path d={d} fill="none" stroke="#F7BCA8" strokeWidth="42" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        );
      })}
    </svg>
  );
}

export function TashikaniMascot({
  size = 36,
  className = '',
  title = 'タシカニ',
  pose = 'sit',
  direction = 'right',
}: TashikaniMascotProps) {
  return (
    <span
      role="img"
      aria-label={title}
      className={`relative inline-flex shrink-0 items-end justify-center ${className}`.trim()}
      style={{ width: size, height: size }}
    >
      {pose === 'walk' ? (
        <span className="relative block" style={{ width: size, height: (size * 1213) / 1058 }}>
          <WalkingLegs direction={direction} />
          {/* eslint-disable-next-line @next/next/no-img-element -- ベクター素材をそのまま出す */}
          <img
            src="/tashikani/upper.svg"
            alt=""
            width={size}
            height={(size * 1213) / 1058}
            className="absolute inset-0 h-full w-full"
            draggable={false}
          />
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element -- ベクター素材をそのまま出す
        <img
          src={POSE_SRC[pose]}
          alt=""
          width={size}
          className="block h-auto max-w-none"
          draggable={false}
        />
      )}
    </span>
  );
}
