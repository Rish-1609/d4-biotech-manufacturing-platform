import React from 'react';

type TabsProps = {
  tabs: { id: string; label: string }[];
  activeId: string;
  onChange: (id: string) => void;
};

const Tabs: React.FC<TabsProps> = ({ tabs, activeId, onChange }) => {
  return (
    <div className="flex border-b border-gray-200">
      {tabs.map((t) => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          className={`px-4 py-2 text-sm font-medium -mb-px border-b-2 transition-colors ${
            activeId === t.id ? 'border-primary-600 text-primary-700' : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
};

export default Tabs;


