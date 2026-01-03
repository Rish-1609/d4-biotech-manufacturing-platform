import React, { useEffect, useState } from 'react';
import { Calendar, Package, Clock, AlertCircle, User, CheckCircle2 } from 'lucide-react';
import api from '../../services/api';
import GanttChart from '../../components/production/GanttChart';
import Badge from '../../components/ui/Badge';

interface Batch {
  batch_id: string;
  batch_number: string;
  product_name: string;
  product_code: string;
  plant_location: string;
  target_quantity: number;
  uom: string;
  status: string;
  priority: string;
  assigned_to: string;
  planned_start_date: string;
  planned_end_date: string;
  actual_start_date?: string;
  actual_end_date?: string;
  progress_percentage: number;
  calculated_progress?: number;
}

interface Job {
  job_id: string;
  job_number: string;
  production_order?: {
    order_number: string;
  };
  finished_good?: {
    product_name: string;
  };
  status: string;
  quantity?: number;
  schedules?: Array<{
    scheduled_date: string;
    time_from: string;
    time_to: string;
    equipment?: {
      equipment_name: string;
    };
  }>;
}

interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: any;
  type: 'batch' | 'job';
}

const DetailModal: React.FC<DetailModalProps> = ({ isOpen, onClose, item, type }) => {
  if (!isOpen || !item) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto m-4">
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {type === 'batch' ? 'Batch Details' : 'Job Details'}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {type === 'batch' ? item.batch_number : item.job_number}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <span className="text-2xl text-gray-500">&times;</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {type === 'batch' ? (
            <>
              {/* Batch Status */}
              <div className="flex items-center gap-3">
                <Badge variant={
                  item.status === 'completed' ? 'green' :
                  item.status === 'in-progress' ? 'blue' :
                  item.status === 'qc-hold' ? 'orange' : 'gray'
                }>
                  {item.status}
                </Badge>
                <Badge variant={
                  item.priority === 'critical' ? 'red' :
                  item.priority === 'high' ? 'orange' :
                  item.priority === 'medium' ? 'blue' : 'gray'
                }>
                  {item.priority} priority
                </Badge>
              </div>

              {/* Product Information */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Package className="w-5 h-5" />
                  Product Information
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Product Name:</span>
                    <p className="font-medium text-gray-900">{item.product_name}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Product Code:</span>
                    <p className="font-medium text-gray-900">{item.product_code}</p>
                  </div>
                  <div>
                    <span className="text-gray-600">Target Quantity:</span>
                    <p className="font-medium text-gray-900">
                      {item.target_quantity?.toLocaleString()} {item.uom}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Plant Location:</span>
                    <p className="font-medium text-gray-900">{item.plant_location}</p>
                  </div>
                </div>
              </div>

              {/* Schedule Information */}
              <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Schedule
                </h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Planned Start:</span>
                    <p className="font-medium text-gray-900">
                      {new Date(item.planned_start_date).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-600">Planned End:</span>
                    <p className="font-medium text-gray-900">
                      {new Date(item.planned_end_date).toLocaleDateString()}
                    </p>
                  </div>
                  {item.actual_start_date && (
                    <div>
                      <span className="text-gray-600">Actual Start:</span>
                      <p className="font-medium text-blue-600">
                        {new Date(item.actual_start_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                  {item.actual_end_date && (
                    <div>
                      <span className="text-gray-600">Actual End:</span>
                      <p className="font-medium text-green-600">
                        {new Date(item.actual_end_date).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Progress */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600 font-medium">Progress</span>
                  <span className="font-bold text-gray-900">
                    {item.calculated_progress || item.progress_percentage}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3">
                  <div
                    className="bg-blue-600 h-3 rounded-full transition-all"
                    style={{ width: `${item.calculated_progress || item.progress_percentage}%` }}
                  />
                </div>
              </div>

              {/* Assignment */}
              {item.assigned_to && (
                <div className="bg-green-50 rounded-lg p-4">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2 mb-2">
                    <User className="w-5 h-5" />
                    Assignment
                  </h3>
                  <p className="text-sm text-gray-700">{item.assigned_to}</p>
                </div>
              )}

              {/* Notes */}
              {item.notes && (
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Notes</h3>
                  <p className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                    {item.notes}
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              {/* Job Information */}
              <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                <h3 className="font-semibold text-gray-900">Job Information</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Job Number:</span>
                    <p className="font-medium text-gray-900">{item.job_number}</p>
                  </div>
                  {item.production_order && (
                    <div>
                      <span className="text-gray-600">Order Number:</span>
                      <p className="font-medium text-gray-900">
                        {item.production_order.order_number}
                      </p>
                    </div>
                  )}
                  {item.finished_good && (
                    <div className="col-span-2">
                      <span className="text-gray-600">Product:</span>
                      <p className="font-medium text-gray-900">
                        {item.finished_good.product_name}
                      </p>
                    </div>
                  )}
                  {item.quantity && (
                    <div>
                      <span className="text-gray-600">Quantity:</span>
                      <p className="font-medium text-gray-900">
                        {item.quantity.toLocaleString()}
                      </p>
                    </div>
                  )}
                  <div>
                    <span className="text-gray-600">Status:</span>
                    <div className="mt-1">
                      <Badge variant={
                        item.status === 'COMPLETED' ? 'green' :
                        item.status === 'IN_PROGRESS' ? 'blue' : 'gray'
                      }>
                        {item.status}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              {/* Schedule */}
              {item.schedules && item.schedules.length > 0 && (
                <div className="bg-blue-50 rounded-lg p-4 space-y-3">
                  <h3 className="font-semibold text-gray-900 flex items-center gap-2">
                    <Clock className="w-5 h-5" />
                    Schedule
                  </h3>
                  {item.schedules.map((schedule: any, idx: number) => (
                    <div key={idx} className="text-sm space-y-2">
                      <div>
                        <span className="text-gray-600">Date:</span>
                        <p className="font-medium text-gray-900">
                          {new Date(schedule.scheduled_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div>
                        <span className="text-gray-600">Time:</span>
                        <p className="font-medium text-gray-900">
                          {schedule.time_from} - {schedule.time_to}
                        </p>
                      </div>
                      {schedule.equipment && (
                        <div>
                          <span className="text-gray-600">Equipment:</span>
                          <p className="font-medium text-gray-900">
                            {schedule.equipment.equipment_name}
                          </p>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4">
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

const EnhancedJobScheduling: React.FC = () => {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [selectedType, setSelectedType] = useState<'batch' | 'job'>('batch');
  const [selectedYear, setSelectedYear] = useState<number>(new Date().getFullYear());
  const [selectedMonth, setSelectedMonth] = useState<number>(new Date().getMonth());

  useEffect(() => {
    console.log('🚀 EnhancedJobScheduling component mounted - fetching data...');
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      console.log('🔄 Fetching batches and jobs...');
      
      const [batchesRes, jobsRes] = await Promise.all([
        api.get('/production-workspace/batches'),
        api.get('/production/jobs').catch(err => {
          console.warn('Jobs API failed, continuing without jobs:', err.message);
          return { data: { data: [] } };
        })
      ]);

      console.log('📦 Batches API Response:', batchesRes.data);
      console.log('📋 Jobs API Response:', jobsRes.data);

      const fetchedBatches = batchesRes.data.data || [];
      const fetchedJobs = jobsRes.data.data || [];
      
      console.log('✅ Fetched batches:', fetchedBatches.length, fetchedBatches);
      console.log('✅ Fetched jobs:', fetchedJobs.length, fetchedJobs);
      
      setBatches(fetchedBatches);
      setJobs(fetchedJobs);
    } catch (error: any) {
      console.error('❌ Error fetching data:', error);
      console.error('❌ Error details:', error.response?.data || error.message);
      setBatches([]);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const handleTaskMove = async (taskId: string, newStartDate: Date, newEndDate: Date) => {
    try {
      // Find if it's a batch or job
      const batch = batches.find(b => b.batch_id === taskId);
      
      if (batch) {
        // Update batch dates
        await api.put(`/production-workspace/batches/${taskId}`, {
          planned_start_date: newStartDate.toISOString(),
          planned_end_date: newEndDate.toISOString()
        });
        
        // Refresh data
        await fetchData();
      }
    } catch (error) {
      console.error('Error updating schedule:', error);
      alert('Failed to update schedule');
    }
  };

  const handleTaskClick = (task: any) => {
    // Find the full batch or job data
    const batch = batches.find(b => b.batch_id === task.id);
    const job = jobs.find(j => j.job_id === task.id);
    
    if (batch) {
      setSelectedItem(batch);
      setSelectedType('batch');
    } else if (job) {
      setSelectedItem(job);
      setSelectedType('job');
    }
  };

  // Convert batches and jobs to Gantt tasks
  console.log('🔨 Creating Gantt tasks from', batches.length, 'batches and', jobs.length, 'jobs');
  
  const ganttTasks = [
    ...batches.map(batch => {
      const task = {
        id: batch.batch_id,
        name: `${batch.batch_number} - ${batch.product_name}`,
        startDate: new Date(batch.planned_start_date),
        endDate: new Date(batch.planned_end_date),
        progress: batch.calculated_progress || batch.progress_percentage || 0,
        status: batch.status,
        priority: batch.priority,
        assignedTo: batch.assigned_to,
        type: 'batch' as const,
        metadata: batch
      };
      console.log('📊 Batch task created:', task);
      return task;
    }),
    ...jobs
      .filter(job => job.schedules && job.schedules.length > 0)
      .map(job => {
        const schedule = job.schedules![0];
        const scheduleDate = new Date(schedule.scheduled_date);
        
        return {
          id: job.job_id,
          name: `${job.job_number} - ${job.finished_good?.product_name || 'Job'}`,
          startDate: scheduleDate,
          endDate: scheduleDate, // Jobs are single day by default
          progress: job.status === 'COMPLETED' ? 100 : job.status === 'IN_PROGRESS' ? 50 : 0,
          status: job.status.toLowerCase(),
          type: 'job' as const,
          metadata: job
        };
      })
  ].sort((a, b) => a.startDate.getTime() - b.startDate.getTime());
  
  console.log('📈 Total Gantt tasks:', ganttTasks.length);
  console.log('📈 Gantt tasks details:', ganttTasks);

  const stats = {
    totalBatches: batches.length,
    totalJobs: jobs.length,
    inProgress: batches.filter(b => b.status === 'in-progress').length + 
                jobs.filter(j => j.status === 'IN_PROGRESS').length,
    completed: batches.filter(b => b.status === 'completed').length + 
               jobs.filter(j => j.status === 'COMPLETED').length,
    planned: batches.filter(b => b.status === 'planned').length,
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-[1800px] mx-auto space-y-6">
        {/* Debug Info */}
        {batches.length === 0 && !loading && (
          <div className="bg-yellow-50 border-l-4 border-yellow-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <AlertCircle className="h-5 w-5 text-yellow-400" />
              </div>
              <div className="ml-3">
                <p className="text-sm text-yellow-700">
                  <strong>Debug:</strong> No batches loaded. Check browser console for errors. 
                  Component: EnhancedJobScheduling v2.0
                </p>
              </div>
            </div>
          </div>
        )}
        
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Production Scheduling</h1>
            <p className="text-gray-600 mt-1">Manage batches and jobs with interactive timeline</p>
          </div>
          
          <div className="flex items-center gap-3">
            {/* Month Selector */}
            <select
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              <option value={0}>January</option>
              <option value={1}>February</option>
              <option value={2}>March</option>
              <option value={3}>April</option>
              <option value={4}>May</option>
              <option value={5}>June</option>
              <option value={6}>July</option>
              <option value={7}>August</option>
              <option value={8}>September</option>
              <option value={9}>October</option>
              <option value={10}>November</option>
              <option value={11}>December</option>
            </select>
            
            {/* Year Selector */}
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(parseInt(e.target.value))}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white"
            >
              {[2024, 2025, 2026, 2027].map(year => (
                <option key={year} value={year}>{year}</option>
              ))}
            </select>
            
            {/* Today Button */}
            <button
              onClick={() => {
                const today = new Date();
                setSelectedMonth(today.getMonth());
                setSelectedYear(today.getFullYear());
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              Today
            </button>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Batches</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalBatches}</p>
              </div>
              <Package className="w-8 h-8 text-blue-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Jobs</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalJobs}</p>
              </div>
              <Calendar className="w-8 h-8 text-purple-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">In Progress</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.inProgress}</p>
              </div>
              <Clock className="w-8 h-8 text-orange-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Completed</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.completed}</p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-green-500" />
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Planned</p>
                <p className="text-2xl font-bold text-gray-900 mt-1">{stats.planned}</p>
              </div>
              <AlertCircle className="w-8 h-8 text-gray-500" />
            </div>
          </div>
        </div>

        {/* Main Content */}
        {loading ? (
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading schedule data...</p>
          </div>
        ) : (
          <GanttChart
            tasks={ganttTasks}
            onTaskClick={handleTaskClick}
            onTaskMove={handleTaskMove}
            viewMode="week"
            currentDate={new Date(selectedYear, selectedMonth, 15)}
          />
        )}
      </div>

      {/* Detail Modal */}
      <DetailModal
        isOpen={!!selectedItem}
        onClose={() => setSelectedItem(null)}
        item={selectedItem}
        type={selectedType}
      />
    </div>
  );
};

export default EnhancedJobScheduling;
