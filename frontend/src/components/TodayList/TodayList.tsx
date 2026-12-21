import type { WaterRecord } from "../../services/waterRecords";
import css from "./TodayList.module.css";

interface TodayListProps {
  records: WaterRecord[];
  onAdd: () => void;
  onEdit: (record: WaterRecord) => void;
  onDelete: (record: WaterRecord) => void;
}

export default function TodayList({
  records,
  onAdd,
  onEdit,
  onDelete,
}: TodayListProps) {
  return (
    <section className={css.container}>
      <h2 className={css.title}>Today</h2>

      {records.length === 0 ? (
        <p className={css.empty}>
          No water records for today.
        </p>
      ) : (
        <ul className={css.list}>
          {records.map((record) => (
            <li key={record.id} className={css.item}>
              <svg
                className={css.glass}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                aria-hidden="true"
              >
                <path d="M5 3h14l-2 18H7L5 3Z" />
                <path d="M6 11c4-3 8 3 12 0" />
              </svg>

              <span className={css.amount}>
                {record.amount} ml
              </span>

              <time
                className={css.time}
                dateTime={
                  record.consumedAt ?? record.createdAt
                }
              >
                {new Date(
                  record.consumedAt ?? record.createdAt
                ).toLocaleTimeString("en-GB", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </time>

              <div className={css.actions}>
                <button
                  type="button"
                  className={css.editButton}
                  onClick={() => onEdit(record)}
                  aria-label={`Edit ${record.amount} ml record`}
                  title="Edit"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path d="m14 5 5 5M4 20l5-1L20 8a2 2 0 0 0-4-4L5 15l-1 5Z" />
                  </svg>
                </button>

                <button
                  type="button"
                  className={css.deleteButton}
                  onClick={() => onDelete(record)}
                  aria-label={`Delete ${record.amount} ml record`}
                  title="Delete"
                >
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                  >
                    <path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14M10 10v7M14 10v7" />
                  </svg>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <button
        type="button"
        className={css.addButton}
        onClick={onAdd}
      >
        + Add water
      </button>
    </section>
  );
}