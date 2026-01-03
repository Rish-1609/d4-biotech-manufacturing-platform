import React, { useEffect, useState } from 'react';
import { Plus, Eye, Edit, Trash2, Search, Book, Calendar, Users, Clock, FileText, ChevronLeft, ChevronRight } from 'lucide-react';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Input from '../../components/ui/Input';
import Select from '../../components/ui/Select';
import api from '../../services/api';
import toast from 'react-hot-toast';

interface TrainingProgram {
  program_id: string;
  program_name: string;
  description?: string;
  category: string;
  duration_hours?: number;
  instructor?: string;
  max_participants?: number;
  status: string;
  total_sessions?: number;
  total_enrollments?: number;
  completed_sessions?: number;
  created_at?: string;
}

interface TrainingSession {
  session_id: string;
  program_id: string;
  session_name: string;
  start_datetime: string;
  end_datetime: string;
  location?: string;
  instructor?: string;
  max_participants?: number;
  status: string;
  program?: TrainingProgram;
  enrollments?: any[];
}

interface TrainingDocument {
  document_id: string;
  title: string;
  description?: string;
  document_type: string;
  file_path?: string;
  file_url?: string;
  version: string;
  status: string;
  program_documents?: any[];
}

interface Employee {
  employee_id: string;
  first_name: string;
  last_name: string;
  department?: string;
  job_title?: string;
}

const TrainingDevelopment: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'programs' | 'sessions' | 'calendar' | 'documents'>('programs');
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Data states
  const [programs, setPrograms] = useState<TrainingProgram[]>([]);
  const [sessions, setSessions] = useState<TrainingSession[]>([]);
  const [documents, setDocuments] = useState<TrainingDocument[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [stats, setStats] = useState({
    totalPrograms: 0,
    activePrograms: 0,
    scheduledSessions: 0,
    totalEnrollments: 0,
    avgDuration: 0
  });

  // Modal states
  const [showCreateProgram, setShowCreateProgram] = useState(false);
  const [showCreateSession, setShowCreateSession] = useState(false);
  const [showCreateDocument, setShowCreateDocument] = useState(false);
  const [showViewModal, setShowViewModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedItem, setSelectedItem] = useState<any>(null);
  const [editType, setEditType] = useState<'program' | 'session' | 'document' | null>(null);
  const [formLoading, setFormLoading] = useState(false);

  // Calendar state
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [calendarSessions, setCalendarSessions] = useState<TrainingSession[]>([]);

  // Form states
  const [programForm, setProgramForm] = useState({
    program_name: '',
    description: '',
    category: 'TECHNICAL',
    duration_hours: '',
    instructor: '',
    max_participants: '25'
  });

  const [sessionForm, setSessionForm] = useState({
    program_id: '',
    session_name: '',
    start_datetime: '',
    end_datetime: '',
    location: '',
    instructor: '',
    assigned_employees: [] as string[]
  });

  const [documentForm, setDocumentForm] = useState({
    title: '',
    description: '',
    document_type: 'PDF',
    file_url: '',
    version: '1.0'
  });

  useEffect(() => {
    loadData();
    loadEmployees();
    loadStats();
  }, [activeTab]);

  useEffect(() => {
    if (activeTab === 'calendar') {
      loadCalendarData();
    }
  }, [activeTab, currentMonth]);

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'programs':
          await loadPrograms();
          break;
        case 'sessions':
          await loadSessions();
          break;
        case 'documents':
          await loadDocuments();
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const loadPrograms = async () => {
    const res = await api.get('/employees/training/programs');
    if (res.data?.success) setPrograms(res.data.data);
  };

  const loadSessions = async () => {
    const res = await api.get('/employees/training/sessions');
    if (res.data?.success) setSessions(res.data.data);
  };

  const loadDocuments = async () => {
    const res = await api.get('/employees/training/documents');
    if (res.data?.success) setDocuments(res.data.data);
  };

  const loadEmployees = async () => {
    try {
      const res = await api.get('/employees');
      if (res.data?.success) {
        setEmployees(res.data.data.employees || []);
      }
    } catch (error) {
      console.error('Error loading employees:', error);
    }
  };

  const loadStats = async () => {
    try {
      const res = await api.get('/employees/training/stats');
      if (res.data?.success) setStats(res.data.data);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadCalendarData = async () => {
    try {
      const startDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
      const endDate = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
      
      const res = await api.get('/employees/training/calendar', {
        params: {
          start_date: startDate.toISOString(),
          end_date: endDate.toISOString()
        }
      });
      
      if (res.data?.success) setCalendarSessions(res.data.data);
    } catch (error) {
      console.error('Error loading calendar data:', error);
    }
  };

  const handleCreateProgram = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/training/programs', {
        ...programForm,
        duration_hours: programForm.duration_hours ? parseInt(programForm.duration_hours) : null,
        max_participants: parseInt(programForm.max_participants)
      });
      
      if (res.data?.success) {
        toast.success('Training program created successfully');
        setShowCreateProgram(false);
        resetProgramForm();
        loadPrograms();
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.error || 'Failed to create training program');
    } finally {
      setFormLoading(false);
    }
  };

  const handleScheduleSession = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/training/sessions', sessionForm);
      
      if (res.data?.success) {
        toast.success('Training session scheduled successfully');
        setShowCreateSession(false);
        resetSessionForm();
        loadSessions();
        loadCalendarData();
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.error || 'Failed to schedule training session');
    } finally {
      setFormLoading(false);
    }
  };

  const handleCreateDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      const res = await api.post('/employees/training/documents', documentForm);
      
      if (res.data?.success) {
        toast.success('Training document created successfully');
        setShowCreateDocument(false);
        resetDocumentForm();
        loadDocuments();
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.error || 'Failed to create training document');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDelete = async (type: string, id: string) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    
    try {
      const endpoint = `/employees/training/${type}/${id}`;
      const res = await api.delete(endpoint);
      
      if (res.data?.success) {
        toast.success('Item deleted successfully');
        loadData();
      }
    } catch (error: any) {
      console.error(error);
      toast.error(error?.response?.data?.error || 'Failed to delete item');
    }
  };

  const handleView = (item: any, type: 'program' | 'session' | 'document') => {
    setSelectedItem(item);
    setEditType(type);
    setShowViewModal(true);
  };

  const handleEdit = (item: any, type: 'program' | 'session' | 'document') => {
    setSelectedItem(item);
    setEditType(type);
    // Populate form for edit
    if (type === 'program') {
      setProgramForm({
        program_name: item.program_name,
        description: item.description || '',
        category: item.category,
        duration_hours: item.duration_hours?.toString() || '',
        instructor: item.instructor || '',
        max_participants: item.max_participants?.toString() || '25'
      });
    } else if (type === 'session') {
      setSessionForm({
        program_id: item.program_id,
        session_name: item.session_name,
        start_datetime: item.start_datetime ? new Date(item.start_datetime).toISOString().slice(0,16) : '',
        end_datetime: item.end_datetime ? new Date(item.end_datetime).toISOString().slice(0,16) : '',
        location: item.location || '',
        instructor: item.instructor || '',
        assigned_employees: item.enrollments?.map((e: any) => e.employee_id) || []
      });
    } else if (type === 'document') {
      setDocumentForm({
        title: item.title,
        description: item.description || '',
        document_type: item.document_type,
        file_url: item.file_url || '',
        version: item.version || '1.0'
      });
    }
    setShowEditModal(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);
    try {
      let res;
      if (editType === 'program') {
        res = await api.put(`/employees/training/programs/${selectedItem.program_id}`, {
          ...programForm,
          duration_hours: programForm.duration_hours ? parseInt(programForm.duration_hours) : null,
          max_participants: parseInt(programForm.max_participants)
        });
        if (res.data?.success) {
          toast.success('Training program updated');
          setShowEditModal(false);
          setSelectedItem(null);
          loadPrograms();
        }
      } else if (editType === 'session') {
        res = await api.put(`/employees/training/sessions/${selectedItem.session_id}`, {
          ...sessionForm,
          start_datetime: sessionForm.start_datetime,
          end_datetime: sessionForm.end_datetime
        });
        if (res.data?.success) {
          toast.success('Training session updated');
          setShowEditModal(false);
          setSelectedItem(null);
          loadSessions();
        }
      } else if (editType === 'document') {
        res = await api.put(`/employees/training/documents/${selectedItem.document_id}`, documentForm);
        if (res.data?.success) {
          toast.success('Training document updated');
          setShowEditModal(false);
          setSelectedItem(null);
          loadDocuments();
        }
      }
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to update');
    } finally {
      setFormLoading(false);
    }
  };

  const resetProgramForm = () => {
    setProgramForm({
      program_name: '',
      description: '',
      category: 'TECHNICAL',
      duration_hours: '',
      instructor: '',
      max_participants: '25'
    });
  };

  const resetSessionForm = () => {
    setSessionForm({
      program_id: '',
      session_name: '',
      start_datetime: '',
      end_datetime: '',
      location: '',
      instructor: '',
      assigned_employees: []
    });
  };

  const resetDocumentForm = () => {
    setDocumentForm({
      title: '',
      description: '',
      document_type: 'PDF',
      file_url: '',
      version: '1.0'
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'ACTIVE': return 'bg-green-100 text-green-700';
      case 'SCHEDULED': return 'bg-blue-100 text-blue-700';
      case 'COMPLETED': return 'bg-gray-100 text-gray-700';
      case 'CANCELLED': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'TECHNICAL': return 'bg-blue-100 text-blue-700';
      case 'COMPLIANCE': return 'bg-yellow-100 text-yellow-700';
      case 'SAFETY': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  // Calendar helper functions
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const startDate = new Date(firstDay);
    startDate.setDate(startDate.getDate() - firstDay.getDay());
    
    const days = [];
    const current = new Date(startDate);
    
    while (current <= lastDay || current.getDay() !== 0) {
      days.push(new Date(current));
      current.setDate(current.getDate() + 1);
    }
    
    return days;
  };

  const getSessionsForDay = (date: Date) => {
    return calendarSessions.filter(session => {
      const sessionDate = new Date(session.start_datetime);
      return sessionDate.toDateString() === date.toDateString();
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    setCurrentMonth(prev => {
      const newDate = new Date(prev);
      newDate.setMonth(prev.getMonth() + (direction === 'next' ? 1 : -1));
      return newDate;
    });
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'programs':
        return (
          <div className="space-y-6">
            {/* Search and Filters */}
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  className="pl-10 pr-4 py-2 border rounded-lg w-full"
                  placeholder="Search programs..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Button onClick={() => setShowCreateProgram(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Program
              </Button>
            </div>

            {/* Programs Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {programs
                .filter(program => 
                  program.program_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (program.description || '').toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(program => (
                  <div key={program.program_id} className="bg-white border rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <Book className="h-5 w-5 text-blue-600" />
                        <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(program.category)}`}>
                          {program.category}
                        </span>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(program.status)}`}>
                        {program.status}
                      </span>
                    </div>
                    
                    <h3 className="font-bold text-lg mb-2">{program.program_name}</h3>
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{program.description}</p>
                    
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex justify-between">
                        <span>Duration:</span>
                        <span>{program.duration_hours || 0}h</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Instructor:</span>
                        <span>{program.instructor || '-'}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Enrollments:</span>
                        <span>{program.total_enrollments || 0}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Sessions:</span>
                        <span>{program.completed_sessions || 0}/{program.total_sessions || 0}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1"
                        onClick={() => handleView(program, 'program')}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => handleEdit(program, 'program')}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDelete('programs', program.program_id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        );

      case 'sessions':
        return (
          <div className="space-y-6">
            {/* Search and Actions */}
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  className="pl-10 pr-4 py-2 border rounded-lg w-full"
                  placeholder="Search sessions..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Button onClick={() => setShowCreateSession(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Session
              </Button>
            </div>

            {/* Sessions Table */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left">SESSION</th>
                    <th className="px-6 py-3 text-left">PROGRAM</th>
                    <th className="px-6 py-3 text-left">DATE & TIME</th>
                    <th className="px-6 py-3 text-left">LOCATION</th>
                    <th className="px-6 py-3 text-left">ENROLLMENTS</th>
                    <th className="px-6 py-3 text-left">STATUS</th>
                    <th className="px-6 py-3 text-left">ACTIONS</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {sessions
                    .filter(session => 
                      session.session_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                      (session.program?.program_name || '').toLowerCase().includes(searchTerm.toLowerCase())
                    )
                    .map(session => (
                      <tr key={session.session_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium">{session.session_name}</div>
                            <div className="text-xs text-gray-500">
                              {session.instructor || 'No instructor assigned'}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div>
                            <div className="font-medium">{session.program?.program_name}</div>
                            <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getCategoryColor(session.program?.category || '')}`}>
                              {session.program?.category}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">
                            <div>{new Date(session.start_datetime).toLocaleDateString()}</div>
                            <div className="text-gray-500">
                              {new Date(session.start_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - 
                              {new Date(session.end_datetime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">{session.location || 'Training Room A'}</div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="text-sm">{session.enrollments?.length || 0}</div>
                        </td>
                        <td className="px-6 py-4">
                          <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${getStatusColor(session.status)}`}>
                            {session.status}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-2">
                            <button className="p-1 text-blue-600 hover:text-blue-800"
                              onClick={() => handleView(session, 'session')}>
                              <Eye className="h-4 w-4" />
                            </button>
                            <button className="p-1 text-green-600 hover:text-green-800"
                              onClick={() => handleEdit(session, 'session')}>
                              <Edit className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => handleDelete('sessions', session.session_id)}
                              className="p-1 text-red-600 hover:text-red-800"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'calendar':
        return (
          <div className="space-y-6">
            {/* Calendar Header */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <button
                  onClick={() => navigateMonth('prev')}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <h2 className="text-xl font-semibold">
                  {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </h2>
                <button
                  onClick={() => navigateMonth('next')}
                  className="p-2 rounded-lg hover:bg-gray-100"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              <div className="text-sm text-gray-600">
                View all scheduled training sessions
              </div>
            </div>

            {/* Calendar Grid */}
            <div className="bg-white rounded-lg shadow overflow-hidden">
              <div className="grid grid-cols-7 gap-0 border-b">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                  <div key={day} className="p-4 text-center font-medium text-gray-600 bg-gray-50">
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-0">
                {getDaysInMonth(currentMonth).map((date, index) => {
                  const isCurrentMonth = date.getMonth() === currentMonth.getMonth();
                  const sessionsForDay = getSessionsForDay(date);
                  
                  return (
                    <div 
                      key={index} 
                      className={`min-h-[120px] p-2 border-r border-b ${
                        isCurrentMonth ? 'bg-white' : 'bg-gray-50'
                      }`}
                    >
                      <div className={`text-sm mb-2 ${
                        isCurrentMonth ? 'text-gray-900' : 'text-gray-400'
                      }`}>
                        {date.getDate()}
                      </div>
                      <div className="space-y-1">
                        {sessionsForDay.slice(0, 2).map(session => (
                          <div
                            key={session.session_id}
                            className="text-xs p-1 rounded bg-blue-100 text-blue-800 truncate"
                            title={session.session_name}
                          >
                            {session.session_name}
                          </div>
                        ))}
                        {sessionsForDay.length > 2 && (
                          <div className="text-xs text-gray-500">
                            +{sessionsForDay.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );

      case 'documents':
        return (
          <div className="space-y-6">
            {/* Search and Actions */}
            <div className="flex items-center gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 h-4 w-4" />
                <input
                  className="pl-10 pr-4 py-2 border rounded-lg w-full"
                  placeholder="Search documents..."
                  value={searchTerm}
                  onChange={e => setSearchTerm(e.target.value)}
                />
              </div>
              <Button onClick={() => setShowCreateDocument(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Add Item
              </Button>
            </div>

            {/* Documents Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {documents
                .filter(doc => 
                  doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                  (doc.description || '').toLowerCase().includes(searchTerm.toLowerCase())
                )
                .map(document => (
                  <div key={document.document_id} className="bg-white border rounded-lg p-6">
                    <div className="flex items-start justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <FileText className="h-5 w-5 text-blue-600" />
                        <span className="px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-700">
                          {document.document_type}
                        </span>
                      </div>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusColor(document.status)}`}>
                        {document.status}
                      </span>
                    </div>
                    
                    <h3 className="font-bold text-lg mb-2">{document.title}</h3>
                    <p className="text-sm text-gray-600 mb-4 line-clamp-2">{document.description}</p>
                    
                    <div className="space-y-2 text-sm text-gray-600 mb-4">
                      <div className="flex justify-between">
                        <span>Version:</span>
                        <span>{document.version}</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Programs:</span>
                        <span>{document.program_documents?.length || 0}</span>
                      </div>
                    </div>
                    
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="flex-1"
                        onClick={() => handleView(document, 'document')}>
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      <Button size="sm" variant="outline"
                        onClick={() => handleEdit(document, 'document')}>
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => handleDelete('documents', document.document_id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6 text-black">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Training & Development</h1>
          <p className="text-gray-600">Manage training programs and employee development</p>
        </div>
        <div className="flex items-center gap-3">
          {activeTab === 'programs' && (
            <Button onClick={() => setShowCreateProgram(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Add Program
            </Button>
          )}
          {activeTab === 'sessions' && (
            <Button onClick={() => setShowCreateSession(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Add Session
            </Button>
          )}
          {activeTab === 'documents' && (
            <Button onClick={() => setShowCreateDocument(true)} className="bg-blue-600 hover:bg-blue-700">
              <Plus className="h-4 w-4 mr-2" /> Add Item
            </Button>
          )}
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <div className="bg-white border rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-blue-600">{stats.totalPrograms}</div>
            <div className="text-sm text-gray-600">Total Programs</div>
          </div>
          <Book className="h-8 w-8 text-blue-600" />
        </div>
        <div className="bg-green-50 border border-green-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-green-700">{stats.activePrograms}</div>
            <div className="text-sm text-green-700">Active Programs</div>
          </div>
          <svg className="h-8 w-8 text-green-700" viewBox="0 0 24 24" fill="none" stroke="currentColor">
            <path d="M9 11l3 3L22 4" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
            <path d="M21 12v7a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2h11" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
        </div>
        <div className="bg-purple-50 border border-purple-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-purple-700">{stats.scheduledSessions}</div>
            <div className="text-sm text-purple-700">Scheduled Sessions</div>
          </div>
          <Calendar className="h-8 w-8 text-purple-700" />
        </div>
        <div className="bg-orange-50 border border-orange-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-orange-700">{stats.totalEnrollments}</div>
            <div className="text-sm text-orange-700">Total Enrollments</div>
          </div>
          <Users className="h-8 w-8 text-orange-700" />
        </div>
        <div className="bg-yellow-50 border border-yellow-100 rounded-lg p-4 flex items-center justify-between">
          <div>
            <div className="text-2xl font-bold text-yellow-700">{stats.avgDuration}h</div>
            <div className="text-sm text-yellow-700">Avg Duration</div>
          </div>
          <Clock className="h-8 w-8 text-yellow-700" />
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { key: 'programs', label: 'Training Programs', icon: Book },
            { key: 'sessions', label: 'Training Sessions', icon: Calendar },
            { key: 'calendar', label: 'Calendar View', icon: Calendar },
            { key: 'documents', label: 'Document Management', icon: FileText }
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key as any)}
              className={`whitespace-nowrap py-2 px-1 border-b-2 font-medium text-sm flex items-center gap-2 ${
                activeTab === tab.key
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <tab.icon className="h-4 w-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        renderContent()
      )}

      {/* Create Program Modal */}
      {showCreateProgram && (
        <Modal isOpen={showCreateProgram} onClose={() => setShowCreateProgram(false)} title="Add Training Program" size="md">
          <form onSubmit={handleCreateProgram} className="space-y-4">
            <Input
              label="Program Name *"
              value={programForm.program_name}
              onChange={e => setProgramForm(f => ({ ...f, program_name: e.target.value }))}
              required
            />
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={3}
                value={programForm.description}
                onChange={e => setProgramForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Enter program description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Category *"
                value={programForm.category}
                onChange={e => setProgramForm(f => ({ ...f, category: e.target.value }))}
                options={[
                  { value: 'TECHNICAL', label: 'Technical' },
                  { value: 'COMPLIANCE', label: 'Compliance' },
                  { value: 'SAFETY', label: 'Safety' },
                  { value: 'LEADERSHIP', label: 'Leadership' },
                  { value: 'SOFT_SKILLS', label: 'Soft Skills' }
                ]}
                required
              />
              <Input
                label="Duration (hours)"
                type="number"
                value={programForm.duration_hours}
                onChange={e => setProgramForm(f => ({ ...f, duration_hours: e.target.value }))}
                placeholder="8"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Instructor"
                value={programForm.instructor}
                onChange={e => setProgramForm(f => ({ ...f, instructor: e.target.value }))}
                placeholder="Enter instructor name"
              />
              <Input
                label="Max Participants"
                type="number"
                value={programForm.max_participants}
                onChange={e => setProgramForm(f => ({ ...f, max_participants: e.target.value }))}
                placeholder="25"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateProgram(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Create Program
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Schedule Session Modal */}
      {showCreateSession && (
        <Modal isOpen={showCreateSession} onClose={() => setShowCreateSession(false)} title="Schedule Training Session" size="lg">
          <form onSubmit={handleScheduleSession} className="space-y-4">
            <Select
              label="Training Program *"
              value={sessionForm.program_id}
              onChange={e => setSessionForm(f => ({ ...f, program_id: e.target.value }))}
              options={[
                { value: '', label: 'Select training program' },
                ...programs.map(p => ({ value: p.program_id, label: p.program_name }))
              ]}
              required
            />
            <Input
              label="Session Name *"
              value={sessionForm.session_name}
              onChange={e => setSessionForm(f => ({ ...f, session_name: e.target.value }))}
              placeholder="Enter session name"
              required
            />
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Start Date & Time *"
                type="datetime-local"
                value={sessionForm.start_datetime}
                onChange={e => setSessionForm(f => ({ ...f, start_datetime: e.target.value }))}
                required
              />
              <Input
                label="End Date & Time *"
                type="datetime-local"
                value={sessionForm.end_datetime}
                onChange={e => setSessionForm(f => ({ ...f, end_datetime: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input
                label="Location"
                value={sessionForm.location}
                onChange={e => setSessionForm(f => ({ ...f, location: e.target.value }))}
                placeholder="Training Room A"
              />
              <Input
                label="Instructor"
                value={sessionForm.instructor}
                onChange={e => setSessionForm(f => ({ ...f, instructor: e.target.value }))}
                placeholder="Enter instructor name"
              />
            </div>
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Assign Employees</label>
              <div className="max-h-48 overflow-y-auto border rounded-lg p-3 space-y-2">
                {employees.map(employee => (
                  <label key={employee.employee_id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={sessionForm.assigned_employees.includes(employee.employee_id)}
                      onChange={e => {
                        if (e.target.checked) {
                          setSessionForm(f => ({
                            ...f,
                            assigned_employees: [...f.assigned_employees, employee.employee_id]
                          }));
                        } else {
                          setSessionForm(f => ({
                            ...f,
                            assigned_employees: f.assigned_employees.filter(id => id !== employee.employee_id)
                          }));
                        }
                      }}
                    />
                    <div>
                      <div className="font-medium">{employee.first_name} {employee.last_name}</div>
                      <div className="text-xs text-gray-500">{employee.department} • {employee.job_title}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateSession(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Schedule Session
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Create Document Modal */}
      {showCreateDocument && (
        <Modal isOpen={showCreateDocument} onClose={() => setShowCreateDocument(false)} title="Add Training Document" size="md">
          <form onSubmit={handleCreateDocument} className="space-y-4">
            <Input
              label="Document Title *"
              value={documentForm.title}
              onChange={e => setDocumentForm(f => ({ ...f, title: e.target.value }))}
              required
            />
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">Description</label>
              <textarea
                className="w-full rounded-md border border-gray-300 p-3"
                rows={3}
                value={documentForm.description}
                onChange={e => setDocumentForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Enter document description"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Document Type *"
                value={documentForm.document_type}
                onChange={e => setDocumentForm(f => ({ ...f, document_type: e.target.value }))}
                options={[
                  { value: 'PDF', label: 'PDF Document' },
                  { value: 'VIDEO', label: 'Video' },
                  { value: 'PRESENTATION', label: 'Presentation' },
                  { value: 'MANUAL', label: 'Manual' }
                ]}
                required
              />
              <Input
                label="Version"
                value={documentForm.version}
                onChange={e => setDocumentForm(f => ({ ...f, version: e.target.value }))}
                placeholder="1.0"
              />
            </div>
            <Input
              label="File URL"
              value={documentForm.file_url}
              onChange={e => setDocumentForm(f => ({ ...f, file_url: e.target.value }))}
              placeholder="https://..."
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowCreateDocument(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Create Document
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* View Modal */}
      {showViewModal && selectedItem && (
        <Modal isOpen={showViewModal} onClose={() => setShowViewModal(false)} title="Details" size="lg">
          <div className="space-y-4">
            {editType === 'program' && (
              <>
                <h2 className="font-bold text-xl">{selectedItem.program_name}</h2>
                <div><strong>Category:</strong> {selectedItem.category}</div>
                <div><strong>Status:</strong> {selectedItem.status}</div>
                <div><strong>Description:</strong> {selectedItem.description}</div>
                <div><strong>Duration:</strong> {selectedItem.duration_hours}h</div>
                <div><strong>Instructor:</strong> {selectedItem.instructor}</div>
                <div><strong>Max Participants:</strong> {selectedItem.max_participants}</div>
                <div><strong>Created At:</strong> {selectedItem.created_at ? new Date(selectedItem.created_at).toLocaleString() : '-'}</div>
              </>
            )}
            {editType === 'session' && (
              <>
                <h2 className="font-bold text-xl">{selectedItem.session_name}</h2>
                <div><strong>Program:</strong> {selectedItem.program?.program_name}</div>
                <div><strong>Start:</strong> {selectedItem.start_datetime ? new Date(selectedItem.start_datetime).toLocaleString() : '-'}</div>
                <div><strong>End:</strong> {selectedItem.end_datetime ? new Date(selectedItem.end_datetime).toLocaleString() : '-'}</div>
                <div><strong>Location:</strong> {selectedItem.location}</div>
                <div><strong>Instructor:</strong> {selectedItem.instructor}</div>
                <div><strong>Enrollments:</strong> {selectedItem.enrollments?.length || 0}</div>
                <div><strong>Status:</strong> {selectedItem.status}</div>
              </>
            )}
            {editType === 'document' && (
              <>
                <h2 className="font-bold text-xl">{selectedItem.title}</h2>
                <div><strong>Type:</strong> {selectedItem.document_type}</div>
                <div><strong>Status:</strong> {selectedItem.status}</div>
                <div><strong>Description:</strong> {selectedItem.description}</div>
                <div><strong>Version:</strong> {selectedItem.version}</div>
                <div><strong>File URL:</strong> <a href={selectedItem.file_url} target="_blank" rel="noopener noreferrer">{selectedItem.file_url}</a></div>
              </>
            )}
          </div>
        </Modal>
      )}

      {/* Edit Modal */}
      {showEditModal && selectedItem && (
        <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} title="Edit" size="lg">
          <form onSubmit={handleUpdate} className="space-y-4">
            {editType === 'program' && (
              <>
                <Input
                  label="Program Name *"
                  value={programForm.program_name}
                  onChange={e => setProgramForm(f => ({ ...f, program_name: e.target.value }))}
                  required
                />
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={programForm.description}
                    onChange={e => setProgramForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Enter program description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Select
                    label="Category *"
                    value={programForm.category}
                    onChange={e => setProgramForm(f => ({ ...f, category: e.target.value }))}
                    options={[
                      { value: 'TECHNICAL', label: 'Technical' },
                      { value: 'COMPLIANCE', label: 'Compliance' },
                      { value: 'SAFETY', label: 'Safety' },
                      { value: 'LEADERSHIP', label: 'Leadership' },
                      { value: 'SOFT_SKILLS', label: 'Soft Skills' }
                    ]}
                    required
                  />
                  <Input
                    label="Duration (hours)"
                    type="number"
                    value={programForm.duration_hours}
                    onChange={e => setProgramForm(f => ({ ...f, duration_hours: e.target.value }))}
                    placeholder="8"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Instructor"
                    value={programForm.instructor}
                    onChange={e => setProgramForm(f => ({ ...f, instructor: e.target.value }))}
                    placeholder="Enter instructor name"
                  />
                  <Input
                    label="Max Participants"
                    type="number"
                    value={programForm.max_participants}
                    onChange={e => setProgramForm(f => ({ ...f, max_participants: e.target.value }))}
                    placeholder="25"
                  />
                </div>
              </>
            )}
            {editType === 'session' && (
              <>
                <Select
                  label="Training Program *"
                  value={sessionForm.program_id}
                  onChange={e => setSessionForm(f => ({ ...f, program_id: e.target.value }))}
                  options={[
                    { value: '', label: 'Select training program' },
                    ...programs.map(p => ({ value: p.program_id, label: p.program_name }))
                  ]}
                  required
                />
                <Input
                  label="Session Name *"
                  value={sessionForm.session_name}
                  onChange={e => setSessionForm(f => ({ ...f, session_name: e.target.value }))}
                  required
                />
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Start Date & Time *"
                    type="datetime-local"
                    value={sessionForm.start_datetime}
                    onChange={e => setSessionForm(f => ({ ...f, start_datetime: e.target.value }))}
                    required
                  />
                  <Input
                    label="End Date & Time *"
                    type="datetime-local"
                    value={sessionForm.end_datetime}
                    onChange={e => setSessionForm(f => ({ ...f, end_datetime: e.target.value }))}
                    required
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Input
                    label="Location"
                    value={sessionForm.location}
                    onChange={e => setSessionForm(f => ({ ...f, location: e.target.value }))}
                  />
                  <Input
                    label="Instructor"
                    value={sessionForm.instructor}
                    onChange={e => setSessionForm(f => ({ ...f, instructor: e.target.value }))}
                  />
                </div>
              </>
            )}
            {editType === 'document' && (
              <>
                <Input
                  label="Document Title *"
                  value={documentForm.title}
                  onChange={e => setDocumentForm(f => ({ ...f, title: e.target.value }))}
                  required
                />
                <div className="space-y-2">
                  <label className="block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    className="w-full rounded-md border border-gray-300 p-3"
                    rows={3}
                    value={documentForm.description}
                    onChange={e => setDocumentForm(f => ({ ...f, description: e.target.value }))}
                    placeholder="Enter document description"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <Select
                    label="Document Type *"
                    value={documentForm.document_type}
                    onChange={e => setDocumentForm(f => ({ ...f, document_type: e.target.value }))}
                    options={[
                      { value: 'PDF', label: 'PDF Document' },
                      { value: 'VIDEO', label: 'Video' },
                      { value: 'PRESENTATION', label: 'Presentation' },
                      { value: 'MANUAL', label: 'Manual' }
                    ]}
                    required
                  />
                  <Input
                    label="Version"
                    value={documentForm.version}
                    onChange={e => setDocumentForm(f => ({ ...f, version: e.target.value }))}
                    placeholder="1.0"
                  />
                </div>
                <Input
                  label="File URL"
                  value={documentForm.file_url}
                  onChange={e => setDocumentForm(f => ({ ...f, file_url: e.target.value }))}
                  placeholder="https://..."
                />
              </>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancel
              </Button>
              <Button type="submit" loading={formLoading}>
                Save Changes
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};

export default TrainingDevelopment;
