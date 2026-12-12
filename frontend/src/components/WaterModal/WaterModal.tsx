import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { WaterRecord } from "../../services/waterRecords";
import css from "./WaterModal.module.css";

interface WaterModalProps {
  record?: WaterRecord | null;
  onClose: () => void;
  onSave: (amount: number) => Promise<void>;
}

export default function WaterModal({
  record,
  onClose,
  onSave,
}: WaterModalProps) {
  const [amount, setAmount] = useState(
    String(record?.amount ?? 250)
  );

  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const numericAmount = Number(amount);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  function changeAmount(step: number) {
    const current = Number(amount) || 0;

    setAmount(
      String(Math.min(5000, Math.max(1, current + step)))
    );

    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (isSaving) return;

    if (
      !Number.isInteger(numericAmount) ||
      numericAmount < 1 ||
      numericAmount > 5000
    ) {
      setError("Enter a whole number from 1 to 5000 ml.");
      return;
    }

    setError("");
    setIsSaving(true);

    try {
      await onSave(numericAmount);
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

      <form onSubmit={handleSubmit}>
        <h3 className={css.subtitle}>
          Amount of water
        </h3>

        <div className={css.counter}>
          <button
            type="button"
            className={css.counterButton}
            onClick={() => changeAmount(-50)}
            disabled={isSaving}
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
            onClick={() => changeAmount(50)}
            disabled={isSaving}
            aria-label="Increase amount"
          >
            +
          </button>
        </div>

        <label className={css.label} htmlFor="water-amount">
          Enter the amount of water (ml):
        </label>

        <input
          id="water-amount"
          className={css.input}
          type="number"
          min={1}
          max={5000}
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