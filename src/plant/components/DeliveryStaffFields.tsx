/* eslint-disable react-refresh/only-export-components */
import React, { useEffect, useId, useState } from "react";
import { Controller, useFormContext, useWatch } from "react-hook-form";
import * as z from "zod";
import { AlertCircle, AlertTriangle, BookUser, Loader2, Mail, Phone, Smartphone, User } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useDeliveryStaffContactsQuery } from "@/modules/plant/deliveries.hooks";
import {
  DEFAULT_STAFF_REMINDER,
  type DeliveryStaffContact,
  type DeliveryStaffContactsSource,
  type DeliveryStaffRole,
  type SavedDeliveryStaffContact,
  type StaffReminder,
} from "@/modules/plant/delivery-staff.api";

// ---------------------------------------------------------------------------
// Form schema + value helpers
// ---------------------------------------------------------------------------

const E164_REGEX = /^\+[1-9]\d{6,14}$/;

/** Strips spaces, dashes, dots and brackets so "+1 (555) 123-4567" passes. */
const normalizePhone = (value: string) => value.replace(/[\s().-]/g, "");

export const staffContactSchema = z.object({
  directoryContactId: z.string().nullable(),
  name: z.string().trim(),
  phone: z
    .string()
    .trim()
    .refine((v) => !v || E164_REGEX.test(normalizePhone(v)), {
      message: "Use international format, e.g. +15551234567",
    }),
  email: z
    .string()
    .trim()
    .refine((v) => !v || z.email().safeParse(v).success, {
      message: "Enter a valid email address",
    }),
});

/** Parses "3, 2, 1" into [3, 2, 1]; returns null if any entry is invalid. */
const parseReminderDays = (input: string): number[] | null => {
  const parts = input
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0) return null;
  const days = parts.map(Number);
  if (days.some((d) => !Number.isInteger(d) || d < 1 || d > 60)) return null;
  return Array.from(new Set(days)).sort((a, b) => b - a);
};

const reminderSchema = z
  .object({
    enabled: z.boolean(),
    dailyUntilDelivery: z.boolean(),
    daysBeforeStart: z.string(),
    reminderDays: z.string(),
    channels: z.object({ email: z.boolean(), sms: z.boolean() }),
  })
  .superRefine((value, ctx) => {
    if (!value.enabled) return;

    if (value.dailyUntilDelivery) {
      const days = Number(value.daysBeforeStart);
      if (!value.daysBeforeStart.trim() || !Number.isInteger(days) || days < 1 || days > 60) {
        ctx.addIssue({
          code: "custom",
          path: ["daysBeforeStart"],
          message: "Enter a whole number from 1 to 60",
        });
      }
    } else if (!parseReminderDays(value.reminderDays)) {
      ctx.addIssue({
        code: "custom",
        path: ["reminderDays"],
        message: "Enter days from 1 to 60, separated by commas (e.g. 3, 2, 1)",
      });
    }

    if (!value.channels.email && !value.channels.sms) {
      ctx.addIssue({
        code: "custom",
        path: ["channels"],
        message: "Choose at least one channel",
      });
    }
  });

/** Spread into a form's `z.object({...})` to add the staff fields. */
export const deliveryStaffShape = {
  projectManager: staffContactSchema,
  installer: staffContactSchema,
  staffReminder: reminderSchema,
};

export type StaffContactFormValues = z.infer<typeof staffContactSchema>;
export type StaffReminderFormValues = z.infer<typeof reminderSchema>;

export interface DeliveryStaffFormValues {
  projectManager: StaffContactFormValues;
  installer: StaffContactFormValues;
  staffReminder: StaffReminderFormValues;
}

export const toContactFormValues = (contact?: DeliveryStaffContact | null): StaffContactFormValues => ({
  directoryContactId: contact?.directoryContactId || null,
  name: contact?.name || "",
  phone: contact?.phone || "",
  email: contact?.email || "",
});

/** Form defaults from a delivery; new deliveries get the default schedule. */
export function getDeliveryStaffFormValues(delivery?: {
  projectManager?: DeliveryStaffContact | null;
  installer?: DeliveryStaffContact | null;
  staffReminder?: StaffReminder | null;
}): DeliveryStaffFormValues {
  const reminder = delivery?.staffReminder || {};
  const offsets = reminder.reminderDayOffsets?.length
    ? reminder.reminderDayOffsets
    : DEFAULT_STAFF_REMINDER.reminderDayOffsets;

  return {
    projectManager: toContactFormValues(delivery?.projectManager),
    installer: toContactFormValues(delivery?.installer),
    staffReminder: {
      enabled: reminder.enabled ?? DEFAULT_STAFF_REMINDER.enabled,
      dailyUntilDelivery: reminder.dailyUntilDelivery ?? DEFAULT_STAFF_REMINDER.dailyUntilDelivery,
      daysBeforeStart: String(reminder.daysBeforeStart ?? DEFAULT_STAFF_REMINDER.daysBeforeStart),
      reminderDays: offsets.join(", "),
      channels: {
        email: reminder.channels?.email ?? DEFAULT_STAFF_REMINDER.channels.email,
        sms: reminder.channels?.sms ?? DEFAULT_STAFF_REMINDER.channels.sms,
      },
    },
  };
}

export const toContactPayload = (contact: StaffContactFormValues): DeliveryStaffContact => ({
  directoryContactId: contact.directoryContactId || null,
  name: contact.name.trim(),
  phone: normalizePhone(contact.phone.trim()),
  email: contact.email.trim().toLowerCase(),
});

/** API body fields (`projectManager`, `installer`, `staffReminder`) from form values. */
export function buildDeliveryStaffPayload(values: DeliveryStaffFormValues): {
  projectManager: DeliveryStaffContact;
  installer: DeliveryStaffContact;
  staffReminder: StaffReminder;
} {
  const { staffReminder: r } = values;
  const offsets = parseReminderDays(r.reminderDays);

  return {
    projectManager: toContactPayload(values.projectManager),
    installer: toContactPayload(values.installer),
    staffReminder: {
      enabled: r.enabled,
      daysBeforeStart: Number(r.daysBeforeStart) || DEFAULT_STAFF_REMINDER.daysBeforeStart,
      dailyUntilDelivery: r.dailyUntilDelivery,
      ...(offsets ? { reminderDayOffsets: offsets } : {}),
      channels: { email: r.channels.email, sms: r.channels.sms },
    },
  };
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

const inputClass =
  "w-full pl-11 pr-4 py-3 bg-white border border-[#E2E4E6] rounded-md text-sm font-inter focus:outline-none focus:ring-1 focus:ring-[#0043CE] aria-invalid:border-red-400";
const labelClass = "text-sm font-inter font-semibold text-[#212B36]";

const FieldError = ({ message }: { message?: string }) =>
  message ? <p className="text-xs text-red-500 mt-1">{message}</p> : null;

function useDebouncedValue<T>(value: T, delay: number): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}

interface StaffContactFieldsProps {
  name: "projectManager" | "installer";
  role: DeliveryStaffRole;
  /** Heading above the fields; leave out when the surrounding dialog already names the role. */
  title?: string;
  /** Which module's saved-contact directory to search. */
  contactsSource?: DeliveryStaffContactsSource;
}

/** Name (with saved-contact suggestions), phone and email for one staff member. */
export function StaffContactFields({ name, role, title, contactsSource = "plant" }: StaffContactFieldsProps) {
  const {
    control,
    setValue,
    formState: { errors },
  } = useFormContext<DeliveryStaffFormValues>();
  const listId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const nameValue = useWatch({ control, name: `${name}.name` }) || "";
  const directoryContactId = useWatch({ control, name: `${name}.directoryContactId` });
  const debouncedSearch = useDebouncedValue(nameValue.trim(), 300);

  const { data, isFetching, isError } = useDeliveryStaffContactsQuery(
    { role, search: debouncedSearch || undefined },
    { enabled: isOpen, source: contactsSource }
  );
  const contacts = data?.data?.contacts ?? [];
  const fieldErrors = errors[name];

  const clearDirectoryLink = () => {
    if (directoryContactId) setValue(`${name}.directoryContactId`, null);
  };

  const selectContact = (contact: SavedDeliveryStaffContact) => {
    const opts = { shouldDirty: true, shouldValidate: true };
    setValue(`${name}.directoryContactId`, contact._id, opts);
    setValue(`${name}.name`, contact.name || "", opts);
    setValue(`${name}.phone`, contact.phone || "", opts);
    setValue(`${name}.email`, contact.email || "", opts);
    setIsOpen(false);
    setActiveIndex(-1);
  };

  const handleNameKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || contacts.length === 0) {
      if (e.key === "ArrowDown") setIsOpen(true);
      return;
    }
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % contacts.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (i <= 0 ? contacts.length - 1 : i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0) {
      e.preventDefault();
      selectContact(contacts[activeIndex]);
    } else if (e.key === "Escape") {
      setIsOpen(false);
    }
  };

  return (
    <div className="space-y-3">
      {(title || directoryContactId) && (
        <div className="flex items-center justify-between gap-2">
          {title && <h4 className="text-sm font-bold text-[#212B36]">{title}</h4>}
          {directoryContactId && (
            <span className="ml-auto inline-flex items-center gap-1 text-[11px] font-medium text-[#1E51A4] bg-[#E8F1FF] px-2 py-0.5 rounded-full">
              <BookUser size={12} /> Saved contact
            </span>
          )}
        </div>
      )}

      <Controller
        control={control}
        name={`${name}.name`}
        render={({ field }) => (
          <div className="space-y-1.5">
            <label htmlFor={`${listId}-name`} className={labelClass}>
              Name
            </label>
            <div className="relative">
              <User size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#919EAB]" />
              <input
                id={`${listId}-name`}
                type="text"
                autoComplete="off"
                role="combobox"
                aria-expanded={isOpen}
                aria-controls={listId}
                aria-autocomplete="list"
                placeholder="Type to search saved contacts"
                {...field}
                onChange={(e) => {
                  field.onChange(e);
                  clearDirectoryLink();
                  setIsOpen(true);
                  setActiveIndex(-1);
                }}
                onFocus={() => setIsOpen(true)}
                onBlur={() => {
                  field.onBlur();
                  setIsOpen(false);
                }}
                onKeyDown={handleNameKeyDown}
                className={inputClass}
              />

              {isOpen && (
                <ul
                  id={listId}
                  role="listbox"
                  className="absolute z-20 mt-1 w-full max-h-56 overflow-y-auto bg-white border border-gray-100 rounded-lg shadow-lg py-1 text-sm"
                >
                  {isFetching && contacts.length === 0 ? (
                    <li className="flex items-center gap-2 px-4 py-2.5 text-[#637381]">
                      <Loader2 size={14} className="animate-spin" /> Searching saved contacts…
                    </li>
                  ) : contacts.length === 0 && isError ? (
                    <li className="px-4 py-2.5 text-[#637381]">
                      Couldn't load saved contacts. You can still type the details.
                    </li>
                  ) : contacts.length === 0 ? (
                    <li className="px-4 py-2.5 text-[#637381]">
                      No saved contacts found. New details are saved when you save the delivery.
                    </li>
                  ) : (
                    contacts.map((contact, index) => (
                      <li
                        key={contact._id}
                        role="option"
                        aria-selected={index === activeIndex}
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => selectContact(contact)}
                        className={`px-4 py-2 cursor-pointer ${
                          index === activeIndex ? "bg-[#E8F1FF]" : "hover:bg-gray-50"
                        }`}
                      >
                        <p className="font-semibold text-[#212B36]">{contact.name || "Unnamed"}</p>
                        <p className="text-xs text-[#637381] truncate">
                          {[contact.phone, contact.email].filter(Boolean).join(" · ") || "No phone or email"}
                        </p>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
            <FieldError message={fieldErrors?.name?.message} />
          </div>
        )}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Controller
          control={control}
          name={`${name}.phone`}
          render={({ field }) => (
            <div className="space-y-1.5">
              <label htmlFor={`${listId}-phone`} className={labelClass}>
                Phone
              </label>
              <div className="relative">
                <Phone size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#919EAB]" />
                <input
                  id={`${listId}-phone`}
                  type="tel"
                  placeholder="+15551234567"
                  aria-invalid={!!fieldErrors?.phone}
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    clearDirectoryLink();
                  }}
                  className={inputClass}
                />
              </div>
              <FieldError message={fieldErrors?.phone?.message} />
            </div>
          )}
        />

        <Controller
          control={control}
          name={`${name}.email`}
          render={({ field }) => (
            <div className="space-y-1.5">
              <label htmlFor={`${listId}-email`} className={labelClass}>
                Email
              </label>
              <div className="relative">
                <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-[#919EAB]" />
                <input
                  id={`${listId}-email`}
                  type="email"
                  placeholder="name@company.com"
                  aria-invalid={!!fieldErrors?.email}
                  {...field}
                  onChange={(e) => {
                    field.onChange(e);
                    clearDirectoryLink();
                  }}
                  className={inputClass}
                />
              </div>
              <FieldError message={fieldErrors?.email?.message} />
            </div>
          )}
        />
      </div>
    </div>
  );
}

type ReminderPresetKey = "daily_3" | "daily_7" | "d3_2_1";

const REMINDER_PRESETS: Record<
  ReminderPresetKey,
  { label: string; daily: boolean; start: number; days: number[] }
> = {
  daily_3: { label: "Daily from 3 days", daily: true, start: 3, days: [3, 2, 1] },
  daily_7: { label: "Daily from 1 week", daily: true, start: 7, days: [3, 2, 1] },
  d3_2_1: { label: "Day 3, 2, 1", daily: false, start: 3, days: [3, 2, 1] },
};

/** Which preset the current values match, or "custom". */
const detectReminderPreset = (r: StaffReminderFormValues): ReminderPresetKey | "custom" => {
  for (const [key, preset] of Object.entries(REMINDER_PRESETS) as [ReminderPresetKey, (typeof REMINDER_PRESETS)[ReminderPresetKey]][]) {
    if (preset.daily !== r.dailyUntilDelivery) continue;
    if (preset.daily && Number(r.daysBeforeStart) === preset.start) return key;
    if (!preset.daily && parseReminderDays(r.reminderDays)?.join(",") === preset.days.join(",")) return key;
  }
  return "custom";
};

/** Allow only digits, commas and spaces (same as the follow-up config). */
const sanitizeDaysInput = (value: string) => value.replace(/[^0-9,\s]/g, "");

const dayLabel = (days: number) => `${days} day${days === 1 ? "" : "s"} before`;

/** Badge hints previewing when reminders go out. */
const getScheduleHints = (r: StaffReminderFormValues): string[] => {
  if (r.dailyUntilDelivery) {
    const start = Number(r.daysBeforeStart);
    if (!Number.isInteger(start) || start < 1 || start > 60) return [];
    const days =
      start <= 7
        ? Array.from({ length: start }, (_, i) => dayLabel(start - i))
        : [dayLabel(start), dayLabel(start - 1), "… every day …", dayLabel(1)];
    return [...days, "Delivery day"];
  }
  return (parseReminderDays(r.reminderDays) ?? []).map(dayLabel);
};

const hintBadgeClass =
  "text-[11px] bg-blue-50 text-blue-700 border border-blue-200 font-normal px-2.5 py-0.5";

const InlineError = ({ message }: { message?: string }) =>
  message ? (
    <p className="text-[11px] text-red-600 font-medium flex items-center gap-1">
      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
      {message}
    </p>
  ) : null;

/** Reminder on/off, schedule and channels — same layout as the auto follow-up config. */
function StaffReminderFields() {
  const {
    control,
    setValue,
    getValues,
    formState: { errors },
  } = useFormContext<DeliveryStaffFormValues>();
  const reminderErrors = errors.staffReminder;

  const [reminder, pm, installer] = useWatch({
    control,
    name: ["staffReminder", "projectManager", "installer"],
  });
  const [isCustom, setIsCustom] = useState(
    () => detectReminderPreset(getValues("staffReminder")) === "custom"
  );

  const activePreset = isCustom ? "custom" : detectReminderPreset(reminder);
  const hints = getScheduleHints(reminder);
  const hasReachableStaff = [pm, installer].some((c) => c?.phone?.trim() || c?.email?.trim());

  const applyPreset = (key: ReminderPresetKey) => {
    const preset = REMINDER_PRESETS[key];
    const opts = { shouldDirty: true, shouldValidate: true };
    setValue("staffReminder.dailyUntilDelivery", preset.daily, opts);
    setValue("staffReminder.daysBeforeStart", String(preset.start), opts);
    setValue("staffReminder.reminderDays", preset.days.join(", "), opts);
    setIsCustom(false);
  };

  const pillClass = (selected: boolean) =>
    `text-[11px] px-2 py-0.5 rounded cursor-pointer ${
      selected
        ? "text-blue-600 bg-blue-50 border border-blue-200/60 font-medium"
        : "text-gray-600 hover:text-gray-800 bg-gray-100"
    }`;

  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white space-y-4">
      <div className="flex items-center justify-between gap-4 pb-3 border-b border-gray-100">
        <div>
          <h4 className="text-sm font-semibold text-gray-900">Automatic Reminders</h4>
          <p className="text-xs text-gray-500">
            Email and text the project manager and installer before delivery day
          </p>
        </div>
        <Controller
          control={control}
          name="staffReminder.enabled"
          render={({ field }) => (
            <Switch
              checked={field.value}
              onCheckedChange={field.onChange}
              aria-label="Automatic reminders"
            />
          )}
        />
      </div>

      {reminder.enabled && (
        <>
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label className="text-xs text-gray-700 font-medium">Reminder Schedule</Label>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(REMINDER_PRESETS) as ReminderPresetKey[]).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => applyPreset(key)}
                    className={pillClass(activePreset === key)}
                  >
                    {REMINDER_PRESETS[key].label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setIsCustom(true)}
                  className={pillClass(activePreset === "custom")}
                >
                  Custom
                </button>
              </div>
            </div>

            {activePreset === "custom" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="space-y-1.5">
                  <Label className="text-xs text-gray-700">Repeat</Label>
                  <Controller
                    control={control}
                    name="staffReminder.dailyUntilDelivery"
                    render={({ field }) => (
                      <Select
                        value={field.value ? "daily" : "specific"}
                        onValueChange={(v) => field.onChange(v === "daily")}
                      >
                        <SelectTrigger className="bg-white text-xs w-full">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="daily" className="text-xs">
                            Every day until delivery
                          </SelectItem>
                          <SelectItem value="specific" className="text-xs">
                            Specific days only
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  />
                </div>

                {reminder.dailyUntilDelivery ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="staff-reminder-start" className="text-xs text-gray-700">
                      Start (Days Before Delivery)
                    </Label>
                    <Controller
                      control={control}
                      name="staffReminder.daysBeforeStart"
                      render={({ field }) => (
                        <Input
                          id="staff-reminder-start"
                          type="number"
                          min={1}
                          max={60}
                          placeholder="e.g. 3"
                          {...field}
                          className={`text-xs bg-white ${
                            reminderErrors?.daysBeforeStart ? "border-red-500 focus-visible:ring-red-500" : ""
                          }`}
                        />
                      )}
                    />
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <Label htmlFor="staff-reminder-days" className="text-xs text-gray-700">
                      Days Before Delivery (comma-separated)
                    </Label>
                    <Controller
                      control={control}
                      name="staffReminder.reminderDays"
                      render={({ field }) => (
                        <Input
                          id="staff-reminder-days"
                          type="text"
                          placeholder="e.g. 3, 2, 1"
                          {...field}
                          onChange={(e) => field.onChange(sanitizeDaysInput(e.target.value))}
                          className={`text-xs bg-white font-mono ${
                            reminderErrors?.reminderDays ? "border-red-500 focus-visible:ring-red-500" : ""
                          }`}
                        />
                      )}
                    />
                  </div>
                )}
              </div>
            )}

            <InlineError
              message={
                reminder.dailyUntilDelivery
                  ? reminderErrors?.daysBeforeStart?.message
                  : reminderErrors?.reminderDays?.message
              }
            />

            {hints.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {hints.map((hint, idx) => (
                  <Badge key={`${hint}-${idx}`} variant="secondary" className={hintBadgeClass}>
                    {hint}
                  </Badge>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <Label className="text-xs text-gray-700 font-medium">Channels</Label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(
                [
                  { key: "sms", label: "SMS Notifications", desc: "Send text messages", Icon: Smartphone },
                  { key: "email", label: "Email Notifications", desc: "Send email updates", Icon: Mail },
                ] as const
              ).map(({ key, label, desc, Icon }) => (
                <div
                  key={key}
                  className="flex items-center justify-between p-3 rounded-lg border border-gray-100 bg-gray-50/50"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                      <Icon className="w-4 h-4" />
                    </div>
                    <div>
                      <p className="text-xs font-medium text-gray-900">{label}</p>
                      <p className="text-[11px] text-gray-500">{desc}</p>
                    </div>
                  </div>
                  <Controller
                    control={control}
                    name={`staffReminder.channels.${key}`}
                    render={({ field }) => (
                      <Switch checked={field.value} onCheckedChange={field.onChange} aria-label={label} />
                    )}
                  />
                </div>
              ))}
            </div>
            <InlineError message={reminderErrors?.channels?.message} />
          </div>

          {!hasReachableStaff && (
            <div className="bg-amber-50 border border-amber-200 text-amber-800 text-xs px-3.5 py-2.5 rounded-lg flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              Add a phone or email for the project manager or installer. Without one, no reminders go out.
            </div>
          )}
        </>
      )}
    </div>
  );
}

/**
 * Project manager, installer and reminder schedule for a delivery.
 * Must be rendered inside a `FormProvider` whose values include `DeliveryStaffFormValues`.
 */
export default function DeliveryStaffFields({
  contactsSource = "plant",
}: {
  contactsSource?: DeliveryStaffContactsSource;
}) {
  return (
    <div className="space-y-6">
      <StaffContactFields
        name="projectManager"
        role="project_manager"
        title="Project Manager"
        contactsSource={contactsSource}
      />
      <div className="border-t border-gray-100" />
      <StaffContactFields
        name="installer"
        role="installer"
        title="Installer"
        contactsSource={contactsSource}
      />
      <StaffReminderFields />
    </div>
  );
}
