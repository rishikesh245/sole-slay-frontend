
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
  const [error, setError] = useState("");

  const selectedUserRef = useRef(null);

  useEffect(() => {
    if (!token) {
      setError("Please log in again.");
      setLoading(false);
      return;
    }

    let active = true;

    const loadCustomers = async () => {
      try {
        const response = await fetch(
          `${SOCKET_URL}/api/chat/customers`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!response.ok) {
          throw new Error("Unable to load customers");
        }

        const data = await response.json();

        if (active) setCustomers(data);
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    };

    const addMessage = (msg) => {
      setCustomers((prev) =>
        prev.map((customer) =>
          customer.userId === String(msg.userId)
            ? {
                ...customer,
                lastMessage: msg.message,
                lastMessageAt: msg.createdAt,
                hasMessages: true,
              }
            : customer
        )
      );

      if (selectedUserRef.current?.userId === String(msg.userId)) {
        setMessages((prev) =>
          prev.some((item) => item.id === msg.id)
            ? prev
            : [...prev, msg]
        );
      }
    };

    const handleHistory = ({ userId, messages: history }) => {
      if (selectedUserRef.current?.userId === String(userId)) {
        setMessages(history || []);
      }
    };

    const joinAdmin = () => socket.emit("chat:join");

    socket.auth = { token };

    socket.on("connect", joinAdmin);
    socket.on("chat:newUserMessage", addMessage);
    socket.on("chat:adminReply", addMessage);
    socket.on("chat:userHistory", handleHistory);

    socket.connect();

    if (socket.connected) joinAdmin();

    loadCustomers();

    return () => {
      active = false;
      socket.off("connect", joinAdmin);
      socket.off("chat:newUserMessage", addMessage);
      socket.off("chat:adminReply", addMessage);
      socket.off("chat:userHistory", handleHistory);
      socket.disconnect();
    };
  }, [token]);

  const selectCustomer = (customer) => {
    selectedUserRef.current = customer;
    setSelectedUser(customer);
    setMessages([]);
    setReply("");

    if (socket.connected) {
      socket.emit("chat:loadUser", {
        userId: customer.userId,
      });
    }
  };

  const sendReply = (e) => {
    e.preventDefault();

    if (!reply.trim() || !selectedUser || !socket.connected) return;

    socket.emit("chat:adminMessage", {
      userId: selectedUser.userId,
      message: reply.trim(),
    });

    setReply("");
  };

  return (
    <div className="admin-chat">
      <aside className="admin-chat-sidebar">
        <h2>Customers</h2>

        {loading && <p className="empty-customers">Loading customers...</p>}
        {error && <p className="empty-customers">{error}</p>}

        {!loading && !error && customers.length === 0 && (
          <p className="empty-customers">No registered customers found.</p>
        )}

        {customers.map((customer) => (
          <button
            key={customer.userId}
            className={`customer-item ${
              selectedUser?.userId === customer.userId ? "active" : ""
            }`}
            onClick={() => selectCustomer(customer)}
          >
            <strong>{customer.userName}</strong>
            <small>{customer.email || customer.mobile || "No contact details"}</small>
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
              <small>{selectedUser.email || selectedUser.mobile}</small>
            </header>

            <div className="admin-message-list">
              {messages.length === 0 ? (
                <p>No messages yet. Start the conversation.</p>
              ) : (
                messages.map((msg, index) => (
                  <div
                    key={msg.id || index}
                    className={`admin-chat-bubble ${
                      msg.sender === "admin"
                        ? "admin-own-message"
                        : "admin-customer-message"
                    }`}
                  >
                    <small>
                      {msg.sender === "admin" ? "You" : selectedUser.userName}
                    </small>
                    <p>{msg.message}</p>
                  </div>
                ))
              )}
            </div>

            <form className="admin-reply-form" onSubmit={sendReply}>
              <input
                value={reply}
                onChange={(e) => setReply(e.target.value)}
                placeholder="Reply to customer..."
              />
              <button type="submit" disabled={!reply.trim()}>
                Send
              </button>
            </form>
          </>
        )}
      </section>
    </div>
  );
};

export default AdminChat;
