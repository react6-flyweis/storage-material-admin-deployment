import { useState, useEffect } from "react";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, Controller } from "react-hook-form";
import { Button } from "@/components/ui/button";
import SuccessDialog from "@/components/success-dialog";
import { useCreateAdminEmployeeMutation } from "@/modules/employees/employees.hooks";
import { useRolesQuery } from "@/modules/roles/roles.hooks";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
// import { FieldGroup, FieldLegend, FieldSeparator } from "@/components/ui/field";
import { Eye, EyeOff, Plus } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-error";

const permissionItem = z.object({
  main: z.boolean().optional(),
  view: z.boolean().optional(),
  edit: z.boolean().optional(),
  delete: z.boolean().optional(),
});

const permissionsSchema = z.object({
  lead_access: permissionItem.optional(),
  follow_ups_access: permissionItem.optional(),
  reports_access: permissionItem.optional(),
  ai_support_access: permissionItem.optional(),
  settings_access: permissionItem.optional(),
  employees: permissionItem.optional(),
  tax_report: permissionItem.optional(),
  insights: permissionItem.optional(),
  add_new_lead: permissionItem.optional(),
  schedule_meeting: permissionItem.optional(),
  generate_report: permissionItem.optional(),
});

// type PermissionKey = keyof z.infer<typeof permissionsSchema>;

// const PERMISSIONS: { key: PermissionKey; label: string }[] = [
//   { key: "lead_access", label: "Lead access" },
//   { key: "follow_ups_access", label: "Follow-ups Access" },
//   { key: "reports_access", label: "Reports Access" },
//   { key: "ai_support_access", label: "AI Support Access" },
//   { key: "settings_access", label: "Settings Access" },
//   { key: "employees", label: "Employees" },
//   { key: "tax_report", label: "Tax & Report" },
//   { key: "insights", label: "Insights" },
//   { key: "add_new_lead", label: "Add new lead" },
//   { key: "schedule_meeting", label: "Schedule meeting" },
//   { key: "generate_report", label: "Generate Report" },
// ];

const addEmployeeSchema = z
  .object({
    name: z.string().min(1, "Full name is required"),
    email: z.string().email("Invalid email address"),
    phone: z.string().optional(),
    role: z.string().min(1, "Role is required"),
    status: z.enum(["active", "inactive"]).optional(),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm password is required"),
    permissions: permissionsSchema.optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords don't match",
    path: ["confirmPassword"],
  });

type AddEmployeeForm = z.infer<typeof addEmployeeSchema>;

type AddEmployeeDialogProps = {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  initialValues?: Partial<AddEmployeeForm>;
  hideTrigger?: boolean;
};

const defaultFormValues: AddEmployeeForm = {
  name: "",
  email: "",
  phone: "",
  role: "",
  status: "active",
  password: "",
  confirmPassword: "",
  permissions: {},
};

export function AddEmployeeDialog({
  open: controlledOpen,
  onOpenChange,
  initialValues,
  hideTrigger = false,
}: AddEmployeeDialogProps) {
  const isControlled = controlledOpen !== undefined;
  const [openState, setOpenState] = useState<boolean>(controlledOpen ?? false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const open = isControlled ? (controlledOpen as boolean) : openState;

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddEmployeeForm>({
    resolver: zodResolver(addEmployeeSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      role: "",
      status: "active",
      password: "",
      confirmPassword: "",
      permissions: {},
    },
  });

  useEffect(() => {
    if (open && initialValues) {
      reset({ ...defaultFormValues, ...initialValues });
    }
  }, [open, initialValues, reset]);

  const setOpen = (val: boolean) => {
    if (!isControlled) setOpenState(val);
    if (onOpenChange) onOpenChange(val);
  };

  const createEmployeeMutation = useCreateAdminEmployeeMutation();
  const { data: rolesResponse } = useRolesQuery();
  const customRoles = (rolesResponse?.data?.roles ?? []).filter(
    (role) => !role.isSystem,
  );

  const onSubmit = (data: AddEmployeeForm) => {
    const formattedRole = data.role.startsWith("custom:")
      ? data.role
      : data.role.toLowerCase();

    createEmployeeMutation.mutate(
      {
        name: data.name,
        email: data.email,
        password: data.password,
        phone: data.phone,
        role: formattedRole,
        isActive: data.status ? data.status === "active" : true,
        permissions: data.permissions,
      },
      {
        onSuccess: () => {
          reset();
          setOpen(false);
          setShowSuccess(true);
        },
        onError: (err) => {
          const errorMessage = getApiErrorMessage(
            err,
            "Failed to add employee",
          );
          toast.error(errorMessage);
        },
      },
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!hideTrigger && (
        <DialogTrigger asChild>
          <Button data-tour="employee-add" className="bg-[#3b82f6] hover:bg-[#2563eb]">
            <Plus className="h-4 w-4 mr-2" />
            Add Employee
          </Button>
        </DialogTrigger>
      )}

      <DialogContent data-tour="employee-add-dialog" className="w-full sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {initialValues && Object.keys(initialValues).length > 0
              ? "Edit Employee Information"
              : "Add New Employee"}
          </DialogTitle>
          <DialogDescription>
            {initialValues && Object.keys(initialValues).length > 0
              ? "Update the employee details below"
              : "Fill in the details below"}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="name">Full Name *</Label>
              <Input
                id="name"
                placeholder="Enter full name"
                {...register("name")}
                className={
                  errors.name ? "border-red-500 focus-visible:ring-red-500" : ""
                }
              />
              {errors.name && (
                <p className="text-destructive text-sm">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="email"
                className={errors.email ? "text-red-500" : ""}
              >
                Email Address *
              </Label>
              <Input
                id="email"
                type="email"
                placeholder="Enter email address"
                {...register("email")}
                className={
                  errors.email
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
              {errors.email && (
                <p className="text-destructive text-sm">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="phone">Phone Number</Label>
              <Input
                id="phone"
                placeholder="Enter phone number"
                {...register("phone")}
                className={
                  errors.phone
                    ? "border-red-500 focus-visible:ring-red-500"
                    : ""
                }
              />
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="role"
                className={errors.role ? "text-red-500" : ""}
              >
                Role
              </Label>
              <Controller
                control={control}
                name="role"
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger
                      className={
                        errors.role
                          ? "w-full border-red-500 focus:ring-red-500"
                          : "w-full"
                      }
                    >
                      <SelectValue placeholder="Select role" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectGroup>
                        <SelectLabel>Panel roles</SelectLabel>
                        <SelectItem value="sales">Sales</SelectItem>
                        <SelectItem value="construction">Construction</SelectItem>
                        <SelectItem value="plant">Plant</SelectItem>
                        <SelectItem value="account">Account</SelectItem>
                      </SelectGroup>
                      {customRoles.length > 0 && (
                        <SelectGroup>
                          <SelectLabel>Custom roles</SelectLabel>
                          {customRoles.map((customRole) => (
                            <SelectItem
                              key={customRole._id}
                              value={`custom:${customRole._id}`}
                            >
                              {customRole.name}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      )}
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.role && (
                <p className="text-destructive text-sm">
                  {errors.role.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select onValueChange={field.onChange} value={field.value}>
                    <SelectTrigger
                      className={
                        errors.status
                          ? "w-full border-red-500 focus:ring-red-500"
                          : "w-full"
                      }
                    >
                      <SelectValue placeholder="Select status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
              {errors.status && (
                <p className="text-destructive text-sm">
                  {errors.status.message}
                </p>
              )}
            </div>

            <div className="space-y-2">
              <Label
                htmlFor="password"
                className={errors.password ? "text-red-500" : ""}
              >
                Create Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  {...register("password")}
                  className={`pr-10 ${errors.password ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-destructive text-sm">
                  {errors.password.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label
                htmlFor="confirmPassword"
                className={errors.confirmPassword ? "text-red-500" : ""}
              >
                Confirm Password
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm password"
                  {...register("confirmPassword")}
                  className={`pr-10 ${errors.confirmPassword ? "border-red-500 focus-visible:ring-red-500" : ""}`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 focus:outline-none"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.confirmPassword && (
                <p className="text-destructive text-sm">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                reset();
                setOpen(false);
              }}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="bg-[#3b82f6] hover:bg-[#2563eb]"
              disabled={isSubmitting || createEmployeeMutation.isPending}
            >
              {createEmployeeMutation.isPending
                ? "Saving..."
                : initialValues && Object.keys(initialValues).length > 0
                  ? "Save Changes"
                  : "Add Employee"}
            </Button>
          </div>
        </form>
      </DialogContent>
      <SuccessDialog
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        title={
          initialValues && Object.keys(initialValues).length > 0
            ? "Employee Updated Successfully!"
            : "Employee Added Successfully!"
        }
      />
    </Dialog>
  );
}
