
import { useEffect, useRef, useState } from "react";
import { useAuth } from "../../Context/Context";
import { socket, SOCKET_URL } from "../../socket";
import "./AdminChat.css";

const AdminChat = () => {
  const { token } = useAuth();

  const [customers, setCustomers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [reply, setReply] = useState("");
  const [loading, setLoading] = useState(true);
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [chatError, setChatError] = useState("");

  const selectedUserRef = useRef(null);
  const messagesEndRef = useRef(null);
  const sessionRef = useRef(0);

  // Merge history and live messages without duplicates.
  const mergeMessages = (incoming) => {
    setMessages((prev) => {
      const unique = new Map(
        [...prev, ...incoming].map((msg) => [msg.id, msg])
      );

      return [...unique.values()].sort((a, b) => a.id - b.id);
    });
  };

  useEffect(() => {
    sessionRef.current += 1;
    selectedUserRef.current = null;

    setCustomers([]);
    setSelectedUser(null);
    setMessages([]);
    setReply("");
    setConnected(false);
    setSending(false);
    setError("");
    setChatError("");

    if (!token) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    let active = true;
    let requestId = 0;
    const controller = new AbortController();

    // Load registered customers.
    const loadCustomers = async () => {
      const currentRequest = ++requestId;

      try {
        const response = await fetch(
          `${SOCKET_URL}/api/chat/customers`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? "Session expired. Please log in again."
              : "Unable to load customers."
          );
        }

        const data = await response.json();

        if (!active || currentRequest !== requestId) return;

        setCustomers((prev) =>
          data.map((customer) => {
            const existing = prev.find(
              (item) => item.userId === customer.userId
            );

            return existing &&
              new Date(existing.lastMessageAt) >
                new Date(customer.lastMessageAt)
              ? { ...customer, ...existing }
              : customer;
          })
        );

        setError("");
      } catch (err) {
        if (active && currentRequest === requestId) {
          setError(err.message);
        }
      } finally {
        if (active && currentRequest === requestId) {
          setLoading(false);
        }
      }
    };

    // Receive customer messages and admin replies.
    const addMessage = (msg) => {
      if (!msg?.id) return;

      const userId = String(msg.userId);

      setCustomers((prev) =>
        prev.map((customer) =>
          customer.userId === userId &&
          (!customer.lastMessageAt ||
            new Date(msg.createdAt) >=
              new Date(customer.lastMessageAt))
            ? {
                ...customer,
                lastMessage: msg.message,
                lastMessageAt: msg.createdAt,
                hasMessages: true,
              }
            : customer
        )
      );

      if (selectedUserRef.current?.userId === userId) {
        mergeMessages([msg]);
      }

      // Refresh list when new customers send messages.
      loadCustomers();
    };

    const handleHistory = ({ userId, messages: history }) => {
      if (
        selectedUserRef.current?.userId === String(userId) &&
        Array.isArray(history)
      ) {
        mergeMessages(history);
      }
    };

    const handleConnect = () => {
      setConnected(true);
      setChatError("");

      socket.emit("chat:join");
      loadCustomers();

      // Restore selected conversation after reconnection.
      if (selectedUserRef.current) {
        socket.emit("chat:loadUser", {
          userId: selectedUserRef.current.userId,
        });
      }
    };

    const handleDisconnect = () => {
      setConnected(false);
      setChatError("Chat disconnected. Please reconnect.");
    };

    const handleConnectError = (err) => {
      setConnected(false);
      setChatError(err.message || "Unable to connect to chat.");
    };

    const handleChatError = (data) => {
      setChatError(data?.message || "Something went wrong.");
    };

    socket.auth = { token };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("chat:newUserMessage", addMessage);
    socket.on("chat:adminReply", addMessage);
    socket.on("chat:userHistory", handleHistory);
    socket.on("chat:error", handleChatError);

    setLoading(true);
    loadCustomers();

    if (socket.connected) handleConnect();
    else socket.connect();

    return () => {
      active = false;
      sessionRef.current += 1;
      controller.abort();

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("chat:newUserMessage", addMessage);
      socket.off("chat:adminReply", addMessage);
      socket.off("chat:userHistory", handleHistory);
      socket.off("chat:error", handleChatError);

      socket.disconnect();
    };
  }, [token]);

  // Automatically scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  const reconnect = () => {
    setChatError("");
    socket.auth = { token };
    socket.connect();
  };

  // Select customer and load conversation.
  const selectCustomer = (customer) => {
    if (sending) return;

    if (selectedUserRef.current?.userId !== customer.userId) {
      selectedUserRef.current = customer;
      setSelectedUser(customer);
      setMessages([]);
      setReply("");
    }

    setChatError("");

    if (!socket.connected) {
      setChatError("Chat disconnected. Please reconnect.");
      return;
    }

    const session = sessionRef.current;

    socket.timeout(15000).emit(
      "chat:loadUser",
      { userId: customer.userId },
      (err, response) => {
        if (
          session !== sessionRef.current ||
          selectedUserRef.current?.userId !== customer.userId
        ) return;

        if (err || !response?.success) {
          setChatError(
            response?.message || "Unable to load conversation."
          );
        }
      }
    );
  };

  // Send admin reply with server acknowledgement.
  const sendReply = (e) => {
    e.preventDefault();

    const text = reply.trim();

    if (!text || !selectedUser || sending) return;

    if (!socket.connected) {
      setChatError("Chat disconnected. Please reconnect.");
      return;
    }

    setSending(true);
    setChatError("");

    const session = sessionRef.current;

    socket.timeout(15000).emit(
      "chat:adminMessage",
      {
        userId: selectedUser.userId,
        message: text,
      },
      (err, response) => {
        if (session !== sessionRef.current) return;

        setSending(false);

        if (err) {
          setChatError(
            "Delivery not confirmed. Check chat before retrying."
          );
          return;
        }

        if (!response?.success) {
          setChatError(response?.message || "Unable to send reply.");
          return;
        }

        setReply((current) =>
          current.trim() === text ? "" : current
        );
      }
    );
  };

  return (
    <div className="admin-chat">
      <aside className="admin-chat-sidebar">
        <h2>Customers</h2>

        <p className="admin-chat-status">
          {connected ? "● Connected" : "● Disconnected"}
        </p>

        {!connected && token && (
          <button
            className="admin-chat-reconnect"
            onClick={reconnect}
          >
            Reconnect
          </button>
        )}

        {loading && (
          <p className="empty-customers">Loading customers...</p>
        )}

        {error && <p className="empty-customers">{error}</p>}

        {chatError && (
          <p className="admin-chat-error" role="alert">
            {chatError}
          </p>
        )}

        {!loading && !error && customers.length === 0 && (
          <p className="empty-customers">
            No registered customers found.
          </p>
        )}

        {customers.map((customer) => (
          <button
            key={customer.userId}
            className={`customer-item ${
              selectedUser?.userId === customer.userId ? "active" : ""
            }`}
            onClick={() => selectCustomer(customer)}
            disabled={sending}
          >
            <strong>{customer.userName}</strong>

            <small>
              {customer.email ||
                customer.mobile ||
                "No contact details"}
            </small>

            <small>
              {customer.hasMessages
                ? customer.lastMessage
                : "No messages yet"}
            </small>
          </button>
        ))}
      </aside>

      <section className="admin-chat-conversation">
        {!selectedUser ? (
          <div className="select-customer">
            Select a customer to view their conversation
          </div>
        ) : (
          <>
            <header className="admin-conversation-header">
              <h3>{selectedUser.userName}</h3>
              <small>
                {selectedUser.email || selectedUser.mobile}
              </small>
            </header>

            <div className="admin-message-list">
              {messages.length === 0 ? (
                <p>No messages yet. Start the conversation.</p>
              ) : (
                messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`admin-chat-bubble ${
                      msg.sender === "admin"
                        ? "admin-own-message"
                        : "admin-customer-message"
                    }`}
                  >
                    <small>
                      {msg.sender === "admin"
                        ? "You"
                        : selectedUser.userName}
                    </small>

                    <p>{msg.message}</p>
                  </div>
                ))
              )}

              <div ref={messagesEndRef} />
            </div>

            <form className="admin-reply-form" onSubmit={sendReply}>
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Reply to customer..."
                maxLength={2000}
              />

              <button
                type="submit"
                disabled={!reply.trim() || !connected || sending}
              >
                {sending ? "Sending..." : "Send"}
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminChat;
