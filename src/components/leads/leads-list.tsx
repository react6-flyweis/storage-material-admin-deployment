import { Link } from "react-router";
import { getScoreTone } from "@/modules/leads/score-range";
import {
  MessageSquare,
  Eye,
  UserPlus,
  Trash2,
  Archive,
  RotateCcw,
} from "lucide-react";
import Pagination from "@/components/Pagination";
import { getLeadLifecycleBadgeClassName } from "@/modules/leads/lead-lifecycle";
import { formatBusinessUnit } from "@/modules/leads/business-unit";
import AssignSalesDialog from "@/components/leads/assign-sales-dialog";
import DeleteLeadDialog from "@/components/leads/delete-lead-dialog";
import ArchiveLeadDialog from "@/components/leads/archive-lead-dialog";
import RestoreLeadDialog from "@/components/leads/restore-lead-dialog";
import ChatDialog from "@/components/leads/chat-dialog";
import ChannelBadge from "@/components/leads/channel-badge";
import { getLeadSourceBadge } from "@/lib/chat-source";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export type LeadTableRow = {
  id: string;
  backendId?: string;
  jobId?: string;
  name: string;
  customerName: string;
  businessUnit?: string | null;
  businessUnitLabel?: string;
  workshop: string;
  category: string;
  assignedTo: string | null;
  assignedToName: string;
  assignmentStatus: string;
  score: number;
  progress: number;
  progressStep: string;
  lifecycleStatus?: string;
  status: string;
  quoteValue: string;
  chatCount: number;
  /** lead.source, e.g. "messenger" for Facebook leads. */
  source?: string;
  createdAt: Date;
  isArchived?: boolean;
  archiveReason?: string | null;
  archivedAt?: string | null;
};

interface LeadsListProps {
  leads: LeadTableRow[];
  isLoading?: boolean;
  selectedLeads: string[];
  onSelectLead: (id: string, checked: boolean) => void;
  onSelectAll: (checked: boolean) => void;
  page: number;
  limit: number;
  total: number;
  onPageChange: (newPage: number) => void;
  isArchived?: boolean;
  onRowsPerPageChange?: (newLimit: number) => void;
}

const getScoreColorClass = (score: number) => getScoreTone(score).bar;

// From 80 the fill runs under the number, so centre it in white on the fill.
const getScoreTextColorClass = (score: number) =>
  score >= 80
    ? "left-1/2 -translate-x-1/2 text-white"
    : `right-3 ${getScoreTone(score).text}`;

export default function LeadsList({
  leads,
  isLoading = false,
  selectedLeads,
  onSelectLead,
  onSelectAll,
  page,
  limit,
  total,
  onPageChange,
  isArchived = false,
  onRowsPerPageChange,
}: LeadsListProps) {
  const isAllSelected = leads.length > 0 && selectedLeads.length === leads.length;

  return (
    <Card className="p-0" data-tour="leads-table">
      <CardContent className="p-0">
        <div className="overflow-y-auto">
          <Table>
            <TableHeader className="bg-gray-50 border-b">
              <TableRow className="hover:bg-transparent border-b">
                <TableHead
                  className="px-4 py-3 w-12 text-center"
                  data-tour="leads-select-all"
                >
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    onChange={(e) => onSelectAll(e.target.checked)}
                    className="rounded border-gray-300"
                  />
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Lead Info
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Assigned To
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Score
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Status
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Quote Value
                </TableHead>
                <TableHead className="px-4 py-3 text-left text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Chat
                </TableHead>
                <TableHead className="px-4 py-3 text-center text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody className="bg-white divide-y divide-gray-200">
              {isLoading && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    Loading leads...
                  </TableCell>
                </TableRow>
              )}
              {leads.map((lead, index) => (
                <TableRow
                  key={lead.id + index}
                  className="hover:bg-gray-50"
                >
                  <TableCell className="px-4 py-3 text-center">
                    <input
                      type="checkbox"
                      checked={selectedLeads.includes(lead.id)}
                      onChange={(e) =>
                        onSelectLead(lead.id, e.target.checked)
                      }
                      className="rounded border-gray-300"
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div className="flex flex-col max-w-[360px]">
                      <span
                        className="font-medium text-[13px] text-gray-900 truncate"
                        title={lead.customerName}
                      >
                        {lead.customerName}
                      </span>
                      {lead.name && (
                        <span
                          className="text-[12px] text-gray-500 truncate mt-0.5"
                          title={lead.name}
                        >
                          {lead.name}
                        </span>
                      )}
                      <span className="text-[12px] text-gray-500 text-nowrap mt-0.5">
                        {lead.id}
                      </span>
                      <div className="flex items-center gap-1.5 mt-0.5 min-w-0">
                        <Badge
                          variant="outline"
                          className="text-[11px] font-normal px-1.5 py-0 border-slate-300 text-slate-700 bg-slate-50"
                        >
                          {formatBusinessUnit(lead.businessUnit, lead.businessUnitLabel)}
                        </Badge>
                        {(() => {
                          const sourceBadge = getLeadSourceBadge(lead.source);
                          return sourceBadge ? (
                            <ChannelBadge
                              source={sourceBadge.source}
                              label={sourceBadge.label}
                            />
                          ) : null;
                        })()}
                        <span
                          className="text-xs text-gray-500 truncate min-w-0"
                          title={`${lead.workshop || "-"} · ${lead.category || "-"}`}
                        >
                          · {lead.workshop || "-"} · {lead.category || "-"}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div
                      className="flex items-center gap-2"
                      data-tour="lead-row-assignee"
                    >
                      {lead.assignedTo ? (
                        <>
                          <Avatar className="h-7 w-7 bg-green-50 border border-green-100">
                            <AvatarFallback className="text-[11px] font-semibold text-green-700">
                              {lead.assignedToName
                                .split(" ")
                                .map((n) => n[0])
                                .join("")}
                            </AvatarFallback>
                          </Avatar>
                          <div className="flex flex-col">
                            <span className="text-[13px] font-medium text-gray-900 text-nowrap whitespace-nowrap">
                              {lead.assignedToName}
                            </span>
                            <span className="text-[11px] text-gray-500">
                              {lead.assignmentStatus}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <Avatar className="h-7 w-7 bg-green-50 border border-green-100">
                            <AvatarFallback className="text-[11px] text-green-600">
                              <UserPlus className="h-3.5 w-3.5" />
                            </AvatarFallback>
                          </Avatar>
                          <AssignSalesDialog
                            leadId={lead.backendId!}
                            trigger={
                              <span className="text-[13px] text-blue-600 font-medium cursor-pointer hover:underline">
                                {lead.assignmentStatus}
                              </span>
                            }
                          />
                        </>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <div
                      className="flex items-center gap-3"
                      data-tour="lead-row-score"
                    >
                      <div className="relative h-4 w-32 rounded-full bg-gray-200 overflow-hidden flex items-center">
                        <div
                          className={cn(
                            "absolute left-0 top-0 h-full rounded-full",
                            getScoreColorClass(lead.score),
                          )}
                          style={{
                            width: `${Math.max(0, Math.min(100, lead.score))}%`,
                          }}
                        />
                        <span
                          className={cn(
                            "absolute text-[11px] font-bold",
                            getScoreTextColorClass(lead.score),
                          )}
                        >
                          {lead.score}
                        </span>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <Badge
                      className={cn(
                        getLeadLifecycleBadgeClassName(lead.lifecycleStatus),
                        "border-none shadow-none px-3 py-1 font-medium",
                      )}
                    >
                      {lead.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="px-4 py-3 font-bold text-gray-900 text-[13px]">
                    {lead.quoteValue}
                  </TableCell>
                  <TableCell className="px-4 py-3">
                    <ChatDialog
                      lead={lead}
                      trigger={
                        <div
                          className="relative inline-flex items-center"
                          data-tour="lead-row-chat"
                        >
                          <Button
                            variant="secondary"
                            size="sm"
                            className="rounded-full border border-blue-100 text-blue-600 hover:bg-blue-100 h-8 text-[12px] px-3 font-medium bg-blue-50/50"
                          >
                            <MessageSquare className="w-3.5 h-3.5 mr-1.5" />
                            Chat
                          </Button>
                          {lead.chatCount > 0 && (
                            <div className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center border-2 border-white">
                              {lead.chatCount}
                            </div>
                          )}
                        </div>
                      }
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3 text-center">
                    <div
                      className="flex items-center justify-center gap-3 text-indigo-700"
                      data-tour="lead-row-actions"
                    >
                      <Link
                        to={`/leads/${lead.backendId}`}
                        title="View Lead Details"
                        data-tour="lead-row-view-btn"
                      >
                        <Eye className="w-4 h-4 cursor-pointer hover:text-indigo-900 transition-colors" />
                      </Link>
                      {!isArchived && (
                        <AssignSalesDialog
                          leadId={lead.backendId!}
                          trigger={
                            <UserPlus className="w-4 h-4 cursor-pointer hover:text-indigo-900 transition-colors" />
                          }
                        />
                      )}
                      {isArchived ? (
                        <RestoreLeadDialog
                          leadId={lead.backendId}
                          leadName={lead.name || lead.customerName}
                          trigger={
                            <button
                              type="button"
                              className="cursor-pointer text-blue-600 hover:text-blue-800 transition-colors"
                              title="Restore Lead"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          }
                        />
                      ) : (
                        <ArchiveLeadDialog
                          leadId={lead.backendId}
                          leadName={lead.name || lead.customerName}
                          jobId={lead.jobId}
                          trigger={
                            <button
                              type="button"
                              className="cursor-pointer text-gray-500 hover:text-amber-600 transition-colors"
                              title="Archive Lead"
                            >
                              <Archive className="w-4 h-4" />
                            </button>
                          }
                        />
                      )}
                      {lead.backendId && (
                        <DeleteLeadDialog
                          leadId={lead.backendId}
                          leadName={lead.customerName || lead.name}
                          trigger={
                            <Trash2 className="w-4 h-4 cursor-pointer text-red-500 hover:text-red-700 transition-colors" />
                          }
                        />
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && leads.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={8}
                    className="px-6 py-8 text-center text-sm text-gray-500"
                  >
                    {isArchived
                      ? "No archived leads found."
                      : "No leads match your search or filters."}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Pagination */}
        {!isLoading && total > 0 ? (
          <Pagination
            totalItems={total}
            currentPage={page}
            rowsPerPage={limit}
            onPageChange={onPageChange}
            onRowsPerPageChange={(rows) => {
              onRowsPerPageChange?.(rows);
            }}
          />
        ) : null}
      </CardContent>
    </Card>
  );
}
