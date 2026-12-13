import { memo, useState, useRef, useEffect } from "react";
import { Search, User, Lock, X, Loader2, Key, Trash2 } from "lucide-react";
import API, { apiCache } from "../../config/api";
import storageUtils from "../../utils/storageUtils";

function AdminUsersTab({ admin, setAdmin, allUsers, setAllUsers, loadingUsers, fetchDashboardSummary }) {
  const [userSearch, setUserSearch] = useState("");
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

  return (
    <>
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
    </>
  );
}

// ===== USER MANAGEMENT MODALS =====

function UserDialog({ children, onClose, loading }) {
  const dialog = useRef(null);
  useEffect(() => {
    const element = dialog.current;
    const previous = document.activeElement;
    element.showModal();
    return () => {
      element.close();
      if (previous?.isConnected) previous.focus();
    };
  }, []);
  return (
    <dialog ref={dialog} aria-labelledby="user-dialog-title"
      className="m-auto w-full max-w-md rounded-2xl p-0 backdrop:bg-black/60"
      onCancel={event => { event.preventDefault(); if (!loading) onClose(); }}>
      {children}
    </dialog>
  );
}

const EditUserModal = memo(function EditUserModal({ user, protectRole, formData, onClose, onChange, onSave, loading }) {
  if (!user) return null;
  return (
    <UserDialog loading={loading} onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 id="user-dialog-title" className="text-lg font-bold flex items-center gap-2">
            <User size={20} className="text-[#F36F21]" />
            Edit User Details
          </h2>
          <button disabled={loading} aria-label="Close dialog" onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="account-full-name" className="block text-sm font-medium text-gray-900 mb-1.5">Full Name</label>
            <input id="account-full-name"
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label htmlFor="account-email" className="block text-sm font-medium text-gray-900 mb-1.5">Email</label>
            <input id="account-email"
              type="email"
              value={formData.email}
              onChange={(e) => onChange({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label htmlFor="account-role" className="block text-sm font-medium text-gray-900 mb-1.5">Role</label>
            <select id="account-role"
              value={formData.role}
              onChange={(e) => onChange({ ...formData, role: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            >
              <option value="customer" disabled={protectRole}>Customer</option>
              <option value="associate" disabled={protectRole}>Associate</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div className="flex gap-3 pt-4">
            <button disabled={loading} onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </UserDialog>
  );
});

const ResetPasswordModal = memo(function ResetPasswordModal({ user, formData, onClose, onChange, onSave, loading }) {
  if (!user) return null;
  return (
    <UserDialog loading={loading} onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 id="user-dialog-title" className="text-lg font-bold flex items-center gap-2">
            <Key size={20} className="text-[#F36F21]" />
            Reset Password for {user.name}
          </h2>
          <button disabled={loading} aria-label="Close dialog" onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Enter a new password (min 6 characters).</p>
          <div>
            <label htmlFor="account-new-password" className="block text-sm font-medium text-gray-900 mb-1.5">New Password</label>
            <input id="account-new-password"
              type="password"
              value={formData.newPassword}
              onChange={(e) => onChange({ ...formData, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="account-confirm-password" className="block text-sm font-medium text-gray-900 mb-1.5">Confirm Password</label>
            <input id="account-confirm-password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => onChange({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button disabled={loading} onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Resetting..." : "Reset Password"}
            </button>
          </div>
        </div>
      </div>
    </UserDialog>
  );
});

const DeleteConfirmModal = memo(function DeleteConfirmModal({ user, onClose, onConfirm, loading }) {
  if (!user) return null;
  return (
    <UserDialog loading={loading} onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-red-600 text-white">
          <h2 id="user-dialog-title" className="text-lg font-bold flex items-center gap-2">
            <Trash2 size={20} />
            Delete User
          </h2>
          <button disabled={loading} aria-label="Close dialog" onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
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
            <button disabled={loading} onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onConfirm} disabled={loading} className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition disabled:opacity-50">
              {loading ? "Deleting..." : "Delete User"}
            </button>
          </div>
        </div>
      </div>
    </UserDialog>
  );
});

const AdminProfileModal = memo(function AdminProfileModal({ formData, onClose, onChange, onSave, loading }) {
  return (
    <UserDialog loading={loading} onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 id="user-dialog-title" className="text-lg font-bold flex items-center gap-2">
            <User size={20} className="text-[#F36F21]" />
            My Profile
          </h2>
          <button disabled={loading} aria-label="Close dialog" onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <div>
            <label htmlFor="account-full-name" className="block text-sm font-medium text-gray-900 mb-1.5">Full Name</label>
            <input id="account-full-name"
              type="text"
              value={formData.name}
              onChange={(e) => onChange({ ...formData, name: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div>
            <label htmlFor="account-email" className="block text-sm font-medium text-gray-900 mb-1.5">Email</label>
            <input id="account-email"
              type="email"
              value={formData.email}
              onChange={(e) => onChange({ ...formData, email: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button disabled={loading} onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </UserDialog>
  );
});

const ChangePasswordModal = memo(function ChangePasswordModal({ formData, onClose, onChange, onSave, loading }) {
  return (
    <UserDialog loading={loading} onClose={onClose}>
      <div className="bg-white w-full max-w-md rounded-2xl overflow-hidden shadow-2xl">
        <div className="flex justify-between items-center p-5 border-b bg-[#0F172A] text-white">
          <h2 id="user-dialog-title" className="text-lg font-bold flex items-center gap-2">
            <Lock size={20} className="text-[#F36F21]" />
            Change Password
          </h2>
          <button disabled={loading} aria-label="Close dialog" onClick={onClose} className="hover:bg-white/15 p-2 rounded-full transition">
            <X size={20} />
          </button>
        </div>
        <div className="p-6 space-y-4">
          <p className="text-sm text-gray-600">Your current password is required to change your password.</p>
          <div>
            <label htmlFor="account-current-password" className="block text-sm font-medium text-gray-900 mb-1.5">Current Password</label>
            <input id="account-current-password"
              type="password"
              value={formData.currentPassword}
              onChange={(e) => onChange({ ...formData, currentPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="current-password"
            />
          </div>
          <div>
            <label htmlFor="account-new-password" className="block text-sm font-medium text-gray-900 mb-1.5">New Password</label>
            <input id="account-new-password"
              type="password"
              value={formData.newPassword}
              onChange={(e) => onChange({ ...formData, newPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label htmlFor="account-confirm-new-password" className="block text-sm font-medium text-gray-900 mb-1.5">Confirm New Password</label>
            <input id="account-confirm-new-password"
              type="password"
              value={formData.confirmPassword}
              onChange={(e) => onChange({ ...formData, confirmPassword: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-200 rounded-lg text-sm focus:border-[#DF4607] focus:outline-none focus:ring-1 focus:ring-[#DF4607]"
              autoComplete="new-password"
            />
          </div>
          <div className="flex gap-3 pt-4">
            <button disabled={loading} onClick={onClose} className="flex-1 px-4 py-2.5 border border-gray-200 rounded-lg font-semibold text-gray-700 hover:bg-gray-50 transition">
              Cancel
            </button>
            <button onClick={onSave} disabled={loading} className="flex-1 px-4 py-2.5 bg-[#DF4607] text-white rounded-lg font-semibold hover:bg-[#C93E05] transition disabled:opacity-50">
              {loading ? "Changing..." : "Change Password"}
            </button>
          </div>
        </div>
      </div>
    </UserDialog>
  );
});

export default memo(AdminUsersTab);
