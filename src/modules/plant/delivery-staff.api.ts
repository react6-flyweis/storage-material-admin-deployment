import { apiClient } from "@/modules/auth/auth.api";
import { getPlantApiPrefix } from "./deliveries.api";

/** Project manager or installer stored on a delivery. */
export interface DeliveryStaffContact {
  /** Set when picked from the saved-contact directory. */
  directoryContactId?: string | null;
  name?: string;
  /** E.164, e.g. +15551234567 */
  phone?: string;
  email?: string;
}

/** Automated email/SMS reminders to the project manager and installer. */
export interface StaffReminder {
  enabled?: boolean;
  /** 1–60. Used when `dailyUntilDelivery` is true. */
  daysBeforeStart?: number;
  /** Remind every day from `daysBeforeStart` through delivery day. */
  dailyUntilDelivery?: boolean;
  /** Used only when `dailyUntilDelivery` is false, e.g. [3, 2, 1]. */
  reminderDayOffsets?: number[];
  channels?: {
    email?: boolean;
    sms?: boolean;
  };
}

export const DEFAULT_STAFF_REMINDER: Required<Omit<StaffReminder, "channels">> & {
  channels: { email: boolean; sms: boolean };
} = {
  enabled: true,
  daysBeforeStart: 3,
  dailyUntilDelivery: true,
  reminderDayOffsets: [3, 2, 1],
  channels: { email: true, sms: true },
};

/** One-line summary, e.g. "Daily from 3 days before · Email + SMS". */
export function describeStaffReminder(reminder?: StaffReminder | null): string {
  const r = { ...DEFAULT_STAFF_REMINDER, ...(reminder || {}) };
  if (!r.enabled) return "Automatic reminders off";

  const channels = [r.channels?.email !== false && "Email", r.channels?.sms !== false && "SMS"]
    .filter(Boolean)
    .join(" + ");

  const days = r.reminderDayOffsets?.length ? r.reminderDayOffsets : DEFAULT_STAFF_REMINDER.reminderDayOffsets;
  const schedule = r.dailyUntilDelivery
    ? `Daily from ${r.daysBeforeStart} day${r.daysBeforeStart === 1 ? "" : "s"} before delivery`
    : `${days.join(", ")} day${days.length === 1 && days[0] === 1 ? "" : "s"} before delivery`;

  return channels ? `${schedule} · ${channels}` : schedule;
}

export type DeliveryStaffRole = "project_manager" | "installer";

export interface SavedDeliveryStaffContact {
  _id: string;
  role: DeliveryStaffRole;
  name: string;
  phone: string;
  email: string;
  lastUsedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface GetDeliveryStaffContactsParams {
  role?: DeliveryStaffRole;
  search?: string;
}

export interface GetDeliveryStaffContactsResponse {
  success: boolean;
  message: string;
  data: {
    contacts: SavedDeliveryStaffContact[];
  };
}

export type DeliveryStaffContactsSource = "plant" | "construction";

export async function getDeliveryStaffContacts(
  params?: GetDeliveryStaffContactsParams,
  source: DeliveryStaffContactsSource = "plant"
): Promise<GetDeliveryStaffContactsResponse> {
  const url =
    source === "construction"
      ? "/api/construction/delivery-staff-contacts"
      : `${getPlantApiPrefix()}/delivery-staff-contacts`;
  const response = await apiClient.get<GetDeliveryStaffContactsResponse>(url, { params });
  return response.data;
}

export interface SaveDeliveryStaffContactPayload {
  role: DeliveryStaffRole;
  name?: string;
  phone?: string;
  email?: string;
}

export interface SaveDeliveryStaffContactResponse {
  success: boolean;
  message: string;
  data: {
    contact: SavedDeliveryStaffContact;
  };
}

export async function saveDeliveryStaffContact(
  payload: SaveDeliveryStaffContactPayload
): Promise<SaveDeliveryStaffContactResponse> {
  const response = await apiClient.post<SaveDeliveryStaffContactResponse>(
    `${getPlantApiPrefix()}/delivery-staff-contacts`,
    payload
  );
  return response.data;
}
