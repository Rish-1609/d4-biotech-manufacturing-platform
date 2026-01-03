import React, { useState, useEffect } from 'react';
import { Plus, Calendar, Users, CheckCircle, Clock, AlertTriangle, TrendingUp, CalendarDays } from 'lucide-react';
import QATasksView from '../../components/qa-assignment/QATasksView';
import EmployeeAssignmentsView from '../../components/qa-assignment/EmployeeAssignmentsView';
import CalendarView from '../../components/qa-assignment/CalendarView';

interface OverviewStats {
  totalTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  criticalTasks: number;
  totalEmployees: number;
  availableEmployees: number;
  busyEmployees: number;
  avgWorkload: number;
}

const QAAssignmentTrackerPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState('qa-tasks');
  const [overviewStats, setOverviewStats] = useState<OverviewStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchOverviewStats();
  }, []);

  const fetchOverviewStats = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/qa-assignment/overview');
      const data = await response.json();
      if (data.success) {
        setOverviewStats(data.data);
      }
    } catch (error) {
      console.error('Error fetching overview stats:', error);
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: 'qa-tasks', label: 'QA Tasks', icon: CheckCircle },
    { id: 'calendar', label: 'Calendar View', icon: Calendar },
    { id: 'employee-assignments', label: 'Employee Assignments', icon: Users }
  ];

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">QA Assignment Tracker</h1>
          <p className="text-gray-600">Comprehensive quality assurance team assignments and task management with data tracking</p>
        </div>
        <div className="flex items-center space-x-2">
          <Calendar className="h-5 w-5 text-gray-400" />
          <span className="text-sm text-gray-600">{new Date().toLocaleDateString()}</span>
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

      {/* Overview Cards */}
      {overviewStats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Employee Assignments Tab Stats */}
          {activeTab === 'employee-assignments' ? (
            <>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <Users className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.totalEmployees}</div>
                    <div className="text-sm text-gray-600 font-medium">Total Employees</div>
                    <div className="text-xs text-gray-500">QA/QC team members</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.availableEmployees}</div>
                    <div className="text-sm text-gray-600 font-medium">Available</div>
                    <div className="text-xs text-gray-500">Ready for assignment</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <Clock className="h-8 w-8 text-yellow-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.busyEmployees}</div>
                    <div className="text-sm text-gray-600 font-medium">Busy</div>
                    <div className="text-xs text-gray-500">Currently assigned</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <TrendingUp className="h-8 w-8 text-purple-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.avgWorkload}%</div>
                    <div className="text-sm text-gray-600 font-medium">Avg Workload</div>
                    <div className="text-xs text-gray-500">Team capacity</div>
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* QA Tasks Tab Stats */
            <>
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-blue-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.totalTasks}</div>
                    <div className="text-sm text-gray-600 font-medium">Total Tasks</div>
                    <div className="text-xs text-gray-500">All QA activities</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <Clock className="h-8 w-8 text-yellow-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.inProgressTasks}</div>
                    <div className="text-sm text-gray-600 font-medium">In Progress</div>
                    <div className="text-xs text-gray-500">Currently active</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <CheckCircle className="h-8 w-8 text-green-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.completedTasks}</div>
                    <div className="text-sm text-gray-600 font-medium">Completed</div>
                    <div className="text-xs text-gray-500">Successfully finished</div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <div className="flex items-center">
                  <AlertTriangle className="h-8 w-8 text-red-600" />
                  <div className="ml-4">
                    <div className="text-2xl font-bold text-gray-900">{overviewStats.criticalTasks}</div>
                    <div className="text-sm text-gray-600 font-medium">Critical</div>
                    <div className="text-xs text-gray-500">High priority tasks</div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Tab Content */}
      <div className="mt-6">
        {activeTab === 'qa-tasks' && <QATasksView onStatsUpdate={fetchOverviewStats} />}
        {activeTab === 'calendar' && <CalendarView />}
        {activeTab === 'employee-assignments' && <EmployeeAssignmentsView onStatsUpdate={fetchOverviewStats} />}
      </div>
    </div>
  );
};

export default QAAssignmentTrackerPage;
