
export enum ModelId {
  GEMINI_3_PRO = 'gemini-3-pro-preview',
  GEMINI_3_FLASH = 'gemini-3-flash-preview',
  GEMINI_2_5_FLASH_IMAGE = 'gemini-2.5-flash-image'
}

export interface User {
  id: string;
  name: string;
  avatarColor: string;
}

export interface Attachment {
  data: string; // base64
  mimeType: string;
  fileName: string; // 文件名
  size?: number;    // 文件大小 (bytes)
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
  attachment?: Attachment;
  thinking?: string;
}

export interface Chat {
  id: string;
  userId: string;
  title: string;
  messages: Message[];
  modelId: ModelId;
  createdAt: number;
}

export interface AppSettings {
  modelId: ModelId;
  temperature: number;
  maxTokens: number;
  thinkingBudget: number;
  systemInstruction: string;
}
