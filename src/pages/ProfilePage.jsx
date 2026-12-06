import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getUserProfile,
  getUserRatings,
  getFavoriteWorkerIds,
  addFavoriteWorker,
  removeFavoriteWorker,
} from '../api';
import { useAuth } from '../context/AuthContext';
import StarRating from '../components/StarRating';

export default function ProfilePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useAuth();
  const [profileUser, setProfileUser] = useState(null);
  const [ratings, setRatings] = useState([]);
  const [avgRating, setAvgRating] = useState(0);
  const [isFavorited, setIsFavorited] = useState(false);
  const [favLoading, setFavLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [loading, setLoading] = useState(true);

  const isOwnProfile = currentUser && String(currentUser.id) === String(id);

  useEffect(() => {
    fetchProfileAndRatings();
  }, [id, currentUser]);

  const fetchProfileAndRatings = async () => {
    setLoading(true);
    try {
      const [profileRes, ratingsRes] = await Promise.all([
        getUserProfile(id),
        getUserRatings(id),
      ]);
      setProfileUser(profileRes.data.user);
      setRatings(ratingsRes.data.ratings || []);
      setAvgRating(ratingsRes.data.avg_rating || 0);

      if (currentUser && ['poster', 'admin'].includes(currentUser.role) && String(currentUser.id) !== String(id)) {
        const favRes = await getFavoriteWorkerIds();
        setIsFavorited((favRes.data.worker_ids || []).includes(Number(id)));
      }
    } catch (err) {
      console.error(err);
      if (isOwnProfile) {
        setProfileUser(currentUser);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    setFavLoading(true);
    try {
      if (isFavorited) {
        await removeFavoriteWorker(id);
        setIsFavorited(false);
      } else {
        await addFavoriteWorker(id);
        setIsFavorited(true);
      }
    } catch (err) {
      alert(err.response?.data?.error || 'Could not update favourite');
    } finally {
      setFavLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-text-muted">Loading profile...</div>
      </div>
    );
  }

  const canInteractWithWorker =
    currentUser &&
    !isOwnProfile &&
    ['poster', 'admin'].includes(currentUser.role) &&
    profileUser &&
    ['worker', 'admin'].includes(profileUser.role);

  return (
    <div className="max-w-3xl mx-auto px-4 py-8 animate-fadeInUp">
      {/* Profile header */}
      <div className="glass-card p-8 mb-6 text-center">
        <div className="w-20 h-20 mx-auto rounded-full bg-primary flex items-center justify-center
                        text-3xl font-bold text-white font-[Syne] mb-4 shadow-lg">
          {profileUser?.name?.charAt(0)?.toUpperCase() || '?'}
        </div>
        <h1 className="text-2xl font-bold font-[Syne] text-dark">
          {profileUser?.name || `User #${id}`}
        </h1>
        {profileUser && (
          <div className="mt-2 flex items-center justify-center gap-2">
            <span className="font-mono text-xs font-bold px-3 py-1 rounded-full bg-primary-50 text-primary border border-primary/20">
              Unique ID: {profileUser.user_code || `KD-${String(profileUser.id || id).padStart(4, '0')}`}
            </span>
            <button
              type="button"
              onClick={() => {
                const code = profileUser.user_code || `KD-${String(profileUser.id || id).padStart(4, '0')}`;
                navigator.clipboard?.writeText(code);
                setCopiedId(true);
                setTimeout(() => setCopiedId(false), 1800);
              }}
              className="text-xs px-2.5 py-1 rounded-full bg-cream hover:bg-cream-dark text-text-muted font-medium cursor-pointer transition-all"
            >
              {copiedId ? '✅ Copied' : '📋 Copy ID'}
            </button>
          </div>
        )}
        {isOwnProfile && profileUser?.email && (
          <p className="text-text-muted mt-1.5 text-sm">{profileUser.email}</p>
        )}

        <div className="flex items-center justify-center gap-6 mt-4">
          <div className="text-center">
            <p className="text-sm text-text-muted">Role</p>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary-50 text-primary mt-1 inline-block">
              {profileUser?.role?.toUpperCase() || 'USER'}
            </span>
          </div>
          <div className="text-center">
            <p className="text-sm text-text-muted">Rating</p>
            <StarRating rating={avgRating} size="lg" />
          </div>
          <div className="text-center">
            <p className="text-sm text-text-muted">Tasks</p>
            <p className="text-xl font-bold text-dark">{profileUser?.total_tasks || 0}</p>
          </div>
        </div>

        {/* Skills */}
        {profileUser?.skills && (
          <div className="mt-4">
            <p className="text-sm text-text-muted mb-2">Skills</p>
            <div className="flex flex-wrap justify-center gap-2">
              {profileUser.skills.split(',').map((s) => (
                <span key={s} className="px-3 py-1 rounded-full text-xs font-medium
                                         bg-accent/10 text-accent-dark">
                  {s.trim()}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Quick actions for viewing another user */}
        {currentUser && !isOwnProfile && profileUser && (
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {canInteractWithWorker && (
              <>
                <button
                  onClick={handleToggleFavorite}
                  disabled={favLoading}
                  className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer border
                    ${isFavorited
                      ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                      : 'bg-white text-dark border-cream-dark hover:border-rose-300'
                    }`}
                >
                  {isFavorited ? '❤️ Favourited Worker' : '🤍 Favourite Worker'}
                </button>
                <button
                  onClick={() => navigate(`/post-task?workerId=${profileUser.id}`)}
                  className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary text-white hover:bg-primary-light transition-all shadow-md cursor-pointer"
                >
                  🔁 Assign Task
                </button>
              </>
            )}
            <button
              onClick={() => navigate(`/chat?dm=${profileUser.id}`)}
              className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-primary-50 text-primary hover:bg-primary/15 transition-all cursor-pointer"
            >
              💬 Chat with {profileUser.name}
            </button>
          </div>
        )}
      </div>

      {/* Ratings */}
      <h2 className="text-xl font-bold font-[Syne] text-dark mb-4">
        Reviews ({ratings.length})
      </h2>
      <div className="space-y-4 stagger">
        {ratings.length === 0 ? (
          <div className="glass-card p-8 text-center">
            <p className="text-3xl mb-2">📝</p>
            <p className="text-text-muted">No reviews yet</p>
          </div>
        ) : (
          ratings.map((r) => (
            <div key={r.id} className="glass-card p-5">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-full bg-primary-50 flex items-center
                                  justify-center text-xs font-bold text-primary">
                    {r.rater_name?.charAt(0)?.toUpperCase()}
                  </div>
                  <span className="font-semibold text-sm text-dark">{r.rater_name}</span>
                </div>
                <StarRating rating={r.score} size="sm" showValue={false} />
              </div>
              {r.comment && (
                <p className="text-sm text-text-muted italic">"{r.comment}"</p>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
