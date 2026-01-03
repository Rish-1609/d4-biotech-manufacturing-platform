import React, { useState, useMemo } from 'react';
import { X, MessageSquare, Zap, Brain } from 'lucide-react';
import AskSection from './AskSection';
import AgentSection from './AgentSection';

type AIAssistantPanelProps = {
  isOpen: boolean;
  onClose: () => void;
};

const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({ isOpen, onClose }) => {
  const [activeTab, setActiveTab] = useState<'ask' | 'agent'>('ask');

  // Responsive width: full width on mobile, 420px on desktop
  const panelWidthPx = useMemo(() => 420, []);

  return (
    <aside
      aria-hidden={!isOpen}
      className={`fixed top-0 right-0 h-screen bg-white border-l border-gray-200 shadow-xl z-[60] flex flex-col transition-transform duration-300 ease-in-out
        w-full max-w-full sm:max-w-[${panelWidthPx}px] sm:w-[${panelWidthPx}px]
      `}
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
        <button
          aria-label="Close AI Assistant"
          onClick={onClose}
          className="p-2 rounded hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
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


