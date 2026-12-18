import { useState } from "react";
import { ChevronDown } from "lucide-react";
import type { User } from "../../redux/auth/slice";
import styles from "./UserLogo.module.css";

interface UserLogoProps {
  user: User;
  isOpen: boolean;
  onClick: () => void;
}

export default function UserLogo({
  user,
  isOpen,
  onClick,
}: UserLogoProps) {
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);

  const name = user.name.trim() || "User";
  const initial = name.charAt(0).toUpperCase();

  const showAvatar =
    user.avatarUrl && user.avatarUrl !== failedAvatar;

  return (
    <button
      type="button"
      className={styles.userLogo}
      onClick={onClick}
      aria-expanded={isOpen}
      aria-label="User profile menu"
    >
      <span className={styles.userName}>
        {name}
      </span>

      <span className={styles.avatar}>
        {showAvatar && user.avatarUrl ? (
          <img
            src={user.avatarUrl}
            alt=""
            className={styles.avatarImage}
            onError={() => setFailedAvatar(user.avatarUrl)}
          />
        ) : (
          <span>{initial}</span>
        )}
      </span>

      <ChevronDown
        size={16}
        className={`${styles.arrow} ${
          isOpen ? styles.arrowOpen : ""
        }`}
        aria-hidden="true"
      />
    </button>
  );
}