
import { useEffect, useState, useRef } from "react";
import { useAuth } from "../../Context/Context";
import { socket } from "../../socket";
import "./Chatwidget.css";

const ChatWidget = () => {
  const { user, token } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (!user || user.role !== "user" || !token) return;

    const addMessage = (msg) => {
      setMessages((prev) =>
        prev.some((item) => item.id === msg.id)
          ? prev
          : [...prev, msg]
      );
    };

    const handleHistory = (history) => {
      setMessages(history || []);
    };

    const joinRoom = () => {
      socket.emit("chat:join");
    };

    socket.auth = { token };

    socket.on("connect", joinRoom);
    socket.on("chat:history", handleHistory);
    socket.on("chat:receiveMessage", addMessage);

    socket.connect();

    if (socket.connected) joinRoom();

    return () => {
      socket.off("connect", joinRoom);
      socket.off("chat:history", handleHistory);
      socket.off("chat:receiveMessage", addMessage);
      socket.disconnect();
    };
  }, [user, token]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isOpen]);

  const sendMessage = (e) => {
    e.preventDefault();

    if (!message.trim() || !socket.connected) return;

    socket.emit("chat:userMessage", {
      message: message.trim(),
    });

    setMessage("");
  };

  if (!user || user.role !== "user") return null;

  return (
    <div className="customer-chat-widget">
      <button
        className="chat-toggle"
        onClick={() => setIsOpen(!isOpen)}
      >
        {isOpen ? "×" : "Chat with us"}
      </button>

      {isOpen && (
        <div className="customer-chat-box">
          <div className="customer-chat-header">
            <div>
              <strong>Sole Slay Support</strong>
              <small>We're here to help</small>
            </div>
            <button onClick={() => setIsOpen(false)}>×</button>
          </div>

          <div className="customer-chat-messages">
            {messages.map((msg, index) => (
              <div
                key={msg.id || index}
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

          <form onSubmit={sendMessage} className="customer-chat-form">
            <input
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type your message..."
            />
            <button type="submit" disabled={!message.trim()}>
              Send
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

export default ChatWidget;
