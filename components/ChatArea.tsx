
import React, { useState, useRef, useEffect } from 'react';
import { Message, AppSettings, Attachment } from '../types';

interface ChatAreaProps {
  messages: Message[];
  onSendMessage: (text: string, attachment?: Attachment) => void;
  isStreaming: boolean;
  settings: AppSettings;
}

const ChatArea: React.FC<ChatAreaProps> = ({ messages, onSendMessage, isStreaming, settings }) => {
  const [input, setInput] = useState('');
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const getFileIcon = (mime: string) => {
    if (mime.startsWith('image/')) return 'fa-file-image text-blue-400';
    if (mime.includes('pdf')) return 'fa-file-pdf text-red-400';
    if (mime.startsWith('audio/')) return 'fa-file-audio text-purple-400';
    if (mime.startsWith('video/')) return 'fa-file-video text-pink-400';
    if (mime.includes('javascript') || mime.includes('python') || mime.includes('json')) return 'fa-file-code text-amber-400';
    return 'fa-file-lines text-slate-400';
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        alert("文件大小不能超过 10MB");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = (reader.result as string).split(',')[1];
        setAttachment({ 
          data: base64, 
          mimeType: file.type || 'application/octet-stream',
          fileName: file.name,
          size: file.size
        });
      };
      reader.readAsDataURL(file);
    }
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((input.trim() || attachment) && !isStreaming) {
      onSendMessage(input, attachment || undefined);
      setInput('');
      setAttachment(null);
    }
  };

  const formatSize = (bytes?: number) => {
    if (!bytes) return '';
    const kb = bytes / 1024;
    return kb > 1024 ? `${(kb / 1024).toFixed(1)}MB` : `${kb.toFixed(1)}KB`;
  };

  const formatFullDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleString('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  };

  const formatShortTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString('zh-CN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const renderMessageContent = (msg: Message) => {
    const { content, attachment: att } = msg;
    const isImage = att?.mimeType.startsWith('image/');

    return (
      <div className="space-y-3">
        {att && (
          <div className="mb-2">
            {isImage ? (
              <div className="max-w-full md:max-w-sm rounded-xl overflow-hidden border border-white/10 shadow-lg group/msgimg relative">
                <img 
                  src={`data:${att.mimeType};base64,${att.data}`} 
                  alt={att.fileName} 
                  className="w-full object-cover max-h-96" 
                />
                <div className="absolute top-2 right-2 opacity-0 group-hover/msgimg:opacity-100 transition-opacity">
                   <a href={`data:${att.mimeType};base64,${att.data}`} download={att.fileName} className="bg-black/50 p-2 rounded-lg text-xs hover:bg-black/80">
                    <i className="fas fa-download"></i>
                   </a>
                </div>
              </div>
            ) : (
              <div className={`flex items-center gap-3 p-3 rounded-xl border ${msg.role === 'user' ? 'bg-white/10 border-white/20' : 'bg-slate-800/50 border-slate-700/50'} max-w-full md:max-w-sm`}>
                <div className="w-10 h-10 rounded-lg bg-slate-900 flex items-center justify-center shrink-0">
                  <i className={`fas ${getFileIcon(att.mimeType)} text-lg`}></i>
                </div>
                <div className="flex-1 overflow-hidden">
                  <div className="text-xs font-bold truncate">{att.fileName}</div>
                  <div className="text-[10px] opacity-50 uppercase">{formatSize(att.size)} • {att.mimeType.split('/')[1]}</div>
                </div>
                <a href={`data:${att.mimeType};base64,${att.data}`} download={att.fileName} className="p-2 hover:bg-white/10 rounded-lg transition-colors">
                  <i className="fas fa-download text-xs"></i>
                </a>
              </div>
            )}
          </div>
        )}

        {content && (
          <div className="whitespace-pre-wrap leading-relaxed text-sm md:text-base selection:bg-blue-500/30">
            {content}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 relative overflow-hidden">
      <div className="flex-1 overflow-y-auto custom-scrollbar p-3 md:p-8 space-y-6 md:space-y-8">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-4 animate-in fade-in duration-700">
            <div className="w-20 h-20 md:w-24 md:h-24 bg-gradient-to-tr from-blue-600/20 to-purple-600/20 rounded-[2rem] md:rounded-[2.5rem] flex items-center justify-center mb-6 md:mb-8 shadow-2xl">
              <i className="fas fa-file-export text-3xl md:text-4xl text-blue-500"></i>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white mb-3">全能 Gemini 3 助手</h1>
            <p className="text-slate-500 text-xs md:text-sm max-w-md leading-relaxed">
              支持上传 PDF 文档、代码、音频及图片进行深度分析。<br/>
              试试把你的日报 PDF 丢给我。
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-in fade-in slide-in-from-bottom-2 duration-300`}>
              <div className={`max-w-[92%] md:max-w-[80%] flex gap-3 md:gap-4 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                <div className={`w-8 h-8 md:w-9 md:h-9 rounded-xl flex-shrink-0 flex items-center justify-center shadow-lg ${
                  msg.role === 'user' ? 'bg-indigo-600' : 'bg-slate-800 border border-slate-700'
                }`}>
                  <i className={`fas ${msg.role === 'user' ? 'fa-user' : 'fa-robot'} text-[10px] md:text-xs text-white`}></i>
                </div>
                <div className="flex-1 overflow-hidden space-y-1.5">
                  <div 
                    title={formatFullDate(msg.timestamp)}
                    className={`p-3.5 md:p-4 rounded-2xl shadow-sm transition-transform active:scale-[0.995] cursor-default ${
                    msg.role === 'user' 
                      ? 'bg-indigo-600 text-white rounded-tr-none' 
                      : 'bg-slate-900 text-slate-100 border border-slate-800 rounded-tl-none'
                  }`}>
                    {renderMessageContent(msg)}
                  </div>
                  
                  {/* 时间戳显示 */}
                  <div className={`text-[10px] text-slate-600 flex items-center gap-1.5 px-1 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <span>{formatShortTime(msg.timestamp)}</span>
                    {msg.role === 'assistant' && isStreaming && messages[messages.length-1].id === msg.id && (
                      <span className="flex gap-0.5">
                        <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce"></span>
                        <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:0.2s]"></span>
                        <span className="w-1 h-1 bg-blue-500 rounded-full animate-bounce [animation-delay:0.4s]"></span>
                      </span>
                    )}
                  </div>

                  {msg.thinking && (
                    <details className="text-[11px] text-slate-500 bg-slate-900/30 p-2.5 md:p-3 rounded-xl border border-slate-800/50">
                      <summary className="cursor-pointer font-bold hover:text-slate-300 transition-colors list-none flex items-center gap-2">
                        <i className="fas fa-brain text-[9px] opacity-70"></i>
                        深度思考路径
                      </summary>
                      <div className="mt-2 italic opacity-60 leading-relaxed pl-2 border-l border-slate-800">
                        {msg.thinking}
                      </div>
                    </details>
                  )}
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      <div className="p-3 md:p-6 bg-slate-950/95 backdrop-blur-xl border-t border-slate-900 shrink-0">
        <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-3 md:space-y-4">
          {attachment && (
            <div className="flex items-center gap-3 p-2.5 bg-slate-900 border border-slate-800 rounded-2xl animate-in slide-in-from-bottom-2 duration-300 w-fit max-w-full md:max-w-xs shadow-xl">
              <div className="w-10 h-10 bg-slate-950 rounded-lg flex items-center justify-center shrink-0">
                {attachment.mimeType.startsWith('image/') ? (
                  <img src={`data:${attachment.mimeType};base64,${attachment.data}`} className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <i className={`fas ${getFileIcon(attachment.mimeType)}`}></i>
                )}
              </div>
              <div className="flex-1 overflow-hidden">
                <div className="text-[11px] font-bold text-slate-200 truncate">{attachment.fileName}</div>
                <div className="text-[9px] text-slate-500 uppercase">{formatSize(attachment.size)}</div>
              </div>
              <button 
                type="button" 
                onClick={() => setAttachment(null)}
                className="w-6 h-6 rounded-full hover:bg-red-500/20 hover:text-red-400 text-slate-500 transition-colors flex items-center justify-center"
              >
                <i className="fas fa-times text-[10px]"></i>
              </button>
            </div>
          )}

          <div className="relative group">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(e); } }}
              placeholder="发送消息或上传文档..."
              className="w-full bg-slate-900/50 border border-slate-800 text-white rounded-2xl md:rounded-3xl px-4 md:px-6 py-3.5 md:py-5 pr-28 md:pr-36 focus:outline-none focus:ring-2 focus:ring-indigo-600/30 transition-all resize-none shadow-2xl custom-scrollbar min-h-[54px] text-sm md:text-base"
              rows={1}
              style={{ maxHeight: '200px' }}
              disabled={isStreaming}
            />
            <div className="absolute right-2.5 bottom-2.5 md:right-4 md:bottom-4 flex items-center gap-1.5 md:gap-2">
              <input 
                type="file" 
                ref={fileInputRef} 
                onChange={handleFileChange} 
                className="hidden" 
                accept="image/*,application/pdf,text/*,audio/*,video/*,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all ${
                  attachment ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
                title="上传文件"
              >
                <i className="fas fa-paperclip text-xs md:text-sm"></i>
              </button>
              <button
                type="submit"
                disabled={(!input.trim() && !attachment) || isStreaming}
                className={`w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl flex items-center justify-center transition-all ${
                  (!input.trim() && !attachment) || isStreaming 
                    ? 'bg-slate-800 text-slate-600 cursor-not-allowed' 
                    : 'bg-indigo-600 text-white hover:bg-indigo-500 hover:scale-105 shadow-xl shadow-indigo-900/20 active:scale-95'
                }`}
              >
                {isStreaming ? (
                  <div className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                ) : (
                  <i className="fas fa-arrow-up text-xs md:text-sm"></i>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ChatArea;
