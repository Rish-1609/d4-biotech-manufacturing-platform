import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Info, Calendar, Clock } from 'lucide-react';
import Badge from '../ui/Badge';

interface GanttTask {
  id: string;
  name: string;
  startDate: Date;
  endDate: Date;
  progress: number;
  status: string;
  priority?: string;
  assignedTo?: string;
  type: 'batch' | 'job';
  metadata?: any;
}

interface GanttChartProps {
  tasks: GanttTask[];
  onTaskClick?: (task: GanttTask) => void;
  onTaskMove?: (taskId: string, newStartDate: Date, newEndDate: Date) => void;
  viewMode?: 'day' | 'week' | 'month';
  currentDate?: Date;
}

const GanttChart: React.FC<GanttChartProps> = ({
  tasks,
  onTaskClick,
  onTaskMove,
  viewMode = 'week',
  currentDate: initialDate
}) => {
  const [currentDate, setCurrentDate] = useState(initialDate || new Date());
  const [draggedTask, setDraggedTask] = useState<string | null>(null);
  const chartRef = useRef<HTMLDivElement>(null);

  // Update currentDate when prop changes
  useEffect(() => {
    if (initialDate) {
      setCurrentDate(initialDate);
    }
  }, [initialDate]);

  const getDaysInView = () => {
    if (viewMode === 'day') return 7; // Show 7 days
    if (viewMode === 'week') return 14; // Show 2 weeks (14 days)
    return 30; // Show ~1 month
  };

  const getViewStart = (date: Date) => {
    const d = new Date(date);
    if (viewMode === 'day' || viewMode === 'week') {
      // Start from Sunday
      const day = d.getDay();
      d.setDate(d.getDate() - day);
    } else {
      // Start from 1st of month
      d.setDate(1);
    }
    d.setHours(0, 0, 0, 0);
    return d;
  };

  const getDateColumns = () => {
    const start = getViewStart(currentDate);
    const days = getDaysInView();
    const columns: Date[] = [];
    
    for (let i = 0; i < days; i++) {
      const date = new Date(start);
      date.setDate(start.getDate() + i);
      columns.push(date);
    }
    
    return columns;
  };

  const dateColumns = getDateColumns();
  const viewStart = dateColumns[0];
  const viewEnd = dateColumns[dateColumns.length - 1];

  const getTaskPosition = (task: GanttTask) => {
    const totalDays = getDaysInView();
    const startDiff = Math.floor((task.startDate.getTime() - viewStart.getTime()) / (1000 * 60 * 60 * 24));
    const endDiff = Math.floor((task.endDate.getTime() - viewStart.getTime()) / (1000 * 60 * 60 * 24));
    
    const left = Math.max(0, (startDiff / totalDays) * 100);
    const width = Math.min(100 - left, ((endDiff - startDiff + 1) / totalDays) * 100);
    
    return { left: `${left}%`, width: `${width}%` };
  };

  const handleDragStart = (e: React.DragEvent, taskId: string) => {
    setDraggedTask(taskId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (e: React.DragEvent, columnDate: Date) => {
    e.preventDefault();
    
    if (!draggedTask || !onTaskMove) {
      setDraggedTask(null);
      return;
    }

    const task = tasks.find(t => t.id === draggedTask);
    if (!task) {
      setDraggedTask(null);
      return;
    }

    const duration = Math.ceil((task.endDate.getTime() - task.startDate.getTime()) / (1000 * 60 * 60 * 24));
    const newStartDate = new Date(columnDate);
    const newEndDate = new Date(columnDate);
    newEndDate.setDate(newEndDate.getDate() + duration);

    onTaskMove(draggedTask, newStartDate, newEndDate);
    setDraggedTask(null);
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    
    if (viewMode === 'day') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 7 : -7));
    } else if (viewMode === 'week') {
      newDate.setDate(currentDate.getDate() + (direction === 'next' ? 14 : -14));
    } else {
      newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    
    setCurrentDate(newDate);
  };

  const getStatusColor = (status: string) => {
    const statusMap: Record<string, string> = {
      'completed': 'bg-green-500',
      'in-progress': 'bg-blue-500',
      'planned': 'bg-gray-400',
      'qc-hold': 'bg-orange-500',
      'critical': 'bg-red-500',
    };
    return statusMap[status] || 'bg-gray-400';
  };

  const getBadgeVariant = (status: string): 'green' | 'blue' | 'gray' | 'orange' | 'red' => {
    const variantMap: Record<string, 'green' | 'blue' | 'gray' | 'orange' | 'red'> = {
      'completed': 'green',
      'in-progress': 'blue',
      'planned': 'gray',
      'qc-hold': 'orange',
      'critical': 'red',
    };
    return variantMap[status] || 'gray';
  };

  const isToday = (date: Date) => {
    const today = new Date();
    return date.toDateString() === today.toDateString();
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200">
      {/* Header */}
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Calendar className="w-5 h-5" />
            Production Schedule - Gantt Chart
          </h2>
          <p className="text-sm text-gray-600 mt-1">
            {viewStart.toLocaleDateString()} - {viewEnd.toLocaleDateString()}
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button
            onClick={() => navigateDate('prev')}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          
          <button
            onClick={() => setCurrentDate(new Date())}
            className="px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            Today
          </button>
          
          <button
            onClick={() => navigateDate('next')}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>
      </div>

      {/* Chart Container */}
      <div className="overflow-x-auto" ref={chartRef}>
        <div className="min-w-[1200px]">
          {/* Date Header */}
          <div className="flex border-b border-gray-200 bg-gray-50">
            <div className="w-64 px-4 py-3 font-medium text-gray-700 border-r border-gray-200">
              Task Name
            </div>
            <div className="flex-1 flex">
              {dateColumns.map((date, idx) => (
                <div
                  key={idx}
                  className={`flex-1 px-2 py-3 text-center border-r border-gray-200 ${
                    isToday(date) ? 'bg-blue-50' : ''
                  }`}
                  onDragOver={handleDragOver}
                  onDrop={(e) => handleDrop(e, date)}
                >
                  <div className="text-xs font-medium text-gray-600">
                    {date.toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className={`text-sm ${isToday(date) ? 'font-bold text-blue-600' : 'text-gray-900'}`}>
                    {date.getDate()}
                  </div>
                  {date.getDate() === 1 && (
                    <div className="text-xs text-gray-500">
                      {date.toLocaleDateString('en-US', { month: 'short' })}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Tasks */}
          <div className="divide-y divide-gray-200">
            {tasks.length === 0 ? (
              <div className="p-12 text-center text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No tasks scheduled in this time period</p>
              </div>
            ) : (
              tasks.map((task) => {
                const position = getTaskPosition(task);
                const isInView = task.startDate <= viewEnd && task.endDate >= viewStart;
                
                if (!isInView) return null;

                return (
                  <div key={task.id} className="flex hover:bg-gray-50 transition-colors">
                    {/* Task Name Column */}
                    <div className="w-64 px-4 py-4 border-r border-gray-200">
                      <div className="font-medium text-gray-900 text-sm truncate">
                        {task.name}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        <Badge variant={getBadgeVariant(task.status)} className="text-xs">
                          {task.status}
                        </Badge>
                        {task.type === 'batch' && (
                          <span className="text-xs text-gray-500">Batch</span>
                        )}
                        {task.type === 'job' && (
                          <span className="text-xs text-gray-500">Job</span>
                        )}
                      </div>
                    </div>

                    {/* Timeline Bar */}
                    <div className="flex-1 py-2 px-2 relative">
                      <div
                        draggable={!!onTaskMove}
                        onDragStart={(e) => handleDragStart(e, task.id)}
                        onClick={() => onTaskClick?.(task)}
                        className={`
                          absolute top-2 h-10 rounded-lg cursor-pointer
                          transition-all hover:shadow-lg
                          ${getStatusColor(task.status)}
                          ${draggedTask === task.id ? 'opacity-50' : 'opacity-90'}
                          ${onTaskMove ? 'cursor-move' : ''}
                        `}
                        style={position}
                      >
                        <div className="h-full flex items-center px-3 text-white">
                          <div className="flex-1 min-w-0">
                            <div className="text-xs font-medium truncate">
                              {task.name}
                            </div>
                            <div className="text-xs opacity-90">
                              {task.progress}% complete
                            </div>
                          </div>
                          {onTaskClick && (
                            <Info className="w-4 h-4 ml-2 opacity-70" />
                          )}
                        </div>
                        
                        {/* Progress Bar */}
                        <div className="absolute bottom-0 left-0 h-1 bg-white bg-opacity-30 w-full rounded-b-lg overflow-hidden">
                          <div 
                            className="h-full bg-white bg-opacity-60"
                            style={{ width: `${task.progress}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center gap-6 text-xs">
          <span className="font-medium text-gray-700">Status:</span>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-gray-400"></div>
            <span className="text-gray-600">Planned</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-blue-500"></div>
            <span className="text-gray-600">In Progress</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-green-500"></div>
            <span className="text-gray-600">Completed</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded bg-orange-500"></div>
            <span className="text-gray-600">On Hold</span>
          </div>
          {onTaskMove && (
            <div className="ml-auto flex items-center gap-2 text-blue-600">
              <Clock className="w-4 h-4" />
              <span>Drag tasks to reschedule</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default GanttChart;
