import React, { useState } from 'react';
import { Bot, Monitor } from 'lucide-react';
import D4AgentChat from './D4AgentChat';
import ScreenTakeoverAgent from './ScreenTakeoverAgent';

const AgentSection: React.FC = () => {
  const [agentType, setAgentType] = useState<'d4agent' | 'screenTakeover'>('d4agent');

  return (
    <div className="flex flex-col h-[calc(100vh-140px)] text-black">
      {/* Agent Type Selector */}
      <div className="flex gap-2 mb-2 flex-shrink-0">
        <button
          onClick={() => setAgentType('d4agent')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
            agentType === 'd4agent'
              ? 'bg-blue-50 border-blue-300 text-blue-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Bot className="h-4 w-4" />
          D4 Agent
        </button>

        <button
          onClick={() => setAgentType('screenTakeover')}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-medium transition-colors ${
            agentType === 'screenTakeover'
              ? 'bg-indigo-50 border-indigo-300 text-indigo-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Monitor className="h-4 w-4" />
          Screen Agent
        </button>
      </div>

      {/* D4 Agent (Multi-Agent Platform) */}
      {agentType === 'd4agent' && (
        <div className="flex-1 overflow-hidden min-h-0">
          <D4AgentChat />
        </div>
      )}

      {/* Screen Takeover Agent */}
      {agentType === 'screenTakeover' && (
        <ScreenTakeoverAgent />
      )}
    </div>
  );
};

export default AgentSection;
     
