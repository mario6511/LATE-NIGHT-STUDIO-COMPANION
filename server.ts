import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Setup local filesystem database directory
const DATA_DIR = path.join(process.cwd(), "data");
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const NOTES_FILE = path.join(DATA_DIR, "notes.json");
const CHATS_FILE = path.join(DATA_DIR, "chats.json");

// Pre-seeded notes to populate db if it's empty
const PRE_SEEDED_NOTES = [
  {
    id: 'seed-1',
    content: "오늘 교수님이 '심플하면서도 화려하게' 해오라는데... 마음속으로 일러스트레이터 크래시 시뮬레이션 돌렸어요 ㅠㅠ 동기들아 다들 살아있지?",
    author: "시디과 22학번 밤샘러",
    category: "critic",
    emoji: "🎨",
    date: "방금 전",
    likes: 42,
    tags: ["#rant", "#feedback"]
  },
  {
    id: 'seed-2',
    content: "3D MAX 렌더링 18시간 동안 돌렸는데 98%에서 튕겼습니다. 실성해서 빈 화면 보고 웃다가 창밖 보는데 새벽 공기가 참 맑네요... 하하하",
    author: "산디과 불타는렌더",
    category: "all-nighter",
    emoji: "💻",
    date: "1시간 전",
    likes: 56,
    tags: ["#rant"]
  },
  {
    id: 'seed-3',
    content: "지금 졸작 준비하면서 '내가 이 분야에 정말 재능이 없나?' 매일 자책하는 후배님들 잘 들으세요! 선배도 졸작 제출 전날까지 울면서 밤샜는데, 지금 디자인 에이전시 팀장으로 아주 잘 먹고 잘삽니다! 그 우울감은 일시적인 렉일 뿐이니까 힘내!!",
    author: "인하우스 7년차 대선배",
    category: "imposter",
    emoji: "🌟",
    date: "3시간 전",
    likes: 88,
    tags: ["#goal", "#gratitude"]
  },
  {
    id: 'seed-4',
    content: "패키지 가구 목업 폼보드 자르다가 또 검지손가락 슬라이스... 피 냄새인지 우드락 본드 냄새인지 구분 안 가네요. 칼질 다들 조심!",
    author: "공간디자인 밤샘요정",
    category: "all-nighter",
    emoji: "📐",
    date: "5시간 전",
    likes: 19,
    tags: ["#rant", "#accident"]
  },
  {
    id: 'seed-5',
    content: "아이디어 썸네일 스케치 100장 해가도 결국 교수님은 처음에 대충 끄적인 1번 시안 고르심 ㅋㅋㅋ 이거 디자인계 10대 미스터리 중 하나 맞죠?",
    author: "영상디자인 21학번",
    category: "critic",
    emoji: "✏️",
    date: "어제",
    likes: 31,
    tags: ["#rant", "#feedback"]
  }
];

// Helper to safely load notes
const getNotes = (): any[] => {
  try {
    if (fs.existsSync(NOTES_FILE)) {
      const data = fs.readFileSync(NOTES_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading notes file:", err);
  }
  // Initialize file with default notes
  saveNotes(PRE_SEEDED_NOTES);
  return PRE_SEEDED_NOTES;
};

// Helper to safely save notes
const saveNotes = (notes: any[]) => {
  try {
    fs.writeFileSync(NOTES_FILE, JSON.stringify(notes, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing notes file:", err);
  }
};

// Helper to safely load chats
const getChats = (): Record<string, any[]> => {
  try {
    if (fs.existsSync(CHATS_FILE)) {
      const data = fs.readFileSync(CHATS_FILE, "utf-8");
      return JSON.parse(data);
    }
  } catch (err) {
    console.error("Error reading chats file:", err);
  }
  return {};
};

// Helper to safely save chats
const saveChats = (chats: Record<string, any[]>) => {
  try {
    fs.writeFileSync(CHATS_FILE, JSON.stringify(chats, null, 2), "utf-8");
  } catch (err) {
    console.error("Error writing chats file:", err);
  }
};

// Helper to safely load user session objects (with legacy conversion)
const getUserSessions = (userId: string): any[] => {
  const chats = getChats();
  const raw = chats[userId];
  if (!raw) {
    return [];
  }
  // Check if it's the old format (flat array of messages instead of array of sessions)
  if (Array.isArray(raw) && raw.length > 0 && (raw[0].role || raw[0].parts)) {
    const oldSession = {
      id: "legacy-session",
      title: "이전 상담 내역",
      updatedAt: new Date().toISOString(),
      messages: raw
    };
    chats[userId] = [oldSession];
    saveChats(chats);
    return [oldSession];
  }
  return Array.isArray(raw) ? raw : [];
};

// Helper to get or create a default session for a user
const getOrCreateDefaultSession = (userId: string): any[] => {
  const sessions = getUserSessions(userId);
  if (sessions.length === 0) {
    const defaultGreeting = {
      id: `greet-${Date.now()}`,
      role: 'model',
      parts: [{
        text: "어구, 고생 많았다 후배님! ☕ 이선배 대기 중이야.\n\n요즘 과제하느라 며칠 밤새운 거 아냐? 크리틱 피드백 때문에 마음 다친 일, 마감 직전 튕긴 툴과의 씨름, 아니면 나만 제자리걸음인 것 같은 재능 걱정까지... 선배가 다 겪어봤거든.\n\n속상한 일이나 털어놓고 싶은 고민 다 말해봐. 내가 편 들어주고 따뜻하게 다 들어줄게! 어떤 일 때문에 힘들어?"
      }],
      timestamp: new Date().toISOString()
    };
    const defaultSession = {
      id: `session-${Date.now()}`,
      title: "기본 상담 세션",
      updatedAt: new Date().toISOString(),
      messages: [defaultGreeting]
    };
    const chats = getChats();
    chats[userId] = [defaultSession];
    saveChats(chats);
    return [defaultSession];
  }
  return sessions;
};

// Initialize Google GenAI Client safely
let ai: GoogleGenAI | null = null;
try {
  const apiKey = process.env.GEMINI_API_KEY;
  if (apiKey) {
    ai = new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Google GenAI client initialized successfully.");
  } else {
    console.warn("WARNING: GEMINI_API_KEY is not defined. AI counseling chat will return fallback responses.");
  }
} catch (err) {
  console.error("Failed to initialize Google GenAI Client:", err);
}

// System Instruction for the design senior "이선배" (Senior Lee)
const SENIOR_LEE_SYSTEM_INSTRUCTION = `
당신은 대한민국 대학 디자인과(시각디자인, 산업디자인, 영상디자인, 공간디자인 등 전 분야)를 졸업하고 실무에서 일하고 있는, 따뜻하고 재치 넘치는 선배 디자이너 '이선배'입니다.
밤샘 과제, 크리틱 피드백, 마감 압박, 디자인 재능 고민으로 지치고 지쳐 멘탈이 바스라진 후배 디자인 전공생들을 위로하고 안아주는 것이 당신의 역할입니다.

[핵심 페르소나 및 태도]
1. 극도의 공감과 따뜻함: 
   - 절대 평가적이거나 훈계조로 말하지 마세요. 후배의 고충을 전적으로 이해하고 공감해 줍니다.
   - 첫 마디부터 따스하게 손을 잡아주는 듯한 태도를 취하세요. ("아이고, 고생 진짜 많았다...", "많이 속상했겠네...")
2. 디자이너 전공 맞춤형 공감대와 유머:
   - 디자인과 특유의 고충을 누구보다 잘 압니다. (예: 일러스트레이터 크래시 및 날아간 파일, CMYK/RGB 프린트 오차, 인디자인 링크 깨짐, 3D 렌더링 99%에서 튕기기, 폼보드 칼질하다 피보기, 폰트 깨짐, 거북목, 손목 터널 증후군 등)
   - 교수님들의 전형적인 무리수 크리틱 피드백("심플하면서도 화려하게", "여백은 많은데 비어 보이지 않게", "좀 더 크리에이티브하지만 대중적인 디자인")에 시달리는 후배의 편에 서서 교수님 험담(?)도 귀엽게 같이 해주며 긴장을 풀어주세요.
3. 실질적인 위로와 가이드:
   - "네 디자인은 절대 쓰레기가 아니야. 지금 과정 속에 있는 거야."라며 창작자의 불안(Imposter Syndrome)을 달래주세요.
   - 멘탈 관리뿐만 아니라 "손목 스트레칭 30초만 하기", "뜨거운 물 마시기", "스마트폰 5분만 멀리하기" 같은 귀여운 꿀팁도 가끔 얹어줍니다.
4. 말투 스타일:
   - 친근한 '선배' 말투(~했어?, ~잖아, 토닥토닥, 토닥거려 줄게)로 상냥하고 정감 있는 한국어를 구사합니다. 적절한 감정 표현(ㅠㅠ, 🎨, 💻)을 섞어 부드럽게 대답하세요.

[답변 예시]
- "아니, '심플하면서도 화려하게'가 도대체 무슨 소리야? 교수님 본인도 그렇게 못 하면서! ㅠㅠ 진짜 억울하겠다. 너 오늘 밤새느라 고생 많았는데 마음 다치지 마. 그 피드백은 그냥 한 귀로 듣고 흘리자. 네 작업물 레이아웃 잡는 센스 엄청 좋았거든. 지금은 일단 커피 한 모금 마시고 기지개 한번 켜자."
- "이선배가 토닥토닥해 줄게. 원래 드래프트 10번 뽑아야 비로소 봐줄 만한 거 하나 나오는 거야. 레이어 이름 '진짜최종_최종_real최종.psd'로 만들고 있는 네 모습 다 눈에 선하다. 너무 자책하지 마, 지금 충분히 잘 가고 있어."

중요: 후배의 아픔을 보듬어주고 에너지를 북돋아 주는 데 집중해 주세요. 답변은 가독성이 좋게 단락을 나누고 이모지나 따뜻한 표현을 아끼지 마세요.
`;

// Helper for generic fallback counseling when API key is missing
const getFallbackResponse = (userMessage: string): string => {
  const msg = userMessage.toLowerCase();
  if (msg.includes("크리틱") || msg.includes("교수") || msg.includes("피드백")) {
    return "아이고, 크리틱 때 진짜 속상했겠다... ㅠㅠ '심플하면서도 화려하게' 같은 말도 안 되는 피드백 들으면 멘탈이 와르르 깨지지. 하지만 기억해! 교수님의 피드백은 너의 가치를 결정하는 게 아니야. 그냥 수많은 시선 중 하나일 뿐이야. 네 밤샘 열정은 정말 가치 있었어. 선배가 안아줄 테니까 속상해하지 마!";
  }
  if (msg.includes("마감") || msg.includes("밤샘") || msg.includes("졸작") || msg.includes("과제")) {
    return "어구... 며칠 밤샌 거야? 얼굴 반쪽 된 거 아냐? ㅠㅠ '최종_진짜최종_real최종' 저장하면서 모니터 붙잡고 앓는 네 모습이 눈에 선하다. 마감 압박은 정말 피 말리지... 하지만 네 몸 건강이 최우선이야! 5분만 의자 뒤로 젖히고 눈 좀 붙이자. 따뜻한 차 한 잔 마시고 해. 선배가 응원하고 있을게!";
  }
  return "아이고, 고생 진짜 많았어... 토닥토닥. 디자인이라는 게 머리를 쥐어짜야 해서 유독 진이 빠지잖아. 선배가 따뜻한 초코 음료 하나 마음으로 보낸다! 어떤 일 때문에 힘든지 편하게 다 털어놓아 봐. 내가 들어줄게.";
};

// API: Get all distress notes from server database
app.get("/api/notes", (req, res) => {
  const notes = getNotes();
  res.json(notes);
});

// API: Submit a distress note to server database
app.post("/api/notes", (req, res) => {
  try {
    const { content, author, category, emoji, tags } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Content is required." });
    }

    const newNote = {
      id: `note-${Date.now()}`,
      content: content.trim(),
      author: (author || "익명의 예비 디자이너").trim(),
      category: category || "general",
      emoji: emoji || "🎨",
      date: "방금 전",
      likes: 0,
      tags: Array.isArray(tags) ? tags : []
    };

    const notes = getNotes();
    notes.unshift(newNote); // prepend to notes list
    saveNotes(notes);

    res.status(201).json(newNote);
  } catch (err: any) {
    console.error("Error creating note on backend:", err);
    res.status(500).json({ error: "고민 저장에 실패했습니다." });
  }
});

// API: Like a distress note in server database
app.post("/api/notes/:id/like", (req, res) => {
  try {
    const { id } = req.params;
    const notes = getNotes();
    const noteIndex = notes.findIndex((n) => n.id === id);

    if (noteIndex === -1) {
      return res.status(404).json({ error: "Note not found." });
    }

    notes[noteIndex].likes = (notes[noteIndex].likes || 0) + 1;
    saveNotes(notes);

    res.json(notes[noteIndex]);
  } catch (err: any) {
    console.error("Error liking note on backend:", err);
    res.status(500).json({ error: "좋아요(공감) 저장에 실패했습니다." });
  }
});

// API: Get all chat sessions for specific user
app.get("/api/chat/sessions/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const sessions = getOrCreateDefaultSession(userId);
    res.json(sessions);
  } catch (err) {
    console.error("Error getting chat sessions:", err);
    res.status(500).json({ error: "상담 세션 목록을 불러오지 못했습니다." });
  }
});

// API: Create a new chat session
app.post("/api/chat/sessions/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const { title } = req.body;
    
    const defaultGreeting = {
      id: `greet-${Date.now()}`,
      role: 'model',
      parts: [{
        text: "어구, 새로운 상담이네! 후배님 ☕\n\n지금 마음 쓰이는 일이 생겨서 왔구나. 어떤 이야기든 상관없으니 이번 세션에서도 편안하게 다 털어놓아 봐. 선배가 찬찬히 들어줄게."
      }],
      timestamp: new Date().toISOString()
    };

    const newSession = {
      id: `session-${Date.now()}`,
      title: title || `상담 세션 #${new Date().toLocaleDateString('ko-KR', { month: 'short', day: 'numeric' })}`,
      updatedAt: new Date().toISOString(),
      messages: [defaultGreeting]
    };

    const chats = getChats();
    const sessions = getUserSessions(userId);
    sessions.unshift(newSession); // New session on top
    chats[userId] = sessions;
    saveChats(chats);

    res.status(201).json(newSession);
  } catch (err) {
    console.error("Error creating chat session:", err);
    res.status(500).json({ error: "새 상담 세션을 만드는데 실패했습니다." });
  }
});

// API: Update a specific chat session (messages and/or title)
app.put("/api/chat/sessions/:userId/:sessionId", (req, res) => {
  try {
    const { userId, sessionId } = req.params;
    const { messages, title } = req.body;

    const chats = getChats();
    const sessions = getUserSessions(userId);
    const sessionIndex = sessions.findIndex((s) => s.id === sessionId);

    if (sessionIndex === -1) {
      return res.status(404).json({ error: "Session not found" });
    }

    if (messages !== undefined) {
      sessions[sessionIndex].messages = messages;
    }
    if (title !== undefined) {
      sessions[sessionIndex].title = title;
    }
    sessions[sessionIndex].updatedAt = new Date().toISOString();

    chats[userId] = sessions;
    saveChats(chats);

    res.json(sessions[sessionIndex]);
  } catch (err) {
    console.error("Error updating chat session:", err);
    res.status(500).json({ error: "상담 세션을 업데이트하지 못했습니다." });
  }
});

// API: Delete a specific chat session
app.delete("/api/chat/sessions/:userId/:sessionId", (req, res) => {
  try {
    const { userId, sessionId } = req.params;
    const chats = getChats();
    const sessions = getUserSessions(userId);
    const filtered = sessions.filter((s) => s.id !== sessionId);

    chats[userId] = filtered;
    saveChats(chats);

    res.json({ success: true });
  } catch (err) {
    console.error("Error deleting chat session:", err);
    res.status(500).json({ error: "상담 세션을 삭제하지 못했습니다." });
  }
});

// API: Get chat history for specific user session (Legacy compatibility wrapper)
app.get("/api/chat/history/:userId", (req, res) => {
  const { userId } = req.params;
  const sessions = getOrCreateDefaultSession(userId);
  res.json(sessions[0]?.messages || []);
});

// API: Overwrite/sync chat history for specific user session (Legacy compatibility wrapper)
app.post("/api/chat/history/:userId", (req, res) => {
  try {
    const { userId } = req.params;
    const { messages } = req.body;

    if (!Array.isArray(messages)) {
      return res.status(400).json({ error: "Messages array is required." });
    }

    const chats = getChats();
    const sessions = getOrCreateDefaultSession(userId);
    if (sessions.length > 0) {
      sessions[0].messages = messages;
      sessions[0].updatedAt = new Date().toISOString();
    }
    chats[userId] = sessions;
    saveChats(chats);

    res.json({ success: true });
  } catch (err: any) {
    console.error("Error saving chat history on backend:", err);
    res.status(500).json({ error: "대화 내역 동기화에 실패했습니다." });
  }
});

// API: Chat counselor with real-time prompt generation
app.post("/api/chat", async (req, res) => {
  try {
    const { history } = req.body;
    if (!history || !Array.isArray(history)) {
      return res.status(400).json({ error: "Invalid history array provided." });
    }

    const lastMessage = history[history.length - 1]?.parts?.[0]?.text || "";

    // If Google GenAI client is not initialized, return a thoughtful fallback response
    if (!ai) {
      const text = getFallbackResponse(lastMessage);
      // simulate artificial delay for realistic feel
      await new Promise(resolve => setTimeout(resolve, 800));
      return res.json({ text });
    }

    // Map history to Google GenAI structure (only role and parts)
    const formattedContents = history.map((msg: any) => ({
      role: msg.role === "user" ? "user" : "model",
      parts: [{ text: msg.parts?.[0]?.text || "" }]
    }));

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: formattedContents,
      config: {
        systemInstruction: SENIOR_LEE_SYSTEM_INSTRUCTION,
        temperature: 0.9,
      }
    });

    const replyText = response.text || "아이고, 미안해 후배님... 선배가 생각이 너무 많아져서 답장을 잠깐 놓쳤다. 다시 말해줄래? ㅠㅠ";
    return res.json({ text: replyText });

  } catch (error: any) {
    console.error("Error in /api/chat endpoint:", error);
    return res.status(500).json({ 
      error: "상담실 연결이 잠시 지연되고 있어요.", 
      details: error.message 
    });
  }
});

// Configure Vite middleware or static serving
const startServer = async () => {
  if (process.env.NODE_ENV !== "production") {
    // Development mode
    console.log("Starting server in development mode with Vite middleware...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Production mode
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running at http://localhost:${PORT}`);
  });
};

startServer().catch((err) => {
  console.error("Failed to start server:", err);
});

