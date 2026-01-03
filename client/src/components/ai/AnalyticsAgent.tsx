import React, { useState, useEffect, useRef } from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement } from 'chart.js';
import { Pie, Bar, Line } from 'react-chartjs-2';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Send, BarChart, Bot, ChevronLeft, TrendingUp, PieChart } from 'lucide-react';
import api from '../../services/api';
import toast from 'react-hot-toast';

// Register Chart.js components
ChartJS.register(ArcElement, Tooltip, Legend, BarElement, CategoryScale, LinearScale, LineElement, PointElement);

interface ChatMessage {
  id: string;
  sender: 'user' | 'nexa';
  text: string;
  timestamp: Date;
  operation?: string;
  chartData?: any;
}

const AnalyticsAgent: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [activeCharts, setActiveCharts] = useState<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(window?.innerWidth < 768);
  const [viewMode, setViewMode] = useState<'chat' | 'charts'>('chat');

  // Responsive handling
  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setViewMode('chat');
    };
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (activeCharts && isMobile) {
      setViewMode('charts');
    }
  }, [activeCharts, isMobile]);

  useEffect(() => {
    if (!hasWelcomed) {
      setMessages([
        {
          id: Date.now().toString(),
          sender: 'nexa',
          text: "Hey! Welcome to D4-Workspace \n\nI'm Nexa, your analytics assistant.\n\nHow can I help you analyze your data today?",
          timestamp: new Date(),
        },
      ]);
      setHasWelcomed(true);
    }
  }, [hasWelcomed]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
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
      const result = await api.post('/analytics/nexa-chat', {
        message: messageText,
        sessionId
      });

      if (result.data.success) {
        const nexaMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'nexa',
          text: result.data.data.reply,
          timestamp: new Date(),
          operation: result.data.data.operation,
          chartData: result.data.data.chartData
        };

        // Add inline chart component
        if (result.data.data.chartData) {
          nexaMessage.inlineComponent = formatChartData(result.data.data.chartData);
        }

        setMessages(prev => [...prev, nexaMessage]);
      }
    } catch (error: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'nexa',
        text: 'Sorry, I encountered an error while generating your analytics. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const clearCharts = () => {
    setActiveCharts(null);
    if (isMobile) setViewMode('chat');

    const clearMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'nexa',
      text: 'Charts cleared! What other analytics would you like me to generate?',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, clearMessage]);
  };

  const formatChartData = (chartData: any) => {
    if (!chartData) return null;

    return (
      <div className="mt-2 space-y-4">
        {/* Pie Charts */}
        {chartData.categoryPieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.categoryPieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.categoryPieChart.labels,
                  datasets: [{
                    data: chartData.categoryPieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.statusPieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.statusPieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.statusPieChart.labels,
                  datasets: [{
                    data: chartData.statusPieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.categoryValuePieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.categoryValuePieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.categoryValuePieChart.labels,
                  datasets: [{
                    data: chartData.categoryValuePieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.stockLevelsPieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.stockLevelsPieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.stockLevelsPieChart.labels,
                  datasets: [{
                    data: chartData.stockLevelsPieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.rfqStatusPieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.rfqStatusPieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.rfqStatusPieChart.labels,
                  datasets: [{
                    data: chartData.rfqStatusPieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.poStatusPieChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.poStatusPieChart.title}</h4>
            <div className="h-48">
              <Pie
                data={{
                  labels: chartData.poStatusPieChart.labels,
                  datasets: [{
                    data: chartData.poStatusPieChart.data,
                    backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56', '#4BC0C0', '#9966FF']
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'bottom' } }
                }}
              />
            </div>
          </div>
        )}

        {/* Bar Charts */}
        {chartData.ratingBarChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.ratingBarChart.title}</h4>
            <div className="h-48">
              <Bar
                data={{
                  labels: chartData.ratingBarChart.labels,
                  datasets: [{
                    data: chartData.ratingBarChart.data,
                    backgroundColor: '#36A2EB'
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { display: false } }
                }}
              />
            </div>
          </div>
        )}

        {chartData.categoryQuantityChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.categoryQuantityChart.title}</h4>
            <div className="h-48">
              <Bar
                data={{
                  labels: chartData.categoryQuantityChart.labels,
                  datasets: [{
                    data: chartData.categoryQuantityChart.data,
                    backgroundColor: '#36A2EB'
                  }]
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { display: false } }
                }}
              />
            </div>
          </div>
        )}

        {/* Line Charts */}
        {chartData.monthlyTrendsChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.monthlyTrendsChart.title}</h4>
            <div className="h-48">
              <Line
                data={{
                  labels: chartData.monthlyTrendsChart.labels,
                  datasets: chartData.monthlyTrendsChart.datasets.map((dataset: any, index: number) => ({
                    ...dataset,
                    borderColor: index === 0 ? '#FF6384' : '#36A2EB',
                    backgroundColor: index === 0 ? 'rgba(255, 99, 132, 0.2)' : 'rgba(54, 162, 235, 0.2)'
                  }))
                }}
                options={{
                  responsive: true,
                  plugins: { legend: { position: 'top' } }
                }}
              />
            </div>
          </div>
        )}

        {/* Tables */}
        {chartData.topSuppliersChart && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.topSuppliersChart.title}</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Supplier</th>
                    <th className="text-left py-2">Rating</th>
                    <th className="text-left py-2">On-Time Delivery</th>
                    <th className="text-left py-2">Quality Score</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.topSuppliersChart.suppliers.map((supplier: any, index: number) => (
                    <tr key={index} className="border-b">
                      <td className="py-2">{supplier.name}</td>
                      <td className="py-2">{supplier.rating}/5</td>
                      <td className="py-2">{supplier.onTimeDelivery}%</td>
                      <td className="py-2">{supplier.qualityScore}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {chartData.lowStockTable && (
          <div className="bg-white p-3 rounded-lg border">
            <h4 className="font-semibold mb-2">{chartData.lowStockTable.title}</h4>
            <div className="overflow-x-auto">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-2">Item</th>
                    <th className="text-left py-2">Current Stock</th>
                    <th className="text-left py-2">Min Level</th>
                    <th className="text-left py-2">Category</th>
                  </tr>
                </thead>
                <tbody>
                  {chartData.lowStockTable.items.map((item: any, index: number) => (
                    <tr key={index} className="border-b">
                      <td className="py-2">{item.name}</td>
                      <td className="py-2">{item.currentStock}</td>
                      <td className="py-2">{item.minLevel}</td>
                      <td className="py-2">{item.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Insights */}
        {chartData.insights && (
          <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
            <h4 className="font-semibold mb-2 text-blue-800 flex items-center gap-2">
              <TrendingUp className="h-4 w-4" />
              Key Insights
            </h4>
            <div className="space-y-1">
              {chartData.insights.map((insight: string, index: number) => (
                <div key={index} className="text-blue-700 text-sm">• {insight}</div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  const Message: React.FC<{ message: ChatMessage }> = ({ message }) => (
    <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[80%] ${
          message.sender === 'user'
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 text-gray-900'
        } px-4 py-2 rounded-lg`}
      >
        {message.sender === 'nexa' && (
          <div className="flex items-center gap-2 mb-1">
            <BarChart className="h-4 w-4 text-purple-600" />
            <span className="text-xs font-medium text-purple-600">Nexa</span>
          </div>
        )}
        <div className="whitespace-pre-wrap">{message.text}</div>
        {message.inlineComponent && (
          <div className="mt-2">
            {message.inlineComponent}
          </div>
        )}
        <div className="text-xs opacity-70 mt-1">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  );

  const quickSuggestions = [
    'Generate supplier analytics',
    'Show inventory insights',
    'Create procurement dashboard',
    'Analyze supplier performance',
    'Generate complete analytics dashboard'
  ];

  return (
    <div className="flex h-screen max-w-7xl mx-auto gap-6">
      {/* Chat Section */}
      <div className={`flex-1 flex flex-col ${isMobile && viewMode === 'charts' ? 'hidden' : ''}`}>
        {/* Header */}
        <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-purple-50 to-blue-50 rounded-lg border mb-4">
          <BarChart className="h-6 w-6 text-purple-600" />
          <div>
            <h3 className="font-semibold text-gray-900">Analytics Agent - Nexa</h3>
            <p className="text-sm text-gray-600">
              Your AI-powered analytics assistant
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
                  <BarChart className="h-4 w-4 text-purple-600" />
                  <span className="text-xs font-medium text-purple-600">Nexa</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="animate-spin h-4 w-4 border-2 border-purple-500 border-t-transparent rounded-full"></div>
                  <span>Generating analytics...</span>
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
              placeholder="Ask me to generate analytics, charts, or insights..."
              className="flex-1"
              disabled={loading}
            />
            <Button type="submit" loading={loading} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
          
          {/* Quick Suggestions */}
          <div className="flex flex-wrap gap-2 mt-2">
            {quickSuggestions.map((suggestion, index) => (
              <button
                key={index}
                onClick={() => setInput(suggestion)}
                className="px-3 py-1 text-xs bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-full text-purple-700 transition-colors"
                disabled={loading}
              >
                {suggestion}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Charts Panel */}
      {activeCharts && (
        <div className={`${isMobile ? 'w-full' : 'w-2/3'} bg-white border rounded-lg p-6 overflow-y-auto`}>
          {isMobile && (
            <div className="mb-3">
              <button
                className="flex items-center gap-2 text-sm text-gray-600 px-2 py-1 rounded hover:bg-gray-100"
                onClick={() => setViewMode('chat')}
              >
                <ChevronLeft className="h-4 w-4" /> Back to Chat
              </button>
            </div>
          )}
          
          <div className="flex items-center gap-2 mb-6">
            <PieChart className="h-6 w-6 text-purple-600" />
            <h2 className="text-xl font-bold text-gray-900">Analytics Dashboard</h2>
          </div>
          
          {renderCharts()}
        </div>
      )}
    </div>
  );
};

export default AnalyticsAgent;
