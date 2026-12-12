import { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation, useSearchParams } from "react-router-dom";
import {
  LogOut,
  Settings,
  Activity,
  Home,
  X,
  Users,
  User,
  Lock,
  FileText,
  UserPlus,
  UserMinus,
  Check,
  Loader2,
  Package,
  ClipboardList,
  BarChart3,
  Briefcase,
  RefreshCw,
  Search,
  ExternalLink,
  Menu,
  ChevronLeft,
  ChevronRight,
  MoreHorizontal,
  Key,
  Trash2,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import API, { apiCache } from "../../config/api";
import storageUtils from "../../utils/storageUtils";
import FootprintsTab from "../../components/admin/FootprintsTab";

const CRM_TABS = [
  { id: "overview", label: "Overview", Icon: Activity },
  { id: "enquiries", label: "Enquiries CRM", Icon: FileText },
  { id: "kits", label: "Kit & Custom", Icon: ClipboardList },
  { id: "proposals", label: "Proposals", Icon: Briefcase },
  { id: "users", label: "Users", Icon: Users },
  { id: "footprints", label: "Visitor Footprints", Icon: BarChart3 },
];

const ENQUIRY_STATUSES = ["PENDING", "ACTIVE", "CONFIRMED", "COMPLETED", "CANCELLED"];
const KIT_STATUSES = [
  "NEW",
  "CONTACTED",
  "QUOTED",
  "WON",
  "LOST",
  "PENDING",
  "ACTIVE",
  "CONFIRMED",
  "COMPLETED",
  "CANCELLED",
];

const PIE_COLORS = [
  "#DF4607", // Orange
  "#3B82F6", // Blue
  "#10B981", // Emerald
  "#F59E0B", // Amber
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#06B6D4", // Cyan
  "#84CC16", // Lime
];

const RANGE_LABELS = {
  "7d": "last 7 days",
  "30d": "last 30 days",
  "90d": "last 90 days",
  "1y": "last 1 year",
  all: "all time",
};

const dayName = (date) => {
  const today = new Date();
  const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
};

const formatDateTime = (value) => {
  const date = new Date(value);
  if (!value || Number.isNaN(date.getTime())) return "—";
  const time = date
    .toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true })
    .toUpperCase();
  return `${dayName(date)}, ${time}`;
};

// "YYYY-MM-DD" keys from the API
const formatDay = (key) => {
  const [y, m, d] = String(key || "").split("-").map(Number);
  return y && m && d ? dayName(new Date(y, m - 1, d)) : "—";
};

const formatDuration = (seconds) => {
  const total = Math.round(Number(seconds) || 0);
  if (total < 60) return `${total}s`;
  if (total < 3600) return `${Math.floor(total / 60)}m ${total % 60}s`;
  return `${Math.floor(total / 3600)}h ${Math.floor((total % 3600) / 60)}m`;
};

const AdminDashboard = ({ defaultTab = "overview" }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = searchParams.get("tab") || defaultTab || "overview";
  const [activeTab, setActiveTab] = useState(
    CRM_TABS.some((t) => t.id === initialTab) ? initialTab : "overview"
  );
  const [dateRange, setDateRange] = useState("30d");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // Date filter state for Enquiries
  const [enquiryDateFilter, setEnquiryDateFilter] = useState("30d");
  const [enquiryCustomStart, setEnquiryCustomStart] = useState("");
  const [enquiryCustomEnd, setEnquiryCustomEnd] = useState("");
  const [enquiryDetailDrawer, setEnquiryDetailDrawer] = useState(null);

  // Date filter state for Proposals
  const [proposalDateFilter, setProposalDateFilter] = useState("30d");
  const [proposalCustomStart, setProposalCustomStart] = useState("");
  const [proposalCustomEnd, setProposalCustomEnd] = useState("");
  const [proposalDetailDrawer, setProposalDetailDrawer] = useState(null);

  // Date filter state for Kit Enquiries
  const [kitDateFilter, setKitDateFilter] = useState("30d");
  const [kitCustomStart, setKitCustomStart] = useState("");
  const [kitCustomEnd, setKitCustomEnd] = useState("");
  const [kitDetailDrawer, setKitDetailDrawer] = useState(null);

  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(false);

  // Unified overview & footprint analytics
  const [overviewData, setOverviewData] = useState(null);
  const [footprintsData, setFootprintsData] = useState(null);
  const [loadingFootprints, setLoadingFootprints] = useState(false);

  // Legacy summary counters
  const [dashboardData, setDashboardData] = useState({
    totalUsers: 0,
    totalLeads: 0,
    pendingLeads: 0,
    activeLeads: 0,
  });

  // Enquiries CRM state
  const [enquiries, setEnquiries] = useState([]);
  const [enquirySearch, setEnquirySearch] = useState("");
  const [assignedFilter, setAssignedFilter] = useState("");
  const [leadsPage, setLeadsPage] = useState(1);
  const [leadsTotalPages, setLeadsTotalPages] = useState(1);
  const [loadingEnquiries, setLoadingEnquiries] = useState(false);

  // Kit Enquiries state
  const [kitEnquiries, setKitEnquiries] = useState([]);
  const [kitSearch, setKitSearch] = useState("");
  const [kitTypeFilter, setKitTypeFilter] = useState("");
  const [kitStatusFilter, setKitStatusFilter] = useState("");
  const [kitPage, setKitPage] = useState(1);
  const [kitTotalPages, setKitTotalPages] = useState(1);
  const [loadingKits, setLoadingKits] = useState(false);

  // Proposals state
  const [proposals, setProposals] = useState([]);
  const [proposalSearch, setProposalSearch] = useState("");
  const [loadingProposals, setLoadingProposals] = useState(false);

  // Users state
  const [allUsers, setAllUsers] = useState([]);
  const [userSearch, setUserSearch] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);

  // User management modal state
  const [editUserModal, setEditUserModal] = useState(null);
  const [editFormData, setEditFormData] = useState({ name: "", email: "", role: "" });
  const [resetPasswordModal, setResetPasswordModal] = useState(null);
  const [resetPasswordForm, setResetPasswordForm] = useState({ newPassword: "", confirmPassword: "" });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(null);
  const [adminProfileModal, setAdminProfileModal] = useState(false);
  const [adminProfileForm, setAdminProfileForm] = useState({ name: "", email: "" });
  const [changePasswordModal, setChangePasswordModal] = useState(false);
  const [changePasswordForm, setChangePasswordForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [userActionLoading, setUserActionLoading] = useState(null);
  const [dropdownId, setDropdownId] = useState(null);

  // Bulk assign modal state
  const [bulkAssignOpen, setBulkAssignOpen] = useState(false);
  const [bulkLeads, setBulkLeads] = useState([]);
  const [selectedLeads, setSelectedLeads] = useState([]);
  const [selectedAssociate, setSelectedAssociate] = useState("");
  const [bulkSearchTerm, setBulkSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [loadingBulkLeads, setLoadingBulkLeads] = useState(false);
  const [bulkLeadsPage, setBulkLeadsPage] = useState(1);
  const [bulkLeadsTotalPages, setBulkLeadsTotalPages] = useState(1);
  const [bulkLeadsTotal, setBulkLeadsTotal] = useState(0);
  const [updatingStatusId, setUpdatingStatusId] = useState("");

  const handleSelectTab = useCallback(
    (tabId) => {
      setActiveTab(tabId);
      setSearchParams({ tab: tabId }, { replace: true });
    },
    [setSearchParams]
  );

  const fetchOverview = useCallback(async (range = dateRange) => {
    try {
      const res = await API.get("/api/admin/dashboard/overview", {
        params: { range },
      });
      setOverviewData(res.data?.data || null);
    } catch (error) {
      console.error("Dashboard overview error:", error);
    }
  }, [dateRange]);

  const fetchFootprints = useCallback(async (range = dateRange) => {
    setLoadingFootprints(true);
    try {
      const res = await API.get("/api/admin/dashboard/footprints", {
        params: { range },
      });
      setFootprintsData(res.data?.data || null);
    } catch (error) {
      console.error("Footprints analytics error:", error);
    } finally {
      setLoadingFootprints(false);
    }
  }, [dateRange]);

  const fetchDashboardSummary = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get("/api/auth/dashboard/summary");
      setDashboardData({
        totalUsers: res.data.totalUsers ?? 0,
        totalLeads: res.data.totalLeads ?? 0,
        pendingLeads: res.data.pendingLeads ?? 0,
        activeLeads: res.data.activeLeads ?? 0,
      });
    } catch (error) {
      console.error("Dashboard summary error:", error);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAllUsers = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await API.get("/api/auth/all", { params: { limit: 100 } });
      setAllUsers(res.data?.users || res.data || []);
    } catch (error) {
      console.error("Fetch users error:", error);
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  // ===== USER MANAGEMENT HANDLERS =====

  const handleEditUser = (user) => {
    setEditFormData({ name: user.name, email: user.email, role: user.role });
    setEditUserModal(user);
  };

  const handleSaveUser = async () => {
    if (!editUserModal) return;
    setUserActionLoading(editUserModal._id);
    try {
      await API.put(`/api/auth/${editUserModal._id}`, editFormData);
      apiCache.clearPattern("/api/auth/all");
      setAllUsers((prev) =>
        prev.map((u) => (u._id === editUserModal._id ? { ...u, ...editFormData } : u))
      );
      setEditUserModal(null);
      alert("User updated successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update user");
    } finally {
      setUserActionLoading(null);
    }
  };

  const handleResetPassword = (user) => {
    setResetPasswordForm({ newPassword: "", confirmPassword: "" });
    setResetPasswordModal(user);
  };

  const handleSavePassword = async () => {
    if (!resetPasswordModal) return;
    if (resetPasswordForm.newPassword !== resetPasswordForm.confirmPassword) {
      alert("Passwords do not match");
      return;
    }
    if (resetPasswordForm.newPassword.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }
    setUserActionLoading(resetPasswordModal._id);
    try {
      await API.post(`/api/auth/${resetPasswordModal._id}/reset-password`, {
        newPassword: resetPasswordForm.newPassword,
        confirmPassword: resetPasswordForm.confirmPassword,
      });
      setResetPasswordModal(null);
      alert("Password reset successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to reset password");
    } finally {
      setUserActionLoading(null);
    }
  };

  const handleDeleteUser = (user) => {
    setDeleteConfirmModal(user);
  };

  const handleConfirmDelete = async () => {
    if (!deleteConfirmModal) return;
    setUserActionLoading(deleteConfirmModal._id);
    try {
      await API.delete(`/api/auth/${deleteConfirmModal._id}`);
      apiCache.clearPattern("/api/auth/all");
      setAllUsers((prev) => prev.filter((u) => u._id !== deleteConfirmModal._id));
      apiCache.clearPattern("/api/auth/dashboard/summary");
      await fetchDashboardSummary();
      setDeleteConfirmModal(null);
      alert("User deleted successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to delete user");
    } finally {
      setUserActionLoading(null);
    }
  };

  const handleOpenAdminProfile = () => {
    if (admin) {
      setAdminProfileForm({ name: admin.name, email: admin.email });
      setAdminProfileModal(true);
    }
  };

  const handleSaveAdminProfile = async () => {
    setUserActionLoading("profile");
    try {
      await API.put("/api/auth/admin/profile", adminProfileForm);
      setAdmin((prev) => ({ ...prev, ...adminProfileForm }));
      storageUtils.setItem("user", JSON.stringify({ ...JSON.parse(storageUtils.getItem("user")), ...adminProfileForm }));
      setAdminProfileModal(false);
      alert("Profile updated successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to update profile");
    } finally {
      setUserActionLoading(null);
    }
  };

  const handleChangePassword = async () => {
    if (changePasswordForm.newPassword !== changePasswordForm.confirmPassword) {
      alert("New passwords do not match");
      return;
    }
    if (changePasswordForm.newPassword.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }
    setUserActionLoading("password");
    try {
      await API.post("/api/auth/change-password", changePasswordForm);
      setChangePasswordModal(false);
      setChangePasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      alert("Password changed successfully");
    } catch (error) {
      alert(error.response?.data?.message || "Failed to change password");
    } finally {
      setUserActionLoading(null);
    }
  };

  const fetchEnquiries = useCallback(
    async (page = 1, search = "", assigned = "", dateFilter = enquiryDateFilter, customStart = enquiryCustomStart, customEnd = enquiryCustomEnd) => {
      setLoadingEnquiries(true);
      try {
        const params = { page, limit: 20 };
        if (search) params.search = search;
        if (assigned) params.assigned = assigned;
        if (dateFilter && dateFilter !== "all") params.dateFilter = dateFilter;
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;

        const res = await API.get("/api/enquiry", { params });
        setEnquiries(res.data?.enquiries || []);
        setLeadsTotalPages(res.data?.pagination?.pages || 1);
        setLeadsPage(page);
      } catch (error) {
        console.error("Fetch enquiries error:", error);
      } finally {
        setLoadingEnquiries(false);
      }
    },
    [enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd]
  );

  const fetchKitEnquiries = useCallback(
    async (
      page = 1,
      search = "",
      requestType = "",
      status = "",
      dateFilter = kitDateFilter,
      customStart = kitCustomStart,
      customEnd = kitCustomEnd
    ) => {
      setLoadingKits(true);
      try {
        const params = { page, limit: 20 };
        if (search) params.search = search;
        if (requestType) params.requestType = requestType;
        if (status) params.status = status;
        if (dateFilter && dateFilter !== "all") params.dateFilter = dateFilter;
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;

        const res = await API.get("/api/kit-enquiry", { params });
        setKitEnquiries(res.data?.enquiries || []);
        setKitTotalPages(res.data?.pagination?.pages || 1);
        setKitPage(page);
      } catch (error) {
        console.error("Fetch kit enquiries error:", error);
      } finally {
        setLoadingKits(false);
      }
    },
    [kitDateFilter, kitCustomStart, kitCustomEnd]
  );

  const fetchProposals = useCallback(
    async (dateFilter = proposalDateFilter, customStart = proposalCustomStart, customEnd = proposalCustomEnd) => {
      setLoadingProposals(true);
      try {
        const params = {};
        if (dateFilter && dateFilter !== "all") params.dateFilter = dateFilter;
        if (customStart) params.startDate = customStart;
        if (customEnd) params.endDate = customEnd;

        const res = await API.get("/api/proposal-requests", { params });
        setProposals(Array.isArray(res.data) ? res.data : res.data?.requests || []);
      } catch (error) {
        console.error("Fetch proposals error:", error);
      } finally {
        setLoadingProposals(false);
      }
    },
    [proposalDateFilter, proposalCustomStart, proposalCustomEnd]
  );

  const fetchBulkLeads = useCallback(async (page = 1, search = "") => {
    setLoadingBulkLeads(true);
    try {
      const params = { page, limit: 20, assigned: "no" };
      if (search) params.search = search;

      const res = await API.get("/api/enquiry", { params });
      setBulkLeads(res.data?.enquiries || []);
      setBulkLeadsTotalPages(res.data?.pagination?.pages || 1);
      setBulkLeadsTotal(res.data?.pagination?.total || 0);
      setBulkLeadsPage(page);
    } catch (error) {
      console.error("Fetch bulk leads error:", error);
    } finally {
      setLoadingBulkLeads(false);
    }
  }, []);

  // Auth guard & initial dashboard bootstrap
  useEffect(() => {
    const rawUser = storageUtils.getItem("user");
    const token = storageUtils.getItem("token");
    if (!rawUser || !token) {
      storageUtils.clearAuth();
      navigate("/admin/login", { replace: true });
      return;
    }

    try {
      const user = JSON.parse(rawUser);
      if (!user || String(user.role || "").toLowerCase() !== "admin") {
        navigate("/", { replace: true });
        return;
      }

      setAdmin(user);
      fetchDashboardSummary();
      fetchOverview(dateRange);
      fetchAllUsers();

      if (location.state?.openLeadsModal) {
        handleSelectTab("enquiries");
        window.history.replaceState({}, document.title);
      }
    } catch (err) {
      console.error("Error parsing user data:", err);
      storageUtils.clearAuth();
      navigate("/admin/login", { replace: true });
    }
  }, [
    navigate,
    location.state,
    dateRange,
    fetchDashboardSummary,
    fetchOverview,
    fetchAllUsers,
    handleSelectTab,
  ]);

  // Lazy-fetch tab data when activeTab changes
  useEffect(() => {
    if (!admin) return;
    if (activeTab === "enquiries") {
      fetchEnquiries(1, enquirySearch, assignedFilter, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd);
    } else if (activeTab === "kits") {
      fetchKitEnquiries(1, kitSearch, kitTypeFilter, kitStatusFilter, kitDateFilter, kitCustomStart, kitCustomEnd);
    } else if (activeTab === "proposals") {
      fetchProposals(proposalDateFilter, proposalCustomStart, proposalCustomEnd);
    } else if (activeTab === "footprints") {
      fetchFootprints(dateRange);
    }
  }, [
    admin,
    activeTab,
    dateRange,
    assignedFilter,
    enquirySearch,
    kitSearch,
    kitTypeFilter,
    kitStatusFilter,
    enquiryDateFilter,
    enquiryCustomStart,
    enquiryCustomEnd,
    kitDateFilter,
    kitCustomStart,
    kitCustomEnd,
    proposalDateFilter,
    proposalCustomStart,
    proposalCustomEnd,
    fetchEnquiries,
    fetchKitEnquiries,
    fetchProposals,
    fetchFootprints,
  ]);

  const handleRefreshAll = () => {
    apiCache.clearPattern("/api/admin/dashboard");
    apiCache.clearPattern("/api/enquiry");
    apiCache.clearPattern("/api/kit-enquiry");
    apiCache.clearPattern("/api/proposal-requests");
    fetchDashboardSummary();
    fetchOverview(dateRange);
    if (activeTab === "enquiries")
      fetchEnquiries(leadsPage, enquirySearch, assignedFilter, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd);
    if (activeTab === "kits")
      fetchKitEnquiries(kitPage, kitSearch, kitTypeFilter, kitStatusFilter, kitDateFilter, kitCustomStart, kitCustomEnd);
    if (activeTab === "proposals") fetchProposals(proposalDateFilter, proposalCustomStart, proposalCustomEnd);
    if (activeTab === "footprints") fetchFootprints(dateRange);
  };

  const logout = () => {
    storageUtils.clear();
    navigate("/admin/login", { replace: true });
  };

  const handleEnquiryStatusChange = async (id, nextStatus) => {
    setUpdatingStatusId(id);
    try {
      await API.put(`/api/enquiry/${id}/status`, { status: nextStatus });
      apiCache.clearPattern("/api/enquiry");
      apiCache.clearPattern("/api/admin/dashboard");
      setEnquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status: nextStatus } : item))
      );
      fetchOverview(dateRange);
    } catch (error) {
      alert(error.response?.data?.message || "Could not update status transition.");
    } finally {
      setUpdatingStatusId("");
    }
  };

  const handleKitStatusChange = async (id, nextStatus) => {
    setUpdatingStatusId(id);
    try {
      await API.patch(`/api/kit-enquiry/${id}/status`, { status: nextStatus });
      apiCache.clearPattern("/api/kit-enquiry");
      apiCache.clearPattern("/api/admin/dashboard");
      setKitEnquiries((prev) =>
        prev.map((item) => (item._id === id ? { ...item, status: nextStatus } : item))
      );
      fetchOverview(dateRange);
    } catch (error) {
      alert(error.response?.data?.message || "Could not update kit enquiry status.");
    } finally {
      setUpdatingStatusId("");
    }
  };

  const openBulkAssign = async () => {
    setBulkAssignOpen(true);
    setSelectedLeads([]);
    setSelectedAssociate("");
    setBulkSearchTerm("");
    setSuccessMessage("");
    await Promise.all([
      fetchBulkLeads(1, ""),
      allUsers.length === 0 ? fetchAllUsers() : Promise.resolve(),
    ]);
  };

  const handleBulkAssign = async () => {
    if (!selectedAssociate || selectedLeads.length === 0) {
      alert("Please select leads and an assignee.");
      return;
    }

    try {
      setLoadingBulkLeads(true);
      await API.post("/api/enquiry/assign/bulk", {
        leadIds: selectedLeads,
        associateId: selectedAssociate,
      });
      apiCache.clearPattern("/api/enquiry");
      setSuccessMessage(`Assigned ${selectedLeads.length} lead(s) successfully.`);
      setSelectedLeads([]);
      setSelectedAssociate("");
      fetchBulkLeads(bulkLeadsPage, bulkSearchTerm);
      fetchDashboardSummary();
      if (activeTab === "enquiries") {
        fetchEnquiries(leadsPage, enquirySearch, assignedFilter);
      }
    } catch (error) {
      alert(error.response?.data?.message || "Bulk assignment failed.");
    } finally {
      setLoadingBulkLeads(false);
    }
  };

  const availableAssignees = allUsers.filter(
    (u) => String(u.role || "").toLowerCase() !== "admin"
  );

  const adminCount = allUsers.filter((u) => String(u.role || "").toLowerCase() === "admin").length;

  const isProtectedAdmin = (user) =>
    user.role === "admin" && (
      adminCount <= 1 || user._id === admin?._id ||
      (!admin?._id && user.email?.toLowerCase() === admin?.email?.toLowerCase())
    );

  const filteredUsers = allUsers.filter((u) => {
    if (!userSearch.trim()) return true;
    const q = userSearch.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const filteredProposals = proposals.filter((p) => {
    if (!proposalSearch.trim()) return true;
    const q = proposalSearch.toLowerCase();
    return (
      p.name?.toLowerCase().includes(q) ||
      p.company?.toLowerCase().includes(q) ||
      p.email?.toLowerCase().includes(q) ||
      p.phone?.toLowerCase().includes(q) ||
      p.programme?.toLowerCase().includes(q)
    );
  });

  const overviewKpis = overviewData?.kpis || {};
  const overviewCharts = overviewData?.charts || {};
  const recentActivity = overviewData?.recentActivity || {};

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex">
      {/* SIDEBAR */}
      <aside
        className={`fixed lg:relative z-40 flex flex-col transition-all duration-300 ease-in-out ${
          sidebarCollapsed
            ? "w-20"
            : "w-64"
        } bg-slate-900/95 backdrop-blur-md border-r border-slate-700/50 hidden lg:flex`}
        style={{ boxShadow: "0 0 40px rgba(0,0,0,0.3)" }}
      >
        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#DF4607] flex items-center justify-center text-white font-bold">
              T
            </div>
            {!sidebarCollapsed && (
              <div>
                <h2 className="text-base font-bold text-white">Trazoo Admin</h2>
                <p className="text-[11px] text-slate-400">Unified CRM &amp; Analytics</p>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/50 transition-colors"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {sidebarCollapsed ? <ChevronRight size={20} /> : <ChevronLeft size={20} />}
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          <button
            type="button"
            onClick={() => navigate("/")}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
              activeTab === "home"
                ? "bg-[#DF4607]/20 text-[#DF4607]"
                : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
            }`}
          >
            <Home size={17} />
            {!sidebarCollapsed && <span>Public Website</span>}
          </button>

          {CRM_TABS.map((tab) => {
            const TabIcon = tab.Icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                  active
                    ? "bg-[#DF4607]/20 text-[#DF4607] shadow-[0_0_15px_rgba(223,70,7,0.3)]"
                    : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
                }`}
              >
                <TabIcon size={17} />
                {!sidebarCollapsed && <span>{tab.label}</span>}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-slate-700/50 space-y-1">
            <button
              type="button"
              onClick={() => navigate("/admin/products")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                activeTab === "products"
                  ? "bg-[#DF4607]/20 text-[#DF4607]"
                  : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
              }`}
            >
              <Package size={17} />
              {!sidebarCollapsed && <span>Products Manager</span>}
            </button>

            <button
              type="button"
              onClick={() => navigate("/admin/kit-enquiries")}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                activeTab === "kit-enquiries"
                  ? "bg-[#DF4607]/20 text-[#DF4607]"
                  : "text-slate-300 hover:bg-slate-800/50 hover:text-white"
              }`}
            >
              <Settings size={17} />
              {!sidebarCollapsed && <span>Legacy Kit Page</span>}
            </button>
          </div>
        </nav>

        <div className="p-3 border-t border-slate-700/50">
          <button
            type="button"
            onClick={logout}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
              sidebarCollapsed
                ? "justify-center"
                : ""
            } text-red-400 hover:bg-red-500/10 hover:text-red-300`}
          >
            <LogOut size={17} />
            {!sidebarCollapsed && <span>Sign Out</span>}
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto lg:ml-0 transition-all duration-300">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* TOP BAR */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div className="flex items-center gap-4">
              <button
                type="button"
                onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
                className="lg:hidden p-2 rounded-xl bg-white border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
                aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              >
                <Menu size={24} />
              </button>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
                  Welcome back{admin?.name ? `, ${admin.name}` : ""}
                </h1>
                <p className="text-sm text-gray-500">
                  Unified CRM across enquiries, kit builder, proposal requests, and visitor footprints.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Date range"
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 focus:border-[#DF4607] focus:outline-none"
              >
                <option value="7d">Last 7 days</option>
                <option value="30d">Last 30 days</option>
                <option value="90d">Last 90 days</option>
                <option value="1y">Last 1 year</option>
                <option value="all">All time</option>
              </select>

              <button
                type="button"
                onClick={handleRefreshAll}
                className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 hover:border-gray-300"
              >
                <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
                Refresh
              </button>

              <button
                type="button"
                onClick={openBulkAssign}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#DF4607] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#C63D06]"
              >
                <UserPlus size={14} />
                Bulk Assign Leads
              </button>

              <button
                type="button"
                onClick={logout}
                className="lg:hidden inline-flex items-center gap-1 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-600"
              >
                <LogOut size={14} />
                Logout
              </button>
            </div>
          </div>

          {/* MOBILE / QUICK TAB BAR */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {CRM_TABS.map((tab) => {
              const TabIcon = tab.Icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleSelectTab(tab.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? "bg-[#0F172A] text-white shadow-sm"
                      : "bg-white border border-gray-200 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  <TabIcon size={14} className={active ? "text-[#F36F21]" : ""} />
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* ===== OVERVIEW TAB ===== */}
          {activeTab === "overview" && (
            <div className="space-y-6">
              {/* Primary Unified CRM KPIs */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <KpiCard
                  title="Website Enquiries"
                  value={overviewKpis.totalEnquiries ?? dashboardData.totalLeads}
                  sub={`${dashboardData.pendingLeads} unassigned · ${dashboardData.activeLeads} active`}
                  accent="text-[#DF4607]"
                  Icon={FileText}
                  onClick={() => handleSelectTab("enquiries")}
                />
                <KpiCard
                  title="Kit & Custom Enquiries"
                  value={overviewKpis.totalKitEnquiries ?? 0}
                  sub="Kit Builder & Customizer"
                  accent="text-purple-600"
                  Icon={ClipboardList}
                  onClick={() => handleSelectTab("kits")}
                />
                <KpiCard
                  title="Proposal Requests"
                  value={overviewKpis.totalProposals ?? 0}
                  sub="Short proposal briefs"
                  accent="text-blue-600"
                  Icon={Briefcase}
                  onClick={() => handleSelectTab("proposals")}
                />
                <KpiCard
                  title="Active Products"
                  value={overviewKpis.totalProducts ?? 0}
                  sub={`${dashboardData.totalUsers} registered users`}
                  accent="text-emerald-600"
                  Icon={Package}
                  onClick={() => navigate("/admin/products")}
                />
              </div>

              {/* Overview Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-900 mb-1">
                    Enquiry Volume Trend
                  </h3>
                  <p className="text-xs text-gray-500 mb-4">
                    Daily website enquiries, {RANGE_LABELS[dateRange]}
                  </p>
                  {(overviewCharts.enquiryTrend || []).length === 0 ? (
                    <div className="h-56 flex items-center justify-center rounded-xl bg-gray-50 text-xs text-gray-500">
                      No enquiry trend data in selected window.
                    </div>
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={overviewCharts.enquiryTrend}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                          <XAxis dataKey="_id" tickFormatter={formatDay} tick={{ fontSize: 11, fill: "#4B5563" }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#4B5563" }} />
                          <Tooltip labelFormatter={formatDay} />
                          <Area
                            type="monotone"
                            dataKey="count"
                            name="Enquiries"
                            stroke="#DF4607"
                            fill="#FDBA74"
                            fillOpacity={0.45}
                            strokeWidth={2}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <LeadMixCard
                  statusBreakdown={overviewCharts.statusBreakdown}
                  kpis={overviewKpis}
                  loaded={Boolean(overviewData)}
                  rangeLabel={RANGE_LABELS[dateRange]}
                />
              </div>

              <DailyEnquiryTable rows={overviewCharts.enquiryTrend} range={dateRange} />

              {/* Catalog Category Breakdown + Recent Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
                  <h3 className="text-sm font-bold text-gray-900 mb-3">
                    Active Catalog by Category
                  </h3>
                  {(overviewCharts.productCategoryBreakdown || []).length === 0 ? (
                    <p className="text-xs text-gray-500 py-8 text-center">No active products.</p>
                  ) : (
                    <div className="h-56 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={overviewCharts.productCategoryBreakdown.slice(0, 8)}
                          margin={{ bottom: 24 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />
                          <XAxis
                            dataKey="_id"
                            tick={{ fontSize: 10, fill: "#4B5563" }}
                            angle={-15}
                            textAnchor="end"
                            height={50}
                          />
                          <YAxis tick={{ fontSize: 11, fill: "#4B5563" }} />
                          <Tooltip />
                          <Bar dataKey="count" name="SKUs" fill="#D97706" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Recent Activity across all 3 Lead Models */}
                <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-gray-900">
                      Recent Submissions
                    </h3>
                    <button
                      type="button"
                      onClick={() => handleSelectTab("footprints")}
                      className="text-xs font-semibold text-[#DF4607] hover:underline"
                    >
                      View Visitor Footprints &rarr;
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                    {(recentActivity.enquiries || []).map((enq) => (
                      <div
                        key={enq._id}
                        onClick={() => navigate(`/admin/lead/${enq._id}`)}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 p-2.5 text-xs hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {enq.fullName}{" "}
                            <span className="font-normal text-gray-500">
                              {enq.company ? `(${enq.company})` : ""}
                            </span>
                          </p>
                          <p className="text-[11px] text-gray-500">
                            {enq.enquiryType || "GENERAL"} &middot;{" "}
                            {formatDateTime(enq.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-[#DF4607]">
                          {enq.status}
                        </span>
                      </div>
                    ))}

                    {(recentActivity.kitEnquiries || []).map((kit) => (
                      <div
                        key={kit._id}
                        onClick={() => handleSelectTab("kits")}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 p-2.5 text-xs hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {kit.name || kit.email || "Kit Enquiry"}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Kit ({kit.requestType || "kit"}) &middot; Qty {kit.quantity || 0} &middot; {formatDateTime(kit.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-purple-50 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                          {kit.status}
                        </span>
                      </div>
                    ))}

                    {(recentActivity.proposals || []).map((prop) => (
                      <div
                        key={prop._id}
                        onClick={() => handleSelectTab("proposals")}
                        className="flex items-center justify-between gap-2 rounded-xl border border-gray-200 p-2.5 text-xs hover:bg-gray-50 cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">
                            {prop.name} {prop.company ? `(${prop.company})` : ""}
                          </p>
                          <p className="text-[11px] text-gray-500">
                            Proposal &middot; {prop.programme || "General"} &middot; {formatDateTime(prop.createdAt)}
                          </p>
                        </div>
                        <span className="shrink-0 rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">
                          BRIEF
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===== ENQUIRIES CRM TAB ===== */}
          {activeTab === "enquiries" && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              {/* Filters Row 1: Search + Assigned Filter */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={enquirySearch}
                    onChange={(e) => {
                      setEnquirySearch(e.target.value);
                      fetchEnquiries(1, e.target.value, assignedFilter, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd);
                    }}
                    placeholder="Search name, email, phone, company..."
                    className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-[#DF4607] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-2">
                  {[
                    { id: "", label: "All" },
                    { id: "no", label: "Unassigned" },
                    { id: "yes", label: "Assigned" },
                  ].map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => {
                        setAssignedFilter(f.id);
                        fetchEnquiries(1, enquirySearch, f.id, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd);
                      }}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        assignedFilter === f.id
                          ? "bg-[#0F172A] text-white"
                          : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Filters Row 2: Date Filters */}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={enquiryDateFilter}
                  onChange={(e) => {
                    setEnquiryDateFilter(e.target.value);
                    if (e.target.value !== "custom") {
                      setEnquiryCustomStart("");
                      setEnquiryCustomEnd("");
                      fetchEnquiries(1, enquirySearch, assignedFilter, e.target.value, "", "");
                    }
                  }}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {enquiryDateFilter === "custom" && (
                  <>
                    <input
                      type="date"
                      value={enquiryCustomStart}
                      onChange={(e) => setEnquiryCustomStart(e.target.value)}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="Start Date"
                    />
                    <input
                      type="date"
                      value={enquiryCustomEnd}
                      onChange={(e) => {
                        setEnquiryCustomEnd(e.target.value);
                        if (enquiryCustomStart && e.target.value) {
                          fetchEnquiries(1, enquirySearch, assignedFilter, "custom", enquiryCustomStart, e.target.value);
                        }
                      }}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="End Date"
                    />
                  </>
                )}
              </div>

              {loadingEnquiries ? (
                <div className="flex justify-center py-14">
                  <Loader2 className="animate-spin text-[#DF4607]" size={28} />
                </div>
              ) : enquiries.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-12">No enquiries found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="py-2.5 pr-3">Lead</th>
                        <th className="py-2.5 px-2">Type / Qty</th>
                        <th className="py-2.5 px-2">Assigned</th>
                        <th className="py-2.5 px-2">Status</th>
                        <th className="py-2.5 pl-2 text-right">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {enquiries.map((lead) => (
                        <tr
                          key={lead._id}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => setEnquiryDetailDrawer(lead)}
                        >
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-gray-900">{lead.fullName}</p>
                            <p className="text-xs font-medium text-gray-700">Submitted At: {formatDateTime(lead.createdAt)}</p>
                            <p className="text-xs text-gray-500">
                              {lead.phone} {lead.email ? `· ${lead.email}` : ""}
                            </p>
                            {lead.company && (
                              <p className="text-xs text-gray-500">{lead.company}</p>
                            )}
                          </td>
                          <td className="py-3 px-2 text-xs">
                            <span className="inline-block rounded-full bg-orange-50 px-2 py-0.5 font-semibold text-[#DF4607]">
                              {lead.enquiryType || "GENERAL"}
                            </span>
                            {(lead.kitQuantity || lead.quantity) && (
                              <p className="text-gray-600 mt-1">
                                Qty: {lead.kitQuantity || lead.quantity}
                                {lead.estimatedTotal
                                  ? ` · Est. ₹${Number(lead.estimatedTotal).toLocaleString("en-IN")}`
                                  : ""}
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-2 text-xs text-gray-600">
                            {lead.assignedTo?.name || lead.assignedTo?.email || "Unassigned"}
                          </td>
                          <td className="py-3 px-2">
                            <select
                              value={lead.status}
                              disabled={updatingStatusId === lead._id}
                              onChange={(e) =>
                                handleEnquiryStatusChange(lead._id, e.target.value)
                              }
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-800"
                            >
                              {ENQUIRY_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pl-2 text-right">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setEnquiryDetailDrawer(lead);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-semibold text-gray-700 hover:bg-gray-100"
                            >
                              View <ExternalLink size={12} />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {leadsTotalPages > 1 && (
                <PaginationRow
                  page={leadsPage}
                  totalPages={leadsTotalPages}
                  onPrev={() => fetchEnquiries(leadsPage - 1, enquirySearch, assignedFilter, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd)}
                  onNext={() => fetchEnquiries(leadsPage + 1, enquirySearch, assignedFilter, enquiryDateFilter, enquiryCustomStart, enquiryCustomEnd)}
                />
              )}
            </div>
          )}

          {/* ENQUIRY DETAIL DRAWER */}
          {enquiryDetailDrawer && (
            <div className="fixed inset-0 z-50 flex items-end">
              <div className="absolute inset-0 bg-black/30 transition-opacity" onClick={() => setEnquiryDetailDrawer(null)} />
              <div className="w-full lg:w-96 bg-white shadow-2xl h-full flex flex-col overflow-hidden relative z-10 transform transition-transform duration-300 ease-out translate-x-0">
                <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
                  <h3 className="text-lg font-semibold text-gray-900">Enquiry Details</h3>
                  <button onClick={() => setEnquiryDetailDrawer(null)} className="p-2 hover:bg-gray-100 rounded-lg transition">
                    <X size={20} className="text-gray-500" />
                  </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="grid gap-3">
                    <div><p className="text-xs text-gray-500">Name</p><p className="font-medium text-gray-900">{enquiryDetailDrawer.fullName}</p></div>
                    <div><p className="text-xs text-gray-500">Email</p><p className="font-medium text-gray-900">{enquiryDetailDrawer.email || "—"}</p></div>
                    <div><p className="text-xs text-gray-500">Phone</p><p className="font-medium text-gray-900">{enquiryDetailDrawer.phone}</p></div>
                    {enquiryDetailDrawer.company && <div><p className="text-xs text-gray-500">Company</p><p className="font-medium text-gray-900">{enquiryDetailDrawer.company}</p></div>}
                    <div><p className="text-xs text-gray-500">Enquiry Type</p><span className="inline-block px-2 py-1 bg-orange-100 text-orange-700 rounded-full text-xs font-medium">{enquiryDetailDrawer.enquiryType || "GENERAL"}</span></div>
                    <div>
                      <p className="text-xs text-gray-500">Status</p>
                      <select value={enquiryDetailDrawer.status} onChange={(e) => handleEnquiryStatusChange(enquiryDetailDrawer._id, e.target.value)} disabled={updatingStatusId === enquiryDetailDrawer._id} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-800">
                        {ENQUIRY_STATUSES.map((st) => (<option key={st} value={st}>{st}</option>))}
                      </select>
                    </div>
                    {enquiryDetailDrawer.assignedTo && <div><p className="text-xs text-gray-500">Assigned To</p><p className="font-medium text-gray-900">{enquiryDetailDrawer.assignedTo.name || enquiryDetailDrawer.assignedTo.email}</p></div>}
                    <div><p className="text-xs text-gray-500">Submitted At</p><p className="font-medium text-gray-900">{formatDateTime(enquiryDetailDrawer.createdAt)}</p></div>
                    {enquiryDetailDrawer.requirement && <div><p className="text-xs text-gray-500">Requirement</p><p className="text-sm text-gray-700 whitespace-pre-wrap">{enquiryDetailDrawer.requirement}</p></div>}
                    {enquiryDetailDrawer.items && enquiryDetailDrawer.items.length > 0 && (
                      <div><p className="text-xs text-gray-500 mb-2">Items ({enquiryDetailDrawer.items.length})</p>
                        <div className="space-y-2">{enquiryDetailDrawer.items.map((item, idx) => (
                          <div key={idx} className="bg-gray-50 rounded-lg p-3 text-sm">
                            <p className="font-medium text-gray-900">{item.productName}</p>
                            <p className="text-xs text-gray-600">Branding: {item.brandingMethod || "None"} • Qty: {item.quantity || 1}</p>
                            <p className="text-xs text-gray-600">Est. ₹{Number(item.lineUnitTotal || 0).toLocaleString("en-IN")}/unit</p>
                          </div>
                        ))}</div>
                      </div>
                    )}
                    {enquiryDetailDrawer.estimatedTotal && (
                      <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                        <p className="text-xs text-green-700 mb-1">Indicative Total Estimate</p>
                        <p className="text-lg font-bold text-green-800">₹{Number(enquiryDetailDrawer.estimatedTotal).toLocaleString("en-IN")} + GST</p>
                      </div>
                    )}
                  </div>
                </div>
                <div className="p-4 border-t border-gray-200 sticky bottom-0 bg-white">
                  <a href={`mailto:${enquiryDetailDrawer.email}`} className="w-full inline-flex items-center justify-center gap-2 bg-pink-500 text-white py-2 rounded-lg hover:bg-pink-600 transition font-medium">Contact via Email</a>
                </div>
              </div>
            </div>
          )}

          {/* ===== KIT ENQUIRIES TAB ===== */}
          {activeTab === "kits" && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-md">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={kitSearch}
                    onChange={(e) => {
                      setKitSearch(e.target.value);
                      fetchKitEnquiries(1, e.target.value, kitTypeFilter, kitStatusFilter);
                    }}
                    placeholder="Search kit enquiries..."
                    className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-[#DF4607] focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={kitTypeFilter}
                    onChange={(e) => {
                      setKitTypeFilter(e.target.value);
                      fetchKitEnquiries(1, kitSearch, e.target.value, kitStatusFilter);
                    }}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="">All Types</option>
                    <option value="kit">Kit Builder</option>
                    <option value="customization">Customization</option>
                  </select>

                  <select
                    value={kitStatusFilter}
                    onChange={(e) => {
                      setKitStatusFilter(e.target.value);
                      fetchKitEnquiries(1, kitSearch, kitTypeFilter, e.target.value);
                    }}
                    className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                  >
                    <option value="">All Statuses</option>
                    {KIT_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Filters Row 2: Date Filters for Kit Enquiries */}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={kitDateFilter}
                  onChange={(e) => {
                    setKitDateFilter(e.target.value);
                    if (e.target.value !== "custom") {
                      setKitCustomStart("");
                      setKitCustomEnd("");
                      fetchKitEnquiries(1, kitSearch, kitTypeFilter, kitStatusFilter, e.target.value, "", "");
                    }
                  }}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {kitDateFilter === "custom" && (
                  <>
                    <input
                      type="date"
                      value={kitCustomStart}
                      onChange={(e) => setKitCustomStart(e.target.value)}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="Start Date"
                    />
                    <input
                      type="date"
                      value={kitCustomEnd}
                      onChange={(e) => {
                        setKitCustomEnd(e.target.value);
                        if (kitCustomStart && e.target.value) {
                          fetchKitEnquiries(1, kitSearch, kitTypeFilter, kitStatusFilter, "custom", kitCustomStart, e.target.value);
                        }
                      }}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="End Date"
                    />
                  </>
                )}
              </div>

              {loadingKits ? (
                <div className="flex justify-center py-14">
                  <Loader2 className="animate-spin text-[#DF4607]" size={28} />
                </div>
              ) : kitEnquiries.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-12">No kit enquiries found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="py-2.5 pr-3">Customer</th>
                        <th className="py-2.5 px-2">Type</th>
                        <th className="py-2.5 px-2">Items &amp; Quote</th>
                        <th className="py-2.5 px-2">Status</th>
                        <th className="py-2.5 pl-2 text-right">Submitted At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {kitEnquiries.map((kit) => (
                        <tr
                          key={kit._id}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => setKitDetailDrawer(kit)}
                        >
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-gray-900">{kit.name || "—"}</p>
                            <p className="text-xs text-gray-500">
                              {kit.phone} {kit.email ? `· ${kit.email}` : ""}
                            </p>
                          </td>
                          <td className="py-3 px-2 text-xs">
                            <span className="rounded-full bg-purple-50 px-2 py-0.5 font-semibold text-purple-700">
                              {kit.requestType === "customization"
                                ? `Custom (${kit.customizationType || "other"})`
                                : "Kit Builder"}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-xs text-gray-700">
                            <p>
                              {(kit.selectedProducts || []).length} product(s) &middot; Qty{" "}
                              {kit.quantity || "—"}
                            </p>
                            {kit.totalPrice != null && (
                              <p className="font-semibold text-[#DF4607]">
                                ₹{Number(kit.totalPrice).toLocaleString("en-IN")} + GST
                              </p>
                            )}
                          </td>
                          <td className="py-3 px-2">
                            <select
                              value={kit.status}
                              disabled={updatingStatusId === kit._id}
                              onChange={(e) => handleKitStatusChange(kit._id, e.target.value)}
                              className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-800"
                            >
                              {KIT_STATUSES.map((st) => (
                                <option key={st} value={st}>
                                  {st}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-3 pl-2 text-right text-xs text-gray-500">
                            {formatDateTime(kit.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {kitTotalPages > 1 && (
                <PaginationRow
                  page={kitPage}
                  totalPages={kitTotalPages}
                  onPrev={() =>
                    fetchKitEnquiries(kitPage - 1, kitSearch, kitTypeFilter, kitStatusFilter, kitDateFilter, kitCustomStart, kitCustomEnd)
                  }
                  onNext={() =>
                    fetchKitEnquiries(kitPage + 1, kitSearch, kitTypeFilter, kitStatusFilter, kitDateFilter, kitCustomStart, kitCustomEnd)
                  }
                />
              )}
            </div>
          )}

          {/* KIT ENQUIRY DETAIL DRAWER */}
          {kitDetailDrawer && (
            <div className="fixed inset-0 z-50 flex items-end">
              <div className="absolute inset-0 bg-black/30 transition-opacity" onClick={() => setKitDetailDrawer(null)} />
              <div className="w-full lg:w-96 bg-white shadow-2xl h-full flex flex-col overflow-hidden relative z-10 transform transition-transform duration-300 ease-out translate-x-0">
                <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
                  <h3 className="text-lg font-semibold text-gray-900">Kit Enquiry Details</h3>
                  <button onClick={() => setKitDetailDrawer(null)} className="p-2 hover:bg-gray-100 rounded-lg transition"><X size={20} className="text-gray-500" /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="grid gap-3">
                    <div><p className="text-xs text-gray-500">Name</p><p className="font-medium text-gray-900">{kitDetailDrawer.name || "—"}</p></div>
                    <div><p className="text-xs text-gray-500">Email</p><p className="font-medium text-gray-900">{kitDetailDrawer.email || "—"}</p></div>
                    <div><p className="text-xs text-gray-500">Phone</p><p className="font-medium text-gray-900">{kitDetailDrawer.phone}</p></div>
                    {kitDetailDrawer.company && <div><p className="text-xs text-gray-500">Company</p><p className="font-medium text-gray-900">{kitDetailDrawer.company}</p></div>}
                    <div><p className="text-xs text-gray-500">Request Type</p><span className="inline-block px-2 py-1 bg-purple-100 text-purple-700 rounded-full text-xs font-medium">{kitDetailDrawer.requestType === "customization" ? `Custom (${kitDetailDrawer.customizationType || "other"})` : "Kit Builder"}</span></div>
                    <div><p className="text-xs text-gray-500">Status</p><select value={kitDetailDrawer.status} onChange={(e) => handleKitStatusChange(kitDetailDrawer._id, e.target.value)} disabled={updatingStatusId === kitDetailDrawer._id} className="w-full rounded-lg border border-gray-200 bg-white px-2 py-1 text-xs font-semibold text-gray-800">{KIT_STATUSES.map((st) => (<option key={st} value={st}>{st}</option>))}</select></div>
                    <div><p className="text-xs text-gray-500">Quantity</p><p className="font-medium text-gray-900">{kitDetailDrawer.quantity || "—"}</p></div>
                    {kitDetailDrawer.budget && <div><p className="text-xs text-gray-500">Budget</p><p className="font-medium text-gray-900">₹{Number(kitDetailDrawer.budget).toLocaleString("en-IN")}</p></div>}
                    {kitDetailDrawer.totalPrice != null && <div className="bg-purple-50 border border-purple-200 rounded-lg p-3"><p className="text-xs text-purple-700 mb-1">Total Price</p><p className="text-lg font-bold text-purple-800">₹{Number(kitDetailDrawer.totalPrice).toLocaleString("en-IN")} + GST</p></div>}
                    {kitDetailDrawer.perKitPrice != null && <div><p className="text-xs text-gray-500">Per Kit Price</p><p className="font-medium text-gray-900">₹{Number(kitDetailDrawer.perKitPrice).toLocaleString("en-IN")}</p></div>}
                    <div><p className="text-xs text-gray-500">Submitted At</p><p className="font-medium text-gray-900">{formatDateTime(kitDetailDrawer.createdAt)}</p></div>
                    {kitDetailDrawer.message && <div><p className="text-xs text-gray-500">Message</p><p className="text-sm text-gray-700 whitespace-pre-wrap">{kitDetailDrawer.message}</p></div>}
                    {kitDetailDrawer.selectedProducts && kitDetailDrawer.selectedProducts.length > 0 && <div><p className="text-xs text-gray-500 mb-2">Selected Products ({kitDetailDrawer.selectedProducts.length})</p><div className="space-y-2">{kitDetailDrawer.selectedProducts.map((item, idx) => (<div key={idx} className="bg-gray-50 rounded-lg p-3 text-sm"><p className="font-medium text-gray-900">{item.name || item.productName || `Product ${idx + 1}`}</p>{item.category && <p className="text-xs text-gray-600">Category: {item.category}</p>}{item.price && <p className="text-xs text-gray-600">Price: ₹{Number(item.price).toLocaleString("en-IN")}</p>}{item.quantity && <p className="text-xs text-gray-600">Qty: {item.quantity}</p>}</div>))}</div></div>}
                  </div>
                </div>
                <div className="p-4 border-t border-gray-200 sticky bottom-0 bg-white">
                  {kitDetailDrawer.email && <a href={`mailto:${kitDetailDrawer.email}`} className="w-full inline-flex items-center justify-center gap-2 bg-pink-500 text-white py-2 rounded-lg hover:bg-pink-600 transition font-medium">Contact via Email</a>}
                </div>
              </div>
            </div>
          )}

          {/* ===== PROPOSAL REQUESTS TAB ===== */}
          {activeTab === "proposals" && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="relative max-w-md">
                <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={proposalSearch}
                  onChange={(e) => {
                    setProposalSearch(e.target.value);
                    fetchProposals(proposalDateFilter, proposalCustomStart, proposalCustomEnd);
                  }}
                  placeholder="Search proposals by name, company, programme..."
                  className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-[#DF4607] focus:outline-none"
                />
              </div>

              {/* Date Filters for Proposals */}
              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={proposalDateFilter}
                  onChange={(e) => {
                    setProposalDateFilter(e.target.value);
                    if (e.target.value !== "custom") {
                      setProposalCustomStart("");
                      setProposalCustomEnd("");
                      fetchProposals(e.target.value, "", "");
                    }
                  }}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                >
                  <option value="all">All Dates</option>
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="7d">Last 7 Days</option>
                  <option value="30d">Last 30 Days</option>
                  <option value="custom">Custom Range</option>
                </select>

                {proposalDateFilter === "custom" && (
                  <>
                    <input
                      type="date"
                      value={proposalCustomStart}
                      onChange={(e) => setProposalCustomStart(e.target.value)}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="Start Date"
                    />
                    <input
                      type="date"
                      value={proposalCustomEnd}
                      onChange={(e) => {
                        setProposalCustomEnd(e.target.value);
                        if (proposalCustomStart && e.target.value) {
                          fetchProposals("custom", proposalCustomStart, e.target.value);
                        }
                      }}
                      className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold"
                      placeholder="End Date"
                    />
                  </>
                )}
              </div>

              {loadingProposals ? (
                <div className="flex justify-center py-14">
                  <Loader2 className="animate-spin text-[#DF4607]" size={28} />
                </div>
              ) : filteredProposals.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-12">
                  No proposal requests found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="py-2.5 pr-3">Contact</th>
                        <th className="py-2.5 px-2">Programme / Qty</th>
                        <th className="py-2.5 px-2">Brief</th>
                        <th className="py-2.5 pl-2 text-right">Submitted At</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredProposals.map((prop) => (
                        <tr
                          key={prop._id}
                          className="hover:bg-gray-50 cursor-pointer"
                          onClick={() => setProposalDetailDrawer(prop)}
                        >
                          <td className="py-3 pr-3">
                            <p className="font-semibold text-gray-900">{prop.name}</p>
                            <p className="text-xs text-gray-500">
                              {prop.phone} &middot; {prop.email}
                            </p>
                            {prop.company && (
                              <p className="text-xs text-gray-500">{prop.company}</p>
                            )}
                          </td>
                          <td className="py-3 px-2 text-xs">
                            <p className="font-semibold text-gray-800">
                              {prop.programme || "General"}
                            </p>
                            <p className="text-gray-500">
                              Qty: {prop.qty || "—"}
                              {prop.deadline
                                ? ` · By ${new Date(prop.deadline).toLocaleDateString("en-IN")}`
                                : ""}
                            </p>
                          </td>
                          <td className="py-3 px-2 text-xs text-gray-600 max-w-md">
                            {prop.brief || "—"}
                          </td>
                          <td className="py-3 pl-2 text-right text-xs text-gray-500">
                            {formatDateTime(prop.createdAt)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* PROPOSAL DETAIL DRAWER */}
          {proposalDetailDrawer && (
            <div className="fixed inset-0 z-50 flex items-end">
              <div className="absolute inset-0 bg-black/30 transition-opacity" onClick={() => setProposalDetailDrawer(null)} />
              <div className="w-full lg:w-96 bg-white shadow-2xl h-full flex flex-col overflow-hidden relative z-10 transform transition-transform duration-300 ease-out translate-x-0">
                <div className="flex items-center justify-between p-4 border-b border-gray-200 sticky top-0 bg-white z-10">
                  <h3 className="text-lg font-semibold text-gray-900">Proposal Request Details</h3>
                  <button onClick={() => setProposalDetailDrawer(null)} className="p-2 hover:bg-gray-100 rounded-lg transition"><X size={20} className="text-gray-500" /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4">
                  <div className="grid gap-3">
                    <div><p className="text-xs text-gray-500">Name</p><p className="font-medium text-gray-900">{proposalDetailDrawer.name}</p></div>
                    <div><p className="text-xs text-gray-500">Email</p><p className="font-medium text-gray-900">{proposalDetailDrawer.email}</p></div>
                    <div><p className="text-xs text-gray-500">Phone</p><p className="font-medium text-gray-900">{proposalDetailDrawer.phone}</p></div>
                    {proposalDetailDrawer.company && <div><p className="text-xs text-gray-500">Company</p><p className="font-medium text-gray-900">{proposalDetailDrawer.company}</p></div>}
                    <div><p className="text-xs text-gray-500">Programme</p><p className="font-medium text-gray-900">{proposalDetailDrawer.programme || "General"}</p></div>
                    {proposalDetailDrawer.qty && <div><p className="text-xs text-gray-500">Quantity</p><p className="font-medium text-gray-900">{proposalDetailDrawer.qty}</p></div>}
                    {proposalDetailDrawer.deadline && <div><p className="text-xs text-gray-500">Deadline</p><p className="font-medium text-gray-900">{new Date(proposalDetailDrawer.deadline).toLocaleDateString("en-IN")}</p></div>}
                    <div><p className="text-xs text-gray-500">Submitted At</p><p className="font-medium text-gray-900">{formatDateTime(proposalDetailDrawer.createdAt)}</p></div>
                    {proposalDetailDrawer.brief && <div><p className="text-xs text-gray-500">Brief</p><p className="text-sm text-gray-700 whitespace-pre-wrap">{proposalDetailDrawer.brief}</p></div>}
                  </div>
                </div>
                <div className="p-4 border-t border-gray-200 sticky bottom-0 bg-white">
                  <a href={`mailto:${proposalDetailDrawer.email}`} className="w-full inline-flex items-center justify-center gap-2 bg-pink-500 text-white py-2 rounded-lg hover:bg-pink-600 transition font-medium">Contact via Email</a>
                </div>
              </div>
            </div>
          )}

          {/* ===== USERS TAB ===== */}
          {activeTab === "users" && (
            <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
                <div className="relative max-w-md flex-1">
                  <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users by name, email, role..."
                    className="w-full rounded-xl border border-gray-200 pl-9 pr-3 py-2 text-sm focus:border-[#DF4607] focus:outline-none"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={handleOpenAdminProfile}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:border-gray-300"
                  >
                    <User size={14} className="text-gray-500" />
                    My Profile
                  </button>
                  <button
                    onClick={() => setChangePasswordModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:border-gray-300"
                  >
                    <Lock size={14} className="text-gray-500" />
                    Change Password
                  </button>
                </div>
              </div>

              {loadingUsers ? (
                <div className="flex justify-center py-14">
                  <Loader2 className="animate-spin text-[#DF4607]" size={28} />
                </div>
              ) : filteredUsers.length === 0 ? (
                <p className="text-center text-sm text-gray-500 py-12">No users found.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                      <tr>
                        <th className="py-2.5 pr-3">Name</th>
                        <th className="py-2.5 px-2">Email</th>
                        <th className="py-2.5 px-2">Role</th>
                        <th className="py-2.5 pl-2 text-center">Verified</th>
                        <th className="py-2.5 pl-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {filteredUsers.map((u) => (
                        <tr key={u._id} className="hover:bg-gray-50">
                          <td className="py-3 pr-3 font-semibold text-gray-900">{u.name}</td>
                          <td className="py-3 px-2 text-xs text-gray-600">{u.email}</td>
                          <td className="py-3 px-2">
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 capitalize">
                              {u.role}
                            </span>
                          </td>
                          <td className="py-3 pl-2 text-right text-xs">
                            {u.isEmailVerified ? (
                              <span className="text-emerald-600 font-semibold">Verified</span>
                            ) : (
                              <span className="text-amber-600 font-semibold">Pending</span>
                            )}
                          </td>
                          <td className="py-3 text-right space-x-2">
                            <button onClick={() => handleEditUser(u)}>Edit</button>
                            <button onClick={() => handleResetPassword(u)}>Reset password</button>
                            <button disabled={isProtectedAdmin(u)} className="disabled:opacity-50" onClick={() => handleDeleteUser(u)}>Delete</button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* ===== VISITOR & PRODUCT FOOTPRINTS TAB ===== */}
          {activeTab === "footprints" && (
            <div className="space-y-4">
              {!loadingFootprints && footprintsData && <TimeSpentSummary data={footprintsData} />}
              <FootprintsTab
              data={footprintsData}
              loading={loadingFootprints}
              range={dateRange}
              onRangeChange={setDateRange}
            />
            </div>
          )}
        </div>
      {editUserModal && (
        <EditUserModal
          user={editUserModal}
          protectRole={isProtectedAdmin(editUserModal)}
          formData={editFormData}
          onClose={() => setEditUserModal(null)}
          onChange={setEditFormData}
          onSave={handleSaveUser}
          loading={userActionLoading === editUserModal?._id}
        />
      )}
      {resetPasswordModal && (
        <ResetPasswordModal
          user={resetPasswordModal}
          formData={resetPasswordForm}
          onClose={() => setResetPasswordModal(null)}
          onChange={setResetPasswordForm}
          onSave={handleSavePassword}
          loading={userActionLoading === resetPasswordModal?._id}
        />
      )}
      {deleteConfirmModal && (
        <DeleteConfirmModal
          user={deleteConfirmModal}
          onClose={() => setDeleteConfirmModal(null)}
          onConfirm={handleConfirmDelete}
          loading={userActionLoading === deleteConfirmModal?._id}
        />
      )}
      {adminProfileModal && (
        <AdminProfileModal
          admin={admin}
          formData={adminProfileForm}
          onClose={() => setAdminProfileModal(false)}
          onChange={setAdminProfileForm}
          onSave={handleSaveAdminProfile}
          loading={userActionLoading === "profile"}
        />
      )}
      {changePasswordModal && (
        <ChangePasswordModal
          formData={changePasswordForm}
          onClose={() => setChangePasswordModal(false)}
          onChange={setChangePasswordForm}
          onSave={handleChangePassword}
          loading={userActionLoading === "password"}
        />
      )}
      </div>

      {/* BULK ASSIGN MODAL */}
      {bulkAssignOpen && (
        <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
          <div className="bg-white w-full max-w-5xl rounded-2xl overflow-hidden shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
              <h2 className="text-lg font-bold flex items-center gap-2">
                <UserPlus size={20} className="text-[#F36F21]" />
                Bulk Assign Unassigned Leads
              </h2>
              <button
                type="button"
                onClick={() => setBulkAssignOpen(false)}
                className="hover:bg-white/15 p-2 rounded-full transition"
              >
                <X size={20} />
              </button>
            </div>

            {successMessage && (
              <div className="p-3 bg-emerald-50 border-b border-emerald-200 text-emerald-800 flex items-center gap-2 text-sm font-semibold">
                <Check size={18} />
                {successMessage}
              </div>
            )}

            <div className="flex-1 overflow-y-auto grid lg:grid-cols-3 gap-6 p-6">
              <div className="lg:col-span-2 space-y-4">
                <input
                  value={bulkSearchTerm}
                  onChange={(e) => {
                    setBulkSearchTerm(e.target.value);
                    fetchBulkLeads(1, e.target.value);
                  }}
                  placeholder="Search unassigned leads..."
                  className="w-full p-2.5 rounded-xl border border-gray-300 text-sm focus:border-[#DF4607] focus:outline-none"
                />

                <p className="text-xs text-gray-500">
                  Page {bulkLeadsPage} of {bulkLeadsTotalPages} ({bulkLeadsTotal} unassigned leads)
                </p>

                {loadingBulkLeads ? (
                  <div className="flex justify-center py-14">
                    <Loader2 className="animate-spin text-[#DF4607]" size={28} />
                  </div>
                ) : bulkLeads.length === 0 ? (
                  <p className="text-center text-sm text-gray-500 py-10">
                    No unassigned leads found.
                  </p>
                ) : (
                  <div className="space-y-2.5 max-h-[380px] overflow-y-auto">
                    {bulkLeads.map((lead) => {
                      const checked = selectedLeads.includes(lead._id);
                      return (
                        <div
                          key={lead._id}
                          onClick={() =>
                            setSelectedLeads((prev) =>
                              checked
                                ? prev.filter((id) => id !== lead._id)
                                : [...prev, lead._id]
                            )
                          }
                          className={`border rounded-xl p-3 cursor-pointer transition flex items-start gap-3 ${
                            checked
                              ? "border-[#DF4607] bg-orange-50/60"
                              : "border-gray-200 hover:border-gray-300"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => {}}
                            className="mt-1"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-sm text-gray-900">
                              {lead.fullName}
                            </p>
                            <p className="text-xs text-gray-500">
                              {lead.phone} {lead.email ? `· ${lead.email}` : ""}
                            </p>
                            {lead.company && (
                              <p className="text-xs text-gray-500">{lead.company}</p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {bulkLeadsTotalPages > 1 && (
                  <PaginationRow
                    page={bulkLeadsPage}
                    totalPages={bulkLeadsTotalPages}
                    onPrev={() => fetchBulkLeads(bulkLeadsPage - 1, bulkSearchTerm)}
                    onNext={() => fetchBulkLeads(bulkLeadsPage + 1, bulkSearchTerm)}
                  />
                )}
              </div>

              <div className="space-y-4">
                <div className="rounded-xl bg-orange-50 border border-orange-200 p-4">
                  <p className="text-xs font-semibold text-gray-600">Selected Leads</p>
                  <p className="text-3xl font-bold text-[#DF4607]">{selectedLeads.length}</p>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Assign To ({availableAssignees.length} user(s))
                  </label>
                  <select
                    value={selectedAssociate}
                    onChange={(e) => setSelectedAssociate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-gray-300 text-sm bg-white"
                  >
                    <option value="">-- Select Assignee --</option>
                    {availableAssignees.map((u) => (
                      <option key={u._id} value={u._id}>
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={handleBulkAssign}
                  disabled={!selectedAssociate || selectedLeads.length === 0 || loadingBulkLeads}
                  className="w-full py-2.5 rounded-xl bg-[#DF4607] text-white text-sm font-semibold hover:bg-[#C63D06] disabled:opacity-40"
                >
                  Assign {selectedLeads.length} Lead(s)
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

function LeadMixCard({ statusBreakdown, kpis, loaded, rangeLabel }) {
  const totals = {};
  (statusBreakdown || []).forEach((item) => {
    const name = String(item._id || item.status || item.label || item.name || "No status");
    totals[name] = (totals[name] || 0) + Number(item.count ?? item.total ?? item.value ?? 0);
  });
  let data = Object.entries(totals)
    .map(([name, value]) => ({ name, value }))
    .filter((d) => d.value > 0);

  const isFallback = data.length === 0;
  if (isFallback) {
    data = [
      { name: "Website Enquiries", value: Number(kpis.totalEnquiries) || 0 },
      { name: "Kit & Custom", value: Number(kpis.totalKitEnquiries) || 0 },
      { name: "Proposals", value: Number(kpis.totalProposals) || 0 },
    ].filter((d) => d.value > 0);
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);
  const share = (value) => `${((value / total) * 100).toFixed(1)}%`;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <h3 className="text-sm font-bold text-gray-900 mb-1">
        {isFallback ? "Lead Channel Mix" : "Lead Status Mix"}
      </h3>
      <p className="text-xs text-gray-500 mb-3">
        {isFallback ? "All lead sources" : "Website enquiries by status"}, {rangeLabel}
      </p>

      {total === 0 ? (
        <div className="h-56 flex items-center justify-center rounded-xl bg-gray-50 px-4 text-center text-xs text-gray-500">
          {loaded
            ? `No leads in ${rangeLabel}. Choose a longer date range.`
            : "Overview data has not loaded. Press Refresh."}
        </div>
      ) : (
        <>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={data} dataKey="value" nameKey="name" innerRadius={50} outerRadius={75} isAnimationActive={false}>
                  {data.map((d, i) => (
                    <Cell key={d.name} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value, name) => [`${value} (${share(value)})`, name]} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 space-y-1.5 text-xs">
            {data.map((d, i) => (
              <li key={d.name} className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[i % PIE_COLORS.length] }} />
                <span className="flex-1 text-gray-700">{d.name}</span>
                <span className="font-semibold text-gray-900">{d.value}</span>
                <span className="w-12 text-right text-gray-500">{share(d.value)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 border-t border-gray-100 pt-2 text-xs font-semibold text-gray-900">Total: {total}</p>
        </>
      )}
    </div>
  );
}

function DailyEnquiryTable({ rows, range }) {
  const days = [...(rows || [])].reverse();
  if (days.length === 0) return null;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-5 shadow-sm">
      <h3 className="text-sm font-bold text-gray-900 mb-1">Daily Website Enquiries</h3>
      <p className="text-xs text-gray-500 mb-3">Newest first. Days run 5:30 AM to 5:30 AM IST.</p>
      {days.length >= 30 && ["90d", "1y", "all"].includes(range) && (
        <p className="mb-3 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Only 30 days are returned for this range and recent days may be missing. Use last 30 days for current data.
        </p>
      )}
      <ul className="max-h-56 overflow-y-auto divide-y divide-gray-100 text-xs">
        {days.map((d) => (
          <li key={d._id} className="flex justify-between py-2">
            <span className="text-gray-700">{formatDay(d._id)}</span>
            <span className="font-semibold text-gray-900">
              {d.count} {d.count === 1 ? "enquiry" : "enquiries"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TimeSpentSummary({ data }) {
  const sessions = data.recentSessions || [];
  const timed = sessions.filter((s) => s.totalTimeSeconds > 0);
  const average = timed.reduce((sum, s) => sum + s.totalTimeSeconds, 0) / (timed.length || 1);
  const slowest = data.overview?.avgTimePerPage?.[0];

  const cards = [
    {
      label: "Avg. Session Time",
      value: timed.length ? formatDuration(average) : "—",
      note: `From ${timed.length} recent session(s) with recorded time`,
    },
    {
      label: "Longest Avg. Page Dwell",
      value: slowest ? formatDuration(slowest.avgTimeSeconds) : "—",
      note: slowest?.route || "No page time recorded",
    },
    {
      label: "Latest Visitor Activity",
      value: formatDateTime(sessions[0]?.updatedAt),
      note: "Most recently updated session",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {cards.map((c) => (
        <div key={c.label} className="bg-white border border-gray-200 rounded-2xl p-4 shadow-sm">
          <p className="text-xs font-semibold text-gray-500">{c.label}</p>
          <p className="mt-1 text-xl font-bold text-gray-900">{c.value}</p>
          <p className="mt-1 break-all text-[11px] text-gray-500">{c.note}</p>
        </div>
      ))}
    </div>
  );
}

function KpiCard({ title, value, sub, accent, Icon, onClick }) {
  const CardIcon = Icon;
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-left bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm hover:border-orange-300 hover:shadow transition"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gray-500">
          {title}
        </span>
        <CardIcon size={18} className={accent} />
      </div>
      <p className="text-2xl sm:text-3xl font-bold text-gray-900">
        {Number(value || 0).toLocaleString("en-IN")}
      </p>
      {sub && <p className="text-[11px] text-gray-500 mt-1">{sub}</p>}
    </button>
  );
}

function PaginationRow({ page, totalPages, onPrev, onNext }) {
  return (
    <div className="flex items-center justify-between pt-3 border-t border-gray-200 text-xs">
      <button
        type="button"
        disabled={page <= 1}
        onClick={onPrev}
        className="px-3 py-1.5 rounded-lg border border-gray-200 font-semibold text-gray-700 disabled:opacity-40 hover:bg-gray-50"
      >
        Previous
      </button>
      <span className="font-semibold text-gray-600">
        Page {page} of {totalPages}
      </span>
      <button
        type="button"
        disabled={page >= totalPages}
        onClick={onNext}
        className="px-3 py-1.5 rounded-lg border border-gray-200 font-semibold text-gray-700 disabled:opacity-40 hover:bg-gray-50"
      >
        Next
      </button>
    </div>
  );
}

// ===== USER MANAGEMENT MODALS =====

function EditUserModal({ user, protectRole, formData, onClose, onChange, onSave, loading }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <User size={20} className="text-[#F36F21]" />
            Edit User Details
          </h2>
          <button onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Full Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => onChange({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Role</label>
            <select
              value={formData.role}
              onChange={(e) => onChange({ ...formData, role: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            >
              <option value="customer" disabled={protectRole}>Customer</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, formData, onClose, onChange, onSave, loading }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Key size={20} className="text-[#F36F21]" />
            Reset Password for {user.name}
          </h2>
          <button onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Enter a new password (min 6 characters).</p>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">New Password</label>
            <input
              type="password"
              value={formData.newPassword}
              onChange={(e) => onChange({ ...formData, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Confirm Password</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => onChange({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function DeleteConfirmModal({ user, onClose, onConfirm, loading }) {
  if (!user) return null;
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-red-600 text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Trash2 size={20} />
            Delete User
          </h2>
          <button onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-50 border border-red-100 rounded-lg">
            <Trash2 size={24} className="text-red-600 shrink-0" />
            <div>
              <p className="font-semibold text-gray-900">Are you sure?</p>
              <p className="text-sm text-gray-600">This will permanently delete <strong>{user.name}</strong> ({user.email}). This action cannot be undone.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50">
              {loading ? "Deleting..." : "Delete User"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function AdminProfileModal({ admin, formData, onClose, onChange, onSave, loading }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <User size={20} className="text-[#F36F21]" />
            My Profile
          </h2>
          <button onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Full Name</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Email</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => onChange({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ChangePasswordModal({ formData, onClose, onChange, onSave, loading }) {
  return (
    <div className="fixed inset-0 bg-black/60 flex justify-center items-center z-50 p-4">
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Lock size={20} className="text-[#F36F21]" />
            Change Password
          </h2>
          <button onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Your current password is required to change your password.</p>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Current Password</label>
            <input
              type="password"
              value={formData.currentPassword}
              onChange={(e) => onChange({ ...formData, currentPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">New Password</label>
            <input
              type="password"
              value={formData.newPassword}
              onChange={(e) => onChange({ ...formData, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-1.5">Confirm New Password</label>
            <input
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => onChange({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Changing..." : "Change Password"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
