import { useState, useRef, useEffect } from "react";
import axiosClient from "../utils/axiosClient";

const getInitialMessages = (problem) => [
    {
        role: 'model',
        parts: [
            {
                text: problem?.title
                    ? `Hi! Ask me anything about "${problem.title}" — hints, approach, time complexity, or debugging your code.`
                    : "Hi! Ask me anything about this problem — hints, approach, complexity, or debugging."
            }
        ]
    }
];

function ChatAi({ problem, code = '', language = 'javascript' }) {
    const [messages, setMessages] = useState(() => getInitialMessages(problem));
    const [input, setInput] = useState('');
    const [isSending, setIsSending] = useState(false);

    const messagesEndRef = useRef(null);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, isSending]);

    const handleFormSubmit = async (e) => {
        e.preventDefault();
        const trimmed = input.trim();
        if (!trimmed || isSending) return;

        const userMessage = { role: 'user', parts: [{ text: trimmed }] };
        const nextMessages = [...messages, userMessage];

        setMessages(nextMessages);
        setInput('');
        setIsSending(true);

        try {
            const response = await axiosClient.post("/ai/chat", {
                messages: nextMessages,
                title: problem?.title,
                description: problem?.description,
                testCases: problem?.visibleTestCases,
                startCode: problem?.startCode,
                code,
                language
            });

            const reply =
                response.data?.message ||
                response.data?.content ||
                (typeof response.data === 'string' ? response.data : '');

            setMessages((prev) => [
                ...prev,
                {
                    role: 'model',
                    parts: [{ text: reply || "Sorry, I didn't receive a valid response." }]
                }
            ]);
        } catch (error) {
            console.error("API Error:", error);
            const errData = error?.response?.data;
            const errorText =
                (typeof errData === 'string' && errData.trim())
                    ? errData
                    : errData?.message || errData?.error || "Error from AI Chatbot";

            setMessages((prev) => [
                ...prev,
                {
                    role: 'model',
                    parts: [{ text: errorText }]
                }
            ]);
        } finally {
            setIsSending(false);
        }
    };

    return (
        <div className="flex flex-col flex-1 min-h-0 border border-base-300 rounded-lg bg-base-100">
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`chat ${msg.role === "user" ? "chat-end" : "chat-start"}`}
                    >
                        <div
                            className={`chat-bubble whitespace-pre-wrap break-words max-w-[85%] ${
                                msg.role === "user"
                                    ? "chat-bubble-primary"
                                    : "bg-base-200 text-base-content"
                            }`}
                        >
                            {msg.parts?.[0]?.text}
                        </div>
                    </div>
                ))}
                {isSending && (
                    <div className="chat chat-start">
                        <div className="chat-bubble bg-base-200 text-base-content">
                            <span className="loading loading-dots loading-sm"></span>
                        </div>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            <form
                onSubmit={handleFormSubmit}
                className="p-3 bg-base-100 border-t border-base-300 shrink-0"
            >
                <div className="flex items-center gap-2">
                    <input
                        placeholder="Ask me anything about this problem..."
                        className="input input-bordered flex-1"
                        disabled={isSending}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                    />
                    <button
                        type="submit"
                        className="btn btn-primary btn-square"
                        disabled={isSending || !input.trim()}
                        aria-label="Send message"
                    >
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            className="w-5 h-5"
                        >
                            <path d="M22 2 11 13" />
                            <path d="m22 2-7 20-4-9-9-4Z" />
                        </svg>
                    </button>
                </div>
            </form>
        </div>
    );
}

export default ChatAi;