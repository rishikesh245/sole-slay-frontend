
import { useState, useEffect, useRef, useCallback } from "react";
import { io } from "socket.io-client";
import { SOCKET_URL } from "../../socket";

export default function useNotifications(token, onNewOrder) {
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [soundEnabled, setSoundEnabled] = useState(false);

  const socketRef = useRef(null);
  const audioRef = useRef(null);
  const callbackRef = useRef(onNewOrder);
  const sessionRef = useRef(null);
  const requestRef = useRef(0);

  // Keep the latest callback without reconnecting the socket.
  useEffect(() => {
    callbackRef.current = onNewOrder;
  }, [onNewOrder]);

  // =====================================================
  // 1. AUTHENTICATED API REQUEST
  // =====================================================

  const request = useCallback(
    async (path = "", method = "GET", signal) => {
      if (!token) {
        throw new Error("Authentication required");
      }

      const response = await fetch(
        `${SOCKET_URL}/api/notifications${path}`,
        {
          method,
          signal,
          headers: {
            Authorization: `Bearer ${token}`,
          },
          cache: "no-store",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Notification request failed"
        );
      }

      return data;
    },
    [token]
  );

  // =====================================================
  // 2. LOAD NOTIFICATION HISTORY
  // =====================================================

  const loadNotifications = useCallback(async () => {
    const session = sessionRef.current;

    if (!session || session.token !== token) return;

    const requestId = ++requestRef.current;

    try {
      const data = await request(
        "",
        "GET",
        session.controller.signal
      );

      if (
        sessionRef.current !== session ||
        requestId !== requestRef.current
      ) {
        return;
      }

      setNotifications(data.notifications || []);
      setUnreadCount(Number(data.unreadCount) || 0);
      setError("");
    } catch (err) {
      if (
        err.name !== "AbortError" &&
        sessionRef.current === session &&
        requestId === requestRef.current
      ) {
        setError(err.message);
      }
    } finally {
      if (
        sessionRef.current === session &&
        requestId === requestRef.current
      ) {
        setLoading(false);
      }
    }
  }, [request, token]);

  // =====================================================
  // 3. NOTIFICATION SOUND
  // =====================================================

  const enableSound = useCallback(async () => {
    try {
      const AudioContext =
        window.AudioContext || window.webkitAudioContext;

      if (!AudioContext) {
        setError("Notification sound is not supported.");
        return;
      }

      if (!audioRef.current) {
        audioRef.current = new AudioContext();
      }

      await audioRef.current.resume();

      setSoundEnabled(audioRef.current.state === "running");
    } catch (err) {
      console.error("NOTIFICATION AUDIO ERROR:", err);
      setError("Unable to enable notification sound.");
    }
  }, []);

  const playSound = useCallback(() => {
    try {
      const audio = audioRef.current;

      if (!audio || audio.state !== "running") return;

      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const now = audio.currentTime;

      oscillator.type = "sine";
      oscillator.frequency.setValueAtTime(880, now);
      oscillator.frequency.setValueAtTime(1100, now + 0.15);

      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        now + 0.4
      );

      oscillator.connect(gain);
      gain.connect(audio.destination);

      oscillator.start(now);
      oscillator.stop(now + 0.4);

      oscillator.onended = () => {
        oscillator.disconnect();
        gain.disconnect();
      };
    } catch (err) {
      console.error("NOTIFICATION SOUND ERROR:", err);
    }
  }, []);

  // =====================================================
  // 4. REAL-TIME SOCKET CONNECTION
  // =====================================================

  useEffect(() => {
    if (!token) return;

    const session = {
      token,
      controller: new AbortController(),
    };

    sessionRef.current = session;

    const notificationSocket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: false,
      forceNew: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 20000,
    });

    socketRef.current = notificationSocket;

    const seenIds = new Set();

    const handleConnect = () => {
      setConnected(true);

      console.log("Notification socket connected");

      // Reload missed notifications after reconnection.
      loadNotifications();
    };

    const handleDisconnect = () => {
      setConnected(false);
    };

    const handleConnectError = (err) => {
      setConnected(false);

      console.error(
        "NOTIFICATION CONNECTION ERROR:",
        err.message
      );
    };

    const handleNewOrder = (notification) => {
      if (!notification?.id) return;

      // Prevent duplicate sound and toast alerts.
      if (seenIds.has(notification.id)) return;

      seenIds.add(notification.id);

      if (seenIds.size > 200) {
        seenIds.delete(seenIds.values().next().value);
      }

      // Refresh history and unread count from MySQL.
      loadNotifications();

      playSound();

      // AdminLayout will display the existing toast.
      callbackRef.current?.(notification);
    };

    notificationSocket.on("connect", handleConnect);

    notificationSocket.on(
      "disconnect",
      handleDisconnect
    );

    notificationSocket.on(
      "connect_error",
      handleConnectError
    );

    notificationSocket.on(
      "order:new",
      handleNewOrder
    );

    notificationSocket.on(
      "notification:updated",
      loadNotifications
    );

    // Load history even before Socket.IO connects.
    loadNotifications();

    notificationSocket.connect();

    // Refresh history when returning to the browser tab.
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        loadNotifications();
      }
    };

    document.addEventListener(
      "visibilitychange",
      handleVisibility
    );

    // Clean up only the notification socket.
    return () => {
      sessionRef.current = null;
      requestRef.current += 1;

      session.controller.abort();

      notificationSocket.removeAllListeners();
      notificationSocket.disconnect();

      socketRef.current = null;

      document.removeEventListener(
        "visibilitychange",
        handleVisibility
      );
    };
  }, [token, loadNotifications, playSound]);

  // Release the audio context on unmount.
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.close().catch(() => {});
        audioRef.current = null;
      }
    };
  }, []);

  // =====================================================
  // 5. MARK INDIVIDUAL NOTIFICATION AS READ
  // =====================================================

  const markAsRead = useCallback(
    async (id) => {
      const session = sessionRef.current;

      if (!session || session.token !== token) return;

      try {
        await request(
          `/${id}/read`,
          "PATCH",
          session.controller.signal
        );

        if (sessionRef.current === session) {
          await loadNotifications();
        }
      } catch (err) {
        if (
          err.name !== "AbortError" &&
          sessionRef.current === session
        ) {
          setError(err.message);
        }
      }
    },
    [request, loadNotifications, token]
  );

  // =====================================================
  // 6. MARK ALL NOTIFICATIONS AS READ
  // =====================================================

  const markAllAsRead = useCallback(async () => {
    const session = sessionRef.current;

    if (!session || session.token !== token) return;

    try {
      await request(
        "/read-all",
        "PATCH",
        session.controller.signal
      );

      if (sessionRef.current === session) {
        await loadNotifications();
      }
    } catch (err) {
      if (
        err.name !== "AbortError" &&
        sessionRef.current === session
      ) {
        setError(err.message);
      }
    }
  }, [request, loadNotifications, token]);

  // =====================================================
  // 7. MANUAL RECONNECTION
  // =====================================================

  const reconnect = useCallback(() => {
    socketRef.current?.connect();
    loadNotifications();
  }, [loadNotifications]);

  return {
    notifications: token ? notifications : [],
    unreadCount: token ? unreadCount : 0,
    connected: Boolean(token && connected),
    loading: Boolean(token && loading),
    error: token ? error : "",
    soundEnabled,
    enableSound,
    markAsRead,
    markAllAsRead,
    loadNotifications,
    reconnect,
  };
}
