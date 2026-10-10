import { useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { notificationsApi } from '../api/notifications.api';
import { useAuthStore } from '@/features/auth/store/auth.store';
import { useSocket } from '@/providers/SocketProvider';
import type { Notification } from '../types';

const NOTIFICATIONS_KEY = ['notifications'];

export function useNotifications() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const queryClient = useQueryClient();
  const { socket } = useSocket();

  const query = useQuery({
    queryKey: NOTIFICATIONS_KEY,
    queryFn: notificationsApi.getAll,
    // Only fetch if user is authenticated
    enabled: Boolean(accessToken),
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 20_000,
  });

  useEffect(() => {
    if (!socket || !accessToken) {
      return;
    }

    const handleNewNotification = (notification: Notification) => {
      if (!notification.id || !notification.type || !notification.createdAt) {
        void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
        return;
      }
      if (
        !queryClient
          .getQueryData<Notification[]>(NOTIFICATIONS_KEY)
          ?.some((item) => item.id === notification.id) &&
        useAuthStore.getState().profile?.desktopNotifications &&
        typeof window.Notification !== 'undefined' &&
        window.Notification.permission === 'granted' &&
        document.visibilityState === 'hidden'
      ) {
        const alert = new window.Notification('UltraLink Live', {
          body: 'You have a new notification.',
          tag: notification.id,
        });
        alert.onclick = () => {
          window.focus();
          alert.close();
        };
      }
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, (old = []) => {
        if (old.some((item) => item.id === notification.id)) {
          return old;
        }

        return [notification, ...old].slice(0, 50);
      });
    };

    const handleNotificationRead = (notification: Notification) => {
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, (old = []) =>
        old.map((item) => (item.id === notification.id ? notification : item)),
      );
    };

    const handleAllNotificationsRead = () => {
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, (old = []) =>
        old.map((item) => ({ ...item, isRead: true, readAt: new Date().toISOString() })),
      );
    };

    const handleNotificationsCleared = () => {
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, []);
    };

    const handleReconnect = () => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATIONS_KEY });
    };

    socket.on('notification:new', handleNewNotification);
    socket.on('notification:read', handleNotificationRead);
    socket.on('notification:read_all', handleAllNotificationsRead);
    socket.on('notification:cleared', handleNotificationsCleared);
    socket.on('connect', handleReconnect);

    return () => {
      socket.off('notification:new', handleNewNotification);
      socket.off('notification:read', handleNotificationRead);
      socket.off('notification:read_all', handleAllNotificationsRead);
      socket.off('notification:cleared', handleNotificationsCleared);
      socket.off('connect', handleReconnect);
    };
  }, [accessToken, queryClient, socket]);

  const unreadCount = (query.data ?? []).filter((n) => !n.isRead).length;

  const markAsRead = useMutation({
    mutationFn: (id: string) => notificationsApi.markAsRead(id),
    onSuccess: (updated) => {
      queryClient.setQueryData(NOTIFICATIONS_KEY, (old: typeof query.data) =>
        old?.map((n) => (n.id === updated.id ? updated : n)),
      );
    },
  });

  const markAllAsRead = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      queryClient.setQueryData(NOTIFICATIONS_KEY, (old: typeof query.data) =>
        old?.map((n) => ({ ...n, isRead: true, readAt: new Date().toISOString() })),
      );
    },
  });

  const clearHistory = useMutation({
    mutationFn: notificationsApi.clearAll,
    onSuccess: () => {
      queryClient.setQueryData<Notification[]>(NOTIFICATIONS_KEY, []);
    },
  });

  return {
    notifications: query.data ?? [],
    isLoading: query.isLoading,
    isError: query.isError,
    refetch: query.refetch,
    unreadCount,
    markAsRead: markAsRead.mutate,
    markAllAsRead: markAllAsRead.mutate,
    isMarkingAllRead: markAllAsRead.isPending,
    clearHistory: clearHistory.mutate,
    isClearingHistory: clearHistory.isPending,
  };
}
