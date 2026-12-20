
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

  const ratio =
    dailyNorm > 0 ? (totalAmount / dailyNorm) * 100 : 0;

  const percentage = Math.round(ratio);
  const progress = Math.min(100, Math.max(0, ratio));

  const waterLevel = 340 - (progress / 100) * 250;

  const excessAmount =
    dailyNorm > 0
      ? Math.max(0, totalAmount - dailyNorm)
      : 0;

  const excessPercentage =
    dailyNorm > 0
      ? Math.round((excessAmount / dailyNorm) * 100)
      : 0;

  const hasExcess = excessAmount > 0;

  return (
    <div className={css.container}>
      <div className={css.visual}>
        <svg
          className={css.bottle}
          viewBox="0 0 260 400"
          role="img"
          aria-label={`Water bottle: ${Math.min(
            100,
            percentage
          )}% filled`}
        >
          <defs>
            <linearGradient id={`${id}-glass`}>
              <stop
                offset="0%"
                stopColor="var(--bottle-glass-start)"
              />
              <stop
                offset="45%"
                stopColor="var(--bottle-glass-middle)"
              />
              <stop
                offset="100%"
                stopColor="var(--bottle-glass-end)"
              />
            </linearGradient>

            <linearGradient
              id={`${id}-water`}
              x1="0"
              y1="0"
              x2="1"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor="var(--bottle-water-start)"
              />
              <stop
                offset="100%"
                stopColor="var(--bottle-water-end)"
              />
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
            fill="var(--color-primary)"
            opacity="0.12"
          />

          <path
            d="M100 50 H160 V72
               Q205 95 205 130
               V320 Q205 340 185 340
               H75 Q55 340 55 320
               V130 Q55 95 100 72 Z"
            fill={`url(#${id}-glass)`}
            stroke="var(--bottle-outline)"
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
              fill="var(--bottle-highlight)"
              opacity="0.65"
            />

            {[140, 180, 220, 260, 300].map((y) => (
              <line
                key={y}
                x1="175"
                x2="193"
                y1={y}
                y2={y}
                stroke="var(--color-primary)"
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
            fill="var(--color-primary)"
          />

          {[104, 116, 128, 140, 152].map((x) => (
            <line
              key={x}
              x1={x}
              x2={x}
              y1="25"
              y2="47"
              stroke="var(--bottle-outline)"
              strokeWidth="2"
            />
          ))}

          <rect
            x="88"
            y="185"
            width="84"
            height="65"
            rx="10"
            fill="var(--bottle-label-background)"
            opacity="0.88"
          />

          <text
            x="130"
            y="212"
            textAnchor="middle"
            fill="var(--bottle-label-text)"
            fontSize="24"
            fontWeight="700"
            className="notranslate"
          >
            {`${Math.min(100, percentage)}%`}
          </text>

          <text
            x="130"
            y="232"
            textAnchor="middle"
            fill="var(--bottle-label-text)"
            fontSize="12"
          >
            Progress
          </text>
        </svg>

        {hasExcess && (
          <div
            className={css.excess}
            role="status"
            aria-label={`${excessAmount} ml above daily goal`}
          >
            <div className={css.drop}>
              <svg
                viewBox="0 0 100 120"
                className={css.dropIcon}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient
                    id={`${id}-excess`}
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="1"
                  >
                    <stop
                      offset="0%"
                      stopColor="var(--bottle-drop-start)"
                    />
                    <stop
                      offset="100%"
                      stopColor="var(--bottle-drop-end)"
                    />
                  </linearGradient>
                </defs>

                <path
                  d="M50 8
                     C42 24 10 57 10 79
                     A40 40 0 0 0 90 79
                     C90 57 58 24 50 8 Z"
                  fill={`url(#${id}-excess)`}
                  stroke="var(--color-primary)"
                  strokeWidth="2"
                />

                <path
                  d="M27 65 Q18 85 32 96"
                  fill="none"
                  stroke="var(--bottle-highlight)"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.75"
                />
              </svg>

              <span
                className={css.excessPercentage}
                translate="no"
              >
                {`+${excessPercentage}%`}
              </span>
            </div>

            <strong
              className={css.excessAmount}
              translate="no"
            >
              {`+${excessAmount} ml`}
            </strong>

            <span className={css.excessLabel}>
              Above daily goal
            </span>
          </div>
        )}
      </div>

      <p className={css.caption}>
        Stay hydrated. Feel better.
      </p>
    </div>
  );
}
