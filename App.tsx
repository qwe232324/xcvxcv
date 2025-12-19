
import React, { useState, useEffect, useReducer, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import ChatArea from './components/ChatArea';
import SettingsModal from './components/SettingsModal';
import AuthGuard from './components/AuthGuard';
import { Chat, Message, AppSettings, User, Attachment, ModelId } from './types';
import { DEFAULT_SETTINGS } from './constants';
import { callGeminiStream } from './services/geminiService';

type ChatAction =
  | { type: 'SET_CHATS'; payload: Chat[] }
  | { type: 'ADD_CHAT'; payload: Chat }
  | { type: 'DELETE_CHAT'; payload: string }
  | { type: 'ADD_MESSAGES'; payload: { chatId: string; messages: Message[]; title?: string } }
  // Added thinking parameter to the update action
  | { type: 'UPDATE_LAST_MESSAGE'; payload: { chatId: string; chunk: string; thinking?: string } };

const chatsReducer = (state: Chat[], action: ChatAction): Chat[] => {
  switch (action.type) {
    case 'SET_CHATS': return action.payload;
    case 'ADD_CHAT': return [action.payload, ...state];
    case 'DELETE_CHAT': return state.filter(c => c.id !== action.payload);
    case 'ADD_MESSAGES':
      return state.map(c => 
        c.id === action.payload.chatId 
          ? { 
              ...c, 
              messages: [...c.messages, ...action.payload.messages],
              title: action.payload.title || c.title 
            } 
          : c
      );
    case 'UPDATE_LAST_MESSAGE':
      // Updated reducer to accumulate both content and thinking text
      return state.map(c => {
        if (c.id === action.payload.chatId) {
          const lastIdx = c.messages.length - 1;
          if (lastIdx < 0) return c;
          const updatedMessages = [...c.messages];
          updatedMessages[lastIdx] = {
            ...updatedMessages[lastIdx],
            content: updatedMessages[lastIdx].content + action.payload.chunk,
            thinking: action.payload.thinking ? (updatedMessages[lastIdx].thinking || '') + action.payload.thinking : updatedMessages[lastIdx].thinking
          };
          return { ...c, messages: updatedMessages };
        }
        return c;
      });
    default: return state;
  }
};

const App: React.FC = () => {
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('gemini_3_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [chats, dispatch] = useReducer(chatsReducer, [], () => {
    const saved = localStorage.getItem('gemini_3_chats_v2');
    return saved ? JSON.parse(saved) : [];
  });

  const [activeChatId, setActiveChatId] = useState<string>(() => {
    return localStorage.getItem('gemini_3_active_id_v2') || '';
  });

  const [settings, setSettings] = useState<AppSettings>(() => {
    const saved = localStorage.getItem('gemini_3_settings');
    return saved ? JSON.parse(saved) : DEFAULT_SETTINGS;
  });

  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isKeyValid, setIsKeyValid] = useState(true);

  // 运行环境检测：检查 API Key 状态
  useEffect(() => {
    const checkKey = async () => {
      const aiStudio = (window as any).aistudio;
      if (aiStudio && typeof aiStudio.hasSelectedApiKey === 'function') {
        const hasKey = await aiStudio.hasSelectedApiKey();
        setIsKeyValid(hasKey);
      }
    };
    checkKey();
  }, []);

  useEffect(() => { localStorage.setItem('gemini_3_chats_v2', JSON.stringify(chats)); }, [chats]);
  useEffect(() => { localStorage.setItem('gemini_3_active_id_v2', activeChatId); }, [activeChatId]);
  useEffect(() => { localStorage.setItem('gemini_3_settings', JSON.stringify(settings)); }, [settings]);
  useEffect(() => { if (user) localStorage.setItem('gemini_3_user', JSON.stringify(user)); else localStorage.removeItem('gemini_3_user'); }, [user]);

  // Fix: Added userChats to filter chats for the sidebar display
  const userChats = useMemo(() => {
    if (!user) return [];
    return chats.filter(c => c.userId === user.id);
  }, [chats, user]);

  const activeChat = chats.find(c => c.id === activeChatId && c.userId === user?.id);

  const handleSendMessage = async (text: string, attachment?: Attachment) => {
    if (!user) return;
    
    // 如果没有配置 Key，点击发送时引导配置
    if (!isKeyValid && (window as any).aistudio) {
      await (window as any).aistudio.openSelectKey();
      setIsKeyValid(true);
      return;
    }

    let currentChatId = activeChatId;
    
    if (!activeChatId || !activeChat) {
      const newChatId = Date.now().toString();
      const newChat: Chat = {
        id: newChatId,
        userId: user.id,
        title: text ? text.slice(0, 30) : (attachment?.fileName || "新对话"),
        messages: [],
        modelId: settings.modelId,
        createdAt: Date.now()
      };
      dispatch({ type: 'ADD_CHAT', payload: newChat });
      setActiveChatId(newChatId);
      currentChatId = newChatId;
    }

    const userMsg: Message = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: text,
      attachment,
      timestamp: Date.now()
    };

    const assistantMsg: Message = {
      id: `a-${Date.now()}`,
      role: 'assistant',
      content: '',
      timestamp: Date.now() + 1
    };

    dispatch({ 
      type: 'ADD_MESSAGES', 
      payload: { 
        chatId: currentChatId, 
        messages: [userMsg, assistantMsg],
        title: (!activeChat || activeChat.messages.length === 0) ? (text.slice(0, 30) || attachment?.fileName || "多模态对话") : undefined
      } 
    });

    setIsStreaming(true);

    try {
      // 这里的逻辑必须使用当前最新的 chats 状态
      // 由于 dispatch 是异步的，这里直接构造上下文
      const contextMessages = activeChat ? [...activeChat.messages, userMsg] : [userMsg];

      // Updated callback to handle both text chunks and thinking tokens
      await callGeminiStream(
        contextMessages,
        settings,
        (chunk, thinking) => {
          dispatch({ type: 'UPDATE_LAST_MESSAGE', payload: { chatId: currentChatId, chunk, thinking } });
        }
      );
    } catch (err: any) {
      console.error('Streaming error:', err);
      if (err.message?.includes("entity was not found")) {
        setIsKeyValid(false);
      }
    } finally {
      setIsStreaming(false);
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-950">
      {!user && <AuthGuard onLogin={setUser} />}
      
      {/* Mobile Sidebar Overlay */}
      {isSidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60] lg:hidden"
          onClick={() => setIsSidebarOpen(false)}
        />
      )}

      {/* Sidebar Container */}
      <div className={`fixed inset-y-0 left-0 z-[70] transition-transform duration-300 transform lg:relative lg:translate-x-0 ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <Sidebar 
          chats={userChats} 
          activeChatId={activeChatId} 
          onSelectChat={(id) => { setActiveChatId(id); setIsSidebarOpen(false); }} 
          onNewChat={() => {
            const newChat: Chat = { id: Date.now().toString(), userId: user?.id || '', title: '新对话', messages: [], modelId: settings.modelId, createdAt: Date.now() };
            dispatch({ type: 'ADD_CHAT', payload: newChat });
            setActiveChatId(newChat.id);
            setIsSidebarOpen(false);
          }} 
          onDeleteChat={(id) => {
            dispatch({ type: 'DELETE_CHAT', payload: id });
            if (activeChatId === id) setActiveChatId('');
          }} 
          user={user} 
          onLogout={() => { setUser(null); setActiveChatId(''); }} 
          onCloseSidebar={() => setIsSidebarOpen(false)}
        />
      </div>

      <div className="flex-1 flex flex-col relative w-full overflow-hidden">
        <header className="h-16 border-b border-slate-900 flex items-center justify-between px-4 md:px-6 bg-slate-950/50 backdrop-blur-md shrink-0">
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="lg:hidden w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center text-slate-400 hover:text-white"
            >
              <i className="fas fa-bars"></i>
            </button>
            <div className="flex flex-col">
              <div className="text-blue-500 font-bold tracking-tighter text-xs md:text-sm">GEMINI 3 PRO</div>
              {!isKeyValid && <div className="text-[9px] text-amber-500 font-bold animate-pulse">API KEY 未配置</div>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {activeChat && (
               <div className="hidden md:block px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-[10px] text-slate-400">
                {activeChat.modelId}
              </div>
            )}
            <button 
              onClick={() => setIsSettingsOpen(true)} 
              className="w-10 h-10 rounded-xl bg-slate-900 flex items-center justify-center border border-slate-800 text-slate-400 hover:text-white hover:border-slate-700 transition-all"
            >
              <i className="fas fa-sliders"></i>
            </button>
          </div>
        </header>

        <ChatArea 
          messages={activeChat?.messages || []} 
          onSendMessage={handleSendMessage} 
          isStreaming={isStreaming} 
          settings={settings} 
        />
        
        <SettingsModal 
          isOpen={isSettingsOpen} 
          onClose={() => setIsSettingsOpen(false)} 
          settings={settings} 
          setSettings={(s) => {
            setSettings(s);
            // 每次更新设置时也尝试检测一次 Key 状态
            if ((window as any).aistudio?.hasSelectedApiKey) {
              (window as any).aistudio.hasSelectedApiKey().then(setIsKeyValid);
            }
          }} 
        />
      </div>
    </div>
  );
};

export default App;
