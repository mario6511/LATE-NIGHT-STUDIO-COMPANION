export interface ChatPart {
  text: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  parts: ChatPart[];
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface SoundscapeTrack {
  id: string;
  name: string;
  description: string;
  iconName: string;
  category: 'lofi' | 'nature' | 'studio';
  isPlaying: boolean;
  volume: number; // 0 to 100
  color: string;
  audioUrl?: string; // We can use HTML5 AudioContext Synth or mock sound loops using custom oscillators to make it fully client-side functional without broken media file links! This is extremely elegant and functional.
}

export interface DistressNote {
  id: string;
  content: string;
  author: string;
  category: 'critic' | 'all-nighter' | 'imposter' | 'general';
  emoji: string;
  date: string;
  likes: number;
  tags?: string[];
}

export interface StressPalette {
  id: string;
  name: string;
  colors: string[];
  description: string;
}

export interface CanvasStroke {
  points: { x: number; y: number }[];
  color: string;
  width: number;
  opacity: number;
  createdAt: number;
}
