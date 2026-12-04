import {
  Building2,
  Briefcase,
  MapPin,
  Calendar,
  CircleDollarSign,
  Phone,
  Mail,
  User,
  FileText,
  // MessageSquare,
  // History,
  // Activity,
  // File,
  // ChevronRight,
  // MoreVertical,
  // CheckCircle2,
  // Clock,
  // AlertCircle,
  ArrowLeft,
  Trash2,
  Flag,
  Archive,
  RotateCcw,
  Pencil,
} from "lucide-react";
import ArchiveLeadDialog from "@/components/leads/archive-lead-dialog";
import RestoreLeadDialog from "@/components/leads/restore-lead-dialog";
import { formatInstallAddress } from "@/lib/address";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
// import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNavigate, useParams, useLocation, useSearchParams } from "react-router";
import { useAppBack } from "@/modules/navigation";
import AssignSalesDialog from "@/components/leads/assign-sales-dialog";
import DeleteLeadDialog from "@/components/leads/delete-lead-dialog";
import QuoteSummaryDialog from "@/components/leads/quote-summary-dialog";
import LeadTranscriptsCard from "@/components/leads/lead-transcripts-card";
import LeadLifecycleTab from "./lead-lifecycle-tab";
import LeadDocumentsTab from "./lead-documents-tab";
import LeadCallHistoryTab from "./lead-call-history-tab";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  getLeadDetailProvider,
  updateLeadLifecycleProvider,
  addLeadNoteProvider,
} from "@/modules/leads/leads.api";
import { formatBusinessUnit } from "@/modules/leads/business-unit";
import { formatPhone } from "@/lib/utils";
import {
  getCleanEmail,
  getCleanPhone,
  getLeadSourceBadge,
  isMetaLeadAdLead,
  isOptionalContactLead,
  getCustomerFullName,
} from "@/lib/chat-source";
import ChannelBadge from "@/components/leads/channel-badge";
import MetaLeadFormCard from "@/components/leads/meta-lead-form-card";
import LeadDetailsSkeleton from "@/components/leads/lead-details-skeleton";
import LeadDetailsErrorState, {
  getLeadDetailsErrorKind,
  retryUnlessClientError,
} from "@/components/leads/lead-details-error-state";
import EditCustomerNameDialog from "@/components/leads/edit-customer-name-dialog";
import { useState } from "react";
// import { useLeadQuotationsQuery } from "@/modules/quotations/quotations.hooks";
// import LeadRfqTab from "./lead-rfq-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import LeadFollowUpsTab from "./lead-follow-ups-tab";
import LeadQuotationsTab from "./lead-quotations-tab";
import AddFollowUpDialog from "@/components/follow-up/add-follow-up-dialog";
import AddMeetingDialog from "@/components/meetings/add-meeting-dialog";
import LeadPaymentsTab from "./lead-payments-tab";
import { Card, CardContent, CardHeader } from "@/components/ui/card";

const LEAD_DETAILS_TABS = [
  { value: "basic_info", label: "Basic info" },
  { value: "quotations", label: "Quotations" },
  { value: "open_chat", label: "Open Chat" },
  { value: "lifecycle", label: "Lifecycle" },
  { value: "documents", label: "Documents" },
  { value: "follow_ups", label: "Follow-Up History" },
  { value: "payments", label: "Payment History" },
] as const;

export default function LeadDetails() {
  const navigate = useNavigate();
  const location = useLocation();
  const { goBack } = useAppBack("/leads");
  const { leadId } = useParams();
  const queryClient = useQueryClient();
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isNotesOpen, setIsNotesOpen] = useState(false);
  const [noteContent, setNoteContent] = useState("");
  const [isQuoteDialogOpen, setIsQuoteDialogOpen] = useState(false);
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState(
    tabParam && LEAD_DETAILS_TABS.some((tab) => tab.value === tabParam)
      ? tabParam
      : "basic_info",
  );

  const [prevTabParam, setPrevTabParam] = useState(tabParam);
  if (tabParam !== prevTabParam) {
    setPrevTabParam(tabParam);
    if (tabParam && LEAD_DETAILS_TABS.some((tab) => tab.value === tabParam)) {
      setActiveTab(tabParam);
    }
  }
  const [isAddFollowUpOpen, setIsAddFollowUpOpen] = useState(false);
  const [isAddMeetingOpen, setIsAddMeetingOpen] = useState(false);
  const [isEditNameOpen, setIsEditNameOpen] = useState(false);

  const {
    data: response,
    isLoading,
    isError,
    error,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ["lead", "detail", leadId],
    queryFn: () => getLeadDetailProvider(leadId!),
    enabled: !!leadId,
    retry: retryUnlessClientError,
  });

  const updateLifecycleMutation = useMutation({
    mutationFn: (status: string) =>
      updateLeadLifecycleProvider(leadId!, { lifecycleStatus: status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lead", "detail", leadId] });
      setIsStatusOpen(false);
    },
  });

  const addNoteMutation = useMutation({
    mutationFn: (note: string) => addLeadNoteProvider(leadId!, { note }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["lead", "detail", leadId] });
      setIsNotesOpen(false);
      setNoteContent("");
    },
  });

  if (isLoading) {
    return <LeadDetailsSkeleton />;
  }

  // No id in the URL, request failed, or the API answered without a lead.
  if (!leadId || isError || !response?.data?.lead) {
    return (
      <LeadDetailsErrorState
        kind={!leadId || !isError ? "not_found" : getLeadDetailsErrorKind(error)}
        error={error}
        leadId={leadId}
        onBack={() => goBack("/leads")}
        onRetry={() => refetch()}
        isRetrying={isRefetching}
      />
    );
  }

  const leadData = response?.data;
  const lead = leadData?.lead;
  const customer = leadData?.customer;
  // Messenger / Meta lead ad leads may legitimately have no email or phone.
  const isMessenger = isOptionalContactLead(lead);
  const isMetaLead = isMetaLeadAdLead(lead);
  const sourceBadge = getLeadSourceBadge(lead?.source);
  // Hides legacy Messenger placeholders (fb-…@pending.messenger.local, "+0 <PSID>").
  const contactPhone = getCleanPhone(customer?.phone);
  const contactEmail = getCleanEmail(customer?.email);
  const missingContactLabel = isMessenger ? "Not provided" : null;
  // Messenger leads often have no real name (or a "Facebook" placeholder) — staff can add one.
  const customerFullName = getCustomerFullName(customer);

  const scoreBreakdown = lead?.leadScoring?.scoreBreakdown || {};

  const SALES_LIFECYCLE_STAGES = [
    { id: "initial_contact", label: "Initial\nContact" },
    { id: "requirements_gathered", label: "Requirements\nGathered" },
    { id: "proposal_sent", label: "Proposal\nSent" },
    { id: "negotiation", label: "Negotiation" },
    { id: "deal_closed", label: "Deal\nClosed" },
    { id: "payment_done", label: "Payment\nDone" },
    { id: "converted_to_po", label: "Converted\nto PO" },
    { id: "sent_to_admin", label: "Sent to\nAdmin" },
    { id: "released_to_plant", label: "Released\nto Plant" },
  ];

  const currentStepId =
    leadData?.lifecycle?.status || lead?.lifecycleStatus || "initial_contact";
  let currentStepIndex = SALES_LIFECYCLE_STAGES.findIndex(
    (s) => s.id === currentStepId,
  );
  if (currentStepIndex === -1) currentStepIndex = 0;

  const progressPercentage = Math.max(
    0,
    Math.min(
      100,
      (currentStepIndex / Math.max(1, SALES_LIFECYCLE_STAGES.length - 1)) * 100,
    ),
  );

  return (
    <div className="space-y-6 p-6" data-tour="lead-details-content">
      <div className="flex items-center gap-3">
        <Button className="" onClick={() => goBack("/leads")}>
          <ArrowLeft className="h-5 w-5" />
          Back
        </Button>
        <h2 className="text-xl font-bold text-gray-900">
          Leads Details - {customerFullName || "Unknown"}
        </h2>
      </div>
      <Card className="flex-1">
        <CardHeader className="border-b">
          {/* Header Section */}
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-gray-900">
                Leads Details - {customerFullName || "Unknown"}
              </h2>
              {/* Action Buttons Row */}
              <div
                className="flex flex-wrap items-center gap-3"
                data-tour="lead-detail-actions"
              >
                {/* <Button
            variant="outline"
            className="bg-white hover:bg-gray-50 border-gray-200 text-gray-600 h-9 px-4 text-sm font-normal rounded-md"
            onClick={() => setActiveTab("rfq")}
          >
            RFQ
          </Button> */}
                <Button
                  onClick={() =>
                    navigate(`/leads/${leadId}/edit`, {
                      state: { from: location.pathname + location.search },
                    })
                  }
                  className="bg-[#3b82f6] hover:bg-blue-600 text-white h-7 px-3 text-xs rounded font-medium ml-2"
                >
                  Edit Lead
                </Button>

                <AssignSalesDialog
                  leadId={leadId!}
                  currentSalesId={
                    typeof lead?.assignedSales === "object"
                      ? lead?.assignedSales?._id
                      : lead?.assignedSales
                  }
                  trigger={
                    <Button
                      variant="outline"
                      className="bg-white hover:bg-gray-50 border-gray-200 text-gray-600 h-9 px-4 text-sm font-normal rounded-md"
                    >
                      Assign a person
                    </Button>
                  }
                />

                {!lead?.isArchived && (
                  <ArchiveLeadDialog
                    leadId={leadId}
                    leadName={lead?.projectName || customer?.firstName}
                    jobId={lead?.jobId}
                    trigger={
                      <Button
                        size="sm"
                        variant="outline"
                        className="bg-white hover:bg-amber-50 hover:text-amber-700 border-gray-200 text-gray-600 h-9 px-4 text-sm font-normal rounded-md"
                      >
                        <Archive className="w-4 h-4 mr-1.5 text-amber-600" />
                        <span>Archive Lead</span>
                      </Button>
                    }
                  />
                )}

                {leadId && (
                  <DeleteLeadDialog
                    leadId={leadId}
                    leadName={
                      customer?.firstName
                        ? `${customer.firstName} ${customer.lastName || ""}`.trim()
                        : lead?.projectName
                    }
                    onSuccess={() => navigate("/leads", { replace: true })}
                    trigger={
                      <Button
                        variant="outline"
                        className="bg-white hover:bg-red-50 hover:text-red-600 border-red-200 text-red-600 h-9 px-4 text-sm font-normal rounded-md"
                      >
                        <Trash2 className="w-4 h-4 mr-1.5" />
                        Delete Lead
                      </Button>
                    }
                  />
                )}
              </div>
            </div>
            <p className="text-sm text-gray-400 mt-1">
              {lead?.jobId || leadId || "PRO-053"}
            </p>
          </div>
        </CardHeader>
        <CardContent>
          {lead?.isArchived && (
            <div className="mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-200/80 bg-amber-50/60 px-4 py-3.5 shadow-xs">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                  <Archive className="h-4.5 w-4.5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      This lead is archived
                    </span>
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                      Archived
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {lead.archiveReason ? (
                      <span>
                        <strong className="font-medium text-slate-700">Reason:</strong>{" "}
                        {lead.archiveReason}
                      </span>
                    ) : (
                      "No archive reason specified."
                    )}
                    {lead.archivedAt && (
                      <span className="ml-2 text-slate-400">
                        • Archived on{" "}
                        {new Date(lead.archivedAt).toLocaleDateString("en-US", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    )}
                  </p>
                </div>
              </div>

              <RestoreLeadDialog
                leadId={leadId}
                leadName={lead.projectName || customer?.firstName}
                trigger={
                  <Button
                    size="sm"
                    className="bg-[#1D51A4] hover:bg-[#1D51A4]/90 text-white rounded-[6px] shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                    Restore Lead
                  </Button>
                }
              />
            </div>
          )}

          <Tabs
            value={activeTab}
            onValueChange={setActiveTab}
            className="w-full"
          >
            <TabsList
              className="w-full flex flex-wrap justify-between bg-transparent gap-3 mb-5"
              data-tour="lead-details-tabs-nav"
            >
              {LEAD_DETAILS_TABS.map((tab) => (
                <TabsTrigger
                  key={tab.value}
                  value={tab.value}
                  data-tour={`lead-tab-trigger-${tab.value}`}
                  className="flex-1 py-3 text-sm border-gray-400 bg-gray-100 text-gray-500  data-[state=active]:border-black "
                >
                  {tab.label}
                </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="basic_info" className="space-y-6">
              {/* Project Overview Card */}
              <div
                className="bg-white rounded-xl border border-gray-800 p-6"
                data-tour="lead-basic-info-card"
              >
                <div className="flex items-start justify-between mb-8">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 bg-blue-50 rounded-xl flex items-center justify-center border border-blue-100">
                      <Building2 className="w-7 h-7 text-[#2563eb]" />
                    </div>
                    <div>
                      <div className="flex items-center gap-3">
                        <h2 className="text-xl font-bold text-[#0f172a]">
                          Project:{" "}
                          {lead?.projectName ||
                            lead?.buildingType ||
                            "Warehouse"}
                        </h2>
                        <Badge className="bg-[#dcfce7] text-[#166534] hover:bg-[#dcfce7] border-none px-3 py-1 font-medium flex items-center gap-1.5">
                          <div className="w-1.5 h-1.5 rounded-full bg-[#16a34a]"></div>
                          {currentStepId.replace(/_/g, " ")}
                        </Badge>
                        <Badge
                          variant="outline"
                          className="text-xs font-normal border-slate-200 text-slate-700 bg-slate-50"
                        >
                          {formatBusinessUnit(lead?.businessUnit, lead?.businessUnitLabel)}
                        </Badge>
                        {sourceBadge ? (
                          <ChannelBadge
                            source={sourceBadge.source}
                            label={sourceBadge.label}
                            size="sm"
                          />
                        ) : null}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {lead?.jobId || leadId}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-6 pb-6 border-b border-gray-100">
                  <div className="flex items-start gap-3">
                    <Building2 className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Building Type
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {lead?.buildingType || "Workshop"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Briefcase className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Business Unit
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatBusinessUnit(lead?.businessUnit, lead?.businessUnitLabel)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <CircleDollarSign className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Quote Value
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        ${lead?.quoteValue || 0}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <Calendar className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Created On
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {lead?.createdAt
                          ? new Date(lead.createdAt).toLocaleDateString()
                          : "N/A"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <MapPin className="w-5 h-5 text-gray-400 mt-0.5" />
                    <div>
                      <p className="text-sm font-semibold text-gray-900">
                        Location
                      </p>
                      <p className="text-sm text-gray-500 mt-1">
                        {formatInstallAddress(lead?.installAddress, lead?.location || "N/A")}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6">
                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">
                      Contact Information
                    </h3>
                    <div className="bg-gray-50/50 rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="font-semibold text-gray-900">
                          {customerFullName || "Unknown"}
                        </span>
                        {leadId ? (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-6 px-1.5 text-xs text-gray-500 hover:text-gray-800"
                            onClick={() => setIsEditNameOpen(true)}
                          >
                            <Pencil className="h-3 w-3 mr-1" />
                            {customerFullName ? "Edit" : "Add name"}
                          </Button>
                        ) : null}
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Phone className="w-4 h-4 text-gray-400" />
                        <span className={contactPhone ? "text-gray-600" : "text-gray-400"}>
                          {contactPhone
                            ? formatPhone(contactPhone.number, contactPhone.countryCode)
                            : (missingContactLabel ?? "No phone")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        <Mail className="w-4 h-4 text-gray-400" />
                        {contactEmail ? (
                          <a
                            href={`mailto:${contactEmail}`}
                            className="text-blue-500 hover:underline"
                          >
                            {contactEmail}
                          </a>
                        ) : (
                          <span className="text-gray-400">
                            {missingContactLabel ?? "No email"}
                          </span>
                        )}
                      </div>
                      <div className="flex items-start gap-3 text-sm">
                        <MapPin className="w-4 h-4 text-gray-400 mt-0.5" />
                        <span className="text-gray-600">
                          {customer?.location || "N/A"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">
                      Assignment
                    </h3>
                    <div className="bg-gray-50/50 rounded-lg p-4 flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <User className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          Assigned to:{" "}
                          {typeof lead?.assignedSales === "object"
                            ? (lead?.assignedSales as any)?.name
                            : typeof lead?.assignedSales === "string"
                              ? lead?.assignedSales
                              : "Unassigned"}
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Sales Person
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">
                      Signed Contract/Agreement
                    </h3>
                    <div className="bg-gray-50/50 rounded-lg p-4 flex items-center gap-4">
                      <div className="w-12 h-12 bg-green-100 text-green-600 rounded-full flex items-center justify-center">
                        <FileText className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-gray-900">
                          Signed contact/Agreement
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                          Signed on: N/A
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Meta lead ad instant form — answers not already mapped to lead / customer */}
              <MetaLeadFormCard
                metaLeadAd={leadData?.metaLeadAd}
                isMetaLead={isMetaLead}
              />

              {/* Project Specifications Card */}
              <div
                className="bg-white rounded-xl border border-gray-100 shadow-sm p-6"
                data-tour="lead-project-specs"
              >
                <div className="flex items-center gap-2.5 mb-6">
                  <div className="w-7 h-7 rounded-md bg-[#e8f5e9] flex items-center justify-center text-[#2e7d32]">
                    <Flag className="w-4 h-4" />
                  </div>
                  <h3 className="text-base font-semibold text-gray-900">
                    Project Specifications
                  </h3>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Width</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.width ? `${lead.width} ft` : "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Length</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.length ? `${lead.length} ft` : "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Height</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.height ? `${lead.height} ft` : "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Doors</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.numDoors ?? "0"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Windows</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.numWindows ?? "0"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Insulation</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.numInsulation ?? "0"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Roof Pitch</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.roofPitch || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Roof Style</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.roofStyle || "N/A"}
                    </span>
                  </div>

                  <div className="flex items-center justify-between px-4 py-3 bg-[#f8fafc] rounded-lg border border-[#f1f5f9]">
                    <span className="text-sm text-gray-600">Building Type</span>
                    <span className="text-sm font-bold text-gray-900">
                      {lead?.buildingType || "N/A"}
                    </span>
                  </div>
                </div>
              </div>

              {/* Progress Step Section */}
              <div
                className="bg-white rounded-xl border shadow-sm p-6"
                data-tour="lead-progress"
              >
                <h3 className="text-lg font-bold text-[#0f172a] mb-8">
                  Progress Step
                </h3>

                {/* Timeline Component */}
                <div className="relative mb-12 px-4">
                  <div className="absolute top-4 left-6 right-6 h-[2px] bg-gray-200">
                    <div
                      className="h-full bg-blue-600 transition-all duration-500"
                      style={{ width: `${progressPercentage}%` }}
                    ></div>
                  </div>
                  <div className="relative flex justify-between">
                    {SALES_LIFECYCLE_STAGES.map((step, index) => {
                      const isCompleted = index < currentStepIndex;
                      const isCurrent = index === currentStepIndex;
                      const isPending = index > currentStepIndex;

                      let circleClass = "";
                      let statusText = "";
                      if (isCompleted) {
                        circleClass = "bg-[#16a34a] text-white";
                        statusText = "Done";
                      } else if (isCurrent) {
                        circleClass =
                          "bg-[#2563eb] text-white ring-4 ring-blue-50";
                        statusText = "Current\nStep";
                      } else {
                        circleClass =
                          "bg-white border-2 border-gray-200 text-gray-400";
                        statusText = "-";
                      }

                      return (
                        <div
                          key={step.id}
                          className="flex flex-col items-center"
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-sm relative z-10 ${circleClass}`}
                          >
                            {index + 1}
                          </div>
                          <div className="mt-3 text-center">
                            <p
                              className={`text-xs font-semibold ${isPending ? "text-gray-400" : "text-gray-900"} whitespace-pre-line`}
                            >
                              {step.label}
                            </p>
                            <p
                              className={`text-[10px] mt-1 whitespace-pre-line ${isPending ? "text-gray-400" : "text-gray-500"}`}
                            >
                              {statusText}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Current Step Info */}
                <div className="bg-gray-50/50 border rounded-xl p-5 mb-6 grid grid-cols-1 md:grid-cols-4 gap-6">
                  <div className="pr-6 border-r border-gray-200 border-dashed">
                    <h4 className="text-sm font-semibold text-gray-900">
                      Progress ({currentStepIndex + 1} of{" "}
                      {SALES_LIFECYCLE_STAGES.length})
                    </h4>
                    <p className="text-sm text-gray-500 mt-2 capitalize">
                      Current step: {currentStepId.replace(/_/g, " ")}
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <Calendar className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Lead Generated
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {lead?.createdAt
                            ? new Date(lead.createdAt).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                    <div className="flex gap-3">
                      <Calendar className="w-4 h-4 text-gray-400 mt-0.5" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          Current Phase
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {lead?.updatedAt
                            ? new Date(lead.updatedAt).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4 pr-6 border-r border-gray-200 border-dashed">
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Assigned Sales
                      </p>
                      <p className="text-sm text-gray-600 mt-0.5">
                        {typeof lead?.assignedSales === "object"
                          ? (lead?.assignedSales as any)?.name
                          : typeof lead?.assignedSales === "string"
                            ? lead?.assignedSales
                            : "Unassigned"}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Lead Status
                      </p>
                      <Badge className="mt-1 bg-amber-50 text-amber-600 border border-amber-200 hover:bg-amber-50 font-normal px-2 py-0.5">
                        {lead?.leadScoring?.temperature || "Unknown"}
                      </Badge>
                    </div>
                  </div>

                  {/* <div className="flex flex-col">
            <h4 className="text-sm font-medium text-gray-900">Summary</h4>
            <p className="text-sm text-gray-500 mt-2 leading-relaxed flex-1">
              {lead?.notes || lead?.aiContextSummary || 'No summary available'}
            </p>
          </div> */}
                </div>

                <div className="flex gap-3" data-tour="lead-status-actions">
                  <Dialog open={isStatusOpen} onOpenChange={setIsStatusOpen}>
                    <DialogTrigger asChild>
                      <Button className="bg-[#2563eb] hover:bg-[#1d4ed8] text-white">
                        Update Status
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[425px]">
                      <DialogHeader>
                        <DialogTitle className="text-sm font-semibold">
                          Update Step Status
                        </DialogTitle>
                      </DialogHeader>
                      <div className="py-4 space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-gray-900">
                            Select Current Status
                          </Label>
                          <Select
                            onValueChange={(val) =>
                              updateLifecycleMutation.mutate(val)
                            }
                            disabled={updateLifecycleMutation.isPending}
                            defaultValue={currentStepId}
                          >
                            <SelectTrigger className="w-full text-sm font-medium">
                              <SelectValue placeholder="Select Status" />
                            </SelectTrigger>
                            <SelectContent>
                              {SALES_LIFECYCLE_STAGES.map((stage) => (
                                <SelectItem key={stage.id} value={stage.id}>
                                  {stage.label.replace("\n", " ")}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>

                  <Dialog open={isNotesOpen} onOpenChange={setIsNotesOpen}>
                    <DialogTrigger asChild>
                      <Button
                        variant="outline"
                        className="bg-white hover:bg-gray-50 border-gray-200 text-gray-700"
                      >
                        Add Notes
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="sm:max-w-[500px]">
                      <DialogHeader>
                        <DialogTitle className="text-sm font-semibold">
                          Add Notes
                        </DialogTitle>
                      </DialogHeader>
                      <div className="py-4 space-y-4">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold text-gray-900">
                            Notes
                          </Label>
                          <Textarea
                            placeholder="Write your note here..."
                            className="h-28 resize-none text-sm"
                            value={noteContent}
                            onChange={(e) => setNoteContent(e.target.value)}
                            disabled={addNoteMutation.isPending}
                          />
                        </div>
                      </div>
                      <div className="flex justify-between items-center mt-2">
                        <Button
                          variant="outline"
                          className="border-gray-200"
                          onClick={() => setIsNotesOpen(false)}
                        >
                          Cancel
                        </Button>
                        <Button
                          className="bg-[#6366f1] hover:bg-[#4f46e5] text-white"
                          disabled={
                            !noteContent.trim() || addNoteMutation.isPending
                          }
                          onClick={() => addNoteMutation.mutate(noteContent)}
                        >
                          {addNoteMutation.isPending ? "Adding..." : "Add Note"}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              {/* Grid for Bottom Cards */}
              <div
                className="grid grid-cols-1 md:grid-cols-3 gap-6"
                data-tour="lead-activity-notes"
              >
                {/* Project Status */}
                <div className="bg-white rounded-xl border shadow-sm p-6 flex flex-col items-center min-w-0">
                  <h3 className="text-lg font-bold text-[#0f172a] self-start mb-6">
                    Project Status
                  </h3>
                  <div className="relative w-40 h-40 mb-6">
                    <svg viewBox="0 0 36 36" className="w-full h-full">
                      <path
                        className="text-gray-100"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                      />
                      <path
                        className="text-blue-600"
                        strokeDasharray={`${((currentStepIndex + 1) / SALES_LIFECYCLE_STAGES.length) * 100}, 100`}
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-sm text-gray-500 font-medium">
                        Step
                      </span>
                      <span className="text-3xl font-bold text-gray-900 mt-1">
                        {currentStepIndex + 1}
                      </span>
                      <span className="text-xs text-gray-500 mt-1">
                        of {SALES_LIFECYCLE_STAGES.length}
                      </span>
                    </div>
                  </div>

                  <div className="w-full space-y-4">
                    <div>
                      <p className="text-xs text-gray-500">Current step</p>
                      <p className="text-sm font-medium text-blue-600 mt-1 capitalize truncate">
                        {currentStepId.replace(/_/g, " ")}
                      </p>
                    </div>
                    <div className="flex gap-3">
                      <Calendar className="w-4 h-4 text-gray-400 mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">
                          Started on
                        </p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {lead?.createdAt
                            ? new Date(lead.createdAt).toLocaleDateString()
                            : "N/A"}
                        </p>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        Estimate Completion
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">N/A</p>
                    </div>
                  </div>
                </div>

                {/* Recent Activity */}
                <div className="bg-white rounded-xl border shadow-sm p-6 min-w-0">
                  <h3 className="text-lg font-bold text-[#0f172a] mb-6">
                    Recent Activity
                  </h3>
                  <div className="relative border-l-2 border-gray-100 ml-3 space-y-8 pb-4">
                    {leadData?.auditLog && leadData.auditLog.length > 0 ? (
                      leadData.auditLog
                        .slice(0, 5)
                        .map((log: any, i: number) => (
                          <div key={log._id || i} className="relative pl-6 min-w-0">
                            <div className="absolute -left-[9px] top-1 w-4 h-4 rounded-full bg-white border-4 border-purple-500"></div>
                            <p className="text-sm font-medium text-gray-900 break-words [overflow-wrap:anywhere]">
                              Action: {log.action}
                            </p>
                            <div className="flex items-center gap-2 mt-1.5">
                              <Calendar className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                              <span className="text-xs text-gray-500">
                                {new Date(log.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                        ))
                    ) : (
                      <p className="text-sm text-gray-500">
                        No recent activity
                      </p>
                    )}
                  </div>
                </div>

                {/* Notes History */}
                <div className="bg-white rounded-xl border shadow-sm p-6 flex flex-col h-full max-h-[400px] min-w-0">
                  <h3 className="text-lg font-bold text-[#0f172a] mb-6 border-b pb-4 shrink-0">
                    Notes History
                  </h3>
                  <div className="space-y-4 text-sm text-gray-500 overflow-y-auto overflow-x-hidden flex-1 pr-2">
                    {leadData?.leadNotes && leadData.leadNotes.length > 0 ? (
                      leadData.leadNotes.map((noteItem: any) => (
                        <div
                          key={noteItem._id}
                          className="bg-gray-50 p-4 rounded-lg border border-gray-100 relative min-w-0 overflow-hidden"
                        >
                          <p className="text-gray-800 whitespace-pre-wrap break-words [overflow-wrap:anywhere] mb-2">
                            {noteItem.note}
                          </p>
                          <div className="flex justify-between items-center text-xs text-gray-400 mt-2 pt-2 border-t border-gray-100 gap-2">
                            <span
                              className="font-medium text-gray-500 truncate"
                              title={noteItem.addedBy?.name || "System"}
                            >
                              {noteItem.addedBy?.name || "System"}
                            </span>
                            <span className="shrink-0">
                              {new Date(noteItem.addedAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-gray-400 italic">
                        No notes added yet.
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Lead Scoring Section */}
              <div
                className="grid grid-cols-1 md:grid-cols-4 gap-6"
                data-tour="lead-scoring"
              >
                <div className="bg-white rounded-xl border shadow-sm p-6 flex flex-col justify-center">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-4">
                    LEAD SCORING
                  </h3>
                  <div className="flex items-baseline gap-1 mb-6">
                    <span className="text-4xl font-bold text-red-600">
                      {lead?.leadScoring?.score || 0}
                    </span>
                    <span className="text-xl font-bold text-gray-900">
                      /100
                    </span>
                  </div>
                  <Badge className="bg-purple-50 text-purple-600 hover:bg-purple-50 border-none w-fit px-4 font-normal">
                    {lead?.leadScoring?.temperature || "Unknown"}
                  </Badge>
                </div>

                <div className="md:col-span-3 bg-white rounded-xl border shadow-sm p-6">
                  <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-6">
                    SCORE BREAKDOWN
                  </h3>

                  <div className="space-y-6">
                    {Object.keys(scoreBreakdown).map((key) => {
                      const item = scoreBreakdown[key];
                      const maxPoints = 25;
                      const percentage = Math.min(
                        100,
                        Math.max(0, (item.points / maxPoints) * 100),
                      );

                      return (
                        <div key={key}>
                          <div className="flex justify-between items-center mb-2">
                            <span className="text-sm font-bold text-gray-900 capitalize">
                              {key.replace(/([A-Z])/g, " $1").trim()}
                            </span>
                            <span className="text-sm font-bold text-amber-500">
                              {item.points} pts
                            </span>
                          </div>
                          <div className="w-full bg-gray-100 rounded-full h-2 mb-2">
                            <div
                              className="bg-amber-500 h-2 rounded-full"
                              style={{ width: `${percentage}%` }}
                            ></div>
                          </div>
                          <p className="text-xs text-gray-400">{item.reason}</p>
                        </div>
                      );
                    })}

                    {Object.keys(scoreBreakdown).length === 0 && (
                      <p className="text-sm text-gray-500">
                        No score breakdown available.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent
              value="open_chat"
              className="mt-6"
              data-tour="lead-tab-content-open_chat"
            >
              <LeadTranscriptsCard
                lead={{
                  id: lead?.jobId || leadId || "",
                  backendId: leadId,
                  name: customerFullName || "Unknown",
                  customerFirstName: customer?.firstName ?? "",
                  customerLastName: customer?.lastName ?? "",
                  source: lead?.source,
                  assignedToName:
                    typeof lead?.assignedSales === "object"
                      ? lead?.assignedSales?.name
                      : typeof lead?.assignedSales === "string"
                        ? lead.assignedSales
                        : "Unassigned",
                }}
              />
            </TabsContent>

            <TabsContent value="call_history" className="mt-6">
              <LeadCallHistoryTab
                lead={{
                  id: lead?.jobId || leadId || "",
                  backendId: leadId,
                  name: customer?.firstName || lead?.name || "Unknown",
                }}
              />
            </TabsContent>

            <TabsContent
              value="quotations"
              className="mt-6"
              data-tour="lead-tab-content-quotations"
            >
              <LeadQuotationsTab
                leadId={leadId!}
                customerName={customer?.firstName}
              />
            </TabsContent>

            <TabsContent
              value="lifecycle"
              className="mt-6"
              data-tour="lead-tab-content-lifecycle"
            >
              <LeadLifecycleTab
                lead={{
                  id: lead?.jobId || leadId || "",
                  name: customer?.firstName || lead?.name || "Unknown",
                  progress: currentStepIndex + 1,
                }}
              />
            </TabsContent>

            <TabsContent
              value="documents"
              className="mt-6"
              data-tour="lead-tab-content-documents"
            >
              <LeadDocumentsTab leadId={leadId!} />
            </TabsContent>

            <TabsContent
              value="follow_ups"
              className="mt-6"
              data-tour="lead-tab-content-follow_ups"
            >
              <LeadFollowUpsTab leadId={leadId!} />
            </TabsContent>

            <TabsContent
              value="payments"
              className="mt-6"
              data-tour="lead-tab-content-payments"
            >
              <LeadPaymentsTab
                leadId={leadId!}
                invoices={leadData?.payments?.invoices || []}
              />
            </TabsContent>

            {/* <TabsContent value="rfq" className="mt-6">
          <LeadRfqTab leadId={leadId!} />
        </TabsContent> */}
          </Tabs>
        </CardContent>
      </Card>

      {/* Dialog Components */}
      <QuoteSummaryDialog
        open={isQuoteDialogOpen}
        onOpenChange={setIsQuoteDialogOpen}
        leadId={leadId!}
      />

      <AddFollowUpDialog
        open={isAddFollowUpOpen}
        onOpenChange={setIsAddFollowUpOpen}
        defaultLeadId={leadId}
        defaultEmployeeId={
          typeof lead?.assignedSales === "object"
            ? lead?.assignedSales?._id
            : lead?.assignedSales
        }
        disabledLeadId={true}
      />

      <AddMeetingDialog
        open={isAddMeetingOpen}
        onOpenChange={setIsAddMeetingOpen}
        defaultLeadId={leadId}
        defaultEmployeeId={
          typeof lead?.assignedSales === "object"
            ? lead?.assignedSales?._id
            : lead?.assignedSales
        }
        disabledLeadId={true}
      />

      {leadId ? (
        <EditCustomerNameDialog
          open={isEditNameOpen}
          onOpenChange={setIsEditNameOpen}
          leadId={leadId}
          firstName={customer?.firstName}
          lastName={customer?.lastName}
        />
      ) : null}
    </div>
  );
}
