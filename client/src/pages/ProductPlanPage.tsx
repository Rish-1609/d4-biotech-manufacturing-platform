import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Clock, Settings, Zap, Shield, Globe, Smartphone, Eye, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react';
import d4Logo from '../assets/d4-logo.png';

const ProductPlanPage: React.FC = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('modules');

  const moduleCategories = [
    {
      id: 'customer-management',
      title: 'Customer Management (CRM)',
      status: 'built',
      description: 'Manage accounts, contacts, contracts, SLAs, service',
      features: [
        { name: 'Account/Contact Management', status: 'built', description: 'Price lists, quotes, CPQ, ticketing, customer 360, portals', competitors: 'Salesforce Sales/Service Cloud, MS Dynamics 365 Sales, HubSpot, Zoho CRM' },
        { name: 'Agent 360', status: 'built', description: 'Cross ERP+ops data; auto-reconciles customer master, dedupes, enriches; conversational "Ask" for any customer metric; auto-creates service/RMA tasks', competitors: 'Salesforce Sales/Service Cloud, MS Dynamics 365 Sales, HubSpot, Zoho CRM' }
      ],
      upcomingFeatures: [
        { name: 'AI-Powered Customer Insights', description: 'Advanced customer behavior analytics and predictive modeling', timeline: 'Q2 2026', priority: 'high' }
      ]
    },
    {
      id: 'order-management',
      title: 'Order Management (OMS)',
      status: 'built',
      description: 'Capture, validate, allocate, orchestrate orders',
      features: [
        { name: 'Multi-channel Order Capture', status: 'built', description: 'ATP/CTP, pricing & promotions, split shipments, returns initiation, invoicing hooks', competitors: 'SAP S/4HANA SD/ATP, Oracle Order Mgmt & NetSuite, Manhattan OMS, IBM Sterling OMS, Salesforce OMS' },
        { name: 'Self-healing Orders', status: 'built', description: 'Fixes bad item/customer refs, agent auto-allocates to plants/DCs, re-promises dates based on real-time capacity & stock; works as smart layer over existing ERP so no rip-and-replace', competitors: 'SAP S/4HANA SD/ATP, Oracle Order Mgmt & NetSuite, Manhattan OMS, IBM Sterling OMS, Salesforce OMS' }
      ],
      upcomingFeatures: [
        { name: 'Voice Order Processing', description: 'Natural language order entry and modification', timeline: 'Q3 2026', priority: 'medium' }
      ]
    },
    {
      id: 'planning',
      title: 'Planning',
      status: 'built',
      description: 'S&OP, S&OE, capacity & material planning',
      features: [
        { name: 'MPS/MRP Planning', status: 'built', description: 'Finite capacity planning, rough-cut capacity, what-if scenarios, constrained planning', competitors: 'SAP IBP, Kinaxis RapidResponse, o9 Solutions, Blue Yonder Planning, Anaplan' },
        { name: 'Agents Simulate & Implement', status: 'built', description: 'Plan changes (not just recommend); pulls live machine uptime, RM lead times, and customer priority; auto-publishes plan to production/procurement with approvals', competitors: 'SAP IBP, Kinaxis RapidResponse, o9 Solutions, Blue Yonder Planning, Anaplan' }
      ],
      upcomingFeatures: [
        { name: 'Digital Twin Planning', description: 'Virtual factory simulation for scenario planning', timeline: 'Q2 2026', priority: 'high' }
      ]
    },
    {
      id: 'demand-forecasting',
      title: 'Demand Forecasting',
      status: 'built',
      description: 'Forecast demand & uncertainty',
      features: [
        { name: 'Hierarchical Forecasts', status: 'built', description: 'Seasonality, causal drivers, promo/mult models, consensus workflow, forecast accuracy KPIs', competitors: 'SAP IBP Demand, Blue Yonder, Kinaxis, ToolsGroup, o9, Amazon Forecast (infra)' },
        { name: 'Hybrid ML + Rules', status: 'built', description: 'Lead-time aware safety stock; agents reconcile POS/orders/returns; explains forecast in plain language; closes loop by creating reorder tasks/alerts automatically', competitors: 'SAP IBP Demand, Blue Yonder, Kinaxis, ToolsGroup, o9, Amazon Forecast (infra)' }
      ],
      upcomingFeatures: [
        { name: 'Market Intelligence Integration', description: 'External market data integration for enhanced forecasting', timeline: 'Q4 2026', priority: 'medium' }
      ]
    },
    {
      id: 'procurement',
      title: 'Procurement',
      status: 'built',
      description: 'Source-to-PO execution',
      features: [
        { name: 'RFQ/RFP Management', status: 'built', description: 'Vendor quote compare, PO creation, approvals, 3-way match hooks, spend analytics', competitors: 'SAP Ariba Buying & Invoicing, Coupa, GEP SMART, Ivalua, Jaggaer, Procol' },
        { name: 'Autonomous RFQs', status: 'built', description: 'On thresholds, multi-channel quote ingestion (email/portal/PDF), agent-led negotiations templates, solicits pricing, creates POs & routes approvals with governance', competitors: 'SAP Ariba Buying & Invoicing, Coupa, GEP SMART, Ivalua, Jaggaer, Procol' }
      ],
      upcomingFeatures: [
        { name: 'AI Contract Analysis', description: 'Automated contract review and risk assessment', timeline: 'Q1 2027', priority: 'high' }
      ]
    },
    {
      id: 'supplier-management',
      title: 'Supplier Management',
      status: 'built',
      description: 'Onboarding, risk & performance',
      features: [
        { name: 'KYC/KYS Management', status: 'built', description: 'Document & compliance checks, scorecards, corrective actions, supply chain portal', competitors: 'SAP Ariba SLP, Coupa Supplier, Jaggaer, HICX, GEP' },
        { name: 'Agentic Onboarding', status: 'built', description: 'Verifies docs (PAN/GST, ISO, COA), continuous performance scoring from deliveries, auto-blacklists, auto-populates rules with audit trail', competitors: 'SAP Ariba SLP, Coupa Supplier, Jaggaer, HICX, GEP' }
      ],
      upcomingFeatures: [
        { name: 'Supplier Network Analytics', description: 'Network effect analysis and risk propagation modeling', timeline: 'Q3 2026', priority: 'medium' }
      ]
    },
    {
      id: 'inventory-management',
      title: 'Inventory Management',
      status: 'built',
      description: 'Control on-hand/available/valued stock',
      features: [
        { name: 'Stock Control', status: 'built', description: 'Item/serial, min-max & reorder policies, cycle counting, valuation, multi-site visibility', competitors: 'SAP MM, Oracle Inventory, NetSuite Inventory, Infor, Epicor' },
        { name: 'Self-healing Stock Register', status: 'built', description: 'Fixes mismatches across WMS/ERP/Excel, predictive reorder with service-level targets, instant "Ask" for low stock by plant/SKU; pushes actions to procurement/production', competitors: 'SAP MM, Oracle Inventory, NetSuite Inventory, Infor, Epicor' }
      ],
      upcomingFeatures: [
        { name: 'IoT Inventory Tracking', description: 'Real-time RFID and sensor-based inventory monitoring', timeline: 'Q1 2027', priority: 'high' }
      ]
    },
    {
      id: 'warehouse-management',
      title: 'Warehouse Management (WMS)',
      status: 'built',
      description: 'In-warehouse execution',
      features: [
        { name: 'Warehouse Operations', status: 'built', description: 'Receiving/ASN, putaway, slotting, picking/packing, cycle counting, kitting, yard, labor mgmt', competitors: 'SAP EWM, Manhattan WMS, Blue Yonder WMS, Oracle WMS Cloud, Korber' },
        { name: 'Lightweight Orchestration', status: 'built', description: 'Layer adds agentic sorting & labor suggestions over existing WMS; detects gate errors throughout, closes tasks via chat/TMS/visibility tools; brings info to New FG', competitors: 'SAP EWM, Manhattan WMS, Blue Yonder WMS, Oracle WMS Cloud, Korber' }
      ],
      upcomingFeatures: [
        { name: 'Autonomous Warehouse Robots', description: 'Integration with robotic picking and sorting systems', timeline: 'Q4 2026', priority: 'medium' }
      ]
    },
    {
      id: 'production-orchestration',
      title: 'Production (MES-lite orchestration)',
      status: 'built',
      description: 'Convert plans into jobs & track execution',
      features: [
        { name: 'Manufacturing Execution', status: 'built', description: 'Work orders, routing/BOM, Gantt scheduling, NC programming, WIP tracking, certificates', competitors: 'Siemens Opcenter, Rockwell FactoryTalk, GE Proficy, Tulip, Ignition' },
        { name: 'Agent Scheduler', status: 'built', description: 'Rebalances jobs in real time on delays/quality holds; puts machine states, raises QC lots & CAPA tasks automatically; integrates to MES if present or runs light-MES if not', competitors: 'Siemens Opcenter, Rockwell FactoryTalk, GE Proficy, Tulip, Ignition' }
      ],
      upcomingFeatures: [
        { name: 'AR Production Guidance', description: 'Augmented reality work instructions and quality checks', timeline: 'Q2 2026', priority: 'high' }
      ]
    },
    {
      id: 'quality-control',
      title: 'Packing & Quality Control (QMS hooks)',
      status: 'built',
      description: 'In-process & final QC; packing compliance',
      features: [
        { name: 'Quality Management', status: 'built', description: 'Test plans, inspections, sampling, deviations, CAPA, label/pack spec, certificates', competitors: 'ETQ Reliance, Sparta TrackWise, MasterControl, Veeva QualityOne' },
        { name: 'Auto-generated QC Lots', status: 'built', description: 'From events (new batch, supplier risk), OCR on COAs, links failures back to supplier/WO; explainable decisions and full prompt audit trail for regulated audits', competitors: 'ETQ Reliance, Sparta TrackWise, MasterControl, Veeva QualityOne' }
      ],
      upcomingFeatures: [
        { name: 'AI Visual Inspection', description: 'Computer vision-based automated quality inspection', timeline: 'Q3 2026', priority: 'high' }
      ]
    },
    {
      id: 'equipment-management',
      title: 'Equipment Management (EAM/CMMS)',
      status: 'built',
      description: 'Maintain assets & tool rooms',
      features: [
        { name: 'Asset Management', status: 'built', description: 'Asset registry, PM schedules, work orders, spares, IoT/condition monitoring', competitors: 'IBM Maximo, Infor EAM, Fiix, UpKeep, ServiceNow FSM' },
        { name: 'Predictive Maintenance Agents', status: 'built', description: 'Blend sensor + failure history, create failure POs automatically; balances downtime vs due-date risk in the production schedule', competitors: 'IBM Maximo, Infor EAM, Fiix, UpKeep, ServiceNow FSM' }
      ],
      upcomingFeatures: [
        { name: 'Digital Twin Maintenance', description: 'Virtual equipment modeling for predictive maintenance', timeline: 'Q1 2027', priority: 'high' }
      ]
    },
    {
      id: 'logistics',
      title: 'Dispatch & Logistics (TMS hooks)',
      status: 'built',
      description: 'Plan and track outbound',
      features: [
        { name: 'Transportation Management', status: 'built', description: 'Shipment planning, carrier selection, freight rating, track & trace, POD, freight audit', competitors: 'Oracle OTM, SAP TM, Blue Yonder TMS, Descartes, Project44 (visibility)' },
        { name: 'Agent Picks Carrier', status: 'built', description: 'By cost/OTD/risk, live ETA exceptions re-scheduling & customer contact, plus real-time TMS/visibility updates', competitors: 'Oracle OTM, SAP TM, Blue Yonder TMS, Descartes, Project44 (visibility)' }
      ],
      upcomingFeatures: [
        { name: 'Autonomous Delivery Planning', description: 'AI-optimized route planning with real-time adjustments', timeline: 'Q4 2026', priority: 'medium' }
      ]
    },
    {
      id: 'returns-logistics',
      title: 'Return & Reverse Logistics',
      status: 'built',
      description: 'Manage returns, repair, refurbish',
      features: [
        { name: 'Returns Management', status: 'built', description: 'RMA creation, triage rules, disposition, return flows, credit automation', competitors: 'Manhattan Returns, Salesforce Service + OMS, Optoro' },
        { name: 'Root-cause Agents', status: 'built', description: 'Tie returns to supplier lot/WO; auto-triggers CAPA/supplier claims; optimizes refurb vs scrap based on margin & capacity', competitors: 'Manhattan Returns, Salesforce Service + OMS, Optoro' }
      ],
      upcomingFeatures: [
        { name: 'Circular Economy Integration', description: 'Full lifecycle tracking for sustainable manufacturing', timeline: 'Q2 2027', priority: 'medium' }
      ]
    },
    {
      id: 'finance',
      title: 'Finance',
      status: 'built',
      description: 'Record-to-report & order-to-cash hooks',
      features: [
        { name: 'Financial Operations', status: 'built', description: 'AP/AR integration, GR/IR, accruals, cost & margin, budget vs actuals, close acceleration', competitors: 'SAP S/4HANA Finance, Oracle Fusion ERP, NetSuite, BlackLine, Trintech' },
        { name: 'Live ops → Finance', status: 'built', description: 'Invoices matched by agents; exception handling in chat; margin leakage detector (price/variance/freight); cost analytics auto-narrated for CFO', competitors: 'SAP S/4HANA Finance, Oracle Fusion ERP, NetSuite, BlackLine, Trintech' }
      ],
      upcomingFeatures: [
        { name: 'Predictive Cash Flow', description: 'AI-driven cash flow forecasting and optimization', timeline: 'Q1 2027', priority: 'high' }
      ]
    },
    {
      id: 'compliance-audit',
      title: 'Compliance & Audit',
      status: 'built',
      description: 'Guardrails for data & AI actions',
      features: [
        { name: 'Compliance Management', status: 'built', description: 'Policy engine, RBAC/SoD, audit trails, PI/PHI controls, regulatory mapping (FDA/GDPR/PCI)', competitors: 'OneTrust, MetricStream, SAI360, Veeva QualityOne' },
        { name: 'AgenticShield', status: 'built', description: 'LLM firewall, prompt audit, private LLM routing, policy-aware agents; exportable audit packs (who/what/why) for any action; zero-trust by design', competitors: 'OneTrust, MetricStream, SAI360, Veeva QualityOne' }
      ],
      upcomingFeatures: [
        { name: 'Regulatory Intelligence', description: 'Automated regulatory change monitoring and compliance updates', timeline: 'Q3 2027', priority: 'medium' }
      ]
    }
  ];

  const platformFeatures = [
    {
      title: 'Multi-Tenant Architecture',
      description: 'Scalable cloud infrastructure supporting multiple organizations',
      status: 'built',
      icon: <Globe className="text-blue-500" size={24} />
    },
    {
      title: 'API Ecosystem',
      description: 'Comprehensive REST APIs for seamless third-party integrations',
      status: 'built',
      icon: <Settings className="text-green-500" size={24} />
    },
    {
      title: 'Mobile Applications',
      description: 'Native iOS and Android apps for on-the-go management',
      status: 'beta',
      icon: <Smartphone className="text-purple-500" size={24} />
    },
    {
      title: 'Real-Time Processing',
      description: 'Event-driven architecture for instant data processing',
      status: 'built',
      icon: <Zap className="text-yellow-500" size={24} />
    },
    {
      title: 'Enterprise Security',
      description: 'SOC 2 compliant with advanced encryption and access controls',
      status: 'built',
      icon: <Shield className="text-red-500" size={24} />
    },
    {
      title: 'Advanced Monitoring',
      description: 'Comprehensive system monitoring and performance analytics',
      status: 'built',
      icon: <Eye className="text-indigo-500" size={24} />
    }
  ];

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'built':
        return <Check className="text-green-500" size={16} />;
      case 'beta':
        return <Settings className="text-blue-500" size={16} />;
      case 'upcoming':
        return <Clock className="text-orange-500" size={16} />;
      default:
        return null;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'built':
        return <span className="bg-green-100 text-green-700 text-xs px-2 py-1 rounded-full font-medium">Built</span>;
      case 'beta':
        return <span className="bg-blue-100 text-blue-700 text-xs px-2 py-1 rounded-full font-medium">Beta</span>;
      case 'upcoming':
        return <span className="bg-orange-100 text-orange-700 text-xs px-2 py-1 rounded-full font-medium">Upcoming</span>;
      default:
        return null;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'high':
        return <span className="bg-red-100 text-red-700 text-xs px-2 py-1 rounded-full font-medium">High Priority</span>;
      case 'medium':
        return <span className="bg-yellow-100 text-yellow-700 text-xs px-2 py-1 rounded-full font-medium">Medium Priority</span>;
      case 'low':
        return <span className="bg-gray-100 text-gray-700 text-xs px-2 py-1 rounded-full font-medium">Low Priority</span>;
      default:
        return null;
    }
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
          <span className="text-xl font-bold text-gray-900">D4 Product Plan</span>
        </div>
        <nav className="flex items-center space-x-4 sm:space-x-6 md:space-x-8">
          <button
            onClick={() => navigate('/')}
            className="text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200"
          >
            Home
          </button>
          <button
            onClick={() => navigate('/solutions')}
            className="text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200"
          >
            Solutions
          </button>
          <button
            className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-3 py-1.5 sm:px-5 sm:py-2 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
            onClick={() => navigate('/auth')}
          >
            <span className="text-sm sm:text-base">Open Workspace</span>
          </button>
        </nav>
      </header>

      {/* Hero Section */}
      <section className="py-16 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <div className="max-w-7xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl font-extrabold mb-6">
            D4 Product Plan & Roadmap
          </h1>
          <p className="text-xl text-white text-opacity-90 mb-8 max-w-3xl mx-auto">
            Comprehensive manufacturing platform with built-in modules, upcoming features, and competitive landscape analysis. 
            See how D4 leads the digital manufacturing transformation.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              className="bg-white text-primary-600 hover:bg-gray-100 font-semibold px-8 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg"
              onClick={() => navigate('/solutions')}
            >
              Explore Solutions
            </button>
            <button
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-semibold px-8 py-3 rounded-lg transition-all duration-200"
              onClick={() => navigate('/auth')}
            >
              Try D4 Platform
            </button>
          </div>
        </div>
      </section>

      {/* Content Tabs */}
      <section className="py-8 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">D4 Manufacturing Platform Overview</h2>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Comprehensive manufacturing operations platform with 15 core modules and competitive analysis
            </p>
          </div>

          {/* Tab Navigation */}
          <div className="flex justify-center mb-8">
            <div className="bg-gray-100 p-1 rounded-lg">
              <button
                onClick={() => setActiveTab('modules')}
                className={`px-6 py-2 rounded-md font-medium transition-all ${
                  activeTab === 'modules' 
                    ? 'bg-white text-primary-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Module Details
              </button>
              <button
                onClick={() => setActiveTab('competitive')}
                className={`px-6 py-2 rounded-md font-medium transition-all ${
                  activeTab === 'competitive' 
                    ? 'bg-white text-primary-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Competitive Landscape
              </button>
              <button
                onClick={() => setActiveTab('platform')}
                className={`px-6 py-2 rounded-md font-medium transition-all ${
                  activeTab === 'platform' 
                    ? 'bg-white text-primary-600 shadow-sm' 
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Platform Features
              </button>
            </div>
          </div>

          {/* Module Details Tab */}
          {activeTab === 'modules' && (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Module</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Purpose</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Built Features</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">D4-XAI Advantage</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Upcoming Features</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {moduleCategories.map((module) => (
                      <tr key={module.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div>
                              <h3 className="font-semibold text-gray-900">{module.title}</h3>
                              {getStatusBadge(module.status)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <p className="text-sm text-gray-700">{module.description}</p>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            {module.features.map((feature, idx) => (
                              <div key={idx} className="flex items-start space-x-2">
                                {getStatusIcon(feature.status)}
                                <div>
                                  <p className="font-medium text-sm text-gray-900">{feature.name}</p>
                                  <p className="text-xs text-gray-600">{feature.description}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            {module.features.map((feature, idx) => (
                              <div key={idx} className="text-xs text-blue-700 bg-blue-50 p-2 rounded">
                                <strong>How D4-XAI is better:</strong> {feature.description}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            {module.upcomingFeatures.map((feature, idx) => (
                              <div key={idx} className="flex items-start space-x-2">
                                <Clock className="text-orange-500 mt-1" size={12} />
                                <div>
                                  <p className="font-medium text-sm text-gray-900">{feature.name}</p>
                                  <p className="text-xs text-gray-600">{feature.description}</p>
                                  <div className="flex items-center space-x-2 mt-1">
                                    {getPriorityBadge(feature.priority)}
                                    <span className="text-xs text-gray-500">{feature.timeline}</span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Competitive Landscape Tab */}
          {activeTab === 'competitive' && (
            <div className="bg-white rounded-xl shadow-lg overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Module</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Industry-Standard Sub-modules / Features</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Leading Incumbent Products</th>
                      <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">How D4-XAI is Better / Different</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {moduleCategories.map((module) => (
                      <tr key={module.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4">
                          <div className="flex items-center space-x-2">
                            <div>
                              <h3 className="font-semibold text-gray-900">{module.title}</h3>
                              {getStatusBadge(module.status)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            {module.features.map((feature, idx) => (
                              <p key={idx} className="text-sm text-gray-700">{feature.description}</p>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            {module.features.map((feature, idx) => (
                              <p key={idx} className="text-sm text-gray-700">{feature.competitors}</p>
                            ))}
                          </div>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-2">
                            {module.features.map((_, idx) => (
                              <div key={idx} className="text-sm text-blue-700 bg-blue-50 p-2 rounded">
                                <strong>D4 Advantage:</strong> Advanced AI agents with real-time optimization, autonomous decision-making, and seamless integration across manufacturing operations.
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Platform Features Tab */}
          {activeTab === 'platform' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {platformFeatures.map((feature, index) => (
                <div key={index} className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow">
                  <div className="flex items-center space-x-3 mb-4">
                    {feature.icon}
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{feature.title}</h3>
                      {getStatusBadge(feature.status)}
                    </div>
                  </div>
                  <p className="text-gray-600">{feature.description}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Transform Your Manufacturing?</h2>
          <p className="text-xl text-white text-opacity-90 mb-8 max-w-2xl mx-auto">
            Experience the complete D4 manufacturing platform with all modules and features included.
          </p>
          <div className="flex flex-col sm:flex-row justify-center gap-4">
            <button
              className="bg-white text-primary-600 hover:bg-gray-100 font-semibold px-8 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg flex items-center justify-center"
              onClick={() => navigate('/auth')}
            >
              Start Free Trial
              <ArrowRight className="ml-2" size={20} />
            </button>
            <button
              className="bg-transparent border-2 border-white text-white hover:bg-white hover:text-primary-600 font-semibold px-8 py-3 rounded-lg transition-all duration-200"
              onClick={() => navigate('/solutions')}
            >
              Explore Solutions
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
            <button onClick={() => navigate('/product-plan')} className="text-gray-300 hover:text-white transition-colors duration-200">Product Plan</button>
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

export default ProductPlanPage;
