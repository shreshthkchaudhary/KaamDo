import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getFavoriteWorkers, removeFavoriteWorker } from '../api';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';

export default function FavoritesPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removingId, setRemovingId] = useState(null);

  useEffect(() => {
    fetchFavorites();
  }, []);

  const fetchFavorites = async () => {
    setLoading(true);
    try {
      const res = await getFavoriteWorkers();
      setFavorites(res.data.favorites || []);
    } catch (err) {
      console.error('Failed to load favourite workers:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleRemove = async (workerId) => {
    setRemovingId(workerId);
    try {
      await removeFavoriteWorker(workerId);
      setFavorites((prev) => prev.filter((w) => w.id !== workerId));
    } catch (err) {
      alert(err.response?.data?.error || 'Failed to remove favourite');
    } finally {
      setRemovingId(null);
    }
  };

  if (!user || !['poster', 'admin'].includes(user.role)) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <div className="glass-card p-8">
          <p className="text-4xl mb-3">❤️</p>
          <h1 className="text-2xl font-bold font-[Syne] text-dark mb-2">Favourite Workers</h1>
          <p className="text-text-muted">Only posters and admins can save favourite workers.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 animate-fadeInUp">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold font-[Syne] text-dark">Favourite Workers</h1>
          <p className="text-text-muted mt-1">
            Re-assign tasks directly to workers you trust, or start a chat anytime
          </p>
        </div>
        <Link
          to="/post-task"
          className="px-5 py-2.5 bg-primary text-white font-semibold rounded-xl hover:bg-primary-light transition-all shadow-md text-center"
        >
          + Post New Task
        </Link>
      </div>

      {loading ? (
        <div className="text-center py-12 text-text-muted">Loading favourite workers...</div>
      ) : favorites.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <p className="text-5xl mb-4">🤍</p>
          <h2 className="text-xl font-bold font-[Syne] text-dark mb-2">No Favourite Workers Yet</h2>
          <p className="text-text-muted mb-6 max-w-md mx-auto">
            When workers bid on your tasks or complete jobs for you, click the heart icon to save them here for instant one-click re-hiring!
          </p>
          <Link
            to="/home"
            className="inline-block px-6 py-3 bg-primary text-white font-semibold rounded-xl hover:bg-primary-light transition-all shadow-md"
          >
            Browse Tasks
          </Link>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5 stagger">
          {favorites.map((w) => (
            <div key={w.id} className="glass-card p-6 flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between gap-3 mb-4">
                  <Link to={`/profile/${w.id}`} className="flex items-center gap-3 group">
                    <div className="w-12 h-12 rounded-full bg-primary flex items-center justify-center text-lg font-bold text-white shadow-sm group-hover:scale-105 transition-transform">
                      {w.name?.charAt(0)?.toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-lg text-dark group-hover:text-primary transition-colors">
                          {w.name}
                        </h3>
                        <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded bg-primary-50 text-primary">
                          {w.user_code || `KD-${String(w.id).padStart(4, '0')}`}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-0.5">
                        <StarRating rating={w.avg_rating || 0} size="sm" />
                        <span className="text-xs text-text-muted">· {w.total_tasks || 0} tasks done</span>
                      </div>
                    </div>
                  </Link>

                  <button
                    onClick={() => handleRemove(w.id)}
                    disabled={removingId === w.id}
                    title="Remove from favourites"
                    className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-danger bg-danger/10 hover:bg-danger/20 transition-all cursor-pointer disabled:opacity-50"
                  >
                    {removingId === w.id ? '...' : '💔 Remove'}
                  </button>
                </div>

                {w.skills && (
                  <div className="flex flex-wrap gap-1.5 mb-5">
                    {w.skills.split(',').map((skill) => (
                      <span
                        key={skill}
                        className="px-2.5 py-1 rounded-full text-xs font-medium bg-accent/10 text-accent-dark"
                      >
                        {skill.trim()}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex gap-2.5 pt-3 border-t border-cream-dark/60">
                <button
                  onClick={() => navigate(`/post-task?workerId=${w.id}`)}
                  className="flex-1 py-2.5 px-4 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary-light transition-all shadow-sm cursor-pointer"
                >
                  🔁 Assign Task Again
                </button>
                <button
                  onClick={() => navigate(`/chat?dm=${w.id}`)}
                  className="py-2.5 px-4 bg-primary-50 text-primary text-sm font-semibold rounded-xl hover:bg-primary/15 transition-all cursor-pointer"
                >
                  💬 Chat
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
