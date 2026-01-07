"use client";
import { useEffect, useState, useRef } from 'react';
import api from '@/lib/api';
import { useRouter } from 'next/navigation';

interface Message {
    id: number;
    role: 'user' | 'ai';
    content: str;
}

interface Chat {
    id: number;
    title: str;
}

export default function ChatPage() {
    const [chats, setChats] = useState<Chat[]>([]);
    const [activeChat, setActiveChat] = useState<number | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const router = useRouter();

    useEffect(() => {
        fetchChats();
    }, []);

    useEffect(() => {
        if (activeChat) {
            fetchHistory(activeChat);
        }
    }, [activeChat]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    const fetchChats = async () => {
        try {
            const res = await api.get('/api/v1/chat/');
            setChats(res.data);
            if (res.data.length > 0 && !activeChat) {
                setActiveChat(res.data[0].id);
            }
        } catch (e) {
            // router.push('/auth/login');
        }
    };

    const fetchHistory = async (chatId: number) => {
        const res = await api.get(`/api/v1/chat/${chatId}/history`);
        setMessages(res.data);
    };

    const createNewChat = async () => {
        const title = `New Chat ${chats.length + 1}`;
        const res = await api.post('/api/v1/chat/', { title });
        setChats([res.data, ...chats]);
        setActiveChat(res.data.id);
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!input.trim() || !activeChat) return;

        const tempMsg: Message = { id: Date.now(), role: 'user', content: input };
        setMessages(prev => [...prev, tempMsg]);
        setInput('');
        setLoading(true);

        try {
            // Using fetch for streaming support if needed, or axios basic
            // For simple axios (no stream handling in UI yet):
            /*
            const res = await api.post('/api/v1/chat/send', {
              chat_id: activeChat,
              content: tempMsg.content
            });
            // This waits for full response
            */

            // Proper Streaming Fetch
            const token = localStorage.getItem('token');
            const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/chat/send`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ chat_id: activeChat, content: tempMsg.content })
            });

            if (!response.body) return;

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let aiMsg: Message = { id: Date.now() + 1, role: 'ai', content: '' };
            setMessages(prev => [...prev, aiMsg]);

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                const chunk = decoder.decode(value);
                aiMsg.content += chunk;
                setMessages(prev => prev.map(m => m.id === aiMsg.id ? { ...m, content: aiMsg.content } : m));
                scrollToBottom();
            }

        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex w-full h-[calc(100vh-2rem)] gap-6 p-4 max-w-7xl">
            {/* Sidebar */}
            <div className="w-64 flex flex-col gap-4 glass-panel p-4 h-full">
                <button onClick={createNewChat} className="btn-primary flex items-center justify-center gap-2 w-full">
                    + New Chat
                </button>
                <div className="flex-1 overflow-y-auto space-y-2">
                    {chats.map(chat => (
                        <div
                            key={chat.id}
                            onClick={() => setActiveChat(chat.id)}
                            className={`p-3 rounded-lg cursor-pointer transition-colors ${activeChat === chat.id ? 'bg-blue-600/20 border border-blue-500/50' : 'hover:bg-white/5 border border-transparent'}`}
                        >
                            <div className="font-medium truncate text-sm">{chat.title}</div>
                            <div className="text-xs text-slate-500">{new Date(chat.created_at).toLocaleDateString()}</div>
                        </div>
                    ))}
                </div>
                {/* User Profile / Logout Botton could go here */}
            </div>

            {/* Main Chat Area */}
            <div className="flex-1 glass-panel flex flex-col h-full overflow-hidden">
                {/* Messages */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                    {messages.length === 0 && (
                        <div className="flex flex-col items-center justify-center h-full text-slate-500">
                            <p>Select a chat or start a new conversation.</p>
                        </div>
                    )}
                    {messages.map((msg, idx) => (
                        <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            <div className={`max-w-[80%] p-4 rounded-2xl ${msg.role === 'user'
                                    ? 'bg-blue-600 text-white rounded-br-none'
                                    : 'bg-slate-700/50 text-slate-200 rounded-bl-none border border-white/5'
                                }`}>
                                <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div className="flex justify-start">
                            <div className="bg-slate-700/50 p-4 rounded-2xl rounded-bl-none animate-pulse">
                                Thinking...
                            </div>
                        </div>
                    )}
                    <div ref={messagesEndRef} />
                </div>

                {/* Input */}
                <div className="p-4 bg-slate-900/50 border-t border-white/5">
                    <form onSubmit={sendMessage} className="relative">
                        <input
                            value={input}
                            onChange={e => setInput(e.target.value)}
                            placeholder="Ask something about your documents..."
                            className="w-full bg-slate-800/80 border border-white/10 rounded-xl px-4 py-4 pr-12 focus:ring-2 focus:ring-blue-500 focus:outline-none placeholder:text-slate-500"
                        />
                        <button
                            type="submit"
                            disabled={!input.trim() || loading || !activeChat}
                            className="absolute right-3 top-3 p-1.5 bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                        >
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 12h14M12 5l7 7-7 7" />
                            </svg>
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
}
