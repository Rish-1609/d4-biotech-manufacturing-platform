import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Star } from 'lucide-react';
import d4Logo from '../assets/d4-logo.png';

const SolutionsPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Define solution areas (categories for filtering) - matching D4's actual categories
  const solutionAreas = [
    { id: 'production-planning', label: 'Production Planning & Control' },
    { id: 'demand-supply-planning', label: 'Demand & Supply Planning' },
    { id: 'supply-chain', label: 'Supply Chain Management' },
    { id: 'financial-operations', label: 'Financial Operations' },
    { id: 'equipment-asset', label: 'Equipment & Asset Management' },
    { id: 'data-analytics', label: 'Data & Analytics Platform' }
  ];

  // Define all solutions in a flat structure - matching the dropdown exactly
  const allSolutions = [
    // Production Planning & Control
    {
      id: 'production-scheduling',
      title: 'Production Scheduling & Optimization',
      description: 'AI-powered production scheduling with real-time optimization and resource allocation.',
      category: 'production-planning',
      categoryLabel: 'Production Planning & Control',
      link: '/solutions/production-scheduling',
      trending: false
    },
    {
      id: 'mes',
      title: 'Manufacturing Execution System (MES)',
      description: 'Real-time production monitoring and control with comprehensive shop floor visibility.',
      category: 'production-planning',
      categoryLabel: 'Production Planning & Control',
      link: '/solutions/mes',
      trending: false
    },
    {
      id: 'quality-control',
      title: 'Quality Control & Assurance',
      description: 'Automated quality tracking and compliance management with statistical process control.',
      category: 'production-planning',
      categoryLabel: 'Production Planning & Control',
      link: '/solutions/quality-control',
      trending: false
    },
    {
      id: 'bom-management',
      title: 'Bill of Materials (BOM) Management',
      description: 'Complete product structure and component tracking with change management.',
      category: 'production-planning',
      categoryLabel: 'Production Planning & Control',
      link: '/solutions/bom-management',
      trending: false
    },

    // Demand & Supply Planning
    {
      id: 'demand-forecasting',
      title: 'Demand Forecasting & Planning',
      description: 'AI-powered demand forecasting with machine learning algorithms for accurate prediction and planning.',
      category: 'demand-supply-planning',
      categoryLabel: 'Demand & Supply Planning',
      link: '/solutions/demand-forecasting',
      trending: true
    },
    {
      id: 'supply-planning',
      title: 'Supply Planning & Optimization',
      description: 'Advanced supply planning with optimization algorithms for efficient resource allocation.',
      category: 'demand-supply-planning',
      categoryLabel: 'Demand & Supply Planning',
      link: '/solutions/supply-planning',
      trending: false
    },
    {
      id: 'sales-operations-planning',
      title: 'Sales & Operations Planning (S&OP)',
      description: 'Integrated business planning that aligns sales, operations, and financial objectives.',
      category: 'demand-supply-planning',
      categoryLabel: 'Demand & Supply Planning',
      link: '/solutions/sales-operations-planning',
      trending: true
    },
    {
      id: 'capacity-planning',
      title: 'Capacity Planning & Management',
      description: 'Strategic capacity planning with resource optimization and constraint management.',
      category: 'demand-supply-planning',
      categoryLabel: 'Demand & Supply Planning',
      link: '/solutions/capacity-planning',
      trending: false
    },

    // Supply Chain Management
    {
      id: 'supplier-management',
      title: 'Supplier Relationship Management',
      description: 'End-to-end supplier collaboration and performance tracking with risk management.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/supplier-management',
      trending: true
    },
    {
      id: 'customer-management',
      title: 'Customer Relationship Management',
      description: 'Comprehensive customer lifecycle management with analytics, credit management, and collaboration tools.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/customer-management',
      trending: true
    },
    {
      id: 'order-management',
      title: 'Order Management & Fulfillment',
      description: 'Comprehensive order lifecycle management from creation to delivery with real-time tracking.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/order-management',
      trending: true
    },
    {
      id: 'procurement',
      title: 'Procurement Optimization',
      description: 'RFQ management and procurement analytics with spend optimization.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/procurement',
      trending: false
    },
    {
      id: 'inventory-planning',
      title: 'Inventory Planning & Control',
      description: 'Smart inventory optimization with demand forecasting and automated replenishment.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/inventory-planning',
      trending: false
    },
    {
      id: 'logistics',
      title: 'Logistics & Distribution',
      description: 'Shipment tracking and distribution optimization with route planning.',
      category: 'supply-chain',
      categoryLabel: 'Supply Chain Management',
      link: '/solutions/logistics',
      trending: false
    },

    // Financial Operations
    {
      id: 'accounts-payable',
      title: 'Accounts Payable Management',
      description: 'Automated invoice processing and payment workflows with approval management.',
      category: 'financial-operations',
      categoryLabel: 'Financial Operations',
      link: '/solutions/accounts-payable',
      trending: false
    },
    {
      id: 'accounts-receivable',
      title: 'Accounts Receivable Management',
      description: 'Customer invoice tracking and collection optimization with payment processing.',
      category: 'financial-operations',
      categoryLabel: 'Financial Operations',
      link: '/solutions/accounts-receivable',
      trending: false
    },
    {
      id: 'cost-management',
      title: 'Cost Management & Analytics',
      description: 'Real-time cost tracking and profitability analysis with budget controls.',
      category: 'financial-operations',
      categoryLabel: 'Financial Operations',
      link: '/solutions/cost-management',
      trending: false
    },
    {
      id: 'financial-planning',
      title: 'Financial Planning & Budgeting',
      description: 'Manufacturing budget planning and variance analysis with forecasting.',
      category: 'financial-operations',
      categoryLabel: 'Financial Operations',
      link: '/solutions/financial-planning',
      trending: false
    },

    // Equipment & Asset Management
    {
      id: 'equipment-management',
      title: 'Equipment Management System',
      description: 'Comprehensive equipment tracking and maintenance with asset lifecycle management.',
      category: 'equipment-asset',
      categoryLabel: 'Equipment & Asset Management',
      link: '/solutions/equipment-management',
      trending: false
    },
    {
      id: 'predictive-maintenance',
      title: 'Predictive Maintenance',
      description: 'AI-driven maintenance scheduling and fault prediction with IoT integration.',
      category: 'equipment-asset',
      categoryLabel: 'Equipment & Asset Management',
      link: '/solutions/predictive-maintenance',
      trending: true
    },
    {
      id: 'asset-performance',
      title: 'Asset Performance Optimization',
      description: 'Real-time asset monitoring and performance analytics with efficiency tracking.',
      category: 'equipment-asset',
      categoryLabel: 'Equipment & Asset Management',
      link: '/solutions/asset-performance',
      trending: false
    },

    // Data & Analytics Platform
    {
      id: 'manufacturing-analytics',
      title: 'Manufacturing Analytics',
      description: 'Real-time dashboards and manufacturing insights with KPI tracking.',
      category: 'data-analytics',
      categoryLabel: 'Data & Analytics Platform',
      link: '/solutions/manufacturing-analytics',
      trending: false
    },
    {
      id: 'ai-optimization',
      title: 'AI-Powered Process Optimization',
      description: 'Machine learning for continuous process improvement and optimization.',
      category: 'data-analytics',
      categoryLabel: 'Data & Analytics Platform',
      link: '/solutions/ai-optimization',
      trending: true
    },
    {
      id: 'data-integration',
      title: 'Data Integration & Management',
      description: 'Unified data platform for manufacturing operations with data governance.',
      category: 'data-analytics',
      categoryLabel: 'Data & Analytics Platform',
      link: '/solutions/data-integration',
      trending: false
    },
    {
      id: 'custom-reporting',
      title: 'Custom Reporting & BI',
      description: 'Advanced reporting with business intelligence and self-service analytics.',
      category: 'data-analytics',
      categoryLabel: 'Data & Analytics Platform',
      link: '/solutions/custom-reporting',
      trending: false
    }
  ];

  // Filter solutions based on search term and selected categories
  const filteredSolutions = useMemo(() => {
    let filtered = allSolutions;

    // Filter by search term
    if (searchTerm) {
      filtered = filtered.filter(solution =>
        solution.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        solution.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        solution.categoryLabel.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    // Filter by selected categories
    if (selectedCategories.length > 0) {
      filtered = filtered.filter(solution =>
        selectedCategories.includes(solution.category)
      );
    }

    return filtered;
  }, [searchTerm, selectedCategories]);

  const handleCategoryToggle = (categoryId: string) => {
    setSelectedCategories(prev =>
      prev.includes(categoryId)
        ? prev.filter(id => id !== categoryId)
        : [...prev, categoryId]
    );
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="w-full flex items-center justify-between px-4 sm:px-8 py-4 bg-white shadow-sm sticky top-0 z-50">
        <div 
          className="flex items-center space-x-2 sm:space-x-3 cursor-pointer"
          onClick={() => navigate('/')}
        >
          <img src={d4Logo} alt="D4 Logo" className="w-8 h-8 sm:w-10 sm:h-10 rounded bg-white object-contain" />
          <span className="text-xl font-bold text-gray-900">D4 Solutions</span>
        </div>
        <nav className="flex items-center space-x-4 sm:space-x-6 md:space-x-8">
          <button
            onClick={() => navigate('/')}
            className="text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200"
          >
            Home
          </button>
          <button
            className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-3 py-1.5 sm:px-5 sm:py-2 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
            onClick={() => navigate('/auth')}
          >
            <span className="text-sm sm:text-base">Open Workspace</span>
          </button>
        </nav>
      </header>

      {/* Page Title & Description */}
      <section className="py-12 px-4 bg-white border-b">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4">
            Solutions
          </h1>
          <p className="text-xl text-gray-600 max-w-4xl">
            D4's Digital Brain platform is helping global companies across industries transform supply 
            chain, revenue, P&L planning, and decision-making for digital age volatility and 
            complexity. Find more information about the various solutions that our platform is 
            providing.
          </p>
        </div>
      </section>

      {/* Main Content Layout */}
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Left Sidebar - Filters */}
          <div className="lg:w-80 space-y-6">
            {/* Search Bar */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  placeholder="Search a solution ..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
                />
              </div>
            </div>

            {/* Solution Area Filters */}
            <div className="bg-white rounded-lg shadow-sm border p-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Solution Area</h3>
              <div className="space-y-3">
                {solutionAreas.map(area => (
                  <label key={area.id} className="flex items-start space-x-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedCategories.includes(area.id)}
                      onChange={() => handleCategoryToggle(area.id)}
                      className="mt-1 w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500 focus:ring-2"
                    />
                    <span className="text-gray-700 text-sm leading-5">{area.label}</span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Main Content Area - Solutions Grid */}
          <div className="flex-1">
            {filteredSolutions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {filteredSolutions.map(solution => (
                  <div
                    key={solution.id}
                    onClick={() => navigate(solution.link)}
                    className="bg-white rounded-lg shadow-sm border hover:shadow-md transition-all duration-300 cursor-pointer group p-6"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <div className="flex items-center space-x-2 text-sm text-gray-500 font-medium">
                          <div className="w-2 h-2 bg-primary-500 rounded-full"></div>
                          <span>{solution.categoryLabel}</span>
                        </div>
                      </div>
                      {solution.trending && (
                        <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full font-medium flex items-center">
                          <Star size={12} className="mr-1 fill-current" />
                          Trending
                        </span>
                      )}
                    </div>
                    
                    <h3 className="text-lg font-semibold text-gray-900 mb-2 group-hover:text-primary-600 transition-colors duration-200">
                      {solution.title}
                    </h3>
                    
                    <p className="text-gray-600 text-sm leading-relaxed">
                      {solution.description}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="text-gray-400 mb-4">
                  <Search size={48} className="mx-auto" />
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">No solutions found</h3>
                <p className="text-gray-600">
                  Try adjusting your search terms or filters to find what you're looking for.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-white text-opacity-90 mb-8 max-w-2xl mx-auto">
            See how D4's manufacturing solutions can transform your operations and drive growth.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              className="bg-white text-primary-600 hover:bg-gray-100 font-semibold px-8 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
              onClick={() => navigate('/demo')}
            >
              Schedule Demo
            </button>
            <button
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-semibold px-8 py-3 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95"
              onClick={() => navigate('/auth')}
            >
              Start Free Trial
            </button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-8 bg-gray-900 text-white">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between px-4">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <img src={d4Logo} alt="D4 Logo" className="w-8 h-8 rounded bg-white object-contain" />
            <span className="text-white font-semibold">D4 Manufacturing Platform</span>
          </div>
          <div className="flex space-x-6 mb-4 md:mb-0">
            <button onClick={() => navigate('/')} className="text-gray-300 hover:text-white transition-colors duration-200">Home</button>
            <button onClick={() => navigate('/solutions')} className="text-gray-300 hover:text-white transition-colors duration-200">Solutions</button>
            <button onClick={() => navigate('/demo')} className="text-gray-300 hover:text-white transition-colors duration-200">Demo</button>
            <button onClick={() => navigate('/auth')} className="text-gray-300 hover:text-white transition-colors duration-200">Login</button>
          </div>
          <div className="text-gray-400 text-sm">
            &copy; {new Date().getFullYear()} D4. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default SolutionsPage;
