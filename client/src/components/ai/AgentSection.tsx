import React, { useState } from 'react';
import { aiService } from '../../services/aiService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { CheckCircle, Settings, Monitor } from 'lucide-react';
import CrudAgent from './CrudAgent';
import ScreenTakeoverAgent from './ScreenTakeoverAgent';

const AgentSection: React.FC = () => {
  const [agentType, setAgentType] = useState<'crud' | 'screenTakeover'>('crud');
  const [messages, setMessages] = useState<{
    sender: 'user' | 'agent';
    text: string;
    timestamp: Date;
    operationResult?: any;
  }[]>(
    [
      {
        sender: 'agent',
        text: "Hi! I'm your ERP assistant. I can help you create suppliers, RFQs, manage stock, and more. Just tell me what you need!",
        timestamp: new Date()
      }
    ]
  );

  const [input, setInput] = useState('');
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [loading, setLoading] = useState(false);

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = {
      sender: 'user' as const,
      text: input,
      timestamp: new Date()
    };
    setMessages((msgs) => [...msgs, userMessage]);
    setLoading(true);

    try {
      const res = await aiService.chatWithAgent(input, sessionId);

      const agentMessage = {
        sender: 'agent' as const,
        text: res.data.reply,
        timestamp: new Date(),
        operationResult: res.data.operation_result
      };

      setMessages((msgs) => [...msgs, agentMessage]);
      setInput('');
    } catch (e: any) {
      const errorMessage = {
        sender: 'agent' as const,
        text: `Sorry, I encountered an error: ${e.message || 'Something went wrong'}`,
        timestamp: new Date()
      };
      setMessages((msgs) => [...msgs, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const formatOperationResult = (result: any) => {
    if (!result) return null;

    return (
      <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
        <div className="flex items-center gap-2 text-green-800 mb-2">
          <CheckCircle className="h-4 w-4" />
          <span className="font-medium">Operation Completed</span>
        </div>
        <div className="text-sm text-green-700">
          {result.supplier_name && <div><strong>Supplier:</strong> {result.supplier_name}</div>}
          {result.rfq_number && <div><strong>RFQ Number:</strong> {result.rfq_number}</div>}
          {result.batch_no && <div><strong>Batch:</strong> {result.batch_no}</div>}
          {result.supplier_id && <div><strong>ID:</strong> {result.supplier_id}</div>}
          {result.status && <div><strong>Status:</strong> {result.status}</div>}
        </div>
      </div>
    );
  };

  const quickSuggestions = [
    'Add supplier ABC Corp with email test@abc.com',
    'Create RFQ for steel parts deadline 2024-02-15',
    'Add stock for raw materials'
  ];

  return (
    <div className="flex flex-col h-screen max-w-4xl mx-auto space-y-4 text-black">
      {/* Agent Type Selector */}
      <div className="flex gap-4 mb-4">
        {/* Nova button first */}
        <button
          onClick={() => setAgentType('crud')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
            agentType === 'crud'
              ? 'bg-green-50 border-green-200 text-green-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Settings className="h-4 w-4" />
          Nova
        </button>
        <button
          onClick={() => setAgentType('screenTakeover')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
            agentType === 'screenTakeover'
              ? 'bg-blue-50 border-blue-200 text-blue-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Monitor className="h-4 w-4" />
          Screen Agent
        </button>
      </div>

      {/* Nova (CRUD Agent) */}
      {agentType === 'crud' && (
        <CrudAgent />
      )}

      {/* Screen Takeover Agent */}
      {agentType === 'screenTakeover' && (
        <ScreenTakeoverAgent />
      )}
    </div>
  );
};

export default AgentSection;
     
