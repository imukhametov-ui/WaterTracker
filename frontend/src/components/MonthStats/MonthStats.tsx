import { useState } from "react";
import {
  addMonths,
  subMonths,
  format,
  getDaysInMonth,
  startOfMonth,
  getDay,
} from "date-fns";
import {
  ChevronLeft,
  ChevronRight,
  Droplets,
} from "lucide-react";
import type { WaterRecord } from "../../services/waterRecords";
import css from "./MonthStats.module.css";

interface MonthStatsProps {
  records: WaterRecord[];
  dailyNorm: number;
}

const weekDays = [
  "Mon", "Tue", "Wed", "Thu",
  "Fri", "Sat", "Sun",
];

export default function MonthStats({
  records,
  dailyNorm,
}: MonthStatsProps) {
  const today = format(new Date(), "yyyy-MM-dd");

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(`${today}T12:00:00`)
  );

  const [selectedDate, setSelectedDate] = useState<
    string | null
  >(null);

  const monthStart = startOfMonth(currentMonth);
  const daysCount = getDaysInMonth(currentMonth);
  const monthKey = format(currentMonth, "yyyy-MM");
  const firstDayOffset = (getDay(monthStart) + 6) % 7;

  const dailyStats = new Map<
    string,
    { total: number; count: number }
  >();

  for (const record of records) {
    const date = format(
      new Date(record.consumedAt ?? record.createdAt),
      "yyyy-MM-dd"
    );

    const previous = dailyStats.get(date) ?? {
      total: 0,
      count: 0,
    };

    dailyStats.set(date, {
      total: previous.total + record.amount,
      count: previous.count + 1,
    });
  }

  function getPercentage(total: number) {
    return dailyNorm > 0
      ? Math.round((total / dailyNorm) * 100)
      : 0;
  }

  function changeMonth(direction: number) {
    setCurrentMonth((previous) =>
      direction > 0
        ? addMonths(previous, 1)
        : subMonths(previous, 1)
    );

    setSelectedDate(null);
  }

  const selectedStats = selectedDate
    ? dailyStats.get(selectedDate) ?? {
        total: 0,
        count: 0,
      }
    : null;

  return (
    <section className={css.container}>
      <div className={css.header}>
        <h2 className={css.title}>Month</h2>

        <div className={css.navigation}>
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="Previous month"
          >
            <ChevronLeft size={20} />
          </button>

          <span>
            {format(currentMonth, "MMMM, yyyy")}
          </span>

          <button
            type="button"
            onClick={() => changeMonth(1)}
            disabled={monthKey >= today.slice(0, 7)}
            aria-label="Next month"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      <div className={css.calendar} translate="no">
        {weekDays.map((day) => (
          <span key={day} className={css.weekDay}>
            {day}
          </span>
        ))}

        {Array.from(
          { length: firstDayOffset },
          (_, index) => (
            <div key={`empty-${index}`} />
          )
        )}

        {Array.from(
          { length: daysCount },
          (_, index) => {
            const day = index + 1;

            const date = `${monthKey}-${String(day)
              .padStart(2, "0")}`;

            const stats = dailyStats.get(date);
            const total = stats?.total ?? 0;
            const percentage = getPercentage(total);
            const isFuture = date > today;

            const dayClass = [
              css.day,
              isFuture ? css.future : "",
              !isFuture && percentage < 100
                ? css.incomplete
                : "",
              percentage >= 100
                ? css.completed
                : "",
              date === today ? css.today : "",
              date === selectedDate
                ? css.selected
                : "",
            ]
              .filter(Boolean)
              .join(" ");

            return (
              <button
                key={date}
                type="button"
                className={css.dayCell}
                disabled={isFuture}
                aria-pressed={date === selectedDate}
                aria-label={`${date}: ${total} ml, ${percentage}%`}
                onClick={() =>
                  setSelectedDate((previous) =>
                    previous === date ? null : date
                  )
                }
              >
                <span className={dayClass}>
                  {String(day)}
                </span>

                <span className={css.percentage}>
                  {isFuture ? "—" : `${percentage}%`}
                </span>
              </button>
            );
          }
        )}
      </div>

      {selectedDate && selectedStats && (
        <div className={css.details}>
          <div className={css.detailsHeader}>
            <Droplets size={22} />

            <h3>
              {format(
                new Date(`${selectedDate}T12:00:00`),
                "d MMMM yyyy"
              )}
            </h3>
          </div>

          <div className={css.detailRow}>
            <span>Daily norma:</span>
            <strong translate="no">
              {`${dailyNorm} ml`}
            </strong>
          </div>

          <div className={css.detailRow}>
            <span>Water consumed:</span>
            <strong translate="no">
              {`${selectedStats.total} ml`}
            </strong>
          </div>

          <div className={css.detailRow}>
            <span>Daily progress:</span>
            <strong translate="no">
              {`${getPercentage(selectedStats.total)}%`}
            </strong>
          </div>

          <div className={css.detailRow}>
            <span>Water entries:</span>
            <strong translate="no">
              {String(selectedStats.count)}
            </strong>
          </div>
        </div>
      )}
    </section>
  );
}