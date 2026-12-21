import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Hash, Plus, Search, Users } from 'lucide-react';
import { MiloLogo } from '../components/common/MiloLogo';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { CreateRoomModal } from '../components/chat/CreateRoomModal';
import { useChatStore } from '../store/useChatStore';

export default function Rooms() {
  const [q, setQ] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const publicRooms = useChatStore((s) => s.publicRooms);
  const loadPublicRooms = useChatStore((s) => s.loadPublicRooms);
  const joinRoom = useChatStore((s) => s.joinRoom);
  const selectTarget = useChatStore((s) => s.selectTarget);
  const addToast = useChatStore((s) => s.addToast);
  const navigate = useNavigate();

  useEffect(() => {
    const timer = setTimeout(() => {
      loadPublicRooms(q).catch(() => {});
    }, 200);
    return () => clearTimeout(timer);
  }, [q, loadPublicRooms]);

  const handleOpenOrJoin = async (room) => {
    try {
      if (room.isMember) {
        await selectTarget('room', room.id);
      } else {
        await joinRoom(room.id);
        addToast(`Joined ${room.name}`, 'success');
      }
      navigate('/chat');
    } catch (err) {
      addToast(err.message || 'Could not enter room', 'error');
    }
  };

  return (
    <div className="min-h-screen bg-ivory dark:bg-darkbg text-ink dark:text-white">
      <header className="h-16 border-b border-muted dark:border-darkborder bg-white/80 dark:bg-darkcard/80 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 h-full flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/chat" className="p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10">
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <MiloLogo to="/chat" size="sm" />
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            Create Room
          </button>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 py-10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-heading font-bold text-3xl">Explore Rooms</h1>
            <p className="text-sm text-ink/65 dark:text-white/65 mt-1">
              Discover public communities or create your own space.
            </p>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-ink/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search rooms..."
              className="w-full rounded-2xl bg-white dark:bg-darkcard border border-muted dark:border-darkborder pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:border-lavender"
            />
          </div>
        </div>

        {publicRooms.length === 0 ? (
          <div className="mt-16 flex flex-col items-center text-center">
            <MiloMascot variant="no-search" className="w-44 h-44" />
            <p className="mt-3 font-medium text-ink/70 dark:text-white/70">No rooms matched your search</p>
          </div>
        ) : (
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {publicRooms.map((r) => (
              <div
                key={r.id}
                className="p-5 rounded-3xl bg-white dark:bg-darkcard border border-muted dark:border-darkborder shadow-soft flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-palecyan to-periwinkle flex items-center justify-center text-ink">
                      <Hash className="w-5 h-5" />
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-ink/60 dark:text-white/60">
                      <Users className="w-3.5 h-3.5" />
                      {r.memberCount}
                    </span>
                  </div>
                  <h2 className="mt-4 font-heading font-bold text-lg">{r.name}</h2>
                  <p className="mt-1.5 text-sm text-ink/70 dark:text-white/70 line-clamp-2">
                    {r.description || 'A welcoming space on MILO.'}
                  </p>
                </div>

                <button
                  onClick={() => handleOpenOrJoin(r)}
                  className={`mt-5 w-full py-2.5 rounded-2xl text-sm font-semibold transition-opacity ${
                    r.isMember
                      ? 'bg-periwinkle/65 dark:bg-lavender/20 text-ink dark:text-lavender'
                      : 'bg-ink text-white dark:bg-lavender dark:text-ink hover:opacity-90'
                  }`}
                >
                  {r.isMember ? 'Open Room' : 'Join Room'}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      <CreateRoomModal open={showCreate} onClose={() => setShowCreate(false)} />
    </div>
  );
}
