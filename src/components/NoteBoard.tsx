import React, { useState, useEffect } from 'react';
import { Heart, Plus, Send, X, HelpCircle, Tag } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DistressNote } from '../types';

const PRE_SEEDED_NOTES: DistressNote[] = [
  {
    id: 'seed-1',
    content: "오늘 교수님이 '심플하면서도 화려하게' 해오라는데... 마음속으로 일러스트레이터 크래시 시뮬레이션 돌렸어요 ㅠㅠ 동기들아 다들 살아있지?",
    author: "시디과 22학번 밤샘러",
    category: "critic",
    emoji: "🎨",
    date: "방금 전",
    likes: 42,
  },
  {
    id: 'seed-2',
    content: "3D MAX 렌더링 18시간 동안 돌렸는데 98%에서 튕겼습니다. 실성해서 빈 화면 보고 웃다가 창밖 보는데 새벽 공기가 참 맑네요... 하하하",
    author: "산디과 불타는렌더",
    category: "all-nighter",
    emoji: "💻",
    date: "1시간 전",
    likes: 56,
  },
  {
    id: 'seed-3',
    content: "지금 졸작 준비하면서 '내가 이 분야에 정말 재능이 없나?' 매일 자책하는 후배님들 잘 들으세요! 선배도 졸작 제출 전날까지 울면서 밤샜는데, 지금 디자인 에이전시 팀장으로 아주 잘 먹고 잘삽니다! 그 우울감은 일시적인 렉일 뿐이니까 힘내!!",
    author: "인하우스 7년차 대선배",
    category: "imposter",
    emoji: "🌟",
    date: "3시간 전",
    likes: 88,
  },
  {
    id: 'seed-4',
    content: "패키지 가구 목업 폼보드 자르다가 또 검지손가락 슬라이스... 피 냄새인지 우드락 본드 냄새인지 구분 안 가네요. 칼질 다들 조심!",
    author: "공간디자인 밤샘요정",
    category: "all-nighter",
    emoji: "📐",
    date: "5시간 전",
    likes: 19,
  },
  {
    id: 'seed-5',
    content: "아이디어 썸네일 스케치 100장 해가도 결국 교수님은 처음에 대충 끄적인 1번 시안 고르심 ㅋㅋㅋ 이거 디자인계 10대 미스터리 중 하나 맞죠?",
    author: "영상디자인 21학번",
    category: "critic",
    emoji: "✏️",
    date: "어제",
    likes: 31,
  }
];

const CATEGORY_MAP = {
  all: { label: "전체", color: "bg-transparent text-[#f2efeb]/60 border-[#f2efeb]/10" },
  critic: { label: "크리틱 피드백", color: "bg-red-500/10 text-red-400 border-red-500/20" },
  'all-nighter': { label: "밤샘 & 마감", color: "bg-amber-500/10 text-amber-400 border-amber-500/20" },
  imposter: { label: "재능 & 불안", color: "bg-purple-500/10 text-purple-400 border-purple-500/20" },
  general: { label: "일상 위로", color: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" }
};

const NOTE_COLORS = [
  'bg-[#18181c] border-white/5 text-[#f2efeb]', // dark carbon
  'bg-[#1e1e24] border-white/5 text-[#f2efeb]', // slate ink
  'bg-[#19191e] border-white/5 text-[#f2efeb]', // twilight violet
  'bg-[#15171c] border-white/5 text-[#f2efeb]', // deep spruce
  'bg-[#1b1c1e] border-white/5 text-[#f2efeb]', // warm charcoal
];

export default function NoteBoard() {
  const [notes, setNotes] = useState<DistressNote[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  
  // Form States
  const [content, setContent] = useState<string>('');
  const [author, setAuthor] = useState<string>('');
  const [category, setCategory] = useState<'critic' | 'all-nighter' | 'imposter' | 'general'>('general');
  const [emoji, setEmoji] = useState<string>('🎨');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [customTagInput, setCustomTagInput] = useState<string>('');
  
  const emojis = ['🎨', '💻', '📐', '✏️', '☕', '😭', '🔥', '🌟', '🫠', '🛌'];
  const PREDEFINED_TAGS = ['#rant', '#goal', '#gratitude', '#advice', '#anxiety', '#daily'];

  const handleTogglePredefinedTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      setSelectedTags(selectedTags.filter(t => t !== tag));
    } else {
      setSelectedTags([...selectedTags, tag]);
    }
  };

  const handleAddCustomTag = () => {
    let tag = customTagInput.trim();
    if (!tag) return;
    if (!tag.startsWith('#')) {
      tag = '#' + tag;
    }
    if (tag.length > 20) {
      tag = tag.substring(0, 20);
    }
    if (!selectedTags.includes(tag)) {
      setSelectedTags([...selectedTags, tag]);
    }
    setCustomTagInput('');
  };

  // Load notes from backend on mount
  useEffect(() => {
    const fetchNotes = async () => {
      try {
        const res = await fetch("/api/notes");
        if (!res.ok) throw new Error("서버로부터 대자보를 불러오는데 실패했습니다.");
        const data = await res.json();
        setNotes(data);
      } catch (err) {
        console.error("Backend fetch error, falling back to local storage:", err);
        const saved = localStorage.getItem('design_counseling_notes');
        if (saved) {
          try {
            setNotes(JSON.parse(saved));
          } catch (e) {
            setNotes(PRE_SEEDED_NOTES);
          }
        } else {
          setNotes(PRE_SEEDED_NOTES);
        }
      }
    };
    fetchNotes();
  }, []);

  const handleLike = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    
    // Optimistic update
    const previousNotes = [...notes];
    setNotes(notes.map((note) => {
      if (note.id === id) {
        return { ...note, likes: note.likes + 1 };
      }
      return note;
    }));

    try {
      const res = await fetch(`/api/notes/${id}/like`, {
        method: "POST"
      });
      if (!res.ok) throw new Error("좋아요 반영에 실패했습니다.");
      const updatedNote = await res.json();
      
      // Update with server returned note to ensure accuracy
      setNotes((prevNotes) =>
        prevNotes.map((n) => (n.id === id ? updatedNote : n))
      );
    } catch (err) {
      console.error("Failed to register like on server:", err);
      // Revert if failed
      setNotes(previousNotes);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;

    const notePayload = {
      content: content.trim(),
      author: author.trim() || "익명의 예비 디자이너",
      category,
      emoji,
      tags: selectedTags,
    };

    try {
      const res = await fetch("/api/notes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(notePayload),
      });

      if (!res.ok) throw new Error("서버에 고민글을 게시하지 못했습니다.");
      const createdNote = await res.json();
      
      // Add the new note returned from server to local state
      setNotes((prevNotes) => [createdNote, ...prevNotes]);

      // Reset Form & Close
      setContent('');
      setAuthor('');
      setCategory('general');
      setEmoji('🎨');
      setSelectedTags([]);
      setCustomTagInput('');
      setShowAddModal(false);
    } catch (err) {
      console.error("Failed to publish note to server:", err);
      alert("고민을 서버에 전송하는 도중 문제가 발생했습니다. 다시 시도해 주세요.");
    }
  };

  const filteredNotesByCat = filter === 'all' 
    ? notes 
    : notes.filter(n => n.category === filter);

  const filteredNotes = selectedTag
    ? filteredNotesByCat.filter(n => n.tags && n.tags.includes(selectedTag))
    : filteredNotesByCat;

  // Extract all unique tags present in any of the current notes to display as filter pills
  const allUniqueTags = Array.from(
    new Set(notes.flatMap((note) => note.tags || []))
  );

  return (
    <div className="bg-[#111113]/40 border border-[#f2efeb]/10 rounded-xl p-5 flex flex-col h-full" id="noteboard-container">
      {/* Header section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4 pb-3 border-b border-[#f2efeb]/10">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-[#87a9ff] text-base">📌</span>
            <h2 className="font-sans font-semibold text-[#f2efeb] text-sm">위로의 한마디 대자보</h2>
          </div>
          <p className="text-[11px] text-[#f2efeb]/60 font-sans mt-0.5">
            지친 동기들의 고충을 공유하고 따뜻한 격려를 남기는 익명 공간입니다.
          </p>
        </div>

        {/* Add Note Button */}
        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-1.5 px-3 py-1.5 bg-[#87a9ff] text-[#111113] hover:bg-[#87a9ff]/90 rounded text-xs font-mono font-bold transition-all shadow-sm cursor-pointer"
        >
          <Plus size={12} />
          <span>WRITE NOTE</span>
        </button>
      </div>

      {/* Category filters */}
      <div className="flex flex-wrap gap-1.5 mb-2.5">
        {Object.entries(CATEGORY_MAP).map(([key, value]) => (
          <button
            key={key}
            onClick={() => setFilter(key)}
            className={`px-3 py-1 rounded text-[10px] font-mono uppercase tracking-wider border transition-all cursor-pointer ${
              filter === key
                ? 'bg-[#87a9ff] text-[#111113] border-[#87a9ff] font-bold'
                : 'bg-transparent border-[#f2efeb]/10 text-[#f2efeb]/60 hover:bg-white/[0.02]'
            }`}
          >
            {value.label}
          </button>
        ))}
      </div>

      {/* Tag filters */}
      {allUniqueTags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 mb-4 pb-3 border-b border-[#f2efeb]/10 text-xs">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[#f2efeb]/30 mr-1 flex items-center gap-1">
            <Tag size={8} /> TAGS:
          </span>
          <button
            onClick={() => setSelectedTag(null)}
            className={`px-2 py-0.5 rounded text-[9px] font-mono border transition-all cursor-pointer ${
              selectedTag === null
                ? 'bg-[#87a9ff]/20 border-[#87a9ff]/30 text-[#87a9ff] font-bold'
                : 'bg-transparent border-[#f2efeb]/10 text-[#f2efeb]/50 hover:bg-white/[0.01]'
            }`}
          >
            #ALL
          </button>
          {allUniqueTags.map((tag) => (
            <button
              key={tag}
              onClick={() => setSelectedTag(selectedTag === tag ? null : tag)}
              className={`px-2 py-0.5 rounded text-[9px] font-mono border transition-all cursor-pointer ${
                selectedTag === tag
                  ? 'bg-[#87a9ff]/20 border-[#87a9ff]/30 text-[#87a9ff] font-bold'
                  : 'bg-transparent border-[#f2efeb]/10 text-[#f2efeb]/50 hover:bg-white/[0.01]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      )}

      {/* Post-it notes grid */}
      <div className="flex-1 overflow-y-auto pr-1 space-y-4 max-h-[480px]">
        {filteredNotes.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-[#f2efeb]/30">
            <span className="text-xl mb-1.5">🍃</span>
            <p className="text-[10px] font-mono uppercase tracking-widest">NO NOTES PUBLISHED</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredNotes.map((note, idx) => {
              // Cycle through post-it colors based on index or category
              const colorClass = NOTE_COLORS[idx % NOTE_COLORS.length];
              const categoryDetails = CATEGORY_MAP[note.category];

              return (
                <motion.div
                  key={note.id}
                  layout
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  className={`p-4 rounded border ${colorClass} flex flex-col justify-between transition-all hover:scale-[1.01] relative overflow-hidden`}
                >
                  {/* Category Pin */}
                  <div className="flex items-center justify-between mb-3">
                    <span className={`text-[9px] px-1.5 py-0.5 rounded font-sans border font-medium ${categoryDetails?.color}`}>
                      {categoryDetails?.label}
                    </span>
                    <span className="text-[10px] font-mono text-[#f2efeb]/30">#{idx + 1}</span>
                  </div>

                  {/* Post-it content */}
                  <div className="flex-1 mb-3">
                    <p className="text-[#f2efeb]/80 font-sans text-xs leading-relaxed font-normal whitespace-pre-line">
                      {note.content}
                    </p>
                  </div>

                  {/* Note Tags */}
                  {note.tags && note.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-3.5 z-10">
                      {note.tags.map((tag) => (
                        <span
                          key={tag}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTag(selectedTag === tag ? null : tag);
                          }}
                          className={`text-[9px] font-mono px-1.5 py-0.5 rounded border transition-all cursor-pointer ${
                            selectedTag === tag
                              ? 'bg-[#87a9ff]/20 border-[#87a9ff]/30 text-[#87a9ff] font-bold'
                              : 'bg-white/[0.02] border-[#f2efeb]/10 text-[#f2efeb]/50 hover:border-[#87a9ff]/30 hover:text-[#87a9ff]'
                          }`}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Foot panel with author / like button */}
                  <div className="flex items-center justify-between border-t border-[#f2efeb]/10 pt-2.5">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span className="text-base flex-shrink-0">{note.emoji}</span>
                      <div className="flex flex-col min-w-0">
                        <span className="text-[10px] font-sans font-medium text-[#f2efeb]/70 truncate">{note.author}</span>
                        <span className="text-[8px] font-mono text-[#f2efeb]/40">{note.date}</span>
                      </div>
                    </div>

                    {/* Hugs/Like counter */}
                    <button
                      onClick={(e) => handleLike(note.id, e)}
                      className="flex items-center gap-1 px-2 py-0.5 bg-white/[0.03] hover:bg-rose-500/10 border border-[#f2efeb]/10 rounded text-rose-400 text-[10px] font-mono transition-all hover:border-rose-500/30 cursor-pointer"
                    >
                      <Heart size={10} fill="currentColor" />
                      <span>{note.likes}</span>
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add note Modal */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111113]/80 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[#1a1a1d] border border-[#f2efeb]/10 max-w-md w-full p-6 shadow-xl relative overflow-hidden rounded-xl text-[#f2efeb]"
            >
              {/* Close Button */}
              <button
                onClick={() => setShowAddModal(false)}
                className="absolute top-4 right-4 text-[#f2efeb]/40 hover:text-[#f2efeb] transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>

              <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#f2efeb]/10">
                <span className="text-base">📝</span>
                <h3 className="font-sans font-semibold text-sm">고민 한마디 남기기</h3>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Content input */}
                <div>
                  <label className="block text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider mb-1.5">
                    고민 내용 (솔직하고 따뜻하게 털어놓으세요)
                  </label>
                  <textarea
                    required
                    maxLength={200}
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    placeholder="밤샘 과제, 교수님 크리틱, 진로 고민 등... 힘든 일이나 작은 하소연을 편하게 적어주세요. (최대 200자)"
                    className="w-full h-28 p-3 text-xs bg-[#111113] border border-[#f2efeb]/10 text-[#f2efeb] rounded focus:outline-none focus:border-[#87a9ff]/40 font-sans resize-none"
                  />
                  <div className="text-right text-[9px] font-mono text-[#f2efeb]/40 mt-1">
                    {content.length}/200자
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Alias input */}
                  <div>
                    <label className="block text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider mb-1.5">
                      익명 닉네임 (소속 학번)
                    </label>
                    <input
                      type="text"
                      maxLength={15}
                      value={author}
                      onChange={(e) => setAuthor(e.target.value)}
                      placeholder="예: 시디과 22학번"
                      className="w-full p-2 bg-[#111113] border border-[#f2efeb]/10 text-[#f2efeb] rounded text-xs focus:outline-none focus:border-[#87a9ff]/40 font-sans"
                    />
                  </div>

                  {/* Category select */}
                  <div>
                    <label className="block text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider mb-1.5">
                      고민 카테고리
                    </label>
                    <select
                      value={category}
                      onChange={(e: any) => setCategory(e.target.value)}
                      className="w-full p-2 bg-[#111113] border border-[#f2efeb]/10 text-[#f2efeb] rounded text-xs focus:outline-none focus:border-[#87a9ff]/40 font-sans cursor-pointer"
                    >
                      <option value="critic">크리틱 피드백</option>
                      <option value="all-nighter">밤샘 & 마감</option>
                      <option value="imposter">재능 & 불안</option>
                      <option value="general">일상 위로</option>
                    </select>
                  </div>
                </div>

                {/* Emoji Select */}
                <div>
                  <label className="block text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider mb-1.5">
                    내 마음 이모지
                  </label>
                  <div className="grid grid-cols-5 gap-1.5">
                    {emojis.map((em) => (
                      <button
                        key={em}
                        type="button"
                        onClick={() => setEmoji(em)}
                        className={`py-1.5 flex items-center justify-center text-sm rounded border transition-all cursor-pointer ${
                          emoji === em
                            ? 'bg-[#87a9ff]/10 border-[#87a9ff] text-[#87a9ff] font-bold'
                            : 'bg-[#111113] border-[#f2efeb]/10 hover:bg-white/[0.02]'
                        }`}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tag Selection */}
                <div className="space-y-2">
                  <label className="block text-[10px] font-mono text-[#f2efeb]/40 uppercase tracking-wider">
                    태그 추가 (#rant, #goal, #gratitude 등)
                  </label>

                  {/* Active chosen tags */}
                  {selectedTags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedTags.map((tag) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 text-[10px] font-mono bg-[#87a9ff]/10 border border-[#87a9ff]/20 text-[#87a9ff] px-2 py-0.5 rounded"
                        >
                          <span>{tag}</span>
                          <button
                            type="button"
                            onClick={() => setSelectedTags(selectedTags.filter(t => t !== tag))}
                            className="text-[#87a9ff] hover:text-[#87a9ff]/80 transition-colors cursor-pointer"
                          >
                            <X size={10} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Predefined Tag quick toggles */}
                  <div className="flex flex-wrap gap-1">
                    {PREDEFINED_TAGS.map((tag) => {
                      const isSelected = selectedTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleTogglePredefinedTag(tag)}
                          className={`px-2 py-0.5 rounded text-[10px] font-mono border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#87a9ff] text-[#111113] border-[#87a9ff] font-bold'
                              : 'bg-[#111113] border-[#f2efeb]/10 text-[#f2efeb]/50 hover:bg-white/[0.02]'
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>

                  {/* Custom tag typing */}
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="직접 태그 입력 (예: #jelly)"
                      value={customTagInput}
                      onChange={(e) => setCustomTagInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddCustomTag();
                        }
                      }}
                      className="flex-1 p-2 bg-[#111113] border border-[#f2efeb]/10 text-[#f2efeb] rounded text-xs focus:outline-none focus:border-[#87a9ff]/40 font-sans"
                    />
                    <button
                      type="button"
                      onClick={handleAddCustomTag}
                      className="px-3 bg-white/[0.03] hover:bg-[#87a9ff]/10 border border-[#f2efeb]/10 hover:border-[#87a9ff]/20 text-[#87a9ff] text-xs font-mono rounded cursor-pointer transition-all"
                    >
                      ADD
                    </button>
                  </div>
                </div>

                {/* Submit button */}
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#87a9ff] text-[#111113] hover:bg-[#87a9ff]/90 font-mono text-xs uppercase tracking-widest font-bold rounded cursor-pointer mt-2"
                >
                  <Send size={12} />
                  <span>PUBLISH NOTE</span>
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
