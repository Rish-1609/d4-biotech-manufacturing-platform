import React, { useState, useEffect, useRef } from 'react';
import { Zap, Send, Trash2 } from 'lucide-react';
import api from '../../services/api';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  metadata?: {
    intent?: string;
    execution_id?: string;
    supporting_agents?: string[];
    confidence?: number;
  };
}

interface Agent {
  agent_id: string;
  name: string;
  type: string;
  capabilities: string[];
  status: string;
}

const SuperAgentChat: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [conversationId, setConversationId] = useState(`conv_${Date.now()}`);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [systemReady, setSystemReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize
  useEffect(() => {
    initializeChat();
  }, []);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const initializeChat = async () => {
    try {
      setError(null);
      const response = await api.get('http://localhost:5001/chat/status');
      
      if (response.data?.status === 'ready') {
        setSystemReady(true);
        setAgents(response.data.agents?.agents || []);
        
        // Add welcome message
        const welcomeMessage: Message = {
          id: `msg_${Date.now()}`,
          role: 'assistant',
          content: '👋 Welcome to SuperAgent Chat! I can help you with production orders, inventory management, quality checks, finance operations, and more. What would you like to do?',
          timestamp: new Date().toISOString(),
          metadata: {
            intent: 'Welcome',
            supporting_agents: ['master_data', 'production', 'inventory', 'qa', 'finance', 'hr']
          }
        };
        setMessages([welcomeMessage]);
      } else {
        setError('SuperAgent system not ready. Please make sure the backend API is running on port 5001.');
      }
    } catch (err: any) {
      console.error('Failed to initialize chat:', err);
      setError('Cannot connect to SuperAgent API. Make sure the Python agent API is running on http://localhost:5001');
      setSystemReady(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || !systemReady) return;

    // Add user message
    const userMessage: Message = {
      id: `msg_user_${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setLoading(true);
    setError(null);

    try {
      const response = await api.post('http://localhost:5001/chat', {
        message: input,
        conversation_id: conversationId
      });

      if (response.data) {
        const assistantMessage: Message = {
          id: `msg_assistant_${Date.now()}`,
          role: 'assistant',
          content: response.data.summary,
          timestamp: new Date().toISOString(),
          metadata: {
            intent: response.data.intent,
            execution_id: response.data.execution_id,
            supporting_agents: response.data.supporting_agents,
            confidence: response.data.confidence
          }
        };

        setMessages(prev => [...prev, assistantMessage]);
      }
    } catch (err: any) {
      console.error('Error sending message:', err);
      
      const errorMessage: Message = {
        id: `msg_error_${Date.now()}`,
        role: 'assistant',
        content: `⚠️ Error: ${err.response?.data?.detail || err.message || 'Failed to process message'}`,
        timestamp: new Date().toISOString()
      };
      
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = () => {
    if (window.confirm('Clear conversation history?')) {
      setMessages([]);
      setConversationId(`conv_${Date.now()}`);
    }
  };

  if (!systemReady && error) {
    return (
      <div className="flex flex-col h-full gap-4 text-black">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <h3 className="font-semibold text-red-900 mb-2">⚠️ Connection Error</h3>
          <p className="text-sm text-red-700 mb-3">{error}</p>
          <p className="text-sm text-red-600 mb-3">
            <strong>To fix:</strong> Make sure the backend is running:
          </p>
          <code className="block bg-red-100 p-2 rounded text-xs text-red-800 mb-3">
            cd server && npm run dev
          </code>
          <Button 
            variant="primary" 
            onClick={initializeChat}
            className="w-full"
          >
            Retry Connection
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-white rounded-lg">
      {/* Header */}
      <div className="px-4 py-3 border-b bg-gradient-to-r from-purple-600 to-indigo-600 text-white rounded-t-lg">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            <h2 className="font-semibold">SuperAgent (LLM Powered)</h2>
          </div>
          <button
            onClick={handleClearHistory}
            className="p-1 hover:bg-white/20 rounded text-sm"
            title="Clear history"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs opacity-90 mt-1">
          6 specialist agents ready • Orchestration enabled
        </p>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full opacity-50">
            <p className="text-center text-sm">Loading...</p>
          </div>
        ) : (
          messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-xs px-4 py-2 rounded-lg text-sm break-words ${
                  msg.role === 'user'
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 text-gray-900'
                }`}
              >
                <p>{msg.content}</p>

                {/* Show metadata for assistant messages */}
                {msg.role === 'assistant' && msg.metadata && (
                  <div className={`mt-2 pt-2 border-t text-xs space-y-1 ${
                    msg.role === 'user' ? 'border-blue-400' : 'border-gray-300'
                  }`}>
                    {msg.metadata.intent && (
                      <div className="opacity-75">
                        <strong>Intent:</strong> {msg.metadata.intent}
                      </div>
                    )}
                    {msg.metadata.confidence && (
                      <div className="opacity-75">
                        <strong>Confidence:</strong> {(msg.metadata.confidence * 100).toFixed(0)}%
                      </div>
                    )}
                    {msg.metadata.supporting_agents && msg.metadata.supporting_agents.length > 0 && (
                      <div className="opacity-75">
                        <strong>Agents:</strong> {msg.metadata.supporting_agents.join(', ')}
                      </div>
                    )}
                  </div>
                )}

                <p className={`text-xs mt-1 opacity-50 ${
                  msg.role === 'user' ? 'text-blue-200' : 'text-gray-500'
                }`}>
                  {new Date(msg.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
              <div className="flex gap-1">
                <span className="animate-bounce">●</span>
                <span className="animate-bounce" style={{ animationDelay: '0.1s' }}>●</span>
                <span className="animate-bounce" style={{ animationDelay: '0.2s' }}>●</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Agents Status */}
      {agents.length > 0 && (
        <div className="px-4 py-2 border-t bg-gray-50">
          <p className="text-xs font-semibold text-gray-600 mb-2">Active Agents:</p>
          <div className="flex flex-wrap gap-2">
            {agents.slice(0, 6).map((agent) => (
              <span
                key={agent.agent_id}
                className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded"
                title={agent.capabilities.join(', ')}
              >
                {agent.type}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className="p-4 border-t bg-white rounded-b-lg">
        <div className="flex gap-2">
          <Input
            type="text"
            value={input}
            onChange={(e: any) => setInput(e.target.value)}
            placeholder="Ask SuperAgent anything..."
            disabled={loading || !systemReady}
            className="flex-1"
          />
          <Button
            type="submit"
            disabled={loading || !systemReady || !input.trim()}
            className="flex items-center gap-2"
          >
            <Send className="h-4 w-4" />
          </Button>
        </div>
      </form>
    </div>
  );
};

export default SuperAgentChat;
