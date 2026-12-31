import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Building2,
  MapPin,
  Ruler,
  DollarSign,
  Calendar,
  FileText,
  Send,
  Layers,
  Package,
  DoorClosed,
  Flame,
  Info,
  ShieldAlert,
  Clock,
  MessageSquare,
} from "lucide-react";
import type { Quotation } from "@/modules/quotations/quotations.api";
import { useUpdateQuotationBrandMutation } from "@/modules/quotations/quotations.hooks";
import { toast } from "sonner";
import { getApiErrorMessage } from "@/lib/api-error";
import dayjs from "dayjs";
import QuotationApprovalTimeline from "./quotation-approval-timeline";
import {
  getQuotationSalesSubmission,
  formatDate,
  resolveQuotationLifecycle,
} from "@/modules/quotations/quotations.utils";
import QuotationStatusBadge from "@/components/quotations/quotation-status-badge";

interface QuotationDetailsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quotation: Quotation | null;
  onApprove?: (quotation: Quotation) => void;
  onReject?: (quotation: Quotation) => void;
  onSend?: (quotation: Quotation) => void;
}

export default function QuotationDetailsDialog({
  open,
  onOpenChange,
  quotation,
  onApprove,
  onReject,
  onSend,
}: QuotationDetailsDialogProps) {
  const updateBrandMutation = useUpdateQuotationBrandMutation();
  const [brandOverride, setBrandOverride] = useState<"SBD" | "SM" | null>(null);

  useEffect(() => {
    setBrandOverride(null);
  }, [quotation?._id, quotation?.companyBrand]);

  if (!quotation) return null;

  const lifecycle = resolveQuotationLifecycle(quotation);
  const currentBrand: "SBD" | "SM" =
    brandOverride ?? (quotation.companyBrand === "SM" ? "SM" : "SBD");
  const isAccepted =
    quotation.workflowStatus === "accepted" || lifecycle.isCustomerAccepted;

  const handleBrandChange = async (nextBrand: "SBD" | "SM") => {
    if (
      !quotation._id ||
      currentBrand === nextBrand ||
      isAccepted ||
      updateBrandMutation.isPending
    ) {
      return;
    }

    try {
      const res = await updateBrandMutation.mutateAsync({
        quotationId: quotation._id,
        companyBrand: nextBrand,
      });
      setBrandOverride(nextBrand);
      toast.success(
        res?.message ||
          `Switched quotation to ${
            nextBrand === "SM" ? "Storage Materials" : "Steel Building Depot"
          }`,
      );
    } catch (err) {
      toast.error(getApiErrorMessage(err, "Failed to update company brand"));
    }
  };
  const isPending = lifecycle.isPendingApproval;
  const isApproved = lifecycle.isApproved;
  const isAdminRejected = lifecycle.isAdminRejected;
  const isCustomerRejected = lifecycle.isCustomerRejected;
  const isCustomerAccepted = lifecycle.isCustomerAccepted;
  const isAlreadySent = lifecycle.isSent;
  const canSend = (isApproved || isAlreadySent) && !isCustomerRejected;

  const salesSubmission = getQuotationSalesSubmission(quotation);

  const price = quotation.finalPrice || quotation.basePrice || 0;
  const dimensionsStr =
    quotation.width && quotation.length && quotation.height
      ? `${quotation.width}' × ${quotation.length}' × ${quotation.height}'`
      : quotation.sqft
      ? `${quotation.sqft} sq ft`
      : "N/A";

  const displaySqft = quotation.totalArea
    ? `${quotation.totalArea.toLocaleString()} sq ft`
    : null;

  const psfValue = quotation.psf ?? null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl p-0 gap-0 overflow-hidden bg-white max-h-[90vh] flex flex-col border-none shadow-xl">
        {/* Modal Header */}
        <div className="bg-white border-b border-slate-200 p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600 border border-blue-100 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <DialogTitle className="text-lg font-bold text-slate-900 tracking-tight">
                  Quotation #{quotation.quoteNumber}
                </DialogTitle>
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                  v{quotation.versionNumber}
                </span>
                <QuotationStatusBadge
                  workflowStatus={quotation.workflowStatus}
                  approvalStatus={quotation.approvalStatus}
                  status={quotation.status}
                />
                <div
                  className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 p-0.5"
                  title={
                    isAccepted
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
                        disabled={isAccepted || updateBrandMutation.isPending}
                        onClick={() => handleBrandChange(option.value)}
                        className={`px-2.5 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                          isActive
                            ? "bg-white text-slate-900 shadow-xs"
                            : "text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
                  sendMethod={quotation.sendMethod}
                  showSendMethod
                />
              </div>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
                <span>Created {dayjs(quotation.createdAt).format("MMM DD, YYYY")}</span>
                {quotation.buildingType && (
                  <>
                    <span>•</span>
                    <span className="capitalize">{quotation.buildingType} Building</span>
                  </>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm text-slate-700 flex-1 thin-scrollbar">
          {/* Pending Approval Banner with Sales Message */}
          {isPending && (
            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wide flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                  Pending Admin Approval
                </h4>
                {salesSubmission.submittedAt && (
                  <span className="text-[11px] text-amber-700">
                    {formatDate(salesSubmission.submittedAt)}
                  </span>
                )}
              </div>
              <p className="text-xs text-amber-700">
                This quotation is waiting for administrative review.
              </p>
              {salesSubmission.message && (
                <div className="mt-2 p-2.5 bg-white rounded border border-amber-200 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-amber-950 mb-1">
                    <MessageSquare className="w-3 h-3 text-amber-700" />
                    Approval Message from Sales
                    {salesSubmission.authorName && (
                      <span className="font-normal text-amber-700">({salesSubmission.authorName})</span>
                    )}
                  </div>
                  <p className="text-amber-900 italic whitespace-pre-wrap pl-3 border-l-2 border-amber-400">
                    "{salesSubmission.message}"
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Customer Declined Banner with clientNotes */}
          {isCustomerRejected && (
            <div className="p-3.5 bg-rose-50/80 border border-rose-200 rounded-xl space-y-1.5">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-rose-950 uppercase tracking-wide flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-rose-600" />
                  Declined by Customer
                </h4>
                {lifecycle.customerDecisionAt && (
                  <span className="text-[11px] text-rose-700">
                    {formatDate(lifecycle.customerDecisionAt)}
                  </span>
                )}
              </div>
              <p className="text-xs text-rose-700">
                The customer declined this quotation.
              </p>
              <div className="mt-2 p-2.5 bg-white rounded-lg border border-rose-200 text-xs">
                <span className="font-semibold text-rose-950 block mb-0.5">
                  Reason / Feedback:
                </span>
                {lifecycle.clientNotes ? (
                  <p className="text-rose-900 italic whitespace-pre-wrap pl-2.5 border-l-2 border-rose-400">
                    "{lifecycle.clientNotes}"
                  </p>
                ) : (
                  <p className="text-rose-500 italic pl-2.5 border-l-2 border-rose-200">
                    No specific reason or feedback was provided.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Customer Accepted Banner */}
          {isCustomerAccepted && (
            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl space-y-1">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wide flex items-center gap-1.5">
                  Accepted by Customer
                </h4>
                {lifecycle.customerDecisionAt && (
                  <span className="text-[11px] text-emerald-700">
                    {formatDate(lifecycle.customerDecisionAt)}
                  </span>
                )}
              </div>
              <p className="text-xs text-emerald-700">
                The customer has accepted this quotation.
              </p>
              {lifecycle.clientNotes && (
                <div className="p-2 bg-white rounded border border-emerald-200 text-xs text-emerald-800 italic mt-1">
                  "{lifecycle.clientNotes}"
                </div>
              )}
            </div>
          )}

          {/* Admin Rejection Alert Banner */}
          {isAdminRejected && (
            <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <ShieldAlert className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-xs font-bold text-red-800 uppercase tracking-wide">
                  Admin Rejection Details
                </h4>
                <p className="text-xs text-red-700 mt-0.5">
                  {lifecycle.adminRejectionReason || quotation.specialNote || "No rejection reason specified."}
                </p>
              </div>
            </div>
          )}

          {/* Quick Metrics Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" /> Total Price
              </div>
              <p className="text-base font-bold text-slate-900">
                ${price.toLocaleString()}
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <Ruler className="w-3.5 h-3.5 text-slate-400" /> Dimensions
              </div>
              <p className="text-sm font-semibold text-slate-900 truncate" title={dimensionsStr}>
                {dimensionsStr}
              </p>
              {displaySqft && (
                <span className="text-[11px] text-slate-500 block font-normal">
                  {displaySqft}
                </span>
              )}
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <Building2 className="w-3.5 h-3.5 text-slate-400" /> Building Type
              </div>
              <p className="text-sm font-semibold text-slate-900 capitalize truncate">
                {quotation.buildingType || "—"}
              </p>
            </div>

            <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl">
              <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" /> Valid Until
              </div>
              <p className="text-sm font-semibold text-slate-900">
                {quotation.validTill
                  ? dayjs(quotation.validTill).format("MMM DD, YYYY")
                  : quotation.validity || "—"}
              </p>
            </div>
          </div>

          {/* Detailed Building & Structural Specs */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-blue-500" /> Building Specifications
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-slate-50/50 p-4 rounded-xl border border-slate-200/60">
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Roof Style</span>
                <span className="text-xs font-semibold text-slate-800 capitalize">
                  {quotation.roofStyle || "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Roof Slope</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.roofSlope || "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Location</span>
                <span className="text-xs font-semibold text-slate-800 flex items-center gap-1">
                  <MapPin className="w-3 h-3 text-slate-400" />
                  {quotation.location || "—"}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Left Eave Height</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.leftEaveHeight ? `${quotation.leftEaveHeight}'` : "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Right Eave Height</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.rightEaveHeight ? `${quotation.rightEaveHeight}'` : "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Price / Sq Ft</span>
                <span className="text-xs font-semibold text-slate-800">
                  {psfValue ? `$${psfValue}` : "—"}
                </span>
              </div>

              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Wind Load</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.windLoad || "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Snow Load</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.snowLoad || "—"}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-slate-400 font-medium block">Payment Terms</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.paymentTerms || "Standard"}
                </span>
              </div>
            </div>
          </div>

          {/* Framing & Materials Details */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3 flex items-center gap-1.5">
              <Package className="w-3.5 h-3.5 text-blue-500" /> Framing & Panels
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Frame Type</span>
                <span className="text-xs font-semibold text-slate-800 capitalize">
                  {quotation.frameType || "Rigid Frame"}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Endwall Type</span>
                <span className="text-xs font-semibold text-slate-800 capitalize">
                  {quotation.endwallType || "Standard"}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Purlin / Girt</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.purlinType || quotation.girtType || "Standard"}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Bracing Type</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.bracingType || "Standard"}
                </span>
              </div>

              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Roof Panel</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.roofPanel || "—"} {quotation.roofColor ? `(${quotation.roofColor})` : ""}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Wall Panel</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.wallPanelType || "—"} {quotation.wallColor ? `(${quotation.wallColor})` : ""}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Trim Color</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.trimColor || "—"}
                </span>
              </div>
              <div className="p-3 bg-white border border-slate-200 rounded-lg">
                <span className="text-[11px] text-slate-400 font-medium block">Base Angle</span>
                <span className="text-xs font-semibold text-slate-800">
                  {quotation.baseAngle || "Included"}
                </span>
              </div>
            </div>
          </div>

          {/* Doors & Insulation (if present) */}
          {((quotation.doors && quotation.doors.length > 0) ||
            (quotation.insulation && quotation.insulation.length > 0)) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {quotation.doors && quotation.doors.length > 0 && (
                <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <DoorClosed className="w-3.5 h-3.5 text-blue-500" /> Doors Specification
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {quotation.doors.map((door, idx) => (
                      <li key={idx} className="flex justify-between border-b border-slate-200/50 pb-1 last:border-0">
                        <span className="capitalize font-medium">{door.doorCategory} Door ({door.doorType || "Standard"})</span>
                        <span className="text-slate-500">{door.size ? `${door.size} ` : ""}{door.qty ? `x${door.qty}` : ""}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {quotation.insulation && quotation.insulation.length > 0 && (
                <div className="p-4 bg-slate-50/70 border border-slate-200/80 rounded-xl">
                  <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                    <Flame className="w-3.5 h-3.5 text-amber-500" /> Insulation
                  </h4>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {quotation.insulation.map((ins, idx) => (
                      <li key={idx} className="flex justify-between border-b border-slate-200/50 pb-1 last:border-0">
                        <span className="capitalize font-medium">{ins.insulationType} Insulation</span>
                        <span className="text-slate-500">{ins.thickness || ins.material || "Included"}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Sent Information Section */}
          {isAlreadySent && (
            <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-blue-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Send className="w-3.5 h-3.5 text-blue-600" />
                  {quotation.sendMethod === "manual" ? "Marked as Sent (External Email)" : "Sent via Platform Email (SMTP)"}
                </h4>
                {quotation.sentAt && (
                  <span className="text-[11px] text-blue-600">
                    {dayjs(quotation.sentAt).format("MMM D, YYYY h:mm A")}
                  </span>
                )}
              </div>
              {quotation.sentTo && (
                <p className="text-blue-800">
                  <span className="font-medium text-blue-900">To:</span> {quotation.sentTo}
                  {quotation.sentCc && quotation.sentCc.length > 0 && (
                    <span className="ml-2">
                      <span className="font-medium text-blue-900">CC:</span> {quotation.sentCc.join(", ")}
                    </span>
                  )}
                </p>
              )}
              {quotation.sentMessage && (
                <p className="text-blue-700 italic whitespace-pre-wrap">
                  "{quotation.sentMessage}"
                </p>
              )}
            </div>
          )}

          {/* Notes Section */}
          {(quotation.specialNote || quotation.clientNotes || quotation.internalNotes) && (
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-blue-500" /> Notes & Information
              </h4>
              {quotation.specialNote && (
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block">Special Note:</span>
                  <p className="text-xs text-slate-700">{quotation.specialNote}</p>
                </div>
              )}
              {quotation.clientNotes && (
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block">Client Notes:</span>
                  <p className="text-xs text-slate-700">{quotation.clientNotes}</p>
                </div>
              )}
              {quotation.internalNotes && (
                <div>
                  <span className="text-[11px] font-semibold text-slate-500 block">Internal Notes:</span>
                  <p className="text-xs text-slate-700">{quotation.internalNotes}</p>
                </div>
              )}
            </div>
          )}

          {/* Quotation Approval & Workflow Timeline */}
          <QuotationApprovalTimeline quotation={quotation} />
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 shrink-0">
          {isPending && onApprove && (
            <Button
              size="sm"
              className="bg-[#16a34a] hover:bg-green-700 text-white text-xs h-8 px-3 rounded-lg"
              onClick={() => onApprove(quotation)}
            >
              Approve
            </Button>
          )}
          {isPending && onReject && (
            <Button
              size="sm"
              variant="outline"
              className="border-red-200 text-red-600 hover:bg-red-50 text-xs h-8 px-3 rounded-lg"
              onClick={() => onReject(quotation)}
            >
              Reject
            </Button>
          )}
          {lifecycle.isApproved && onSend && (
            <Button
              size="sm"
              className="bg-[#1D51A4] hover:bg-[#174287] text-white text-xs h-8 px-3 rounded-lg flex items-center gap-1"
              onClick={() => onSend(quotation)}
            >
              <Send className="w-3 h-3" /> Send to customer
            </Button>
          )}
          {lifecycle.isSent && onSend && (
            <Button
              size="sm"
              variant="outline"
              className="text-xs h-8 px-3 rounded-lg flex items-center gap-1"
              onClick={() => onSend(quotation)}
            >
              <Send className="w-3 h-3" /> Resend
            </Button>
          )}
          <Button
            variant="outline"
            size="sm"
            className="text-xs h-8 px-3 rounded-lg border-slate-300"
            onClick={() => onOpenChange(false)}
          >
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
