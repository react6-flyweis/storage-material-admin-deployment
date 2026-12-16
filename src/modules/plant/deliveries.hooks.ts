import { useQuery, useMutation, keepPreviousData } from "@tanstack/react-query";
import {
  getDeliveries,
  getDeliveriesStats,
  getCalendarDeliveries,
  exportDeliveries,
  sendDeliveryReminder,
  getDeliveryDocuments,
  type GetDeliveriesParams,
  type GetCalendarDeliveriesParams,
  type ExportDeliveriesParams,
  type SendDeliveryReminderPayload,
} from "./deliveries.api";
import {
  getDeliveryStaffContacts,
  type GetDeliveryStaffContactsParams,
  type DeliveryStaffContactsSource,
} from "./delivery-staff.api";

export function useDeliveriesQuery(
  params?: GetDeliveriesParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["plant", "deliveries", params],
    queryFn: () => getDeliveries(params),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useDeliveriesStatsQuery(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: ["plant", "deliveries", "stats"],
    queryFn: getDeliveriesStats,
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useCalendarDeliveriesQuery(
  params?: GetCalendarDeliveriesParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["plant", "deliveries", "calendar", params],
    queryFn: () => getCalendarDeliveries(params),
    staleTime: 60 * 1000,
    ...options,
  });
}

export function useExportDeliveriesMutation() {
  return useMutation({
    mutationFn: (params?: ExportDeliveriesParams) => exportDeliveries(params),
  });
}

export function useSendDeliveryReminderMutation() {
  return useMutation({
    mutationFn: ({
      deliveryId,
      payload,
    }: {
      deliveryId: string;
      payload?: SendDeliveryReminderPayload;
    }) => sendDeliveryReminder(deliveryId, payload),
  });
}

export function useDeliveryDocumentsQuery(
  deliveryId: string,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["plant", "deliveries", deliveryId, "documents"],
    queryFn: () => getDeliveryDocuments(deliveryId),
    enabled: Boolean(deliveryId) && (options?.enabled ?? true),
  });
}


export function useDeliveryStaffContactsQuery(
  params: GetDeliveryStaffContactsParams,
  options?: { enabled?: boolean; source?: DeliveryStaffContactsSource }
) {
  const { source = "plant", enabled } = options ?? {};
  return useQuery({
    queryKey: [source, "delivery-staff-contacts", params],
    queryFn: () => getDeliveryStaffContacts(params, source),
    staleTime: 60 * 1000,
    placeholderData: keepPreviousData,
    enabled,
  });
}
