import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Archive,
  ArrowLeft,
  Bell,
  BellOff,
  Compass,
  FileText,
  Hash,
  Info,
  LogOut,
  MessageSquarePlus,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Settings as SettingsIcon,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import { wsClient } from '../services/wsClient';
import { useAuthStore } from '../store/useAuthStore';
import { targetKey, useChatStore } from '../store/useChatStore';
import { MiloLogo } from '../components/common/MiloLogo';
import { UserAvatar } from '../components/common/UserAvatar';
import { ChatListSkeleton } from '../components/common/LoadingSkeleton';
import { MiloMascot } from '../components/illustrations/MiloMascot';
import { MessageBubble } from '../components/messaging/MessageBubble';
import { ChatComposer } from '../components/messaging/ChatComposer';
import { TypingIndicator } from '../components/messaging/TypingIndicator';
import { CreateRoomModal } from '../components/chat/CreateRoomModal';
import { NewChatModal } from '../components/chat/NewChatModal';

function formatLastSeen(iso) {
  if (!iso) return 'Offline';
  const d = new Date(iso);
  return `Last seen ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`;
}

export default function Chat() {
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);

  const conversations = useChatStore((s) => s.conversations);
  const rooms = useChatStore((s) => s.rooms);
  const activeTarget = useChatStore((s) => s.activeTarget);
  const activeRoomDetails = useChatStore((s) => s.activeRoomDetails);
  const messagesByKey = useChatStore((s) => s.messagesByKey);
  const hasMoreByKey = useChatStore((s) => s.hasMoreByKey);
  const typingByKey = useChatStore((s) => s.typingByKey);
  const onlineUserIds = useChatStore((s) => s.onlineUserIds);
  const unreadNotifications = useChatStore((s) => s.unreadNotifications);
  const wsStatus = useChatStore((s) => s.wsStatus);

  const loadSidebarData = useChatStore((s) => s.loadSidebarData);
  const selectTarget = useChatStore((s) => s.selectTarget);
  const loadMessages = useChatStore((s) => s.loadMessages);
  const setReplyingTo = useChatStore((s) => s.setReplyingTo);
  const retryMessage = useChatStore((s) => s.retryMessage);
  const leaveRoom = useChatStore((s) => s.leaveRoom);
  const addToast = useChatStore((s) => s.addToast);

  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [filterTab, setFilterTab] = useState('all'); // all | private | rooms
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [showInfoPanel, setShowInfoPanel] = useState(true);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);

  const [inChatSearch, setInChatSearch] = useState('');
  const [searchResults, setSearchResults] = useState(null);
  const [sharedMedia, setSharedMedia] = useState([]);
  const [loadingOlder, setLoadingOlder] = useState(false);

  const messagesEndRef = useRef(null);

  useEffect(() => {
    let mounted = true;
    loadSidebarData()
      .catch(() => {})
      .finally(() => {
        if (mounted) setSidebarLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [loadSidebarData]);

  const currentKey = targetKey(activeTarget);
  const currentMessages = messagesByKey[currentKey] || [];
  const hasMore = hasMoreByKey[currentKey] || false;

  const typingUsers = useMemo(() => {
    const map = typingByKey[currentKey] || {};
    return Object.values(map);
  }, [typingByKey, currentKey]);

  // Auto-scroll to bottom on new messages when near bottom or initial load
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentKey, currentMessages.length]);

  // Load shared media when active target or info panel changes
  useEffect(() => {
    if (!activeTarget || !showInfoPanel) return;
    api
      .get('/messages/media', {
        params:
          activeTarget.type === 'conversation'
            ? { conversationId: activeTarget.id }
            : { roomId: activeTarget.id },
      })
      .then((res) => setSharedMedia(res.data.data.items))
      .catch(() => setSharedMedia([]));
    setSearchResults(null);
    setInChatSearch('');
  }, [activeTarget, showInfoPanel]);

  const activeConversation = useMemo(() => {
    if (activeTarget?.type !== 'conversation') return null;
    return conversations.find((c) => c.id === activeTarget.id) || null;
  }, [activeTarget, conversations]);

  const activeRoom = useMemo(() => {
    if (activeTarget?.type !== 'room') return null;
    return rooms.find((r) => r.id === activeTarget.id) || activeRoomDetails || null;
  }, [activeTarget, rooms, activeRoomDetails]);

  // Combined sidebar items
  const sidebarItems = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    const convItems =
      filterTab === 'rooms'
        ? []
        : conversations
            .filter((c) => !c.isArchived)
            .filter(
              (c) =>
                !q ||
                c.partner.fullName.toLowerCase().includes(q) ||
                c.partner.username.toLowerCase().includes(q)
            )
            .map((c) => ({
              key: `conversation:${c.id}`,
              type: 'conversation',
              id: c.id,
              title: c.partner.fullName,
              subtitle: c.lastMessage?.content || `@${c.partner.username}`,
              avatarUrl: c.partner.avatarUrl,
              isOnline:
                onlineUserIds.has(c.partner.id) ||
                c.partner.presenceStatus === 'online',
              unreadCount: c.unreadCount || 0,
              isPinned: c.isPinned,
              isMuted: c.isMuted,
              sortAt: c.lastMessage?.createdAt || c.updatedAt,
            }));

    const roomItems =
      filterTab === 'private'
        ? []
        : rooms
            .filter(
              (r) =>
                !q ||
                r.name.toLowerCase().includes(q) ||
                (r.description || '').toLowerCase().includes(q)
            )
            .map((r) => ({
              key: `room:${r.id}`,
              type: 'room',
              id: r.id,
              title: r.name,
              subtitle: r.lastMessage
                ? `${r.lastMessage.senderName || 'Member'}: ${r.lastMessage.content}`
                : `${r.memberCount} members`,
              avatarUrl: r.avatarUrl,
              isOnline: false,
              unreadCount: r.unreadCount || 0,
              isPinned: r.isPinned,
              isMuted: r.isMuted,
              sortAt: r.lastMessage?.createdAt || r.createdAt,
            }));

    return [...convItems, ...roomItems].sort((a, b) => {
      if (a.isPinned !== b.isPinned) return a.isPinned ? -1 : 1;
      return new Date(b.sortAt) - new Date(a.sortAt);
    });
  }, [conversations, rooms, filterTab, sidebarSearch, onlineUserIds]);

  const handleLoadOlder = async () => {
    if (!activeTarget || !currentMessages.length || loadingOlder) return;
    setLoadingOlder(true);
    try {
      await loadMessages(activeTarget.type, activeTarget.id, currentMessages[0].id);
    } finally {
      setLoadingOlder(false);
    }
  };

  const handleDeleteMessage = async (messageId) => {
    try {
      await api.delete(`/messages/${messageId}`);
      addToast('Message deleted', 'info');
    } catch (err) {
      addToast(err.message || 'Could not delete message', 'error');
    }
  };

  const handleReactMessage = async (messageId, emoji) => {
    try {
      await api.post(`/messages/${messageId}/reactions`, { emoji });
    } catch (err) {
      addToast(err.message || 'Reaction failed', 'error');
    }
  };

  const handleCopyMessage = (text) => {
    navigator.clipboard?.writeText(text);
    addToast('Copied to clipboard', 'success');
  };

  const handleInChatSearch = async (e) => {
    e.preventDefault();
    if (!activeTarget || !inChatSearch.trim()) {
      setSearchResults(null);
      return;
    }
    try {
      const res = await api.get('/messages/search', {
        params: {
          q: inChatSearch.trim(),
          ...(activeTarget.type === 'conversation'
            ? { conversationId: activeTarget.id }
            : { roomId: activeTarget.id }),
        },
      });
      setSearchResults(res.data.data.messages);
    } catch {
      setSearchResults([]);
    }
  };

  const handleTogglePin = async () => {
    if (!activeTarget) return;
    try {
      await api.post('/conversations/pin', {
        targetType: activeTarget.type,
        targetId: activeTarget.id,
      });
      await loadSidebarData();
      addToast('Updated pin state', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to pin', 'error');
    }
  };

  const handleToggleMute = async () => {
    if (!activeTarget) return;
    try {
      if (activeTarget.type === 'conversation') {
        await api.patch(`/conversations/${activeTarget.id}/flags`, {
          isMuted: !activeConversation?.isMuted,
        });
      } else {
        await api.post(`/rooms/${activeTarget.id}/mute`, {
          isMuted: !activeRoom?.isMuted,
        });
      }
      await loadSidebarData();
      addToast('Notification preference updated', 'success');
    } catch (err) {
      addToast(err.message || 'Failed to update mute', 'error');
    }
  };

  const handleArchiveConversation = async () => {
    if (!activeConversation) return;
    try {
      await api.patch(`/conversations/${activeConversation.id}/flags`, {
        isArchived: true,
      });
      await loadSidebarData();
      useChatStore.setState({ activeTarget: null });
      addToast('Conversation archived', 'info');
    } catch (err) {
      addToast(err.message || 'Failed to archive', 'error');
    }
  };

  const handleLeaveRoom = async () => {
    if (!activeRoom) return;
    try {
      await leaveRoom(activeRoom.id);
      addToast(`Left ${activeRoom.name}`, 'info');
    } catch (err) {
      addToast(err.message || 'Could not leave room', 'error');
    }
  };

  const handleRemoveRoomMember = async (memberId) => {
    if (!activeRoom) return;
    try {
      const res = await api.delete(`/rooms/${activeRoom.id}/members/${memberId}`);
      useChatStore.setState({ activeRoomDetails: res.data.data.room });
      addToast('Member removed from room', 'info');
    } catch (err) {
      addToast(err.message || 'Could not remove member', 'error');
    }
  };

  const partnerOnline = activeConversation
    ? onlineUserIds.has(activeConversation.partner.id) ||
      activeConversation.partner.presenceStatus === 'online'
    : false;

  return (
    <div className="h-screen w-full bg-ivory dark:bg-darkbg text-ink dark:text-white flex overflow-hidden">
      {/* LEFT SIDEBAR */}
      <aside
        className={`${
          activeTarget ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-[340px] shrink-0 flex-col border-r border-muted dark:border-darkborder bg-white/75 dark:bg-darkcard/75 backdrop-blur-md`}
      >
        {/* Top Brand & Quick Links */}
        <div className="h-16 px-4 border-b border-muted dark:border-darkborder flex items-center justify-between">
          <MiloLogo to="/" size="sm" />
          <div className="flex items-center gap-1">
            <Link
              to="/rooms"
              title="Explore Rooms"
              className="p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10 text-ink/70 dark:text-white/70"
            >
              <Compass className="w-4 h-4" />
            </Link>
            <Link
              to="/notifications"
              title="Notifications"
              className="relative p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10 text-ink/70 dark:text-white/70"
            >
              <Bell className="w-4 h-4" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-coral text-white text-[10px] font-mono flex items-center justify-center">
                  {unreadNotifications > 9 ? '9+' : unreadNotifications}
                </span>
              )}
            </Link>
            <Link
              to="/settings"
              title="Settings"
              className="p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10 text-ink/70 dark:text-white/70"
            >
              <SettingsIcon className="w-4 h-4" />
            </Link>
          </div>
        </div>

        {/* Search & Action Buttons */}
        <div className="p-3 space-y-2.5 border-b border-muted/70 dark:border-darkborder">
          <div className="relative">
            <Search className="w-4 h-4 text-ink/40 dark:text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={sidebarSearch}
              onChange={(e) => setSidebarSearch(e.target.value)}
              placeholder="Search chats or rooms..."
              className="w-full rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder pl-9 pr-3 py-2 text-sm focus:outline-none focus:border-lavender"
            />
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1 bg-ivory dark:bg-darkbg p-1 rounded-xl border border-muted/70 dark:border-darkborder">
              {[
                { id: 'all', label: 'All' },
                { id: 'private', label: 'Direct' },
                { id: 'rooms', label: 'Rooms' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setFilterTab(t.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                    filterTab === t.id
                      ? 'bg-white dark:bg-darkcard text-ink dark:text-white shadow-sm'
                      : 'text-ink/60 dark:text-white/60'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setShowNewChat(true)}
                title="New Private Chat"
                className="p-2 rounded-xl bg-periwinkle/60 dark:bg-lavender/20 text-ink dark:text-lavender hover:opacity-85"
              >
                <MessageSquarePlus className="w-4 h-4" />
              </button>
              <button
                onClick={() => setShowCreateRoom(true)}
                title="Create Group Room"
                className="p-2 rounded-xl bg-palecyan dark:bg-cyan/20 text-ink dark:text-cyan hover:opacity-85"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Conversations & Rooms List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {sidebarLoading ? (
            <ChatListSkeleton />
          ) : sidebarItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-10 px-4">
              <MiloMascot variant="no-search" className="w-32 h-32" />
              <p className="mt-2 text-sm font-medium text-ink/70 dark:text-white/70">
                No conversations yet
              </p>
              <button
                onClick={() => setShowNewChat(true)}
                className="mt-3 px-4 py-2 rounded-xl bg-ink text-white dark:bg-lavender dark:text-ink text-xs font-semibold"
              >
                Find People
              </button>
            </div>
          ) : (
            sidebarItems.map((item) => {
              const isSelected = currentKey === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => selectTarget(item.type, item.id)}
                  className={`w-full flex items-center gap-3 p-2.5 rounded-2xl text-left transition-all ${
                    isSelected
                      ? 'bg-periwinkle/55 dark:bg-lavender/20 border border-lavender/50'
                      : 'hover:bg-ivory dark:hover:bg-white/5 border border-transparent'
                  }`}
                >
                  {item.type === 'room' ? (
                    <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-palecyan to-periwinkle flex items-center justify-center text-ink shrink-0 font-heading font-bold">
                      <Hash className="w-5 h-5" />
                    </div>
                  ) : (
                    <UserAvatar
                      name={item.title}
                      avatarUrl={item.avatarUrl}
                      showPresence
                      isOnline={item.isOnline}
                      size="md"
                    />
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold truncate flex items-center gap-1.5">
                        {item.title}
                        {item.isPinned && <Pin className="w-3 h-3 text-lavender shrink-0" />}
                        {item.isMuted && <BellOff className="w-3 h-3 text-ink/40 dark:text-white/40 shrink-0" />}
                      </p>
                      {item.unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-ink text-white dark:bg-lavender dark:text-ink text-[10px] font-mono font-semibold">
                          {item.unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-ink/60 dark:text-white/60 truncate mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Current User Profile Footer */}
        <div className="p-3 border-t border-muted dark:border-darkborder flex items-center justify-between gap-2 bg-ivory/70 dark:bg-darkbg/50">
          <Link to="/profile" className="flex items-center gap-2.5 min-w-0 flex-1 group">
            <UserAvatar
              name={user?.fullName}
              avatarUrl={user?.avatarUrl}
              showPresence
              isOnline={wsStatus === 'connected'}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-sm font-semibold truncate group-hover:underline">
                {user?.fullName}
              </p>
              <p className="text-[11px] font-mono text-ink/55 dark:text-white/55 truncate">
                @{user?.username} · {wsStatus}
              </p>
            </div>
          </Link>
          <button
            onClick={logout}
            title="Sign out"
            className="p-2 rounded-xl text-ink/60 hover:text-coral hover:bg-coral/10 dark:text-white/60 transition-colors"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>

      {/* CENTER CHAT PANEL */}
      <main
        className={`${
          activeTarget ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col min-w-0 bg-ivory dark:bg-darkbg relative`}
      >
        {/* WebSocket Reconnection / Offline Banner */}
        {(wsStatus === 'reconnecting' || wsStatus === 'failed') && (
          <div className="bg-warning/25 border-b border-warning/40 px-4 py-2 flex items-center justify-between text-xs font-medium">
            <span>
              {wsStatus === 'reconnecting'
                ? 'Connection interrupted. Reconnecting to MILO real-time server...'
                : 'Real-time connection lost.'}
            </span>
            <button
              onClick={() => wsClient.connect()}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-darkcard border border-muted text-xs font-semibold"
            >
              <RefreshCw className="w-3 h-3" />
              Reconnect
            </button>
          </div>
        )}

        {!activeTarget ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <MiloMascot variant="empty-conversations" className="w-56 h-56" />
            <h2 className="mt-4 font-heading font-bold text-2xl">
              Conversations Feel Better Here.
            </h2>
            <p className="mt-2 text-sm text-ink/65 dark:text-white/65 max-w-md">
              Select a conversation from the sidebar, start a new private chat, or join a community room.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                onClick={() => setShowNewChat(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-ink text-white dark:bg-lavender dark:text-ink text-sm font-semibold shadow-soft"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Start Private Chat
              </button>
              <button
                onClick={() => setShowCreateRoom(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-white dark:bg-darkcard border border-muted dark:border-darkborder text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                Create Group Room
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Conversation Header */}
            <header className="h-16 px-4 border-b border-muted dark:border-darkborder bg-white/80 dark:bg-darkcard/80 backdrop-blur-md flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  onClick={() => useChatStore.setState({ activeTarget: null })}
                  aria-label="Back to list"
                  className="md:hidden p-2 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                {activeConversation ? (
                  <UserAvatar
                    name={activeConversation.partner.fullName}
                    avatarUrl={activeConversation.partner.avatarUrl}
                    showPresence
                    isOnline={partnerOnline}
                    size="sm"
                  />
                ) : (
                  <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-palecyan to-periwinkle flex items-center justify-center text-ink">
                    <Hash className="w-4 h-4" />
                  </div>
                )}

                <div className="min-w-0">
                  <h2 className="font-heading font-bold text-base truncate">
                    {activeConversation
                      ? activeConversation.partner.fullName
                      : activeRoom?.name || 'Chat Room'}
                  </h2>
                  <p className="text-xs text-ink/55 dark:text-white/55 truncate">
                    {activeConversation
                      ? partnerOnline
                        ? 'Online now'
                        : formatLastSeen(activeConversation.partner.lastSeenAt)
                      : `${activeRoomDetails?.memberCount || activeRoom?.memberCount || 0} members`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  onClick={() => setShowInfoPanel((v) => !v)}
                  title="Toggle conversation details"
                  className={`p-2 rounded-xl transition-colors ${
                    showInfoPanel
                      ? 'bg-periwinkle/60 dark:bg-lavender/20 text-ink dark:text-lavender'
                      : 'hover:bg-muted/50 dark:hover:bg-white/10 text-ink/60 dark:text-white/60'
                  }`}
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </header>

            {/* Message History Area */}
            <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
              {hasMore && (
                <div className="flex justify-center">
                  <button
                    onClick={handleLoadOlder}
                    disabled={loadingOlder}
                    className="px-4 py-1.5 rounded-full bg-white dark:bg-darkcard border border-muted dark:border-darkborder text-xs font-medium hover:border-lavender"
                  >
                    {loadingOlder ? 'Loading...' : 'Load older messages'}
                  </button>
                </div>
              )}

              {currentMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-12">
                  <MiloMascot variant="delivered" className="w-40 h-40" />
                  <p className="mt-2 text-sm font-medium text-ink/65 dark:text-white/65">
                    No messages here yet. Say hello!
                  </p>
                </div>
              ) : (
                currentMessages.map((msg) => (
                  <MessageBubble
                    key={msg.clientMessageId || msg.id}
                    message={msg}
                    isMine={Number(msg.senderId) === Number(user?.id)}
                    showSenderName={activeTarget.type === 'room'}
                    onReply={setReplyingTo}
                    onDelete={handleDeleteMessage}
                    onReact={handleReactMessage}
                    onRetry={retryMessage}
                    onCopy={handleCopyMessage}
                  />
                ))
              )}

              <div ref={messagesEndRef} />
            </div>

            <TypingIndicator typingUsers={typingUsers} />
            <ChatComposer activeTarget={activeTarget} currentUser={user} />
          </>
        )}
      </main>

      {/* RIGHT INFORMATION PANEL */}
      {activeTarget && showInfoPanel && (
        <aside className="hidden xl:flex w-80 shrink-0 flex-col border-l border-muted dark:border-darkborder bg-white/75 dark:bg-darkcard/75 backdrop-blur-md overflow-y-auto">
          <div className="h-16 px-4 border-b border-muted dark:border-darkborder flex items-center justify-between">
            <span className="font-heading font-bold text-sm">Details</span>
            <button
              onClick={() => setShowInfoPanel(false)}
              aria-label="Close details"
              className="p-1.5 rounded-xl hover:bg-muted/50 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-5 space-y-6">
            {/* Identity Summary */}
            <div className="flex flex-col items-center text-center">
              {activeConversation ? (
                <>
                  <UserAvatar
                    name={activeConversation.partner.fullName}
                    avatarUrl={activeConversation.partner.avatarUrl}
                    showPresence
                    isOnline={partnerOnline}
                    size="xl"
                  />
                  <h3 className="mt-3 font-heading font-bold text-lg">
                    {activeConversation.partner.fullName}
                  </h3>
                  <p className="text-xs font-mono text-ink/55 dark:text-white/55">
                    @{activeConversation.partner.username}
                  </p>
                  {activeConversation.partner.bio && (
                    <p className="mt-2 text-xs text-ink/70 dark:text-white/70">
                      {activeConversation.partner.bio}
                    </p>
                  )}
                </>
              ) : (
                <>
                  <div className="w-16 h-16 rounded-3xl bg-gradient-to-br from-palecyan to-periwinkle flex items-center justify-center text-ink">
                    <Hash className="w-7 h-7" />
                  </div>
                  <h3 className="mt-3 font-heading font-bold text-lg">
                    {activeRoom?.name}
                  </h3>
                  {activeRoom?.description && (
                    <p className="mt-1.5 text-xs text-ink/70 dark:text-white/70">
                      {activeRoom.description}
                    </p>
                  )}
                </>
              )}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-3 gap-2">
              <button
                onClick={handleTogglePin}
                className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-lavender text-xs"
              >
                <Pin className="w-4 h-4" />
                <span>
                  {(activeConversation?.isPinned || activeRoom?.isPinned) ? 'Unpin' : 'Pin'}
                </span>
              </button>
              <button
                onClick={handleToggleMute}
                className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-lavender text-xs"
              >
                <BellOff className="w-4 h-4" />
                <span>
                  {(activeConversation?.isMuted || activeRoom?.isMuted) ? 'Unmute' : 'Mute'}
                </span>
              </button>
              {activeConversation ? (
                <button
                  onClick={handleArchiveConversation}
                  className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-coral text-xs"
                >
                  <Archive className="w-4 h-4" />
                  <span>Archive</span>
                </button>
              ) : (
                <button
                  onClick={handleLeaveRoom}
                  className="flex flex-col items-center gap-1 p-2.5 rounded-2xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-coral text-coral text-xs"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Leave</span>
                </button>
              )}
            </div>

            {/* Search in Conversation */}
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-ink/50 dark:text-white/50 mb-2">
                Search Conversation
              </p>
              <form onSubmit={handleInChatSearch} className="flex gap-1.5">
                <input
                  type="text"
                  value={inChatSearch}
                  onChange={(e) => setInChatSearch(e.target.value)}
                  placeholder="Keyword..."
                  className="flex-1 rounded-xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder px-3 py-1.5 text-xs focus:outline-none focus:border-lavender"
                />
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-xl bg-ink text-white dark:bg-lavender dark:text-ink text-xs font-semibold"
                >
                  Go
                </button>
              </form>
              {searchResults && (
                <div className="mt-2 space-y-1.5 max-h-40 overflow-y-auto">
                  {searchResults.length === 0 ? (
                    <p className="text-xs text-ink/50 dark:text-white/50">No matching messages</p>
                  ) : (
                    searchResults.map((r) => (
                      <div
                        key={r.id}
                        className="p-2 rounded-xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder text-xs"
                      >
                        <p className="font-semibold">{r.sender.fullName}</p>
                        <p className="text-ink/75 dark:text-white/75 line-clamp-2">{r.content}</p>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>

            {/* Room Members */}
            {activeRoomDetails?.members && (
              <div>
                <p className="text-xs font-mono uppercase tracking-wider text-ink/50 dark:text-white/50 mb-2 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  Members ({activeRoomDetails.members.length})
                </p>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {activeRoomDetails.members.map((m) => {
                    const isOnline =
                      onlineUserIds.has(m.id) || m.presenceStatus === 'online';
                    const canRemove =
                      ['owner', 'admin'].includes(activeRoomDetails.myRole) &&
                      m.role !== 'owner' &&
                      m.id !== user?.id;
                    return (
                      <div key={m.id} className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <UserAvatar
                            name={m.fullName}
                            avatarUrl={m.avatarUrl}
                            showPresence
                            isOnline={isOnline}
                            size="xs"
                          />
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{m.fullName}</p>
                            <p className="text-[10px] font-mono text-ink/50 dark:text-white/50">
                              {m.role}
                            </p>
                          </div>
                        </div>
                        {canRemove && (
                          <button
                            onClick={() => handleRemoveRoomMember(m.id)}
                            title="Remove member"
                            className="p-1 rounded-lg text-ink/50 hover:text-coral"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Shared Media & Files */}
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-ink/50 dark:text-white/50 mb-2">
                Shared Media & Files ({sharedMedia.length})
              </p>
              {sharedMedia.length === 0 ? (
                <p className="text-xs text-ink/50 dark:text-white/50">No files shared yet</p>
              ) : (
                <div className="space-y-2">
                  {sharedMedia.slice(0, 8).map((item) => (
                    <a
                      key={item.id}
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-ivory dark:bg-darkbg border border-muted dark:border-darkborder hover:border-lavender text-xs"
                    >
                      <FileText className="w-4 h-4 text-lavender shrink-0" />
                      <span className="truncate flex-1">{item.originalName}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </aside>
      )}

      <CreateRoomModal open={showCreateRoom} onClose={() => setShowCreateRoom(false)} />
      <NewChatModal open={showNewChat} onClose={() => setShowNewChat(false)} />
    </div>
  );
}
