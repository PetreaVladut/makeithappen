import { authFetch } from "../../Auth/Utilities/authFetch.jsx";

export const getUserNotifications = async () => {
  const res = await authFetch("/applications/notifications/");
  if (!res.ok) throw new Error("Failed to fetch notifications");
  return res.json();
};

export const markNotificationAsRead = async (id) => {
  const res = await authFetch(`/applications/notifications/${id}/read/`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to mark notification as read");
};

export const markAllNotificationsAsRead = async () => {
  const res = await authFetch(`/applications/notifications/mark-all-read/`, {
    method: "POST",
  });
  if (!res.ok) throw new Error("Failed to mark all notifications as read");
};
