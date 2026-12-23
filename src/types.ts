export interface AuthStatus {
  configured: boolean;
  envManaged: boolean;
  authenticated: boolean;
  recipientName: string;
  yearLabel: string;
}

export interface SiteSettings {
  recipientName: string;
  yearLabel: string;
  countdownTarget: string;
  countdownNote: string;
  letterSalutation: string;
  letterBody: string;
  letterClosing: string;
  questionTitle: string;
  questionAnswer: string | null;
  questionAnsweredAt: string | null;
  audioUrl: string;
  updatedAt: string;
}

export interface MemoryItem {
  id: number;
  imageUrl: string;
  caption: string;
  memoryDate: string;
  sortOrder: number;
  imageScale: number;
  createdAt: string;
}

export interface MessageItem {
  id: number;
  mood: string;
  body: string;
  createdAt: string;
}

export interface PublicContent {
  settings: SiteSettings;
  memories: MemoryItem[];
  messagesCount: number;
}

export interface AppContent {
  settings: SiteSettings;
  memories: MemoryItem[];
  messages: MessageItem[];
}

export type AppStage = 'countdown' | 'celebration' | 'envelope' | 'story';
