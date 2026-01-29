import React, { createContext, useContext, useEffect, useState } from "react";
import {
  getUserNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../Services/notificationsApi.js";

const NotificationContext = createContext();

export const useNotifications = () => useContext(NotificationContext);

export const NotificationProvider = ({ children }) => {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isPaused, setIsPaused] = useState(false);

  const fetchNotifications = async () => {
    try {
      const data = await getUserNotifications();
      setNotifications((prev) => {
        const newOnes = data.filter((n) => !prev.find((p) => p.id === n.id));
        const same = prev.filter((p) => data.find((n) => n.id === p.id));
        return [...newOnes, ...same];
      });
    } catch (err) {
      console.error("Failed to fetch notifications:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isPaused) return;
    fetchNotifications();
    const interval = setInterval(() => {
      if (!isPaused) fetchNotifications();
    }, 15000);
    return () => clearInterval(interval);
  }, [isPaused]);

  const markAsRead = async (id) => {
    try {
      await markNotificationAsRead(id);
      setNotifications((prev) => prev.filter((n) => n.id !== id));
    } catch (err) {
      console.error("Failed to mark as read:", err);
    }
  };

  const markAllAsRead = async () => {
    try {
      // Blochează actualizarea automată pentru a evita reaparitia temporară
      setIsPaused(true);
      setNotifications((prev) => prev.map((n) => ({ ...n, fadingOut: true })));

      await markAllNotificationsAsRead();
      setTimeout(() => {
        setNotifications([]);
        setIsPaused(false);
      }, 1000);
    } catch (err) {
      console.error("Failed to mark all as read:", err);
      setIsPaused(false);
    }
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        loading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
