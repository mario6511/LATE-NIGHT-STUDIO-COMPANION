import React, { useState, useEffect, useRef } from 'react';
import { Send, Trash2, RefreshCw, MessageSquare, Plus, Edit2, Check, X, Menu, Calendar, Sparkles, Heart, HelpCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ChatMessage, ChatPart, ChatSession } from '../types';

const QUICK_QUESTIONS = [
  {
    tag: "크리틱 붕괴",
    text: "크리틱에서 디자인 난도질당하고 멘탈 터졌어요... ㅠㅠ 피드백 극복하는 법 있을까요?",
    emoji: "😢"
  },
  {
    tag: "일러 파일 날림",
    text: "과제 마감 3시간 전인데, 일러스트레이터가 갑자기 꺼지며 세이브가 통째로 날아갔어요... 미쳐버릴 것 같아요.",
    emoji: "🔥"
  },
  {
    tag: "재능 의심",
    text: "동기들은 손도 빠르고 천재 같은데, 전 아이디어도 안 나오고 디자인 재능이 1도 없는 것 같아요.",
    emoji: "🫠"
  },
  {
    tag: "마감 피로",
    text: "사흘 밤새워 레이아웃 조정했더니 목도 안 움직이고 눈앞이 침침해요... 마인드 컨트롤 어떻게 하죠?",
    emoji: "☕"
  }
];

interface AdvisorChatProps {
  sessions: ChatSession[];
  setSessions: React.Dispatch<React.SetStateAction<ChatSession[]>>;
  currentSessionId: string | null;
  setCurrentSessionId: (id: string | null) => void;
  userId: string;
  handleCreateSession: () => void;
}

export default function AdvisorChat({
  sessions,
  setSessions,
  currentSessionId,
  setCurrentSessionId,
  userId,
  handleCreateSession,
}: AdvisorChatProps) {
  const [inputText, setInputText] = useState<string>('');
  const [isTyping, setIsTyping] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const threadEndRef = useRef<HTMLDivElement | null>(null);

  // Scroll to bottom on message updates
  const activeSession = sessions.find((s) => s.id === currentSessionId);
  const messages = activeSession ? activeSession.messages : [];

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping]);

  // Helper to sync updated messages of the active session to the backend
  const updateSessionMessages = async (sessionId: string, updatedMessages: ChatMessage[]) => {
    try {
      const res = await fetch(`/api/chat/sessions/${userId}/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: updatedMessages }),
      });
      if (!res.ok) throw new Error("서버 대화 동기화 실패");
      
      // Update local state smoothly
      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, messages: updatedMessages, updatedAt: new Date().toISOString() } : s))
      );
    } catch (err) {
      console.error("Failed to sync session messages with server:", err);
    }
  };

  // Send counseling message
  const handleSendMessage = async (textToSend: string) => {
    if (!textToSend.trim() || isTyping || !currentSessionId) return;

    setErrorMessage(null);
    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-user`,
      role: 'user',
      parts: [{ text: textToSend.trim() }],
      timestamp: new Date()
    };

    const newHistory = [...messages, userMessage];
    
    // Smoothly update local state first
    setSessions((prev) =>
      prev.map((s) => (s.id === currentSessionId ? { ...s, messages: newHistory } : s))
    );
    setInputText('');
    setIsTyping(true);

    // Smart auto-renaming for default session titles
    const currentSession = sessions.find((s) => s.id === currentSessionId);
    let shouldRename = false;
    let newAutoTitle = '';
    
    if (currentSession && 
        (currentSession.title.startsWith("기본 상담 세션") || 
         currentSession.title.startsWith("상담 세션 #") || 
         currentSession.title === "새로운 상담 세션")) {
      shouldRename = true;
      // Truncate first message to make a beautiful, contextual title
      newAutoTitle = textToSend.length > 14 
        ? textToSend.trim().substring(0, 14) + "..." 
        : textToSend.trim();
    }

    try {
      // Direct update to server database with new user message
      await updateSessionMessages(currentSessionId, newHistory);

      // Trigger automatic renaming on the server if needed
      if (shouldRename && newAutoTitle) {
        await fetch(`/api/chat/sessions/${userId}/${currentSessionId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: newAutoTitle }),
        });
        setSessions((prev) =>
          prev.map((s) => (s.id === currentSessionId ? { ...s, title: newAutoTitle } : s))
        );
      }

      // Call Gemini counselor endpoint
      const formattedHistoryForAPI = newHistory.map((m) => ({
        role: m.role,
        parts: [{ text: m.parts[0].text }]
      }));

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ history: formattedHistoryForAPI }),
      });

      if (!res.ok) {
        throw new Error("상담 서버로부터 답변을 받지 못했어요.");
      }

      const data = await res.json();
      if (data.error) {
        throw new Error(data.error);
      }

      const modelMessage: ChatMessage = {
        id: `msg-${Date.now()}-model`,
        role: 'model',
        parts: [{ text: data.text }],
        timestamp: new Date()
      };

      const finalHistory = [...newHistory, modelMessage];
      await updateSessionMessages(currentSessionId, finalHistory);

    } catch (err: any) {
      console.error(err);
      setErrorMessage(err.message || "고민 상담소와의 연결이 불안정합니다. 다시 시도해 주세요.");
      
      const fallbackMsg: ChatMessage = {
        id: `msg-${Date.now()}-fallback`,
        role: 'model',
        parts: [{ text: "아이고 미안해... ㅠㅠ 작업실 네트워크 상태가 안 좋아서 답장을 중간에 놓쳤네. 하지만 네가 밤샘하고 많이 힘들어하는 거 이 선배가 너무 잘 알고 있어. 이선배가 항상 네 옆에서 토닥이고 있다는 거 기억해줘! 다시 한번 말해줄 수 있어? ☕" }],
        timestamp: new Date()
      };
      
      const finalHistoryWithFallback = [...newHistory, fallbackMsg];
      await updateSessionMessages(currentSessionId, finalHistoryWithFallback);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="bg-[#111113]/40 border border-[#f2efeb]/10 rounded-xl p-5 flex flex-col justify-between h-full relative" id="counseling-chat-container">
      
      {/* Header bar */}
      <div className="flex items-center justify-between pb-3.5 border-b border-[#f2efeb]/10 mb-4">
        <div className="flex items-center gap-3">
          <div className="relative">
            <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-amber-500/20 to-amber-500/40 border border-amber-500/30 flex items-center justify-center text-base shadow-none">
              👨‍🎨
            </span>
            <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-[#111113] rounded-full" />
          </div>
          <div>
            <h2 className="font-sans font-semibold text-[#f2efeb] text-sm flex items-center gap-2 flex-wrap">
              선배와 함께하는 상담실
              <span className="text-[9px] bg-[#87a9ff]/10 text-[#87a9ff] border border-[#87a9ff]/20 px-2 py-0.5 rounded font-mono uppercase">
                {activeSession ? activeSession.title : "ACTIVE"}
              </span>
            </h2>
            <p className="text-[11px] text-[#f2efeb]/50 font-sans">마음 치유 & 디자인 조언 실시간 상담 센터</p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span className="hidden sm:inline-block text-[9px] font-mono text-[#87a9ff] bg-[#87a9ff]/5 border border-[#87a9ff]/20 px-2 py-0.5 rounded">
            SECURE SYNC
          </span>
        </div>
      </div>

      {/* Message Viewport */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 mb-4 max-h-[380px] min-h-[300px]">
        {messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div
              key={msg.id}
              className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
            >
              {/* Lee's avatar */}
              {!isUser && (
                <span className="w-7 h-7 rounded-full bg-[#f2efeb]/5 border border-[#f2efeb]/10 flex items-center justify-center text-xs flex-shrink-0">
                  ☕
                </span>
              )}

              <div className={`max-w-[85%] sm:max-w-[75%] rounded p-3 text-xs font-sans leading-relaxed ${
                isUser 
                  ? 'bg-[#87a9ff]/10 border border-[#87a9ff]/20 text-[#f2efeb] rounded-tr-none' 
                  : 'bg-white/[0.02] border border-[#f2efeb]/5 text-[#f2efeb]/90 rounded-tl-none whitespace-pre-wrap'
              }`}>
                {msg.parts[0].text}
                <div className="text-[8px] font-mono mt-2 text-right text-[#f2efeb]/30">
                  {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
            </div>
          );
        })}

        {/* Typing bubble */}
        {isTyping && (
          <div className="flex gap-3 justify-start">
            <span className="w-7 h-7 rounded-full bg-[#f2efeb]/5 border border-[#f2efeb]/10 flex items-center justify-center text-xs flex-shrink-0 animate-bounce">
              ☕
            </span>
            <div className="bg-white/[0.02] border border-[#f2efeb]/5 rounded rounded-tl-none p-3">
              <div className="flex gap-1 items-center justify-center h-3 py-1 px-1">
                <span className="w-1 h-1 bg-[#87a9ff] rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                <span className="w-1 h-1 bg-[#87a9ff] rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                <span className="w-1 h-1 bg-[#87a9ff] rounded-full animate-bounce" style={{ animationDelay: '0.3s' }} />
              </div>
            </div>
          </div>
        )}

        <div ref={threadEndRef} />
      </div>

      {/* Quick select questions banner (only when chat has just started) */}
      {messages.length <= 1 && (
        <div className="mb-4 bg-white/[0.02] p-3 rounded border border-[#f2efeb]/10">
          <span className="text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider block mb-2.5">클릭해서 편하게 물어보기</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {QUICK_QUESTIONS.map((qq) => (
              <button
                key={qq.tag}
                onClick={() => handleSendMessage(qq.text)}
                disabled={isTyping}
                className="p-2.5 text-left bg-[#111113] hover:bg-white/[0.01] border border-[#f2efeb]/10 hover:border-[#87a9ff]/20 rounded transition-all cursor-pointer flex flex-col justify-between h-16"
              >
                <div className="flex justify-between items-center mb-1">
                  <span className="text-[9px] font-mono text-[#87a9ff] bg-[#87a9ff]/10 px-1.5 py-0.5 rounded border border-[#87a9ff]/10 uppercase tracking-wide">{qq.tag}</span>
                  <span className="text-xs">{qq.emoji}</span>
                </div>
                <p className="text-[10px] font-sans text-[#f2efeb]/60 line-clamp-2 leading-relaxed">
                  {qq.text}
                </p>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Message Input form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendMessage(inputText);
        }}
        className="flex gap-2 border-t border-[#f2efeb]/10 pt-4"
      >
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={isTyping}
          placeholder={isTyping ? "선배가 답장을 쓰고 있어요..." : "선배에게 털어놓을 고민을 입력해보세요..."}
          className="flex-1 px-3 py-2.5 bg-[#111113] border border-[#f2efeb]/10 rounded focus:outline-none focus:border-[#87a9ff]/40 font-sans text-xs disabled:opacity-50 text-[#f2efeb]"
        />
        <button
          type="submit"
          disabled={!inputText.trim() || isTyping}
          className="px-4 bg-[#87a9ff] text-[#111113] hover:bg-[#87a9ff]/90 rounded flex items-center justify-center transition-all disabled:opacity-40 cursor-pointer font-mono font-bold text-xs"
        >
          SEND
        </button>
      </form>
    </div>
  );
}
