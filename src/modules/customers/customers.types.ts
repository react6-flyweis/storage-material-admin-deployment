import type { InstallAddress } from "@/types/address.types";
export type { InstallAddress } from "@/types/address.types";

export type AdminCustomerPhone = {
  number: string;
  countryCode: string;
};

export type AdminCustomer = {
  _id: string;
  customerId: string;
  customerName: string;
  /** Absent when the customer has no email. */
  email?: string;
  /** Absent when the customer has no phone. */
  phone?: AdminCustomerPhone;
  totalProjects: number;
  status: string;
  firstName?: string;
  lastName?: string;
  isActive?: boolean;
  source?: string;
  inquiryFor?: string;
  createdAt?: string;
  isReturning?: boolean;
  companyName?: string;
  jobTitle?: string;
  leadStatus?: string;
  priority?: string;
  notes?: string;
};

export type GetAdminCustomersData = {
  customers: AdminCustomer[];
  total: number;
  page: number;
  limit: number;
};

export type GetAdminCustomersResponse = {
  success: boolean;
  message: string;
  data: GetAdminCustomersData;
};

// Used for projects embedded in the customer detail response
export type AdminCustomerProject = {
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
  source?: string;
  quoteValue?: number;
  lifecycleStatus?: string;
  isQuoteReady?: boolean;
  isHandedToSales?: boolean;
  isRaisedToPO?: boolean;
  createdAt?: string;
  updatedAt?: string;
};

export type CustomerProjectBudgetCustomLine = {
  key?: string;
  label?: string;
  amount?: number;
  expenseCategories?: string[];
};

export type CustomerProjectBudget = {
  totalBudget?: number;
  customLines?: CustomerProjectBudgetCustomLine[];
  expectedProfit?: number;
  materialBudget?: number;
  logisticBudget?: number;
  productionBudget?: number;
  shipperBudget?: number;
  otherCost?: number;
  [key: string]: any;
};

// Type matching the real /api/admin/customers/{id}/projects response
export type CustomerProject = {
  _id: string;
  projectId?: string;
  jobId?: string;
  projectName?: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  numberOfBuildings?: number;
  location?: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  lifecycleStatus?: string;
  assignedSales?: { _id: string; name: string };
  quoteValue?: number;
  buildingType?: string;
  isTerminated?: boolean;
  budget?: CustomerProjectBudget | number | null;
  createdAt?: string;
  updatedAt?: string;
};

export type AdminCustomerInvoiceLineItem = {
  images?: string[];
  items?: string[];
  rate?: number;
  markup?: number;
  quantity?: number;
  tax?: number;
  total?: number;
  _id?: string;
};

export type AdminCustomerInvoice = {
  _id: string;
  leadId?: string;
  customerId?: string;
  quotationId?: string;
  createdBy?: string;
  invoiceNumber?: string;
  date?: string;
  paymentScheduleId?: string;
  daysToPay?: number;
  poNumber?: string;
  lineItems?: AdminCustomerInvoiceLineItem[];
  subtotal?: number;
  markupTotal?: number;
  discount?: number;
  depositAmount?: number;
  totalAmount?: number;
  status?: string;
  sentAt?: string;
  paidBy?: string;
  paidAt?: string;
  createdAt?: string;
  updatedAt?: string;
  __v?: number;
};

export type CustomerFinancials = {
  totalPaid?: number;
  pendingPayment?: number;
  totalInvoices?: number;
  revenueGenerated?: number;
  totalInvoiced?: number;
  totalQuotedValue?: number;
  overdueAmount?: number;
  [key: string]: any;
};

export type CustomerRevenue = {
  totalQuotedValue?: number;
  totalInvoiced?: number;
  totalReceived?: number;
  outstandingAmount?: number;
  overdue?: number;
  [key: string]: any;
};

export type CustomerKpis = {
  totalPaid?: number;
  pendingPayment?: number;
  totalInvoices?: number;
  revenueGenerated?: number;
  [key: string]: any;
};

export type GetAdminCustomerDetailData = {
  customer: AdminCustomer;
  financials?: CustomerFinancials;
  customerRevenue?: CustomerRevenue;
  kpis?: CustomerKpis;
  totalPaid?: number;
  pendingPayment?: number;
  totalPending?: number;
  totalInvoices?: number;
  revenueGenerated?: number;
  projects?: AdminCustomerProject[];
  invoices?: AdminCustomerInvoice[];
  [key: string]: any;
};

export type GetAdminCustomerDetailResponse = {
  success: boolean;
  message: string;
  data: GetAdminCustomerDetailData;
};

export type GetCustomerProjectsResponse = {
  success: boolean;
  message: string;
  data: {
    projects: CustomerProject[];
    total: number;
  };
};

export type GetCustomerInvoicesResponse = {
  success: boolean;
  message: string;
  data: {
    invoices: AdminCustomerInvoice[];
    total: number;
    page: number;
    limit: number;
  };
};

export type CustomerStatsData = {
  scope?: string;
  totalCustomers?: number;
  allCustomers?: number;
  activeCustomers?: number;
  totalProjects?: number;
  projectsInExecution?: number;
  projectsNotAssigned?: number;
  completedProjects?: number;
};

export type AdminCustomerLookupItem = {
  _id: string;
  customerId: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  email?: string | null;
  phone?: {
    countryCode?: string;
    number?: string;
  };
  isActive?: boolean;
  createdAt?: string;
  customerName: string;
};

export type GetAdminCustomerLookupResponse = {
  success: boolean;
  message: string;
  data: {
    customers: AdminCustomerLookupItem[];
    total: number;
  };
};

export type CustomerStatsResponse = {
  success: boolean;
  message: string;
  data: CustomerStatsData;
};

export type SalesEmployee = {
  _id: string;
  name: string;
  email: string;
  phone?: string;
  role?: string;
  isActive?: boolean;
  createdAt?: string;
  assignedLeadCount?: number;
};

export type GetSalesEmployeesData = {
  employees: SalesEmployee[];
  total: number;
};

export type GetSalesEmployeesResponse = {
  success: boolean;
  message: string;
  data: GetSalesEmployeesData;
};

export type CreateCustomerRequest = {
  firstName: string;
  email: string;
  phone: string;
  buildingType: string;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  projectName: string;
  countryCode: string;
  assignedSales: string;
  businessUnit?: string | null;
};

export type CreateCustomerResponse = {
  success: boolean;
  message: string;
  data: {
    customer: AdminCustomer;
  };
};

export type CreateBasicCustomerRequest = {
  firstName: string;
  email: string;
  phone: string;
  countryCode?: string;
};

export type CreateBasicCustomerResponse = {
  success: boolean;
  message: string;
  data: {
    customer: AdminCustomer;
  };
};

export type EditCustomerRequest = {
  firstName?: string;
  email?: string;
  phone?: string;
  countryCode?: string;
  isActive?: boolean;
};

export type EditCustomerResponse = {
  success: boolean;
  message: string;
  data: {
    customer: AdminCustomer & {
      phone?: {
        number?: string;
        countryCode?: string;
      };
    };
    financials?: {
      totalPaid: number;
      pendingPayment: number;
      totalInvoices: number;
      revenueGenerated: number;
    };
  };
};

export type CreateCustomerLeadRequest = {
  projectName: string;
  buildingType: string;
  businessUnit?: string | null;
  location: string;
  city?: string;
  state?: string;
  pincode?: string;
  installAddress?: InstallAddress;
  roofStyle: string;
  width: number;
  length: number;
  height: number;
  doors?: number;
  windows?: number;
  insulation?: number;
  quoteValue?: number;
  /** Optional. Non-empty values are written onto the customer; blank leaves it unchanged. */
  email?: string;
  phone?: string;
  countryCode?: string;
};

export type CreateCustomerLeadResponse = {
  success: boolean;
  message: string;
  data: unknown;
};

export type GetCustomersProjectsListResponse = {
  success: boolean;
  message: string;
  data: {
    projects: {
      leadId: string;
      projectName: string;
      jobId: string;
      businessUnit?: string | null;
      businessUnitLabel?: string;
      customerId: string;
      customerName: string;
      quoteValue: number;
      lifecycleStatus: string;
      poRaisedAt?: string;
    }[];
    total: number;
    page: number;
    limit: number;
    scope: string;
  };
};
