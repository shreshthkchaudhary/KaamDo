import { Link } from 'react-router-dom';
import StarRating from './StarRating';

export default function BidCard({
  bid,
  isOwnTask,
  onAccept,
  canFavorite = false,
  isFavorited = false,
  onToggleFavorite,
  showChat = false,
}) {
  const statusColors = {
    pending: 'bg-accent/10 text-accent-dark',
    accepted: 'bg-success/10 text-success',
    rejected: 'bg-danger/10 text-danger',
  };

  return (
    <div className="glass-card p-5 animate-fadeInUp">
      <div className="flex items-start justify-between mb-3 gap-2">
        <Link to={`/profile/${bid.worker_id}`} className="flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-full bg-primary-50 flex items-center justify-center
                          text-sm font-bold text-primary group-hover:scale-105 transition-transform">
            {bid.worker_name?.charAt(0)?.toUpperCase()}
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <p className="font-semibold text-dark group-hover:text-primary transition-colors">
                {bid.worker_name}
              </p>
              <span className="font-mono text-[10px] font-semibold px-1.5 py-0.5 rounded bg-primary-50 text-primary">
                {bid.worker_code || `KD-${String(bid.worker_id).padStart(4, '0')}`}
              </span>
            </div>
            <StarRating rating={bid.worker_rating || 0} size="sm" />
          </div>
        </Link>
        <div className="flex items-center gap-2">
          {canFavorite && onToggleFavorite && (
            <button
              type="button"
              onClick={() => onToggleFavorite(bid.worker_id)}
              title={isFavorited ? 'Remove from favourites' : 'Save worker as favourite'}
              className={`px-2.5 py-1 rounded-full text-xs font-semibold transition-all cursor-pointer border
                ${isFavorited
                  ? 'bg-rose-50 text-rose-600 border-rose-200 hover:bg-rose-100'
                  : 'bg-white text-text-muted border-cream-dark hover:border-rose-200 hover:text-rose-600'
                }`}
            >
              {isFavorited ? '❤️ Saved' : '🤍 Save'}
            </button>
          )}
          <span
            className={`px-3 py-1 rounded-full text-xs font-semibold ${
              statusColors[bid.status] || 'bg-gray-100 text-gray-600'
            }`}
          >
            {bid.status?.toUpperCase()}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-2">
        <span className="text-2xl font-bold text-primary font-[Syne]">₹{bid.amount}</span>
        {bid.match_score && (
          <span className="px-2 py-0.5 rounded-lg text-xs font-medium bg-primary-50 text-primary">
            Match: {bid.match_score}%
          </span>
        )}
      </div>

      {bid.message && (
        <p className="text-sm text-text-muted mb-3 italic">"{bid.message}"</p>
      )}

      <div className="space-y-2">
        {isOwnTask && bid.status === 'pending' && (
          <button
            onClick={() => onAccept(bid.id)}
            className="w-full py-2.5 bg-primary text-white font-semibold rounded-xl
                       hover:bg-primary-light transition-all duration-200 shadow-md
                       hover:shadow-lg cursor-pointer"
          >
            Accept Bid — Lock ₹{bid.amount} in Escrow
          </button>
        )}

        {bid.status === 'accepted' && (
          <div className="w-full py-2.5 bg-success/10 text-success font-semibold
                          rounded-xl text-center">
            ✅ Accepted — ₹{bid.amount} locked in escrow
          </div>
        )}

        {showChat && (
          <Link
            to={`/chat?dm=${bid.worker_id}`}
            className="block w-full py-2 bg-primary-50 text-primary text-sm font-semibold
                       rounded-xl text-center hover:bg-primary/15 transition-all"
          >
            💬 Direct Chat with {bid.worker_name}
          </Link>
        )}
      </div>
    </div>
  );
}
