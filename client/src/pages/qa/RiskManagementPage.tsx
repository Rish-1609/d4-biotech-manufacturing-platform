import React, { useState } from 'react';
import { AlertTriangle, Shield, Calendar } from 'lucide-react';
import RiskRegister from '../../components/risk/RiskRegister';
import RiskMatrix from '../../components/risk/RiskMatrix';
import RiskControls from '../../components/risk/RiskControls';

const RiskManagementPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('register');

  const tabs = [
    { id: 'register', label: 'Risk Register', icon: AlertTriangle },
    { id: 'matrix', label: 'Risk Matrix', icon: Shield },
    { id: 'controls', label: 'Controls', icon: Calendar }
  ];

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Risk Management</h1>
          <p className="text-gray-600">Quality Assurance Risk Assessment & Mitigation</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="flex space-x-8">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-4 px-1 border-b-2 font-medium text-sm transition-colors flex items-center space-x-2 ${
                activeTab === tab.id
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'register' && <RiskRegister />}
        {activeTab === 'matrix' && <RiskMatrix />}
        {activeTab === 'controls' && <RiskControls />}
      </div>
    </div>
  );
};

export default RiskManagementPage;
   
    
   

