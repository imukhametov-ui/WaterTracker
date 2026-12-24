import { Settings, LogOut, BookOpen } from "lucide-react";
import styles from "./UserLogoModal.module.css";

interface UserLogoModalProps {
  onSettings: () => void;
  onLogout: () => void;
}

const baseUrl = import.meta.env.VITE_API_URL;

const docsUrl = baseUrl
  ? `${baseUrl.replace(/\/+$/, "")}/api/docs/`
  : null;

export default function UserLogoModal({
  onSettings,
  onLogout,
}: UserLogoModalProps) {
  return (
    <div
      className={styles.dropdown}
      role="group"
      aria-label="User profile actions"
    >
      <button
        type="button"
        className={styles.menuItem}
        onClick={onSettings}
      >
        <Settings size={16} aria-hidden="true" />
        <span>Setting</span>
      </button>

      {docsUrl && (
        <a
          href={docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.menuItem}
          aria-label="API Documentation (opens in a new tab)"
        >
          <BookOpen size={16} aria-hidden="true" />
          <span>API Documentation</span>
        </a>
      )}

      <button
        type="button"
        className={styles.menuItem}
        onClick={onLogout}
      >
        <LogOut size={16} aria-hidden="true" />
        <span>Log out</span>
      </button>
    </div>
  );
}