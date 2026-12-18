import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Sun, Moon } from "lucide-react";

import styles from "./Header.module.css";

import logo from "../assets/logo.svg";
import userIcon from "../assets/outline.svg";

import { useTheme } from "../hooks/useTheme";
import { useAppDispatch, useAppSelector } from "../redux/hooks";
import { logoutUser } from "../redux/auth/slice";

import UserLogo from "./UserLogo/UserLogo";
import UserLogoModal from "./UserLogoModal/UserLogoModal";
import UserLogoutModal from "./UserLogoutModal/UserLogoutModal";
import SettingModal from "./SettingModal/SettingModal";

type ActiveModal = "settings" | "logout" | null;

export default function Header() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();

  const { theme, toggleTheme } = useTheme();

  const { user, isAuthenticated } = useAppSelector(
    (state) => state.auth
  );

  const menuRef = useRef<HTMLDivElement>(null);

  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeModal, setActiveModal] =
    useState<ActiveModal>(null);

  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const logoutPendingRef = useRef(false);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (
        event.target instanceof Node &&
        !menuRef.current?.contains(event.target)
      ) {
        setIsMenuOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setIsMenuOpen(false);
        menuRef.current
          ?.querySelector("button")
          ?.focus();
      }
    };

    document.addEventListener(
      "pointerdown",
      handleOutsideClick
    );

    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener(
        "pointerdown",
        handleOutsideClick
      );

      document.removeEventListener(
        "keydown",
        handleEscape
      );
    };
  }, [isMenuOpen]);

  const openSettings = () => {
    setIsMenuOpen(false);
    setActiveModal("settings");
  };

  const openLogout = () => {
    setIsMenuOpen(false);
    setLogoutError("");
    setActiveModal("logout");
  };

  const closeModal = () => {
    if (logoutPendingRef.current) return;

    setActiveModal(null);
    setLogoutError("");

    menuRef.current
      ?.querySelector("button")
      ?.focus();
  };

  const handleLogout = async () => {
    if (logoutPendingRef.current) return;

    logoutPendingRef.current = true;
    setIsLoggingOut(true);
    setLogoutError("");

    try {
      await dispatch(logoutUser()).unwrap();

      setActiveModal(null);
      setIsMenuOpen(false);

      navigate("/signin", { replace: true });
    } catch (error) {
      setLogoutError(
        typeof error === "string"
          ? error
          : "Logout failed. Please try again."
      );
    } finally {
      logoutPendingRef.current = false;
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

        {isAuthenticated && user ? (
          <div
            ref={menuRef}
            className={styles.userMenu}
          >
            <UserLogo
              user={user}
              isOpen={isMenuOpen}
              onClick={() =>
                setIsMenuOpen((previous) => !previous)
              }
            />

            {isMenuOpen && (
              <UserLogoModal
                onSettings={openSettings}
                onLogout={openLogout}
              />
            )}
          </div>
        ) : (
          <Link
            to="/signin"
            className={styles.signin}
          >
            <span>Sign in</span>

            <img
              src={userIcon}
              alt=""
              className={styles.userIcon}
            />
          </Link>
        )}
      </div>

      {isAuthenticated &&
        user &&
        activeModal === "settings" && (
          <SettingModal onClose={closeModal} />
        )}

      {isAuthenticated &&
        user &&
        activeModal === "logout" && (
          <UserLogoutModal
            onClose={closeModal}
            onConfirm={handleLogout}
            isLoading={isLoggingOut}
            error={logoutError}
          />
        )}
    </header>
  );
}