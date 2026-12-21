import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { WaterRecord } from "../../services/waterRecords";
import css from "./WaterModal.module.css";

interface WaterModalProps {
  record?: WaterRecord | null;
  previousRecord?: WaterRecord | null;
  onClose: () => void;
  onSave: (amount: number, consumedAt: string) => Promise<void>;
}

const MIN_AMOUNT = 1;
const MAX_AMOUNT = 5000;
const AMOUNT_STEP = 50;

function formatTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");

  return `${hours}:${minutes}`;
}

function getRecordDate(record: WaterRecord): Date {
  return new Date(record.consumedAt ?? record.createdAt);
}

const TIME_OPTIONS = Array.from({ length: 288 }, (_, index) => {
  const totalMinutes = index * 5;

  const hours = String(
    Math.floor(totalMinutes / 60)
  ).padStart(2, "0");

  const minutes = String(
    totalMinutes % 60
  ).padStart(2, "0");

  return `${hours}:${minutes}`;
});

export default function WaterModal({
  record,
  previousRecord,
  onClose,
  onSave,
}: WaterModalProps) {
  const [initialDate] = useState(() =>
    record ? getRecordDate(record) : new Date()
  );

  const initialTime = formatTime(initialDate);

  const [amount, setAmount] = useState(
    String(record?.amount ?? previousRecord?.amount ?? 0)
  );

  const [time, setTime] = useState(initialTime);
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const dialogRef = useRef<HTMLDialogElement>(null);

  const numericAmount = Number(amount);
  const referenceRecord = record ?? previousRecord;

  const timeOptions = Array.from(
    new Set([...TIME_OPTIONS, initialTime])
  ).sort();

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  function changeAmount(step: number) {
    setAmount((previous) => {
      const current = Number(previous) || 0;

      return String(
        Math.min(
          MAX_AMOUNT,
          Math.max(0, current + step)
        )
      );
    });

    setError("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSaving) return;

    if (
      !Number.isInteger(numericAmount) ||
      numericAmount < MIN_AMOUNT ||
      numericAmount > MAX_AMOUNT
    ) {
      setError("Enter a whole number from 1 to 5000 ml.");
      return;
    }

    const consumedDate = new Date(initialDate);

    if (time !== initialTime) {
      const [hours, minutes] = time.split(":").map(Number);

      consumedDate.setHours(hours, minutes, 0, 0);
    }

    if (
      Number.isNaN(consumedDate.getTime()) ||
      formatTime(consumedDate) !== time
    ) {
      setError("Select a valid recording time.");
      return;
    }

    if (consumedDate.getTime() > Date.now()) {
      setError("Recording time cannot be in the future.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      await onSave(
        numericAmount,
        consumedDate.toISOString()
      );

      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save water record."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={css.modal}
      aria-labelledby="water-modal-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isSaving) onClose();
      }}
      onClick={(event) => {
        if (event.target !== event.currentTarget || isSaving) {
          return;
        }

        const bounds =
          event.currentTarget.getBoundingClientRect();

        if (
          event.clientX < bounds.left ||
          event.clientX > bounds.right ||
          event.clientY < bounds.top ||
          event.clientY > bounds.bottom
        ) {
          onClose();
        }
      }}
    >
      <div className={css.header}>
        <h2 id="water-modal-title">
          {record ? "Edit water" : "Add water"}
        </h2>

        <button
          type="button"
          className={css.closeButton}
          onClick={onClose}
          disabled={isSaving}
          aria-label="Close"
        >
          ×
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className={css.previousRecord}>
          <span className={css.previousLabel}>
            {record ? "Selected record" : "Previous record"}
          </span>

          {referenceRecord ? (
            <div className={css.previousValues}>
              <strong>
                {referenceRecord.amount} ml
              </strong>

              <span translate="no">
                {formatTime(getRecordDate(referenceRecord))}
              </span>
            </div>
          ) : (
            <span>No notes yet</span>
          )}
        </div>

        <h3 className={css.subtitle}>
          Amount of water
        </h3>

        <div className={css.counter}>
          <button
            type="button"
            className={css.counterButton}
            onClick={() => changeAmount(-AMOUNT_STEP)}
            disabled={isSaving || numericAmount <= 0}
            aria-label="Decrease amount"
          >
            −
          </button>

          <span className={css.counterValue}>
            {numericAmount || 0} ml
          </span>

          <button
            type="button"
            className={css.counterButton}
            onClick={() => changeAmount(AMOUNT_STEP)}
            disabled={
              isSaving || numericAmount >= MAX_AMOUNT
            }
            aria-label="Increase amount"
          >
            +
          </button>
        </div>

        <label
          className={css.label}
          htmlFor="water-time"
        >
          Recording time:
        </label>

        <select
          id="water-time"
          className={`${css.input} ${css.timeInput}`}
          value={time}
          disabled={isSaving}
          onChange={(event) => {
            setTime(event.target.value);
            setError("");
          }}
        >
          {timeOptions.map((option) => (
            <option
              key={option}
              value={option}
              translate="no"
            >
              {option}
            </option>
          ))}
        </select>

        <label
          className={css.label}
          htmlFor="water-amount"
        >
          Enter the amount of water (ml):
        </label>

        <input
          id="water-amount"
          className={css.input}
          type="number"
          min={MIN_AMOUNT}
          max={MAX_AMOUNT}
          step={1}
          value={amount}
          required
          disabled={isSaving}
          onChange={(event) => {
            setAmount(event.target.value);
            setError("");
          }}
        />

        {error && (
          <p className={css.error} role="alert">
            {error}
          </p>
        )}

        <div className={css.footer}>
          <strong className={css.total}>
            {numericAmount || 0} ml
          </strong>

          <button
            type="submit"
            className={css.saveButton}
            disabled={isSaving}
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </dialog>
  );
}