import axios from "axios";
import { apiClient } from "@/modules/auth/auth.api";
import { useAuthStore } from "@/modules/auth/auth.store";
export * from "./customer-documents.types";
import type {
  CreateCustomerDocumentPayload,
  CreateCustomerDocumentResponse,
  DeleteCustomerDocumentResponse,
  GetCustomerDocumentsResponse,
} from "./customer-documents.types";
import type {
  GetAdminCustomersResponse,
  GetAdminCustomerLookupResponse,
  GetAdminCustomerDetailResponse,
  GetCustomerProjectsResponse,
  CustomerStatsResponse,
  GetSalesEmployeesResponse,
  CreateCustomerRequest,
  CreateCustomerResponse,
  EditCustomerRequest,
  EditCustomerResponse,
  CreateCustomerLeadRequest,
  CreateCustomerLeadResponse,
  GetCustomerInvoicesResponse,
  GetCustomersProjectsListResponse,
  CreateBasicCustomerRequest,
  CreateBasicCustomerResponse,
} from "./customers.types";

export async function getAdminCustomersProvider(
  page = 1, 
  limit = 20, 
  filters?: {
    isActive?: boolean;
    startDate?: string;
    endDate?: string;
    status?: string;
    search?: string;
  }
) {
  const params: Record<string, string | number> = { 
    page, 
    limit 
  };

  if (filters?.isActive !== undefined) {
    params.isActive = filters.isActive.toString();
  }

  if (filters?.startDate) {
    params.startDate = filters.startDate;
  }

  if (filters?.endDate) {
    params.endDate = filters.endDate;
  }

  if (filters?.status && filters.status !== "all") {
    params.status = filters.status;
  }

  if (filters?.search) {
    params.search = filters.search;
  }

  const response = await apiClient.get<GetAdminCustomersResponse>(
    "/api/admin/customers",
    { params }
  );

  return response.data;
}

export async function getAdminCustomerLookupProvider(
  search?: string,
  limit = 20,
) {
  const params: Record<string, string | number> = { limit };
  if (search && search.trim()) {
    params.search = search.trim();
  }

  const response = await apiClient.get<GetAdminCustomerLookupResponse>(
    "/api/admin/customers/lookup",
    { params },
  );

  return response.data;
}

export async function getAdminCustomerDetailProvider(customerId: string) {
  const role = useAuthStore.getState().role?.toLowerCase();
  const primaryEndpoint =
    role === "sales"
      ? `/api/sales/customers/${customerId}`
      : `/api/admin/customers/${customerId}`;

  try {
    const response = await apiClient.get<GetAdminCustomerDetailResponse>(primaryEndpoint);
    return response.data;
  } catch (error: any) {
    if (error?.response?.status === 404 || error?.response?.status === 403) {
      const fallbackEndpoint =
        role === "sales"
          ? `/api/admin/customers/${customerId}`
          : `/api/sales/customers/${customerId}`;
      const response = await apiClient.get<GetAdminCustomerDetailResponse>(fallbackEndpoint);
      return response.data;
    }
    throw error;
  }
}

export async function getCustomerProjectsProvider(
  customerId: string,
  page = 1,
  limit = 20,
  businessUnit?: string
) {
  const params: { page: number; limit: number; businessUnit?: string } = { page, limit };
  if (businessUnit && businessUnit !== "all") {
    params.businessUnit = businessUnit;
  }
  const role = useAuthStore.getState().role?.toLowerCase();
  const primaryEndpoint =
    role === "sales"
      ? `/api/sales/customers/${customerId}/projects`
      : `/api/admin/customers/${customerId}/projects`;

  try {
    const response = await apiClient.get<GetCustomerProjectsResponse>(
      primaryEndpoint,
      { params }
    );
    return response.data;
  } catch (error: any) {
    if (error?.response?.status === 404 || error?.response?.status === 403) {
      const fallbackEndpoint =
        role === "sales"
          ? `/api/admin/customers/${customerId}/projects`
          : `/api/sales/customers/${customerId}/projects`;
      const response = await apiClient.get<GetCustomerProjectsResponse>(
        fallbackEndpoint,
        { params }
      );
      return response.data;
    }
    throw error;
  }
}

export async function getCustomerInvoicesProvider(customerId: string, page = 1, limit = 10) {
  const response = await apiClient.get<GetCustomerInvoicesResponse>(
    `/api/admin/customers/${customerId}/invoices`,
    { params: { page, limit } }
  );

  return response.data;
}

export async function getCustomerProjectInvoicesProvider(customerId: string, projectId: string, page = 1, limit = 10) {
  const response = await apiClient.get<GetCustomerInvoicesResponse>(
    `/api/admin/customers/${customerId}/projects/${projectId}/invoices`,
    { params: { page, limit } }
  );

  return response.data;
}

export async function getCustomerStatsProvider(startDate?: string, endDate?: string) {
  const params: Record<string, string> = {};
  if (startDate) params.startDate = startDate;
  if (endDate) params.endDate = endDate;

  const response = await apiClient.get<CustomerStatsResponse>(
    "/api/admin/customers/stats",
    { params },
  );

  return response.data;
}

export async function getSalesEmployeesProvider(filters?: {
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
  search?: string;
}) {
  const params: Record<string, string> = {
    role: "sales"
  };

  if (filters?.isActive !== undefined) {
    params.isActive = filters.isActive.toString();
  }

  if (filters?.startDate) {
    params.startDate = filters.startDate;
  }

  if (filters?.endDate) {
    params.endDate = filters.endDate;
  }

  if (filters?.search) {
    params.search = filters.search;
  }

  const response = await apiClient.get<GetSalesEmployeesResponse>(
    "/api/admin/employees",
    { params }
  );

  return response.data;
}

export async function createCustomerProvider(customerData: CreateCustomerRequest) {
  const response = await apiClient.post<CreateCustomerResponse>(
    "/api/admin/customers",
    customerData,
  );

  return response.data;
}

export async function createBasicCustomerProvider(customerData: CreateBasicCustomerRequest) {
  const response = await apiClient.post<CreateBasicCustomerResponse>(
    "/api/admin/customers/basic",
    customerData,
  );

  return response.data;
}

export async function updateCustomerProvider(customerId: string, customerData: EditCustomerRequest) {
  const response = await apiClient.put<EditCustomerResponse>(
    `/api/admin/customers/${customerId}`,
    customerData,
  );

  return response.data;
}

export async function createCustomerLeadProvider(customerId: string, leadData: CreateCustomerLeadRequest) {
  const response = await apiClient.post<CreateCustomerLeadResponse>(
    `/api/admin/customers/${customerId}/projects`,
    leadData,
  );

  return response.data;
}

export async function deactivateCustomerProvider(customerId: string) {
  const response = await apiClient.patch(
    `/api/admin/customers/${customerId}/deactivate`
  );
  return response.data;
}

export async function getCustomersProjectsListProvider(scope: string, page = 1, limit = 20, search?: string) {
  const params: Record<string, string | number> = { scope, page, limit };
  if (search) params.search = search;
  
  const response = await apiClient.get<GetCustomersProjectsListResponse>(
    "/api/admin/customers/projects",
    { params }
  );
  return response.data;
}

// 1. GET Customer Documents (Admin)
export async function getAdminCustomerDocumentsProvider(customerId: string) {
  const response = await apiClient.get<GetCustomerDocumentsResponse>(
    `/api/admin/customers/${customerId}/documents`,
  );
  return response.data;
}

// 2. Register Document on Customer Record (Admin)
export async function createAdminCustomerDocumentProvider(
  customerId: string,
  payload: CreateCustomerDocumentPayload,
) {
  const response = await apiClient.post<CreateCustomerDocumentResponse>(
    `/api/admin/customers/${customerId}/documents`,
    payload,
  );
  return response.data;
}

// 3. Delete Document from Customer Record (Admin)
export async function deleteAdminCustomerDocumentProvider(
  customerId: string,
  docId: string,
) {
  const response = await apiClient.delete<DeleteCustomerDocumentResponse>(
    `/api/admin/customers/${customerId}/documents/${docId}`,
  );
  return response.data;
}

// 4. Presigned S3 Upload Helper
export async function uploadCustomerDocumentToS3(
  file: File,
  onProgress?: (percent: number) => void,
): Promise<{ fileUrl: string; key: string }> {
  const contentType = file.type || "application/octet-stream";

  // Step A: Presigned URL
  const presignResponse = await apiClient.post<{
    success?: boolean;
    message?: string;
    data?: {
      uploadUrl: string;
      fileUrl: string;
      key: string;
    };
    uploadUrl?: string;
    fileUrl?: string;
    key?: string;
  }>("/api/upload/presigned-url", {
    fileName: file.name,
    fileType: contentType,
    folder: "documents",
  });

  const resData = presignResponse.data;
  const payload = resData?.data ?? resData;
  const uploadUrl = payload?.uploadUrl;
  const fileUrl = payload?.fileUrl;
  const key = payload?.key || "";

  if (!uploadUrl || !fileUrl) {
    throw new Error(
      presignResponse.data?.message || "Failed to retrieve upload URL from server.",
    );
  }

  // Step B: S3 PUT without Staff JWT Authorization header
  await axios.put(uploadUrl, file, {
    headers: {
      "Content-Type": contentType,
    },
    onUploadProgress: (progressEvent) => {
      if (progressEvent.total && onProgress) {
        const percent = Math.round(
          (progressEvent.loaded * 100) / progressEvent.total,
        );
        onProgress(percent);
      }
    },
  });

  return { fileUrl, key };
}

