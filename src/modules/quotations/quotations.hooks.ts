import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createQuotationProvider,
  getQuotationProvider,
  updateQuotationProvider,
  updateQuotationBrandProvider,
  submitQuotationApprovalProvider,
  approveQuotationProvider,
  rejectQuotationProvider,
  getPendingApprovalsProvider,
  sendQuotationProvider,
  markQuotationSentProvider,
  getQuotationSummaryProvider,
  getLeadQuotationsProvider,
  downloadQuotationPdfProvider,
  getQuotationHtmlPreviewProvider,
  getQuotationStatsProvider,
  getLatestApprovedTaxByLeadProvider,
  type LatestApprovedTaxResponse,
} from "./quotations.api";

export { type LatestApprovedTaxResponse };
import type {
  CreateQuotationPayload,
  UpdateQuotationPayload,
  GetQuotationsParams,
  SendQuotationPayload,
  MarkQuotationSentPayload,
} from "./quotations.api";

export function useQuotationStatsQuery() {
  return useQuery({
    queryKey: ["quotations", "stats"],
    queryFn: () => getQuotationStatsProvider(),
  });
}

export function useCreateQuotationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateQuotationPayload) => createQuotationProvider(payload),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotations", "lead", variables.leadId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
    },
  });
}

export function useQuotationQuery(quotationId: string | undefined) {
  return useQuery({
    queryKey: ["quotation", quotationId],
    queryFn: () => getQuotationProvider(quotationId!),
    enabled: !!quotationId,
  });
}

export function useUpdateQuotationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quotationId, payload }: { quotationId: string; payload: UpdateQuotationPayload }) =>
      updateQuotationProvider(quotationId, payload),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", variables.quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "lead", data.data.quotation.leadId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
    },
  });
}

export function useUpdateQuotationBrandMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      quotationId,
      companyBrand,
    }: {
      quotationId: string;
      companyBrand: "SM" | "SBD";
    }) => updateQuotationBrandProvider(quotationId, companyBrand),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", variables.quotationId] });
      queryClient.invalidateQueries({
        queryKey: ["quotation-html-preview", variables.quotationId],
      });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
    },
  });
}

export function useSubmitQuotationApprovalMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quotationId, note }: { quotationId: string; note?: string }) =>
      submitQuotationApprovalProvider(quotationId, note),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", variables.quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "lead", data.data.quotation.leadId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "stats"] });
    },
  });
}

export function useApproveQuotationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quotationId, note }: { quotationId: string; note?: string }) =>
      approveQuotationProvider(quotationId, note),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", variables.quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "lead", data.data.quotation.leadId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "stats"] });
    },
  });
}

export function useRejectQuotationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ quotationId, reason }: { quotationId: string; reason: string }) =>
      rejectQuotationProvider(quotationId, reason),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["quotation", variables.quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "lead", data.data.quotation.leadId] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
      queryClient.invalidateQueries({ queryKey: ["quotations", "stats"] });
    },
  });
}

export function usePendingApprovalsQuery(params?: GetQuotationsParams) {
  return useQuery({
    queryKey: ["quotations", "pending", params],
    queryFn: () => getPendingApprovalsProvider(params),
  });
}

export function useSendQuotationMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: string | { quotationId: string; payload?: SendQuotationPayload }) => {
      const quotationId = typeof args === "string" ? args : args.quotationId;
      const payload = typeof args === "string" ? undefined : args.payload;
      return sendQuotationProvider(quotationId, payload);
    },
    onSuccess: (data, args) => {
      const quotationId = typeof args === "string" ? args : args.quotationId;
      const leadId = data?.data?.quotation?.leadId;
      queryClient.invalidateQueries({ queryKey: ["quotation", quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      if (leadId) {
        queryClient.invalidateQueries({ queryKey: ["quotations", "lead", leadId] });
        queryClient.invalidateQueries({ queryKey: ["lead", leadId] });
      }
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
      // Also invalidate leads summary and details
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });
}

export function useMarkQuotationSentMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (args: string | { quotationId: string; payload?: MarkQuotationSentPayload }) => {
      const quotationId = typeof args === "string" ? args : args.quotationId;
      const payload = typeof args === "string" ? undefined : args.payload;
      return markQuotationSentProvider(quotationId, payload);
    },
    onSuccess: (data, args) => {
      const quotationId = typeof args === "string" ? args : args.quotationId;
      const leadId = data?.data?.quotation?.leadId;
      queryClient.invalidateQueries({ queryKey: ["quotation", quotationId] });
      queryClient.invalidateQueries({ queryKey: ["quotations"] });
      if (leadId) {
        queryClient.invalidateQueries({ queryKey: ["quotations", "lead", leadId] });
        queryClient.invalidateQueries({ queryKey: ["lead", leadId] });
      }
      queryClient.invalidateQueries({ queryKey: ["quotations", "pending"] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
    },
  });
}

export function useQuotationSummaryQuery(quotationId: string | undefined, enabled = false) {
  return useQuery({
    queryKey: ["quotation", "summary", quotationId],
    queryFn: () => getQuotationSummaryProvider(quotationId!),
    enabled: !!quotationId && enabled,
    retry: 3, // AI summary might take a moment to generate
  });
}

export function useLeadQuotationsQuery(leadId: string | undefined, params?: { startDate?: string; endDate?: string }) {
  return useQuery({
    queryKey: ["quotations", "lead", leadId, params],
    queryFn: () => getLeadQuotationsProvider(leadId!, params),
    enabled: !!leadId,
  });
}

export function useDownloadQuotationPdfMutation() {
  return useMutation({
    mutationFn: (quotationId: string) => downloadQuotationPdfProvider(quotationId),
  });
}

export function useQuotationHtmlPreviewQuery(quotationId: string | undefined) {
  return useQuery({
    queryKey: ["quotation", "html-preview", quotationId],
    queryFn: () => getQuotationHtmlPreviewProvider(quotationId!),
    enabled: !!quotationId,
  });
}

export function useLatestApprovedTaxByLeadQuery(
  leadId: string | undefined,
  enabled = true,
) {
  return useQuery({
    queryKey: ["leads", leadId, "quotations", "latest-approved-tax"],
    queryFn: () => getLatestApprovedTaxByLeadProvider(leadId!),
    enabled: Boolean(leadId) && enabled,
  });
}




