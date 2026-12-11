import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Phone,
  CalendarDays,
  Bell,
  BellRing,
  Mail,
  Download,
  FileText,
  RotateCcw,
  SquarePen,
  UserPlus,
} from "lucide-react";
import { QuickActionButton, TimelineItem } from "./LayoutCards";
import {
  describeStaffReminder,
  type DeliveryStaffContact,
  type StaffReminder,
} from "@/modules/plant/delivery-staff.api";
import {
  formatStatusLabel,
  getStatusBadgeStyle,
  isFinalStatus,
} from "../../deliveryStatusConstants";

interface ReceivingPocCardProps {
  receivingPocName: string;
  receivingPocPhone: string;
}

export const ReceivingPocCard = ({ receivingPocName, receivingPocPhone }: ReceivingPocCardProps) => {
  const avatarInitials = receivingPocName
    ? receivingPocName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .substring(0, 2)
    : "POC";

  return (
    <div className="bg-white border border-gray-100 rounded-[14px] p-5 shadow-xs space-y-4 font-inter">
      <h2 className="text-base font-semibold text-[#212B36]">Receiving Point of Contact</h2>
      <div className="flex items-center gap-3">
        <Avatar size="lg">
          <AvatarFallback>{avatarInitials}</AvatarFallback>
        </Avatar>
        <span className="font-semibold text-[#212B36] text-sm">
          {receivingPocName || "—"}
        </span>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-[#6A7282] shrink-0 text-sm">
          <Phone size={14} className="shrink-0" />
          <span>{receivingPocPhone || "—"}</span>
        </div>
      </div>
    </div>
  );
};

export const DeliveryStatusActionButton = ({
  status,
  onClick,
  disabled,
}: {
  status: string;
  onClick?: () => void;
  disabled?: boolean;
}) => {
  const currentLabel = formatStatusLabel(status || "material_prepared");
  const isDelivered = isFinalStatus(status);
  const badgeStyle = getStatusBadgeStyle(status);

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled || isDelivered}
      className="w-full flex items-center justify-between px-4 py-2.5 bg-white border-[0.7px] border-[#0000001A] rounded-[8px] transition-all group shadow-xs text-left disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50/80 cursor-pointer"
    >
      <div className="flex items-center gap-3 min-w-0">
        <RotateCcw size={18} className="text-[#0A0A0A] shrink-0" />
        <span className={`text-sm font-medium ${badgeStyle.text} truncate`}>
          Status: {currentLabel}
        </span>
      </div>

      <div className="shrink-0 flex items-center ml-2">
        {!isDelivered ? (
          <SquarePen
            size={16}
            className="text-[#637381] group-hover:text-blue-600 group-hover:scale-110 transition-all shrink-0"
          />
        ) : (
          <span className="text-xs font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
            Completed
          </span>
        )}
      </div>
    </button>
  );
};

interface QuickActionsCardProps {
  currentStatus: string;
  onOpenStatusModal?: () => void;
  onReschedule: () => void;
  isUpdatingStatus?: boolean;
  onSendReminder?: () => void;
  onDownloadDetails?: () => void;
  onViewDocuments?: () => void;
  isDownloadingDetails?: boolean;
}

export const QuickActionsCard = ({
  currentStatus,
  onOpenStatusModal,
  onReschedule,
  isUpdatingStatus = false,
  onSendReminder,
  onDownloadDetails,
  onViewDocuments,
  isDownloadingDetails = false,
}: QuickActionsCardProps) => {
  const isDelivered = isFinalStatus(currentStatus);

  return (
    <div className="bg-white border border-[#0000001A] rounded-[14px] p-5 shadow-sm space-y-4">
      <h2 className="text-base font-semibold text-[#212B36]">Quick Actions</h2>
      <div className="space-y-2.5">
        <DeliveryStatusActionButton
          status={currentStatus}
          onClick={onOpenStatusModal}
          disabled={isUpdatingStatus}
        />
        <QuickActionButton
          icon={CalendarDays}
          label="Reschedule Delivery"
          onClick={onReschedule}
          disabled={isDelivered}
        />
        <QuickActionButton
          icon={Bell}
          label="Send Reminder Now"
          onClick={onSendReminder}
        />
        <QuickActionButton
          icon={Download}
          label={isDownloadingDetails ? "Downloading..." : "Download Details"}
          onClick={onDownloadDetails}
          disabled={isDownloadingDetails}
        />
        <QuickActionButton
          icon={FileText}
          label="View Documents"
          onClick={onViewDocuments}
        />
      </div>
    </div>
  );
};


interface StatusHistoryCardProps {
  displayStatusHistory: Array<{
    status: string;
    changedAt: string;
  }>;
}

export const StatusHistoryCard = ({ displayStatusHistory }: StatusHistoryCardProps) => {
  return (
    <div className="bg-white border border-[#0000001A] rounded-[14px] p-5 shadow-sm font-inter">
      <h2 className="text-base font-semibold text-[#212B36] mb-5">Status History</h2>
      <div className="relative">
        <div className="absolute left-[5px] top-2 bottom-2 w-[2px] bg-[#E5E7EB]" />
        <div className="space-y-2">
          {displayStatusHistory.length > 0 ? (
            displayStatusHistory.map((historyItem, idx) => (
              <TimelineItem
                key={idx}
                status={formatStatusLabel(historyItem.status)}
                date={new Date(historyItem.changedAt).toLocaleString("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "numeric",
                  minute: "2-digit"
                })}
                description={`Delivery status changed to ${formatStatusLabel(historyItem.status)}`}
                isLast={idx === displayStatusHistory.length - 1}
              />
            ))
          ) : (
            <TimelineItem
              status="Created"
              date="—"
              description="Delivery created and scheduled by System"
              isLast
            />
          )}
        </div>
      </div>
    </div>
  );
};

interface StaffContactRowProps {
  role: string;
  contact?: DeliveryStaffContact | null;
  /** Shows Assign / Change; leave out for a read-only card. */
  onAssign?: () => void;
}

const StaffContactRow = ({ role, contact, onAssign }: StaffContactRowProps) => {
  const hasContact = Boolean(contact?.name || contact?.phone || contact?.email);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-[#6A7282]">{role}</p>
        {hasContact && onAssign && (
          <button
            type="button"
            onClick={onAssign}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1E51A4] hover:underline cursor-pointer"
          >
            <SquarePen size={12} /> Change
          </button>
        )}
      </div>
      {hasContact ? (
        <>
          <p className="font-semibold text-[#212B36] text-sm">{contact?.name || "—"}</p>
          <div className="flex items-center gap-2 text-[#6A7282] text-sm">
            <Phone size={14} className="shrink-0" />
            <span>{contact?.phone || "—"}</span>
          </div>
          <div className="flex items-center gap-2 text-[#6A7282] text-sm min-w-0">
            <Mail size={14} className="shrink-0" />
            <span className="truncate">{contact?.email || "—"}</span>
          </div>
        </>
      ) : onAssign ? (
        <button
          type="button"
          onClick={onAssign}
          className="w-full flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#B6C8E6] bg-[#F5F8FD] px-3 py-2 text-sm font-semibold text-[#1E51A4] hover:bg-[#E8F1FF] transition-colors cursor-pointer"
        >
          <UserPlus size={15} /> Assign {role.toLowerCase()}
        </button>
      ) : (
        <p className="text-sm text-[#6A7282]">Not assigned</p>
      )}
    </div>
  );
};

interface DeliveryStaffCardProps {
  projectManager?: DeliveryStaffContact | null;
  installer?: DeliveryStaffContact | null;
  staffReminder?: StaffReminder | null;
  /** Opens the assign dialog for that person; leave out for a read-only card. */
  onAssign?: (slot: "projectManager" | "installer") => void;
}

export const DeliveryStaffCard = ({ projectManager, installer, staffReminder, onAssign }: DeliveryStaffCardProps) => (
  <div className="bg-white border border-gray-100 rounded-[14px] p-5 shadow-xs space-y-4 font-inter">
    <h2 className="text-base font-semibold text-[#212B36]">Delivery Staff</h2>
    <StaffContactRow
      role="Project Manager"
      contact={projectManager}
      onAssign={onAssign && (() => onAssign("projectManager"))}
    />
    <div className="border-t border-gray-100" />
    <StaffContactRow
      role="Installer"
      contact={installer}
      onAssign={onAssign && (() => onAssign("installer"))}
    />
    <div className="flex items-start gap-2 rounded-lg bg-[#F8FAFC] border border-[#E2E8F0] p-3 text-xs text-[#4A5565]">
      <BellRing size={14} className="shrink-0 mt-0.5 text-[#1E51A4]" />
      <span>{describeStaffReminder(staffReminder)}</span>
    </div>
  </div>
);
