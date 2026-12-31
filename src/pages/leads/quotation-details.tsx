import { useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router";
import { useAppBack } from "@/modules/navigation";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  FileText,
  Send,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Clock,
  Download,
  Loader2,
  RefreshCw,
  MessageSquare,
  History,
  Receipt,
} from "lucide-react";
import {
  useQuotationQuery,
  useDownloadQuotationPdfMutation,
  useQuotationHtmlPreviewQuery,
  useUpdateQuotationBrandMutation,
} from "@/modules/quotations/quotations.hooks";
import { getApiErrorMessage } from "@/lib/api-error";
import { toast } from "sonner";
import ApproveQuotationDialog from "@/components/leads/approve-quotation-dialog";
import RejectQuotationDialog from "@/components/leads/reject-quotation-dialog";
import SendQuotationDialog from "@/components/leads/send-quotation-dialog";
import SubmitQuotationApprovalDialog from "@/components/leads/submit-quotation-approval-dialog";
import QuotationStatusBadge from "@/components/quotations/quotation-status-badge";
import { useLeadDetailQuery } from "@/modules/leads/leads.hooks";
import { ApprovalHistoryTimeline } from "@/components/timeline/approval-history-timeline";
import {
  getQuotationSalesSubmission,
  formatDate,
  resolveQuotationLifecycle,
} from "@/modules/quotations/quotations.utils";

export default function QuotationDetailsPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { goBack } = useAppBack("/leads");
  const { id } = useParams<{ id: string }>();

  const { data, isLoading, isError, refetch } = useQuotationQuery(id);
  const {
    data: htmlPreviewData,
    isLoading: isHtmlLoading,
    isError: isHtmlError,
    refetch: refetchHtmlPreview,
  } = useQuotationHtmlPreviewQuery(id);

  const downloadPdfMutation = useDownloadQuotationPdfMutation();
  const updateBrandMutation = useUpdateQuotationBrandMutation();

  const [isApproveOpen, setIsApproveOpen] = useState(false);
  const [isRejectOpen, setIsRejectOpen] = useState(false);
  const [isSendOpen, setIsSendOpen] = useState(false);
  const [isSubmitOpen, setIsSubmitOpen] = useState(false);

  const q = data?.data?.quotation;
  const leadIdStr = typeof q?.leadId === "object" ? q?.leadId?._id : q?.leadId;
  const { data: leadDetailData } = useLeadDetailQuery(leadIdStr || "");
  const customerEmail =
    q?.sentTo ||
    q?.customerEmail ||
    q?.defaultToEmail ||
    (typeof q?.customerId === "object" ? q?.customerId?.email : undefined) ||
    leadDetailData?.data?.customer?.email ||
    "";

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (isError || !q) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 text-lg">
          Quotation not found or failed to load.
        </p>
        <Button
          variant="outline"
          className="mt-4"
          onClick={() => goBack("/leads")}
        >
          Go Back
        </Button>
      </div>
    );
  }

  const lifecycle = resolveQuotationLifecycle(q);
  const effectiveStatus = lifecycle.lifecycleStatus;
  const isApproved = lifecycle.isApproved;
  const isPending = lifecycle.isPendingApproval;
  const isAdminRejected = lifecycle.isAdminRejected;
  const isCustomerRejected = lifecycle.isCustomerRejected;
  const isCustomerAccepted = lifecycle.isCustomerAccepted;
  const isSent = lifecycle.isSent;
  const canSend = (isApproved || isSent) && !isCustomerRejected;

  const salesSubmission = getQuotationSalesSubmission(q);

  const handleDownloadPdf = async () => {
    if (!id) return;
    try {
      const blob = await downloadPdfMutation.mutateAsync(id);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute(
        "download",
        `Quotation-${q.quoteNumber || id}-v${q.versionNumber || 1}.pdf`
      );
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      toast.success("PDF downloaded successfully!");
    } catch {
      toast.error("Failed to download PDF document.");
    }
  };

  const currentBrand: "SBD" | "SM" = q?.companyBrand === "SM" ? "SM" : "SBD";
  const isAcceptedQuotation =
    q?.workflowStatus === "accepted" || lifecycle.isAccepted;

  const handleBrandChange = async (nextBrand: "SBD" | "SM") => {
    if (
      !q?._id ||
      currentBrand === nextBrand ||
      isAcceptedQuotation ||
      updateBrandMutation.isPending
    ) {
      return;
    }

    try {
      const res = await updateBrandMutation.mutateAsync({
        quotationId: q._id,
        companyBrand: nextBrand,
      });
      toast.success(
        res?.message ||
          `Switched quotation to ${
            nextBrand === "SM" ? "Storage Materials" : "Steel Building Depot"
          }`,
      );
      await refetch();
      await refetchHtmlPreview();
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update company brand"));
    }
  };

  const scrollToTimeline = () => {
    const el = document.getElementById("approval-timeline");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-6 ">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            size="sm"
            variant="outline"
            className="bg-white hover:bg-gray-50 border-gray-200 text-gray-600 h-9 px-4 text-sm font-normal rounded-md flex items-center gap-2 shrink-0"
            onClick={() => goBack()}
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="text-lg font-bold text-gray-900 tracking-tight">
              Quotation #{q.quoteNumber}
            </h1>
            <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
              v{q.versionNumber}
            </span>
            <QuotationStatusBadge
              workflowStatus={q.workflowStatus}
              sendMethod={q.sendMethod}
              showSendMethod
            />
          </div>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {/* Send for Approval (when draft, admin_rejected, or client_rejected) */}
          {(lifecycle.isDraft || lifecycle.isAdminRejected || lifecycle.isClientRejected) && (
            <Button
              className="bg-[#1D51A4] hover:bg-[#174287] text-white h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5 shadow-sm"
              onClick={() => setIsSubmitOpen(true)}
            >
              <Send className="h-4 w-4" />
              Send for Approval
            </Button>
          )}

          {/* Admin Approve & Reject Actions */}
          {isPending && (
            <>
              <Button
                className="bg-[#16a34a] hover:bg-green-700 text-white h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5"
                onClick={() => setIsApproveOpen(true)}
              >
                <CheckCircle2 className="h-4 w-4" />
                Approve Quote
              </Button>
              <Button
                variant="outline"
                className="border-red-200 text-red-600 hover:bg-red-50 h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5"
                onClick={() => setIsRejectOpen(true)}
              >
                <XCircle className="h-4 w-4" />
                Reject Quote
              </Button>
            </>
          )}

          {/* Send to Customer (available once approved) */}
          {lifecycle.isApproved && (
            <Button
              className="bg-[#1D51A4] hover:bg-[#174287] text-white h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5 shadow-sm cursor-pointer"
              onClick={() => setIsSendOpen(true)}
            >
              <Send className="h-4 w-4" />
              Send to customer
            </Button>
          )}

          {/* Resend to Customer (when already sent) */}
          {lifecycle.isSent && (
            <Button
              variant="outline"
              className="bg-white hover:bg-gray-50 border-gray-300 text-gray-700 h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5 shadow-sm cursor-pointer"
              onClick={() => setIsSendOpen(true)}
            >
              <Send className="h-4 w-4" />
              Resend Quote
            </Button>
          )}

          {/* Next steps / Invoicing */}
          <Button
            size="sm"
            variant={lifecycle.isAccepted ? "default" : "outline"}
            className={
              lifecycle.isAccepted
                ? "bg-emerald-600 hover:bg-emerald-700 text-white h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5 shadow-sm cursor-pointer"
                : "bg-white hover:bg-blue-50 border-blue-200 text-blue-700 h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5 shadow-sm cursor-pointer"
            }
            onClick={() => {
              navigate(
                `/invoice?type=quotation${leadIdStr ? `&leadId=${leadIdStr}` : ""}`,
                { state: { from: location.pathname + location.search } },
              );
            }}
            title={lifecycle.isAccepted ? "Customer accepted - proceed with invoicing" : "Create Invoice from Quotation"}
          >
            <Receipt className="h-4 w-4" />
            {lifecycle.isAccepted ? "Next steps: Create Invoice" : "Create Invoice"}
          </Button>

          {/* Brand Toggle: Steel Building Depot | Storage Materials */}
          <div
            className="inline-flex items-center rounded-md border border-gray-200 bg-gray-100 p-0.5"
            title={
              isAcceptedQuotation
                ? "This quotation was accepted by the customer; its company can no longer be changed"
                : "Switch quotation company brand"
            }
          >
            {(
              [
                { value: "SBD", label: "Steel Building Depot" },
                { value: "SM", label: "Storage Materials" },
              ] as const
            ).map((option) => {
              const isActive = currentBrand === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  disabled={isAcceptedQuotation || updateBrandMutation.isPending}
                  onClick={() => handleBrandChange(option.value)}
                  className={`px-3 py-1.5 rounded text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                    isActive
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>

          {/* Download PDF button */}
          <Button
            size="sm"
            variant="outline"
            className="bg-white hover:bg-gray-50 border-gray-300 text-gray-700 h-9 px-4 text-xs font-medium rounded-md flex items-center gap-1.5"
            onClick={handleDownloadPdf}
            disabled={downloadPdfMutation.isPending}
            title="Download PDF"
          >
            {downloadPdfMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Download className="h-4 w-4 text-gray-600" />
            )}
            <span>{downloadPdfMutation.isPending ? "Downloading..." : "Download PDF"}</span>
          </Button>

          {/* Timeline Jump button */}
          <Button
            size="sm"
            variant="outline"
            className="bg-white hover:bg-gray-50 border-gray-300 text-gray-700 h-9 px-3.5 text-xs font-medium rounded-md flex items-center gap-1.5"
            onClick={scrollToTimeline}
            title="View Workflow & Approval Timeline"
          >
            <History className="h-4 w-4 text-gray-500" />
            <span>Timeline</span>
          </Button>
        </div>
      </div>

      {/* Status Banner */}
      {isPending && (
        <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-5 flex items-start gap-4">
          <Clock className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-amber-900 text-sm">
                Pending Admin Approval
              </h4>
              {salesSubmission.submittedAt && (
                <span className="text-xs text-amber-700 font-medium">
                  Submitted {formatDate(salesSubmission.submittedAt)}
                </span>
              )}
            </div>
            <p className="text-xs text-amber-700">
              This quotation is waiting for administrative review. You can review the preview below and approve or reject it.
            </p>

            {/* Approval Message Sent by Sales */}
            {salesSubmission.message && (
              <div className="mt-3.5 p-3.5 bg-white rounded-lg border border-amber-300 shadow-2xs">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-amber-700" />
                    Approval Message Sent by Sales
                  </span>
                  {salesSubmission.authorName && (
                    <span className="text-[11px] text-amber-800 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                      By {salesSubmission.authorName}
                    </span>
                  )}
                </div>
                <p className="text-xs text-amber-900 leading-relaxed whitespace-pre-wrap pl-3.5 border-l-2 border-amber-400 italic">
                  "{salesSubmission.message}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {isApproved && (
        <div className="bg-emerald-50/80 border border-emerald-200 rounded-xl p-5 flex items-start gap-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-emerald-900 text-sm">
                Quotation Approved
              </h4>
              {q.approval?.reviewedAt && (
                <span className="text-xs text-emerald-700 font-medium">
                  Approved {formatDate(q.approval.reviewedAt)}
                </span>
              )}
            </div>
            <p className="text-xs text-emerald-700">
              This quotation has been approved and is ready to be sent to the customer.
            </p>
            {salesSubmission.message && (
              <div className="mt-3 p-3 bg-white/95 rounded-lg border border-emerald-200 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-950 mb-1">
                  <MessageSquare className="h-3.5 w-3.5 text-emerald-700" />
                  Approval Request Message from Sales:
                  {salesSubmission.authorName && (
                    <span className="font-normal text-emerald-700">({salesSubmission.authorName})</span>
                  )}
                </div>
                <p className="text-emerald-800 italic whitespace-pre-wrap pl-3 border-l-2 border-emerald-400">
                  "{salesSubmission.message}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customer Declined Banner */}
      {isCustomerRejected && (
        <div className="bg-rose-50/80 border border-rose-200 rounded-xl p-5 flex items-start gap-4">
          <XCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="space-y-2 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold text-rose-950 text-sm">
                Quotation Declined by Customer
              </h4>
              {lifecycle.customerDecisionAt && (
                <span className="text-xs text-rose-700 font-medium">
                  Declined {formatDate(lifecycle.customerDecisionAt)}
                </span>
              )}
            </div>
            <p className="text-xs text-rose-700">
              The customer declined this quotation in the portal.
            </p>

            {/* Reason / Feedback Box */}
            <div className="mt-2.5 p-3.5 bg-white rounded-lg border border-rose-200">
              <div className="flex items-center gap-1.5 mb-1.5 text-xs font-semibold text-rose-950">
                <MessageSquare className="h-3.5 w-3.5 text-rose-600" />
                Reason / Feedback
              </div>
              {lifecycle.clientNotes ? (
                <p className="text-xs text-rose-900 italic whitespace-pre-wrap pl-3 border-l-2 border-rose-400">
                  "{lifecycle.clientNotes}"
                </p>
              ) : (
                <p className="text-xs text-rose-500 italic pl-3 border-l-2 border-rose-200">
                  No specific reason or feedback was provided by customer.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Internal Admin Rejection Banner */}
      {isAdminRejected && (
        <div className="bg-red-50/80 border border-red-200 rounded-xl p-5 flex items-start gap-4">
          <AlertTriangle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h4 className="font-semibold text-red-900 text-sm">
                  Quotation Rejected by Admin
                </h4>
                <span className="text-[11px] font-semibold bg-red-100 text-red-800 px-2 py-0.5 rounded border border-red-200">
                  Internal Review Gate
                </span>
              </div>
              {q.approval?.reviewedAt && (
                <span className="text-xs text-red-700 font-medium">
                  Rejected {formatDate(q.approval.reviewedAt)}
                </span>
              )}
            </div>
            {lifecycle.adminRejectionReason && (
              <p className="text-sm text-red-700 mt-1">
                <strong>Internal Reason:</strong> {lifecycle.adminRejectionReason}
              </p>
            )}
            <p className="text-xs text-red-600 mt-1">
              Sales team has been notified to revise this quotation and resubmit for approval before it can be sent to customer.
            </p>
            {salesSubmission.message && (
              <div className="mt-3 p-3 bg-white/95 rounded-lg border border-red-200 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-red-950 mb-1">
                  <MessageSquare className="h-3.5 w-3.5 text-red-700" />
                  Sales Message when submitted:
                  {salesSubmission.authorName && (
                    <span className="font-normal text-red-700">({salesSubmission.authorName})</span>
                  )}
                </div>
                <p className="text-red-800 italic whitespace-pre-wrap pl-3 border-l-2 border-red-400">
                  "{salesSubmission.message}"
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Sent Banner */}
      {isSent && (
        <div className="bg-blue-50/80 border border-blue-200 rounded-xl p-5 flex items-start gap-4">
          <Send className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-blue-900 text-sm">
                {q.sendMethod === "manual"
                  ? "Quotation Marked as Sent (External Email)"
                  : "Quotation Sent to Customer"}
              </h4>
              {q.sentAt && (
                <span className="text-xs text-blue-600 font-medium">
                  {formatDate(q.sentAt)}
                </span>
              )}
            </div>
            <p className="text-xs text-blue-700">
              {q.sendMethod === "manual"
                ? "This quotation was emailed externally and recorded as sent in the platform."
                : "This quotation has been successfully dispatched to the customer via platform email."}
            </p>
            {q.sentTo && (
              <p className="text-xs text-blue-800 pt-0.5">
                <span className="font-medium">To:</span> {q.sentTo}
                {q.sentCc && q.sentCc.length > 0 && (
                  <span className="ml-3">
                    <span className="font-medium">CC:</span> {q.sentCc.join(", ")}
                  </span>
                )}
              </p>
            )}
            {q.sentMessage && (
              <p className="text-xs text-blue-700 italic pt-1 whitespace-pre-wrap">
                "{q.sentMessage}"
              </p>
            )}
            {salesSubmission.message && (
              <div className="mt-2.5 pt-2 border-t border-blue-200/60 text-xs">
                <span className="text-blue-900 font-medium">Sales Submission Note:</span>{" "}
                <span className="text-blue-700 italic">"{salesSubmission.message}"</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Customer Accepted Banner */}
      {isCustomerAccepted && (
        <div className="bg-emerald-50/90 border border-emerald-300 rounded-xl p-5 flex items-start gap-4">
          <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="space-y-1 w-full">
            <div className="flex items-center justify-between">
              <h4 className="font-semibold text-emerald-950 text-sm">
                Quotation Accepted by Customer
              </h4>
              {lifecycle.customerDecisionAt && (
                <span className="text-xs text-emerald-700 font-medium">
                  Accepted {formatDate(lifecycle.customerDecisionAt)}
                </span>
              )}
            </div>
            <p className="text-xs text-emerald-700">
              The customer has accepted this quotation in the customer portal. You can now proceed with invoicing or order conversion.
            </p>
            {lifecycle.clientNotes && (
              <div className="mt-2.5 p-3 bg-white rounded border border-emerald-200 text-xs">
                <span className="font-semibold text-emerald-900 block mb-1">Customer Note:</span>
                <p className="text-emerald-800 italic">"{lifecycle.clientNotes}"</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Draft Banner */}
      {lifecycle.isDraft && (
        <div className="bg-slate-50/80 border border-slate-200 rounded-xl p-5 flex items-start gap-4">
          <FileText className="h-5 w-5 text-slate-600 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="font-semibold text-slate-900 text-sm">
              Quotation Draft
            </h4>
            <p className="text-xs text-slate-600">
              This quotation is currently a draft and has not yet been submitted for approval by sales.
            </p>
          </div>
        </div>
      )}

      {/* Quotation HTML Preview Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden w-full flex flex-col">
        {isHtmlLoading ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3 min-h-100">
            <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            <p className="text-sm font-medium text-gray-600">
              Loading quotation preview...
            </p>
          </div>
        ) : isHtmlError || !htmlPreviewData ? (
          <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-3 min-h-100">
            <FileText className="w-12 h-12 text-gray-300" />
            <p className="text-base font-semibold text-gray-600">
              Preview not available
            </p>
            <p className="text-xs text-gray-400 max-w-sm text-center">
              Unable to load quotation preview HTML directly.
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-2 text-xs flex items-center gap-1.5"
              onClick={() => refetchHtmlPreview()}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry Preview
            </Button>
          </div>
        ) : (
          <div className="w-full bg-white p-4 sm:p-8">
            <div
              className="quotation-direct-preview w-full"
              dangerouslySetInnerHTML={{ __html: htmlPreviewData }}
            />
          </div>
        )}
      </div>

      {/* Quotation Approval & Workflow Timeline */}
      <div id="approval-timeline">
        <ApprovalHistoryTimeline
          history={q.approval?.history}
          quotation={q}
          version={q.versionNumber}
          approvedVersion={q.approval?.approvedVersionNumber}
          showEmpty={true}
        />
      </div>

      {/* Extracted Approve Modal */}
      {id && (
        <ApproveQuotationDialog
          open={isApproveOpen}
          onOpenChange={setIsApproveOpen}
          quotationId={id}
          quoteNumber={q.quoteNumber}
          versionNumber={q.versionNumber}
        />
      )}

      {/* Extracted Reject Modal */}
      {id && (
        <RejectQuotationDialog
          open={isRejectOpen}
          onOpenChange={setIsRejectOpen}
          quotationId={id}
          quoteNumber={q.quoteNumber}
          versionNumber={q.versionNumber}
        />
      )}

      {/* Extracted Send Modal */}
      {id && (
        <SendQuotationDialog
          open={isSendOpen}
          onOpenChange={setIsSendOpen}
          quotationId={id}
          quoteNumber={q.quoteNumber}
          versionNumber={q.versionNumber}
          recipientEmail={customerEmail}
          status={q.workflowStatus}
          sendMethod={q.sendMethod}
          sentAt={q.sentAt}
        />
      )}

      {/* Extracted Submit For Approval Modal */}
      {id && (
        <SubmitQuotationApprovalDialog
          open={isSubmitOpen}
          onOpenChange={setIsSubmitOpen}
          quotationId={id}
          quoteNumber={q.quoteNumber}
          versionNumber={q.versionNumber}
        />
      )}
    </div>
  );
}
