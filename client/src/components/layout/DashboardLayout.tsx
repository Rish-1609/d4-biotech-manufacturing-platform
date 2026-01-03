import React, { useState, useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import { Brain } from 'lucide-react';
import AIAssistantPanel from '../ai/AIAssistantPanel';

const DashboardLayout: React.FC = () => {
  const [assistantOpen, setAssistantOpen] = useState(false);
  const panelWidthPx = useMemo(() => 420, []);

  return (
    <div className="flex h-screen bg-gray-100 relative">
      <Sidebar />
      <main
        className="flex-1 overflow-y-auto transition-all duration-300 ease-in-out"
        style={{ marginRight: assistantOpen ? panelWidthPx : 0 }}
      >
        <div className="p-6">
          <Outlet />
        </div>
      </main>

      {/* Floating launcher button */}
      {!assistantOpen && (
        <button
          aria-label="Open AI Assistant"
          onClick={() => setAssistantOpen(true)}
          className="fixed bottom-6 right-6 z-50 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-lg w-14 h-14 flex items-center justify-center"
        >
          <Brain className="h-6 w-6" />
        </button>
      )}

      {/* Slide-in assistant panel */}
      <AIAssistantPanel isOpen={assistantOpen} onClose={() => setAssistantOpen(false)} />
    </div>
  );
};

export default DashboardLayout;