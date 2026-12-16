import { useState, useEffect, useRef } from "react";
import { useParams, useLocation } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client"; // npm install socket.io-client
import { LuPhone, LuVideo, LuEllipsisVertical, LuCheck, LuCheckCheck } from "react-icons/lu";

// Placeholder Base URL - adjust according to your configuration
const API_BASE_URL = "https://skillzonet-backend-auth-v1.onrender.com/api";


const MessageTicks = ({ status }) => {
  const normalizedStatus = status?.toUpperCase();

  if (normalizedStatus === "READ") {
    return (
      <LuCheckCheck
        size={16}
        className="text-blue-500"
        aria-label="Read"
      />
    );
  }

  if (normalizedStatus === "DELIVERED") {
    return (
      <LuCheckCheck
        size={16}
        className="text-gray-400"
        aria-label="Delivered"
      />
    );
  }

  return (
    <LuCheck
      size={16}
      className="text-gray-400"
      aria-label="Sent"
    />
  );
};

const formatMessageTime = (dateValue) => {
  const date = new Date(dateValue);

  if (isNaN(date.getTime())) return "";

  return date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatMessageDate = (dateValue) => {
  const date = new Date(dateValue);

  if (isNaN(date.getTime())) return "";

  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (date.toDateString() === today.toDateString()) {
    return "Today";
  }

  if (date.toDateString() === yesterday.toDateString()) {
    return "Yesterday";
  }

  return date.toLocaleDateString([], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

const Messages = () => {
  const { artisanId, clientId } = useParams();
  const location = useLocation();
  // --- STATE MANAGEMENT ---
  const [conversations, setConversations] = useState([]);
  const [activeChat, setActiveChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState("");
  // const socketRef = useRef(null);
  const messagesEndRef = useRef(null);
  const socketRef = useRef(null);
  const activeChatRef = useRef(null);
  activeChatRef.current = activeChat;
  const autoOpenedRecipientRef = useRef(null);

  const getUserFromToken = () => {
    const token = localStorage.getItem("token");

    if (!token) return null;

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload;
    } catch (error) {
      console.error("Invalid token:", error);
      return null;
    }
  };

  // Pull the logged-in artisan's user ID from your authentication storage
  const currentUser = getUserFromToken();

  const currentUserId =
    currentUser?.id || currentUser?.userId || currentUser?.sub || null;

  const currentUserRole = (
    currentUser?.role ||
    currentUser?.userRole ||
    (currentUser?.userId ? "USER" : "ARTISAN")
  ) // Safe automatic fallback detection
    .toUpperCase();
  console.log("DECODED TOKEN PAYLOAD:", currentUser);

  const recipientId =
  location.state?.recipientId ||
  (currentUserRole === "USER" ? artisanId : clientId) ||
  null;

  // Helper to extract authorization headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem("token");

    if (!token) {
      throw new Error("No authentication token found.");
    }

    return {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    };
  };

  // --- WEBSOCKET CONNECTION LIFECYCLE ---
  // useEffect(() => {
  //   // 1. Initialize your client socket connection
  //   socketRef.current = io("https://onrender.com", {
  //     auth: { token: localStorage.getItem("token") },
  //     transports: ["websocket", "polling"],
  //   });

  //   // 2. Listen to global personal user room events for incoming notifications
  //   socketRef.current.on("new_message", (incomingMsg) => {
  //     // If the incoming message belongs to our open chat instance, append it instantly
  //     if (activeChat && incomingMsg.conversationId === activeChat.id) {
  //       setMessages((prev) => [...prev, incomingMsg]);
  //       markAsRead(activeChat.id);
  //     } else {
  //       // Otherwise refresh sidebar to increment unread badges or update previews
  //       fetchConversations();
  //     }
  //   });

  //   return () => {
  //     if (socketRef.current) socketRef.current.disconnect();
  //   };
  // }, [activeChat]);

  // --- API SERVICE METHODS ---
  // Fetch all conversation entries for sidebar
  const fetchConversations = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/chat/conversations`, {
        ...getAuthHeaders(),
        params: {
          page: 1,
          limit: 20,
        },
      });

      console.log("CONVERSATIONS:", response.data);
      console.log(
        "LATEST CONVERSATION COUNTS:",
        response.data.data.map((conversation) => ({
          id: conversation.id,
          userUnreadCount: conversation.userUnreadCount,
          artisanUnreadCount: conversation.artisanUnreadCount,
          adminUnreadCount: conversation.adminUnreadCount,
        })),
      );

      if (response.data.success) {
        setConversations(response.data.data || []);
      }
    } catch (error) {
      console.error(
        "FETCH CONVERSATIONS ERROR:",
        error.response?.data || error.message,
      );
    }
  };

  // Fetch historical message logs for clicked conversation
  const fetchMessages = async (conversationId) => {
    try {
      const response = await axios.get(
        `${API_BASE_URL}/chat/conversations/${conversationId}/messages`,
        {
          ...getAuthHeaders(),
          params: {
            page: 1,
            limit: 30,
          },
        },
      );

      console.log("MESSAGES:", response.data);

      if (response.data.success) {
        const data = [...(response.data.data || [])].reverse();

        setMessages((prev) => {
          const messageMap = new Map(
            prev.map((message) => [message.id, message]),
          );

          data.forEach((message) => {
            messageMap.set(message.id, message);
          });

          const updatedMessages = [...messageMap.values()].sort(
            (a, b) => new Date(a.createdAt) - new Date(b.createdAt),
          );

          // Avoid unnecessary updates when nothing has changed.
          if (JSON.stringify(prev) === JSON.stringify(updatedMessages)) {
            return prev;
          }

          return updatedMessages;
        });
      }
    } catch (error) {
      console.error(
        "FETCH MESSAGES ERROR:",
        error.response?.data || error.message,
      );
    }
  };

  // Reset unread counts on server

  const markAsRead = async (conversationId) => {
    try {
      const response = await axios.patch(
        `${API_BASE_URL}/chat/conversations/${conversationId}/read`,
        {},
        getAuthHeaders(),
      );

      console.log("MARK AS READ RESPONSE:", response.data);

      const updatedConversations = await axios.get(
        `${API_BASE_URL}/chat/conversations`,
        getAuthHeaders(),
      );

      const updatedChat = updatedConversations.data.data?.find(
        (conversation) => conversation.id === conversationId,
      );

      console.log("UNREAD COUNTS AFTER READ:", {
        userUnreadCount: updatedChat?.userUnreadCount,
        artisanUnreadCount: updatedChat?.artisanUnreadCount,
        adminUnreadCount: updatedChat?.adminUnreadCount,
      });
    } catch (error) {
      console.error(
        "MARK AS READ ERROR:",
        error.response?.data || error.message,
      );
    }
  };

  // --- WEBSOCKET CONNECTION ---
  useEffect(() => {
    if (!currentUserId) {
      console.error("Cannot connect socket: user ID not found.");
      return;
    }

    const socket = io("https://skillzonet-backend-auth-v1.onrender.com", {
      auth: {
        userId: currentUserId,
      },
      transports: ["websocket", "polling"],
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      console.log("Socket connected:", socket.id);
    });

    socket.on("connect_error", (error) => {
      console.error("Socket connection error:", error.message);
    });

    // Receive real-time messages
    socket.on("receive_message", (newMessage) => {
      console.log("REAL-TIME MESSAGE:", newMessage);

      const conversationId = newMessage.conversationId;
      const isActiveConversation = activeChatRef.current?.id === conversationId;

      if (isActiveConversation) {
        setMessages((prev) => {
          // Prevent duplicate messages
          const alreadyExists = prev.some(
            (message) => message.id === newMessage.id,
          );

          if (alreadyExists) return prev;

          return [...prev, newMessage];
        });

        // Acknowledge delivery
        socket.emit("message_delivered", {
          messageId: newMessage.id,
          conversationId,
        });

        // Tell the backend this conversation is being read
        socket.emit("read_conversation", {
          conversationId,
          readerId: currentUserId,
          readerType: currentUserRole,
        });
      }

      // Refresh the sidebar for conversation previews and badges
      fetchConversations();
    });

    // Update delivery status for an individual message
    socket.on("message_status_updated", (data) => {
      console.log("MESSAGE STATUS UPDATED:", data);

      setMessages((prev) =>
        prev.map((message) =>
          message.id === data.messageId
            ? { ...message, status: data.status }
            : message,
        ),
      );
    });

    socket.on("messages_marked_read", async (data) => {
      console.log("MESSAGES MARKED READ:", data);

      // Only update messages in the conversation currently open.
      if (activeChatRef.current?.id === data.conversationId) {
        // A different participant has read the conversation.
        const otherParticipantRead =
          data.readerType?.toUpperCase() !== currentUserRole;

        if (otherParticipantRead) {
          setMessages((prev) =>
            prev.map((message) => {
              const isOwnMessage =
                currentUserRole === "USER"
                  ? message.senderUserId === currentUserId
                  : currentUserRole === "ARTISAN"
                    ? message.senderArtisanId === currentUserId
                    : message.senderAdminId === currentUserId;

              if (isOwnMessage) {
                return { ...message, status: "READ" };
              }

              return message;
            }),
          );
        }
      }

      // Refresh unread counts even if this conversation isn't currently open.
      await fetchConversations();
    });

    return () => {
      socket.off("connect");
      socket.off("connect_error");
      socket.off("receive_message");
      socket.off("message_status_updated");
      socket.off("messages_marked_read");

      socket.disconnect();
      socketRef.current = null;
    };
  }, [currentUserId, currentUserRole]);
  // Fetch conversations when the component mounts
  useEffect(() => {
    fetchConversations();
  }, []);

  // Sync scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Automatically refresh the active conversation
  useEffect(() => {
    if (!activeChat?.id) return;

    const refreshChat = () => {
      fetchMessages(activeChat.id);
      fetchConversations();
    };

    // Check for new messages every 5 seconds.
    const intervalId = setInterval(refreshChat, 5000);

    return () => {
      clearInterval(intervalId);
    };
  }, [activeChat?.id]);

  // Handle switching active rooms

  const handleSelectConversation = async (chat) => {
    setActiveChat(chat);
    setMessages([]);

    // Immediately clear the unread badge for this participant
    setConversations((prev) =>
      prev.map((conversation) => {
        if (conversation.id !== chat.id) return conversation;

        if (currentUserRole === "USER") {
          return { ...conversation, userUnreadCount: 0 };
        }

        if (currentUserRole === "ARTISAN") {
          return { ...conversation, artisanUnreadCount: 0 };
        }

        return { ...conversation, adminUnreadCount: 0 };
      }),
    );

    // Join the conversation room
    socketRef.current?.emit("join_room", {
      conversationId: chat.id,
    });

    // Notify the backend that this conversation is being read
    socketRef.current?.emit("read_conversation", {
      conversationId: chat.id,
      readerId: currentUserId,
      readerType: currentUserRole,
    });

    await fetchMessages(chat.id);
    await markAsRead(chat.id);
    await fetchConversations();
  };
useEffect(() => {
  if (!recipientId || conversations.length === 0) return;

  if (autoOpenedRecipientRef.current === recipientId) return;

  const existingChat = conversations.find((chat) => {
    if (currentUserRole === "USER") {
      return chat.artisanId === recipientId;
    }

    if (currentUserRole === "ARTISAN") {
      return chat.userId === recipientId;
    }

    return false;
  });

  if (existingChat) {
    autoOpenedRecipientRef.current = recipientId;
    handleSelectConversation(existingChat);
  }
}, [recipientId, conversations, currentUserRole]);
  // POST action for messages
  const handleSendMessage = async (e) => {
    e.preventDefault();

    if (!newMessage.trim()) return;

    const content = newMessage.trim();

    try {
      const payload = activeChat
        ? {
            conversationId: activeChat.id,
            content,
          }
        : {
            recipientId,
            content,
          };

      const response = await axios.post(
        `${API_BASE_URL}/chat/messages`,
        payload,
        getAuthHeaders(),
      );

      console.log("SEND MESSAGE:", response.data);

      if (response.data.success) {
        const sentMessage = response.data.data.message;

        setMessages((prev) => [...prev, sentMessage]);

        setNewMessage("");

        await fetchConversations();
      }
    } catch (error) {
      console.error(
        "SEND MESSAGE ERROR:",
        error.response?.data || error.message,
      );
    }
  };

  return (
    <div className="flex h-screen w-full gap-4 p-4">
      {/* LEFT SIDE - Conversations List */}
      <div className="w-[350px] border rounded-[10px] flex flex-col bg-white">
        <div className="p-4 border-b">
          <h2 className="text-xl font-bold">Messages</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.map((chat) => {
            // Determine dynamic unread target property by viewing identity permissions
            const totalUnread =
              currentUserRole === "USER"
                ? chat.userUnreadCount
                : currentUserRole === "ARTISAN"
                  ? chat.artisanUnreadCount
                  : (chat.adminUnreadCount ?? 0);

            console.log("UNREAD BADGE DEBUG:", {
              role: currentUserRole,
              userUnreadCount: chat.userUnreadCount,
              artisanUnreadCount: chat.artisanUnreadCount,
              totalUnread,
            });

            const latestMsg = chat.messages?.[0]?.content || "No messages yet";

            return (
              <div
                key={chat.id}
                onClick={() => handleSelectConversation(chat)}
                className={`p-4 cursor-pointer border-b transition-colors hover:bg-gray-50 ${
                  activeChat?.id === chat.id ? "bg-gray-100" : ""
                }`}
              >
                <div className="flex gap-[12px] items-center">
                  <div className="relative">
                    <div className="w-[48px] h-[48px] rounded-full overflow-hidden bg-gray-200">
                      {/* Note: Fallback user imagery can be bound to placeholder schemas */}
                      <img
                        src={
                          currentUserRole === "USER"
                            ? chat.artisan?.profilePic || "/default-avatar.png"
                            : chat.user?.profilePic || "/default-avatar.png"
                        }
                        alt="Profile"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>

                  <div className="flex-1">
                    <div className="flex justify-between items-center">
                      <p className="font-medium text-[16px]">
                        {/* Render placeholder IDs until profile populations are passed */}
                        {currentUserRole === "USER"
                          ? chat.artisan?.fullName || "Artisan"
                          : chat.user?.fullName || "Client"}
                      </p>

                      <div className="flex gap-[12px] items-center">
                        {totalUnread > 0 && (
                          <p className="bg-black w-[22px] h-[22px] flex items-center justify-center text-white text-[12px] rounded-[6px]">
                            {totalUnread}
                          </p>
                        )}
                      </div>
                    </div>
                    <p className="text-[12px] text-gray-400 truncate mt-[6px]">
                      {latestMsg}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT SIDE - Chat Workspace Window */}
      <div className="flex-1 flex flex-col border rounded-[10px] bg-white py-10">
        {activeChat || recipientId ? (
          <>
            {/* Header */}
            <div className="h-[70px] border-b flex items-center justify-between px-6">
              <div className="flex gap-[10px] items-center">
                <div className="w-[48px] h-[48px] rounded-full overflow-hidden bg-gray-200">
                  <img
                    src={
                      currentUserRole === "USER"
                        ? activeChat?.artisan?.profilePic ||
                          "/default-avatar.png"
                        : activeChat?.user?.profilePic || "/default-avatar.png"
                    }
                    alt="Profile"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div>
                  <p className="font-semibold">
                    {currentUserRole === "USER"
                      ? activeChat?.artisan?.fullName || "Artisan"
                      : activeChat?.user?.fullName || "Client"}
                  </p>
                </div>
              </div>

              <div className="flex gap-[30px] text-lg cursor-pointer">
                <LuPhone />
                <LuVideo />
                <LuEllipsisVertical />
              </div>
            </div>

            {/* Message Thread History */}
            <div className="flex-1 p-6 overflow-y-auto space-y-6 bg-gray-50">
              {messages.length > 0 ? (
                messages.map((msg, index) => {
                  const isOwnMessage =
                    currentUserRole === "USER"
                      ? msg.senderUserId === currentUserId
                      : currentUserRole === "ARTISAN"
                        ? msg.senderArtisanId === currentUserId
                        : msg.senderAdminId === currentUserId;

                  const currentDate = new Date(msg.createdAt);

                  const previousDate =
                    index > 0 ? new Date(messages[index - 1].createdAt) : null;

                  const showDateSeparator =
                    index === 0 ||
                    currentDate.toDateString() !== previousDate?.toDateString();

                  return (
                    <div key={msg.id}>
                      {/* DATE SEPARATOR */}
                      {showDateSeparator && (
                        <div className="flex justify-center my-5">
                          <span className="bg-gray-200 text-gray-600 text-xs px-4 py-2 rounded-full">
                            {formatMessageDate(msg.createdAt)}
                          </span>
                        </div>
                      )}

                      {/* MESSAGE */}
                      <div
                        className={`flex mb-3 ${
                          isOwnMessage ? "justify-end" : "justify-start"
                        }`}
                      >
                        <div
                          className={`p-3 rounded-lg max-w-[75%] sm:max-w-[400px] text-sm shadow-sm ${
                            isOwnMessage
                              ? "bg-black text-white"
                              : "bg-white text-black"
                          }`}
                        >
                          {/* Message content, time and ticks */}
                          <div className="flex items-end gap-2">
                            <span className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </span>

                            <span className="flex items-center gap-1 shrink-0 ml-auto">
                              <span
                                className={`text-[10px] ${
                                  isOwnMessage
                                    ? "text-gray-300"
                                    : "text-gray-400"
                                }`}
                              >
                                {formatMessageTime(msg.createdAt)}
                              </span>

                              {isOwnMessage && (
                                <MessageTicks status={msg.status} />
                              )}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="text-gray-400 text-sm text-center mt-4">
                  Start a conversation...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Action Tray Form */}
            <form
              onSubmit={handleSendMessage}
              className="p-4 border-t flex gap-3"
            >
              <input
                type="text"
                placeholder="Type a message..."
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="flex-1 px-4 py-2 border rounded-lg outline-none text-sm"
              />
              <button
                type="submit"
                className="px-5 py-2 bg-black text-white rounded-lg text-sm hover:opacity-90"
              >
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            Select a conversation from the sidebar to start chatting.
          </div>
        )}
      </div>
    </div>
  );
};;

export default Messages;
