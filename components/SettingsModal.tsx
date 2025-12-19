
import React from 'react';
import { AppSettings, ModelId } from '../types';
import { MODELS, DEFAULT_SETTINGS } from '../constants';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AppSettings;
  setSettings: (settings: AppSettings) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, settings, setSettings }) => {
  if (!isOpen) return null;

  const currentModel = MODELS.find(m => m.id === settings.modelId);
  const isImageModel = settings.modelId === ModelId.GEMINI_2_5_FLASH_IMAGE;

  const handleSelectKey = async () => {
    try {
      if ((window as any).aistudio) {
        await (window as any).aistudio.openSelectKey();
        // 按照指令，触发后即认为成功，无需等待
        onClose();
      } else {
        alert("当前环境不支持 API Key 选择对话框。");
      }
    } catch (err) {
      console.error("Key selection error:", err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl w-full max-w-lg overflow-hidden shadow-2xl animate-in zoom-in duration-200">
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <i className="fas fa-sliders text-blue-500"></i>
            模型参数配置
          </h2>
          <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">
            <i className="fas fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[70vh] overflow-y-auto custom-scrollbar">
          {/* API Key Management Section */}
          <div className="space-y-3 p-4 bg-slate-950/50 border border-slate-800 rounded-2xl">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider">API Key 管理</label>
              <a 
                href="https://ai.google.dev/gemini-api/docs/billing" 
                target="_blank" 
                rel="noreferrer" 
                className="text-[10px] text-blue-500 hover:text-blue-400 flex items-center gap-1"
              >
                <i className="fas fa-external-link-alt"></i>
                计费说明
              </a>
            </div>
            <button 
              onClick={handleSelectKey}
              className="w-full py-2.5 bg-slate-800 hover:bg-slate-700 text-white rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border border-slate-700 shadow-lg active:scale-95"
            >
              <i className="fas fa-key text-yellow-500"></i>
              选择/更新 API Key
            </button>
            <p className="text-[10px] text-slate-500 leading-relaxed italic">
              注意：使用高级模型（如 Gemini 3 Pro）通常需要选择您自己的付费项目 Key 才能获得最佳体验。
            </p>
          </div>

          {/* Model Selection */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-300 block">选择 AI 模型</label>
            <div className="grid grid-cols-1 gap-2">
              {MODELS.map((m) => {
                const isSelected = settings.modelId === m.id;
                const isImg = m.id === ModelId.GEMINI_2_5_FLASH_IMAGE;
                return (
                  <button
                    key={m.id}
                    onClick={() => setSettings({ ...settings, modelId: m.id as ModelId })}
                    className={`p-3 rounded-xl border text-left transition-all relative overflow-hidden ${
                      isSelected
                        ? isImg 
                          ? 'bg-purple-600/10 border-purple-500 text-white shadow-[0_0_15px_rgba(168,85,247,0.15)]'
                          : 'bg-blue-600/10 border-blue-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.15)]'
                        : 'bg-slate-800/50 border-slate-700 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex justify-between items-center relative z-10">
                      <div className="font-bold text-sm flex items-center gap-2">
                        <i className={`fas ${isImg ? 'fa-wand-magic-sparkles text-purple-400' : 'fa-brain text-blue-400'}`}></i>
                        {m.name}
                      </div>
                      {isSelected && (
                        <i className={`fas fa-check-circle text-xs ${isImg ? 'text-purple-500' : 'text-blue-500'}`}></i>
                      )}
                    </div>
                    <div className="text-[10px] opacity-70 mt-1 relative z-10">{m.description}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Temperature */}
          <div className={`space-y-3 transition-opacity duration-300 ${isImageModel ? 'opacity-40 pointer-events-none' : 'opacity-100'}`}>
            <div className="flex justify-between items-center">
              <label className="text-sm font-medium text-slate-300">发散度 (Temperature)</label>
              <span className={`text-xs px-2 py-1 rounded font-mono ${isImageModel ? 'bg-slate-800 text-slate-600' : 'bg-slate-800 text-blue-400'}`}>
                {isImageModel ? '--' : settings.temperature}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              disabled={isImageModel}
              value={settings.temperature}
              onChange={(e) => setSettings({ ...settings, temperature: parseFloat(e.target.value) })}
              className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600 disabled:accent-slate-700"
            />
          </div>

          {/* Thinking Budget */}
          {currentModel?.hasThinking && (
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-300">
              <div className="flex justify-between items-center">
                <label className="text-sm font-medium text-slate-300">深度思考预算 (Thinking Budget)</label>
                <span className="text-xs bg-slate-800 px-2 py-1 rounded text-purple-400 font-mono">{settings.thinkingBudget}</span>
              </div>
              <input
                type="range"
                min="0"
                max="32768"
                step="1024"
                value={settings.thinkingBudget}
                onChange={(e) => setSettings({ ...settings, thinkingBudget: parseInt(e.target.value) })}
                className="w-full h-2 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-purple-600"
              />
            </div>
          )}

          {/* System Instruction */}
          <div className="space-y-3">
            <label className="text-sm font-medium text-slate-300 block">系统提示词 (System Instruction)</label>
            <textarea
              value={settings.systemInstruction}
              onChange={(e) => setSettings({ ...settings, systemInstruction: e.target.value })}
              className="w-full bg-slate-800 border border-slate-700 text-white text-sm rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-blue-500 transition-all"
              rows={3}
            />
          </div>
        </div>

        <div className="p-4 bg-slate-900/50 border-t border-slate-800 flex justify-between items-center">
           <button
            onClick={() => setSettings(DEFAULT_SETTINGS)}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            恢复默认
          </button>
          <button
            onClick={onClose}
            className={`px-6 py-2 rounded-xl text-sm font-bold transition-all active:scale-95 ${
              isImageModel ? 'bg-purple-600 hover:bg-purple-700 text-white' : 'bg-blue-600 hover:bg-blue-700 text-white'
            }`}
          >
            应用设置
          </button>
        </div>
      </div>
    </div>
  );
};

export default SettingsModal;
