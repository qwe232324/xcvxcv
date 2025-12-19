
import React from 'react';
import { Chat, User } from '../types';

interface SidebarProps {
  chats: Chat[];
  activeChatId: string;
  onSelectChat: (id: string) => void;
  onNewChat: () => void;
  onDeleteChat: (id: string) => void;
  user: User | null;
  onLogout: () => void;
  onCloseSidebar: () => void;
}

const Sidebar: React.FC<SidebarProps> = ({ chats, activeChatId, onSelectChat, onNewChat, onDeleteChat, user, onLogout, onCloseSidebar }) => {
  return (
    <div className="w-72 md:w-80 h-full bg-slate-900 border-r border-slate-800 flex flex-col shadow-2xl lg:shadow-none">
      <div className="p-4 flex items-center justify-between gap-2 lg:block">
        <button
          onClick={onNewChat}
          className="flex-1 lg:w-full py-3 px-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium flex items-center justify-center gap-2 transition-colors shadow-lg shadow-blue-900/20"
        >
          <i className="fas fa-plus"></i>
          开启新对话
        </button>
        <button 
          onClick={onCloseSidebar}
          className="lg:hidden w-12 h-12 rounded-xl bg-slate-800 flex items-center justify-center text-slate-400"
        >
          <i className="fas fa-xmark"></i>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar px-2 space-y-1">
        <div className="px-2 mb-2 text-[10px] font-bold text-slate-500 uppercase tracking-widest">历史对话</div>
        {chats.length === 0 ? (
          <div className="p-8 text-center text-slate-600 text-sm italic">
            暂无当前用户的对话
          </div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => onSelectChat(chat.id)}
              className={`group flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
                activeChatId === chat.id 
                  ? 'bg-slate-800 text-white ring-1 ring-slate-700' 
                  : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
              }`}
            >
              <div className="flex items-center gap-3 overflow-hidden">
                <i className={`fas ${chat.modelId.includes('image') ? 'fa-image' : 'fa-message'} text-sm opacity-70`}></i>
                <span className="truncate text-sm font-medium">{chat.title}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteChat(chat.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 transition-opacity"
              >
                <i className="fas fa-trash-can text-xs"></i>
              </button>
            </div>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-800 bg-slate-900/50">
        {user && (
          <div className="flex items-center justify-between p-2 rounded-xl bg-slate-950/50 border border-slate-800/50">
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg bg-gradient-to-br ${user.avatarColor} flex items-center justify-center text-xs font-bold text-white shadow-inner uppercase`}>
                {user.name.charAt(0)}
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold text-white truncate w-24">{user.name}</span>
                <span className="text-[10px] text-slate-500">已登录</span>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-slate-500 hover:text-red-400 transition-colors"
              title="退出登录"
            >
              <i className="fas fa-right-from-bracket text-xs"></i>
            </button>
          </div>
        )}
        <div className="mt-4 flex items-center gap-3 px-2 text-[10px] text-slate-600 uppercase tracking-tighter">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
          GEMINI 3 API 运行中
        </div>
      </div>
    </div>
  );
};

export default Sidebar;
