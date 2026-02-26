import { useState, useEffect, useRef } from "react";
import io from "socket.io-client";

// Connect to backend
const socket = io("http://localhost:5000");

// Colors for usernames
const colors = [
  "#e21400","#91580f","#f8a700","#f78b00",
  "#58dc00","#287b00","#a8f07a","#4ae8c4",
  "#3b88eb","#3824aa","#a700ff","#d300e7"
];

export default function ProjectChat({ projectId, userName }) {
  const [msg, setMsg] = useState("");
  const [messages, setMessages] = useState([]);
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [typingUsers, setTypingUsers] = useState([]);
  const messagesEndRef = useRef(null);

  // Assign colors to users
  const userColors = {};
  onlineUsers.forEach((u, i) => userColors[u] = colors[i % colors.length]);

  useEffect(() => {
    if (!projectId || !userName) return;

    socket.emit("joinProject", { projectId, userName });

    // Receive messages
    socket.on("receiveMessage", (data) => {
      setMessages(prev => [...prev, data]);
    });

    // Online users
    socket.on("updateUsers", (users) => setOnlineUsers(users));

    // Typing indicator
    socket.on("userTyping", ({ userName: typingUser, isTyping }) => {
      setTypingUsers(prev => {
        if (isTyping) return Array.from(new Set([...prev, typingUser]));
        return prev.filter(u => u !== typingUser);
      });
    });

    return () => {
      socket.off("receiveMessage");
      socket.off("updateUsers");
      socket.off("userTyping");
    };
  }, [projectId, userName]);

  // Auto scroll
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const sendMessage = () => {
    if (!msg.trim()) return;
    socket.emit("sendMessage", { projectId, message: msg });
    setMsg("");
    socket.emit("typing", { projectId, isTyping: false });
  };

  const handleTyping = (e) => {
    setMsg(e.target.value);
    socket.emit("typing", { projectId, isTyping: e.target.value.length > 0 });
  };

  const handleKeyPress = (e) => { if (e.key === "Enter") sendMessage(); };

  const clearChat = () => setMessages([]);

  return (
    <div className="p-4 border rounded max-w-lg mx-auto bg-white shadow">
      <div className="flex justify-between items-center mb-2">
        <h3 className="font-bold text-lg">Community Chat</h3>
        <button
          onClick={clearChat}
          className="bg-red-500 text-white px-2 py-1 rounded text-sm"
        >
          Clear Chat
        </button>
      </div>

      {/* Online users */}
      <div className="mb-2 text-sm flex flex-wrap gap-2">
        {onlineUsers.map((u, i) => (
          <span key={i} className="px-2 py-0.5 rounded text-xs font-semibold"
            style={{
              backgroundColor: u === userName ? "#cce5ff" : "#f0f0f0",
              color: userColors[u] || "#000"
            }}
          >
            {u === userName ? `${u} (You)` : u}
          </span>
        ))}
      </div>

      {/* Typing Indicator */}
      {typingUsers.length > 0 && (
        <div className="mb-1 text-sm text-gray-600 italic">
          {typingUsers.filter(u => u !== userName).join(", ")} {typingUsers.length > 1 ? "are" : "is"} typing...
        </div>
      )}

      {/* Messages */}
      <div className="h-80 overflow-y-scroll border p-2 mb-2 rounded bg-gray-50">
        {messages.map((m) => (
          <div key={m.timestamp}
            className={`mb-1 p-2 rounded break-words ${m.sender === userName ? "bg-blue-200 text-right" : "bg-gray-200 text-left"}`}
            style={{ borderLeft: `4px solid ${userColors[m.sender] || "#999"}` }}
          >
            <span style={{ color: userColors[m.sender] || "#000" }}>
              {m.sender === userName ? "You" : m.sender}:
            </span>{" "}
            {m.message}
          </div>
        ))}
        <div ref={messagesEndRef}></div>
      </div>

      {/* Input */}
      <div className="flex gap-2">
        <input
          value={msg}
          onChange={handleTyping}
          onKeyPress={handleKeyPress}
          placeholder="Type your message..."
          className="border p-2 flex-1 rounded"
        />
        <button onClick={sendMessage} className="bg-blue-500 text-white px-4 py-2 rounded">
          Send
        </button>
      </div>
    </div>
  );
}