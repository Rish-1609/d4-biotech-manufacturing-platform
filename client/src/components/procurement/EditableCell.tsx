import React, { useState } from 'react';
import { Edit2 } from 'lucide-react';

interface EditableCellProps {
  value: any;
  onChange: (value: any) => void;
  type?: 'text' | 'number';
  min?: number;
  max?: number;
}

const EditableCell: React.FC<EditableCellProps> = ({ 
  value, 
  onChange, 
  type = 'text',
  min,
  max
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [tempValue, setTempValue] = useState(value);

  const handleEdit = () => {
    setTempValue(value);
    setIsEditing(true);
  };

  const handleSave = () => {
    let newValue = tempValue;
    
    if (type === 'number') {
      newValue = Number(tempValue);
      if (min !== undefined && newValue < min) newValue = min;
      if (max !== undefined && newValue > max) newValue = max;
    }
    
    onChange(newValue);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  return (
    <div className="relative flex items-center justify-center">
      {isEditing ? (
        <input
          className="w-16 p-1 border border-primary-300 rounded focus:outline-none focus:ring-1 focus:ring-primary-500"
          type={type}
          value={tempValue}
          onChange={(e) => setTempValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          autoFocus
          min={min}
          max={max}
        />
      ) : (
        <div 
          className="flex items-center cursor-pointer group"
          onClick={handleEdit}
        >
          <span>{value}</span>
          <Edit2 
            className="h-3 w-3 ml-1 text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity"
          />
        </div>
      )}
    </div>
  );
};

export default EditableCell;
