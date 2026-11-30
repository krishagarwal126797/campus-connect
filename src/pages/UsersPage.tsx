import React, { useState } from 'react';
import { Plus, Search, ShieldAlert, Users } from 'lucide-react';
import { useCampus } from '../context/CampusContext';
import { UserRole } from '../types/campus';
import { StatusTag } from '../components/StatusTag';
import { EmptyState } from '../components/EmptyState';
import { Modal } from '../components/Modal';

export function UsersPage() {
  const { currentUser, users, addUser, updateUserRole, toggleUserStatus } = useCampus();

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  // Add User Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<UserRole>('student');
  const [department, setDepartment] = useState('Computer Science & Engineering');
  const [identifier, setIdentifier] = useState('');
  const [semester, setSemester] = useState('6');
  const [batch, setBatch] = useState('CSE-A');
  const [designation, setDesignation] = useState('Assistant Professor');
  const [formError, setFormError] = useState<string | null>(null);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Administrator access required"
        description="User and role directory controls are restricted to institutional administrators."
      />
    );
  }

  const filteredUsers = users.filter((u) => {
    const roleMatch = roleFilter === 'all' || u.role === roleFilter;
    const statusMatch = statusFilter === 'all' || u.status === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const searchMatch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.identifier.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q);
    return roleMatch && statusMatch && searchMatch;
  });

  const openAddModal = () => {
    setName('');
    setEmail('');
    setRole('student');
    setDepartment('Computer Science & Engineering');
    setIdentifier('');
    setSemester('6');
    setBatch('CSE-A');
    setDesignation('Assistant Professor');
    setFormError(null);
    setModalOpen(true);
  };

  const handleAddUser = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (name.trim().length < 3) {
      setFormError('Full name must be at least 3 characters.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Enter a valid institutional email address.');
      return;
    }
    if (identifier.trim().length < 3) {
      setFormError('Roll number or Employee ID is required.');
      return;
    }
    const res = addUser({
      name,
      email,
      role,
      department,
      identifier,
      semester: role === 'student' ? Number(semester) : undefined,
      batch: role === 'student' ? batch : undefined,
      designation: role !== 'student' ? designation : undefined,
    });
    if (!res.ok && res.error) {
      setFormError(res.error);
      return;
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header Summary + Add Button */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
          <span>Total Accounts: {users.length}</span>
          <span aria-hidden="true">·</span>
          <span>Students: {users.filter((u) => u.role === 'student').length}</span>
          <span aria-hidden="true">·</span>
          <span>Faculty: {users.filter((u) => u.role === 'faculty').length}</span>
          <span aria-hidden="true">·</span>
          <span>Admins: {users.filter((u) => u.role === 'admin').length}</span>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md transition-colors whitespace-nowrap w-fit"
        >
          <Plus className="w-4 h-4" />
          Add Portal User
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name, email, roll/employee ID, or department..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
          />
        </div>
        <select
          aria-label="Filter by role"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
        >
          <option value="all">All Roles</option>
          <option value="student">Student</option>
          <option value="faculty">Faculty</option>
          <option value="admin">Admin</option>
        </select>
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:border-[#1D4E89]"
        >
          <option value="all">All Statuses</option>
          <option value="Active">Active</option>
          <option value="Inactive">Inactive</option>
        </select>
      </div>

      {/* Users Table */}
      {filteredUsers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No portal users match your search"
          description="Try resetting your search terms or role/status filters."
          actionLabel="Reset Filters"
          onAction={() => {
            setSearchQuery('');
            setRoleFilter('all');
            setStatusFilter('all');
          }}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">User</th>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredUsers.map((user) => {
                  const isSelf = user.id === currentUser.id;
                  return (
                    <tr key={user.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-5">
                        <div className="font-medium text-slate-900">
                          {user.name}
                          {isSelf && (
                            <span className="ml-2 text-xs font-normal text-slate-400">(You)</span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">{user.email}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600">
                        {user.identifier}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        <div>{user.department}</div>
                        <div className="text-slate-400 mt-0.5">
                          {user.role === 'student'
                            ? `Sem ${user.semester ?? 6} · ${user.batch ?? 'CSE-A'}`
                            : user.designation ?? 'Staff'}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          aria-label={`Change role for ${user.name}`}
                          value={user.role}
                          disabled={isSelf}
                          onChange={(e) => updateUserRole(user.id, e.target.value as UserRole)}
                          className="px-2.5 py-1 text-xs font-medium border border-slate-300 rounded bg-white text-slate-700 disabled:bg-slate-100 disabled:text-slate-400 focus:outline-none focus:border-[#1D4E89]"
                        >
                          <option value="student">Student</option>
                          <option value="faculty">Faculty</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <StatusTag
                          label={user.status}
                          tone={user.status === 'Active' ? 'success' : 'neutral'}
                        />
                      </td>
                      <td className="py-3 px-5 text-right">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => toggleUserStatus(user.id)}
                          className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap ${
                            isSelf
                              ? 'bg-slate-50 text-slate-300 border-slate-200 cursor-not-allowed'
                              : user.status === 'Active'
                                ? 'bg-white text-[#B42318] border-slate-200 hover:bg-[#FEF2F2] hover:border-[#F7CECE]'
                                : 'bg-white text-[#1F6E4A] border-slate-200 hover:bg-[#ECF7F1] hover:border-[#C3E4D2]'
                          }`}
                        >
                          {user.status === 'Active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add User Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Institutional User"
        subtitle="Create a new Student, Faculty, or Administrator portal account"
      >
        <form onSubmit={handleAddUser} className="space-y-4">
          {formError && (
            <div className="p-3 rounded-md bg-[#FEF2F2] border border-[#F7CECE] text-xs text-[#B42318]">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Siddharth Menon"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Institutional Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@alderbrook.edu"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                {role === 'student' ? 'Roll Number' : 'Employee ID'}
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={role === 'student' ? 'e.g., BT23CSE092' : 'e.g., FAC-CSE-130'}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">Department</label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
            >
              <option value="Computer Science & Engineering">Computer Science & Engineering</option>
              <option value="Electronics & Communication">Electronics & Communication</option>
              <option value="Mechanical Engineering">Mechanical Engineering</option>
              <option value="Civil Engineering">Civil Engineering</option>
              <option value="Office of Academic Affairs">Office of Academic Affairs</option>
              <option value="Campus IT & Facilities">Campus IT & Facilities</option>
            </select>
          </div>

          {role === 'student' ? (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Semester</label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-[#1D4E89]"
                >
                  {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
                    <option key={s} value={s}>
                      Semester {s}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Batch</label>
                <input
                  type="text"
                  value={batch}
                  onChange={(e) => setBatch(e.target.value)}
                  placeholder="e.g., CSE-A"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
                />
              </div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">Designation</label>
              <input
                type="text"
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g., Associate Professor / Registrar"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-md focus:outline-none focus:border-[#1D4E89]"
              />
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-[#1D4E89] hover:bg-[#163B68] rounded-md"
            >
              Create Account
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
