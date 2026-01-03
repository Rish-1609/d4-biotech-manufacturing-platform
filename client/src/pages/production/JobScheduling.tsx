import React, { useEffect, useState, useCallback } from 'react';
import api from '../../services/api';
import Badge from '../../components/ui/Badge';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const HOURS = Array.from({ length: 24 }, (_, i) => i); // 0-23

// Simple Modal implementation (replace with your own or a library)
const Modal: React.FC<{ open: boolean, onClose: () => void, title: string, children: React.ReactNode }> = ({ open, onClose, title, children }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-30">
      <div
        className="bg-white rounded-lg shadow-lg w-full max-w-3xl sm:max-w-xl md:max-w-2xl lg:max-w-3xl p-6 relative"
        style={{ maxHeight: '90vh', overflowY: 'auto' }}
      >
        <button className="absolute top-2 right-2 text-gray-500 hover:text-black" onClick={onClose}>×</button>
        <h2 className="text-xl font-semibold mb-4">{title}</h2>
        <div className="overflow-x-auto">{children}</div>
      </div>
    </div>
  );
};

const JobScheduling: React.FC = () => {
  const [schedules, setSchedules] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [jobs, setJobs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentWeek, setCurrentWeek] = useState(new Date());
  const [expandedDay, setExpandedDay] = useState<{ equipment: any, day: Date } | null>(null);

  // Debounce the data loading to prevent excessive API calls
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const startDate = getWeekStart(currentWeek);
      const endDate = getWeekEnd(currentWeek);
      
      // Load all data in parallel with proper error handling
      const [schedulesRes, equipmentRes, jobsRes] = await Promise.allSettled([
        api.get('/production/schedule', {
          params: {
            startDate: startDate.toISOString(),
            endDate: endDate.toISOString()
          }
        }),
        api.get('/equipment'),
        api.get('/production/jobs')
      ]);

      // Handle schedules result
      let effectiveSchedules: any[] = [];
      if (schedulesRes.status === 'fulfilled') {
        const fetched = schedulesRes.value.data.data || [];
        effectiveSchedules = fetched;
        // Auto-jump to the week that contains the nearest scheduled job when current week has none
        const isSameWeek = (d1: Date, d2: Date) => {
          const s1 = getWeekStart(d1).toDateString();
          const s2 = getWeekStart(d2).toDateString();
          return s1 === s2;
        };
        const hasInCurrentWeek = effectiveSchedules.some((s: any) => s.scheduled_date && isSameWeek(new Date(s.scheduled_date), currentWeek));
        if (!hasInCurrentWeek && effectiveSchedules.length > 0) {
          // Find the nearest schedule date to today
          const today = new Date();
          let nearest = new Date(effectiveSchedules[0].scheduled_date);
          for (const s of effectiveSchedules) {
            if (!s.scheduled_date) continue;
            const d = new Date(s.scheduled_date);
            if (Math.abs(d.getTime() - today.getTime()) < Math.abs(nearest.getTime() - today.getTime())) {
              nearest = d;
            }
          }
          setCurrentWeek(nearest);
        }
      } else {
        console.error('Error loading schedules:', schedulesRes.reason);
        effectiveSchedules = [];
      }

      // Handle equipment result (supports both legacy array and new {items, metrics} shape)
      if (equipmentRes.status === 'fulfilled') {
        const payload = equipmentRes.value?.data?.data;
        const items = Array.isArray(payload) ? payload : payload?.items;
        setEquipment(Array.isArray(items) ? items : []);
      } else {
        console.error('Error loading equipment:', equipmentRes.reason);
        setEquipment([]);
      }

      // Handle jobs result and merge with existing schedules
      if (jobsRes.status === 'fulfilled') {
        const jobsData = jobsRes.value.data.data || [];
        setJobs(jobsData);
        // Build additional schedules from jobs if needed
        const additionalSchedules = jobsData.flatMap((job: any) => 
          (job.schedules || []).map((s: any) => ({
            ...s,
            job,
            equipment_id: s.equipment_id,
            scheduled_date: s.scheduled_date,
            status: s.status || job.status || 'SCHEDULED',
            production_planned_qty: s.production_planned_qty || job.quantity,
          }))
        );
        
        // Merge with existing schedules, avoiding duplicates
        const existingScheduleIds = new Set(effectiveSchedules.map((s: any) => s.schedule_id));
        const newSchedules = additionalSchedules.filter((sch: any) => !existingScheduleIds.has(sch.schedule_id));
        effectiveSchedules = [...effectiveSchedules, ...newSchedules];
      } else {
        console.error('Error loading jobs:', jobsRes.reason);
        setJobs([]);
      }

      setSchedules(effectiveSchedules);

    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  }, [currentWeek]);

  // Load data on mount and when week changes
  useEffect(() => {
    const timer = setTimeout(() => {
      loadData();
    }, 300); // Debounce API calls

    return () => clearTimeout(timer);
  }, [loadData]);

  const getWeekStart = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    return new Date(d.setDate(diff));
  };

  const getWeekEnd = (date: Date) => {
    const start = getWeekStart(date);
    return new Date(start.getTime() + 6 * 24 * 60 * 60 * 1000);
  };

  const getWeekDays = () => {
    const start = getWeekStart(currentWeek);
    const days = [];
    for (let i = 0; i < 7; i++) {
      const day = new Date(start);
      day.setDate(start.getDate() + i);
      days.push(day);
    }
    return days;
  };

  const nextWeek = () => {
    const next = new Date(currentWeek);
    next.setDate(currentWeek.getDate() + 7);
    setCurrentWeek(next);
  };

  const prevWeek = () => {
    const prev = new Date(currentWeek);
    prev.setDate(currentWeek.getDate() - 7);
    setCurrentWeek(prev);
  };

  const getSchedulesForDay = (equipmentId: string, date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return schedules.filter(s => 
      s.equipment_id === equipmentId && 
      s.scheduled_date && 
      s.scheduled_date.split('T')[0] === dateStr
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'COMPLETED': return <Badge variant="success">COMPLETED</Badge>;
      case 'IN_PROGRESS': return <Badge variant="primary">IN PROGRESS</Badge>;
      case 'SCHEDULED': return <Badge variant="neutral">SCHEDULED</Badge>;
      default: return <Badge variant="neutral">{status}</Badge>;
    }
  };

  // Get jobs for equipment and day/hour
  const getSchedulesForHour = (equipmentId: string, date: Date, hour: number) => {
    const dateStr = date.toISOString().split('T')[0];
    return schedules.filter(s =>
      s.equipment_id === equipmentId &&
      s.scheduled_date &&
      s.scheduled_date.split('T')[0] === dateStr &&
      parseInt(s.time_from?.split(':')[0] || '0', 10) === hour
    );
  };

  // Calculate total raw materials needed for all scheduled batches in current view
  const calculateTotalMaterials = () => {
    const materialMap = new Map<string, { name: string; total: number; uom: string }>();
    
    schedules.forEach(schedule => {
      if (schedule.materials_required && Array.isArray(schedule.materials_required)) {
        schedule.materials_required.forEach((material: any) => {
          const key = material.raw_material_id;
          if (materialMap.has(key)) {
            const existing = materialMap.get(key)!;
            existing.total += material.total_required;
          } else {
            materialMap.set(key, {
              name: material.material_name,
              total: material.total_required,
              uom: material.uom || 'units'
            });
          }
        });
      }
    });
    
    return Array.from(materialMap.values()).sort((a, b) => b.total - a.total);
  };

  // Get equipment usage for a specific day
  const getEquipmentUsageForDay = (equipmentId: string, date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return schedules.filter(s => {
      return s.equipment_id === equipmentId && 
        s.scheduled_date &&
        s.scheduled_date.split('T')[0] === dateStr;
    });
  };

  const weekDays = getWeekDays();

  return (
    <div className="space-y-6 w-full max-w-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Job Scheduling</h1>
          <p className="text-gray-600 text-base sm:text-sm">Track equipment usage and job scheduling</p>
        </div>
        
        {/* Week Navigation */}
        <div className="flex items-center space-x-4">
          <button
            onClick={prevWeek}
            className="p-2 rounded-lg hover:bg-blue-400 text-black"
            disabled={loading}
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <span className="text-lg font-semibold text-black">
            Week of {getWeekStart(currentWeek).toLocaleDateString()}
          </span>
          <button
            onClick={nextWeek}
            className="p-2 rounded-lg hover:bg-blue-400 text-black"
            disabled={loading}
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-4 gap-4 w-full">
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-blue-600">{jobs.length}</div>
          <div className="text-sm text-gray-600">Scheduled Jobs</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-green-600">{equipment.filter(e => e.status === 'AVAILABLE').length}</div>
          <div className="text-sm text-gray-600">Available Equipment</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-orange-600">{schedules.filter(s => s.status === 'IN_PROGRESS').length}</div>
          <div className="text-sm text-gray-600">In Progress</div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow-sm border border-gray-200 flex flex-col items-center w-full">
          <div className="text-2xl font-bold text-cyan-600">{schedules.filter(s => s.status === 'COMPLETED').length}</div>
          <div className="text-sm text-gray-600">Completed</div>
        </div>
      </div>

      {/* Production Gantt Chart */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-black">Production Gantt Chart</h2>
          <p className="text-sm text-gray-500">Week view: {getWeekStart(currentWeek).toLocaleDateString()} - {getWeekEnd(currentWeek).toLocaleDateString()}</p>
        </div>
        
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
            <p className="mt-2 text-black">Loading schedule...</p>
          </div>
        ) : (
          <div className="min-w-[1000px] sm:min-w-0 w-full">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left font-medium text-black w-48">Equipment</th>
                  {weekDays.map((day, idx) => (
                    <th key={idx} className="px-4 py-3 text-center font-medium text-black min-w-[140px]">
                      <div>{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className="text-xs text-gray-500">{day.toLocaleDateString()}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                 {equipment.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      No equipment found. Please add equipment to schedule jobs.
                    </td>
                  </tr>
                ) : (
                  equipment
                    .filter(eq => eq.status !== 'MAINTENANCE')
                    .map((eq) => (
        <tr key={eq.equipment_id} className="hover:bg-gray-50">
          <td className="px-6 py-4 border-r border-gray-200">
            <div className="font-medium text-black">{eq.equipment_name}</div>
            <div className="text-sm text-gray-500">{eq.equipment_code}</div>
            <div className="mt-2 space-y-1">
              <div className="text-xs">
                <Badge variant={eq.status === 'AVAILABLE' ? 'success' : eq.status === 'RUNNING' ? 'primary' : 'neutral'}>
                  {eq.status}
                </Badge>
              </div>
              {eq.capacity_per_hour && (
                <div className="text-xs text-gray-600">
                  <span className="font-medium">Capacity:</span> {eq.capacity_per_hour.toLocaleString()}/hr
                </div>
              )}
              {eq.efficiency && (
                <div className="text-xs text-gray-600">
                  <span className="font-medium">Efficiency:</span> {eq.efficiency}%
                </div>
              )}
              {eq.operating_cost_per_hour && (
                <div className="text-xs text-gray-600">
                  <span className="font-medium">Cost:</span> ${eq.operating_cost_per_hour}/hr
                </div>
              )}
            </div>
          </td>
          {weekDays.map((day, dayIdx) => {
            const daySchedules = getSchedulesForDay(eq.equipment_id, day);
            const firstSchedule = daySchedules[0];
            const extraCount = daySchedules.length - 1;
            return (
              <td
                key={dayIdx}
                className="px-2 py-4 border-r border-gray-200 min-h-[100px] align-top cursor-pointer hover:bg-blue-50 transition"
                onClick={() => daySchedules.length > 0 && setExpandedDay({ equipment: eq, day })}
              >
                <div className="space-y-1">
                  {daySchedules.length === 0 ? (
                    <div className="text-xs text-gray-400 p-2">No jobs</div>
                  ) : (
                    <>
                      {/* Show only the first schedule */}
                      <div
                        className={`p-2 rounded text-xs border-l-4 ${
                          firstSchedule.status === 'COMPLETED' ? 'bg-green-50 border-green-400' :
                          firstSchedule.status === 'IN_PROGRESS' ? 'bg-blue-50 border-blue-400' :
                          'bg-gray-50 border-gray-400'
                        }`}
                      >
                        <div className="font-medium text-black">
                          {firstSchedule.job?.production_order?.order_number || firstSchedule.job?.job_number}
                        </div>
                        {firstSchedule.batch_data && (
                          <div className="text-blue-600 font-semibold text-xs mt-1">
                            Batch: {firstSchedule.batch_data.batch_number}
                          </div>
                        )}
                        <div className="text-gray-600">
                          {firstSchedule.job?.finished_good?.product_name || 'Unknown Product'}
                        </div>
                        <div className="text-gray-500 mt-1">
                          ⏰ {firstSchedule.time_from} - {firstSchedule.time_to}
                        </div>
                        <div className="text-gray-500">
                          📦 Qty: {firstSchedule.production_planned_qty || firstSchedule.balanced_qty_to_process}
                        </div>
                        {firstSchedule.materials_required && firstSchedule.materials_required.length > 0 && (
                          <div className="mt-1 p-1 bg-amber-100 rounded">
                            <div className="font-semibold text-amber-900 text-xs">📋 Materials: {firstSchedule.materials_required.length} items</div>
                          </div>
                        )}
                        {eq.capacity_per_hour && firstSchedule.production_planned_qty && (
                          <div className="text-gray-500">
                            ⚡ Load: {((firstSchedule.production_planned_qty / eq.capacity_per_hour) * 100).toFixed(1)}%
                          </div>
                        )}
                        <div className="mt-1">
                          {getStatusBadge(firstSchedule.status)}
                        </div>
                      </div>
                      {/* If more than one, show +N and a clickable text */}
                      {extraCount > 0 && (
                        <div
                          className="text-xs text-blue-600 mt-2 cursor-pointer underline"
                          onClick={e => {
                            e.stopPropagation();
                            setExpandedDay({ equipment: eq, day });
                          }}
                        >
                          +{extraCount} more entries. Click here to see all.
                        </div>
                      )}
                    </>
                  )}
                </div>
              </td>
            );
          })}
        </tr>
      ))
  )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Equipment Scheduling Gantt Chart */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-black">Equipment Utilization Schedule</h2>
          <p className="text-sm text-gray-500">Which equipment is scheduled each day of the week</p>
        </div>
        
        {loading ? (
          <div className="text-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto"></div>
          </div>
        ) : (
          <div className="min-w-[1000px] sm:min-w-0 w-full overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left font-medium text-black w-40">Equipment</th>
                  {weekDays.map((day, idx) => (
                    <th key={idx} className="px-4 py-3 text-center font-medium text-black min-w-[120px]">
                      <div>{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
                      <div className="text-xs text-gray-500">{day.toLocaleDateString()}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {equipment.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      No equipment scheduled
                    </td>
                  </tr>
                ) : (
                  equipment.filter(eq => eq.status !== 'MAINTENANCE').map((eq) => (
                    <tr key={eq.equipment_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 border-r border-gray-200">
                        <div className="font-medium text-black">{eq.equipment_name}</div>
                        <div className="text-sm text-gray-500">{eq.equipment_code}</div>
                      </td>
                      {weekDays.map((day, dayIdx) => {
                        const dayUsages = getEquipmentUsageForDay(eq.equipment_id, day);
                        const hasJobs = dayUsages.length > 0;
                        const totalQty = dayUsages.reduce((sum, s) => sum + (s.production_planned_qty || 0), 0);
                        const utilizationPercent = eq.capacity_per_hour ? 
                          ((totalQty / (eq.capacity_per_hour * 8)) * 100).toFixed(0) : 0;
                        
                        return (
                          <td
                            key={dayIdx}
                            className={`px-4 py-4 text-center min-h-[80px] align-top ${
                              hasJobs ? 'bg-blue-50 border-l-4 border-blue-400' : 'bg-gray-50'
                            }`}
                          >
                            {hasJobs ? (
                              <div className="space-y-1">
                                <div className="font-semibold text-black text-xs">{dayUsages.length} job(s)</div>
                                <div className="text-xs text-gray-700">{totalQty} units</div>
                                {eq.capacity_per_hour && (
                                  <div className="text-xs text-blue-600 font-medium">
                                    {utilizationPercent}% util.
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="text-xs text-gray-400">Available</div>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Raw Materials Summary */}
      <div className="bg-white shadow-sm rounded-lg w-full">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-black">📋 Raw Materials - Planned Requirements</h2>
          <p className="text-sm text-gray-500">Total raw materials needed for all scheduled batches this week</p>
        </div>
        
        <div className="overflow-x-auto">
          {calculateTotalMaterials().length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              No materials scheduled for this week
            </div>
          ) : (
            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {calculateTotalMaterials().map((material, idx) => (
                  <div key={idx} className="bg-gradient-to-br from-amber-50 to-orange-50 p-4 rounded-lg border border-amber-200 shadow-sm">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <div className="font-semibold text-black text-sm">{material.name}</div>
                        <div className="text-xs text-gray-600 mt-1">Total Required</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-lg text-orange-600">{material.total.toLocaleString()}</div>
                        <div className="text-xs text-gray-600">{material.uom}</div>
                      </div>
                    </div>
                    <div className="w-full bg-orange-100 rounded-full h-2">
                      <div
                        className="bg-orange-500 h-2 rounded-full"
                        style={{ width: `${Math.min((material.total / calculateTotalMaterials()[0].total) * 100, 100)}%` }}
                      ></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Expandable Daily Modal for Equipment */}
      <Modal
        open={!!expandedDay}
        onClose={() => setExpandedDay(null)}
        title={
          expandedDay
            ? `${expandedDay.equipment.equipment_name} - ${expandedDay.day.toLocaleDateString()}`
            : ''
        }
      >
        {expandedDay && (
          <div className="space-y-6">
            {/* Equipment Details */}
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <h3 className="font-semibold text-black mb-2">Equipment Details</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="text-gray-600">Equipment Code</div>
                  <div className="font-medium text-black">{expandedDay.equipment.equipment_code}</div>
                </div>
                <div>
                  <div className="text-gray-600">Status</div>
                  <div>{getStatusBadge(expandedDay.equipment.status)}</div>
                </div>
                {expandedDay.equipment.capacity_per_hour && (
                  <div>
                    <div className="text-gray-600">Capacity/Hour</div>
                    <div className="font-medium text-black">{expandedDay.equipment.capacity_per_hour} units</div>
                  </div>
                )}
              </div>
            </div>

            {/* Hourly Schedule */}
            <div>
              <h3 className="font-semibold text-black mb-3">Hourly Schedule</h3>
              <div className="overflow-y-auto max-h-96">
                <table className="w-full text-xs border">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-2 py-2 text-left font-medium text-black w-16">Hour</th>
                      <th className="px-2 py-2 text-left font-medium text-black">Jobs & Materials</th>
                    </tr>
                  </thead>
                  <tbody>
                    {HOURS.map(hour => {
                      const hoursSchedules = getSchedulesForHour(expandedDay.equipment.equipment_id, expandedDay.day, hour);
                      return (
                        <tr key={hour} className="border-t">
                          <td className="px-2 py-2 font-semibold text-black">{`${hour}:00`}</td>
                          <td className="px-2 py-2">
                            {hoursSchedules.length === 0 ? (
                              <span className="text-gray-400">No jobs</span>
                            ) : (
                              <div className="space-y-2">
                                {hoursSchedules.map((schedule, idx) => (
                                  <div
                                    key={idx}
                                    className={`p-2 rounded border-l-4 shadow-sm
                                      ${schedule.status === 'COMPLETED' ? 'bg-green-50 border-green-400' :
                                      schedule.status === 'IN_PROGRESS' ? 'bg-blue-50 border-blue-400' :
                                      'bg-gray-50 border-gray-400'}
                                    `}
                                  >
                                    <div className="font-bold text-black">Order: {schedule.job?.production_order?.order_number || schedule.job?.job_number || 'N/A'}</div>
                                    <div className="text-gray-600 text-xs">Product: {schedule.job?.finished_good?.product_name || 'N/A'}</div>
                                    <div className="text-gray-500 text-xs">Time: {schedule.time_from} - {schedule.time_to}</div>
                                    <div className="text-gray-500 text-xs">Qty: {schedule.production_planned_qty || schedule.balanced_qty_to_process} units</div>
                                    {schedule.batch_data && (
                                      <div className="mt-2 pt-2 border-t border-gray-300">
                                        <div className="font-semibold text-black text-xs">Batch: {schedule.batch_data.batch_number}</div>
                                        <div className="text-gray-600 text-xs">Status: {schedule.batch_data.status}</div>
                                      </div>
                                    )}
                                    <div className="mt-1">{getStatusBadge(schedule.status)}</div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Raw Materials Section */}
            <div>
              <h3 className="font-semibold text-black mb-3">Raw Materials Required (from BOMs)</h3>
              <div className="space-y-3 max-h-64 overflow-y-auto">
                {HOURS.map(hour => {
                  const hoursSchedules = getSchedulesForHour(expandedDay.equipment.equipment_id, expandedDay.day, hour);
                  return hoursSchedules.length > 0 ? (
                    <div key={`materials-${hour}`}>
                      {hoursSchedules.map((schedule, schedIdx) => (
                        schedule.materials_required && schedule.materials_required.length > 0 && (
                          <div key={`materials-${hour}-${schedIdx}`} className="bg-amber-50 p-3 rounded border border-amber-200">
                            <div className="font-semibold text-black text-sm mb-2">
                              {schedule.job?.production_order?.order_number || 'Order'} - Hour {hour}:00
                            </div>
                            <div className="space-y-1 text-xs">
                              {schedule.materials_required.map((material: any, midx: number) => (
                                <div key={midx} className="flex justify-between text-gray-700">
                                  <span className="font-medium">{material.material_name}:</span>
                                  <span className="text-right">{material.total_required} {material.uom} (@ {material.quantity_per_unit} per unit)</span>
                                </div>
                              ))}
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  ) : null;
                })}
                {!HOURS.some(hour => 
                  getSchedulesForHour(expandedDay.equipment.equipment_id, expandedDay.day, hour).some(s => 
                    s.materials_required && s.materials_required.length > 0
                  )
                ) && (
                  <p className="text-gray-400 text-sm">No materials scheduled for this day</p>
                )}
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Scheduled Jobs Table */}
      <div className="bg-white shadow-sm rounded-lg overflow-x-auto w-full">
        <div className="p-4 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-black">All Scheduled Jobs</h2>
          <p className="text-sm text-gray-500">Complete list of jobs across all time periods</p>
        </div>
        
        <div className="min-w-[700px] sm:min-w-0 w-full">
          <table className="w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left font-medium text-black">Job Number</th>
                <th className="px-6 py-3 text-left font-medium text-black">Order Number</th>
                <th className="px-6 py-3 text-left font-medium text-black">Product</th>
                <th className="px-6 py-3 text-left font-medium text-black">Equipment</th>
                <th className="px-6 py-3 text-left font-medium text-black">Scheduled Date</th>
                <th className="px-6 py-3 text-left font-medium text-black">Duration</th>
                <th className="px-6 py-3 text-left font-medium text-black">Quantity</th>
                <th className="px-6 py-3 text-left font-medium text-black">Status</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {jobs.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-500">
                    No jobs scheduled yet.
                  </td>
                </tr>
              ) : (
                jobs.map((job) => (
                  <tr key={job.job_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 text-black font-medium">{job.job_number}</td>
                    <td className="px-6 py-4 text-black">{job.production_order?.order_number || '-'}</td>
                    <td className="px-6 py-4 text-black">{job.finished_good?.product_name || '-'}</td>
                    <td className="px-6 py-4 text-black">
                      {job.schedules?.[0]?.equipment?.equipment_name || 'Not assigned'}
                    </td>
                    <td className="px-6 py-4 text-black">
                      {job.schedules?.[0] ? 
                        new Date(job.schedules[0].scheduled_date).toLocaleDateString()
                        : 'Not scheduled'
                      }
                    </td>
                    <td className="px-6 py-4 text-black">
                      {job.schedules?.[0] ? 
                        `${job.schedules[0].time_from} - ${job.schedules[0].time_to}` 
                        : '-'
                      }
                    </td>
                    <td className="px-6 py-4 text-black">{job.quantity || '-'}</td>
                    <td className="px-6 py-4">{getStatusBadge(job.status)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default JobScheduling;
