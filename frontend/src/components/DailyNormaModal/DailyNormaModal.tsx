
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { X } from "lucide-react";
import { useAppDispatch, useAppSelector } from "../../redux/hooks";
import { setUser } from "../../redux/auth/slice";
import { userProfileApi } from "../../services/userProfile";
import css from "./DailyNormaModal.module.css";

interface DailyNormaModalProps {
  onClose: () => void;
}

export default function DailyNormaModal({
  onClose,
}: DailyNormaModalProps) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const [gender, setGender] = useState<"male" | "female">(
    user?.gender ?? "female"
  );

  const [weight, setWeight] = useState(
    user?.weight?.toString() ?? ""
  );

  const [activity, setActivity] = useState(
    user?.activity ?? "0"
  );

  const [dailyNorm, setDailyNorm] = useState(
    String((user?.dailyNorm ?? 2000) / 1000)
  );

  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;

    dialog?.showModal();
    document.body.style.overflow = "hidden";

    return () => {
      dialog?.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const weightValue = Number(weight);
  const activityValue = Number(activity);

  const isCalculationValid =
    weight.trim() !== "" &&
    Number.isFinite(weightValue) &&
    weightValue > 0 &&
    activity.trim() !== "" &&
    Number.isFinite(activityValue) &&
    activityValue >= 0 &&
    activityValue <= 24;

  const recommendedNorm = isCalculationValid
    ? gender === "female"
      ? weightValue * 0.03 + activityValue * 0.4
      : weightValue * 0.04 + activityValue * 0.6
    : 0;

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (isSaving) return;

    setError("");

    const normValue = Number(dailyNorm);
    const normInMl = Math.round(normValue * 1000);

    if (
      !Number.isFinite(normValue) ||
      normValue < 0.001 ||
      normValue > 15
    ) {
      setError(
        "Daily water norm must be between 0.001 and 15 liters."
      );
      return;
    }

    if (
      weight.trim() !== "" &&
      (!Number.isFinite(weightValue) || weightValue <= 0)
    ) {
      setError("Please enter a valid body weight.");
      return;
    }

    if (
      activity.trim() === "" ||
      !Number.isFinite(activityValue) ||
      activityValue < 0 ||
      activityValue > 24
    ) {
      setError(
        "Physical activity must be between 0 and 24 hours."
      );
      return;
    }

    setIsSaving(true);

    try {
      const response = await userProfileApi.updateDailyNorm({
        dailyNorm: normInMl,
        gender,
        ...(weight.trim() !== "" && {
          weight: weightValue,
        }),
        activity: activityValue,
      });

      dispatch(setUser(response.user));
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update daily water norm."
      );
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={css.modal}
      aria-labelledby="daily-norma-title"
      onCancel={(event) => {
        event.preventDefault();

        if (!isSaving) onClose();
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget &&
          !isSaving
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
      <div className={css.header}>
        <h2
          id="daily-norma-title"
          className={css.title}
        >
          My daily norma
        </h2>

        <button
          type="button"
          className={css.closeButton}
          aria-label="Close daily norma"
          onClick={onClose}
          disabled={isSaving}
        >
          <X size={24} />
        </button>
      </div>

      <div className={css.formulas}>
        <p>
          Female:{" "}
          <span translate="no">
            V=(M*0.03) + (T*0.4)
          </span>
        </p>

        <p>
          Male:{" "}
          <span translate="no">
            V=(M*0.04) + (T*0.6)
          </span>
        </p>
      </div>

      <p className={css.description}>
        * V is the volume of water in liters per day.
        M is your body weight in kilograms.
        T is the duration of physical activity in hours.
        If there is no physical activity, enter 0.
      </p>

      <form
        className={css.form}
        onSubmit={handleSubmit}
        noValidate
      >
        <fieldset
          className={css.genderGroup}
          disabled={isSaving}
        >
          <legend className={css.subtitle}>
            Calculate your daily water intake:
          </legend>

          <div className={css.radioGroup}>
            <label>
              <input
                type="radio"
                name="daily-norm-gender"
                value="female"
                checked={gender === "female"}
                onChange={() => setGender("female")}
              />
              <span>Female</span>
            </label>

            <label>
              <input
                type="radio"
                name="daily-norm-gender"
                value="male"
                checked={gender === "male"}
                onChange={() => setGender("male")}
              />
              <span>Male</span>
            </label>
          </div>
        </fieldset>

        <label className={css.field}>
          <span>Your weight in kilograms:</span>

          <input
            type="number"
            min="0.1"
            step="0.1"
            placeholder="0"
            value={weight}
            onChange={(event) =>
              setWeight(event.target.value)
            }
            disabled={isSaving}
            translate="no"
          />
        </label>

        <label className={css.field}>
          <span>
            Duration of physical activity in hours:
          </span>

          <input
            type="number"
            min="0"
            max="24"
            step="0.1"
            value={activity}
            onChange={(event) =>
              setActivity(event.target.value)
            }
            disabled={isSaving}
            translate="no"
          />
        </label>

        <div className={css.recommendation}>
          <span>
            Recommended daily water intake:
          </span>

          <strong
            aria-live="polite"
            translate="no"
          >
            {isCalculationValid
              ? `${Number(recommendedNorm.toFixed(2))} L`
              : "— L"}
          </strong>
        </div>

        <label className={css.field}>
          <span className={css.subtitle}>
            Set your daily water goal in liters:
          </span>

          <input
            type="number"
            min="0.001"
            max="15"
            step="0.001"
            value={dailyNorm}
            onChange={(event) =>
              setDailyNorm(event.target.value)
            }
            disabled={isSaving}
            translate="no"
            required
          />
        </label>

        {error && (
          <p className={css.error} role="alert">
            {error}
          </p>
        )}

        <div className={css.actions}>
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
