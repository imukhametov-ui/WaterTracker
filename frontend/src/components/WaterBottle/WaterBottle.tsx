import { useId } from "react";
import css from "./WaterBottle.module.css";

interface WaterBottleProps {
  totalAmount: number;
  dailyNorm: number;
}

export default function WaterBottle({
  totalAmount,
  dailyNorm,
}: WaterBottleProps) {
  const id = useId();

  const percentage =
    dailyNorm > 0
      ? Math.round((totalAmount / dailyNorm) * 100)
      : 0;

  const progress = Math.min(100, Math.max(0, percentage));
  const waterLevel = 340 - (progress / 100) * 250;

  return (
    <div className={css.container}>
      <svg
        className={css.bottle}
        viewBox="0 0 260 400"
        role="img"
        aria-label={`Water bottle: ${percentage}% of daily goal`}
      >
        <defs>
          <linearGradient id={`${id}-glass`}>
            <stop offset="0%" stopColor="#d7edff" />
            <stop offset="45%" stopColor="#f7fcff" />
            <stop offset="100%" stopColor="#b8d8ff" />
          </linearGradient>

          <linearGradient
            id={`${id}-water`}
            x1="0"
            y1="0"
            x2="1"
            y2="1"
          >
            <stop offset="0%" stopColor="#9edfff" />
            <stop offset="100%" stopColor="#407bff" />
          </linearGradient>

          <clipPath id={`${id}-clip`}>
            <path
              d="M100 50 H160 V72
                 Q205 95 205 130
                 V320 Q205 340 185 340
                 H75 Q55 340 55 320
                 V130 Q55 95 100 72 Z"
            />
          </clipPath>
        </defs>

        <ellipse
          cx="130"
          cy="360"
          rx="85"
          ry="12"
          fill="#407bff"
          opacity="0.12"
        />

        <path
          d="M100 50 H160 V72
             Q205 95 205 130
             V320 Q205 340 185 340
             H75 Q55 340 55 320
             V130 Q55 95 100 72 Z"
          fill={`url(#${id}-glass)`}
          stroke="#8baaff"
          strokeWidth="2"
        />

        <g clipPath={`url(#${id}-clip)`}>
          <rect
            className={css.water}
            x="55"
            y={waterLevel}
            width="150"
            height={340 - waterLevel}
            fill={`url(#${id}-water)`}
          />

          <rect
            x="68"
            y="115"
            width="10"
            height="200"
            rx="5"
            fill="#ffffff"
            opacity="0.65"
          />

          {[140, 180, 220, 260, 300].map((y) => (
            <line
              key={y}
              x1="175"
              x2="193"
              y1={y}
              y2={y}
              stroke="#407bff"
              strokeWidth="2"
              opacity="0.5"
            />
          ))}
        </g>

        <rect
          x="94"
          y="20"
          width="72"
          height="32"
          rx="7"
          fill="#407bff"
        />

        {[104, 116, 128, 140, 152].map((x) => (
          <line
            key={x}
            x1={x}
            x2={x}
            y1="25"
            y2="47"
            stroke="#9ebbff"
            strokeWidth="2"
          />
        ))}

        <rect
          x="88"
          y="185"
          width="84"
          height="65"
          rx="10"
          fill="#ffffff"
          opacity="0.88"
        />

        <text
          x="130"
          y="212"
          textAnchor="middle"
          fill="#407bff"
          fontSize="24"
          fontWeight="700"
        >
          {percentage}%
        </text>

        <text
          x="130"
          y="232"
          textAnchor="middle"
          fill="#407bff"
          fontSize="12"
        >
          Daily goal
        </text>
      </svg>

      <p className={css.caption}>
        Stay hydrated. Feel better.
      </p>
    </div>
  );
}