import { useEffect, useRef, useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { createPortal } from "react-dom";
import { X, Upload, Eye, EyeOff } from "lucide-react";

import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { setUser } from "../../redux/auth/slice";
import { userProfileApi } from "../../services/userProfile";
import type { UpdateProfileInput } from "../../services/userProfile";

import styles from "./SettingModal.module.css";

interface SettingModalProps {
  onClose: () => void;
}

interface PasswordFieldProps {
  label: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  disabled: boolean;
  onChange: (value: string) => void;
}

function PasswordField({
  label,
  value,
  placeholder,
  autoComplete,
  disabled,
  onChange,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <label className={styles.field}>
      <span>{label}</span>

      <div className={styles.passwordWrapper}>
        <input
          className={styles.input}
          type={visible ? "text" : "password"}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          onChange={(event) => onChange(event.target.value)}
        />

        <button
          type="button"
          className={styles.eyeButton}
          onClick={() => setVisible(!visible)}
          aria-label={visible ? "Hide password" : "Show password"}
          aria-pressed={visible}
          disabled={disabled}
        >
          {visible ? <EyeOff size={20} /> : <Eye size={20} />}
        </button>
      </div>
    </label>
  );
}

function getErrorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again.";
}

export default function SettingModal({
  onClose,
}: SettingModalProps) {
  const dispatch = useAppDispatch();

  const user = useAppSelector((state) => state.auth.user);

  const dialogRef = useRef<HTMLDialogElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const busyRef = useRef(false);

  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");

  const [gender, setGender] = useState<
    "male" | "female" | null
  >(user?.gender ?? null);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [failedAvatar, setFailedAvatar] =
    useState<string | null>(null);

  const isBusy = isSaving || isUploading;

  useEffect(() => {
    const dialog = dialogRef.current;

    dialog?.showModal();

    return () => {
      dialog?.close();
    };
  }, []);

  const handleAvatarUpload = async (
    event: ChangeEvent<HTMLInputElement>
  ) => {
    const file = event.target.files?.[0];

    event.target.value = "";

    if (!file || busyRef.current) return;

    setError("");
    setSuccess("");

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setError("Only JPEG, PNG and WebP images are allowed.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      setError("Avatar must not exceed 5 MB.");
      return;
    }

    busyRef.current = true;
    setIsUploading(true);

    try {
      const response = await userProfileApi.uploadAvatar(file);

      dispatch(setUser(response.user));

      setSuccess("Avatar updated successfully.");
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      busyRef.current = false;
      setIsUploading(false);
    }
  };

  const handleSave = async (
    event: FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    if (!user || busyRef.current) return;

    setError("");
    setSuccess("");

    const normalizedName = name.trim();
    const normalizedEmail = email.trim().toLowerCase();

    if (
      normalizedName.length < 2 ||
      normalizedName.length > 100
    ) {
      setError("Name must contain between 2 and 100 characters.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    const wantsPasswordChange = Boolean(
  newPassword || confirmPassword
);

    if (wantsPasswordChange) {
      if (!currentPassword) {
        setError("Please enter your current password.");
        return;
      }

      if (
        newPassword.length < 8 ||
        newPassword.length > 64
      ) {
        setError("New password must contain 8–64 characters.");
        return;
      }

      if (new TextEncoder().encode(newPassword).length > 72) {
        setError("New password must not exceed 72 UTF-8 bytes.");
        return;
      }

      if (currentPassword === newPassword) {
        setError("New password must differ from current password.");
        return;
      }

      if (newPassword !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    const profileData: UpdateProfileInput = {};

    if (normalizedName !== user.name) {
      profileData.name = normalizedName;
    }

    if (normalizedEmail !== user.email) {
      profileData.email = normalizedEmail;
    }

    if (gender && gender !== user.gender) {
      profileData.gender = gender;
    }

    const hasProfileChanges =
      Object.keys(profileData).length > 0;

    if (!hasProfileChanges && !wantsPasswordChange) {
      setSuccess("No changes to save.");
      return;
    }

    busyRef.current = true;
    setIsSaving(true);

    let profileSaved = false;

    try {
      if (hasProfileChanges) {
        const response =
          await userProfileApi.updateProfile(profileData);

        dispatch(setUser(response.user));

        setName(response.user.name);
        setEmail(response.user.email);
        setGender(response.user.gender);

        profileSaved = true;
      }

      if (wantsPasswordChange) {
        await userProfileApi.changePassword({
          currentPassword,
          newPassword,
          confirmPassword,
        });

        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }

      setSuccess("Settings saved successfully.");
    } catch (error) {
      const message = getErrorMessage(error);

      setError(
        profileSaved
          ? `Profile saved, but password change failed: ${message}`
          : message
      );
    } finally {
      busyRef.current = false;
      setIsSaving(false);
    }
  };

  if (!user) return null;

  const initial =
    (user.name.trim() || "User").charAt(0).toUpperCase();

  const showAvatar =
    user.avatarUrl && user.avatarUrl !== failedAvatar;

  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.modal}
      aria-labelledby="settings-title"
      aria-busy={isBusy}
      onCancel={(event) => {
        event.preventDefault();

        if (!busyRef.current) onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !busyRef.current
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
        <h2 id="settings-title" className={styles.title}>
          Setting
        </h2>

        <button
          type="button"
          className={styles.closeButton}
          onClick={onClose}
          disabled={isBusy}
          aria-label="Close settings"
        >
          <X size={24} />
        </button>
      </div>

      <section className={styles.photoSection}>
        <h3 className={styles.sectionTitle}>
          Your photo
        </h3>

        <div className={styles.photoRow}>
          <div className={styles.avatar}>
            {showAvatar && user.avatarUrl ? (
              <img
                src={user.avatarUrl}
                alt="User avatar"
                className={styles.avatarImage}
                onError={() => setFailedAvatar(user.avatarUrl)}
              />
            ) : (
              <span>{initial}</span>
            )}
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className={styles.fileInput}
            onChange={handleAvatarUpload}
            disabled={isBusy}
          />

          <button
            type="button"
            className={styles.uploadButton}
            onClick={() => fileInputRef.current?.click()}
            disabled={isBusy}
          >
            <Upload size={16} />

            {isUploading ? "Uploading..." : "Upload a photo"}
          </button>
        </div>
      </section>

      <form onSubmit={handleSave} noValidate>
        <div className={styles.formGrid}>
          <div className={styles.profileColumn}>
            <fieldset
              className={styles.genderGroup}
              disabled={isBusy}
            >
              <legend className={styles.sectionTitle}>
                Your gender identity
              </legend>

              <div className={styles.genderOptions}>
                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    name="gender"
                    value="female"
                    checked={gender === "female"}
                    onChange={() => setGender("female")}
                  />
                  Woman
                </label>

                <label className={styles.radioLabel}>
                  <input
                    type="radio"
                    name="gender"
                    value="male"
                    checked={gender === "male"}
                    onChange={() => setGender("male")}
                  />
                  Man
                </label>
              </div>
            </fieldset>

            <label className={styles.field}>
              <span className={styles.sectionTitle}>
                Your name
              </span>

              <input
                className={styles.input}
                type="text"
                value={name}
                autoComplete="name"
                maxLength={100}
                disabled={isBusy}
                onChange={(event) => setName(event.target.value)}
              />
            </label>

            <label className={styles.field}>
              <span className={styles.sectionTitle}>
                E-mail
              </span>

              <input
                className={styles.input}
                type="email"
                value={email}
                autoComplete="email"
                disabled={isBusy}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>
          </div>

          <div className={styles.passwordColumn}>
            <h3 className={styles.sectionTitle}>
              Password
            </h3>

            <PasswordField
              label="Outdated password:"
              value={currentPassword}
              placeholder="Password"
              autoComplete="current-password"
              disabled={isBusy}
              onChange={setCurrentPassword}
            />

            <PasswordField
              label="New Password:"
              value={newPassword}
              placeholder="Password"
              autoComplete="new-password"
              disabled={isBusy}
              onChange={setNewPassword}
            />

            <PasswordField
              label="Repeat new password:"
              value={confirmPassword}
              placeholder="Password"
              autoComplete="new-password"
              disabled={isBusy}
              onChange={setConfirmPassword}
            />
          </div>
        </div>

        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}

        {success && (
          <p className={styles.success} role="status">
            {success}
          </p>
        )}

        <div className={styles.footer}>
          <button
            type="submit"
            className={styles.saveButton}
            disabled={isBusy}
          >
            {isSaving ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </dialog>,
    document.body
  );
}