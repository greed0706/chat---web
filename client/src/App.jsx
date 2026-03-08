import { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const socket = io('http://localhost:3000');

function App() {
    const [username, setUsername] = useState('');
    const [isLoggedIn, setIsLoggedIn] = useState(false);
    const [messages, setMessages] = useState([]);
    const [inputMessage, setInputMessage] = useState('');
    const [onlineUsers, setOnlineUsers] = useState([]);
    const [typingUser, setTypingUser] = useState(null);
    const messagesEndRef = useRef(null);
    const typingTimeoutRef = useRef(null);

    // Auto-scroll to bottom when new messages arrive
    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // Socket event listeners
    useEffect(() => {
        socket.on('new_message', (message) => {
            setMessages((prev) => [...prev, message]);
        });

        socket.on('user_joined', (data) => {
            setOnlineUsers(data.users);
            setMessages((prev) => [
                ...prev,
                { id: Date.now(), type: 'system', text: `${data.username} đã tham gia chat` }
            ]);
        });

        socket.on('user_left', (data) => {
            setOnlineUsers(data.users);
            if (data.username) {
                setMessages((prev) => [
                    ...prev,    
                    { id: Date.now(), type: 'system', text: `${data.username} đã rời chat` }
                ]);
            }
        });

        socket.on('user_typing', ({ username: typingUsername, isTyping }) => {
            setTypingUser(isTyping ? typingUsername : null);
        });

        return () => {
            socket.off('new_message');
            socket.off('user_joined');
            socket.off('user_left');
            socket.off('user_typing');
        };
    }, []);

    const handleLogin = (e) => {
        e.preventDefault();
        if (username.trim()) {
            socket.emit('join', username.trim());
            setIsLoggedIn(true);
        }
    };

    const handleSendMessage = (e) => {
        e.preventDefault();
        if (inputMessage.trim()) {
            socket.emit('send_message', { text: inputMessage.trim() });
            setInputMessage('');
            socket.emit('typing', false);
        }
    };

    const handleTyping = (e) => {
        setInputMessage(e.target.value);

        // Emit typing indicator
        socket.emit('typing', true);

        // Clear previous timeout
        if (typingTimeoutRef.current) {
            clearTimeout(typingTimeoutRef.current);
        }

        // Stop typing indicator after 1 second of no input
        typingTimeoutRef.current = setTimeout(() => {
            socket.emit('typing', false);
        }, 1000);
    };

    const formatTime = (timestamp) => {
        return new Date(timestamp).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    // Login Screen
    if (!isLoggedIn) {
        return (
            <div className="login-screen">
                <form className="login-card" onSubmit={handleLogin}>
                    <h1 className="login-title">💬 WebSocket Chat</h1>
                    <p className="login-subtitle">Nhập tên của bạn để bắt đầu chat</p>
                    <input
                        type="text"
                        className="login-input"
                        placeholder="Tên của bạn..."
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        autoFocus
                    />
                    <button type="submit" className="login-button">
                        Tham gia Chat
                    </button>
                </form>
            </div>
        );
    }

    // Chat Screen
    return (
        <div className="app-container">
            {/* Header */}
            <header className="chat-header">
                <div className="chat-header-info">
                    <h2>💬 Chat Room</h2>
                    <span>Xin chào, {username}!</span>
                </div>
                <div className="online-indicator">
                    <span className="online-dot"></span>
                    {onlineUsers.length} online
                </div>
            </header>

            {/* Online Users */}
            {onlineUsers.length > 0 && (
                <div className="users-online">
                    {onlineUsers.map((user, index) => (
                        <span
                            key={index}
                            className={`user-badge ${user === username ? 'you' : ''}`}
                        >
                            {user === username ? `${user} (bạn)` : user}
                        </span>
                    ))}
                </div>
            )}

            {/* Messages */}
            <div className="messages-container">
                {messages.length === 0 && (
                    <div className="system-message">
                        Chưa có tin nhắn. Hãy bắt đầu cuộc trò chuyện! 🎉
                    </div>
                )}

                {messages.map((msg) => {
                    if (msg.type === 'system') {
                        return (
                            <div key={msg.id} className="system-message">
                                {msg.text}
                            </div>
                        );
                    }

                    const isOwn = msg.username === username;
                    return (
                        <div key={msg.id} className={`message ${isOwn ? 'own' : 'other'}`}>
                            {!isOwn && <div className="message-username">{msg.username}</div>}
                            <div className="message-bubble">{msg.text}</div>
                            <div className="message-time">{formatTime(msg.timestamp)}</div>
                        </div>
                    );
                })}

                {/* Typing Indicator */}
                {typingUser && typingUser !== username && (
                    <div className="typing-indicator">
                        <div className="typing-dots">
                            <span></span>
                            <span></span>
                            <span></span>
                        </div>
                        {typingUser} đang nhập...
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <form className="chat-input-container" onSubmit={handleSendMessage}>
                <input
                    type="text"
                    className="chat-input"
                    placeholder="Nhập tin nhắn..."
                    value={inputMessage}
                    onChange={handleTyping}
                />
                <button type="submit" className="send-button" disabled={!inputMessage.trim()}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z" />
                    </svg>
                </button>
            </form>
        </div>
    );
}

export default App;
