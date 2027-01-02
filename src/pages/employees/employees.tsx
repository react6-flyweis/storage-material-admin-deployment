import { useSearchParams } from "react-router";
import { EmployeeStatsGrid } from "@/components/employees/employee-stats-grid";
import {
  EmployeeTable,
  type Employee,
} from "@/components/employees/employee-table";
import { AddEmployeeDialog } from "@/components/employees/add-employee-dialog";
import { useAdminEmployeesQuery, useEmployeeStatsQuery } from "@/modules/employees/employees.hooks";
import { useEffect, useState, useDeferredValue } from "react";
import { useEmployeeCountsStore } from "@/modules/employees/employees.store";

const formatJoinedDate = (date?: string) => {
  if (!date) {
    return "N/A";
  }

  const parsedDate = new Date(date);
  if (Number.isNaN(parsedDate.getTime())) {
    return "N/A";
  }

  return parsedDate.toLocaleDateString("en-US");
};

export default function EmployeesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawRoleParam = searchParams.get("role") || searchParams.get("team");
  const trimmedRoleParam = rawRoleParam ? rawRoleParam.trim() : "all";
  const roleFilter = trimmedRoleParam.startsWith("custom:")
    ? trimmedRoleParam
    : trimmedRoleParam.toLowerCase();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const deferredSearchQuery = useDeferredValue(searchQuery);

  const handleRoleFilterChange = (newRole: string) => {
    setPage(1);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      if (!newRole || newRole === "all") {
        next.delete("role");
        next.delete("team");
      } else {
        if (next.has("role")) {
          next.set("role", newRole);
          next.delete("team");
        } else {
          next.set("team", newRole);
          next.delete("role");
        }
      }
      return next;
    });
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setPage(1);
  };

  const handleStatusFilterChange = (status: string) => {
    setStatusFilter(status);
    setPage(1);
  };

  const { data: employeesResponse, isLoading: isEmployeesLoading } =
    useAdminEmployeesQuery({
      search: deferredSearchQuery,
      role: roleFilter,
      isActive: statusFilter === "all" ? undefined : statusFilter === "active",
      page,
      limit,
    });
  const { data: employeeStatsResponse, isLoading: isEmployeeStatsLoading } =
    useEmployeeStatsQuery();
  const setEmployeeCounts = useEmployeeCountsStore(
    (state) => state.setEmployeeCounts,
  );

  useEffect(() => {
    const statsData = employeeStatsResponse?.data;
    if (statsData) {
      const countsByTeam = (statsData.byRole ?? []).reduce<Record<string, number>>(
        (counts, item) => {
          const team = item._id?.trim().toLowerCase();
          if (team) {
            counts[team] = item.count;
          }
          return counts;
        },
        {},
      );

      setEmployeeCounts({
        total: statsData.total ?? 0,
        byTeam: countsByTeam,
      });
      return;
    }

    const employees = employeesResponse?.data.employees ?? [];

    const countsByTeam = employees.reduce<Record<string, number>>(
      (counts, employee) => {
        const team = employee.role?.trim().toLowerCase();

        if (!team) {
          return counts;
        }

        counts[team] = (counts[team] ?? 0) + 1;
        return counts;
      },
      {},
    );

    setEmployeeCounts({
      total: employeesResponse?.data.total ?? employees.length,
      byTeam: countsByTeam,
    });
  }, [employeeStatsResponse, employeesResponse, setEmployeeCounts]);

  const employees: Employee[] = (employeesResponse?.data.employees ?? []).map(
    (employee) => ({
      id: employee._id,
      name: employee.name,
      email: employee.email,
      phone: employee.phone ?? "N/A",
      joinedDate: formatJoinedDate(employee.createdAt),
      role: employee.roleValue || employee.role?.toLowerCase() || "sales",
      roleName: employee.roleName || employee.role || "N/A",
      team: employee.role || "N/A",
      status: employee.isActive ? "active" : "inactive",
      leads: employee.assignedLeadCount ?? 0,
    }),
  );

  const employeeStatsData = employeeStatsResponse?.data;

  const totalEmployees = employeeStatsData?.total ?? 0;
  const activeEmployees = employeeStatsData?.active ?? 0;
  const inactiveEmployees = Math.max(totalEmployees - activeEmployees, 0);

  const stats = {
    totalEmployees,
    inactiveEmployees,
    activeEmployees,
    totalTeams: employeeStatsData?.byRole?.length ?? 0,
    topPerformer: {
      name: employeeStatsData?.topPerformer?.name ?? "N/A",
      leadsCount: employeeStatsData?.topPerformer?.leadsCount ?? 0,
    },
  };

  return (
    <div data-tour="employees-workspace" className="space-y-6 p-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold">Employee Management</h1>
          <p className="text-gray-600 mt-1">
            Add, edit, and manage employees, teams, roles, and permissions.
          </p>
        </div>
        <AddEmployeeDialog />
      </div>

      {/* Stats Grid */}
      <EmployeeStatsGrid stats={stats} loading={isEmployeeStatsLoading} />

      {/* Employee Table */}
      <EmployeeTable
        employees={employees}
        loading={isEmployeesLoading}
        searchQuery={searchQuery}
        setSearchQuery={handleSearchChange}
        roleFilter={roleFilter}
        setRoleFilter={handleRoleFilterChange}
        statusFilter={statusFilter}
        setStatusFilter={handleStatusFilterChange}
        totalItems={employeesResponse?.data.total ?? employees.length}
        currentPage={page}
        rowsPerPage={limit}
        onPageChange={setPage}
        onRowsPerPageChange={(rows) => {
          setLimit(rows);
          setPage(1);
        }}
      />
    </div>
  );
}
