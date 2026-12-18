import { Settings, LogOut } from "lucide-react";
import styles from "./UserLogoModal.module.css";

interface UserLogoModalProps {
  onSettings: () => void;
  onLogout: () => void;
}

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