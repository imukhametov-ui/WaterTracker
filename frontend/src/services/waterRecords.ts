
import { api } from "./api";

export interface WaterRecord {
  id: string;
  userId: string;
  amount: number;
  createdAt: string;
  consumedAt: string;
}

export interface WaterRecordsResponse {
  waterRecords: WaterRecord[];
}

export interface TodayWaterResponse {
  date: string;
  totalAmount: number;
}

export interface WaterRecordResponse {
  message: string;
  waterRecord: WaterRecord;
}

export interface DeleteWaterRecordResponse {
  message: string;
}

const ENDPOINT = "/api/water-records";

export const waterRecordsApi = {
  getAll: () =>
    api.get<WaterRecordsResponse>(ENDPOINT),

  getToday: () =>
    api.get<TodayWaterResponse>(`${ENDPOINT}/today`),

  create: (amount: number, consumedAt?: string) =>
    api.post<WaterRecordResponse>(ENDPOINT, {
      amount,
      ...(consumedAt !== undefined && { consumedAt }),
    }),

  update: (
    id: string,
    amount?: number,
    consumedAt?: string
  ) =>
    api.patch<WaterRecordResponse>(
      `${ENDPOINT}/${id}`,
      {
        ...(amount !== undefined && { amount }),
        ...(consumedAt !== undefined && { consumedAt }),
      }
    ),

  remove: (id: string) =>
    api.delete<DeleteWaterRecordResponse>(
      `${ENDPOINT}/${id}`
    ),
};
