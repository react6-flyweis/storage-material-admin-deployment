import { ChevronRight, FileText } from "lucide-react";
import { useNavigate } from "react-router";
import { cn } from "@/lib/utils";
import { useLeadAgreementQuery } from "@/modules/leads/leads.hooks";
import { ContractStatusBadge } from "./contract-signature-card";

function formatDate(value?: string | null) {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString(undefined, { dateStyle: "medium" });
}

type LeadAgreementSummaryProps = {
  leadId: string | undefined;
  /** Called before navigating, e.g. to close a surrounding dialog. */
  onNavigate?: () => void;
  className?: string;
};

/** Compact agreement status row for lead pages; opens the full agreement page. */
export default function LeadAgreementSummary({
  leadId,
  onNavigate,
  className,
}: LeadAgreementSummaryProps) {
  const navigate = useNavigate();
  const { data, isLoading, isError } = useLeadAgreementQuery(leadId);

  const agreementData = data?.success ? data.data : undefined;
  const signature = agreementData?.signature;
  const agreement = agreementData?.agreement;

  const signedOn = formatDate(
    signature?.completedAt ??
      agreementData?.agreementUploadedAt ??
      agreement?.uploadedAt,
  );

  let detail: string;
  if (isLoading) detail = "Loading…";
  else if (isError) detail = "Couldn't load agreement status";
  else if (signedOn) detail = `Signed on ${signedOn}`;
  else if (signature && signature.status !== "not_sent") {
    const sentOn = formatDate(signature.sentAt);
    detail = `Sent to ${signature.signerEmail}${sentOn ? ` on ${sentOn}` : ""}`;
  } else detail = "Not sent yet";

  const isSigned = Boolean(signedOn);

  return (
    <button
      type="button"
      disabled={!leadId}
      onClick={() => {
        if (!leadId) return;
        onNavigate?.();
        navigate(`/leads/${leadId}/agreement`);
      }}
      className={cn(
        "w-full bg-gray-50/50 rounded-lg p-4 flex items-center gap-4 text-left transition-colors hover:bg-gray-100/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500",
        className,
      )}
    >
      <div
        className={cn(
          "w-12 h-12 shrink-0 rounded-full flex items-center justify-center",
          isSigned
            ? "bg-green-100 text-green-600"
            : "bg-slate-100 text-slate-500",
        )}
      >
        <FileText className="w-5 h-5" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-gray-900">
            {signature?.documentName ||
              agreement?.name ||
              "Contract / Agreement"}
          </p>
          {signature && <ContractStatusBadge signature={signature} />}
        </div>
        <p className="text-xs text-gray-500 mt-1 truncate">{detail}</p>
      </div>
      <ChevronRight className="w-4 h-4 shrink-0 text-gray-400" />
    </button>
  );
}
