import { useQuery, useMutation, useQueryClient, type QueryClient } from "@tanstack/react-query";
import {
  getProjectsCalendar,
  getTasks,
  getDrawings,
  getDeliveries,
  getDeliveryById,
  getConstructionDeliveryCard,
  updateConstructionDelivery,
  getMaterialRequests,
  getMaterialRequestById,
  createTask,
  createWorkLog,
  getWorkLogs,
  createMaterialRequest,
  createDelivery,
  reviewMaterialRequest,
  getConstructionReports,
  exportConstructionReport,
  exportMaterialRequests,
  exportDeliveries,
  getDeliveryFilters,
  getMaterialRequestFilters,
  downloadMaterialRequestAttachment,
  attachMaterialRequestAttachment,
  addDrawingComment,
  getConstructionOverview,
  getConstructionOverviewFilters,
  getProjectMismatchOrders,
  getConstructionMismatchOrders,
  type CreateTaskPayload,
  type CreateWorkLogPayload,
  type GetWorkLogsParams,
  type GetTasksParams,
  type CreateMaterialRequestPayload,
  type CreateDeliveryPayload,
  type UpdateDeliveryPayload,
  type GetMaterialRequestsParams,
  type GetDeliveriesParams,
  type ReviewMaterialRequestPayload,
  type GetConstructionOverviewParams,
  type GetProjectMismatchOrdersParams,
  type GetMismatchOrdersParams,
} from "./construction.api";

export function useConstructionReportsQuery() {
  return useQuery({
    queryKey: ["construction", "reports"],
    queryFn: () => getConstructionReports(),
  });
}

export function useExportConstructionReportMutation() {
  return useMutation({
    mutationFn: (params?: Parameters<typeof exportConstructionReport>[0]) =>
      exportConstructionReport(params),
  });
}

export function useProjectsCalendarQuery(
  monthOrParams: number | import("./construction.api").CalendarQueryParams,
  year?: number,
  extraParams?: { leadId?: string; projectId?: string }
) {
  const params: import("./construction.api").CalendarQueryParams =
    typeof monthOrParams === "number"
      ? {
          month: monthOrParams,
          year: year || new Date().getFullYear(),
          ...extraParams,
        }
      : monthOrParams;

  return useQuery({
    queryKey: [
      "construction",
      "projects-calendar",
      params.month,
      params.year,
      params.leadId,
      params.projectId,
    ],
    queryFn: () => getProjectsCalendar(params),
  });
}

export function useTasksQuery(params?: GetTasksParams) {
  return useQuery({
    queryKey: ["construction", "tasks", params],
    queryFn: () => getTasks(params),
  });
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateTaskPayload) => createTask(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["construction", "tasks"] });
    },
  });
}

export function useWorkLogsQuery(params?: GetWorkLogsParams) {
  return useQuery({
    queryKey: ["construction", "work-logs", params],
    queryFn: () => getWorkLogs(params),
  });
}

export function useCreateWorkLogMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateWorkLogPayload) => createWorkLog(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["construction", "tasks"] });
      void queryClient.invalidateQueries({ queryKey: ["construction", "work-logs"] });
    },
  });
}


export function useDrawingsQuery() {
  return useQuery({
    queryKey: ["construction", "drawings"],
    queryFn: () => getDrawings(),
  });
}



export function useDeliveriesQuery(params?: Parameters<typeof getDeliveries>[0]) {
  return useQuery({
    queryKey: ["construction", "deliveries", params],
    queryFn: () => getDeliveries(params),
  });
}

const invalidateDeliveryQueries = (queryClient: QueryClient) => () => {
  void queryClient.invalidateQueries({ queryKey: ["construction", "deliveries"] });
  void queryClient.invalidateQueries({ queryKey: ["construction", "projects-calendar"] });
  void queryClient.invalidateQueries({ queryKey: ["construction", "delivery"] });
  void queryClient.invalidateQueries({ queryKey: ["construction", "delivery-card"] });
  void queryClient.invalidateQueries({ queryKey: ["construction", "delivery-staff-contacts"] });
  // The project calendar keeps its own list under this key.
  void queryClient.invalidateQueries({ queryKey: ["calendar-project-deliveries"] });
};

export function useCreateDeliveryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateDeliveryPayload) => createDelivery(payload),
    onSuccess: invalidateDeliveryQueries(queryClient),
  });
}

export function useUpdateConstructionDeliveryMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      deliveryId,
      payload,
    }: {
      deliveryId: string;
      payload: UpdateDeliveryPayload;
    }) => updateConstructionDelivery(deliveryId, payload),
    onSuccess: async () => {
      invalidateDeliveryQueries(queryClient)();
      await queryClient
        .invalidateQueries({ queryKey: ["construction", "delivery-card"] })
        .catch(() => undefined);
    },
  });
}

export function useDeliveryDetailsQuery(deliveryId: string | null) {
  return useQuery({
    queryKey: ["construction", "delivery", deliveryId],
    queryFn: () => getDeliveryById(deliveryId!),
    enabled: Boolean(deliveryId),
  });
}

export function useConstructionDeliveryCardQuery(deliveryId: string | null) {
  return useQuery({
    queryKey: ["construction", "delivery-card", deliveryId],
    queryFn: () => getConstructionDeliveryCard(deliveryId!),
    enabled: Boolean(deliveryId),
  });
}

export function useMaterialRequestsQuery(params?: GetMaterialRequestsParams) {
  return useQuery({
    queryKey: ["construction", "material-requests", params],
    queryFn: () => getMaterialRequests(params),
  });
}

export function useMaterialRequestDetailsQuery(requestId: string | null) {
  return useQuery({
    queryKey: ["construction", "material-request", requestId],
    queryFn: () => getMaterialRequestById(requestId!),
    enabled: Boolean(requestId),
  });
}

export function useCreateMaterialRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateMaterialRequestPayload) =>
      createMaterialRequest(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["construction", "material-requests"],
      });
    },
  });
}

export function useReviewMaterialRequestMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: string;
      payload: ReviewMaterialRequestPayload;
    }) => reviewMaterialRequest(requestId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["construction", "material-requests"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["construction", "material-request"],
      });
    },
  });
}

export function useAttachMaterialRequestAttachmentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      requestId,
      payload,
    }: {
      requestId: string;
      payload: { name: string; url: string };
    }) => attachMaterialRequestAttachment(requestId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["construction", "material-requests"],
      });
      void queryClient.invalidateQueries({
        queryKey: ["construction", "material-request"],
      });
    },
  });
}


export function useExportMaterialRequestsMutation() {
  return useMutation({
    mutationFn: (params?: GetMaterialRequestsParams) =>
      exportMaterialRequests(params),
  });
}

export function useExportDeliveriesMutation() {
  return useMutation({
    mutationFn: (params?: GetDeliveriesParams) => exportDeliveries(params),
  });
}

export function useDownloadMaterialRequestAttachmentMutation() {
  return useMutation({
    mutationFn: ({
      requestId,
      index,
    }: {
      requestId: string;
      index: number;
    }) => downloadMaterialRequestAttachment(requestId, index),
  });
}

export function useAddDrawingCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      docId,
      payload,
    }: {
      docId: string;
      payload: { text: string };
    }) => addDrawingComment(docId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ["construction", "drawings"],
      });
    },
  });
}

export function useDeliveryFiltersQuery() {
  return useQuery({
    queryKey: ["construction", "delivery-filters"],
    queryFn: () => getDeliveryFilters(),
  });
}

export function useMaterialRequestFiltersQuery() {
  return useQuery({
    queryKey: ["construction", "material-request-filters"],
    queryFn: () => getMaterialRequestFilters(),
  });
}

export function useConstructionOverviewQuery(params?: GetConstructionOverviewParams) {
  return useQuery({
    queryKey: ["construction", "overview", params],
    queryFn: () => getConstructionOverview(params),
  });
}

export function useConstructionOverviewFiltersQuery() {
  return useQuery({
    queryKey: ["construction", "overview", "filters"],
    queryFn: () => getConstructionOverviewFilters(),
  });
}

export function useConstructionMismatchOrdersQuery(
  params?: GetMismatchOrdersParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["construction", "mismatch-orders", params],
    queryFn: () => getConstructionMismatchOrders(params),
    enabled: options?.enabled ?? true,
  });
}

export function useProjectMismatchOrdersQuery(
  leadId?: string,
  params?: GetProjectMismatchOrdersParams,
  options?: { enabled?: boolean }
) {
  return useQuery({
    queryKey: ["plant", "projects", leadId, "mismatch-orders", params],
    queryFn: () => getProjectMismatchOrders(leadId!, params),
    enabled: Boolean(leadId) && (options?.enabled ?? true),
  });
}







