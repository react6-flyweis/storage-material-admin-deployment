import React, { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import Modal from "./Modal";
import { Button } from "@/components/ui/button";
import { useUpdateDeliveryDetailsMutation } from "@/modules/plant/freight.hooks";
import type { DeliveryStaffContact, DeliveryStaffRole } from "@/modules/plant/delivery-staff.api";
import {
  StaffContactFields,
  staffContactSchema,
  toContactFormValues,
  toContactPayload,
} from "@/plant/components/DeliveryStaffFields";

export type DeliveryStaffSlot = "projectManager" | "installer";

const SLOTS: Record<DeliveryStaffSlot, { role: DeliveryStaffRole; label: string }> = {
  projectManager: { role: "project_manager", label: "project manager" },
  installer: { role: "installer", label: "installer" },
};

/** One person; reminders need a phone or an email to reach them. */
const assignContactSchema = staffContactSchema.superRefine((value, ctx) => {
  if (!value.name.trim()) {
    ctx.addIssue({ code: "custom", path: ["name"], message: "Name is required" });
  }
  if (!value.phone.trim() && !value.email.trim()) {
    ctx.addIssue({
      code: "custom",
      path: ["phone"],
      message: "Add a phone or an email so they can get reminders",
    });
  }
});

// Only the slot being assigned is filled in; the other stays undefined.
const assignSchema = z.object({
  projectManager: assignContactSchema.optional(),
  installer: assignContactSchema.optional(),
});

type AssignFormValues = z.infer<typeof assignSchema>;

interface AssignDeliveryStaffDialogProps {
  /** Which person to assign; `null` keeps the dialog closed. */
  slot: DeliveryStaffSlot | null;
  onClose: () => void;
  onSaved?: () => void;
  deliveryId: string;
  deliveryNumber?: string;
  current?: DeliveryStaffContact | null;
}

/** Assigns or changes the project manager or installer on one delivery. */
const AssignDeliveryStaffDialog: React.FC<AssignDeliveryStaffDialogProps> = ({
  slot,
  onClose,
  onSaved,
  deliveryId,
  deliveryNumber,
  current,
}) => {
  const { mutateAsync: updateDeliveryDetails, isPending: isLoading } = useUpdateDeliveryDetailsMutation();
  const [errorMsg, setErrorMsg] = useState("");

  const methods = useForm<AssignFormValues>({ resolver: zodResolver(assignSchema) });
  const { handleSubmit, reset } = methods;

  useEffect(() => {
    if (slot) {
      reset({ [slot]: toContactFormValues(current) });
      setTimeout(() => setErrorMsg(""), 0);
    }
  }, [slot, current, reset]);

  if (!slot) return null;

  const { role, label } = SLOTS[slot];
  const isChange = Boolean(current?.name || current?.phone || current?.email);

  const handleSave = async (values: AssignFormValues) => {
    const contact = values[slot];
    if (!contact) return;
    setErrorMsg("");
    try {
      const person = toContactPayload(contact);
      // Only this person is sent, so locations, load fields and the reminder
      // schedule stay as they are.
      await updateDeliveryDetails({
        deliveryId,
        body: slot === "projectManager" ? { projectManager: person } : { installer: person },
      });
      onSaved?.();
      onClose();
    } catch (err: unknown) {
      console.error(err);
      const apiError = err as { response?: { data?: { message?: string } } };
      setErrorMsg(apiError?.response?.data?.message || `Failed to assign the ${label}. Please try again.`);
    }
  };

  return (
    <Modal isOpen onClose={onClose} hideHeader width="max-w-[520px]">
      <FormProvider {...methods}>
        <div className="space-y-6 font-inter">
          <div className="border-b border-gray-100 pb-4">
            <h2 className="text-xl font-semibold text-[#212B36]">
              {isChange ? "Change" : "Assign"} {label}
            </h2>
            <p className="text-sm text-[#637381]">
              They get reminders before delivery #{deliveryNumber || deliveryId}. Search saved contacts or
              enter someone new.
            </p>
          </div>

          <StaffContactFields name={slot} role={role} />

          {errorMsg && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg">
              {errorMsg}
            </div>
          )}

          <div className="flex justify-end items-center gap-3 pt-4 border-t border-gray-100">
            <Button variant="outline" onClick={onClose} disabled={isLoading}>
              Cancel
            </Button>
            <Button
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
              onClick={handleSubmit(handleSave)}
              disabled={isLoading}
            >
              {isLoading ? "Saving..." : isChange ? "Save" : "Assign"}
            </Button>
          </div>
        </div>
      </FormProvider>
    </Modal>
  );
};

export default AssignDeliveryStaffDialog;
