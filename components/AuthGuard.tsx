
import React, { useState } from 'react';
import { User } from '../types';

interface AuthGuardProps {
  onLogin: (user: User) => void;
}

const AuthGuard: React.FC<AuthGuardProps> = ({ onLogin }) => {
  const [name, setName] = useState('');

  const colors = [
    'from-blue-500 to-indigo-600',
    'from-purple-500 to-pink-600',
    'from-emerald-500 to-teal-600',
    'from-orange-500 to-red-600'
  ];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    const randomColor = colors[Math.floor(Math.random() * colors.length)];
    const newUser: User = {
      id: name.toLowerCase().replace(/\s+/g, '-'),
      name: name.trim(),
      avatarColor: randomColor
    };
    onLogin(newUser);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#020617]">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-[10%] -left-[10%] w-[40%] h-[40%] bg-blue-600/20 blur-[120px] rounded-full"></div>
        <div className="absolute -bottom-[10%] -right-[10%] w-[40%] h-[40%] bg-purple-600/20 blur-[120px] rounded-full"></div>
      </div>

      <div className="w-full max-w-md p-8 relative">
        <div className="bg-slate-900/50 backdrop-blur-xl border border-slate-800 p-8 rounded-[2rem] shadow-2xl">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-blue-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-blue-900/20">
              <i className="fas fa-fingerprint text-3xl text-white"></i>
            </div>
            <h1 className="text-2xl font-bold text-white mb-2">欢迎回来</h1>
            <p className="text-slate-400 text-sm">请输入您的昵称以同步聊天历史</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 px-1">您的昵称</label>
              <input
                type="text"
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="输入用户名..."
                className="w-full bg-slate-950 border border-slate-800 text-white rounded-xl px-4 py-3 focus:outline-none focus:ring-2 focus:ring-blue-600/50 focus:border-blue-600/50 transition-all"
              />
            </div>
            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-slate-800 disabled:text-slate-500 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-900/20 active:scale-[0.98]"
            >
              进入 Gemini 3
            </button>
          </form>

          <div className="mt-8 pt-8 border-t border-slate-800/50 text-center">
            <p className="text-[10px] text-slate-500 leading-relaxed italic">
              * 您的聊天记录将加密存储在当前浏览器中，与此昵称绑定。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthGuard;
