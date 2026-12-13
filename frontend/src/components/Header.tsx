
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sun, Moon } from "lucide-react";

import styles from "./Header.module.css";

import logo from "../assets/logo.svg";
import userIcon from "../assets/outline.svg";

import { useTheme } from "../hooks/useTheme";

import {
  useAppDispatch,
  useAppSelector,
} from "../redux/hooks";

import { logoutUser } from "../redux/auth/slice";

export default function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { theme, toggleTheme } = useTheme();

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

      navigate("/signin", { replace: true });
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

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.themeButton}
          onClick={toggleTheme}
          aria-label={
            theme === "light"
              ? "Switch to dark theme"
              : "Switch to light theme"
          }
          title={
            theme === "light"
              ? "Dark theme"
              : "Light theme"
          }
        >
          {theme === "light" ? (
            <Moon size={20} />
          ) : (
            <Sun size={20} />
          )}
        </button>

        {isAuthenticated ? (
          <>
            <span className={styles.signin}>
              <span className={styles.userName}>
                {user?.name ?? "User"}
              </span>

              <img
                src={userIcon}
                alt=""
                className={styles.userIcon}
              />
            </span>

            <button
              type="button"
              className={styles.logoutButton}
              onClick={handleLogout}
              disabled={isLoggingOut}
            >
              {isLoggingOut ? "Please wait..." : "Logout"}
            </button>

            {logoutError && (
              <span
                role="alert"
                className={styles.logoutError}
              >
                {logoutError}
              </span>
            )}
          </>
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
      </div>
    </header>
  );
}
