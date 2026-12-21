import { apiClient } from "@/modules/auth/auth.api";
import type { LeadListFilters } from "./score-range";
import type { InstallAddress } from "@/types/address.types";
export type { InstallAddress } from "@/types/address.types";

export type Lead = {
  _id: string;
  customerId?: string;
  projectName?: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  buildingType?: string;
  location?: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  assignedSales?: {
    _id: string;
    name: string;
    email?: string;
  };
  lifecycleStatus?: string;
  quoteValue?: number;
  isTerminated?: boolean;
  createdAt?: string;
  updatedAt?: string;
  isArchived?: boolean;
  archiveReason?: string | null;
  archivedAt?: string | null;
  archivedBy?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string | null;
};

export type GetLeadsData = {
  leads: Lead[];
  total: number;
  page: number;
  limit: number;
};

export type GetLeadsResponse = {
  success: boolean;
  message: string;
  data: GetLeadsData;
};

export type GetCustomerLeadsResponse = {
  success: boolean;
  message: string;
  data: {
    leads: Lead[];
    total: number;
  };
};

export async function getLeadsProvider(
  page = 1,
  limit = 20,
  filters?: {
    customerId?: string;
    search?: string;
    lifecycleStatus?: string;
    businessUnit?: string;
  }
) {
  const params: Record<string, string | number> = {
    page,
    limit,
  };

  if (filters?.customerId) {
    params.customerId = filters.customerId;
  }

  if (filters?.search) {
    params.search = filters.search;
  }

  if (filters?.lifecycleStatus) {
    params.lifecycleStatus = filters.lifecycleStatus;
  }

  if (filters?.businessUnit && filters.businessUnit !== "all") {
    params.businessUnit = filters.businessUnit;
  }

  const response = await apiClient.get<GetLeadsResponse>(
    "/api/admin/leads",
    { params }
  );

  return response.data;
}

export type LeadsStatsData = {
  total: number;
  assigned: number;
  unassigned: number;
  unreadMessages: number;
};

export type AdminLead = {
  _id: string;
  jobId?: string;
  projectName?: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  customerId?: {
    customerId?: string;
    firstName?: string;
    lastName?: string;
  };
  buildingType?: string;
  location?: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  assignedSales?: {
    name?: string;
  } | null;
  quoteValue?: number;
  lifecycleStatus?: string;
  leadScoring?: {
    score?: number;
  };
  createdAt: string;
  /** e.g. "chat", "messenger", "manual" — present when the list API returns it. */
  source?: string;
  isOnline?: boolean;
  lastSeenAt?: string | null;
  isArchived?: boolean;
  archiveReason?: string | null;
  archivedAt?: string | null;
  archivedBy?: {
    _id: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  } | string | null;
};

export type LeadListItem = AdminLead;

export type AdminLeadsData = {
  leads: AdminLead[];
  total: number;
  page: number;
  limit: number;
  listFilters?: LeadListFilters;
};

export type LeadsStatsResponse = {
  success: boolean;
  message: string;
  data: LeadsStatsData;
};

export type AdminLeadsResponse = {
  success: boolean;
  message: string;
  data: AdminLeadsData;
};

export async function getLeadsStatsProvider(startDate?: string, endDate?: string) {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await apiClient.get<LeadsStatsResponse>(
    "/api/admin/leads/stats",
    { params }
  );

  return response.data;
}

export async function getAdminLeadsProvider(filters: Record<string, any>) {
  const response = await apiClient.get<AdminLeadsResponse>("/api/admin/leads", {
    params: filters,
  });

  return response.data;
}

export async function getCustomerLeadsProvider(customerId: string) {
  const response = await apiClient.get<GetCustomerLeadsResponse>(
    `/api/admin/customers/${customerId}/leads`
  );

  return response.data;
}

export type LeadImportJobStatus = "queued" | "processing" | "completed" | "failed";

export type LeadImportErrorItem = {
  row: number;
  reason: string;
  leadId?: string;
};

export type LeadImportJobData = {
  async?: boolean;
  inProgress?: boolean;
  jobId?: string;
  status: LeadImportJobStatus;
  totalRows: number;
  processedRows: number;
  created?: number;
  imported?: number;
  skipped: number;
  progressPct: number;
  errors?: LeadImportErrorItem[];
  headerRowIndex?: number;
  sheetName?: string;
  sourceFileName?: string;
  processingStartedAt?: string | null;
  processingEndedAt?: string | null;
  errorMessage?: string | null;
};

export type ImportLeadsSyncData = {
  created?: number;
  imported?: number;
  skipped: number;
  totalRows: number;
  errors?: LeadImportErrorItem[];
  headerRowIndex?: number;
  sheetName?: string;
};

export type ImportLeadsApiResponse = {
  success: boolean;
  message: string;
  data: LeadImportJobData & ImportLeadsSyncData;
};

export type ImportLeadsResponse = {
  success: boolean;
  message: string;
  data?: {
    created?: number;
    imported?: number;
    skipped?: number;
    failed?: number;
    errors?: unknown[];
  };
};

export async function importLeadsProvider(csv: string) {
  const response = await apiClient.post<ImportLeadsResponse>(
    "/api/admin/leads/import",
    { csv }
  );

  return response.data;
}

export type ImportLeadsFileOptions = {
  async?: boolean;
  sync?: boolean;
};

export async function importLeadsFileProvider(
  file: File,
  options?: ImportLeadsFileOptions
) {
  const formData = new FormData();
  formData.append("file", file);

  const params: Record<string, boolean> = {};
  if (options?.async) {
    params.async = true;
  }
  if (options?.sync) {
    params.sync = true;
  }

  const response = await apiClient.post<ImportLeadsApiResponse>(
    "/api/admin/leads/import",
    formData,
    {
      params,
      headers: {
        "Content-Type": undefined,
      },
    }
  );

  return response.data;
}

export async function getLeadImportJobStatusProvider(jobId: string) {
  const response = await apiClient.get<ImportLeadsApiResponse>(
    `/api/admin/leads/import/jobs/${jobId}`
  );

  return response.data;
}

export type GetTerminatedLeadsResponse = {
  success: boolean;
  message: string;
  data: {
    projects: Array<{
      _id: string;
      jobId?: string;
      projectId?: string;
      projectName: string;
      businessUnit?: string | null;
      businessUnitLabel?: string;
      customerId?: { _id?: string; firstName: string; lastName?: string };
      assignedSales?: { _id?: string; name: string };
      terminatedAt: string | null;
      terminationReason: string;
      lifecycleStatus: string;
    }>;
    total: number;
  };
};

export async function getTerminatedLeadsProvider(
  page = 1,
  limit = 20,
  search?: string,
  businessUnit?: string
) {
  const params: Record<string, string | number> = {
    page,
    limit,
  };
  if (search) {
    params.search = search;
  }
  if (businessUnit && businessUnit !== "all") {
    params.businessUnit = businessUnit;
  }
  const response = await apiClient.get<GetTerminatedLeadsResponse>(
    "/api/admin/leads/terminated",
    { params }
  );
  return response.data;
}

export type AssignLeadSalesResponse = {
  success: boolean;
  message: string;
};

export async function assignLeadSalesProvider(leadId: string, employeeId: string) {
  const response = await apiClient.put<AssignLeadSalesResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/assign`,
    { employeeId }
  );

  return response.data;
}

/** One answer from a Meta instant form (`name` = Meta field key). */
export type MetaLeadAdField = {
  name: string;
  values: string[];
};

/** Stored Meta lead ad submission — present on detail when lead.source === "meta_lead_ads". */
export type MetaLeadAd = {
  leadgenId?: string;
  formId?: string;
  adId?: string;
  adgroupId?: string;
  pageId?: string;
  submittedAt?: string | null;
  fieldData?: MetaLeadAdField[];
};

export type GetLeadDetailResponse = {
  success: boolean;
  message: string;
  data: {
    lead: {
      _id: string;
      customerId?: string;
      businessUnit?: string | null;
      businessUnitLabel?: string;
      buildingType?: string;
      location?: string;
      city?: string;
      state?: string;
      pincode?: string;
      installAddress?: InstallAddress;
      roofStyle?: string;
      roofPitch?: string;
      sqft?: string;
      width?: number | null;
      length?: number | null;
      height?: number | null;
      source?: string;
      jobId?: string;
      projectName?: string;
      priority?: string;
      endDate?: string | null;
      plannedStartDate?: string | null;
      numberOfBuildings?: number;
      isTerminated?: boolean;
      terminationReason?: string;
      terminatedAt?: string | null;
      isArchived?: boolean;
      archiveReason?: string | null;
      archivedAt?: string | null;
      archivedBy?: {
        _id: string;
        firstName?: string;
        lastName?: string;
        email?: string;
      } | string | null;
      isDeleted?: boolean;
      deletedAt?: string | null;
      deletedBy?: string | null;
      assignedSales?: {
        _id?: string;
        name?: string;
        email?: string;
        role?: string;
        isActive?: boolean;
      } | null;
      assigningHistory?: Array<{
        employeeId?: string;
        assignedAt?: string;
        method?: string;
        assignedBy?: string;
      }>;
      quoteValue?: number;
      lifecycleStatus?: string;
      numDoors?: number | null;
      numWindows?: number | null;
      numInsulation?: number | null;
      isQuoteReady?: boolean;
      isHandedToSales?: boolean;
      isStaffChatActive?: boolean;
      isOnline?: boolean;
      onlineAt?: string | null;
      lastSeenAt?: string | null;
      isChatEnded?: boolean;
      chatEndedAt?: string | null;
      chatEndedBy?: string | null;
      isRaisedToPO?: boolean;
      poNumber?: string;
      poStatus?: string | null;
      notes?: string;
      aiQuoteData?: unknown;
      aiContextSummary?: string;
      aiContextSummaryUpdatedAt?: string | null;
      lifecycleHistory?: Array<{
        stage?: string;
        changedAt?: string;
        changedBy?: string;
        _id?: string;
      }>;
      leadScoring?: {
        score?: number;
        temperature?: string;
        temperatureManual?: boolean;
        requirements?: string;
        lastScoredAt?: string | null;
      };
      leadNotes?: unknown[];
      documents?: unknown[];
      createdAt?: string;
      updatedAt?: string;
      __v?: number;
      projectId?: string;
    };
    customer: {
      _id: string;
      customerId?: string;
      firstName?: string;
      lastName?: string;
      email?: string;
      phone?: {
        number?: string;
        countryCode?: string;
      };
      company?: string;
      location?: string;
    };
    rfq?: any;
    quotations?: any[];
    auditLog?: any[];
    activityLog?: any[];
    followUps?: any[];
    payments?: any;
    buildings?: any[];
    budget?: any;
    recentMessages?: any[];
    leadNotes?: any[];
    shipments?: any[];
    /** Meta instant form answers; null for non-Meta leads (or legacy / failed ingest). */
    metaLeadAd?: MetaLeadAd | null;
  };
};

export async function getLeadDetailProvider(leadId: string) {
  const response = await apiClient.get<GetLeadDetailResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/detail`
  );
  return response.data;
}

/** Media on a chat message (Messenger inbound). */
export type ChatAttachment = {
  type: "image" | "video" | "audio" | "file";
  /** S3 public URL when AWS is configured; otherwise a short-lived Facebook CDN URL. */
  url: string;
  title?: string;
  mimeType?: string;
};

export type ChatMessage = {
  _id: string;
  leadId: string;
  customerId?: string;
  senderType: "customer" | "ai" | "sales" | "admin";
  senderId?: string | null;
  senderName?: string;
  content: string;
  isRead?: boolean;
  createdAt: string;
  updatedAt?: string;
  /** Storage enum: website widget, Facebook Messenger, phone call or Meta lead ad form. */
  origin?: "chat" | "messenger" | "call" | "meta_lead";
  /** UI channel id. */
  source?: "website" | "facebook" | "phone" | "facebook_lead_ad";
  /** Human label for the bubble: "Website" | "Facebook" | "Phone" | "Meta lead ad". */
  sourceLabel?: "Website" | "Facebook" | "Phone" | "Meta lead ad" | string;
  callSessionId?: string | null;
  channel?: string | null;
  /** Images / files / video the customer sent. Missing on older rows — treat as []. */
  attachments?: ChatAttachment[];
  /** http(s) URLs the server parsed out of `content`. Missing on older rows — treat as []. */
  links?: string[];
};

export type ChatStatusData = {
  leadId: string;
  /** Thread channel: "website" widget or "facebook" Messenger. */
  channel?: "website" | "facebook";
  isChatEnded?: boolean;
  chatEndedAt?: string | null;
  chatEndedBy?: string | null;
  isStaffChatActive?: boolean;
  isHandedToSales?: boolean;
  isAiActive?: boolean;
  canCustomerSend?: boolean;
  canStaffSend?: boolean;
  isCustomerOnline: boolean;
  leadOnlineAt?: string | null;
  leadLastSeenAt?: string | null;
  customerOnline?: {
    isOnline: boolean;
    onlineAt?: string | null;
    lastSeenAt?: string | null;
  } | null;
};

export type ChatStatusResponse = {
  success: boolean;
  message?: string;
  data: ChatStatusData;
};

export async function getLeadChatStatusProvider(leadId: string) {
  const response = await apiClient.get<ChatStatusResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/chat-status`
  );
  return response.data;
}

/** Send only the fields that change. `lastName: ""` clears the last name. */
export type UpdateLeadCustomerNamePayload = {
  firstName?: string;
  lastName?: string;
};

export type UpdateLeadCustomerNameResponse = {
  success: boolean;
  message?: string;
  data: {
    leadId: string;
    customer: {
      _id: string;
      customerId?: string;
      firstName?: string;
      lastName?: string;
      source?: string;
    };
  };
};

/** Edit the customer's name from a lead (Messenger leads often arrive without one). */
export async function updateLeadCustomerNameProvider(
  leadId: string,
  payload: UpdateLeadCustomerNamePayload,
) {
  const response = await apiClient.put<UpdateLeadCustomerNameResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/customer-name`,
    payload
  );
  return response.data;
}

export type AiTakeoverResponse = {
  success: boolean;
  message?: string;
  data: {
    status: ChatStatusData;
    /** true when Sam was still replying before this call. */
    wasAiActive: boolean;
    temperature?: "hot" | "warm" | "cold" | string;
    temperatureManual?: boolean;
  };
};

/**
 * Stop Sam (the AI) replying on this lead so staff own the thread.
 * `markHot` defaults to true on the backend (lead becomes hot, manual override).
 */
export async function aiTakeoverProvider(leadId: string, options?: { markHot?: boolean }) {
  const response = await apiClient.put<AiTakeoverResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/ai-takeover`,
    options ?? {}
  );
  return response.data;
}

export type PublicChatHistoryData = {
  messages?: ChatMessage[];
  chat?: {
    messageCount?: number;
    messages?: ChatMessage[];
  };
  call?: {
    sessionCount?: number;
    turnCount?: number;
    sessions?: CallSession[];
  };
  summary?: TranscriptSummary;
};

export type GetChatHistoryResponse = {
  success?: boolean;
  message?: string;
  data?: PublicChatHistoryData | ChatMessage[];
  messages?: ChatMessage[];
  chat?: {
    messageCount?: number;
    messages?: ChatMessage[];
  };
  call?: {
    sessionCount?: number;
    turnCount?: number;
    sessions?: CallSession[];
  };
  summary?: TranscriptSummary;
};

export async function getChatHistoryProvider(leadId: string) {
  const response = await apiClient.get<GetChatHistoryResponse>(
    `/api/public/chat/history/${encodeURIComponent(leadId)}`
  );
  return response.data;
}

export type LeadScoreItem = {
  leadId: string;
  projectId: string;
  customerName: string;
  projectName: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  location: string;
  lifecycleStatus: string;
  status: string;
  score: number;
  quoteValue: number;
  temperature: string;
  updatedAt: string;
  assignedSales?: {
    _id: string;
    name: string;
  } | null;
};

export type GetLeadScoringResponse = {
  success: boolean;
  message: string;
  data: {
    leads: LeadScoreItem[];
    total: number;
    page: number;
    limit: number;
  };
};

export async function getLeadScoringProvider(
  page = 1,
  limit = 20,
  filters?: {
    startDate?: string;
    endDate?: string;
    status?: string;
    client?: string;
    businessUnit?: string;
  }
) {
  const params: Record<string, string | number> = { page, limit };

  if (filters?.startDate) params.startDate = filters.startDate;
  if (filters?.endDate) params.endDate = filters.endDate;
  if (filters?.status && filters.status !== "all") params.status = filters.status;
  if (filters?.client) params.search = filters.client;
  if (filters?.businessUnit && filters.businessUnit !== "all") {
    params.businessUnit = filters.businessUnit;
  }

  const response = await apiClient.get<GetLeadScoringResponse>(
    "/api/admin/leads/by-score",
    { params }
  );
  return response.data;
}

export type UpdateLeadTemperatureResponse = {
  success: boolean;
  message: string;
};

export async function updateLeadTemperatureProvider(leadId: string, temperature: string) {
  const response = await apiClient.put<UpdateLeadTemperatureResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/temperature`,
    { temperature }
  );
  return response.data;
}

export type ExportLeadsResponse = {
  success: boolean;
  message: string;
  data: {
    fileUrl: string;
    key: string;
    exportedCount: number;
    generatedAt: string;
  };
};

export async function exportLeadsProvider(filters?: Record<string, unknown>) {
  const response = await apiClient.get<ExportLeadsResponse>("/api/admin/leads/export/excel", {
    params: filters,
  });
  return response.data;
}

export type GetActivityLogParams = {
  employeeId?: string;
  type?: string;
  status?: string;
  startDate?: string;
  endDate?: string;
  page?: number;
  limit?: number;
};

export type FollowUpActivity = {
  _id: string;
  leadId: string;
  projectName: string;
  jobId: string;
  clientName: string;
  followUpDate: string;
  type: string;
  followedBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
  status: string;
  nextFollowUpdate: string | null;
  notes: string;
  priority: string;
  completedAt: string | null;
  createdAt: string;
};

export type GetActivityLogData = {
  activities: FollowUpActivity[];
  total: number;
  page: number;
  limit: number;
};

export type GetActivityLogResponse = {
  success: boolean;
  message: string;
  data: GetActivityLogData;
};

export async function getActivityLogProvider(params: GetActivityLogParams = {}) {
  const queryParams = new URLSearchParams();
  if (params.employeeId) queryParams.append("employeeId", params.employeeId);
  if (params.type) queryParams.append("type", params.type);
  if (params.status) queryParams.append("status", params.status);
  if (params.startDate) queryParams.append("startDate", params.startDate);
  if (params.endDate) queryParams.append("endDate", params.endDate);
  if (params.page) queryParams.append("page", params.page.toString());
  if (params.limit) queryParams.append("limit", params.limit.toString());

  const response = await apiClient.get<GetActivityLogResponse>(
    `/api/admin/followups/activity-log?${queryParams.toString()}`
  );
  return response.data;
}

export type TimelineActivity = {
  _id: string;
  type: string;
  action: string;
  leadId: string;
  customerId: string;
  performedBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  metadata: Record<string, any>;
  createdAt: string;
};

export type GetLeadTimelineResponse = {
  success: boolean;
  message: string;
  data: {
    timeline: TimelineActivity[];
  };
};

export async function getLeadTimelineProvider(leadId: string, params?: { dateFrom?: string; dateTo?: string }) {
  const queryParams = new URLSearchParams();
  if (params?.dateFrom) queryParams.append("dateFrom", params.dateFrom);
  if (params?.dateTo) queryParams.append("dateTo", params.dateTo);

  const response = await apiClient.get<GetLeadTimelineResponse>(
    `/api/admin/leads/${leadId}/timeline?${queryParams.toString()}`
  );
  return response.data;
}

export type CustomBudgetLine = {
  key?: string;
  label: string;
  amount: number;
  expenseCategories?: string[];
};

export type PlanningCard = {
  key: string;
  label: string;
  description?: string;
  amount: number;
  isPreset: boolean;
  canDelete: boolean;
  expenseCategories?: string[];
};

export type LeadBudgetPayload = {
  totalBudget?: number;
  materialBudget?: number;
  logisticBudget?: number;
  productionBudget?: number;
  shipperBudget?: number;
  otherCost?: number;
  customLines?: CustomBudgetLine[];
};

export type LeadBudgetData = {
  _id: string;
  leadId: string;
  materialBudget?: number;
  logisticBudget?: number;
  productionBudget?: number;
  shipperBudget?: number;
  otherCost?: number;
  totalBudget?: number;
  expectedProfit?: number;
  customLines?: CustomBudgetLine[];
  planningCards?: PlanningCard[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
};

export type GetLeadBudgetResponse = {
  success: boolean;
  message: string;
  data: {
    budget?: LeadBudgetData | null;
  };
};

export type UpdateLeadBudgetCategoryPayload = {
  amount: number;
};

export type AddCustomLinePayload = {
  label: string;
  amount?: number;
  key?: string;
  expenseCategories?: string[];
};

export type UpdateCustomLinePayload = {
  label?: string;
  amount?: number;
  expenseCategories?: string[];
};

export async function getLeadBudgetProvider(leadId: string) {
  const response = await apiClient.get<GetLeadBudgetResponse>(`/api/admin/leads/${leadId}/budget`);
  return response.data;
}

export type UpdateLeadPayload = {
  projectName?: string;
  buildingType?: string;
  businessUnit?: string | null;
  location?: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  roofStyle?: string;
  width?: number;
  length?: number;
  height?: number;
  doors?: number;
  windows?: number;
  insulation?: number;
  source?: string;
  lifecycleStatus?: string;
  quoteValue?: number;
  notes?: string;
  priority?: string;
  /** Customer name. firstName cannot be empty when sent; lastName "" clears it. */
  firstName?: string;
  lastName?: string;
  /** Customer contact. Blank ("") leaves the saved value unchanged. */
  email?: string;
  phone?: string;
  countryCode?: string;
  company?: string;
  jobTitle?: string;
};

export async function updateLeadProvider(leadId: string, payload: UpdateLeadPayload) {
  const response = await apiClient.put<{ success: boolean; message: string; data: any }>(
    `/api/admin/leads/${leadId}`,
    payload
  );

  return response.data;
}

export type CreateLeadPayload = {
  customerId: string;
  projectName: string;
  buildingType: string;
  businessUnit?: string | null;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  source: string;
  quoteValue: number;
  roofStyle: string;
  width: number;
  length: number;
  height: number;
  doors: number;
  windows: number;
  insulation: number;
  assignedSales: string;
};

export async function createLeadProvider(payload: CreateLeadPayload) {
  const response = await apiClient.post<{ success: boolean; message: string; data: any }>(
    "/api/admin/leads",
    payload
  );
  return response.data;
}

export async function updateLeadBudgetProvider(leadId: string, payload: LeadBudgetPayload) {
  const response = await apiClient.put<GetLeadBudgetResponse>(`/api/admin/leads/${leadId}/budget`, payload);
  return response.data;
}

export async function updateLeadBudgetCategoryProvider(
  leadId: string,
  categoryKey: string,
  payload: UpdateLeadBudgetCategoryPayload
) {
  const response = await apiClient.put<{ success: boolean; message: string; data?: Record<string, unknown> }>(
    `/api/admin/leads/${leadId}/budget/categories/${categoryKey}`,
    payload
  );
  return response.data;
}

export async function addLeadBudgetCustomLineProvider(
  leadId: string,
  payload: AddCustomLinePayload
) {
  const response = await apiClient.post<{ success: boolean; message: string; data?: Record<string, unknown> }>(
    `/api/admin/leads/${leadId}/budget/custom-lines`,
    payload
  );
  return response.data;
}

export async function updateLeadBudgetCustomLineProvider(
  leadId: string,
  lineKey: string,
  payload: UpdateCustomLinePayload
) {
  const response = await apiClient.put<{ success: boolean; message: string; data?: Record<string, unknown> }>(
    `/api/admin/leads/${leadId}/budget/custom-lines/${lineKey}`,
    payload
  );
  return response.data;
}

export async function deleteLeadBudgetCustomLineProvider(
  leadId: string,
  lineKey: string
) {
  const response = await apiClient.delete<{ success: boolean; message: string }>(
    `/api/admin/leads/${leadId}/budget/custom-lines/${lineKey}`
  );
  return response.data;
}

export type TerminateLeadPayload = {
  reason: string;
};

export async function terminateLeadProvider(leadId: string, payload: TerminateLeadPayload) {
  const response = await apiClient.put<{ success: boolean; message: string }>(`/api/admin/leads/${leadId}/terminate`, payload);
  return response.data;
}

export type DeleteLeadResponse = {
  success: boolean;
  message: string;
  data?: {
    lead?: Record<string, unknown>;
  };
};

export async function deleteLeadProvider(leadId: string) {
  const response = await apiClient.delete<DeleteLeadResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}`
  );
  return response.data;
}

export type LeadDocument = {
  _id: string;
  url: string;
  name: string;
  type: string;
  uploadedAt: string;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
};

export type GetLeadDocumentsResponse = {
  success: boolean;
  message: string;
  data: {
    project: {
      _id: string;
      projectName: string;
      jobId: string;
    };
    documents: LeadDocument[];
    total: number;
  };
};

export async function getLeadDocumentsProvider(leadId: string) {
  const response = await apiClient.get<GetLeadDocumentsResponse>(`/api/admin/leads/${leadId}/documents`);
  return response.data;
}

export async function updateLeadLifecycleProvider(leadId: string, payload: { lifecycleStatus: string }) {
  const response = await apiClient.put<{ success: boolean; message: string; data: any }>(
    `/api/admin/leads/${leadId}/lifecycle`,
    payload
  );
  return response.data;
}

export async function addLeadNoteProvider(leadId: string, payload: { note: string }) {
  const response = await apiClient.post<{ success: boolean; message: string; data: any }>(
    `/api/admin/leads/${leadId}/notes`,
    payload
  );
  return response.data;
}

export async function getLeadNotesProvider(leadId: string) {
  const response = await apiClient.get<{ success: boolean; message: string; data: any }>(
    `/api/admin/leads/${leadId}/notes`
  );
  return response.data;
}

export async function uploadLeadDocumentProvider(
  leadId: string,
  files: File[],
  type: "bom" | "drawing" | "other" = "other"
) {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("files", file);
  });
  formData.append("type", type);

  const response = await apiClient.post<{
    success: boolean;
    message: string;
    data?: unknown;
  }>(`/api/admin/leads/${leadId}/documents`, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  return response.data;
}

export type GetArchivedLeadsParams = {
  page?: number;
  limit?: number;
  search?: string;
  businessUnit?: string;
};

export type ArchivedLeadsData = {
  leads: AdminLead[];
  total: number;
  page?: number;
  limit?: number;
};

export type ArchivedLeadsResponse = {
  success: boolean;
  message: string;
  data: ArchivedLeadsData;
};

export type LeadsListResponse = ArchivedLeadsResponse;

/**
 * 1. List Archived Leads
 * GET /api/admin/leads/archived?page=1&limit=20
 */
export async function getArchivedLeadsProvider(
  params: GetArchivedLeadsParams = { page: 1, limit: 20 },
) {
  const queryParams: Record<string, string | number> = {};
  if (params.page !== undefined) queryParams.page = params.page;
  if (params.limit !== undefined) queryParams.limit = params.limit;
  if (params.search) queryParams.search = params.search;
  if (params.businessUnit && params.businessUnit !== "all") {
    queryParams.businessUnit = params.businessUnit;
  }

  const response = await apiClient.get<ArchivedLeadsResponse>(
    "/api/admin/leads/archived",
    { params: queryParams },
  );
  return response.data;
}

export type ArchiveLeadPayload = {
  reason?: string;
};

export type ArchiveLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

/**
 * 2. Archive Lead
 * PUT /api/admin/leads/:leadId/archive
 * Body: { "reason": "Lost to competitor — no follow-up" } (optional)
 */
export async function archiveLeadProvider(
  leadId: string,
  payload?: ArchiveLeadPayload,
) {
  const response = await apiClient.put<ArchiveLeadResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/archive`,
    payload ?? {},
  );
  return response.data;
}

export type UnarchiveLeadResponse = {
  success: boolean;
  message: string;
  data?: unknown;
};

/**
 * 3. Restore Lead
 * PUT /api/admin/leads/:leadId/unarchive
 */
export async function unarchiveLeadProvider(leadId: string) {
  const response = await apiClient.put<UnarchiveLeadResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/unarchive`,
  );
  return response.data;
}

// -------------------------------------------------------------
// Voice Call & Transcript Types and Providers
// -------------------------------------------------------------

export type TranscriptChannel = "all" | "chat" | "messenger" | "call" | "summary";

export type TranscriptTabStatus = {
  hasChat: boolean;
  hasCall: boolean;
  hasSummary: boolean;
};

export type TranscriptSummary = {
  text: string;
  updatedAt?: string;
};

export type CallTurn = {
  turnId?: string;
  role: "ai" | "customer";
  transcript: string;
  createdAt: string;
  messageId?: string;
};

export type CallSession = {
  callSessionId: string;
  twilioCallSid?: string;
  status?: string;
  fromNumber: string;
  toNumber?: string;
  startedAt: string;
  endedAt?: string | null;
  durationSeconds: number;
  isHandedToSales?: boolean;
  turnCount?: number;
  turns: CallTurn[];
};

export type LeadTranscriptsData = {
  leadId: string;
  customerId: string;
  projectName: string;
  jobId: string;
  tabs: TranscriptTabStatus;
  summary?: TranscriptSummary;
  chat?: {
    messageCount: number;
    messages: ChatMessage[];
  };
  messenger?: {
    messageCount?: number;
    messages: ChatMessage[];
  };
  call?: {
    sessionCount: number;
    turnCount: number;
    sessions: CallSession[];
  };
};

export type LeadTranscriptsResponse = {
  success: boolean;
  data: LeadTranscriptsData;
};

export type LeadCallItem = {
  callSessionId: string;
  twilioCallSid: string;
  status: string;
  fromNumber: string;
  toNumber?: string;
  startedAt: string;
  endedAt?: string | null;
  durationSeconds: number;
  isHandedToSales: boolean;
};

export type LeadCallsResponse = {
  success: boolean;
  data: {
    calls: LeadCallItem[];
    total: number;
    page: number;
    limit: number;
  };
};

export type CallDetailResponse = {
  success: boolean;
  data: {
    call: LeadCallItem & { leadId: string };
    turns: CallTurn[];
  };
};

export async function getLeadTranscriptsProvider(
  leadId: string,
  channel: TranscriptChannel = "all"
): Promise<LeadTranscriptsResponse> {
  const response = await apiClient.get<LeadTranscriptsResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/transcripts`,
    {
      params: channel === "all" ? undefined : { channel },
    }
  );
  return response.data;
}

export async function getLeadCallsProvider(
  leadId: string,
  page = 1,
  limit = 20
): Promise<LeadCallsResponse> {
  const response = await apiClient.get<LeadCallsResponse>(
    `/api/admin/leads/${encodeURIComponent(leadId)}/calls`,
    {
      params: { page, limit },
    }
  );
  return response.data;
}

export async function getCallDetailProvider(
  callSessionId: string
): Promise<CallDetailResponse> {
  const response = await apiClient.get<CallDetailResponse>(
    `/api/admin/calls/${encodeURIComponent(callSessionId)}`
  );
  return response.data;
}

// ---- Agreement & DocuSign contract signing ----

export type LeadAgreement = {
  _id: string;
  url: string;
  fileName: string;
  name: string;
  type: string;
  uploadedAt: string;
  uploadedBy: {
    _id: string;
    name: string;
    email: string;
    role: string;
  };
};

export type LeadAgreementResponseData = {
  leadId: string;
  customerId: string;
  projectName: string;
  jobId: string;
  projectId: string;
  agreement: LeadAgreement | null;
  agreementUploadedAt: string | null;
  /** DocuSign state. Missing on older API builds. */
  signature?: ContractSignature;
};

export type ContractSignatureStatus =
  | "not_sent"
  | "sent"
  | "delivered"
  | "viewed"
  | "completed"
  | "declined"
  | "voided"
  | "expired";

export type ContractSigner = {
  role: "customer" | "company";
  name: string;
  email: string;
  recipientId?: string;
  status?: string;
};

export type ContractSignature = {
  envelopeId?: string;
  status: ContractSignatureStatus;
  statusLabel: string;
  signerName: string;
  signerEmail: string;
  ccEmails?: string[];
  companySignerName?: string;
  companySignerEmail?: string;
  message?: string;
  signers?: ContractSigner[];
  documentName: string;
  sentAt?: string | null;
  deliveredAt?: string | null;
  viewedAt?: string | null;
  completedAt?: string | null;
  declinedAt?: string | null;
  voidedAt?: string | null;
  declineReason?: string;
  voidReason?: string;
  signedPdfUrl: string;
  updatedAt?: string;
  canSend: boolean;
  canRemind: boolean;
  canVoid: boolean;
  canDownload: boolean;
};

export type ContractSignatureResponse = {
  success: boolean;
  message: string;
  data: { signature: ContractSignature };
};

export type SendContractPayload = {
  signerName: string;
  signerEmail: string;
  message?: string;
  cc?: string[];
  companySigner?: { name: string; email: string };
};

const contractPath = (leadId: string) =>
  `/api/admin/leads/${encodeURIComponent(leadId)}/contract`;

export async function sendContractProvider(leadId: string, payload: SendContractPayload) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/send`,
    payload,
  );
  return response.data;
}

/** Open envelope: updates the signer and re-sends. Otherwise starts a new envelope. */
export async function resendContractProvider(leadId: string, payload: SendContractPayload) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/resend`,
    payload,
  );
  return response.data;
}

export async function remindContractProvider(leadId: string) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/remind`,
  );
  return response.data;
}

export async function voidContractProvider(leadId: string, reason: string) {
  const response = await apiClient.post<ContractSignatureResponse>(
    `${contractPath(leadId)}/void`,
    { reason },
  );
  return response.data;
}

export type LeadAgreementResponse = {
  success: boolean;
  message: string;
  data: LeadAgreementResponseData;
};

export async function getLeadAgreementProvider(leadId: string) {
  const response = await apiClient.get<LeadAgreementResponse>(
    `/api/admin/leads/${leadId}/agreement`,
  );

  return response.data;
}

/** Manual fallback: attach a signed agreement already uploaded to S3. */
export async function uploadLeadAgreementProvider(
  leadId: string,
  payload: { url: string; name: string },
) {
  const response = await apiClient.post<{ success: boolean; message: string }>(
    `/api/upload/leads/${encodeURIComponent(leadId)}/agreement`,
    payload,
  );
  return response.data;
}
