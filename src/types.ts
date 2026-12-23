export interface SiteSettings {
  recipientName: string;
  yearLabel: string;
  countdownTarget: string;
  countdownNote: string;
  letterSalutation: string;
  letterBody: string;
  letterClosing: string;
  questionTitle: string;
  questionAnswer: '' | 'yes';
  questionAnsweredAt: string | null;
  audioUrl: string;
  updatedAt: string;
}

export interface MemoryItem {
  id: string;
  imageUrl: string;
  caption: string;
  memoryDate: string;
  sortOrder: number;
  imageScale: number;
  visibility: 'public';
  createdAt: string;
}

export interface MessageItem {
  id: string;
  mood: string;
  body: string;
  createdAt: string;
}

export type AppStage = 'countdown' | 'celebration' | 'envelope' | 'story';
