import { useState } from "react";
import { useParams, useNavigate } from "react-router";
import { useAppBack } from "@/modules/navigation";
import { toast } from "sonner";
import {
  useGetProjectInvoiceStatsQuery,
  useGetAdminProjectInvoicesQuery,
  useMarkInvoicePaidMutation,
} from "@/modules/invoices/invoices.hooks";
import { useQueryClient } from "@tanstack/react-query";
import { useLeadDetailQuery } from "@/modules/leads/leads.hooks";
import {
  ArrowLeft,
  Search,
  Filter,
  AlertTriangle,
  DollarSign,
  CheckCircle2,
  Eye,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import Pagination from "@/components/Pagination";
import { Card } from "@/components/ui/card";
import StatCard from "@/components/ui/stat-card";
import InvoiceStatusBadge from "@/components/invoices/invoice-status-badge";
import { Skeleton } from "@/components/ui/skeleton";
import { getApiErrorMessage } from "@/lib/api-error";

export default function ProjectInvoicesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { id, projectId } = useParams<{ id: string; projectId: string }>();
  // Use projectId if available, otherwise fallback to id (for backwards compatibility if needed)
  const leadId = projectId || id || "";

  const { data: leadData, isLoading: isLeadLoading } =
    useLeadDetailQuery(leadId);
  const customerId = leadData?.data?.lead?.customerId || "";
  const defaultFallback = customerId && leadId ? `/customers/${customerId}/project-details/${leadId}` : "/customers";
  const { goBack } = useAppBack(defaultFallback);

  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  const { data: statsData, isLoading: isStatsLoading } =
    useGetProjectInvoiceStatsQuery(customerId, leadId);
  const stats = statsData?.data || {};

  const { data: invoicesResponse, isLoading: isInvoicesLoading } =
    useGetAdminProjectInvoicesQuery(customerId, leadId, {
      page: currentPage,
      limit: rowsPerPage,
      search: searchQuery.trim() || undefined,
    });
  const invoicesData = invoicesResponse?.data?.payments || [];
  const totalItems = invoicesResponse?.data?.total || 0;

  const isLoading = isLeadLoading || isStatsLoading || isInvoicesLoading;

  const markAsPaidMutation = useMarkInvoicePaidMutation();

  const handleMarkAsPaid = async (invoiceId: string) => {
    if (!invoiceId) return;
    try {
      await markAsPaidMutation.mutateAsync(invoiceId);
      toast.success("Invoice marked as paid successfully!");
      // Invalidate queries to refresh the list and stats
      queryClient.invalidateQueries({
        queryKey: ["adminProjectInvoices", customerId, leadId],
      });
      queryClient.invalidateQueries({
        queryKey: ["projectInvoiceStats", customerId, leadId],
      });
    } catch (error) {
      const errorMessage = getApiErrorMessage(
        error,
        "Failed to mark invoice as paid",
      );
      toast.error(errorMessage);
    }
  };

  const calculatedTotalAmount =
    (stats.totalPaymentsReceived || 0) + (stats.pendingAmount || 0);

  const dynamicInvoiceStats = [
    {
      title: "Total Amount",
      value: `$${calculatedTotalAmount.toLocaleString()}`,
      bg: "bg-[#1D51A4]",
      icon: CheckCircle2,
      iconColor: "text-[#1D51A4]",
    },
    {
      title: "Paid Amount",
      value: `$${(stats.totalPaymentsReceived || 0).toLocaleString()}`,
      bg: "bg-[#22C55E]",
      icon: CheckCircle2,
      iconColor: "text-[#22C55E]",
    },
    {
      title: "Pending Amount",
      value: `$${(stats.pendingAmount || 0).toLocaleString()}`,
      bg: "bg-[#EAB308]",
      icon: DollarSign,
      iconColor: "text-[#EAB308]",
    },
    {
      title: "Overdue Amount",
      value: `$${(stats.overdueAmount || 0).toLocaleString()}`,
      bg: "bg-[#FB923C]",
      icon: AlertTriangle,
      iconColor: "text-[#FB923C]",
    },
  ];

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="default"
          onClick={() => goBack()}
          className="px-4 bg-[#3B82F6] hover:bg-[#2563EB] text-white"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back
        </Button>
        <h1 className="text-3xl font-bold text-[#1E293B] flex items-center gap-2">
          {isLeadLoading ? (
            <>
              Project <Skeleton className="h-8 w-48 rounded inline-block" />{" "}
              Invoices
            </>
          ) : (
            `Project ${leadData?.data?.lead?.projectName ? `- ${leadData.data.lead.projectName}` : ""} Invoices`
          )}
        </h1>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {dynamicInvoiceStats.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            color={stat.bg}
            icon={<stat.icon className={`h-5 w-5 ${stat.iconColor}`} />}
            valueClassName="text-3xl font-semibold"
            loading={isStatsLoading || isLeadLoading}
          />
        ))}
      </div>

      {/* Filters */}
      <div className="flex gap-4 items-center">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            className="pl-9 bg-white border-slate-200"
          />
        </div>
        <Button
          variant="outline"
          className="bg-white border-slate-200 text-slate-700"
        >
          <Filter className="h-4 w-4 mr-2" />
          Filter
        </Button>
      </div>

      {/* Table Section */}
      <Card className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="bg-[#F8FAFC] hover:bg-[#F8FAFC]">
              <TableHead className="w-12 text-center py-4">
                <Checkbox className="border-slate-300" />
              </TableHead>
              <TableHead className="font-semibold text-slate-800">
                Invoice
              </TableHead>
              <TableHead className="font-semibold text-slate-800">
                Amount
              </TableHead>
              <TableHead className="font-semibold text-slate-800">
                <div className="flex items-center gap-1">
                  Sent Date
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-slate-400"
                  >
                    <path d="m3 16 4 4 4-4" />
                    <path d="M7 20V4" />
                    <path d="m21 8-4-4-4 4" />
                    <path d="M17 4v16" />
                  </svg>
                </div>
              </TableHead>
              <TableHead className="font-semibold text-slate-800">
                <div className="flex items-center gap-1">
                  Items
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-slate-400"
                  >
                    <path d="m3 16 4 4 4-4" />
                    <path d="M7 20V4" />
                    <path d="m21 8-4-4-4 4" />
                    <path d="M17 4v16" />
                  </svg>
                </div>
              </TableHead>
              <TableHead className="font-semibold text-slate-800">
                Status
              </TableHead>
              <TableHead className="font-semibold text-slate-800 text-right pr-6">
                Action
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, index) => (
                <TableRow key={index} className="hover:bg-slate-50/50">
                  <TableCell className="text-center py-4">
                    <Skeleton className="h-4 w-4 mx-auto rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-28 rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-20 rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-24 rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-4 w-12 rounded" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </TableCell>
                  <TableCell className="py-4">
                    <Skeleton className="h-8 w-28 rounded-md" />
                  </TableCell>
                </TableRow>
              ))
            ) : invoicesData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={7}
                  className="h-32 text-center text-slate-500"
                >
                  No invoices found.
                </TableCell>
              </TableRow>
            ) : (
              invoicesData.map((invoice, index: number) => {
                const status =
                  invoice.invoiceStatus === "paid"
                    ? "Paid"
                    : invoice.invoiceStatus === "overdue"
                      ? "Overdue"
                      : invoice.invoiceStatus === "draft"
                        ? "Draft"
                        : "Pending";
                const targetInvoiceId = invoice.invoice?._id || invoice.invoice?.id || invoice.invoiceId;
                return (
                  <TableRow key={index} className="hover:bg-slate-50/50">
                    <TableCell className="text-center py-4">
                      <Checkbox className="border-slate-300" />
                    </TableCell>
                    <TableCell className="font-medium text-slate-700">
                      {invoice.invoiceNumber ||
                        invoice.invoiceId ||
                        `INV-${index}`}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      ${(invoice.amount || 0).toLocaleString()}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {invoice.date
                        ? new Date(invoice.date).toLocaleDateString()
                        : "N/A"}
                    </TableCell>
                    <TableCell className="text-slate-600">
                      {invoice.invoice?.lineItems?.length || 1}
                    </TableCell>
                    <TableCell>
                      <InvoiceStatusBadge
                        invoiceStatus={
                          invoice.invoiceStatus || invoice.invoice?.invoiceStatus
                        }
                        workflowStatus={invoice.invoice?.workflowStatus}
                        approvalStatus={invoice.invoice?.approval?.status}
                        financialStatus={
                          invoice.invoiceStatus || invoice.status
                        }
                        sendMethod={invoice.invoice?.sendMethod}
                      />
                    </TableCell>
                    <TableCell className="text-right pr-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-8 px-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 flex items-center gap-1.5"
                          title="View Invoice"
                          onClick={() => {
                            if (targetInvoiceId) {
                              navigate(`/invoice/${targetInvoiceId}`);
                            }
                          }}
                        >
                          <Eye className="w-4 h-4" />
                          <span>View</span>
                        </Button>
                        {status === "Pending" && (
                          <Button
                            size="sm"
                            className="bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-md px-3 h-8 text-xs"
                            onClick={() => handleMarkAsPaid(invoice.invoiceId)}
                            disabled={markAsPaidMutation.isPending}
                          >
                            {markAsPaidMutation.isPending
                              ? "Marking..."
                              : "Mark as Paid"}
                          </Button>
                        )}
                        {status === "Overdue" && (
                          <Button
                            size="sm"
                            className="bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-md px-3 h-8 text-xs"
                          >
                            Follow up
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </Card>
      <div className="flex items-center justify-between  bg-white">
        <Pagination
          totalItems={totalItems}
          currentPage={currentPage}
          onPageChange={setCurrentPage}
          onRowsPerPageChange={(rows) => {
            setRowsPerPage(rows);
            setCurrentPage(1);
          }}
          rowsPerPage={rowsPerPage}
          rowsPerPageOptions={[10, 20, 50]}
        />
      </div>
    </div>
  );
}
