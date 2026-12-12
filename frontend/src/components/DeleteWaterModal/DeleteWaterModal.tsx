import { useEffect, useRef, useState } from "react";
import type { WaterRecord } from "../../services/waterRecords";
import css from "./DeleteWaterModal.module.css";

interface DeleteWaterModalProps {
  record: WaterRecord;
  onClose: () => void;
  onConfirm: () => Promise<void>;
}

export default function DeleteWaterModal({
  record,
  onClose,
  onConfirm,
}: DeleteWaterModalProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  async function handleDelete() {
    if (isDeleting) return;

    setIsDeleting(true);
    setError("");

    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to delete water record."
      );
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={css.modal}
      aria-labelledby="delete-water-title"
      onCancel={(event) => {
        event.preventDefault();
        if (!isDeleting) onClose();
      }}
    >
      <div className={css.header}>
        <h2 id="delete-water-title">
          Delete entry
        </h2>

        <button
          type="button"
          className={css.closeButton}
          onClick={onClose}
          disabled={isDeleting}
          aria-label="Close"
        >
          ×
        </button>
      </div>

      <p className={css.message}>
        Are you sure you want to delete the{" "}
        <strong>{record.amount} ml</strong> water record?
      </p>

      {error && (
        <p className={css.error} role="alert">
          {error}
        </p>
      )}

      <div className={css.actions}>
        <button
          type="button"
          className={css.cancelButton}
          onClick={onClose}
          disabled={isDeleting}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          className={css.deleteButton}
          onClick={handleDelete}
          disabled={isDeleting}
        >
          {isDeleting ? "Deleting..." : "Delete"}
        </button>
      </div>
    </dialog>
  );
}