import React, { useState, useEffect } from 'react';
import { Eye, Plus, Mail, Phone, MessageCircle, ArrowRight, Building2, Users, Star, DollarSign, Target, Calculator, Search, Filter } from 'lucide-react';
import { leadsService, Lead, LeadStats } from '../../services/leadsService';
import { productsService, Product } from '../../services/productsService';
import Button from '../../components/ui/Button';
import LeadsTab from '../../components/crm/LeadsTab';
import OpportunitiesTab from '../../components/crm/OpportunitiesTab';
import PipelineCalendarTab from '../../components/crm/PipelineCalendarTab';
import AddLeadModal from '../../components/crm/AddLeadModal';
import LeadDetailsModal from '../../components/crm/LeadDetailsModal';
import EmailModal from '../../components/crm/EmailModal';
import toast from 'react-hot-toast';

const LeadsOpportunitiesPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'leads' | 'opportunities' | 'pipeline'>('leads');
  const [leads, setLeads] = useState<Lead[]>([]);
  const [stats, setStats] = useState<LeadStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddLeadModal, setShowAddLeadModal] = useState(false);
  const [showLeadDetailsModal, setShowLeadDetailsModal] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [opportunitiesRefreshKey, setOpportunitiesRefreshKey] = useState(0);
  const [showOpportunityModal, setShowOpportunityModal] = useState(false);
  const [opportunitiesCount, setOpportunitiesCount] = useState<number>(0);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [leadsData, statsData, productsData] = await Promise.all([
        leadsService.list(),
        leadsService.getStats(),
        productsService.getAll()
      ]);
      
      setLeads(leadsData.data);
      setStats(statsData);
      setProducts(productsData);
    } catch (error) {
      console.error('Error loading data:', error);
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddLead = async (leadData: Lead) => {
    try {
      const newLead = await leadsService.create(leadData);
      setLeads(prev => [newLead, ...prev]);
      setShowAddLeadModal(false);
      toast.success('Lead created successfully');
      loadData(); // Refresh stats
    } catch (error) {
      console.error('Error creating lead:', error);
      toast.error('Failed to create lead');
    }
  };

  const handleConvertToOpportunity = async (leadId: string) => {
    try {
      await leadsService.convertToOpportunity(leadId);
      setLeads(prev => prev.filter(lead => lead.lead_id !== leadId));
      toast.success('Lead converted to opportunity successfully');
      loadData(); // Refresh stats
      // trigger opportunities tab to reload
      setOpportunitiesRefreshKey(k => k + 1);
    } catch (error) {
      console.error('Error converting lead:', error);
      toast.error('Failed to convert lead');
    }
  };

  const handleEmailClick = (lead: Lead) => {
    setSelectedLead(lead);
    setShowEmailModal(true);
  };

  const handleCallClick = (phone: string) => {
    if (phone) {
      window.open(`tel:${phone}`, '_blank');
    } else {
      toast.error('No phone number available');
    }
  };

  const handleMessageClick = (lead: Lead) => {
    toast.success(`Message feature coming soon for ${lead.contact_person}`);
  };

  const handleViewDetails = (lead: Lead) => {
    setSelectedLead(lead);
    setShowLeadDetailsModal(true);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50 min-h-screen text-black">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Enhanced Leads & Opportunities
        </h1>
        <p className="text-gray-600">
          Comprehensive sales pipeline management with SKU tracking
        </p>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-end gap-3 mb-6">
        <Button
          variant="outline"
          className="flex items-center gap-2"
          onClick={() => {
            // ensure opportunities tab is active and the modal opens there
            setActiveTab('opportunities');
            setShowOpportunityModal(true);
          }}
        >
          <Eye className="w-4 h-4" />
          New Opportunity
        </Button>
        <Button
          onClick={() => setShowAddLeadModal(true)}
          className="flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Add Lead
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total Leads</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.totalLeads || 0}</p>
              <p className="text-xs text-gray-500">+0 this month</p>
            </div>
            <div className="p-2 bg-blue-100 rounded-lg">
              <Users className="w-6 h-6 text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Qualified</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.qualifiedLeads || 0}</p>
              <p className="text-xs text-gray-500">Score: 64</p>
            </div>
            <div className="p-2 bg-yellow-100 rounded-lg">
              <Star className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Pipeline Value</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(stats?.pipelineValue || 0)}
              </p>
              <p className="text-xs text-gray-500">
                Weighted: {formatCurrency(stats?.weightedValue || 0)}
              </p>
            </div>
            <div className="p-2 bg-green-100 rounded-lg">
              <DollarSign className="w-6 h-6 text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Active Opps</p>
              <p className="text-2xl font-bold text-gray-900">{stats?.activeOpps || 0}</p>
              <p className="text-xs text-gray-500">Closing: {stats?.activeOpps || 0}</p>
            </div>
            <div className="p-2 bg-purple-100 rounded-lg">
              <Target className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Avg Deal</p>
              <p className="text-2xl font-bold text-gray-900">
                {formatCurrency(stats?.avgDeal || 0)}
              </p>
              <p className="text-xs text-gray-500">Revenue potential</p>
            </div>
            <div className="p-2 bg-indigo-100 rounded-lg">
              <Calculator className="w-6 h-6 text-indigo-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white rounded-lg shadow-sm mb-6">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            <button
              onClick={() => setActiveTab('leads')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'leads'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Leads {leads.length > 0 && `(${leads.length})`}
            </button>
            <button
              onClick={() => setActiveTab('opportunities')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'opportunities'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Opportunities ({opportunitiesCount})
            </button>
            <button
              onClick={() => setActiveTab('pipeline')}
              className={`py-4 px-1 border-b-2 font-medium text-sm ${
                activeTab === 'pipeline'
                  ? 'border-primary-500 text-primary-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              Pipeline Calendar
            </button>
          </nav>
        </div>

        {/* Tab Content */}
        <div className="p-6">
          {activeTab === 'leads' && (
            <LeadsTab
              leads={leads}
              onEmailClick={handleEmailClick}
              onCallClick={handleCallClick}
              onMessageClick={handleMessageClick}
              onViewDetails={handleViewDetails}
              onConvertToOpportunity={handleConvertToOpportunity}
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
            />
          )}
          {activeTab === 'opportunities' && (
            <OpportunitiesTab
              key={opportunitiesRefreshKey}
              showModal={showOpportunityModal}
              setShowModal={setShowOpportunityModal}
              refreshKey={opportunitiesRefreshKey}
              onCountChange={(n: number) => setOpportunitiesCount(n)}
            />
          )}
          {activeTab === 'pipeline' && (
            <PipelineCalendarTab />
          )}
        </div>
      </div>

      {/* Modals */}
      <AddLeadModal
        isOpen={showAddLeadModal}
        onClose={() => setShowAddLeadModal(false)}
        onSubmit={handleAddLead}
        products={products}
      />

      <LeadDetailsModal
        isOpen={showLeadDetailsModal}
        onClose={() => setShowLeadDetailsModal(false)}
        lead={selectedLead}
      />

      <EmailModal
        isOpen={showEmailModal}
        onClose={() => setShowEmailModal(false)}
        lead={selectedLead}
      />

      {/* Floating Action Button */}
      <div className="fixed bottom-6 right-6">
        <button
          className="w-14 h-14 bg-primary-600 text-white rounded-full shadow-lg hover:bg-primary-700 transition-colors flex items-center justify-center"
          onClick={() => {
            setActiveTab('opportunities');
            setShowOpportunityModal(true);
          }}
          title="New Opportunity"
        >
          <Plus className="w-6 h-6" />
        </button>
      </div>
    </div>
  );
};

export default LeadsOpportunitiesPage;
