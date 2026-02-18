import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Home, 
  Package, 
  ChevronDown,
  ChevronRight,
  DollarSign,
  User,
  LogOut,
  Bell,
  Factory,
  Download, 
  Atom,
  ClipboardCheck,
  Users,
  FileText,
  Database,
  PackageOpen,
  Wrench,
  Activity,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import d4Logo from '../../assets/d4-logo.png';
import UserProfileModal from '../auth/UserProfileModal';

const Sidebar: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout } = useAuth();
  const [expandedItems, setExpandedItems] = useState<string[]>(['inventory']);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Poll for notifications every 30s (or on mount)
  useEffect(() => {
    const fetchNotifications = async () => {
      try {
        const res = await fetch('/api/notifications');
        const data = await res.json();
        if (data.success) {
          setNotifications(data.data.map((n: any) => ({
            ...n,
            time: new Date(n.createdAt).toLocaleString()
          })));
        }
      } catch (e) {
        // Optionally handle error
      }
    };
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  // Dismiss notification
  const dismissNotification = async (id: string) => {
    await fetch(`/api/notifications/${id}`, { method: 'DELETE' });
    setNotifications(notifications.filter(n => n.id !== id));
  };

  // Remind me later (mark as read)
  const remindNotification = async (id: string) => {
    await fetch(`/api/notifications/${id}/read`, { method: 'POST' });
    setNotifications(notifications.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const toggleExpanded = (item: string) => {
    setExpandedItems(prev => 
      prev.includes(item) 
        ? prev.filter(i => i !== item)
        : [...prev, item]
    );
  };

 
  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: Home,
      path: '/dashboard',
    },
    // Only show these for admin
    ...(user?.role === 'admin' ? [
      {
        id: 'master',
        label: 'Master',
        icon: Database,
        children: [
          {
            id: 'supplier-management',
            label: 'Supplier Management',
            path: '/dashboard/inventory/suppliers',
          },
          {
            id: 'customer-management',
            label: 'Customer Management',
            path: '/dashboard/customers',
          },
          {
            id: 'material-master',
            label: 'Material Master',
            path: '/dashboard/inventory/stock',
          },
          {
            id: 'equipment-management',
            label: 'Equipment Management',
            path: '/dashboard/production/equipment',
          },
          {
            id: 'bom-management',
            label: 'BOM Management',
            path: '/dashboard/production/bom',
          },
        ],
      },
      {
        id: 'production-management',
        label: 'Production Management',
        icon: Factory,
        children: [
          {
            id: 'production-workspace',
            label: 'Production Workspace',
            path: '/dashboard/production-workspace',
          },
          {
            id: 'job-scheduling',
            label: 'Job Scheduling',
            path: '/dashboard/production/scheduling',
          },
          {
            id: 'release-analytics',
            label: 'Release & Analytics',
            path: '/dashboard/production/release-analytics',
          },
        ],
      },
      {
        id: 'production-orders',
        label: 'Production Orders',
        icon: Factory,
        path: '/dashboard/production/orders',
      },
      {
        id: 'qc-management',
        label: 'QC Management',
        icon: ClipboardCheck,
        children: [
            {
            id: 'quality-control-testing',
            label: 'Quality Control Testing',
            path: '/dashboard/qc/materials-management',
          },
          {
            id: 'qc-setup-instructions',
            label: 'Method of Analysis',
            path: '/dashboard/qc/setup-instructions',
          },
          // {
          //   id: 'material-management',
          //   label: 'Material Management',
          //   path: '/dashboard/qc/materials',
          // },
          // {
          //   id: 'sop-management',
          //   label: 'SOP Management',
          //   path: '/dashboard/qc/sop',
          // },
          // {
          //   id: 'capa-records',
          //   label: 'CAPA Records',
          //   path: '/dashboard/qc/capa',
          // },
          // {
          //   id: 'quality-metrics',
          //   label: 'Quality Metrics',
          //   path: '/dashboard/qc/metrics',
          // },
        ],
      },
      {
        id: 'qa-management',
        label: 'Quality Assurance',
        icon: ClipboardCheck,
        children: [
          {
            id: 'qa-batch-release',
            label: 'QA & Batch Release',
            path: '/dashboard/qa/batch-release',
          },
          {
            id: 'capa-management',
            label: 'CAPA Management',
            path: '/dashboard/qa/capa-management',
          },
          {
            id: 'risk-management',
            label: 'Risk Management',
            path: '/dashboard/qa/risk-management',
          },
          {
            id: 'assignment-tracker',
            label: 'Assignment Tracker',
            path: '/dashboard/qa/assignment-tracker',
          },
   
        ],
      },
      {
        id: 'hr-management',
        label: 'HR Management',
        icon: Users,
        children: [
          {
            id: 'employee-management',
            label: 'Employee Management',
            path: '/dashboard/hr/employees',
          },
          {
            id: 'training-development',
            label: 'Training & Development',
            path: '/dashboard/hr/training',
          },
          {
            id: 'performance-management',
            label: 'Performance Management',
            path: '/dashboard/hr/performance',
          },
          {
            id: 'attendance-management',
            label: 'Attendance Management',
            path: '/dashboard/hr/attendance',
          },
          {
            id: 'payroll-management',
            label: 'Payroll Management',
            path: '/dashboard/hr/payroll',
          },
        ],
      },
      {
        id: 'inventory-management',
        label: 'Inventory Management',
        icon: Package,
        children: [
          {
            id: 'inventory-dashboard',
            label: 'Dashboard',
            path: '/dashboard/inventory/dashboard',
          },
          {
            id: 'item-master',
            label: 'Item Master',
            path: '/dashboard/inventory/item-master',
          },
          {
            id: 'stock-movements',
            label: 'Stock Movements',
            path: '/dashboard/inventory/stock-movements',
          },
        ],
      },
      
      {
  id: 'sop-management-new',
  label: 'SOP Management',
  icon: FileText,
  path: '/dashboard/qa/sop-management-new',
},
      // {
      //   id: 'procurement',
      //   label: 'Procurement',
      //   icon: BarChart3,
      //   children: [
      //     {
      //       id: 'rfq-management',
      //       label: 'RFQ Management',
      //       path: '/dashboard/procurement/rfq',
      //     },
      //     {
      //       id: 'procurement-tracker',
      //       label: 'Procurement Tracker',
      //       path: '/dashboard/procurement/tracking',
      //     },
      //   ],
      // },
 
      // {
      //   id: 'equipment-management',
      //   label: 'Equipment Management',
      //   icon: Factory,
      //   path: '/dashboard/production/equipment',
      // },
    //    {
    //   id: 'supplier-management',
    //   label: 'Supplier Management',
    //   icon: User,
    //   path: '/dashboard/inventory/suppliers',
    // },
      // {
      //   id: 'financials',
      //   label: 'Finance',
      //   icon: DollarSign,
      //   children: [
      //     {
      //       id: 'expenses',
      //       label: 'Expenses',
      //       path: '/dashboard/financials/expenses',
      //     },
      //     {
      //       id: 'invoices',
      //       label: 'Invoices',
      //       path: '/dashboard/financials/invoices',
      //     },
      //     {
      //       id: 'payments',
      //       label: 'Payments',
      //       path: '/dashboard/financials/payments',
      //     },
      //     {
      //       id: 'cost-tracking',
      //       label: 'Cost Tracking',
      //       path: '/dashboard/financials/cost-tracking',
      //     },
      //     {
      //       id: 'financial-reports',
      //       label: 'Reports',
      //       path: '/dashboard/financials/reports',
      //     },
      //     {
      //       id: 'account-payables',
      //       label: 'Account Payables',
      //       path: '/dashboard/financials/payables',
      //     },
      //   ],
      // },
    {
      id: 'financials',
      label: 'Finance',
      icon: DollarSign,
      children: [
        {
          id: 'finance-master',
          label: 'Finance Master',
          path: '/dashboard/financials/master',
        },
        {
          id: 'financial-transactions',
          label: 'Transactions',
          path: '/dashboard/financials/transactions',
        },
        {
          id: 'manufacturing-finance',
          label: 'Manufacturing Finance',
          path: '/dashboard/financials/manufacturing',
        },
        {
          id: 'gl-reporting',
          label: 'GL Reporting',
          path: '/dashboard/financials/reporting',
        },
      ],
    },
      // {
      //   id: 'manage-data',
      //   label: 'Manage Data',
      //   icon: Download,
      //   path: '/dashboard/export-data',
      // },
      // {
      //   id: 'analytics',
      //   label: 'Analytics',
      //   icon: Atom,
      //   children: [
      //     {
      //       id: 'procurement-analytics',
      //       label: 'Procurement Analytics',
      //       path: '/dashboard/analytics/procurement',
      //     },
      //     {
      //       id: 'supplier-analytics',
      //       label: 'Supplier Analytics',
      //       path: '/dashboard/analytics/suppliers',
      //     },
      //   ],
      // }
    ] : []),
    {
      id: 'ai-tracker',
      label: 'AI Tracker',
      icon: Activity,
      path: '/dashboard/ai-tracker',
    },
  ];

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    navigate('/auth');
  };

  return (
    <>
      {/* Mobile sidebar toggle button */}
      <button
        className="fixed top-4 left-4 z-40 bg-primary-600 text-white p-2 rounded-lg shadow-lg md:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open sidebar"
      >
        <span className="sr-only">Open sidebar</span>
        <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
        </svg>
      </button>

      {/* Sidebar for desktop */}
      <div className="hidden md:flex w-64 bg-dark-800 text-white h-screen flex-col">
        {/* Header */}
        <div className="flex items-center px-6 py-4 border-b border-dark-700">
          <div className="flex items-center space-x-3">
            <img src={d4Logo} alt="D4 Logo" className="w-8 h-8 rounded-lg bg-white object-contain" />
            <div>
              <h1 className="text-lg font-semibold">D4 Workspace</h1>
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 bg-success-400 rounded-full"></div>
                <span className="text-xs text-gray-400">
                  {user?.role === 'guest' ? 'Guest Mode' : 'Online'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-4 overflow-y-auto">
          <ul className="space-y-2">
            {menuItems.map((item) => (
              <li key={item.id}>
                {item.children ? (
                  <div>
                    <button
                      onClick={() => toggleExpanded(item.id)}
                      className="w-full flex items-center justify-between px-2 py-2 text-sm rounded-lg hover:bg-dark-700 transition-colors"
                    >
                      <div className="flex items-center space-x-3">
                        <item.icon className="h-5 w-5 text-gray-400" />
                        <span className="text-left">{item.label}</span>
                      </div>
                      {expandedItems.includes(item.id) ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                    {expandedItems.includes(item.id) && (
                      <ul className="ml-6 mt-2 space-y-1">
                        {item.children.map((child) => (
                          <li key={child.id}>
                            <button
                              onClick={() => navigate(child.path)}
                              className={`w-full text-left px-2 py-2 text-sm rounded-lg transition-colors ${
                                isActive(child.path)
                                  ? 'bg-primary-600 text-white'
                                  : 'hover:bg-dark-700 text-gray-300'
                              }`}
                            >
                              {child.label}
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ) : (
                  <button
                    onClick={() => navigate(item.path)}
                    className={`w-full flex items-center space-x-3 px-2 py-2 text-sm rounded-lg transition-colors ${
                      isActive(item.path)
                        ? 'bg-primary-600 text-white'
                        : 'hover:bg-dark-700 text-gray-300'
                    }`}
                  >
                    <item.icon className="h-5 w-5" />
                    <span className="text-left">{item.label}</span>
                  </button>
                )}
              </li>
            ))}
          </ul>
        </nav>

        {/* User Profile + Notifications */}
        <div className="border-t border-dark-700 px-4 py-4 relative">
          <div className="flex items-center space-x-3 mb-3">
            <button className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center" onClick={() => setShowProfile(true)} aria-label="Open profile">
              <User className="h-4 w-4 text-white" />
            </button>
            <div className="flex-1">
              <div className="text-sm font-medium">{user?.name}</div>
              <div className="text-xs text-gray-400">{user?.email}</div>
            </div>
            {/* Bell Icon for Notifications */}
            <div className="relative">
              <button
                className="p-2 rounded-full hover:bg-dark-700 focus:outline-none relative"
                onClick={() => setShowNotifications(v => !v)}
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5 text-gray-300" />
                {notifications.some(n => !n.read) && (
                  <span className="absolute top-1 right-1 w-2 h-2 bg-error-500 rounded-full"></span>
                )}
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setShowProfile(true)}
              className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 text-sm rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
            >
              <User className="h-4 w-4" />
              <span>Profile</span>
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 text-sm rounded-lg hover:bg-dark-700 transition-colors text-gray-300"
            >
              <LogOut className="h-4 w-4" />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile sidebar drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="w-64 bg-dark-800 text-white h-full flex flex-col">
            {/* Header */}
            <div className="flex items-center px-6 py-4 border-b border-dark-700">
              <div className="flex items-center space-x-3 w-full">
                <img src={d4Logo} alt="D4 Logo" className="rounded-lg bg-white max-w-[48px] max-h-12 w-12 h-12 object-contain mx-auto" />
                <div className="flex-1">
                  <h1 className="text-lg font-semibold">D4 Workspace</h1>
                  <div className="flex items-center space-x-2">
                    <div className="w-2 h-2 bg-success-400 rounded-full"></div>
                    <span className="text-xs text-gray-400">
                      {user?.role === 'guest' ? 'Guest Mode' : 'Online'}
                    </span>
                  </div>
                </div>
                <button
                  className="ml-auto text-gray-400 hover:text-white"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close sidebar"
                >
                  <svg className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
            {/* Navigation */}
            <nav className="flex-1 px-4 py-4 overflow-y-auto">
              <ul className="space-y-2">
                {menuItems.map((item) => (
                  <li key={item.id} className="mb-2"> {/* Add spacing between menu items */}
                    {item.children ? (
                      <div>
                        <button
                          onClick={() => toggleExpanded(item.id)}
                          className="w-full flex items-center justify-between px-2 py-2 text-sm rounded-lg hover:bg-dark-700 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <item.icon className="h-5 w-5 text-gray-400" />
                            <span className="text-left">{item.label}</span>
                          </div>
                          {expandedItems.includes(item.id) ? (
                            <ChevronDown className="h-4 w-4" />
                          ) : (
                            <ChevronRight className="h-4 w-4" />
                          )}
                        </button>
                        {expandedItems.includes(item.id) && (
                          <ul className="ml-6 mt-2 space-y-1">
                            {item.children.map((child) => (
                              <li key={child.id}>
                                <button
                                  onClick={() => {
                                    navigate(child.path);
                                    setMobileOpen(false);
                                  }}
                                  className={`w-full text-left px-2 py-2 text-sm rounded-lg transition-colors ${
                                    isActive(child.path)
                                      ? 'bg-primary-600 text-white'
                                      : 'hover:bg-dark-700 text-gray-300'
                                  }`}
                                >
                                  {child.label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          navigate(item.path);
                          setMobileOpen(false);
                        }}
                        className={`w-full flex items-center space-x-3 px-2 py-2 text-sm rounded-lg transition-colors ${
                          isActive(item.path)
                            ? 'bg-primary-600 text-white'
                            : 'hover:bg-dark-700 text-gray-300'
                        }`}
                      >
                        <item.icon className="h-5 w-5" />
                        <span className="text-left">{item.label}</span>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </nav>
            {/* User Profile */}
            <div className="border-t border-dark-700 px-4 py-4 mt-4"> {/* Add mt-4 for spacing above profile */}
              <div className="flex items-center space-x-3 mb-3">
                <button className="w-8 h-8 bg-primary-600 rounded-full flex items-center justify-center" onClick={() => setShowProfile(true)} aria-label="Open profile">
                  <User className="h-4 w-4 text-white" />
                </button>
                <div className="flex-1">
                  <div className="text-sm font-medium flex items-center gap-2">
                    {user?.name}
                    {/* Bell Icon for Notifications (mobile, next to username) */}
                    <button
                      className="p-2 rounded-full hover:bg-dark-700 focus:outline-none relative"
                      onClick={() => setShowNotifications(v => !v)}
                      aria-label="Notifications"
                    >
                      <Bell className="h-5 w-5 text-gray-300" />
                      {notifications.some(n => !n.read) && (
                        <span className="absolute top-1 right-1 w-2 h-2 bg-error-500 rounded-full"></span>
                      )}
                    </button>
                  </div>
                  <div className="text-xs text-gray-400">{user?.email}</div>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowProfile(true)}
                  className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 text-sm rounded-lg bg-primary-600 text-white hover:bg-primary-700 transition-colors"
                >
                  <User className="h-4 w-4" />
                  <span>Profile</span>
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 flex items-center justify-center space-x-2 px-3 py-2 text-sm rounded-lg hover:bg-dark-700 transition-colors text-gray-300"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
          {/* Overlay */}
          <div
            className="flex-1 bg-black bg-opacity-40"
            onClick={() => setMobileOpen(false)}
          />
        </div>
      )}
      {/* Notification Dropdown as Portal at top right */}
      {showNotifications && ReactDOM.createPortal(
        <div className="fixed top-4 right-4 w-80 bg-white text-black rounded-lg shadow-lg z-[9999] border border-gray-200">
          <div className="p-4 border-b font-semibold text-gray-800 flex items-center justify-between">
            Notifications
            <button className="text-xs text-primary-600 hover:underline" onClick={() => setNotifications([])}>Clear All</button>
          </div>
          <div className="max-h-80 overflow-y-auto divide-y">
            {notifications.length === 0 ? (
              <div className="p-4 text-center text-gray-400">No notifications</div>
            ) : notifications.map(n => (
              <div key={n.id} className="flex items-start gap-3 p-4 bg-white hover:bg-gray-50 transition">
                <div className={`mt-1 w-2 h-2 rounded-full ${n.type === 'alert' ? 'bg-error-500' : 'bg-warning-400'}`}></div>
                <div className="flex-1">
                  <div className="text-sm font-medium text-gray-900">{n.message}</div>
                  <div className="text-xs text-gray-400 mt-1">{n.time}</div>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    className="text-xs text-error-600 hover:underline"
                    onClick={() => dismissNotification(n.id)}
                  >Dismiss</button>
                  <button
                    className="text-xs text-primary-600 hover:underline"
                    onClick={() => remindNotification(n.id)}
                  >Remind me later</button>
                </div>
              </div>
            ))}
          </div>
        </div>,
        document.body
      )}
      <UserProfileModal isOpen={showProfile} onClose={() => setShowProfile(false)} />
    </>
  );
};

export default Sidebar;