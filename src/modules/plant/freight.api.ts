import { apiClient } from "@/modules/auth/auth.api";
import type { DeliveryStaffContact, StaffReminder } from "./delivery-staff.api";

export interface FreightStatsData {
  totalLoads: number;
  requestedLoads: number;
  bidsPending: number;
  inTransit: number;
  delivered: number;
  totalSpent: number;
}

export interface FreightStatsResponse {
  success: boolean;
  message: string;
  data: FreightStatsData;
}

export interface FreightFilterCarrier {
  _id: string;
  carrierName: string;
}

export interface FreightFilterProject {
  _id: string;
  projectName: string;
  jobId?: string;
}

export interface FreightFilterCustomer {
  _id: string;
  name: string;
}

export interface FreightFiltersData {
  statuses?: string[];
  bidStatuses?: string[];
  deliveryStatuses?: string[];
  carriers?: FreightFilterCarrier[];
  projects?: FreightFilterProject[];
  customers?: FreightFilterCustomer[];
  materialTypes?: string[];
  siteLocations?: string[];
  note?: string;
}

export interface FreightFiltersResponse {
  success: boolean;
  message: string;
  data: FreightFiltersData;
}

export async function getFreightStats(): Promise<FreightStatsResponse> {
  const response = await apiClient.get<FreightStatsResponse>(
    "/api/admin/plant/deliveries/freight/stats"
  );
  return response.data;
}

export async function getFreightFilters(): Promise<FreightFiltersResponse> {
  const response = await apiClient.get<FreightFiltersResponse>(
    "/api/admin/plant/freight-loads/filters"
  );
  return response.data;
}

export interface FreightLoadProject {
  _id: string;
  jobId: string;
  projectName: string;
}

export interface FreightLoadCustomer {
  _id: string;
  name: string;
  email: string;
}

export interface FreightLoadShipperVendor {
  _id: string;
  vendorName: string;
  vendorCode: string;
}

export interface FreightLoadCarrier {
  _id: string;
  carrierName: string;
}

export interface FreightLoadDimensions {
  lengthFeet: number;
  widthFeet: number;
  heightFeet: number;
}

export interface FreightLoadSize {
  weight: number;
  dimensions: FreightLoadDimensions;
  packageCount: number;
}

export interface FreightLoadPoc {
  receivingPoc: string;
  pickupContactPhone: string;
}

export interface FreightLoad {
  _id: string;
  requestId: string;
  deliveryNumber: string;
  status: string;
  deliveryTime?: string;
  project: FreightLoadProject;
  customer?: FreightLoadCustomer;
  shipperVendor?: FreightLoadShipperVendor;
  carrier?: FreightLoadCarrier;
  description: string;
  pickupLocation: string;
  deliveryLocation: string;
  awardedBidAmount?: number;
  loadSize?: FreightLoadSize;
  poc?: FreightLoadPoc;
  equipment?: string[];
  pickupDate: string;
  deliveryDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface GetFreightLoadsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  projectId?: string;
  customerId?: string;
  carrierId?: string;
  fromDate?: string;
  toDate?: string;
}

export interface GetFreightLoadsResponse {
  success: boolean;
  message: string;
  data: {
    requests: FreightLoad[];
    total: number;
    page: number;
    limit: number;
  };
}

export async function getFreightLoads(
  params?: GetFreightLoadsParams
): Promise<GetFreightLoadsResponse> {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get<GetFreightLoadsResponse>(
    "/api/admin/plant/deliveries/freight",
    { params: queryParams }
  );
  return response.data;
}

export async function exportFreightLoads(
  params?: Omit<GetFreightLoadsParams, "page" | "limit">
): Promise<Blob> {
  const queryParams: Record<string, string | number> = {};
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get(
    "/api/admin/plant/freight-loads/export",
    {
      params: queryParams,
      responseType: "blob",
    }
  );
  return response.data;
}

export async function getFreightLoadsBidRows(
  params?: GetFreightLoadsParams
): Promise<GetFreightLoadsResponse> {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get<GetFreightLoadsResponse>(
    "/api/admin/plant/freight-loads",
    { params: queryParams }
  );
  return response.data;
}

// --- New Bids & Details API Types & Functions ---

export interface FreightBidItem {
  bidId: string;
  carrierId: string;
  carrierName: string;
  submittedAt: string | null;
  carrierNote: string;
  bidAmount: number;
  status: string;
  isLowest: boolean;
  resubmitCount: number;
  resubmitRequestedAt: string | null;
  requestedBidAmount: number | null;
  resubmitNote: string;
  plantNote: string;
  canRequestResubmit: boolean;
}

export interface GetDeliveryFreightBidsResponse {
  success: boolean;
  message: string;
  data: {
    requestId: string;
    projectName: string;
    status: string;
    stats: {
      totalBids: number;
      submittedBids: number;
      awardedBid: number;
      averageBid: number;
      potentialSavings: number;
    };
    bidRange: {
      lowestBid: {
        bidId: string;
        amount: number;
        carrierId: string;
        carrierName: string;
      };
      highestBid: {
        bidId: string;
        amount: number;
        carrierId: string;
        carrierName: string;
      };
    };
    sort: string;
    bids: FreightBidItem[];
  };
}

export interface DeliveryDetails {
  deliveryId: string;
  deliveryNumber: string;
  status: string;
  statusHistory: Array<{
    status: string;
    changedAt: string;
  }>;
  project: {
    leadId: string;
    projectName: string;
    jobId: string;
  };
  customer: {
    customerId: string;
    customerName: string;
  };
  formDetails?: {
    description: string;
    loadDescription: string;
    loadWeight: number;
    dimensions?: {
      lengthFeet: number;
      widthFeet: number;
      heightFeet: number;
    };
    materialType: string;
    packageCount: number;
    loadingEquipment: string[];
    bidDeadline: string;
    documentUrl: string;
    pickupLocation: string;
    pickupLocationData: {
      address: string;
      coordinates: {
        lat: number;
        lng: number;
      };
    };
    deliveryLocation: string;
    deliveryLocationData: {
      address: string;
      coordinates: {
        lat: number;
        lng: number;
      };
    };
    pickupDate: string;
    pickupTime: string;
    deliveryDate: string;
    deliveryTime: string;
    timings: string;
    timeWindowStart?: string;
    timeWindowEnd?: string;
    receivingPoc: string;
    pickupContactPhone: string;
    specialRequirements: string;
    additionalNotes: string;
  };
  deliverySchedule?: {
    deliveryDate: string;
    timeWindow: string;
    pickupAddress: string;
    dropoffAddress: string;
  };
  deliveryInformation?: {
    description: string;
    materialCategory: string;
    pickupDate: string;
  };
  shipperDetails?: {
    vendorId: string;
    vendorName: string;
    personName: string;
    number: string;
    email: string;
  } | null;
  vendorDetails?: {
    vendorId: string;
    vendorName: string;
    personName: string;
    number: string;
    email: string;
  } | null;
  shipperVendor?: {
    vendorName?: string;
    vendorCode?: string;
  } | null;
  deliveryCompanyDetails?: {
    carrierId: string;
    carrierName: string;
    personName: string;
    number: string;
    email: string;
  } | null;
  selectedBid?: {
    bidId: string;
    carrierId: string;
    carrierName: string;
    quotedAmount: number;
    currency: string;
    carrierNotes: string;
    submittedAt: string;
    selectedAt: string;
    status: string;
  } | null;
  internalOwner?: {
    userId: string;
    name: string;
    email: string;
    phone: string;
  } | null;
  siteCoordinationNotes?: string;
  equipmentRequirement?: string[];
  deliveryTypeAndSize?: {
    bundleCount: number;
    packageCount: number;
    totalWeight: number;
  };
  bundlePlan?: unknown;
  packingListPlan?: unknown;
  bundles?: unknown[];
  packingLists?: unknown[];
  receivingPocDetails?: {
    receivingPoc: string;
    pickupContactPhone: string;
  };
  projectManager?: DeliveryStaffContact | null;
  installer?: DeliveryStaffContact | null;
  staffReminder?: StaffReminder | null;
}

export interface GetDeliveryDetailResponse {
  success: boolean;
  message: string;
  data: {
    delivery: DeliveryDetails;
  };
}

export interface SelectFreightBidResponse {
  success: boolean;
  message: string;
  data: {
    deliveryId: string;
  };
}

export interface RequestFreightBidRevisionResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function getDeliveryFreightBids(
  deliveryId: string,
  sort: "low_to_high" | "high_to_low"
): Promise<GetDeliveryFreightBidsResponse> {
  const response = await apiClient.get<GetDeliveryFreightBidsResponse>(
    `/api/admin/plant/deliveries/${encodeURIComponent(deliveryId)}/bids`,
    { params: { sort } }
  );
  return response.data;
}

export async function getDeliveryDetail(
  deliveryId: string
): Promise<GetDeliveryDetailResponse> {
  const response = await apiClient.get<GetDeliveryDetailResponse>(
    `/api/admin/plant/deliveries/${encodeURIComponent(deliveryId)}/detail`
  );
  return response.data;
}

export interface ProjectDeliveryItem {
  requestId: string;
  deliveryId: string;
  projectName: string;
  description: string;
  pickupLocation: string;
  deliveryLocation: string;
  pickupDate: string;
  deliveryDate: string;
  carrier: string | null;
  averageBid: number | null;
  status: string;
  loadWeight: number;
  isSelected: boolean;
  hasSelectedCarrier: boolean;
}

export interface GetProjectDeliveryResponse {
  success?: boolean;
  message?: string;
  requests?: ProjectDeliveryItem[];
  total?: number;
  selectedDeliveryId?: string | null;
  data?: {
    requests: ProjectDeliveryItem[];
    total: number;
    selectedDeliveryId: string | null;
  };
}

export async function getProjectDelivery(
  projectId: string
): Promise<GetProjectDeliveryResponse> {
  const response = await apiClient.get<GetProjectDeliveryResponse>(
    `/api/admin/plant/deliveries/project/${encodeURIComponent(projectId)}`
  );
  return response.data;
}

export async function selectFreightBid(
  bidId: string
): Promise<SelectFreightBidResponse["data"]> {
  const response = await apiClient.post<SelectFreightBidResponse>(
    `/api/admin/plant/deliveries/bids/${encodeURIComponent(bidId)}/select`
  );
  return response.data.data;
}

export interface RevisionBody {
  note: string;
  bidAmount?: number;
}

export async function requestFreightBidRevision(
  bidId: string,
  body: RevisionBody
): Promise<RequestFreightBidRevisionResponse> {
  const response = await apiClient.post<RequestFreightBidRevisionResponse>(
    `/api/admin/plant/deliveries/bids/${encodeURIComponent(bidId)}/revision`,
    body
  );
  return response.data;
}

// --- Awarded Loads API Types & Functions ---

export interface AwardedStatsData {
  totalAwarded: number;
  inTransit: number;
  delivered: number;
  totalSpent: number;
}

export interface AwardedStatsResponse {
  success: boolean;
  message: string;
  data: AwardedStatsData;
}

export async function getAwardedStats(): Promise<AwardedStatsResponse> {
  const response = await apiClient.get<AwardedStatsResponse>(
    "/api/admin/plant/deliveries/awarded/stats"
  );
  return response.data;
}

export interface AwardedLoadProject {
  _id: string;
  jobId: string;
  projectName: string;
}

export interface AwardedLoadCarrier {
  _id: string;
  carrierName: string;
}

export interface AwardedLoadDimensions {
  lengthFeet: number | null;
  widthFeet: number | null;
  heightFeet: number | null;
}

export interface AwardedLoadSize {
  weight: number;
  dimensions?: AwardedLoadDimensions;
  packageCount?: number | null;
}

export interface AwardedLoadPoc {
  receivingPoc: string;
  pickupContactPhone: string;
}

export interface AwardedLoadCustomer {
  _id: string;
  name: string;
  email?: string;
}

export interface AwardedLoad {
  _id: string;
  requestId: string;
  deliveryNumber: string;
  status: string;
  deliveryTime?: string | null;
  project: AwardedLoadProject;
  customer?: AwardedLoadCustomer | FreightLoadCustomer | null | unknown;
  shipperVendor?: unknown;
  carrier?: AwardedLoadCarrier | null;
  description: string;
  pickupLocation: string;
  deliveryLocation: string;
  awardedBidAmount: number;
  loadSize?: AwardedLoadSize;
  poc?: AwardedLoadPoc;
  equipment?: string[];
  pickupDate: string | null;
  deliveryDate: string | null;
  createdAt: string;
  updatedAt: string;
  awardedCarrierId: string;
}

export interface GetAwardedLoadsParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  projectId?: string;
  customerId?: string;
  carrierId?: string;
  fromDate?: string;
  toDate?: string;
}

export interface GetAwardedLoadsResponse {
  success: boolean;
  message: string;
  data: {
    requests: AwardedLoad[];
    total: number;
    page: number;
    limit: number;
  };
}

export async function getAwardedLoads(
  params?: GetAwardedLoadsParams
): Promise<GetAwardedLoadsResponse> {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get<GetAwardedLoadsResponse>(
    "/api/admin/plant/deliveries/awarded",
    { params: queryParams }
  );
  return response.data;
}

export async function exportAwardedLoads(
  params?: Omit<GetAwardedLoadsParams, "page" | "limit">
): Promise<Blob> {
  const queryParams: Record<string, string | number> = {};
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get(
    "/api/admin/plant/awarded-loads/export",
    {
      params: queryParams,
      responseType: "blob",
    }
  );
  return response.data;
}

export async function getAwardedLoadsBidRows(
  params?: GetAwardedLoadsParams
): Promise<GetAwardedLoadsResponse> {
  const queryParams: Record<string, string | number> = {};
  if (params?.page) queryParams.page = params.page;
  if (params?.limit) queryParams.limit = params.limit;
  if (params?.search?.trim()) queryParams.search = params.search.trim();
  if (params?.status && params.status !== "all") queryParams.status = params.status;
  if (params?.projectId && params.projectId !== "all") queryParams.projectId = params.projectId;
  if (params?.customerId && params.customerId !== "all") queryParams.customerId = params.customerId;
  if (params?.carrierId && params.carrierId !== "all") queryParams.carrierId = params.carrierId;
  if (params?.fromDate?.trim()) queryParams.fromDate = params.fromDate.trim();
  if (params?.toDate?.trim()) queryParams.toDate = params.toDate.trim();

  const response = await apiClient.get<GetAwardedLoadsResponse>(
    "/api/admin/plant/awarded-loads",
    { params: queryParams }
  );
  return response.data;
}

export interface RescheduleDeliveryBody {
  date: string;
  timeWindowStart: string;
  timeWindowEnd: string;
  rescheduleReason: string;
  additionalNotes?: string;
}

export interface RescheduleDeliveryResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function rescheduleDelivery(
  deliveryId: string,
  body: RescheduleDeliveryBody
): Promise<RescheduleDeliveryResponse> {
  const response = await apiClient.post<RescheduleDeliveryResponse>(
    `/api/admin/plant/deliveries/${encodeURIComponent(deliveryId)}/reschedule`,
    body
  );
  return response.data;
}

export interface UpdateDeliveryDetailsBody {
  leadId?: string;
  description?: string;
  loadDescription?: string;
  weight?: number;
  dimensions?: {
    lengthFeet: number;
    widthFeet: number;
    heightFeet: number;
  };
  metalType?: string;
  packageCount?: number;
  loadingEquipment?: string[];
  bidDeadline?: string;
  documentUrl?: string;
  pickupLocation?: string;
  pickupLocationData?: {
    address: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  deliveryLocation?: string;
  deliveryLocationData?: {
    address: string;
    coordinates: {
      lat: number;
      lng: number;
    };
  };
  timings?: string;
  pickupDate?: string;
  pickupTime?: string;
  deliveryDate?: string;
  deliveryTime?: string;
  receivingPoc?: string;
  pickupContactPhone?: string;
  specialRequirements?: string;
  additionalNotes?: string;
  status?: string;
  selectedCarrierBidId?: string | null;
  projectManager?: DeliveryStaffContact;
  installer?: DeliveryStaffContact;
  staffReminder?: StaffReminder;
}

export interface UpdateDeliveryDetailsResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function updateDeliveryDetails(
  deliveryId: string,
  body: UpdateDeliveryDetailsBody
): Promise<UpdateDeliveryDetailsResponse> {
  const response = await apiClient.put<UpdateDeliveryDetailsResponse>(
    `/api/admin/plant/deliveries/${encodeURIComponent(deliveryId)}`,
    body
  );
  return response.data;
}

export interface CreatePlantDeliveryRequest {
  leadId?: string;
  description?: string;
  loadDescription?: string;
  weight?: number;
  dimensions?: {
    lengthFeet: number;
    widthFeet: number;
    heightFeet: number;
  };
  metalType?: string;
  packageCount?: number;
  loadingEquipment?: string[];
  bidDeadline?: string;
  documentUrl?: string;
  pickupLocation?: string;
  deliveryLocation?: string;
  pickupDate?: string;
  pickupTime?: string;
  deliveryDate?: string;
  deliveryTime?: string;
  receivingPoc?: string;
  pickupContactPhone?: string;
  specialRequirements?: string;
  additionalNotes?: string;
  projectManager?: DeliveryStaffContact;
  installer?: DeliveryStaffContact;
  staffReminder?: StaffReminder;
}

export interface CreatePlantDeliveryResponse {
  success: boolean;
  message: string;
  data: {
    _id: string;
    deliveryNumber: string;
  };
}

export async function createPlantDeliveryProvider(
  payload: CreatePlantDeliveryRequest
): Promise<CreatePlantDeliveryResponse> {
  const response = await apiClient.post<CreatePlantDeliveryResponse>(
    "/api/admin/plant/deliveries",
    payload
  );
  return response.data;
}

export interface SendFreightBidsRequest {
  deliveryId: string;
  carrierIds?: string[];
  bidDeadline?: string;
}

export interface SendFreightBidsResponse {
  success: boolean;
  message: string;
  data: unknown;
}

export async function sendFreightBidsProvider(
  payload: SendFreightBidsRequest
): Promise<SendFreightBidsResponse> {
  const { deliveryId, carrierIds, bidDeadline } = payload;
  const response = await apiClient.post<SendFreightBidsResponse>(
    `/api/admin/plant/deliveries/${encodeURIComponent(deliveryId)}/send-bids`,
    {
      carrierIds,
      ...(bidDeadline ? { bidDeadline } : {}),
    }
  );
  return response.data;
}





