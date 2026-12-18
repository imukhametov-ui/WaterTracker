import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import styles from "./UserLogoutModal.module.css";

interface UserLogoutModalProps {
  onClose: () => void;
  onConfirm: () => void;
  isLoading: boolean;
  error: string;
}

export default function UserLogoutModal({
  onClose,
  onConfirm,
  isLoading,
  error,
}: UserLogoutModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="logout-title"
      aria-describedby="logout-description"
      onCancel={(event) => {
        event.preventDefault();

        if (!isLoading) onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !isLoading
        ) {
          const rect =
            event.currentTarget.getBoundingClientRect();

          if (
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom
          ) {
            onClose();
          }
        }
      }}
    >
      <div className={styles.header}>
        <h2 id="logout-title" className={styles.title}>
          Log out
        </h2>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          disabled={isLoading}
          aria-label="Close logout dialog"
        >
          <X size={24} />
        </button>
      </div>

      <p
        id="logout-description"
        className={styles.description}
      >
        Do you really want to leave?
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.cancelButton}
          onClick={onClose}
          disabled={isLoading}
          autoFocus
        >
          Cancel
        </button>

        <button
          type="button"
          className={styles.logoutButton}
          onClick={onConfirm}
          disabled={isLoading}
        >
          {isLoading ? "Logging out..." : "Log out"}
        </button>
      </div>
    </dialog>,
    document.body
  );
}