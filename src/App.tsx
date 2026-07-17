import React, { useState, useEffect } from 'react';
import { MessageCircle, Sparkles, Pin, Coffee, Heart, Moon, Compass, Github, MessageSquare, Trash2, Edit2, Check, X, Plus, Clock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import AdvisorChat from './components/AdvisorChat';
import StressCanvas from './components/StressCanvas';
import NoteBoard from './components/NoteBoard';
import Soundscape from './components/Soundscape';
import { ChatSession } from './types';

type ActiveTab = 'chat' | 'canvas' | 'board';

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState<string>('');

  const [userId] = useState<string>(() => {
    let id = localStorage.getItem('design_counseling_user_id');
    if (!id) {
      id = `user-${Math.random().toString(36).substring(2, 11)}`;
      localStorage.setItem('design_counseling_user_id', id);
    }
    return id;
  });

  const quotes = [
    "“디자인은 세상의 문제를 해결하는 것이지만, 지금은 지쳐버린 당신의 지친 마음을 먼저 위로해 줄 시간입니다.”",
    "“레이어 이름을 '진짜최종_real최종_끝.psd'로 만들지 않아도, 당신은 이미 완벽에 가기 위한 훌륭한 과정을 밟고 있습니다.”",
    "“훌륭한 디자인은 비워내는 것에서 시작하듯, 가슴속의 무거운 마감 걱정과 크리틱의 상처도 오늘 밤 이곳에 다 비워내 보세요.”"
  ];

  const [currentQuote] = useState(() => quotes[Math.floor(Math.random() * quotes.length)]);

  // Fetch all sessions from the server on mount
  const fetchSessions = async (selectLatest: boolean = true) => {
    try {
      const res = await fetch(`/api/chat/sessions/${userId}`);
      if (!res.ok) throw new Error("상담 내역을 서버에서 가져오지 못했습니다.");
      const data: any[] = await res.json();
      
      const formattedSessions: ChatSession[] = data.map((session) => ({
        ...session,
        messages: session.messages.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }))
      }));

      setSessions(formattedSessions);

      if (formattedSessions.length > 0) {
        if (selectLatest) {
          setCurrentSessionId(formattedSessions[0].id);
        } else if (currentSessionId && !formattedSessions.some(s => s.id === currentSessionId)) {
          setCurrentSessionId(formattedSessions[0].id);
        }
      }
    } catch (err) {
      console.error("Failed to load sessions from server:", err);
    }
  };

  useEffect(() => {
    fetchSessions(true);
  }, [userId]);

  // Start a fresh counseling session
  const handleCreateSession = async () => {
    try {
      const res = await fetch(`/api/chat/sessions/${userId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });

      if (!res.ok) throw new Error("새 세션 생성 실패");
      const newSessionData = await res.json();
      
      const newSession: ChatSession = {
        ...newSessionData,
        messages: newSessionData.messages.map((m: any) => ({
          ...m,
          timestamp: new Date(m.timestamp)
        }))
      };

      setSessions((prev) => [newSession, ...prev]);
      setCurrentSessionId(newSession.id);
    } catch (err) {
      console.error("Failed to create new session:", err);
    }
  };

  // Delete a session
  const handleDeleteSession = async (sessionId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm("이 고민 상담 대화 기록을 완전히 삭제할까요?")) return;

    try {
      const res = await fetch(`/api/chat/sessions/${userId}/${sessionId}`, {
        method: "DELETE"
      });
      if (!res.ok) throw new Error("세션 삭제 실패");

      const updatedSessions = sessions.filter((s) => s.id !== sessionId);
      setSessions(updatedSessions);

      if (currentSessionId === sessionId) {
        if (updatedSessions.length > 0) {
          setCurrentSessionId(updatedSessions[0].id);
        } else {
          fetchSessions(true);
        }
      }
    } catch (err) {
      console.error("Failed to delete session:", err);
    }
  };

  // Start inline editing of session title
  const startEditingTitle = (session: ChatSession, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingSessionId(session.id);
    setEditingTitle(session.title);
  };

  // Save inline title edits
  const saveSessionTitle = async (sessionId: string) => {
    if (!editingTitle.trim()) {
      setEditingSessionId(null);
      return;
    }

    try {
      const res = await fetch(`/api/chat/sessions/${userId}/${sessionId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editingTitle.trim() }),
      });
      if (!res.ok) throw new Error("세션 제목 수정 실패");

      setSessions((prev) =>
        prev.map((s) => (s.id === sessionId ? { ...s, title: editingTitle.trim() } : s))
      );
      setEditingSessionId(null);
    } catch (err) {
      console.error("Failed to save session title:", err);
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] text-[#f2efeb] selection:bg-[#87a9ff] selection:text-[#111113] font-sans flex flex-col justify-between" id="app-root">
      
      {/* Aesthetic Top Navigation Bar */}
      <header className="border-b border-[#f2efeb]/10 bg-[#111113]/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded bg-transparent border border-[#f2efeb]/20 flex items-center justify-center text-[#87a9ff] text-sm shadow-none font-semibold font-mono">
              🎨
            </span>
            <div>
              <span className="font-sans font-semibold text-[#f2efeb] text-sm block">선배와 함께하는 상담실</span>
              <span className="text-[10px] text-[#f2efeb]/40 block font-mono">LATE-NIGHT STUDIO COMPANION</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-mono text-[#f2efeb]/50 bg-white/[0.02] border border-[#f2efeb]/10 px-3 py-1 rounded">
              <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping" />
              <span>STUDIO TIME: 03:00 AM FEELING</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex-1 w-full flex flex-col">
        
        {/* Soothing Quote Banner */}
        <div className="bg-white/[0.02] border border-[#f2efeb]/10 p-4 rounded mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative overflow-hidden">
          <div className="flex items-center gap-3 relative z-10">
            <span className="text-xl flex-shrink-0">☕</span>
            <div>
              <p className="text-xs text-[#f2efeb]/80 font-sans italic leading-relaxed font-medium">
                {currentQuote}
              </p>
              <p className="text-[10px] text-[#87a9ff] font-mono mt-0.5">— 이선배 드림</p>
            </div>
          </div>
        </div>

        {/* 3-Column Studio Layout Grid */}
        <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr_320px] lg:grid-cols-[220px_1fr_300px] gap-6 items-start flex-1">
          
          {/* 1. Left Nav & History Sidebar */}
          <aside className="space-y-5 bg-[#111113]/30 border border-[#f2efeb]/10 rounded-xl p-4 flex flex-col h-auto" id="app-sidebar">
            {/* Label */}
            <div>
              <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-2.5">Navigation</span>
              <nav className="flex flex-col gap-1">
                <button
                  onClick={() => setActiveTab('chat')}
                  className={`w-full py-2 px-3 rounded text-left text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'chat'
                      ? 'bg-white/[0.04] border border-[#87a9ff] text-[#f2efeb]'
                      : 'bg-transparent border border-transparent text-[#f2efeb]/60 hover:bg-white/[0.02] hover:text-[#f2efeb]'
                  }`}
                >
                  <MessageCircle size={13} />
                  <span>선배와 함께하는 상담실</span>
                </button>

                <button
                  onClick={() => setActiveTab('canvas')}
                  className={`w-full py-2 px-3 rounded text-left text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'canvas'
                      ? 'bg-white/[0.04] border border-[#87a9ff] text-[#f2efeb]'
                      : 'bg-transparent border border-transparent text-[#f2efeb]/60 hover:bg-white/[0.02] hover:text-[#f2efeb]'
                  }`}
                >
                  <Sparkles size={13} />
                  <span>스트레스 리셋 캔버스</span>
                </button>

                <button
                  onClick={() => setActiveTab('board')}
                  className={`w-full py-2 px-3 rounded text-left text-xs font-medium transition-all cursor-pointer flex items-center gap-2 ${
                    activeTab === 'board'
                      ? 'bg-white/[0.04] border border-[#87a9ff] text-[#f2efeb]'
                      : 'bg-transparent border border-transparent text-[#f2efeb]/60 hover:bg-white/[0.02] hover:text-[#f2efeb]'
                  }`}
                >
                  <Pin size={13} />
                  <span>익명 위로 대자보</span>
                </button>
              </nav>
            </div>

            {/* Chat Sessions List (only visible when chat tab is active) */}
            {activeTab === 'chat' && (
              <div className="pt-4 border-t border-[#f2efeb]/10 flex flex-col gap-2">
                <span className="text-[9px] font-mono text-[#f2efeb]/40 block uppercase tracking-widest mb-1">Recent Sessions</span>
                
                {/* Create Session trigger inside Nav sidebar */}
                <button
                  onClick={handleCreateSession}
                  className="w-full py-1.5 px-2 bg-[#87a9ff]/10 hover:bg-[#87a9ff]/20 text-[#87a9ff] rounded text-[10px] font-mono uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer transition-all border border-[#87a9ff]/20"
                >
                  <Plus size={10} />
                  <span>New Session</span>
                </button>

                <div className="space-y-1 overflow-y-auto max-h-[220px] pr-1">
                  {sessions.length === 0 ? (
                    <span className="text-[10px] font-mono text-[#f2efeb]/30 block text-center py-2">No history</span>
                  ) : (
                    sessions.map((session) => {
                      const isActive = session.id === currentSessionId;
                      const isEditing = session.id === editingSessionId;

                      return (
                        <div
                          key={session.id}
                          onClick={() => setCurrentSessionId(session.id)}
                          className={`group relative flex items-center justify-between p-2 rounded text-[11px] font-sans transition-all cursor-pointer border ${
                            isActive
                              ? 'bg-white/[0.04] border-[#87a9ff] text-[#f2efeb]'
                              : 'bg-transparent border-transparent text-[#f2efeb]/60 hover:bg-white/[0.02] hover:text-[#f2efeb]'
                          }`}
                        >
                          <div className="flex items-center gap-2 w-full mr-12 overflow-hidden">
                            <MessageSquare size={11} className={isActive ? "text-[#87a9ff]" : "text-[#f2efeb]/40"} />
                            
                            {isEditing ? (
                              <input
                                type="text"
                                value={editingTitle}
                                onChange={(e) => setEditingTitle(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') saveSessionTitle(session.id);
                                  if (e.key === 'Escape') setEditingSessionId(null);
                                }}
                                onClick={(e) => e.stopPropagation()}
                                autoFocus
                                className="bg-[#111113] text-[#f2efeb] px-1 py-0.5 rounded text-[11px] w-full border border-[#f2efeb]/10 focus:outline-none"
                              />
                            ) : (
                              <span className="truncate block">
                                {session.title}
                              </span>
                            )}
                          </div>

                          {/* Quick Actions */}
                          <div className="absolute right-1 flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                            {isEditing ? (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  saveSessionTitle(session.id);
                                }}
                                className="p-0.5 hover:bg-white/5 rounded text-emerald-400"
                              >
                                <Check size={10} />
                              </button>
                            ) : (
                              <>
                                <button
                                  onClick={(e) => startEditingTitle(session, e)}
                                  className="p-0.5 hover:bg-white/5 rounded text-[#f2efeb]/60 hover:text-[#f2efeb]"
                                >
                                  <Edit2 size={10} />
                                </button>
                                <button
                                  onClick={(e) => handleDeleteSession(session.id, e)}
                                  className="p-0.5 hover:bg-white/5 rounded text-[#f2efeb]/60 hover:text-rose-400"
                                >
                                  <Trash2 size={10} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* 2. Center Active Workspace Tab */}
          <section className="flex flex-col h-full min-h-[460px]">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.15 }}
                className="h-full"
              >
                {activeTab === 'chat' && (
                  <AdvisorChat 
                    sessions={sessions}
                    setSessions={setSessions}
                    currentSessionId={currentSessionId}
                    setCurrentSessionId={setCurrentSessionId}
                    userId={userId}
                    handleCreateSession={handleCreateSession}
                  />
                )}
                {activeTab === 'canvas' && <StressCanvas />}
                {activeTab === 'board' && <NoteBoard />}
              </motion.div>
            </AnimatePresence>
          </section>

          {/* 3. Right Sidebar Soundscape Radio */}
          <aside className="h-full" id="soundscape-sidebar">
            <Soundscape />
          </aside>

        </div>
      </main>

      {/* Comfort Footer */}
      <footer className="border-t border-[#f2efeb]/10 bg-[#111113] py-4 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center flex flex-col items-center gap-1.5">
          <p className="text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-widest">
            © 2026 LATE-NIGHT STUDIO COMPANION. NIGHT WORKERS SECURE BASE.
          </p>
          <div className="flex items-center gap-1.5 text-[9px] text-[#f2efeb]/40 font-sans">
            <span>Made with</span>
            <Heart size={8} fill="currentColor" className="text-[#87a9ff] animate-pulse" />
            <span>for tired creative minds</span>
          </div>
        </div>
      </footer>

    </div>
  );
}
