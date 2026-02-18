"""
Chat UI Integration Guide for D4 Frontend

This file shows how to integrate the SuperAgent chat system into the D4 Manufacturing Platform frontend.
"""

import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';

// ===== Types =====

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

interface ChatResponse {
  conversation_id: string;
  intent: string;
  workflow: string;
  execution_id: string;
  summary: string;
  confidence: number;
  supporting_agents: string[];
  next_steps: string[];
}

interface AgentStatus {
  agent_id: string;
  name: string;
  type: string;
  capabilities: string[];
  status: string;
}

// ===== API Service =====

class SuperAgentChatService {
  private baseURL: string = 'http://localhost:5000';

  async sendMessage(message: string, conversationId?: string): Promise<ChatResponse> {
    const response = await axios.post<ChatResponse>(`${this.baseURL}/chat`, {
      message,
      conversation_id: conversationId
    });
    return response.data;
  }

  async getHistory(limit: number = 50): Promise<Message[]> {
    const response = await axios.get(`${this.baseURL}/chat/history`, {
      params: { limit }
    });
    return response.data.messages;
  }

  async getTaskHistory(limit: number = 20): Promise<any[]> {
    const response = await axios.get(`${this.baseURL}/chat/task-history`, {
      params: { limit }
    });
    return response.data.tasks;
  }

  async clearHistory(): Promise<void> {
    await axios.delete(`${this.baseURL}/chat/clear`);
  }

  async getChatStatus(): Promise<any> {
    const response = await axios.get(`${this.baseURL}/chat/status`);
    return response.data;
  }

  async getAgents(): Promise<AgentStatus[]> {
    const response = await axios.get(`${this.baseURL}/agents`);
    return response.data.agents;
  }
}

const chatService = new SuperAgentChatService();

// ===== Main Chat Component =====

export interface ChatInterfaceProps {
  theme?: 'light' | 'dark';
  height?: string;
  showAgentStatus?: boolean;
  onMessageSent?: (message: string, response: ChatResponse) => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  theme = 'light',
  height = '600px',
  showAgentStatus = true,
  onMessageSent
}) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [conversationId, setConversationId] = useState<string>('');
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [chatStatus, setChatStatus] = useState<any>(null);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Initialize
  useEffect(() => {
    initializeChat();
  }, []);

  const initializeChat = async () => {
    try {
      const status = await chatService.getChatStatus();
      setChatStatus(status);
      setAgents(status.agents?.agents || []);

      // Load conversation history
      const history = await chatService.getHistory(20);
      setMessages(
        history.map((msg, idx) => ({
          id: `msg_${idx}`,
          role: msg.role,
          content: msg.content,
          timestamp: msg.timestamp
        }))
      );

      // Generate conversation ID
      setConversationId(`conv_${Date.now()}`);
    } catch (error) {
      console.error('Failed to initialize chat:', error);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!input.trim()) return;

    // Add user message
    const userMessage: Message = {
      id: `msg_${messages.length}`,
      role: 'user',
      content: input,
      timestamp: new Date().toISOString()
    };

    setMessages([...messages, userMessage]);
    setInput('');
    setLoading(true);

    try {
      const response = await chatService.sendMessage(input, conversationId);

      // Add assistant response
      const assistantMessage: Message = {
        id: `msg_${messages.length + 1}`,
        role: 'assistant',
        content: response.summary,
        timestamp: new Date().toISOString(),
        metadata: {
          intent: response.intent,
          execution_id: response.execution_id,
          supporting_agents: response.supporting_agents,
          confidence: response.confidence
        }
      };

      setMessages(prev => [...prev, assistantMessage]);

      if (onMessageSent) {
        onMessageSent(input, response);
      }
    } catch (error: any) {
      console.error('Failed to send message:', error);

      const errorMessage: Message = {
        id: `msg_${messages.length + 1}`,
        role: 'assistant',
        content: `Error: ${error.response?.data?.detail || 'Failed to process message'}`,
        timestamp: new Date().toISOString()
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleClearHistory = async () => {
    if (window.confirm('Clear conversation history?')) {
      try {
        await chatService.clearHistory();
        setMessages([]);
      } catch (error) {
        console.error('Failed to clear history:', error);
      }
    }
  };

  const themeClasses = {
    container: theme === 'dark'
      ? 'bg-gray-900 text-white'
      : 'bg-white text-gray-900',
    messageUser: theme === 'dark'
      ? 'bg-blue-600 text-white'
      : 'bg-blue-500 text-white',
    messageAssistant: theme === 'dark'
      ? 'bg-gray-700 text-white'
      : 'bg-gray-200 text-gray-900',
    input: theme === 'dark'
      ? 'bg-gray-800 text-white border-gray-700'
      : 'bg-white text-gray-900 border-gray-300'
  };

  return (
    <div className={`flex flex-col ${themeClasses.container} rounded-lg border`} style={{ height }}>
      {/* Header */}
      <div className={`p-4 border-b ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold">🤖 SuperAgent Chat</h2>
            <p className="text-sm opacity-75">
              {chatStatus?.status === 'ready'
                ? `${agents.length} agents ready`
                : 'Initializing...'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className={`px-3 py-1 rounded text-sm ${
                theme === 'dark'
                  ? 'bg-gray-700 hover:bg-gray-600'
                  : 'bg-gray-200 hover:bg-gray-300'
              }`}
            >
              {showHistory ? 'Hide' : 'History'}
            </button>
            <button
              onClick={handleClearHistory}
              className="px-3 py-1 rounded text-sm bg-red-500 hover:bg-red-600 text-white"
            >
              Clear
            </button>
          </div>
        </div>
      </div>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full opacity-50">
            <div className="text-center">
              <p className="text-lg font-semibold mb-2">👋 Welcome to SuperAgent Chat</p>
              <p className="text-sm">Start by asking about creating orders, checking inventory, or other tasks.</p>
            </div>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg break-words ${
                  message.role === 'user'
                    ? themeClasses.messageUser
                    : themeClasses.messageAssistant
                }`}
              >
                <p className="text-sm">{message.content}</p>

                {/* Metadata (if assistant response) */}
                {message.metadata && (
                  <div className={`mt-2 pt-2 text-xs border-t ${
                    message.role === 'user'
                      ? 'border-blue-400'
                      : theme === 'dark'
                      ? 'border-gray-600'
                      : 'border-gray-300'
                  }`}>
                    <p>
                      <strong>Intent:</strong> {message.metadata.intent}
                    </p>
                    <p>
                      <strong>Confidence:</strong> {(message.metadata.confidence * 100).toFixed(0)}%
                    </p>
                    {message.metadata.supporting_agents?.length > 0 && (
                      <p>
                        <strong>Agents:</strong> {message.metadata.supporting_agents.join(', ')}
                      </p>
                    )}
                    <p className="text-xs opacity-75 mt-1">
                      ID: {message.metadata.execution_id?.substring(0, 12)}...
                    </p>
                  </div>
                )}

                <p className={`text-xs mt-1 opacity-50`}>
                  {new Date(message.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
          ))
        )}

        {loading && (
          <div className="flex justify-start">
            <div className={`px-4 py-2 rounded-lg ${themeClasses.messageAssistant}`}>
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

      {/* Agent Status (Optional) */}
      {showAgentStatus && agents.length > 0 && (
        <div className={`px-4 py-2 border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
          <p className="text-xs font-semibold opacity-75 mb-2">Active Agents:</p>
          <div className="flex flex-wrap gap-2">
            {agents.map((agent) => (
              <span
                key={agent.agent_id}
                className={`text-xs px-2 py-1 rounded ${
                  theme === 'dark'
                    ? 'bg-gray-700'
                    : 'bg-gray-200'
                }`}
              >
                {agent.type}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Input Area */}
      <form onSubmit={handleSendMessage} className={`p-4 border-t ${theme === 'dark' ? 'border-gray-700' : 'border-gray-200'}`}>
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask SuperAgent anything..."
            disabled={loading}
            className={`flex-1 px-4 py-2 rounded border ${themeClasses.input} focus:outline-none focus:ring-2 focus:ring-blue-500`}
          />
          <button
            type="submit"
            disabled={loading || !input.trim()}
            className="px-6 py-2 rounded bg-blue-500 hover:bg-blue-600 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? '...' : 'Send'}
          </button>
        </div>
      </form>
    </div>
  );
};

// ===== Sidebar Component for Multi-Chat =====

export const AgentPanel: React.FC = () => {
  const [agents, setAgents] = useState<AgentStatus[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAgents();
  }, []);

  const loadAgents = async () => {
    try {
      const response = await chatService.getAgents();
      setAgents(response);
    } catch (error) {
      console.error('Failed to load agents:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="p-4">Loading agents...</div>;
  }

  return (
    <div className="w-64 bg-gray-100 border-r p-4">
      <h3 className="text-lg font-bold mb-4">Specialist Agents</h3>
      <div className="space-y-4">
        {agents.map((agent) => (
          <div
            key={agent.agent_id}
            className="bg-white rounded-lg p-3 border"
          >
            <p className="font-semibold text-sm">{agent.name}</p>
            <p className="text-xs text-gray-600 mb-2">{agent.type}</p>
            <div className="flex flex-wrap gap-1">
              {agent.capabilities.slice(0, 3).map((cap, idx) => (
                <span
                  key={idx}
                  className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded"
                >
                  {cap}
                </span>
              ))}
              {agent.capabilities.length > 3 && (
                <span className="text-xs bg-gray-100 text-gray-800 px-2 py-1 rounded">
                  +{agent.capabilities.length - 3}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ===== Demo Page =====

export const ChatDemoPage: React.FC = () => {
  const [lastResponse, setLastResponse] = useState<ChatResponse | null>(null);

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <AgentPanel />

      {/* Main Chat */}
      <div className="flex-1 flex flex-col p-4">
        <div className="mb-4">
          <h1 className="text-3xl font-bold mb-2">SuperAgent Chat Interface</h1>
          <p className="text-gray-600">
            Chat with the LLM-powered orchestrator to automate D4 Manufacturing tasks
          </p>
        </div>

        {/* Chat Component */}
        <ChatInterface
          height="calc(100vh - 200px)"
          showAgentStatus={true}
          onMessageSent={(message, response) => setLastResponse(response)}
        />

        {/* Last Response Debug Info */}
        {lastResponse && (
          <div className="mt-4 bg-white rounded-lg p-4 border">
            <h3 className="font-bold mb-2">Last Execution</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <div>
                <span className="font-semibold">Execution ID:</span>
                <p className="text-gray-600">{lastResponse.execution_id}</p>
              </div>
              <div>
                <span className="font-semibold">Workflow:</span>
                <p className="text-gray-600">{lastResponse.workflow}</p>
              </div>
              <div>
                <span className="font-semibold">Confidence:</span>
                <p className="text-gray-600">{(lastResponse.confidence * 100).toFixed(0)}%</p>
              </div>
              <div>
                <span className="font-semibold">Agents Used:</span>
                <p className="text-gray-600">{lastResponse.supporting_agents.join(', ')}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChatInterface;
