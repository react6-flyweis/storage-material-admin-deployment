import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  updateInvoiceProvider,
  createInvoiceProvider,
  getInvoicesProvider,
  getProjectInvoicesProvider,
  getInvoiceDetailProvider,
  getInvoiceStatsProvider,
  getProjectInvoiceStatsProvider,
  markInvoicePaidProvider,
  getAdminProjectInvoicesProvider,
  sendInvoiceProvider,
  markInvoiceSentProvider,
  approveInvoiceProvider,
  rejectInvoiceProvider,
  submitInvoiceApprovalProvider,
  getPendingApprovalInvoicesProvider,
  getVendorInvoicesProvider,
  exportVendorInvoicesProvider,
  getAdminVendorInvoiceDetailProvider,
  getAdminInvoiceDetailProvider,
  getCarrierInvoicesProvider,
  exportCarrierInvoicesProvider,
  getPayablesFiltersProvider,
  getPayablesApprovalQueueProvider,
  createManualVendorPayableProvider,
  createManualFreightPayableProvider,
  getPayableInvoiceDetailProvider,
  approvePayableInvoiceProvider,
  rejectPayableInvoiceProvider,
  addPayableInvoiceCommentProvider,
  getInvoiceBillingDefaultsProvider,
  updateInvoiceBillingProvider,
  type CreateInvoicePayload,
  type UpdateInvoicePayload,
  type UpdateInvoiceBillingPayload,
  type InvoiceCompanyBrand,
  type GetInvoicesParams,
  type GetVendorInvoicesParams,
  type GetCarrierInvoicesParams,
  type SendInvoicePayload,
  type MarkInvoiceSentPayload,
  type GetPayablesApprovalQueueParams,
  type CreateManualVendorPayablePayload,
  type CreateManualFreightPayablePayload,
  type RejectPayableInvoicePayload,
  type AddPayableCommentPayload,
} from "./invoices.api";

import {
  createPaymentScheduleProvider,
  getPaymentScheduleProvider,
  type CreatePaymentSchedulePayload,
} from "./payment-schedules.api";

export function useGetInvoiceStatsQuery() {
  return useQuery({
    queryKey: ["invoiceStats"],
    queryFn: () => getInvoiceStatsProvider(),
  });
}

export function useGetProjectInvoiceStatsQuery(customerId: string, leadId: string) {
  return useQuery({
    queryKey: ["projectInvoiceStats", customerId, leadId],
    queryFn: () => getProjectInvoiceStatsProvider(customerId, leadId),
    enabled: Boolean(customerId && leadId),
  });
}

export function useCreatePaymentScheduleMutation() {
  return useMutation({
    mutationFn: (payload: CreatePaymentSchedulePayload) =>
      createPaymentScheduleProvider(payload),
  });
}

export function usePaymentScheduleQuery(leadId: string) {
  return useQuery({
    queryKey: ["paymentSchedule", leadId],
    queryFn: () => getPaymentScheduleProvider(leadId),
    enabled: !!leadId,
    retry: false, // Don't retry since 404 is expected if schedule doesn't exist
  });
}

export function useCreateInvoiceMutation() {
  return useMutation({
    mutationFn: (payload: CreateInvoicePayload) =>
      createInvoiceProvider(payload),
  });
}

export function useUpdateInvoiceMutation() {
  return useMutation({
    mutationFn: (payload: UpdateInvoicePayload) =>
      updateInvoiceProvider(payload),
  });
}

export function useMarkInvoicePaidMutation() {
  return useMutation({
    mutationFn: (invoiceId: string) => markInvoicePaidProvider(invoiceId),
  });
}

export function useSendInvoiceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: string | { invoiceId: string; payload?: SendInvoicePayload }) => {
      const invoiceId = typeof args === "string" ? args : args.invoiceId;
      const payload = typeof args === "string" ? undefined : args.payload;
      return sendInvoiceProvider(invoiceId, payload);
    },
    onSuccess: (data, args) => {
      const invoiceId = typeof args === "string" ? args : args.invoiceId;
      queryClient.invalidateQueries({ queryKey: ["invoice", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoiceStats"] });
    },
  });
}

export function useMarkInvoiceSentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: string | { invoiceId: string; payload?: MarkInvoiceSentPayload }) => {
      const invoiceId = typeof args === "string" ? args : args.invoiceId;
      const payload = typeof args === "string" ? undefined : args.payload;
      return markInvoiceSentProvider(invoiceId, payload);
    },
    onSuccess: (data, args) => {
      const invoiceId = typeof args === "string" ? args : args.invoiceId;
      queryClient.invalidateQueries({ queryKey: ["invoice", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoiceStats"] });
    },
  });
}

export function useApproveInvoiceMutation() {
  return useMutation({
    mutationFn: ({ invoiceId, note }: { invoiceId: string; note?: string }) =>
      approveInvoiceProvider(invoiceId, { note }),
  });
}

export function useRejectInvoiceMutation() {
  return useMutation({
    mutationFn: ({ invoiceId, reason }: { invoiceId: string; reason: string }) =>
      rejectInvoiceProvider(invoiceId, { reason }),
  });
}

export function useSubmitInvoiceApprovalMutation() {
  return useMutation({
    mutationFn: ({ invoiceId, note }: { invoiceId: string; note?: string }) =>
      submitInvoiceApprovalProvider(invoiceId, { note }),
  });
}

export function useGetPendingApprovalInvoicesQuery(params?: GetInvoicesParams) {
  return useQuery({
    queryKey: ["pendingApprovalInvoices", params],
    queryFn: () => getPendingApprovalInvoicesProvider(params),
  });
}

export function useGetInvoicesQuery(params?: GetInvoicesParams) {
  return useQuery({
    queryKey: ["invoices", params],
    queryFn: () => getInvoicesProvider(params),
  });
}

export function useGetProjectInvoicesQuery(leadId: string, params?: Omit<GetInvoicesParams, "leadId">) {
  return useQuery({
    queryKey: ["projectInvoices", leadId, params],
    queryFn: () => getProjectInvoicesProvider(leadId, params),
    enabled: !!leadId,
  });
}

export function useGetInvoiceDetailQuery(invoiceId: string) {
  return useQuery({
    queryKey: ["invoice", invoiceId],
    queryFn: () => getInvoiceDetailProvider(invoiceId),
    enabled: !!invoiceId,
  });
}

export function useGetAdminProjectInvoicesQuery(customerId: string, leadId: string, params?: GetInvoicesParams) {
  return useQuery({
    queryKey: ["adminProjectInvoices", customerId, leadId, params],
    queryFn: () => getAdminProjectInvoicesProvider(customerId, leadId, params),
    enabled: Boolean(customerId && leadId),
  });
}

export function useGetVendorInvoicesQuery(params?: GetVendorInvoicesParams) {
  return useQuery({
    queryKey: ["vendorInvoices", params],
    queryFn: () => getVendorInvoicesProvider(params),
  });
}

export function useExportVendorInvoicesMutation() {
  return useMutation({
    mutationFn: (params?: GetVendorInvoicesParams) => exportVendorInvoicesProvider(params),
  });
}

export function useGetAdminVendorInvoiceDetailQuery(invoiceId: string) {
  return useQuery({
    queryKey: ["adminVendorInvoiceDetail", invoiceId],
    queryFn: () => getAdminVendorInvoiceDetailProvider(invoiceId),
    enabled: Boolean(invoiceId),
  });
}

export function useGetAdminInvoiceDetailQuery(invoiceId: string) {
  return useQuery({
    queryKey: ["adminInvoiceDetail", invoiceId],
    queryFn: () => getAdminInvoiceDetailProvider(invoiceId),
    enabled: Boolean(invoiceId),
  });
}

export function useGetCarrierInvoicesQuery(params?: GetCarrierInvoicesParams) {
  return useQuery({
    queryKey: ["carrierInvoices", params],
    queryFn: () => getCarrierInvoicesProvider(params),
  });
}

export function useExportCarrierInvoicesMutation() {
  return useMutation({
    mutationFn: (params?: GetCarrierInvoicesParams) => exportCarrierInvoicesProvider(params),
  });
}

// ---------------- Admin Payables Hooks ----------------

export function useGetPayablesFiltersQuery() {
  return useQuery({
    queryKey: ["payablesFilters"],
    queryFn: () => getPayablesFiltersProvider(),
  });
}

export function useGetPayablesApprovalQueueQuery(params?: GetPayablesApprovalQueueParams) {
  return useQuery({
    queryKey: ["payablesApprovalQueue", params],
    queryFn: () => getPayablesApprovalQueueProvider(params),
  });
}

export function useCreateManualVendorPayableMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateManualVendorPayablePayload) =>
      createManualVendorPayableProvider(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["vendorInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["payablesApprovalQueue"] });
    },
  });
}

export function useCreateManualFreightPayableMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateManualFreightPayablePayload) =>
      createManualFreightPayableProvider(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["carrierInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["payablesApprovalQueue"] });
    },
  });
}

export function useGetPayableInvoiceDetailQuery(invoiceId: string) {
  return useQuery({
    queryKey: ["payableInvoiceDetail", invoiceId],
    queryFn: () => getPayableInvoiceDetailProvider(invoiceId),
    enabled: Boolean(invoiceId),
  });
}

export function useApprovePayableInvoiceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (invoiceId: string) => approvePayableInvoiceProvider(invoiceId),
    onSuccess: (_data, invoiceId) => {
      queryClient.invalidateQueries({ queryKey: ["payableInvoiceDetail", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["vendorInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["carrierInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["payablesApprovalQueue"] });
      queryClient.invalidateQueries({ queryKey: ["adminVendorInvoiceDetail", invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["adminInvoiceDetail", invoiceId] });
    },
  });
}

export function useRejectPayableInvoiceMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId, payload }: { invoiceId: string; payload: RejectPayableInvoicePayload }) =>
      rejectPayableInvoiceProvider(invoiceId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payableInvoiceDetail", variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["vendorInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["carrierInvoices"] });
      queryClient.invalidateQueries({ queryKey: ["payablesApprovalQueue"] });
      queryClient.invalidateQueries({ queryKey: ["adminVendorInvoiceDetail", variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["adminInvoiceDetail", variables.invoiceId] });
    },
  });
}

export function useAddPayableInvoiceCommentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ invoiceId, payload }: { invoiceId: string; payload: AddPayableCommentPayload }) =>
      addPayableInvoiceCommentProvider(invoiceId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["payableInvoiceDetail", variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["adminVendorInvoiceDetail", variables.invoiceId] });
      queryClient.invalidateQueries({ queryKey: ["adminInvoiceDetail", variables.invoiceId] });
    },
  });
}

export function useInvoiceBillingDefaultsQuery(
  leadId?: string,
  companyBrand?: InvoiceCompanyBrand,
) {
  return useQuery({
    queryKey: [
      "invoices",
      "billing-defaults",
      leadId || "general",
      companyBrand || "default",
    ],
    queryFn: () => getInvoiceBillingDefaultsProvider(leadId, companyBrand),
    staleTime: 5 * 60 * 1000,
  });
}

export function useUpdateInvoiceBillingMutation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      invoiceId,
      payload,
    }: {
      invoiceId: string;
      payload: UpdateInvoiceBillingPayload;
    }) => updateInvoiceBillingProvider(invoiceId, payload),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({
        queryKey: ["invoice", variables.invoiceId],
      });
      queryClient.invalidateQueries({
        queryKey: ["invoices", "detail", variables.invoiceId],
      });
      queryClient.invalidateQueries({
        queryKey: ["admin-invoice-detail", variables.invoiceId],
      });
    },
  });
}




