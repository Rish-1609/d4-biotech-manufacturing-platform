import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Star, Users, Clock, Zap } from 'lucide-react';
import d4Logo from '../assets/d4-logo.png';

interface SolutionDetail {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  longDescription: string;
  icon: string;
  color: string;
  features: string[];
  benefits: string[];
  useCases: Array<{
    title: string;
    description: string;
    metrics: string[];
  }>;
  keyCapabilities: Array<{
    title: string;
    description: string;
    icon: React.ReactNode;
  }>;
  integrations: string[];
  pricing?: {
    starter: string;
    professional: string;
    enterprise: string;
  };
}

const SolutionDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { solutionId } = useParams<{ solutionId: string }>();

  // Solution data - comprehensive data for all D4 solutions
  const solutionData: Record<string, SolutionDetail> = {
    // Production Planning & Control Solutions
    'production-scheduling': {
      id: 'production-scheduling',
      title: 'Production Scheduling & Optimization',
      subtitle: 'AI-Powered Manufacturing Scheduling',
      description: 'Optimize your production schedules with AI-driven algorithms that adapt to real-time constraints and maximize efficiency.',
      longDescription: 'Our advanced production scheduling system uses artificial intelligence and machine learning to create optimal production plans that consider all constraints including material availability, machine capacity, labor resources, and delivery deadlines. The system continuously adapts to changes in real-time, ensuring maximum efficiency and on-time delivery.',
      icon: '🏭',
      color: 'from-blue-500 to-blue-600',
      features: [
        'Real-time schedule optimization',
        'Constraint-based planning',
        'Resource allocation',
        'Capacity planning',
        'What-if scenario analysis',
        'Multi-objective optimization',
        'Drag-and-drop schedule editor',
        'Automated re-scheduling'
      ],
      benefits: [
        'Reduce production lead times by up to 30%',
        'Increase machine utilization by 25%',
        'Improve on-time delivery rates to 98%+',
        'Minimize setup times and changeovers',
        'Optimize labor allocation',
        'Reduce work-in-process inventory'
      ],
      useCases: [
        {
          title: 'Automotive Manufacturing',
          description: 'Coordinate complex assembly lines with hundreds of components and strict quality requirements.',
          metrics: ['30% faster production', '98% on-time delivery', '25% cost reduction']
        },
        {
          title: 'Electronics Assembly',
          description: 'Manage high-volume, fast-changing product mixes with short product lifecycles.',
          metrics: ['40% improved flexibility', '20% cycle time reduction', '35% better resource utilization']
        },
        {
          title: 'Food & Beverage',
          description: 'Handle perishable materials and strict expiration date requirements with seasonal demand.',
          metrics: ['15% waste reduction', '99% compliance rate', '20% throughput increase']
        }
      ],
      keyCapabilities: [
        {
          title: 'AI-Driven Optimization',
          description: 'Advanced algorithms that learn from historical data to improve scheduling decisions',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Real-Time Adaptation',
          description: 'Instantly adjust schedules based on changing conditions and priorities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Collaborative Planning',
          description: 'Enable multiple stakeholders to contribute to and review production plans',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'MES', 'Warehouse Management', 'Quality Management', 'IoT Sensors', 'Supply Chain Management']
    },
    'mes': {
      id: 'mes',
      title: 'Manufacturing Execution System (MES)',
      subtitle: 'Real-Time Production Control',
      description: 'Real-time production monitoring and control with comprehensive shop floor visibility.',
      longDescription: 'Our Manufacturing Execution System provides real-time visibility and control over production operations. Track work orders, monitor equipment performance, manage quality data, and ensure compliance with industry standards. Connect your shop floor to enterprise systems for complete operational transparency.',
      icon: '⚙️',
      color: 'from-green-500 to-green-600',
      features: [
        'Work order management',
        'Real-time production tracking',
        'Quality data collection',
        'Equipment monitoring',
        'Labor tracking and reporting',
        'Material consumption tracking',
        'Performance analytics',
        'Compliance documentation'
      ],
      benefits: [
        'Improve production visibility by 90%',
        'Reduce quality defects by 40%',
        'Increase equipment efficiency by 25%',
        'Accelerate decision-making',
        'Ensure regulatory compliance',
        'Minimize production downtime'
      ],
      useCases: [
        {
          title: 'Pharmaceutical Manufacturing',
          description: 'Ensure GMP compliance and batch tracking for regulated production.',
          metrics: ['100% batch traceability', '50% faster lot release', '90% audit readiness']
        },
        {
          title: 'Discrete Manufacturing',
          description: 'Track complex assemblies and manage bill of materials in real-time.',
          metrics: ['95% order accuracy', '30% productivity gain', '20% inventory reduction']
        }
      ],
      keyCapabilities: [
        {
          title: 'Real-Time Monitoring',
          description: 'Live tracking of production status, quality, and performance metrics',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Quality Integration',
          description: 'Seamless integration with quality control and testing systems',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Workflow Management',
          description: 'Automated workflows for production processes and approvals',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Quality Management', 'Warehouse Management', 'SCADA', 'PLCs', 'LIMS']
    },
    'quality-control': {
      id: 'quality-control',
      title: 'Quality Control & Assurance',
      subtitle: 'Automated Quality Management',
      description: 'Automated quality tracking and compliance management with statistical process control.',
      longDescription: 'Comprehensive quality management system that automates quality processes, tracks performance metrics, and ensures compliance with industry standards. Use statistical process control, real-time monitoring, and automated workflows to maintain consistent quality across all operations.',
      icon: '✅',
      color: 'from-purple-500 to-purple-600',
      features: [
        'Statistical process control (SPC)',
        'Quality plan management',
        'Inspection workflows',
        'Non-conformance tracking',
        'Corrective action management',
        'Supplier quality monitoring',
        'Certificate of analysis',
        'Audit trail management'
      ],
      benefits: [
        'Reduce quality defects by 50%',
        'Improve first-pass yield by 30%',
        'Decrease inspection time by 40%',
        'Ensure 100% compliance',
        'Reduce customer complaints by 60%',
        'Accelerate product releases'
      ],
      useCases: [
        {
          title: 'Aerospace Manufacturing',
          description: 'Meet stringent quality standards for safety-critical components.',
          metrics: ['Zero defect delivery', '100% traceability', '50% faster certification']
        },
        {
          title: 'Medical Device Manufacturing',
          description: 'Ensure FDA compliance and quality system requirements.',
          metrics: ['100% FDA compliance', '40% faster validation', '30% cost reduction']
        }
      ],
      keyCapabilities: [
        {
          title: 'Automated Inspection',
          description: 'AI-powered quality inspection and defect detection systems',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Compliance Management',
          description: 'Built-in compliance frameworks for industry standards',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Quality Analytics',
          description: 'Advanced analytics for quality trends and performance insights',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['MES', 'ERP Systems', 'LIMS', 'Inspection Equipment', 'Statistical Software', 'Document Management']
    },
    'bom-management': {
      id: 'bom-management',
      title: 'Bill of Materials (BOM) Management',
      subtitle: 'Product Structure Management',
      description: 'Complete product structure and component tracking with change management.',
      longDescription: 'Comprehensive BOM management system that maintains accurate product structures, tracks component relationships, and manages engineering changes. Ensure consistency across engineering, manufacturing, and procurement with real-time synchronization and version control.',
      icon: '�',
      color: 'from-orange-500 to-orange-600',
      features: [
        'Multi-level BOM structure',
        'Engineering change control',
        'Version management',
        'Where-used analysis',
        'Component substitution',
        'Cost rollup calculation',
        'Effectivity management',
        'BOM comparison tools'
      ],
      benefits: [
        'Improve BOM accuracy by 95%',
        'Reduce engineering changes by 30%',
        'Accelerate product launches by 25%',
        'Minimize component obsolescence',
        'Optimize inventory levels',
        'Enhance collaboration across teams'
      ],
      useCases: [
        {
          title: 'Complex Assembly',
          description: 'Manage multi-level BOMs for complex manufactured products.',
          metrics: ['99% BOM accuracy', '40% faster changes', '25% cost reduction']
        },
        {
          title: 'Variant Management',
          description: 'Handle product families with multiple configurations and options.',
          metrics: ['90% configuration accuracy', '50% faster quotes', '30% inventory optimization']
        }
      ],
      keyCapabilities: [
        {
          title: 'Change Control',
          description: 'Structured engineering change management with approval workflows',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Impact Analysis',
          description: 'Comprehensive where-used analysis for change impact assessment',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Cost Management',
          description: 'Real-time cost rollup and analysis across product structures',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['PLM Systems', 'ERP', 'CAD Software', 'Procurement Systems', 'Cost Management', 'MES']
    },

    // Demand & Supply Planning Solutions
    'demand-forecasting': {
      id: 'demand-forecasting',
      title: 'Demand Forecasting & Planning',
      subtitle: 'AI-Powered Demand Intelligence',
      description: 'AI-powered demand forecasting with machine learning algorithms for accurate prediction and planning.',
      longDescription: 'Our advanced demand forecasting system leverages artificial intelligence and machine learning to analyze historical data, market trends, seasonality, and external factors to predict future demand with unprecedented accuracy. The system continuously learns and adapts to changing market conditions, providing reliable forecasts that drive effective planning decisions.',
      icon: '📈',
      color: 'from-purple-500 to-purple-600',
      features: [
        'Machine learning algorithms',
        'Multi-variate demand analysis',
        'Seasonal pattern recognition',
        'External factor integration',
        'Collaborative forecasting',
        'Forecast accuracy tracking',
        'Exception-based management',
        'Real-time forecast updates'
      ],
      benefits: [
        'Improve forecast accuracy by 35%',
        'Reduce safety stock by 25%',
        'Increase service levels to 98%',
        'Optimize inventory investment',
        'Reduce stockouts by 60%',
        'Enhance demand visibility'
      ],
      useCases: [
        {
          title: 'Consumer Products',
          description: 'Forecast demand for fast-moving consumer goods with seasonal variations and promotions.',
          metrics: ['40% forecast improvement', '30% inventory reduction', '98% service level']
        },
        {
          title: 'Industrial Manufacturing',
          description: 'Predict demand for industrial products with long lead times and complex supply chains.',
          metrics: ['35% accuracy gain', '25% cost reduction', '95% availability']
        },
        {
          title: 'Electronics & Technology',
          description: 'Handle short product lifecycles and rapid technology changes in electronics.',
          metrics: ['50% better accuracy', '20% inventory optimization', '90% launch success']
        }
      ],
      keyCapabilities: [
        {
          title: 'AI-Driven Algorithms',
          description: 'Advanced machine learning models that continuously improve forecast accuracy',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Real-Time Processing',
          description: 'Live data processing for instant forecast updates and adjustments',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Collaborative Platform',
          description: 'Enable sales, marketing, and planning teams to collaborate on forecasts',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'CRM', 'Sales Systems', 'Market Data', 'Supply Chain', 'Business Intelligence']
    },
    'supply-planning': {
      id: 'supply-planning',
      title: 'Supply Planning & Optimization',
      subtitle: 'Intelligent Supply Chain Planning',
      description: 'Advanced supply planning with optimization algorithms for efficient resource allocation.',
      longDescription: 'Comprehensive supply planning solution that optimizes the entire supply network, from raw materials to finished goods. Uses advanced algorithms to balance supply and demand, minimize costs, and ensure service levels while considering all constraints and business objectives.',
      icon: '🔄',
      color: 'from-cyan-500 to-cyan-600',
      features: [
        'Multi-echelon supply planning',
        'Constraint-based optimization',
        'Supplier capacity planning',
        'Transportation optimization',
        'Safety stock optimization',
        'Supply network design',
        'Risk scenario planning',
        'Cost optimization'
      ],
      benefits: [
        'Reduce supply chain costs by 20%',
        'Improve supplier performance by 30%',
        'Optimize inventory levels by 25%',
        'Increase supply flexibility',
        'Minimize supply risks',
        'Enhance collaboration'
      ],
      useCases: [
        {
          title: 'Global Supply Networks',
          description: 'Optimize complex global supply networks with multiple suppliers and locations.',
          metrics: ['25% cost reduction', '40% flexibility improvement', '95% service level']
        },
        {
          title: 'Automotive Supply Chain',
          description: 'Coordinate just-in-time supply planning for automotive manufacturing.',
          metrics: ['30% inventory reduction', '99% on-time delivery', '20% cost savings']
        },
        {
          title: 'Chemical Processing',
          description: 'Plan supply for continuous process manufacturing with complex recipes.',
          metrics: ['35% optimization gain', '15% cost reduction', '98% availability']
        }
      ],
      keyCapabilities: [
        {
          title: 'Network Optimization',
          description: 'Advanced algorithms for supply network design and optimization',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Constraint Management',
          description: 'Comprehensive constraint modeling and optimization capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Scenario Planning',
          description: 'What-if analysis and scenario planning for risk management',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Supplier Systems', 'Transportation Management', 'Warehouse Management', 'Procurement', 'Demand Planning']
    },
    'sales-operations-planning': {
      id: 'sales-operations-planning',
      title: 'Sales & Operations Planning (S&OP)',
      subtitle: 'Integrated Business Planning',
      description: 'Integrated business planning that aligns sales, operations, and financial objectives.',
      longDescription: 'Comprehensive Sales & Operations Planning platform that brings together sales, operations, and finance teams to create unified business plans. Balance demand and supply while optimizing financial performance and achieving strategic business objectives.',
      icon: '🎯',
      color: 'from-indigo-500 to-indigo-600',
      features: [
        'Integrated planning process',
        'Cross-functional collaboration',
        'Demand and supply balancing',
        'Financial planning integration',
        'Scenario modeling',
        'Performance tracking',
        'Executive dashboards',
        'Meeting facilitation'
      ],
      benefits: [
        'Improve plan accuracy by 40%',
        'Reduce inventory by 20%',
        'Increase revenue by 15%',
        'Enhance collaboration',
        'Accelerate decision-making',
        'Align business objectives'
      ],
      useCases: [
        {
          title: 'Manufacturing Enterprises',
          description: 'Integrate sales and operations planning across multiple product lines and regions.',
          metrics: ['35% plan improvement', '25% inventory reduction', '20% revenue growth']
        },
        {
          title: 'Consumer Goods',
          description: 'Balance promotional activities with production capacity and inventory levels.',
          metrics: ['40% better alignment', '30% efficiency gain', '95% plan accuracy']
        },
        {
          title: 'Process Industries',
          description: 'Optimize continuous production with demand variability and capacity constraints.',
          metrics: ['45% optimization gain', '20% cost reduction', '98% service level']
        }
      ],
      keyCapabilities: [
        {
          title: 'Unified Planning',
          description: 'Integrated platform that connects demand, supply, and financial planning',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Collaboration Tools',
          description: 'Built-in tools for cross-functional team collaboration and consensus building',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Performance Management',
          description: 'Comprehensive KPI tracking and performance measurement capabilities',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'CRM', 'Financial Systems', 'Demand Planning', 'Supply Planning', 'Business Intelligence']
    },
    'capacity-planning': {
      id: 'capacity-planning',
      title: 'Capacity Planning & Management',
      subtitle: 'Strategic Capacity Optimization',
      description: 'Strategic capacity planning with resource optimization and constraint management.',
      longDescription: 'Advanced capacity planning system that optimizes resource utilization, manages constraints, and ensures adequate capacity to meet demand. Plan for current needs while supporting future growth with intelligent capacity optimization and strategic decision support.',
      icon: '⚙️',
      color: 'from-orange-500 to-orange-600',
      features: [
        'Capacity modeling and analysis',
        'Resource optimization',
        'Constraint identification',
        'Bottleneck analysis',
        'Capacity simulation',
        'Investment planning',
        'Utilization tracking',
        'Growth planning'
      ],
      benefits: [
        'Optimize capacity utilization by 30%',
        'Reduce capacity costs by 25%',
        'Improve throughput by 20%',
        'Minimize bottlenecks',
        'Support growth planning',
        'Enhance operational efficiency'
      ],
      useCases: [
        {
          title: 'Production Capacity',
          description: 'Optimize manufacturing capacity across multiple production lines and facilities.',
          metrics: ['35% utilization improvement', '25% cost reduction', '20% throughput gain']
        },
        {
          title: 'Service Operations',
          description: 'Plan capacity for service operations including maintenance and support functions.',
          metrics: ['40% efficiency gain', '30% cost optimization', '95% service level']
        },
        {
          title: 'Distribution Networks',
          description: 'Optimize warehouse and distribution capacity across the supply network.',
          metrics: ['30% capacity optimization', '20% cost savings', '98% fulfillment rate']
        }
      ],
      keyCapabilities: [
        {
          title: 'Capacity Modeling',
          description: 'Advanced modeling capabilities for complex capacity scenarios and constraints',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Optimization Engine',
          description: 'Sophisticated algorithms for capacity optimization and resource allocation',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Investment Planning',
          description: 'Strategic planning tools for capacity investments and expansion decisions',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'MES', 'Production Planning', 'Financial Systems', 'Asset Management', 'Business Intelligence']
    },

    // Supply Chain Management Solutions
    'supplier-management': {
      id: 'supplier-management',
      title: 'Supplier Relationship Management',
      subtitle: 'End-to-End Supplier Collaboration',
      description: 'End-to-end supplier collaboration and performance tracking with risk management.',
      longDescription: 'Transform your supplier relationships with our comprehensive SRM platform that provides end-to-end visibility into supplier performance, automated collaboration workflows, and advanced risk management capabilities. Build stronger partnerships and ensure supply chain resilience.',
      icon: '🤝',
      color: 'from-green-500 to-green-600',
      features: [
        'Supplier performance scorecards',
        'Automated collaboration workflows',
        'Risk assessment and monitoring',
        'Contract management',
        'Supplier onboarding',
        'Document management',
        'Communication portal',
        'Audit trail tracking'
      ],
      benefits: [
        'Improve supplier performance by 40%',
        'Reduce procurement costs by 15%',
        'Decrease supplier onboarding time by 60%',
        'Enhance supply chain visibility',
        'Mitigate supply chain risks',
        'Strengthen supplier partnerships'
      ],
      useCases: [
        {
          title: 'Global Manufacturing',
          description: 'Manage hundreds of suppliers across multiple countries with varying regulations.',
          metrics: ['50% faster onboarding', '30% cost savings', '95% compliance rate']
        },
        {
          title: 'Automotive Supply Chain',
          description: 'Coordinate with tier-1, tier-2, and tier-3 suppliers for just-in-time delivery.',
          metrics: ['99.8% on-time delivery', '25% inventory reduction', '40% quality improvement']
        }
      ],
      keyCapabilities: [
        {
          title: 'Performance Analytics',
          description: 'Comprehensive dashboards and KPIs to monitor supplier performance',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Risk Management',
          description: 'Proactive identification and mitigation of supply chain risks',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Collaboration Hub',
          description: 'Centralized platform for all supplier communications and documents',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['Procurement Systems', 'ERP', 'Quality Management', 'Finance Systems', 'Contract Management', 'Risk Management']
    },
    'customer-management': {
      id: 'customer-management',
      title: 'Customer Relationship Management',
      subtitle: 'Complete Customer Lifecycle Management',
      description: 'Comprehensive customer lifecycle management with analytics, credit management, and collaboration tools.',
      longDescription: 'Transform your customer relationships with our comprehensive CRM platform designed for manufacturing businesses. Manage the complete customer lifecycle from prospect to long-term partnership with advanced analytics, credit management, order history tracking, and collaboration tools. Build stronger relationships while optimizing customer profitability and satisfaction.',
      icon: '👥',
      color: 'from-teal-500 to-teal-600',
      features: [
        'Complete customer profile management',
        'Customer segmentation and analytics',
        'Credit score and limit management',
        'Payment terms and history tracking',
        'Customer lifetime value analysis',
        'Multi-contact person management',
        'Order history and trends',
        'Customer performance dashboards',
        'Credit risk assessment',
        'Customer communication portal',
        'Invoice and payment tracking',
        'Customer satisfaction monitoring'
      ],
      benefits: [
        'Improve customer satisfaction by 45%',
        'Increase customer retention by 35%',
        'Reduce credit risk by 50%',
        'Accelerate customer onboarding by 60%',
        'Optimize payment collection by 40%',
        'Enhance customer lifetime value by 30%',
        'Reduce bad debt by 70%',
        'Streamline customer communications'
      ],
      useCases: [
        {
          title: 'B2B Manufacturing',
          description: 'Manage complex B2B relationships with multiple contacts, custom pricing, and credit management.',
          metrics: ['40% faster onboarding', '50% better credit management', '95% customer satisfaction']
        },
        {
          title: 'Enterprise Customers',
          description: 'Handle large enterprise accounts with dedicated support, custom terms, and strategic planning.',
          metrics: ['35% relationship improvement', '60% communication efficiency', '45% revenue growth']
        },
        {
          title: 'Multi-Location Customers',
          description: 'Coordinate with customers across multiple locations with centralized management and local contacts.',
          metrics: ['50% coordination improvement', '30% faster response', '90% customer retention']
        }
      ],
      keyCapabilities: [
        {
          title: 'Customer Intelligence',
          description: 'Advanced analytics and insights for customer behavior, preferences, and profitability',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Credit Management',
          description: 'Comprehensive credit scoring, limit management, and risk assessment capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Relationship Hub',
          description: 'Centralized platform for all customer interactions, communications, and collaboration',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Order Management', 'Financial Systems', 'Email Platforms', 'Communication Tools', 'Credit Bureaus', 'Payment Gateways', 'Analytics Platforms']
    },
    'order-management': {
      id: 'order-management',
      title: 'Order Management & Fulfillment',
      subtitle: 'Complete Order Lifecycle Management',
      description: 'Comprehensive order lifecycle management from creation to delivery with real-time tracking.',
      longDescription: 'Transform your order management processes with our comprehensive platform that handles the complete order lifecycle - from initial order creation through production scheduling, fulfillment, and delivery tracking. Manage sales orders, purchase orders, and production orders in one unified system with real-time visibility and automated workflows.',
      icon: '📋',
      color: 'from-indigo-500 to-indigo-600',
      features: [
        'Sales order processing and management',
        'Purchase order automation',
        'Production order scheduling',
        'Order status tracking and visibility',
        'Automated workflow management',
        'Customer communication portals',
        'Supplier collaboration tools',
        'Multi-channel order integration',
        'Order fulfillment optimization',
        'Real-time inventory allocation',
        'Delivery scheduling and tracking',
        'Order analytics and reporting'
      ],
      benefits: [
        'Reduce order processing time by 60%',
        'Improve order accuracy to 99.5%',
        'Increase customer satisfaction by 40%',
        'Accelerate order fulfillment by 45%',
        'Optimize inventory allocation',
        'Enhance order visibility across teams',
        'Reduce manual errors by 80%',
        'Streamline supplier coordination'
      ],
      useCases: [
        {
          title: 'Multi-Channel Manufacturing',
          description: 'Manage orders from multiple sales channels with unified processing and fulfillment.',
          metrics: ['50% faster processing', '99% order accuracy', '95% customer satisfaction']
        },
        {
          title: 'Make-to-Order Operations',
          description: 'Coordinate complex production orders with customer specifications and delivery requirements.',
          metrics: ['40% cycle time reduction', '98% on-time delivery', '60% better visibility']
        },
        {
          title: 'B2B Order Management',
          description: 'Handle complex B2B orders with multiple line items, custom pricing, and approval workflows.',
          metrics: ['45% processing acceleration', '30% cost reduction', '90% automation rate']
        }
      ],
      keyCapabilities: [
        {
          title: 'Unified Order Hub',
          description: 'Centralized platform for managing all order types - sales, purchase, and production orders',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Real-Time Tracking',
          description: 'Live order status updates and tracking across the entire fulfillment process',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Intelligent Automation',
          description: 'Automated workflows for order processing, approvals, and fulfillment coordination',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'CRM', 'E-commerce Platforms', 'Inventory Management', 'Production Planning', 'Shipping Carriers', 'Payment Gateways', 'Customer Portals']
    },
    'procurement': {
      id: 'procurement',
      title: 'Procurement Optimization',
      subtitle: 'Strategic Procurement Management',
      description: 'RFQ management and procurement analytics with spend optimization.',
      longDescription: 'Optimize your procurement processes with intelligent RFQ management, spend analytics, and strategic sourcing capabilities. Leverage data-driven insights to negotiate better contracts, reduce costs, and improve supplier performance while maintaining quality and delivery standards.',
      icon: '�',
      color: 'from-blue-500 to-blue-600',
      features: [
        'RFQ automation and management',
        'Spend analysis and reporting',
        'Contract negotiation support',
        'Supplier selection optimization',
        'Purchase order automation',
        'Budget tracking and controls',
        'Category management',
        'Savings tracking and reporting'
      ],
      benefits: [
        'Reduce procurement costs by 20%',
        'Accelerate RFQ cycle time by 50%',
        'Improve contract compliance by 90%',
        'Optimize supplier selection',
        'Enhance spend visibility',
        'Achieve target savings goals'
      ],
      useCases: [
        {
          title: 'Strategic Sourcing',
          description: 'Optimize sourcing strategies for critical and non-critical categories.',
          metrics: ['15% cost reduction', '60% faster sourcing', '95% contract compliance']
        },
        {
          title: 'Indirect Procurement',
          description: 'Streamline purchasing for MRO, services, and indirect materials.',
          metrics: ['40% process efficiency', '25% cost savings', '80% maverick spend reduction']
        }
      ],
      keyCapabilities: [
        {
          title: 'Intelligent Sourcing',
          description: 'AI-powered sourcing recommendations and supplier matching',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Spend Analytics',
          description: 'Advanced analytics for spend categorization and opportunity identification',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Contract Management',
          description: 'Comprehensive contract lifecycle management and compliance tracking',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Supplier Portals', 'Contract Management', 'Finance Systems', 'Catalog Management', 'E-Procurement']
    },
    'inventory-planning': {
      id: 'inventory-planning',
      title: 'Inventory Planning & Control',
      subtitle: 'Smart Inventory Optimization',
      description: 'Smart inventory optimization with demand forecasting and automated replenishment.',
      longDescription: 'Optimize inventory levels across all locations with intelligent demand forecasting, automated replenishment, and advanced analytics. Balance service levels with carrying costs while minimizing stockouts and excess inventory.',
      icon: '📦',
      color: 'from-cyan-500 to-cyan-600',
      features: [
        'Demand-driven replenishment',
        'Safety stock optimization',
        'Multi-location planning',
        'ABC/XYZ analysis',
        'Seasonal planning',
        'Lead time variability management',
        'Inventory performance tracking',
        'Exception management'
      ],
      benefits: [
        'Reduce inventory carrying costs by 25%',
        'Improve service levels to 98%',
        'Decrease stockouts by 60%',
        'Optimize working capital',
        'Reduce obsolete inventory',
        'Enhance inventory turns'
      ],
      useCases: [
        {
          title: 'Multi-Location Distribution',
          description: 'Optimize inventory across distribution centers and retail locations.',
          metrics: ['30% inventory reduction', '95% service level', '40% cost savings']
        },
        {
          title: 'Seasonal Products',
          description: 'Plan for seasonal demand variations and promotional activities.',
          metrics: ['50% better forecast accuracy', '25% inventory reduction', '90% availability']
        }
      ],
      keyCapabilities: [
        {
          title: 'Demand Sensing',
          description: 'Real-time demand signal capture and processing for responsive planning',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Optimization Engine',
          description: 'Advanced algorithms for inventory level optimization across constraints',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Multi-Echelon Planning',
          description: 'Coordinate inventory across multiple supply chain tiers',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Demand Planning', 'Warehouse Management', 'Procurement', 'Sales Systems', 'Transportation']
    },
    'logistics': {
      id: 'logistics',
      title: 'Logistics & Distribution',
      subtitle: 'Supply Chain Execution',
      description: 'Shipment tracking and distribution optimization with route planning.',
      longDescription: 'Comprehensive logistics management system that optimizes transportation, tracks shipments in real-time, and manages distribution operations. Reduce costs, improve delivery performance, and enhance customer satisfaction.',
      icon: '🚛',
      color: 'from-red-500 to-red-600',
      features: [
        'Route optimization',
        'Real-time shipment tracking',
        'Carrier management',
        'Freight cost optimization',
        'Delivery scheduling',
        'Proof of delivery',
        'Transportation analytics',
        'Customer notifications'
      ],
      benefits: [
        'Reduce transportation costs by 20%',
        'Improve on-time delivery to 98%',
        'Optimize route efficiency by 30%',
        'Enhance customer satisfaction',
        'Reduce fuel consumption',
        'Minimize delivery exceptions'
      ],
      useCases: [
        {
          title: 'Last-Mile Delivery',
          description: 'Optimize final delivery to customers with route planning and tracking.',
          metrics: ['25% delivery cost reduction', '98% on-time delivery', '90% customer satisfaction']
        },
        {
          title: 'Regional Distribution',
          description: 'Coordinate shipments across regional distribution networks.',
          metrics: ['30% route optimization', '20% cost savings', '95% delivery accuracy']
        }
      ],
      keyCapabilities: [
        {
          title: 'Route Optimization',
          description: 'AI-powered route planning for maximum efficiency and cost reduction',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Real-Time Tracking',
          description: 'Live shipment visibility with GPS tracking and status updates',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Carrier Integration',
          description: 'Seamless integration with multiple carriers and logistics providers',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Warehouse Management', 'Order Management', 'Customer Systems', 'Carrier APIs', 'GPS Systems']
    },

    // Financial Operations Solutions  
    'accounts-payable': {
      id: 'accounts-payable',
      title: 'Accounts Payable Management',
      subtitle: 'Automated Invoice Processing',
      description: 'Automated invoice processing and payment workflows with approval management.',
      longDescription: 'Streamline your accounts payable processes with intelligent invoice processing, automated approval workflows, and optimized payment scheduling. Reduce processing costs, improve accuracy, and enhance vendor relationships.',
      icon: '💳',
      color: 'from-green-500 to-green-600',
      features: [
        'Invoice automation and OCR',
        'Three-way matching',
        'Approval workflow management',
        'Payment optimization',
        'Vendor management',
        'Duplicate detection',
        'Tax compliance',
        'Audit trail tracking'
      ],
      benefits: [
        'Reduce processing costs by 70%',
        'Improve accuracy to 99%',
        'Accelerate invoice processing by 80%',
        'Capture early payment discounts',
        'Enhance vendor relationships',
        'Ensure compliance'
      ],
      useCases: [
        {
          title: 'High-Volume Processing',
          description: 'Handle thousands of invoices with automated processing and validation.',
          metrics: ['80% processing acceleration', '70% cost reduction', '99% accuracy']
        },
        {
          title: 'Multi-Entity Operations',
          description: 'Manage AP processes across multiple business entities and currencies.',
          metrics: ['90% automation rate', '50% faster closing', '100% compliance']
        }
      ],
      keyCapabilities: [
        {
          title: 'Intelligent Automation',
          description: 'AI-powered invoice processing with automatic data extraction',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Workflow Management',
          description: 'Configurable approval workflows with escalation and notifications',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Payment Optimization',
          description: 'Optimize payment timing for cash flow and discount capture',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Banking Systems', 'Procurement', 'Document Management', 'Tax Systems', 'Vendor Portals']
    },
    'accounts-receivable': {
      id: 'accounts-receivable',
      title: 'Accounts Receivable Management',
      subtitle: 'Customer Credit & Collections',
      description: 'Customer invoice tracking and collection optimization with payment processing.',
      longDescription: 'Optimize your accounts receivable processes with automated invoicing, intelligent collection workflows, and comprehensive customer credit management. Improve cash flow, reduce DSO, and enhance customer relationships.',
      icon: '💰',
      color: 'from-blue-500 to-blue-600',
      features: [
        'Automated invoicing',
        'Credit management',
        'Collection workflows',
        'Payment processing',
        'Dispute management',
        'Customer communication',
        'Cash application',
        'Aging analysis'
      ],
      benefits: [
        'Reduce days sales outstanding by 25%',
        'Improve collection rates by 40%',
        'Accelerate cash receipts',
        'Minimize bad debt',
        'Enhance customer satisfaction',
        'Streamline processes'
      ],
      useCases: [
        {
          title: 'B2B Collections',
          description: 'Manage complex B2B credit terms and collection processes.',
          metrics: ['30% DSO reduction', '50% collection efficiency', '95% customer satisfaction']
        },
        {
          title: 'Multi-Currency Operations',
          description: 'Handle international customers with multi-currency invoicing and payments.',
          metrics: ['40% faster processing', '25% cost reduction', '98% accuracy']
        }
      ],
      keyCapabilities: [
        {
          title: 'Intelligent Collections',
          description: 'AI-powered collection strategies based on customer behavior and risk',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Credit Management',
          description: 'Comprehensive credit scoring and limit management capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Customer Portal',
          description: 'Self-service portal for customers to view invoices and make payments',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Payment Gateways', 'Banking Systems', 'CRM', 'Credit Bureaus', 'Tax Systems']
    },
    'cost-management': {
      id: 'cost-management',
      title: 'Cost Management & Analytics',
      subtitle: 'Real-Time Cost Control',
      description: 'Real-time cost tracking and profitability analysis with budget controls.',
      longDescription: 'Comprehensive cost management system that provides real-time visibility into manufacturing costs, enables profitability analysis, and supports strategic decision-making with advanced analytics and reporting capabilities.',
      icon: '📊',
      color: 'from-purple-500 to-purple-600',
      features: [
        'Real-time cost tracking',
        'Activity-based costing',
        'Profitability analysis',
        'Budget management',
        'Variance analysis',
        'Cost allocation',
        'Standard costing',
        'Cost center reporting'
      ],
      benefits: [
        'Improve cost visibility by 90%',
        'Reduce manufacturing costs by 15%',
        'Enhance profitability analysis',
        'Optimize resource allocation',
        'Accelerate financial closing',
        'Support strategic decisions'
      ],
      useCases: [
        {
          title: 'Product Costing',
          description: 'Accurate product cost calculation for pricing and profitability decisions.',
          metrics: ['95% costing accuracy', '40% faster analysis', '20% margin improvement']
        },
        {
          title: 'Operational Excellence',
          description: 'Identify cost reduction opportunities and track improvement initiatives.',
          metrics: ['15% cost reduction', '50% faster reporting', '90% budget accuracy']
        }
      ],
      keyCapabilities: [
        {
          title: 'Real-Time Analytics',
          description: 'Live cost tracking and analysis with automated data collection',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Profitability Intelligence',
          description: 'Advanced profitability analysis across products, customers, and channels',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Budget Controls',
          description: 'Comprehensive budgeting and variance management capabilities',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'MES', 'Time Tracking', 'HR Systems', 'Procurement', 'Business Intelligence']
    },
    'financial-planning': {
      id: 'financial-planning',
      title: 'Financial Planning & Budgeting',
      subtitle: 'Strategic Financial Management',
      description: 'Manufacturing budget planning and variance analysis with forecasting.',
      longDescription: 'Advanced financial planning system designed for manufacturing operations with integrated budgeting, forecasting, and variance analysis. Support strategic planning with scenario modeling and performance tracking.',
      icon: '📈',
      color: 'from-indigo-500 to-indigo-600',
      features: [
        'Budget planning and modeling',
        'Financial forecasting',
        'Scenario planning',
        'Variance analysis',
        'Rolling forecasts',
        'Capital planning',
        'Performance reporting',
        'Dashboard analytics'
      ],
      benefits: [
        'Improve forecast accuracy by 30%',
        'Reduce planning cycle time by 50%',
        'Enhance scenario planning',
        'Optimize capital allocation',
        'Accelerate decision-making',
        'Improve financial control'
      ],
      useCases: [
        {
          title: 'Annual Planning',
          description: 'Comprehensive annual budget and strategic plan development.',
          metrics: ['40% faster planning', '95% forecast accuracy', '30% time savings']
        },
        {
          title: 'Capital Investment',
          description: 'Evaluate and plan capital investments with ROI analysis.',
          metrics: ['25% better ROI', '50% faster approvals', '90% plan accuracy']
        }
      ],
      keyCapabilities: [
        {
          title: 'Integrated Planning',
          description: 'Unified planning across operational and financial dimensions',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Scenario Modeling',
          description: 'Advanced what-if analysis and scenario planning capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Performance Management',
          description: 'Comprehensive KPI tracking and performance measurement',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'Business Intelligence', 'Cost Management', 'Planning Tools', 'Analytics Platforms', 'Reporting Systems']
    },

    // Equipment & Asset Management Solutions
    'equipment-management': {
      id: 'equipment-management',
      title: 'Equipment Management System',
      subtitle: 'Asset Lifecycle Management',
      description: 'Comprehensive equipment tracking and maintenance with asset lifecycle management.',
      longDescription: 'Complete equipment management solution that tracks assets throughout their lifecycle, manages maintenance schedules, ensures compliance, and optimizes equipment performance for maximum productivity and cost efficiency.',
      icon: '🔧',
      color: 'from-orange-500 to-orange-600',
      features: [
        'Asset registration and tracking',
        'Maintenance scheduling',
        'Work order management',
        'Parts inventory management',
        'Compliance tracking',
        'Equipment history',
        'Performance monitoring',
        'Cost tracking'
      ],
      benefits: [
        'Increase equipment uptime by 25%',
        'Reduce maintenance costs by 20%',
        'Improve compliance rates to 100%',
        'Extend asset life',
        'Optimize maintenance schedules',
        'Enhance safety performance'
      ],
      useCases: [
        {
          title: 'Manufacturing Equipment',
          description: 'Manage complex manufacturing equipment with scheduled and predictive maintenance.',
          metrics: ['30% uptime improvement', '25% cost reduction', '100% compliance']
        },
        {
          title: 'Facility Assets',
          description: 'Track and maintain facility infrastructure and support equipment.',
          metrics: ['40% efficiency gain', '20% cost savings', '95% availability']
        }
      ],
      keyCapabilities: [
        {
          title: 'Asset Tracking',
          description: 'Comprehensive asset registration, tracking, and lifecycle management',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Maintenance Planning',
          description: 'Intelligent maintenance scheduling and work order management',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Performance Analytics',
          description: 'Advanced analytics for equipment performance and optimization',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['ERP Systems', 'CMMS', 'IoT Sensors', 'SCADA', 'Procurement', 'Safety Systems']
    },
    'predictive-maintenance': {
      id: 'predictive-maintenance',
      title: 'Predictive Maintenance',
      subtitle: 'AI-Driven Maintenance',
      description: 'AI-driven maintenance scheduling and fault prediction with IoT integration.',
      longDescription: 'Advanced predictive maintenance system that uses AI, machine learning, and IoT sensors to predict equipment failures before they occur. Optimize maintenance schedules, reduce downtime, and extend equipment life.',
      icon: '🔮',
      color: 'from-cyan-500 to-cyan-600',
      features: [
        'Predictive analytics',
        'IoT sensor integration',
        'Failure prediction',
        'Condition monitoring',
        'Maintenance optimization',
        'Alert management',
        'Trend analysis',
        'Performance benchmarking'
      ],
      benefits: [
        'Reduce unplanned downtime by 50%',
        'Decrease maintenance costs by 30%',
        'Extend equipment life by 20%',
        'Improve safety performance',
        'Optimize maintenance resources',
        'Enhance operational efficiency'
      ],
      useCases: [
        {
          title: 'Critical Equipment',
          description: 'Monitor mission-critical equipment to prevent costly failures.',
          metrics: ['60% downtime reduction', '40% cost savings', '95% prediction accuracy']
        },
        {
          title: 'Fleet Management',
          description: 'Optimize maintenance across large equipment fleets.',
          metrics: ['35% efficiency gain', '25% cost reduction', '90% availability']
        }
      ],
      keyCapabilities: [
        {
          title: 'AI-Powered Prediction',
          description: 'Machine learning algorithms for accurate failure prediction',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'IoT Integration',
          description: 'Seamless integration with IoT sensors and monitoring systems',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Optimization Engine',
          description: 'Intelligent maintenance scheduling and resource optimization',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['IoT Platforms', 'CMMS', 'ERP Systems', 'SCADA', 'Sensor Networks', 'Analytics Platforms']
    },
    'asset-performance': {
      id: 'asset-performance',
      title: 'Asset Performance Optimization',
      subtitle: 'Performance Intelligence',
      description: 'Real-time asset monitoring and performance analytics with efficiency tracking.',
      longDescription: 'Comprehensive asset performance management system that provides real-time monitoring, performance analytics, and optimization recommendations to maximize asset efficiency and productivity.',
      icon: '⚡',
      color: 'from-yellow-500 to-yellow-600',
      features: [
        'Real-time performance monitoring',
        'OEE calculation and tracking',
        'Performance benchmarking',
        'Efficiency optimization',
        'Utilization analysis',
        'Performance alerts',
        'Trend analysis',
        'Improvement recommendations'
      ],
      benefits: [
        'Improve OEE by 15-25%',
        'Increase asset utilization by 20%',
        'Reduce energy consumption by 10%',
        'Optimize production throughput',
        'Enhance operational visibility',
        'Drive continuous improvement'
      ],
      useCases: [
        {
          title: 'Production Lines',
          description: 'Optimize performance of manufacturing production lines and cells.',
          metrics: ['20% OEE improvement', '15% throughput increase', '90% target achievement']
        },
        {
          title: 'Energy Management',
          description: 'Monitor and optimize energy consumption across manufacturing assets.',
          metrics: ['15% energy reduction', '25% cost savings', '100% visibility']
        }
      ],
      keyCapabilities: [
        {
          title: 'Real-Time Monitoring',
          description: 'Live performance tracking with instant visibility and alerts',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Performance Analytics',
          description: 'Advanced analytics for performance optimization and benchmarking',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Optimization Engine',
          description: 'Intelligent recommendations for performance improvement',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['MES', 'SCADA', 'IoT Platforms', 'Energy Management', 'Analytics Tools', 'ERP Systems']
    },

    // Data & Analytics Platform Solutions
    'manufacturing-analytics': {
      id: 'manufacturing-analytics',
      title: 'Manufacturing Analytics',
      subtitle: 'Real-Time Manufacturing Intelligence',
      description: 'Real-time dashboards and manufacturing insights with KPI tracking.',
      longDescription: 'Comprehensive manufacturing analytics platform that provides real-time visibility into operations, tracks key performance indicators, and delivers actionable insights to drive operational excellence and continuous improvement.',
      icon: '📊',
      color: 'from-blue-500 to-blue-600',
      features: [
        'Real-time dashboards',
        'KPI tracking and monitoring',
        'Performance analytics',
        'Operational reporting',
        'Trend analysis',
        'Exception management',
        'Custom visualizations',
        'Mobile access'
      ],
      benefits: [
        'Improve decision-making speed by 60%',
        'Increase operational visibility by 90%',
        'Reduce analysis time by 70%',
        'Enhance performance tracking',
        'Enable data-driven decisions',
        'Accelerate problem resolution'
      ],
      useCases: [
        {
          title: 'Production Monitoring',
          description: 'Real-time monitoring of production performance and quality metrics.',
          metrics: ['50% faster issue detection', '30% productivity gain', '95% data accuracy']
        },
        {
          title: 'Executive Dashboards',
          description: 'Strategic dashboards for executive decision-making and performance review.',
          metrics: ['70% faster reporting', '40% better insights', '100% data integration']
        }
      ],
      keyCapabilities: [
        {
          title: 'Real-Time Analytics',
          description: 'Live data processing and analytics with instant insights',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Custom Dashboards',
          description: 'Configurable dashboards tailored to specific roles and requirements',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Performance Intelligence',
          description: 'Advanced KPI tracking and performance measurement capabilities',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['MES', 'ERP Systems', 'Quality Systems', 'IoT Platforms', 'Data Warehouses', 'BI Tools']
    },
    'ai-optimization': {
      id: 'ai-optimization',
      title: 'AI-Powered Process Optimization',
      subtitle: 'Intelligent Process Enhancement',
      description: 'Machine learning for continuous process improvement and optimization.',
      longDescription: 'Advanced AI-powered system that continuously analyzes manufacturing processes, identifies optimization opportunities, and provides intelligent recommendations for process improvement and operational excellence.',
      icon: '🤖',
      color: 'from-purple-500 to-purple-600',
      features: [
        'Process optimization algorithms',
        'Machine learning models',
        'Continuous improvement',
        'Automated recommendations',
        'Pattern recognition',
        'Anomaly detection',
        'Performance prediction',
        'Optimization simulation'
      ],
      benefits: [
        'Improve process efficiency by 25%',
        'Reduce variability by 40%',
        'Increase yield by 15%',
        'Optimize resource utilization',
        'Enable predictive insights',
        'Accelerate improvement cycles'
      ],
      useCases: [
        {
          title: 'Process Manufacturing',
          description: 'Optimize continuous manufacturing processes for maximum efficiency.',
          metrics: ['30% efficiency gain', '50% variability reduction', '20% yield improvement']
        },
        {
          title: 'Quality Optimization',
          description: 'Use AI to predict and prevent quality issues before they occur.',
          metrics: ['60% defect reduction', '40% quality cost savings', '95% prediction accuracy']
        }
      ],
      keyCapabilities: [
        {
          title: 'Machine Learning',
          description: 'Advanced ML algorithms for process analysis and optimization',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Continuous Learning',
          description: 'Self-improving algorithms that learn from new data and feedback',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Intelligent Automation',
          description: 'Automated optimization recommendations and process adjustments',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['MES', 'Process Control Systems', 'Quality Systems', 'IoT Platforms', 'Data Lakes', 'Analytics Platforms']
    },
    'data-integration': {
      id: 'data-integration',
      title: 'Data Integration & Management',
      subtitle: 'Unified Data Platform',
      description: 'Unified data platform for manufacturing operations with data governance.',
      longDescription: 'Comprehensive data integration and management platform that unifies data from across manufacturing operations, ensures data quality and governance, and provides a single source of truth for analytics and decision-making.',
      icon: '🔄',
      color: 'from-green-500 to-green-600',
      features: [
        'Data integration and ETL',
        'Master data management',
        'Data quality management',
        'Data governance',
        'Real-time data streaming',
        'Data cataloging',
        'Metadata management',
        'Data lineage tracking'
      ],
      benefits: [
        'Improve data quality by 95%',
        'Reduce data integration time by 70%',
        'Increase data accessibility by 80%',
        'Ensure data governance',
        'Enable single source of truth',
        'Accelerate analytics initiatives'
      ],
      useCases: [
        {
          title: 'Enterprise Data Hub',
          description: 'Create a central data hub for all manufacturing and business data.',
          metrics: ['90% data integration', '95% data quality', '80% faster access']
        },
        {
          title: 'Real-Time Analytics',
          description: 'Enable real-time analytics with streaming data integration.',
          metrics: ['Real-time processing', '70% faster insights', '100% data availability']
        }
      ],
      keyCapabilities: [
        {
          title: 'Universal Connectivity',
          description: 'Connect to any data source with pre-built and custom connectors',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Data Quality Engine',
          description: 'Automated data quality monitoring and improvement capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Governance Framework',
          description: 'Comprehensive data governance and compliance management',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['All Manufacturing Systems', 'Cloud Platforms', 'Databases', 'APIs', 'File Systems', 'IoT Platforms']
    },
    'custom-reporting': {
      id: 'custom-reporting',
      title: 'Custom Reporting & BI',
      subtitle: 'Business Intelligence Platform',
      description: 'Advanced reporting with business intelligence and self-service analytics.',
      longDescription: 'Powerful business intelligence and reporting platform that enables self-service analytics, custom report creation, and advanced visualization capabilities for manufacturing operations and business users.',
      icon: '📈',
      color: 'from-indigo-500 to-indigo-600',
      features: [
        'Self-service analytics',
        'Custom report builder',
        'Interactive dashboards',
        'Advanced visualizations',
        'Scheduled reporting',
        'Mobile access',
        'Collaboration features',
        'Export capabilities'
      ],
      benefits: [
        'Reduce reporting time by 80%',
        'Increase user adoption by 90%',
        'Improve data accessibility',
        'Enable self-service analytics',
        'Accelerate decision-making',
        'Reduce IT dependencies'
      ],
      useCases: [
        {
          title: 'Operational Reporting',
          description: 'Create comprehensive operational reports for manufacturing teams.',
          metrics: ['75% time savings', '90% user satisfaction', '100% data accuracy']
        },
        {
          title: 'Executive Intelligence',
          description: 'Provide executive dashboards and strategic business intelligence.',
          metrics: ['60% faster insights', '40% better decisions', '95% data confidence']
        }
      ],
      keyCapabilities: [
        {
          title: 'Drag-and-Drop Design',
          description: 'Intuitive report and dashboard creation with no coding required',
          icon: <Zap className="text-yellow-500" size={24} />
        },
        {
          title: 'Advanced Analytics',
          description: 'Built-in statistical and predictive analytics capabilities',
          icon: <Clock className="text-blue-500" size={24} />
        },
        {
          title: 'Collaboration Tools',
          description: 'Share, comment, and collaborate on reports and dashboards',
          icon: <Users className="text-green-500" size={24} />
        }
      ],
      integrations: ['Data Integration Platform', 'All Business Systems', 'Cloud Services', 'Mobile Apps', 'Email Systems', 'Collaboration Tools']
    }
  };

  const solution = solutionData[solutionId || ''];

  // Default solution data for solutions that don't have specific detail pages yet
  const defaultSolution: SolutionDetail = {
    id: solutionId || '',
    title: 'Manufacturing Solution',
    subtitle: 'Digital Manufacturing Platform',
    description: 'Advanced manufacturing solution powered by AI and machine learning to optimize your operations.',
    longDescription: 'This comprehensive manufacturing solution leverages artificial intelligence and machine learning to transform your operations. Our platform provides end-to-end visibility, real-time optimization, and intelligent automation to help you achieve operational excellence and drive business growth.',
    icon: '⚙️',
    color: 'from-blue-500 to-blue-600',
    features: [
      'Real-time monitoring and analytics',
      'AI-powered optimization',
      'Automated workflows',
      'Comprehensive reporting',
      'Integration capabilities',
      'Scalable architecture',
      'Mobile accessibility',
      'Security and compliance'
    ],
    benefits: [
      'Improve operational efficiency by 30%',
      'Reduce costs by 20%',
      'Increase productivity by 25%',
      'Enhance quality and compliance',
      'Accelerate decision-making',
      'Optimize resource utilization'
    ],
    useCases: [
      {
        title: 'Manufacturing Operations',
        description: 'Optimize production processes and improve operational efficiency.',
        metrics: ['30% efficiency gain', '20% cost reduction', '25% faster delivery']
      },
      {
        title: 'Supply Chain',
        description: 'Enhance supply chain visibility and coordination.',
        metrics: ['95% on-time delivery', '15% inventory reduction', '40% better visibility']
      }
    ],
    keyCapabilities: [
      {
        title: 'Smart Automation',
        description: 'Intelligent automation that adapts to changing business needs',
        icon: <Zap className="text-yellow-500" size={24} />
      },
      {
        title: 'Real-Time Intelligence',
        description: 'Live data processing and instant insights for faster decision-making',
        icon: <Clock className="text-blue-500" size={24} />
      },
      {
        title: 'Collaborative Platform',
        description: 'Unified platform that connects teams and stakeholders',
        icon: <Users className="text-green-500" size={24} />
      }
    ],
    integrations: ['ERP Systems', 'Manufacturing Execution Systems', 'Quality Management', 'Supply Chain', 'Business Intelligence', 'IoT Platforms']
  };

  const currentSolution = solution || defaultSolution;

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
            onClick={() => navigate('/solutions')}
            className="text-gray-700 font-medium hover:text-primary-600 transition-colors duration-200"
          >
            All Solutions
          </button>
          <button
            className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-3 py-1.5 sm:px-5 sm:py-2 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
            onClick={() => navigate('/auth')}
          >
            <span className="text-sm sm:text-base">Try Now</span>
          </button>
        </nav>
      </header>

      {/* Back Button */}
      <div className="max-w-7xl mx-auto px-4 pt-8">
        <button
          onClick={() => navigate('/solutions')}
          className="flex items-center text-gray-600 hover:text-gray-900 transition-colors duration-200 mb-8"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back to Solutions
        </button>
      </div>

      {/* Hero Section */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12">
            <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r ${currentSolution.color} text-white text-3xl mb-6`}>
              {currentSolution.icon}
            </div>
            <h1 className="text-4xl md:text-5xl font-extrabold text-gray-900 mb-4 leading-tight">
              {currentSolution.title}
            </h1>
            <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
              {currentSolution.description}
            </p>
            <div className="flex flex-col sm:flex-row justify-center gap-4">
              <button
                className="bg-primary-600 hover:bg-primary-700 text-white font-semibold px-8 py-3 rounded-lg shadow-md transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
                onClick={() => navigate('/demo')}
              >
                Request Demo
              </button>
              <button
                className="bg-white border border-primary-600 text-primary-700 font-semibold px-8 py-3 rounded-lg shadow-md hover:bg-primary-50 transition-all duration-200 hover:shadow-lg transform hover:scale-105 active:scale-95"
                onClick={() => navigate('/auth')}
              >
                Start Free Trial
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Detailed Description */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 mb-6">Overview</h2>
          <p className="text-lg text-gray-700 leading-relaxed">{currentSolution.longDescription}</p>
        </div>
      </section>

      {/* Key Capabilities */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Key Capabilities</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {currentSolution.keyCapabilities.map((capability, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg p-8 text-center hover:shadow-xl transition-shadow duration-300">
                <div className="flex justify-center mb-4">
                  {capability.icon}
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">{capability.title}</h3>
                <p className="text-gray-600">{capability.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features & Benefits */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Features */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Key Features</h2>
              <div className="space-y-4">
                {currentSolution.features.map((feature, index) => (
                  <div key={index} className="flex items-center">
                    <Check size={20} className="text-green-500 mr-3 flex-shrink-0" />
                    <span className="text-gray-700">{feature}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits */}
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-8">Business Benefits</h2>
              <div className="space-y-4">
                {currentSolution.benefits.map((benefit, index) => (
                  <div key={index} className="flex items-center">
                    <Star size={20} className="text-yellow-500 mr-3 flex-shrink-0" />
                    <span className="text-gray-700">{benefit}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-16 px-4">
        <div className="max-w-7xl mx-auto">
          <h2 className="text-3xl font-bold text-gray-900 text-center mb-12">Industry Use Cases</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {currentSolution.useCases.map((useCase, index) => (
              <div key={index} className="bg-white rounded-xl shadow-lg p-8 hover:shadow-xl transition-shadow duration-300">
                <h3 className="text-xl font-semibold text-gray-900 mb-4">{useCase.title}</h3>
                <p className="text-gray-600 mb-6">{useCase.description}</p>
                <div className="space-y-2">
                  <h4 className="font-medium text-gray-900">Key Results:</h4>
                  {useCase.metrics.map((metric, metricIndex) => (
                    <div key={metricIndex} className="flex items-center">
                      <Check size={16} className="text-green-500 mr-2 flex-shrink-0" />
                      <span className="text-sm text-gray-600">{metric}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Integrations */}
      <section className="py-16 px-4 bg-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">Integrations</h2>
          <p className="text-lg text-gray-600 mb-8">
            Seamlessly integrate with your existing systems and tools
          </p>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {currentSolution.integrations.map((integration, index) => (
              <div key={index} className="bg-gray-50 rounded-lg p-4 text-center">
                <span className="text-gray-700 font-medium">{integration}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 px-4 bg-gradient-to-r from-primary-500 to-secondary-500 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-3xl font-bold mb-6">Ready to Get Started?</h2>
          <p className="text-xl text-white text-opacity-90 mb-8 max-w-2xl mx-auto">
            See how {currentSolution.title} can transform your operations and drive measurable results.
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
    </div>
  );
};

export default SolutionDetailPage;
