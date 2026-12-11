import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Bell, Loader2, Info, Building2, User, CheckCircle2, MinusCircle } from "lucide-react";
import { useSendDeliveryReminderMutation } from "@/modules/plant/deliveries.hooks";
import {
  getApiErrorMessage,
  type SendDeliveryReminderResponse,
} from "@/modules/plant/deliveries.api";

type ReminderChannels = SendDeliveryReminderResponse["data"]["channels"];

/** Who was reached on which channel, from the send-reminder response. */
const getRecipientResults = (channels?: ReminderChannels) => [
  {
    label: "Customer",
    sends: [
      { label: "Email", ok: !!channels?.email },
      { label: "SMS", ok: !!channels?.sms },
      { label: "In-app", ok: !!channels?.inApp },
    ],
  },
  {
    label: "Project manager",
    sends: [
      { label: "Email", ok: !!channels?.staff?.projectManager?.email },
      { label: "SMS", ok: !!channels?.staff?.projectManager?.sms },
    ],
  },
  {
    label: "Installer",
    sends: [
      { label: "Email", ok: !!channels?.staff?.installer?.email },
      { label: "SMS", ok: !!channels?.staff?.installer?.sms },
    ],
  },
];

export interface SendReminderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deliveryId: string;
  deliveryNumber?: string;
  projectName?: string;
  customerName?: string;
  onSuccess?: () => void;
}

export default function SendReminderDialog({
  open,
  onOpenChange,
  deliveryId,
  deliveryNumber,
  projectName,
  customerName,
  onSuccess,
}: SendReminderDialogProps) {
  const [message, setMessage] = useState("");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentChannels, setSentChannels] = useState<ReminderChannels | null>(null);

  const reminderMutation = useSendDeliveryReminderMutation();

  const handleClose = () => {
    setMessage("");
    setErrorMsg(null);
    setSentChannels(null);
    onOpenChange(false);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deliveryId) {
      setErrorMsg("Delivery ID is missing");
      return;
    }

    setErrorMsg(null);
    try {
      const res = await reminderMutation.mutateAsync({
        deliveryId,
        payload: message.trim() ? { message: message.trim() } : {},
      });

      setSentChannels(res.data?.channels ?? {});
      onSuccess?.();
    } catch (err: unknown) {
      setErrorMsg(await getApiErrorMessage(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => (!v ? handleClose() : onOpenChange(v))}>
      <DialogContent className="max-w-lg p-0 overflow-hidden rounded-2xl bg-white border border-gray-100 shadow-2xl font-inter">
        {sentChannels ? (
          <div className="p-6 md:p-7 space-y-5">
            <DialogHeader className="flex flex-row items-center gap-3.5 text-left border-b border-gray-100 pb-4">
              <div className="bg-emerald-50 text-emerald-600 p-2.5 rounded-full shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <DialogTitle className="text-lg font-bold text-[#212B36]">Reminder sent</DialogTitle>
                <p className="text-xs text-[#637381] mt-0.5">
                  Delivery #{deliveryNumber || deliveryId}
                </p>
              </div>
            </DialogHeader>

            <ul className="divide-y divide-gray-100 border border-[#E2E8F0] rounded-xl">
              {getRecipientResults(sentChannels).map((recipient) => (
                <li key={recipient.label} className="flex items-center justify-between gap-3 px-3.5 py-2.5">
                  <span className="text-sm font-semibold text-[#0F172A]">{recipient.label}</span>
                  <span className="flex flex-wrap justify-end gap-1.5">
                    {recipient.sends.map((send) => (
                      <span
                        key={send.label}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                          send.ok ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"
                        }`}
                      >
                        {send.ok ? <CheckCircle2 className="w-3 h-3" /> : <MinusCircle className="w-3 h-3" />}
                        {send.label}
                      </span>
                    ))}
                  </span>
                </li>
              ))}
            </ul>

            <p className="text-[11px] text-[#637381]">
              Grey means not sent: no phone or email on file, the channel is off, or the send failed.
            </p>

            <DialogFooter className="pt-2 border-t border-gray-100">
              <Button
                type="button"
                onClick={handleClose}
                className="h-9 px-5 rounded-lg text-xs font-medium bg-[#155DFC] hover:bg-blue-700 text-white"
              >
                Done
              </Button>
            </DialogFooter>
          </div>
        ) : (
        <form onSubmit={handleSubmit} className="p-6 md:p-7 space-y-5">
          <DialogHeader className="flex flex-row items-center gap-3.5 text-left border-b border-gray-100 pb-4">
            <div className="bg-blue-50 text-blue-600 p-2.5 rounded-full shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <DialogTitle className="text-lg font-bold text-[#212B36]">
                Send Delivery Reminder
              </DialogTitle>
              <p className="text-xs text-[#637381] mt-0.5">
                Notify the customer, project manager and installer now
              </p>
            </div>
          </DialogHeader>

          {/* Delivery Context Card */}
          <div className="bg-[#F8FAFC] border border-[#E2E8F0] rounded-xl p-3.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-[#64748B] font-medium">Delivery #:</span>
              <span className="font-semibold text-[#0F172A]">
                {deliveryNumber || deliveryId}
              </span>
            </div>
            {projectName && (
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-gray-400" /> Project:
                </span>
                <span className="font-semibold text-[#0F172A] truncate max-w-[240px]">
                  {projectName}
                </span>
              </div>
            )}
            {customerName && (
              <div className="flex items-center justify-between">
                <span className="text-[#64748B] font-medium flex items-center gap-1">
                  <User className="w-3.5 h-3.5 text-gray-400" /> Customer:
                </span>
                <span className="font-semibold text-[#0F172A] truncate max-w-[240px]">
                  {customerName}
                </span>
              </div>
            )}
          </div>

          {/* Channel Info Note */}
          <div className="flex items-start gap-2.5 bg-blue-50/60 border border-blue-100 text-blue-800 rounded-xl p-3 text-xs leading-relaxed">
            <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
            <p>
              The customer gets email, SMS and an in-app alert. The project manager and installer get email and SMS. Anyone without a phone or email on file is skipped.
            </p>
          </div>

          {errorMsg && (
            <div className="p-3 text-xs text-red-600 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          {/* Optional Message Field */}
          <div className="space-y-1.5 text-left">
            <div className="flex items-center justify-between">
              <Label htmlFor="reminder-message" className="text-xs font-semibold text-[#212B36]">
                Custom Message <span className="text-gray-400 font-normal">(Optional)</span>
              </Label>
              <span className="text-[11px] text-gray-400">
                {message.length} chars
              </span>
            </div>
            <Textarea
              id="reminder-message"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="e.g. Delivery arrives tomorrow morning. Please make sure the site is clear."
              rows={3}
              className="resize-none text-xs rounded-xl border-gray-200 focus:border-blue-500 focus:ring-blue-500"
            />
            <p className="text-[11px] text-[#637381]">
              Added to the top of every message. Leave empty to send the standard reminder.
            </p>
          </div>

          <DialogFooter className="flex items-center justify-end gap-2 pt-2 border-t border-gray-100">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={reminderMutation.isPending}
              className="h-9 px-4 rounded-lg text-xs font-medium border-gray-200 hover:bg-gray-50 text-gray-700"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={reminderMutation.isPending}
              className="h-9 px-4 rounded-lg text-xs font-medium bg-[#155DFC] hover:bg-blue-700 text-white gap-2 shadow-sm"
            >
              {reminderMutation.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Bell className="w-3.5 h-3.5" />
                  Send Reminder
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
