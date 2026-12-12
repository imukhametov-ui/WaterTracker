import { api } from "./api";

export interface WaterRecord {
  id: string;
  userId: string;
  amount: number;
  createdAt: string;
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

  create: (amount: number) =>
    api.post<WaterRecordResponse>(ENDPOINT, { amount }),

  update: (id: string, amount: number) =>
    api.patch<WaterRecordResponse>(
      `${ENDPOINT}/${id}`,
      { amount }
    ),

  remove: (id: string) =>
    api.delete<DeleteWaterRecordResponse>(
      `${ENDPOINT}/${id}`
    ),
};