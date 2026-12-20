
import { useEffect, useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";

import DailyNorma from "../components/DailyNorma/DailyNorma";
import DailyNormaModal from "../components/DailyNormaModal/DailyNormaModal";
import WaterBottle from "../components/WaterBottle/WaterBottle";
import WaterRatioPanel from "../components/WaterRatioPanel/WaterRatioPanel";
import TodayList from "../components/TodayList/TodayList";
import WaterModal from "../components/WaterModal/WaterModal";
import DeleteWaterModal from "../components/DeleteWaterModal/DeleteWaterModal";
import MonthStats from "../components/MonthStats/MonthStats";

import { useAppSelector } from "../redux/hooks";
import { waterRecordsApi } from "../services/waterRecords";
import type { WaterRecord } from "../services/waterRecords";

import css from "./HomePage.module.css";

const DEFAULT_DAILY_NORM = 2000;

type ModalState =
  | { type: "dailyNorm" }
  | { type: "add" }
  | { type: "edit"; record: WaterRecord }
  | { type: "delete"; record: WaterRecord }
  | null;

export default function HomePage() {
  const user = useAppSelector((state) => state.auth.user);

  const dailyNorm =
    user?.dailyNorm && user.dailyNorm > 0
      ? user.dailyNorm
      : DEFAULT_DAILY_NORM;

  const [records, setRecords] = useState<WaterRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState<ModalState>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [today, setToday] = useState(
    () => new Date().toISOString().slice(0, 10)
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setToday(new Date().toISOString().slice(0, 10));
    }, 30000);

    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    let active = true;

    waterRecordsApi
      .getAll()
      .then((response) => {
        if (active) {
          setRecords(response.waterRecords);
          setError("");
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load water records."
          );
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const todayRecords = records.filter(
    (record) =>
      new Date(record.createdAt)
        .toISOString()
        .slice(0, 10) === today
  );

  const totalAmount = todayRecords.reduce(
    (total, record) => total + record.amount,
    0
  );

  function retry() {
    setIsLoading(true);
    setError("");
    setReloadKey((previous) => previous + 1);
  }

  function openAddModal() {
    setModal({ type: "add" });
  }

  function openDailyNormModal() {
    setModal({ type: "dailyNorm" });
  }

  function closeModal() {
    setModal(null);
  }

  async function handleSave(amount: number) {
    if (modal?.type === "edit") {
      const response = await waterRecordsApi.update(
        modal.record.id,
        amount
      );

      const updatedRecord = response.waterRecord;

      if (!updatedRecord) {
        retry();
        return;
      }

      setRecords((previous) =>
        previous.map((record) =>
          record.id === updatedRecord.id
            ? updatedRecord
            : record
        )
      );
    } else if (modal?.type === "add") {
      const response = await waterRecordsApi.create(amount);

      setRecords((previous) => [
        response.waterRecord,
        ...previous,
      ]);
    }
  }

  async function handleDelete() {
    if (modal?.type !== "delete") return;

    const id = modal.record.id;

    await waterRecordsApi.remove(id);

    setRecords((previous) =>
      previous.filter((record) => record.id !== id)
    );
  }

  if (isLoading) {
    return (
      <main className={css.statusContainer}>
        <RefreshCw
          size={32}
          className={css.spinner}
        />
        <p>Loading your water records...</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className={css.statusContainer}>
        <AlertCircle size={32} />

        <p role="alert">{error}</p>

        <button
          type="button"
          className={css.retryButton}
          onClick={retry}
        >
          Try again
        </button>
      </main>
    );
  }

  return (
    <main className={css.container}>
      <div className={css.left}>
        <DailyNorma
          dailyNorm={dailyNorm}
          onEdit={openDailyNormModal}
        />

        <WaterBottle
          totalAmount={totalAmount}
          dailyNorm={dailyNorm}
        />

        <WaterRatioPanel
          totalAmount={totalAmount}
          dailyNorm={dailyNorm}
          onAddWater={openAddModal}
        />
      </div>

      <div className={css.right}>
        <TodayList
          records={todayRecords}
          onAdd={openAddModal}
          onEdit={(record) =>
            setModal({ type: "edit", record })
          }
          onDelete={(record) =>
            setModal({ type: "delete", record })
          }
        />

        <MonthStats
          records={records}
          dailyNorm={dailyNorm}
        />
      </div>

      {modal?.type === "dailyNorm" && (
        <DailyNormaModal onClose={closeModal} />
      )}

      {(modal?.type === "add" ||
        modal?.type === "edit") && (
        <WaterModal
          record={
            modal.type === "edit"
              ? modal.record
              : null
          }
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {modal?.type === "delete" && (
        <DeleteWaterModal
          record={modal.record}
          onClose={closeModal}
          onConfirm={handleDelete}
        />
      )}
    </main>
  );
}
