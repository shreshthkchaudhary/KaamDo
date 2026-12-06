import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  searchUsers,
  getFavoriteWorkerIds,
  addFavoriteWorker,
  removeFavoriteWorker,
} from '../api';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';

export default function PeoplePage() {
  const { user: currentUser } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [users, setUsers] = useState([]);
  const [favoriteIds, setFavoriteIds] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentUser && ['poster', 'admin'].includes(currentUser.role)) {
      getFavoriteWorkerIds()
        .then((res) => setFavoriteIds(res.data.worker_ids || []))
        .catch(() => {});
    }
  }, [currentUser]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 200);
    return () => clearTimeout(timer);
  }, [query, roleFilter]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const params = {};
      if (query.trim()) params.q = query.trim();
      if (roleFilter) params.role = roleFilter;
      const res = await searchUsers(params);
      setUsers(res.data.users || []);
    } catch (err) {
      console.error('Failed to search users:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async (workerId) => {
    const isFav = favoriteIds.includes(workerId);
    try {
      if (isFav) {
        await removeFavoriteWorker(workerId);
        setFavoriteIds((prev) => prev.filter((id) => id !== workerId));
      } else {
        await addFavoriteWorker(workerId);
        setFavoriteIds((prev) => [...prev, workerId]);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Could not update favourite');
    }
  };

  const canPosterActions = currentUser && ['poster', 'admin'].includes(currentUser.role);

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 animate-fadeInUp">
      <div className="mb-8">
        <h1 className="text-3xl font-bold font-[Syne] text-dark">Find People</h1>
        <p className="text-text-muted mt-1">
          Search anyone on KaamDo by their Unique ID (e.g. <span className="font-mono font-semibold text-primary">KD-0003</span>), name, or skill
        </p>
      </div>

      {/* Search & Role Filter */}
      <div className="glass-card p-5 mb-6 flex flex-col md:flex-row gap-4 items-stretch md:items-center">
        <div className="relative flex-1">
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted">🔍</span>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by Unique ID (KD-0003), name, or skill..."
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-cream-dark bg-cream/40 text-sm
                       focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary"
          />
        </div>

        <div className="flex gap-2">
          {[
            { value: '', label: 'Everyone' },
            { value: 'worker', label: 'Workers' },
            { value: 'poster', label: 'Posters' },
          ].map((opt) => (
            <button
              key={opt.value || 'all'}
              onClick={() => setRoleFilter(opt.value)}
              className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer
                ${roleFilter === opt.value
                  ? 'bg-primary text-white shadow-sm'
                  : 'bg-white text-text-muted border border-cream-dark hover:bg-primary-50'
                }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="text-center py-12 text-text-muted">Searching directory...</div>
      ) : users.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-4xl mb-3">🕵️</p>
          <p className="font-semibold text-dark text-lg">No matching users found</p>
          <p className="text-sm text-text-muted mt-1">
            Try searching another Unique ID (like KD-0002), name, or skill.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5 stagger">
          {users.map((u) => {
            const isSelf = currentUser && currentUser.id === u.id;
            const isWorkerTarget = ['worker', 'admin'].includes(u.role);
            const isFav = favoriteIds.includes(u.id);
            const code = u.user_code || `KD-${String(u.id).padStart(4, '0')}`;

            return (
              <div key={u.id} className="glass-card p-5 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2 mb-3">
                    <Link to={`/profile/${u.id}`} className="flex items-center gap-3 group">
                      <div className="w-11 h-11 rounded-full bg-primary flex items-center justify-center text-white font-bold text-lg shrink-0 group-hover:scale-105 transition-transform">
                        {u.name?.charAt(0)?.toUpperCase()}
                      </div>
                      <div>
                        <h3 className="font-bold text-dark group-hover:text-primary transition-colors">
                          {u.name}
                        </h3>
                        <span className="inline-block font-mono text-xs font-semibold px-2 py-0.5 rounded-md bg-primary-50 text-primary">
                          {code}
                        </span>
                      </div>
                    </Link>

                    <span className="px-2.5 py-1 rounded-full text-[11px] font-bold uppercase bg-cream-dark text-text-muted">
                      {u.role}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 mb-3">
                    <StarRating rating={u.avg_rating || 0} size="sm" />
                    <span className="text-xs text-text-muted">· {u.total_tasks || 0} tasks</span>
                  </div>

                  {u.skills && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {u.skills.split(',').map((s) => (
                        <span
                          key={s}
                          className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-accent/10 text-accent-dark"
                        >
                          {s.trim()}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-cream-dark/60 flex flex-wrap gap-2">
                  <Link
                    to={`/profile/${u.id}`}
                    className="px-3 py-2 rounded-xl text-xs font-semibold bg-cream text-dark hover:bg-cream-dark transition-all"
                  >
                    Profile
                  </Link>

                  {currentUser && !isSelf && (
                    <button
                      onClick={() => navigate(`/chat?dm=${u.id}`)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold bg-primary-50 text-primary hover:bg-primary/15 transition-all cursor-pointer"
                    >
                      💬 Chat
                    </button>
                  )}

                  {canPosterActions && !isSelf && isWorkerTarget && (
                    <>
                      <button
                        onClick={() => handleToggleFavorite(u.id)}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer border
                          ${isFav
                            ? 'bg-rose-50 text-rose-600 border-rose-200'
                            : 'bg-white text-text-muted border-cream-dark hover:border-rose-300'
                          }`}
                      >
                        {isFav ? '❤️ Saved' : '🤍 Save'}
                      </button>
                      <button
                        onClick={() => navigate(`/post-task?workerId=${u.id}`)}
                        className="flex-1 py-2 px-3 rounded-xl text-xs font-semibold bg-primary text-white hover:bg-primary-light transition-all cursor-pointer"
                      >
                        🔁 Assign
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
