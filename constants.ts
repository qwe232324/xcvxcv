
import { ModelId, AppSettings } from './types';

export const DEFAULT_SETTINGS: AppSettings = {
  modelId: ModelId.GEMINI_3_PRO,
  temperature: 0.7,
  maxTokens: 4096,
  thinkingBudget: 16000,
  systemInstruction: "你是一个由 Google 开发的 Gemini 3 AI 助手。请用专业、友好且富有洞察力的中文回答用户的问题。"
};

export const MODELS = [
  {
    id: ModelId.GEMINI_3_PRO,
    name: 'Gemini 3 Pro (复杂任务)',
    description: '最强大的模型，适用于复杂推理和编码',
    hasThinking: true
  },
  {
    id: ModelId.GEMINI_3_FLASH,
    name: 'Gemini 3 Flash (快速响应)',
    description: '响应极快，适用于日常对话和摘要',
    hasThinking: true
  },
  {
    id: ModelId.GEMINI_2_5_FLASH_IMAGE,
    name: 'Gemini 2.5 Image (生图)',
    description: '专门用于图像生成和编辑',
    hasThinking: false
  }
];
