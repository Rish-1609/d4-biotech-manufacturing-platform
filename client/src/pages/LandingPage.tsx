import React from 'react';
import { useNavigate } from 'react-router-dom';
import d4Logo from '../assets/d4-logo.png';
import svgg from '../assets/data-visualization.svg';
import SolutionsDropdown from '../components/layout/SolutionsDropdown';

const LandingPage: React.FC = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#eaf1ff] to-[#e6eaff] flex flex-col">
      {/* Header */}
      <header className="w-full flex items-center justify-between px-4 sm:px-8 py-4 bg-white shadow-sm sticky top-0 z-50">
        <div className="flex items-center space-x-2 sm:space-x-3">
          <img src={d4Logo} alt="D4 Logo" className="w-8 h-8 sm:w-10 sm:h-10 rounded bg-white object-contain" />
        </div>
        <nav className="flex items-center space-x-4 sm:space-x-6 md:space-x-8">
          <a href="#overview" className="hidden sm:inline-block text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200">Overview</a>
          <div className="hidden sm:inline-block">
            <SolutionsDropdown />
          </div>
          <a href="#services" className="hidden sm:inline-block text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200">Services</a>
          <a href="#industry" className="hidden sm:inline-block text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200">Industry</a>
          <button
            className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-3 py-1.5 sm:px-5 sm:py-2 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
            onClick={() => navigate('/auth')}
          >
            <span className="text-sm sm:text-base">Open Workspace</span>
          </button>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="flex flex-col items-center justify-center flex-1 py-12 sm:py-16 px-4 bg-gradient-to-br from-primary-100 to-secondary-100">
        <div className="max-w-3xl text-center">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 leading-tight">
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-primary-600 to-secondary-600">
              D4 Manufacturing Platform
            </span>
          </h1>
          <p className="text-base sm:text-lg md:text-xl text-gray-700 mb-8 max-w-2xl mx-auto">
            Intelligent manufacturing operations powered by AI. Streamline production planning, optimize supply chains, and accelerate digital transformation with our comprehensive manufacturing suite.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-3 sm:gap-4">
            <button
              className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-5 py-2.5 sm:px-6 sm:py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
              onClick={() => navigate('/auth')}
            >
              Open Workspace
            </button>
            <a
              href="#overview"
              className="bg-white border border-primary-600 text-primary-700 font-semibold px-5 py-2.5 sm:px-6 sm:py-3 rounded-lg shadow-md hover:bg-primary-50 transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
            >
              Learn More
            </a>
          </div>
        </div>
        <div className="mt-8 sm:mt-12 flex justify-center">
          <img src={svgg} alt="D4 Manufacturing Workspace" className="max-w-xs sm:max-w-md md:max-w-xl w-full" />
        </div>
      </section>

      {/* Features Section */}
      <section id="overview" className="py-12 sm:py-16 px-4 bg-gradient-to-b from-[#eaf1ff] to-[#f8faff]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-8 sm:mb-10">
            Intelligent Manufacturing Solutions <span className="block text-sm sm:text-lg font-normal text-gray-500 mt-2">Powered by AI and Industry 4.0 Technologies</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              { icon: "🏭", title: "Smart Production Planning", desc: "AI-driven production scheduling with real-time optimization and resource allocation" },
              { icon: "�", title: "Supply Chain Visibility", desc: "End-to-end supply chain tracking with predictive analytics and risk management" },
              { icon: "�", title: "Predictive Maintenance", desc: "IoT-enabled equipment monitoring with AI-powered maintenance scheduling" },
              { icon: "�", title: "Quality Management", desc: "Automated quality control with statistical process control and compliance tracking" },
              { icon: "💰", title: "Financial Operations", desc: "Integrated financial management with accounts payable/receivable automation" },
              { icon: "�", title: "Real-time Analytics", desc: "Live manufacturing dashboards with KPI monitoring and performance insights" }
            ].map((feature, index) => (
              <div 
                key={index}
                className="bg-white rounded-xl shadow-md p-5 sm:p-6 flex flex-col items-start hover:shadow-lg transition-all duration-300 border border-transparent hover:border-primary-100"
              >
                <span className="text-primary-500 text-2xl mb-2">{feature.icon}</span>
                <h3 className="text-black font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-gray-600 text-sm">{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-12 sm:py-16 px-4 bg-white">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-8 sm:mb-10 max-w-4xl mx-auto">
            D4 brings together comprehensive manufacturing capabilities to transform your operations with intelligent planning, optimization, and automation.
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {[
              { 
                title: "Production Management", 
                items: ["Production scheduling & optimization", "Manufacturing execution system", "Quality control & assurance", "BOM management"] 
              },
              { 
                title: "Supply Chain Operations", 
                items: ["Supplier relationship management", "Procurement optimization", "Inventory planning & control", "Logistics & distribution"] 
              },
              { 
                title: "Financial Operations", 
                items: ["Accounts payable management", "Accounts receivable tracking", "Cost management & analytics", "Financial planning & budgeting"] 
              },
              { 
                title: "Equipment Management", 
                items: ["Equipment tracking & maintenance", "Predictive maintenance scheduling", "Asset performance optimization", "IoT integration"] 
              },
              { 
                title: "Data & Analytics", 
                items: ["Real-time manufacturing dashboards", "AI-powered process optimization", "Data integration & management", "Custom reporting & BI"] 
              },
              { 
                title: "Customer & Compliance", 
                items: ["Customer relationship management", "Regulatory compliance tracking", "Document management", "Audit trail & reporting"] 
              }
            ].map((service, index) => (
              <div 
                key={index}
                className="bg-gray-50 hover:bg-gray-100 rounded-xl shadow-sm p-5 sm:p-6 transition-all duration-300 border border-gray-100 hover:border-primary-100"
              >
                <h3 className="font-semibold text-lg mb-3 text-gray-800">{service.title}</h3>
                <ul className="text-gray-700 text-sm space-y-2">
                  {service.items.map((item, i) => (
                    <li key={i} className="flex items-start">
                      <span className="text-primary-600 mr-2">✔️</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Industry Section */}
      <section id="industry" className="py-12 sm:py-16 px-4 bg-gradient-to-b from-[#eaf1ff] to-[#f8faff]">
        <div className="max-w-6xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-8 sm:mb-10">
            Industry Solutions <span className="block text-sm sm:text-lg font-normal text-gray-500 mt-2">Tailored for Manufacturing Excellence</span>
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {[
              { icon: "🚗", title: "Automotive", desc: "Complete automotive supply chain management with JIT production and quality compliance" },
              { icon: "⚡", title: "Electronics", desc: "High-tech manufacturing with component traceability and rapid product lifecycle management" },
              { icon: "🥤", title: "Food & Beverage", desc: "Food safety compliance, batch tracking, and demand-driven production planning" },
              { icon: "💊", title: "Pharmaceuticals", desc: "GMP compliance, serialization, and end-to-end pharmaceutical supply chain visibility" },
              { icon: "🏗️", title: "Industrial Equipment", desc: "Complex assembly management with engineering change control and service parts planning" },
              { icon: "👕", title: "Textile & Apparel", desc: "Fashion industry agility with seasonal planning and global supplier coordination" },
              { icon: "✈️", title: "Aerospace & Defense", desc: "Mission-critical manufacturing with certification tracking and complex assembly management" },
              { icon: "🔧", title: "Machinery & Tools", desc: "Custom manufacturing with project-based production and service lifecycle management" }
            ].map((industry, index) => (
              <div 
                key={index}
                className="bg-white rounded-xl shadow-md p-5 sm:p-6 flex flex-col items-start hover:shadow-lg transition-all duration-300 border border-transparent hover:border-primary-100"
              >
                <span className="text-primary-500 text-3xl mb-3">{industry.icon}</span>
                <h3 className="text-black font-semibold text-lg mb-2">{industry.title}</h3>
                <p className="text-gray-600 text-sm">{industry.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-12 sm:py-16 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-2xl sm:text-3xl font-bold mb-6">Ready to Transform Your Manufacturing Operations?</h2>
          <p className="text-white text-opacity-90 mb-8 max-w-2xl mx-auto">
            Join industry leaders leveraging our D4 Manufacturing Platform to optimize operations, reduce costs, and accelerate growth.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              className="bg-white text-primary-600 hover:bg-gray-100 font-semibold px-6 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
              onClick={() => navigate('/auth')}
            >
              Start Free Trial
            </button>
            <a
              href="#request-demo"
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-semibold px-6 py-3 rounded-lg transition-all duration-200 transform hover:scale-105 active:scale-95"
            >
              Request Demo
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="w-full py-6 bg-white border-t mt-auto">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between px-4">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <img src={d4Logo} alt="D4 Logo" className="w-8 h-8 rounded bg-white object-contain" />
            <span className="text-gray-700 font-semibold">D4 Manufacturing Platform</span>
          </div>
          <div className="flex space-x-6 mb-4 md:mb-0">
            <a href="#" className="text-gray-500 hover:text-primary-600 transition-colors duration-200">Privacy</a>
            <a href="#" className="text-gray-500 hover:text-primary-600 transition-colors duration-200">Terms</a>
            <a href="#" className="text-gray-500 hover:text-primary-600 transition-colors duration-200">Contact</a>
            <a href="#" className="text-gray-500 hover:text-primary-600 transition-colors duration-200">Support</a>
          </div>
          <div className="text-gray-400 text-sm">
            &copy; {new Date().getFullYear()} D4. All rights reserved.
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;