
import css from "./WaterRatioPanel.module.css";

interface WaterRatioPanelProps {
  totalAmount: number;
  dailyNorm: number;
  onAddWater: () => void;
}

export default function WaterRatioPanel({
  totalAmount,
  dailyNorm,
  onAddWater,
}: WaterRatioPanelProps) {
  const percentage =
    dailyNorm > 0
      ? Math.round((totalAmount / dailyNorm) * 100)
      : 0;

  const progress = Math.min(100, Math.max(0, percentage));

  return (
    <section className={css.container}>
      <h2 className={css.title}>Today</h2>

      <div className={css.content}>
        <div className={css.progressContainer}>
          <div
            className={css.progressTrack}
            role="progressbar"
            aria-label="Daily water consumption"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            aria-valuetext={`${percentage}% of daily goal`}
          >
            <div
              className={css.progressFill}
              style={{ width: `${progress}%` }}
            />
          </div>

          <div className={css.labels} translate="no">
            <span>0%</span>
            <span>50%</span>
            <span>100%</span>
          </div>

          <p className={css.summary} translate="no">
            <span>{`${totalAmount} / ${dailyNorm} ml`}</span>
            <strong>{`${percentage}%`}</strong>
          </p>
        </div>

        <button
          type="button"
          className={css.addButton}
          onClick={onAddWater}
        >
          + Add water
        </button>
      </div>
    </section>
  );
}
