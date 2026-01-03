import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface Solution {
  title: string;
  description: string;
  href: string;
  trending?: boolean;
}

interface SolutionCategory {
  title: string;
  solutions: Solution[];
}

const SolutionsDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const solutionCategories: SolutionCategory[] = [
    {
      title: "Production Planning & Control",
      solutions: [
        {
          title: "Production Scheduling & Optimization",
          description: "AI-powered production scheduling with real-time optimization",
          href: "/solutions/production-scheduling"
        },
        {
          title: "Manufacturing Execution System (MES)",
          description: "Real-time production monitoring and control",
          href: "/solutions/mes"
        },
        {
          title: "Quality Control & Assurance",
          description: "Automated quality tracking and compliance management",
          href: "/solutions/quality-control"
        },
        {
          title: "Bill of Materials (BOM) Management",
          description: "Complete product structure and component tracking",
          href: "/solutions/bom-management"
        }
      ]
    },
    {
      title: "Demand & Supply Planning",
      solutions: [
        {
          title: "Demand Forecasting & Planning",
          description: "AI-powered demand forecasting with machine learning algorithms",
          href: "/solutions/demand-forecasting",
          trending: true
        },
        {
          title: "Supply Planning & Optimization",
          description: "Advanced supply planning with optimization algorithms",
          href: "/solutions/supply-planning"
        },
        {
          title: "Sales & Operations Planning (S&OP)",
          description: "Integrated business planning aligning sales and operations",
          href: "/solutions/sales-operations-planning",
          trending: true
        },
        {
          title: "Capacity Planning & Management",
          description: "Strategic capacity planning with resource optimization",
          href: "/solutions/capacity-planning"
        }
      ]
    },
    {
      title: "Supply Chain Management",
      solutions: [
        {
          title: "Supplier Relationship Management",
          description: "End-to-end supplier collaboration and performance tracking",
          href: "/solutions/supplier-management",
          trending: true
        },
        {
          title: "Customer Relationship Management",
          description: "Complete customer lifecycle management with analytics and credit management",
          href: "/solutions/customer-management",
          trending: true
        },
        {
          title: "Order Management & Fulfillment",
          description: "Complete order lifecycle management from creation to delivery",
          href: "/solutions/order-management",
          trending: true
        },
        {
          title: "Procurement Optimization",
          description: "RFQ management and procurement analytics",
          href: "/solutions/procurement"
        },
        {
          title: "Inventory Planning & Control",
          description: "Smart inventory optimization with demand forecasting",
          href: "/solutions/inventory-planning"
        },
        {
          title: "Logistics & Distribution",
          description: "Shipment tracking and distribution optimization",
          href: "/solutions/logistics"
        }
      ]
    },
    {
      title: "Financial Operations",
      solutions: [
        {
          title: "Accounts Payable Management",
          description: "Automated invoice processing and payment workflows",
          href: "/solutions/accounts-payable"
        },
        {
          title: "Accounts Receivable Management",
          description: "Customer invoice tracking and collection optimization",
          href: "/solutions/accounts-receivable"
        },
        {
          title: "Cost Management & Analytics",
          description: "Real-time cost tracking and profitability analysis",
          href: "/solutions/cost-management"
        },
        {
          title: "Financial Planning & Budgeting",
          description: "Manufacturing budget planning and variance analysis",
          href: "/solutions/financial-planning"
        }
      ]
    },
    {
      title: "Equipment & Asset Management",
      solutions: [
        {
          title: "Equipment Management System",
          description: "Comprehensive equipment tracking and maintenance",
          href: "/solutions/equipment-management"
        },
        {
          title: "Predictive Maintenance",
          description: "AI-driven maintenance scheduling and fault prediction",
          href: "/solutions/predictive-maintenance"
        },
        {
          title: "Asset Performance Optimization",
          description: "Real-time asset monitoring and performance analytics",
          href: "/solutions/asset-performance"
        }
      ]
    },
    {
      title: "Data & Analytics Platform",
      solutions: [
        {
          title: "Manufacturing Analytics",
          description: "Real-time dashboards and manufacturing insights",
          href: "/solutions/manufacturing-analytics"
        },
        {
          title: "AI-Powered Process Optimization",
          description: "Machine learning for continuous process improvement",
          href: "/solutions/ai-optimization"
        },
        {
          title: "Data Integration & Management",
          description: "Unified data platform for manufacturing operations",
          href: "/solutions/data-integration"
        },
        {
          title: "Custom Reporting & BI",
          description: "Advanced reporting with business intelligence",
          href: "/solutions/custom-reporting"
        }
      ]
    }
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        className="flex items-center text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200"
        onClick={() => setIsOpen(!isOpen)}
        onMouseEnter={() => setIsOpen(true)}
      >
        Solutions
        <ChevronDown 
          size={16} 
          className={`ml-1 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} 
        />
      </button>

      {isOpen && (
        <div 
          className="absolute top-full left-1/2 transform -translate-x-1/2 mt-2 bg-white rounded-lg shadow-2xl border border-gray-100 z-50 w-[1000px] max-w-[90vw] max-h-[80vh] overflow-y-auto"
          onMouseLeave={() => setIsOpen(false)}
        >
          <div className="p-4">
            <div className="grid grid-cols-3 gap-4">
              {solutionCategories.slice(0, 3).map((category, categoryIndex) => (
                <div key={categoryIndex} className="space-y-2">
                  <h3 className="font-semibold text-gray-900 text-xs uppercase tracking-wide border-b border-gray-200 pb-1">
                    {category.title}
                  </h3>
                  <div className="space-y-1">
                    {category.solutions.map((solution, solutionIndex) => (
                      <a
                        key={solutionIndex}
                        href={solution.href}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(solution.href);
                          setIsOpen(false);
                        }}
                        className="block p-2 rounded-md hover:bg-gray-50 transition-colors duration-200 group"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center space-x-1">
                              <h4 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors duration-200 text-sm leading-tight">
                                {solution.title}
                              </h4>
                              {solution.trending && (
                                <span className="bg-red-100 text-red-700 text-xs px-1.5 py-0.5 rounded-full font-medium">
                                  Trending
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 leading-tight">
                              {solution.description}
                            </p>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              ))}
            </div>
            
            <div className="border-t border-gray-200 mt-4 pt-4">
              <div className="grid grid-cols-3 gap-4">
                {solutionCategories.slice(3).map((category, categoryIndex) => (
                  <div key={categoryIndex + 3} className="space-y-2">
                    <h3 className="font-semibold text-gray-900 text-xs uppercase tracking-wide border-b border-gray-200 pb-1">
                      {category.title}
                    </h3>
                    <div className="space-y-1">
                      {category.solutions.map((solution, solutionIndex) => (
                        <a
                          key={solutionIndex}
                          href={solution.href}
                          onClick={(e) => {
                            e.preventDefault();
                            navigate(solution.href);
                            setIsOpen(false);
                          }}
                          className="block p-2 rounded-md hover:bg-gray-50 transition-colors duration-200 group"
                        >
                          <div className="flex items-start justify-between">
                            <div className="flex-1">
                              <div className="flex items-center space-x-1">
                                <h4 className="font-medium text-gray-900 group-hover:text-primary-600 transition-colors duration-200 text-sm leading-tight">
                                  {solution.title}
                                </h4>
                                {solution.trending && (
                                  <span className="bg-red-100 text-red-700 text-xs px-1.5 py-0.5 rounded-full font-medium">
                                    Trending
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-600 mt-0.5 line-clamp-2 leading-tight">
                                {solution.description}
                              </p>
                            </div>
                          </div>
                        </a>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="border-t border-gray-200 mt-4 pt-3">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-gray-900 text-sm">
                    D4's Digital Manufacturing Platform
                  </h4>
                  <p className="text-xs text-gray-600 mt-0.5">
                    Comprehensive solutions powered by AI and machine learning for modern manufacturing operations
                  </p>
                </div>
                <div className="flex space-x-2">
                  <button
                    onClick={() => {
                      navigate('/solutions');
                      setIsOpen(false);
                    }}
                    className="bg-white border border-primary-600 text-primary-700 px-3 py-1.5 rounded-md font-medium hover:bg-primary-50 transition-colors duration-200 text-sm"
                  >
                    View All Solutions
                  </button>
                  <button
                    onClick={() => {
                      navigate('/demo');
                      setIsOpen(false);
                    }}
                    className="bg-primary-600 text-white px-3 py-1.5 rounded-md font-medium hover:bg-primary-700 transition-colors duration-200 text-sm"
                  >
                    Request Demo
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SolutionsDropdown;
