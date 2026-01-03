import React, { useState, useEffect, useRef } from 'react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Send, Search, Database, BarChart, Brain, Bot, ChevronLeft } from 'lucide-react';
import AnalyticsAgent from './AnalyticsAgent';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface ChatMessage {
  id: string;
  sender: 'user' | 'sage';
  text: string;
  timestamp: Date;
  suggestions?: string[];
}

const AskSection: React.FC = () => {
  const [activeBot, setActiveBot] = useState<'rag' | 'nexa'>('rag');
  
  // RAG Chat state (Nova-style)
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(window?.innerWidth < 768);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Responsive handling
  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!hasWelcomed && activeBot === 'rag') {
      sendInitialMessage();
    }
  }, [hasWelcomed, activeBot]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendInitialMessage = async () => {
    if (hasWelcomed) return;
    
    setLoading(true);
    try {
      const result = await api.post('/ai-insights/rag-chat', {
        message: 'Hello',
        sessionId
      });
      
      if (result.data.success) {
        const sageMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'sage',
          text: result.data.data.reply,
          timestamp: new Date(),
          suggestions: result.data.data.suggestions
        };
        setMessages([sageMessage]);
        setHasWelcomed(true);
      }
    } catch (error) {
      console.error('Failed to get welcome message:', error);
      // Fallback welcome message
      setMessages([{
        id: Date.now().toString(),
        sender: 'sage',
        text: "Hello! I'm Sage, your intelligent data assistant 🧠\n\nI can answer any questions about your manufacturing data. Ask me anything!",
        timestamp: new Date(),
        suggestions: [
          "Who is my best performing supplier?",
          "What items are running low in stock?",
          "Show me recent purchase orders"
        ]
      }]);
      setHasWelcomed(true);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageText = input;
    setInput('');
    setLoading(true);

    try {
      const result = await api.post('/ai-insights/rag-chat', {
        message: messageText,
        sessionId
      });

      if (result.data.success) {
        const sageMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'sage',
          text: result.data.data.reply,
          timestamp: new Date(),
          suggestions: result.data.data.suggestions
        };
        setMessages(prev => [...prev, sageMessage]);
      }
    } catch (error: any) {
      console.error('Chat error:', error);
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'sage',
        text: 'Sorry, I encountered an error while processing your question. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
  };

  const Message: React.FC<{ message: ChatMessage }> = ({ message }) => (
    <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[85%] ${
          message.sender === 'user'
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 text-gray-900'
        } px-4 py-2 rounded-lg`}
      >
        {message.sender === 'sage' && (
          <div className="flex items-center gap-2 mb-1">
            <Brain className="h-4 w-4 text-blue-600" />
            <span className="text-xs font-medium text-blue-600">Sage AI</span>
          </div>
        )}
        <div className="whitespace-pre-wrap">{message.text}</div>
        
        {/* Suggestions */}
        {message.suggestions && message.suggestions.length > 0 && (
          <div className="mt-3 space-y-2">
            <div className="text-xs text-blue-600 font-medium">Try asking:</div>
            {message.suggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => handleSuggestionClick(suggestion)}
                className="block w-full text-left text-xs bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg px-3 py-2 text-blue-700 transition-colors"
                disabled={loading}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}
        
        <div className="text-xs opacity-70 mt-1">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6 h-full">
      {/* Bot Tab Selector */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setActiveBot('rag')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
            activeBot === 'rag'
              ? 'bg-blue-50 border-blue-200 text-blue-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <Brain className="h-4 w-4" />
          Sage (AI Assistant)
        </button>
        <button
          onClick={() => setActiveBot('nexa')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg border transition-colors ${
            activeBot === 'nexa'
              ? 'bg-purple-50 border-purple-200 text-purple-700'
              : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}
        >
          <BarChart className="h-4 w-4" />
          Nexa (Analytics)
        </button>
      </div>

      {/* Sage AI Chat (RAG) */}
      {activeBot === 'rag' && (
        <div className="flex flex-col h-[calc(100vh-12rem)]">
          {/* Header */}
          <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg border mb-4">
            <Brain className="h-6 w-6 text-blue-600" />
            <div>
              <h3 className="font-semibold text-gray-900">Sage AI - Chat Assistant</h3>
              <p className="text-sm text-gray-600">
                Ask questions about your manufacturing data
              </p>
            </div>
          </div>

          {/* Chat Messages */}
          <div className="flex-1 bg-white border rounded-lg p-4 overflow-y-auto">
            {messages.map((message) => (
              <Message key={message.id} message={message} />
            ))}
            {loading && (
              <div className="flex justify-start mb-4">
                <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
                  <div className="flex items-center gap-2">
                    <Brain className="h-4 w-4 text-blue-600" />
                    <span className="text-xs font-medium text-blue-600">Sage AI</span>
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="animate-spin h-4 w-4 border-2 border-blue-500 border-t-transparent rounded-full"></div>
                    <span>Analyzing your data...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat Input */}
          <div className="sticky bottom-0 bg-white border-t px-4 py-3">
            <form
              className="flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                sendMessage();
              }}
            >
              <Input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything about your data - suppliers, inventory, orders, performance..."
                className="flex-1 text-black"
                disabled={loading}
              />
              <Button type="submit" loading={loading} disabled={!input.trim()}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
            
            {/* Quick Access Buttons */}
            <div className="flex flex-wrap gap-2 mt-2">
              {[
                "Best suppliers",
                "Low stock items", 
                "Recent orders",
                "Performance issues"
              ].map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => setInput(suggestion)}
                  className="px-3 py-1 text-xs bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-full text-blue-700 transition-colors"
                  disabled={loading}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Nexa Analytics Agent */}
      {activeBot === 'nexa' && (
        <AnalyticsAgent />
      )}
    </div>
  );
};

export default AskSection;

