import React, { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from './store/useAuthStore';
import { useChatStore } from './store/useChatStore';
import { wsClient } from './services/wsClient';
import { ToastContainer } from './components/common/ToastContainer';

import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Chat from './pages/Chat';
import Rooms from './pages/Rooms';
import Profile from './pages/Profile';
import Settings from './pages/Settings';
import Notifications from './pages/Notifications';
import NotFound from './pages/NotFound';

function ProtectedRoute({ children }) {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isLoading = useAuthStore((s) => s.isLoading);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-ivory dark:bg-darkbg flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-lavender border-t-transparent animate-spin" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

export default function App() {
  const initTheme = useAuthStore((s) => s.initTheme);
  const fetchMe = useAuthStore((s) => s.fetchMe);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const user = useAuthStore((s) => s.user);

  useEffect(() => {
    initTheme();
    fetchMe();
  }, [initTheme, fetchMe]);

  // Manage single WebSocket connection when authenticated
  useEffect(() => {
    if (!isAuthenticated || !user) {
      wsClient.disconnect();
      return;
    }

    wsClient.connect();

    const unsubStatus = wsClient.onStatusChange((status) => {
      useChatStore.getState().setWsStatus(status);
    });

    const unsubReady = wsClient.on('connection:ready', ({ onlineUserIds }) => {
      if (Array.isArray(onlineUserIds)) {
        useChatStore.setState({ onlineUserIds: new Set(onlineUserIds.map(Number)) });
      }
    });

    const unsubSent = wsClient.on('message:sent', (payload) => {
      useChatStore.getState().handleWsMessageSent(payload);
    });

    const unsubNew = wsClient.on('message:new', (payload) => {
      useChatStore.getState().handleWsNewMessage(payload, user.id);
    });

    const unsubTyping = wsClient.on('typing:update', (payload) => {
      useChatStore.getState().handleWsTyping(payload);
    });

    const unsubRead = wsClient.on('message:read_receipt', (payload) => {
      useChatStore.getState().handleWsReadReceipt(payload);
    });

    const unsubPresence = wsClient.on('presence:update', (payload) => {
      useChatStore.getState().handleWsPresence(payload);
    });

    const unsubDeleted = wsClient.on('message:deleted', (payload) => {
      useChatStore.getState().handleWsMessageDeleted(payload);
    });

    const unsubReaction = wsClient.on('message:reaction_updated', (payload) => {
      useChatStore.getState().handleWsReactionUpdated(payload);
    });

    const unsubNotif = wsClient.on('notification:new', (payload) => {
      useChatStore.getState().handleWsNotification(payload);
      if (
        user.settings?.browserNotifications &&
        'Notification' in window &&
        Notification.permission === 'granted' &&
        document.hidden
      ) {
        new Notification(payload.notification.title, {
          body: payload.notification.body,
        });
      }
    });

    const unsubError = wsClient.on('message:error', ({ message }) => {
      useChatStore.getState().addToast(message || 'WebSocket error', 'error');
    });

    return () => {
      unsubStatus();
      unsubReady();
      unsubSent();
      unsubNew();
      unsubTyping();
      unsubRead();
      unsubPresence();
      unsubDeleted();
      unsubReaction();
      unsubNotif();
      unsubError();
    };
  }, [isAuthenticated, user?.id]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <Chat />
            </ProtectedRoute>
          }
        />
        <Route
          path="/rooms"
          element={
            <ProtectedRoute>
              <Rooms />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <Profile />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <Notifications />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
      <ToastContainer />
    </BrowserRouter>
  );
}
