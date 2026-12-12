import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import styles from "./Header.module.css";

import logo from "../assets/logo.svg";
import userIcon from "../assets/outline.svg";

import {
  useAppDispatch,
  useAppSelector,
} from "../redux/hooks";

import { logoutUser } from "../redux/auth/slice";

export default function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { user, isAuthenticated } = useAppSelector(
    (state) => state.auth
  );

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await dispatch(logoutUser()).unwrap();

      navigate("/welcome", { replace: true });
    } catch (error) {
      setLogoutError(
        typeof error === "string"
          ? error
          : "Logout failed. Please try again."
      );
    } finally {
      setIsLoggingOut(false);
    }
  };

  return (
    <header className={styles.header}>
      <Link
        to={isAuthenticated ? "/home" : "/welcome"}
        className={styles.logo}
      >
        <img
          src={logo}
          alt="WaterTracker logo"
          className={styles.logoIcon}
        />

        <span className={styles.logoText}>
          Tracker
          <span>of water</span>
        </span>
      </Link>

      {isAuthenticated ? (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span className={styles.signin}>
            <span>{user?.name ?? "User"}</span>

            <img
              src={userIcon}
              alt=""
              className={styles.userIcon}
            />
          </span>

          <button
            type="button"
            onClick={handleLogout}
            disabled={isLoggingOut}
            style={{
              border: "1px solid #407bff",
              borderRadius: "8px",
              background: "transparent",
              color: "#407bff",
              padding: "8px 12px",
              cursor: isLoggingOut ? "wait" : "pointer",
            }}
          >
            {isLoggingOut ? "Please wait..." : "Logout"}
          </button>

          {logoutError && (
            <span
              role="alert"
              style={{
                color: "#d32f2f",
                fontSize: "14px",
              }}
            >
              {logoutError}
            </span>
          )}
        </div>
      ) : (
        <Link to="/signin" className={styles.signin}>
          <span>Sign in</span>

          <img
            src={userIcon}
            alt=""
            className={styles.userIcon}
          />
        </Link>
      )}
    </header>
  );
}