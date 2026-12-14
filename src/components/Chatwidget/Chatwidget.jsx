
import { useEffect, useState, useRef } from "react";
import { useAuth } from "../../Context/Context";
import { socket } from "../../socket";
import "./Chatwidget.css";

const ChatWidget = () => {
  const { user, token } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [connected, setConnected] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  const messagesEndRef = useRef(null);
  const sessionRef = useRef(0);

  const userId = user?.id;
  const role = user?.role;

  // Connect and listen for chat events.
  useEffect(() => {
    if (!userId || role !== "user" || !token) return;

    sessionRef.current += 1;

    setMessages([]);
    setMessage("");
    setConnected(false);
    setSending(false);
    setError("");

    const mergeMessages = (incoming) => {
      setMessages((prev) => {
        const unique = new Map(
          [...prev, ...incoming].map((msg) => [msg.id, msg])
        );

        return [...unique.values()].sort((a, b) => a.id - b.id);
      });
    };

    const addMessage = (msg) => {
      if (msg?.id) mergeMessages([msg]);
    };

    const handleHistory = (history) => {
      if (Array.isArray(history)) mergeMessages(history);
    };

    const handleConnect = () => {
      setConnected(true);
      setError("");
      socket.emit("chat:join");
    };

    const handleDisconnect = () => {
      setConnected(false);
      setError("Chat disconnected. Please reconnect.");
    };

    const handleConnectError = (err) => {
      setConnected(false);
      setError(err.message || "Unable to connect to chat.");
    };

    const handleChatError = (data) => {
      setError(data?.message || "Something went wrong.");
    };

    socket.auth = { token };

    socket.on("connect", handleConnect);
    socket.on("disconnect", handleDisconnect);
    socket.on("connect_error", handleConnectError);
    socket.on("chat:history", handleHistory);
    socket.on("chat:receiveMessage", addMessage);
    socket.on("chat:error", handleChatError);

    if (socket.connected) handleConnect();
    else socket.connect();

    return () => {
      sessionRef.current += 1;

      socket.off("connect", handleConnect);
      socket.off("disconnect", handleDisconnect);
      socket.off("connect_error", handleConnectError);
      socket.off("chat:history", handleHistory);
      socket.off("chat:receiveMessage", addMessage);
      socket.off("chat:error", handleChatError);

      socket.disconnect();
    };
  }, [userId, role, token]);

  // Scroll to the latest message.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isOpen]);

  // Manually reconnect if the connection fails.
  const reconnect = () => {
    setError("");
    socket.auth = { token };
    socket.connect();
  };

  // Send message and wait for server confirmation.
  const sendMessage = (e) => {
    e.preventDefault();

    const text = message.trim();

    if (!text || sending) return;

    if (!socket.connected) {
      setError("Chat is disconnected. Please reconnect.");
      return;
    }

    setSending(true);
    setError("");

    const session = sessionRef.current;

    socket.timeout(15000).emit(
      "chat:userMessage",
      { message: text },
      (err, response) => {
        if (session !== sessionRef.current) return;

        setSending(false);

        if (err) {
          setError("Delivery not confirmed. Check chat before retrying.");
          return;
        }

        if (!response?.success) {
          setError(response?.message || "Unable to send message.");
          return;
        }

        setMessage((current) =>
          current.trim() === text ? "" : current
        );
      }
    );
  };

  if (!user || role !== "user" || !token) return null;

  return (
    
    <div className="customer-chat-widget">
      { !isOpen && (
       <button
        className="chat-toggle"
        onClick={() => setIsOpen(true)}
      
      >
       Chat with us
      </button> 

      )}

      {isOpen && (
        <div className="customer-chat-box">
          <div className="customer-chat-header">
            <div>
              <strong>Sole Slay Support</strong>
              <small>
                {connected ? "We're here to help" : "Disconnected"}
              </small>
            </div>

            <button onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="customer-chat-messages">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={
                  msg.sender === "user"
                    ? "customer-message"
                    : "admin-message"
                }
              >
                {msg.message}
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="chat-error" role="alert">
              {error}

              {!connected && (
                <button type="button" onClick={reconnect}>
                  Reconnect
                </button>
              )}
            </div>
          )}

          <form onSubmit={sendMessage} className="customer-chat-form">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
              maxLength={2000}
            />

            <button
              type="submit"
              disabled={!message.trim() || !connected || sending}
            >
              {sending ? "Sending..." : "Send"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatWidget;
