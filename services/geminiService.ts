
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";
import { AppSettings, Message, ModelId } from "../types";

export const callGeminiStream = async (
  messages: Message[],
  settings: AppSettings,
  onChunk: (text: string, thinking?: string) => void
) => {
  // CRITICAL: 每次调用都必须重新实例化，以确保使用最新的 process.env.API_KEY
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  const isImageGenModel = settings.modelId === ModelId.GEMINI_2_5_FLASH_IMAGE;

  // 构造适合模型的输入格式
  const contents = messages.map(m => {
    const parts: any[] = [];
    
    // 如果有附件，附件通常作为上下文的首选部分
    if (m.attachment) {
      parts.push({
        inlineData: {
          data: m.attachment.data,
          mimeType: m.attachment.mimeType
        }
      });
    }

    // 文本内容
    if (m.content) {
      parts.push({ text: m.content });
    } else if (m.attachment && !m.content) {
      // 如果只有附件没有文本，添加一个默认指令
      parts.push({ text: "请分析此文件并给出详细反馈。" });
    }

    return {
      role: m.role === 'user' ? 'user' : 'model',
      parts
    };
  });

  try {
    if (isImageGenModel) {
      // 图像生成模型使用 generateContent (非流式)
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: settings.modelId,
        contents: contents,
        config: {
          systemInstruction: settings.systemInstruction,
          imageConfig: { aspectRatio: "1:1" }
        }
      });

      const candidates = response.candidates;
      if (candidates && candidates.length > 0 && candidates[0].content?.parts) {
        for (const part of candidates[0].content.parts) {
          if (part.text) onChunk(part.text);
          if (part.inlineData) {
            // 返回 Data URL 给 UI 渲染
            onChunk(`data:${part.inlineData.mimeType};base64,${part.inlineData.data}`);
          }
        }
      }
    } else {
      // 文本/文档理解模型使用 generateContentStream
      const stream = await ai.models.generateContentStream({
        model: settings.modelId,
        contents: contents,
        config: {
          systemInstruction: settings.systemInstruction,
          temperature: settings.temperature,
          maxOutputTokens: settings.maxTokens,
          // 仅在 Gemini 3/2.5 系列且设置了预算时启用思维链
          thinkingConfig: settings.thinkingBudget > 0 ? { thinkingBudget: settings.thinkingBudget } : undefined
        }
      });

      for await (const chunk of stream) {
        const responseChunk = chunk as GenerateContentResponse;
        
        // Fix: Manually extract thinking parts and text parts from the stream chunk
        let thought = "";
        let contentText = "";
        
        if (responseChunk.candidates?.[0]?.content?.parts) {
          for (const part of responseChunk.candidates[0].content.parts) {
            // Thinking/Reasoning parts often have a thought flag in newer Gemini versions
            if ((part as any).thought) {
              thought += (part as any).text || "";
            } else if (part.text) {
              contentText += part.text;
            }
          }
        } else {
          // Fallback to basic text extraction if no parts are found
          contentText = responseChunk.text || "";
        }

        if (contentText || thought) {
          onChunk(contentText, thought);
        }
      }
    }
  } catch (error: any) {
    console.error("Gemini API Invocation Error:", error);
    
    // 处理 Key 失效或未找到实体的错误
    if (error.message?.includes("Requested entity was not found") || error.message?.includes("404")) {
      onChunk(`\n\n> **[运行环境警报]**: 未检测到有效的 API Key 或项目未开启计费。请点击右上角“设置”按钮，重新选择一个有效的付费项目 Key。`);
      if ((window as any).aistudio?.openSelectKey) {
        (window as any).aistudio.openSelectKey();
      }
    } else {
      onChunk(`\n\n> **[系统错误]**: ${error.message || "请求失败，请检查网络或重试。"}`);
    }
    throw error; // 抛出异常以便 App.tsx 更新状态
  }
};
