import css from "./DailyNorma.module.css";

interface DailyNormaProps {
  dailyNorm: number;
  onEdit?: () => void;
}

export default function DailyNorma({
  dailyNorm,
  onEdit,
}: DailyNormaProps) {
  return (
    <section className={css.container}>
      <h2 className={css.title}>My daily norma</h2>

      <div className={css.content}>
        <span className={css.value}>
          {Number((dailyNorm / 1000).toFixed(2))} L
        </span>

        {onEdit && (
          <button
            type="button"
            className={css.editButton}
            onClick={onEdit}
          >
            Edit
          </button>
        )}
      </div>
    </section>
  );
}