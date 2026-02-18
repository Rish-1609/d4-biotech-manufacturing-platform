import React, { useState, useEffect } from 'react';
import { X, MessageSquare, Zap, Brain, Minimize2, Maximize2 } from 'lucide-react';
import AskSection from './AskSection';
import AgentSection from './AgentSection';

type AIAssistantPanelProps = {
  isOpen: boolean;
  onClose: () => void;
};

type PanelSize = 'S' | 'M' | 'L' | 'XL';

const PANEL_SIZES: Record<PanelSize, number> = {
  S: 350,
  M: 420,
  L: 560,
  XL: 700,
};

const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'ask' | 'agent'>('ask');

  // Persistent panel size from localStorage
  const [panelSize, setPanelSize] = useState<PanelSize>(() => {
    try {
      const saved = localStorage.getItem('ai-panel-size');
      if (saved && saved in PANEL_SIZES) return saved as PanelSize;
    } catch { /* ignore */ }
    return 'M';
  });

  useEffect(() => {
    try { localStorage.setItem('ai-panel-size', panelSize); } catch { /* ignore */ }
  }, [panelSize]);

  const panelWidthPx = PANEL_SIZES[panelSize];

  return (
    <aside
      aria-hidden={!isOpen}
      className="fixed top-0 right-0 h-screen bg-white border-l border-gray-200 shadow-xl z-[60] flex flex-col transition-all duration-300 ease-in-out"
      style={{
        width: '100%',
        maxWidth: panelWidthPx,
        transform: isOpen ? 'translateX(0)' : `translateX(100%)`,
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-gradient-to-r from-blue-600 to-indigo-600 text-white">
        <div className="flex items-center gap-2">
          <Brain className="h-5 w-5" />
          <div className="font-semibold">AI Assistant</div>
        </div>
        <div className="flex items-center gap-1">
          {/* Size selector */}
          <div className="flex items-center bg-white/15 rounded-md overflow-hidden mr-1">
            {(Object.keys(PANEL_SIZES) as PanelSize[]).map(size => (
              <button
                key={size}
                onClick={() => setPanelSize(size)}
                className={`px-1.5 py-0.5 text-[10px] font-medium transition-colors ${
                  panelSize === size
                    ? 'bg-white/30 text-white'
                    : 'text-white/60 hover:text-white hover:bg-white/10'
                }`}
                title={`${size} (${PANEL_SIZES[size]}px)`}
              >
                {size}
              </button>
            ))}
          </div>
          <button
            aria-label="Close AI Assistant"
            onClick={onClose}
            className="p-2 rounded hover:bg-white/10"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b">
        <nav className="flex">
          {[
            { id: 'ask' as const, label: 'Ask', icon: MessageSquare },
            { id: 'agent' as const, label: 'Agent', icon: Zap },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex-1 px-4 py-3 text-sm font-medium border-b-2 transition-colors flex items-center justify-center gap-2 ${
                activeTab === tab.id
                  ? 'border-blue-600 text-blue-700 bg-blue-50'
                  : 'border-transparent text-gray-600 hover:bg-gray-50'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      <div className="flex-1 min-h-0 overflow-y-auto p-2 sm:p-4">
        {activeTab === 'ask' && <AskSection />}
        {activeTab === 'agent' && <AgentSection />}
      </div>
    </aside>
  );
};

export default AIAssistantPanel;