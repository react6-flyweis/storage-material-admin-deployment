import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
  Sheet,
  SheetContent,
  SheetTitle,
} from "@/components/ui/sheet";
import { CalendarIcon, X, Loader2 } from "lucide-react";
import { toast } from "sonner";
import type {
  ConstructionDeliveryCard,
  ProjectCalendarItem,
  UpdateDeliveryPayload,
} from "../../construction.api";
import {
  useCreateDeliveryMutation,
  useUpdateConstructionDeliveryMutation,
} from "../../construction.hooks";
import ProjectSelector from "../common/ProjectSelector";
import DeliveryStaffFields, {
  buildDeliveryStaffPayload,
  deliveryStaffShape,
  getDeliveryStaffFormValues,
  type DeliveryStaffFormValues,
} from "@/plant/components/DeliveryStaffFields";
import type { DeliveryStaffContact } from "@/modules/plant/delivery-staff.api";
import { toDateInputValue } from "@/utils/deliveryDate";

const deliveryStaffSchema = z.object(deliveryStaffShape);

const hasStaffContact = (contact: DeliveryStaffContact) =>
  Boolean(contact.name || contact.phone || contact.email);

const getEditableFields = (delivery: ConstructionDeliveryCard) => ({
  title: delivery.title || delivery.loadDescription || "",
  sectionLocation: delivery.deliveryLocation || "",
  deliveryDate: toDateInputValue(delivery.schedule?.deliveryDate),
  description: delivery.description || "",
  notes: delivery.stagingArea || "",
});

/** Only what differs from the saved delivery; cleared text is sent as "". */
const getChangedFields = (
  delivery: ConstructionDeliveryCard,
  next: Required<UpdateDeliveryPayload>
): UpdateDeliveryPayload => {
  const saved: Required<UpdateDeliveryPayload> = {
    ...getEditableFields(delivery),
    ...buildDeliveryStaffPayload(getDeliveryStaffFormValues(delivery)),
  };
  const changed: UpdateDeliveryPayload = Object.fromEntries(
    (Object.keys(next) as (keyof UpdateDeliveryPayload)[])
      .filter((key) => JSON.stringify(next[key]) !== JSON.stringify(saved[key]))
      .map((key) => [key, next[key]])
  );

  if (!delivery.staffReminder && (changed.projectManager || changed.installer)) {
    changed.staffReminder = next.staffReminder;
  }
  return changed;
};

interface AddDeliveryFormValues {
  title: string;
  leadId: string;
  sectionLocation: string;
  deliveryDate: string;
  description: string;
  notes: string;
}

interface AddDeliverySheetProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  projects?: ProjectCalendarItem[];
  defaultDate?: string;
  onSave?: (deliveryData: AddDeliveryFormValues) => void;
  /** Delivery to edit; leave out to add a new one. */
  delivery?: ConstructionDeliveryCard;
}

export default function AddDeliverySheet({ isOpen, onOpenChange, ...formProps }: AddDeliverySheetProps) {
  return (
    <Sheet open={isOpen} onOpenChange={onOpenChange}>
      <SheetContent
        // Escape closes an open suggestion list first, not the whole form.
        onEscapeKeyDown={(e) => {
          const open = e.target instanceof HTMLElement && e.target.getAttribute("aria-expanded") === "true";
          if (open) e.preventDefault();
        }}
        side="right"
        showCloseButton={false}
        className="w-full sm:max-w-[480px] p-0 flex flex-col bg-white border-l shadow-2xl z-50 overflow-hidden"
      >
        <AddDeliveryForm onOpenChange={onOpenChange} {...formProps} />
      </SheetContent>
    </Sheet>
  );
}

type AddDeliveryFormProps = Omit<AddDeliverySheetProps, "isOpen">;

function AddDeliveryForm({
  onOpenChange,
  defaultDate = "2026-08-15",
  onSave,
  delivery: openedDelivery,
}: AddDeliveryFormProps) {
  const [delivery] = useState(openedDelivery);
  const isEdit = Boolean(delivery);
  const initial = delivery ? getEditableFields(delivery) : null;
  const [title, setTitle] = useState(initial?.title ?? "");
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [sectionLocation, setSectionLocation] = useState(initial?.sectionLocation ?? "");
  const [deliveryDate, setDeliveryDate] = useState(initial ? initial.deliveryDate : defaultDate);
  const [description, setDescription] = useState(initial?.description ?? "");
  const [notes, setNotes] = useState(initial?.notes ?? "");

  const staffForm = useForm<DeliveryStaffFormValues>({
    resolver: zodResolver(deliveryStaffSchema),
    defaultValues: getDeliveryStaffFormValues(delivery),
    mode: "onTouched",
  });

  const createDeliveryMutation = useCreateDeliveryMutation();
  const updateDeliveryMutation = useUpdateConstructionDeliveryMutation();
  const isPending = createDeliveryMutation.isPending || updateDeliveryMutation.isPending;

  const handleClose = () => {
    onOpenChange(false);
  };

  const onSaved = (message: string, staff: ReturnType<typeof buildDeliveryStaffPayload>) => {
    const willRemind =
      staff.staffReminder.enabled !== false &&
      [staff.projectManager, staff.installer].some((c) => c.phone || c.email);
    toast.success(
      willRemind
        ? `${message}. Reminders to the project manager and installer are sent automatically.`
        : message
    );
  };

  const onError = (err: unknown) => {
    const errorMsg =
      (err as { response?: { data?: { message?: string } }; message?: string })?.response?.data?.message ||
      (err as { message?: string })?.message ||
      `Failed to ${isEdit ? "update" : "add"} delivery`;
    toast.error(errorMsg);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!isEdit && !title.trim()) {
      toast.error("Title is required");
      return;
    }
    if (!isEdit && !selectedLeadId) {
      toast.error("Please select a project");
      return;
    }
    if (!isEdit && !sectionLocation.trim()) {
      toast.error("Section/Location is required");
      return;
    }
    if (!deliveryDate) {
      toast.error("Delivery date is required");
      return;
    }
    if (!(await staffForm.trigger(undefined, { shouldFocus: true }))) return;

    const staff = buildDeliveryStaffPayload(staffForm.getValues());
    const fields = {
      title: title.trim(),
      sectionLocation: sectionLocation.trim(),
      deliveryDate,
      description: description.trim(),
      notes: notes.trim(),
    };

    if (delivery) {
      const payload = getChangedFields(delivery, { ...fields, ...staff });
      if (Object.keys(payload).length === 0) {
        toast("No changes to save");
        return;
      }
      updateDeliveryMutation.mutate(
        { deliveryId: delivery.deliveryId, payload },
        {
          onSuccess: (res) => {
            onSaved(res?.message || "Delivery updated", staff);
            onOpenChange(false);
          },
          onError,
        }
      );
      return;
    }

    const payload = {
      ...fields,
      leadId: selectedLeadId,
      ...(hasStaffContact(staff.projectManager) && { projectManager: staff.projectManager }),
      ...(hasStaffContact(staff.installer) && { installer: staff.installer }),
      staffReminder: staff.staffReminder,
    };

    createDeliveryMutation.mutate(payload, {
      onSuccess: (res) => {
        onSaved(res?.message || "Delivery added successfully!", staff);
        onSave?.({ ...fields, leadId: selectedLeadId });
        onOpenChange(false);
      },
      onError,
    });
  };

  return (
    <>
        {/* Custom Header matching visual design with close icon */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <SheetTitle className="text-xl font-bold text-gray-900">
            {isEdit ? "Edit Delivery" : "Add Delivery"}
          </SheetTitle>
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="text-gray-400 hover:text-gray-600 transition-colors p-1 rounded-md"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          <h3 className="text-base font-bold text-gray-800">
            Delivery Information
          </h3>

          <form id="add-delivery-form" onSubmit={handleSubmit} className="space-y-5">
            {/* Title */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Title {!isEdit && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                placeholder="Enter delivery title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 transition-colors"
              />
            </div>

            {/* Project Dropdown */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Project {!isEdit && <span className="text-red-500">*</span>}
              </label>
              {delivery ? (
                <p className="w-full bg-gray-50 border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-700">
                  {delivery.project?.projectName || delivery.project?.jobId || "—"}
                </p>
              ) : (
                <ProjectSelector
                  value={selectedLeadId}
                  onValueChange={setSelectedLeadId}
                  placeholder="Select Project"
                />
              )}
            </div>

            {/* Section/Location */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Section/Location {!isEdit && <span className="text-red-500">*</span>}
              </label>
              <input
                type="text"
                placeholder="e.g. Building A - Front Elevation"
                value={sectionLocation}
                onChange={(e) => setSectionLocation(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 transition-colors"
              />
            </div>

            {/* Delivery Date */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Delivery Date <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="date"
                  value={deliveryDate}
                  onChange={(e) => setDeliveryDate(e.target.value)}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 focus:outline-none focus:border-blue-600 transition-colors"
                />
                <CalendarIcon className="w-4 h-4 text-gray-700 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Description (optional) */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Description (optional)
              </label>
              <textarea
                rows={3}
                placeholder="Enter delivery description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 transition-colors resize-none"
              />
            </div>

            {/* Notes (optional) */}
            <div>
              <label className="block text-sm font-semibold text-gray-900 mb-1.5">
                Notes (optional)
              </label>
              <textarea
                rows={3}
                placeholder="Enter any additional notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-white border border-gray-200 rounded-lg px-3.5 py-2.5 text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-blue-600 transition-colors resize-none"
              />
            </div>

            {/* Project manager, installer and reminders */}
            <div className="border-b border-gray-100 pb-3 pt-2">
              <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Delivery Staff &amp; Reminders
              </h3>
            </div>
            <FormProvider {...staffForm}>
              <DeliveryStaffFields contactsSource="construction" />
            </FormProvider>
          </form>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-gray-100 bg-white grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={handleClose}
            disabled={isPending}
            className="w-full py-2.5 px-4 border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:bg-gray-50 transition-colors text-center disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="add-delivery-form"
            disabled={isPending}
            className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold shadow-sm transition-colors text-center disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isPending && (
              <Loader2 className="w-4 h-4 animate-spin" />
            )}
            {isEdit ? "Save Changes" : "Save Delivery"}
          </button>
        </div>
    </>
  );
}
