import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  getAdminStats,
  getAdminUsers,
  updateAdminUserRole,
  deleteAdminUser,
  getAdminTasks,
  deleteAdminTask,
} from '../api';
import StarRating from '../components/StarRating';

export default function AdminPage() {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [activeTab, setActiveTab] = useState('users');
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionMessage, setActionMessage] = useState(null);
  const [actionError, setActionError] = useState(null);

  useEffect(() => {
    if (user && user.role === 'admin') {
      fetchAdminData();
    } else {
      setLoading(false);
    }
  }, [user]);

  const fetchAdminData = async () => {
    setLoading(true);
    setActionError(null);
    try {
      const [statsRes, usersRes, tasksRes] = await Promise.all([
        getAdminStats(),
        getAdminUsers(),
        getAdminTasks(),
      ]);
      setStats(statsRes.data.stats);
      setUsers(usersRes.data.users);
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      console.error('Failed to load admin data:', err);
      setActionError(err.response?.data?.error || 'Failed to fetch admin data.');
    } finally {
      setLoading(false);
    }
  };

  const handleRoleChange = async (targetUserId, newRole) => {
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await updateAdminUserRole(targetUserId, newRole);
      setActionMessage(res.data.message || 'User role updated.');
      setUsers((prev) =>
        prev.map((u) => (u.id === targetUserId ? { ...u, role: newRole } : u))
      );
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to update user role.');
    }
  };

  const handleDeleteUser = async (targetUserId, userName) => {
    if (!window.confirm(`Are you sure you want to permanently delete user "${userName}"? This will delete all their tasks and bids.`)) {
      return;
    }
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await deleteAdminUser(targetUserId);
      setActionMessage(res.data.message || 'User deleted.');
      setUsers((prev) => prev.filter((u) => u.id !== targetUserId));
      // Refresh tasks too since user's tasks might have been removed
      const tasksRes = await getAdminTasks();
      setTasks(tasksRes.data.tasks);
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to delete user.');
    }
  };

  const handleDeleteTask = async (taskId, taskTitle) => {
    if (!window.confirm(`Are you sure you want to permanently delete task "${taskTitle}"?`)) {
      return;
    }
    setActionMessage(null);
    setActionError(null);
    try {
      const res = await deleteAdminTask(taskId);
      setActionMessage(res.data.message || 'Task deleted.');
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
    } catch (err) {
      setActionError(err.response?.data?.error || 'Failed to delete task.');
    }
  };

  // If user is not an admin
  if (!loading && (!user || user.role !== 'admin')) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-20 text-center animate-fadeInUp">
        <div className="glass-card p-12">
          <div className="w-16 h-16 mx-auto rounded-2xl bg-danger/10 text-danger flex items-center justify-center text-3xl mb-4">
            🔒
          </div>
          <h1 className="text-3xl font-bold font-[Syne] text-dark mb-3">Admin Access Required</h1>
          <p className="text-text-muted mb-8 leading-relaxed">
            You must be logged into an administrator account to view and manage platform data.
          </p>
          <div className="flex justify-center gap-4">
            <Link
              to="/login"
              className="px-6 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-light transition-all shadow-md"
            >
              Sign In as Admin
            </Link>
            <Link
              to="/"
              className="px-6 py-2.5 bg-white text-text-muted font-semibold rounded-xl border border-cream-dark hover:bg-cream"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.toLowerCase();
    return (
      u.name?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.role?.toLowerCase().includes(q)
    );
  });

  const filteredTasks = tasks.filter((t) => {
    const q = searchQuery.toLowerCase();
    return (
      t.title?.toLowerCase().includes(q) ||
      t.category?.toLowerCase().includes(q) ||
      t.poster_name?.toLowerCase().includes(q) ||
      t.status?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 animate-fadeInUp">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
              🛡️ System Administration
            </span>
          </div>
          <h1 className="text-3xl font-bold font-[Syne] text-dark">Platform Control Center</h1>
          <p className="text-text-muted text-sm mt-1">
            Monitor real-time activity, manage user roles, and moderate platform tasks.
          </p>
        </div>
        <button
          onClick={fetchAdminData}
          disabled={loading}
          className="px-4 py-2 bg-white border border-cream-dark text-dark font-medium rounded-xl hover:bg-cream text-sm shadow-sm transition-all flex items-center gap-2"
        >
          <span>🔄</span>
          <span>{loading ? 'Refreshing...' : 'Refresh Data'}</span>
        </button>
      </div>

      {/* Notifications */}
      {actionMessage && (
        <div className="mb-6 p-4 rounded-xl bg-success/10 border border-success/30 text-success text-sm font-medium flex items-center justify-between">
          <span>✅ {actionMessage}</span>
          <button onClick={() => setActionMessage(null)} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}
      {actionError && (
        <div className="mb-6 p-4 rounded-xl bg-danger/10 border border-danger/30 text-danger text-sm font-medium flex items-center justify-between">
          <span>⚠️ {actionError}</span>
          <button onClick={() => setActionError(null)} className="text-xs font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Operational Metrics Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8 stagger">
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-muted">Total Users</span>
              <span className="text-xl">👥</span>
            </div>
            <p className="text-3xl font-bold font-[Syne] text-dark">{stats.users.total}</p>
            <p className="text-xs text-text-muted mt-2">
              {stats.users.posters} Posters · {stats.users.workers} Workers · {stats.users.admins} Admins
            </p>
          </div>

          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-muted">Total Tasks</span>
              <span className="text-xl">📋</span>
            </div>
            <p className="text-3xl font-bold font-[Syne] text-primary">{stats.tasks.total}</p>
            <p className="text-xs text-text-muted mt-2">
              {stats.tasks.open} Open · {stats.tasks.assigned} Active · {stats.tasks.completed} Done
            </p>
          </div>

          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-muted">Bids Placed</span>
              <span className="text-xl">⚡</span>
            </div>
            <p className="text-3xl font-bold font-[Syne] text-accent-dark">{stats.bids.total}</p>
            <p className="text-xs text-text-muted mt-2">
              {stats.bids.accepted} Accepted Offers
            </p>
          </div>

          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-text-muted">Escrow Volume</span>
              <span className="text-xl">🔒</span>
            </div>
            <p className="text-3xl font-bold font-[Syne] text-dark">₹{stats.finance.escrow_volume}</p>
            <p className="text-xs text-text-muted mt-2">
              Locked / Transacted in Bids
            </p>
          </div>
        </div>
      )}

      {/* Tabs and Search Bar */}
      <div className="glass-card p-6 mb-8">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 border-b border-cream-dark pb-4 mb-6">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-white text-text-muted hover:bg-primary-50'
              }`}
            >
              Registered Users ({users.length})
            </button>
            <button
              onClick={() => setActiveTab('tasks')}
              className={`px-5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                activeTab === 'tasks'
                  ? 'bg-primary text-white shadow-md'
                  : 'bg-white text-text-muted hover:bg-primary-50'
              }`}
            >
              Tasks Moderation ({tasks.length})
            </button>
          </div>

          <div className="relative">
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full sm:w-64 px-4 py-2 rounded-xl border border-cream-dark bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-2.5 text-xs text-text-muted hover:text-dark"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Tab 1: Users Table */}
        {activeTab === 'users' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-cream-dark text-text-muted font-semibold">
                  <th className="pb-3 px-3">User</th>
                  <th className="pb-3 px-3">Role</th>
                  <th className="pb-3 px-3">Rating</th>
                  <th className="pb-3 px-3">Tasks</th>
                  <th className="pb-3 px-3">Joined</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-dark/50">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="py-8 text-center text-text-muted">
                      No matching users found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.id} className="hover:bg-cream/40 transition-colors">
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-dark">{u.name}</div>
                        <div className="text-xs text-text-muted">{u.email}</div>
                      </td>
                      <td className="py-3.5 px-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleRoleChange(u.id, e.target.value)}
                          className={`text-xs font-semibold px-2.5 py-1 rounded-lg border focus:outline-none ${
                            u.role === 'admin'
                              ? 'bg-amber-50 text-amber-800 border-amber-300'
                              : u.role === 'worker'
                              ? 'bg-green-50 text-green-800 border-green-200'
                              : 'bg-blue-50 text-blue-800 border-blue-200'
                          }`}
                        >
                          <option value="poster">Poster</option>
                          <option value="worker">Worker</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>
                      <td className="py-3.5 px-3">
                        <StarRating rating={u.avg_rating || 0} size="sm" />
                      </td>
                      <td className="py-3.5 px-3 font-medium text-dark">{u.total_tasks || 0}</td>
                      <td className="py-3.5 px-3 text-xs text-text-muted">
                        {u.created_at ? new Date(u.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        {user.id !== u.id && (
                          <button
                            onClick={() => handleDeleteUser(u.id, u.name)}
                            className="px-3 py-1 rounded-lg text-xs font-semibold text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                          >
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Tasks Moderation Table */}
        {activeTab === 'tasks' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-cream-dark text-text-muted font-semibold">
                  <th className="pb-3 px-3">Task Title</th>
                  <th className="pb-3 px-3">Category</th>
                  <th className="pb-3 px-3">Poster</th>
                  <th className="pb-3 px-3">Budget</th>
                  <th className="pb-3 px-3">Status</th>
                  <th className="pb-3 px-3">Bids</th>
                  <th className="pb-3 px-3">Posted</th>
                  <th className="pb-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-dark/50">
                {filteredTasks.length === 0 ? (
                  <tr>
                    <td colSpan="8" className="py-8 text-center text-text-muted">
                      No matching tasks found.
                    </td>
                  </tr>
                ) : (
                  filteredTasks.map((t) => (
                    <tr key={t.id} className="hover:bg-cream/40 transition-colors">
                      <td className="py-3.5 px-3">
                        <Link
                          to={`/tasks/${t.id}`}
                          className="font-semibold text-primary hover:underline"
                        >
                          {t.title}
                        </Link>
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-cream text-dark border border-cream-dark">
                          {t.category || 'General'}
                        </span>
                      </td>
                      <td className="py-3.5 px-3">
                        <div className="text-dark font-medium">{t.poster_name || 'User'}</div>
                        <div className="text-xs text-text-muted">{t.poster_email}</div>
                      </td>
                      <td className="py-3.5 px-3 font-bold text-primary">₹{t.budget}</td>
                      <td className="py-3.5 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                            t.status === 'open'
                              ? 'bg-success/10 text-success'
                              : t.status === 'assigned'
                              ? 'bg-info/10 text-info'
                              : t.status === 'completed'
                              ? 'bg-primary-50 text-primary'
                              : 'bg-danger/10 text-danger'
                          }`}
                        >
                          {t.status?.toUpperCase()}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-semibold text-dark">{t.bids_count || 0}</td>
                      <td className="py-3.5 px-3 text-xs text-text-muted">
                        {t.created_at ? new Date(t.created_at).toLocaleDateString() : 'N/A'}
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <button
                          onClick={() => handleDeleteTask(t.id, t.title)}
                          className="px-3 py-1 rounded-lg text-xs font-semibold text-danger hover:bg-danger/10 transition-colors cursor-pointer"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
