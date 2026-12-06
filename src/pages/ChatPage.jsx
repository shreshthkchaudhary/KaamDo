import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { getChatRooms, getUserProfile, searchUsers } from '../api';
import { useAuth } from '../context/AuthContext';
import ChatBox from '../components/ChatBox';

function buildDmRoomId(userA, userB) {
  const [low, high] = [Number(userA), Number(userB)].sort((a, b) => a - b);
  return `dm_${low}_${high}`;
}

export default function ChatPage() {
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const dmParam = searchParams.get('dm');
  const taskParam = searchParams.get('task');

  const [taskRooms, setTaskRooms] = useState([]);
  const [dmPeers, setDmPeers] = useState([]);
  const [userSearch, setUserSearch] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [activeRoom, setActiveRoom] = useState({
    roomId: 'community',
    title: 'Community Lounge',
    subtitle: 'Open chatroom for all KaamDo posters and workers',
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    loadRooms();
  }, [user, dmParam, taskParam]);

  useEffect(() => {
    const q = userSearch.trim();
    if (!q) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await searchUsers({ q });
        setSearchResults((res.data.users || []).filter((u) => u.id !== user?.id));
      } catch {
        setSearchResults([]);
      }
    }, 200);
    return () => clearTimeout(timer);
  }, [userSearch, user]);

  const loadRooms = async () => {
    setLoading(true);
    try {
      const res = await getChatRooms();
      const tasks = res.data.task_rooms || [];
      let peers = res.data.dm_peers || [];

      if (dmParam && Number(dmParam) !== user.id) {
        const targetId = Number(dmParam);
        let peer = peers.find((p) => p.id === targetId);
        if (!peer) {
          try {
            const profileRes = await getUserProfile(targetId);
            peer = profileRes.data.user;
            if (peer) peers = [peer, ...peers];
          } catch {
            // Ignore missing user
          }
        }
        if (peer) {
          setActiveRoom({
            roomId: buildDmRoomId(user.id, peer.id),
            title: peer.name,
            subtitle: `Direct chat · ${peer.role?.toUpperCase()}`,
          });
        }
      } else if (taskParam) {
        const t = tasks.find((tr) => String(tr.task_id) === String(taskParam));
        setActiveRoom({
          roomId: `task_${taskParam}`,
          title: t ? t.title : `Task #${taskParam}`,
          subtitle: 'Task Chatroom',
        });
      }

      setTaskRooms(tasks);
      setDmPeers(peers);
    } catch (err) {
      console.error('Failed to load chat rooms:', err);
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center">
        <div className="glass-card p-8">
          <p className="text-4xl mb-3">💬</p>
          <h1 className="text-2xl font-bold font-[Syne] text-dark mb-2">KaamDo Chatroom</h1>
          <p className="text-text-muted">Please log in to join chatrooms and message workers.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 animate-fadeInUp">
      <div className="mb-6">
        <h1 className="text-3xl font-bold font-[Syne] text-dark">Chatroom</h1>
        <p className="text-text-muted mt-1">
          Coordinate tasks, message favourite workers directly, or chat in the community lounge
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Rooms Sidebar */}
        <div className="lg:col-span-4 glass-card p-4 space-y-5 max-h-[560px] overflow-y-auto">
          {/* Community */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted px-2 mb-2">
              Public Room
            </p>
            <button
              onClick={() =>
                setActiveRoom({
                  roomId: 'community',
                  title: 'Community Lounge',
                  subtitle: 'Open chatroom for all KaamDo posters and workers',
                })
              }
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer flex items-center gap-2.5
                ${activeRoom.roomId === 'community'
                  ? 'bg-primary text-white shadow-sm'
                  : 'hover:bg-primary-50 text-dark'
                }`}
            >
              <span>🌐</span>
              <span>Community Lounge</span>
            </button>
          </div>

          {/* Direct Messages */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted px-2 mb-2">
              Direct Messages ({dmPeers.length})
            </p>
            <div className="px-1 mb-2.5">
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="🔍 Find by ID (KD-0003) or name..."
                className="w-full px-3 py-2 rounded-xl border border-cream-dark bg-cream/40 text-xs
                           focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              {searchResults.length > 0 && (
                <div className="mt-1.5 rounded-xl border border-cream-dark bg-white shadow-sm divide-y divide-cream-dark/50 max-h-40 overflow-y-auto">
                  {searchResults.map((u) => (
                    <button
                      key={u.id}
                      onClick={() => {
                        if (!dmPeers.some((p) => p.id === u.id)) {
                          setDmPeers((prev) => [u, ...prev]);
                        }
                        setActiveRoom({
                          roomId: buildDmRoomId(user.id, u.id),
                          title: u.name,
                          subtitle: `Direct chat · ${u.user_code || `KD-${String(u.id).padStart(4, '0')}`} · ${u.role?.toUpperCase()}`,
                        });
                        setUserSearch('');
                        setSearchResults([]);
                      }}
                      className="w-full text-left px-3 py-2 text-xs hover:bg-primary-50 flex items-center justify-between cursor-pointer"
                    >
                      <span className="font-semibold text-dark truncate">{u.name}</span>
                      <span className="font-mono text-[10px] text-primary font-semibold ml-2">
                        {u.user_code || `KD-${String(u.id).padStart(4, '0')}`}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
            {loading ? (
              <p className="text-xs text-text-muted px-2">Loading...</p>
            ) : dmPeers.length === 0 ? (
              <p className="text-xs text-text-muted px-2">
                Favourite a worker or click Chat on a bid to start a direct chat.
              </p>
            ) : (
              <div className="space-y-1">
                {dmPeers.map((p) => {
                  const roomId = buildDmRoomId(user.id, p.id);
                  const isActive = activeRoom.roomId === roomId;
                  return (
                    <button
                      key={p.id}
                      onClick={() =>
                        setActiveRoom({
                          roomId,
                          title: p.name,
                          subtitle: `Direct chat · ${p.role?.toUpperCase()}`,
                        })
                      }
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer flex items-center justify-between
                        ${isActive ? 'bg-primary text-white shadow-sm' : 'hover:bg-primary-50 text-dark'}`}
                    >
                      <span className="font-semibold truncate">👤 {p.name}</span>
                      <span
                        className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded-full
                          ${isActive ? 'bg-white/20 text-white' : 'bg-cream-dark text-text-muted'}`}
                      >
                        {p.role}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Task Rooms */}
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-text-muted px-2 mb-2">
              Task Rooms ({taskRooms.length})
            </p>
            {taskRooms.length === 0 ? (
              <p className="text-xs text-text-muted px-2">No active task rooms yet.</p>
            ) : (
              <div className="space-y-1">
                {taskRooms.map((t) => {
                  const roomId = `task_${t.task_id}`;
                  const isActive = activeRoom.roomId === roomId;
                  return (
                    <button
                      key={t.task_id}
                      onClick={() =>
                        setActiveRoom({
                          roomId,
                          title: t.title,
                          subtitle: `Task #${t.task_id} · Status: ${t.status?.toUpperCase()}`,
                        })
                      }
                      className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer
                        ${isActive ? 'bg-primary text-white shadow-sm' : 'hover:bg-primary-50 text-dark'}`}
                    >
                      <p className="font-semibold truncate">📋 {t.title}</p>
                      <p className={`text-xs mt-0.5 ${isActive ? 'text-white/80' : 'text-text-muted'}`}>
                        {t.status?.toUpperCase()} · By {t.poster_name}
                      </p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Active Chat Area */}
        <div className="lg:col-span-8">
          <ChatBox
            roomId={activeRoom.roomId}
            title={activeRoom.title}
            subtitle={activeRoom.subtitle}
            heightClass="h-[560px]"
          />
        </div>
      </div>
    </div>
  );
}
