import React from 'react';
import { Eye, Mail, Phone, MessageCircle, ArrowRight, Building2, Users, Search, Filter } from 'lucide-react';
import { Lead } from '../../services/leadsService';
import Button from '../ui/Button';
import Input from '../ui/Input';

interface LeadsTabProps {
  leads: Lead[];
  onEmailClick: (lead: Lead) => void;
  onCallClick: (phone: string) => void;
  onMessageClick: (lead: Lead) => void;
  onViewDetails: (lead: Lead) => void;
  onConvertToOpportunity: (leadId: string) => void;
  searchTerm: string;
  onSearchChange: (term: string) => void;
}

const LeadsTab: React.FC<LeadsTabProps> = ({
  leads,
  onEmailClick,
  onCallClick,
  onMessageClick,
  onViewDetails,
  onConvertToOpportunity,
  searchTerm,
  onSearchChange
}) => {
  const filteredLeads = leads.filter(lead =>
    lead.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.contact_person.toLowerCase().includes(searchTerm.toLowerCase()) ||
    lead.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'QUALIFIED': return 'bg-yellow-100 text-yellow-800';
      case 'PROPOSAL_SENT': return 'bg-blue-100 text-blue-800';
      case 'NEGOTIATION': return 'bg-yellow-100 text-yellow-800';
      case 'NEW': return 'bg-blue-100 text-blue-800';
      case 'LOST': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getInterestColor = (level: string) => {
    switch (level) {
      case 'HIGH': return 'bg-blue-100 text-blue-800';
      case 'VERY_HIGH': return 'bg-green-100 text-green-800';
      case 'MEDIUM': return 'bg-orange-100 text-orange-800';
      case 'LOW': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const handleConvert = async (leadId: string) => {
    await onConvertToOpportunity(leadId);
    // Optionally, you can trigger a callback to refresh opportunities here if needed
  };

  return (
    <div>
      {/* Search and Filters */}
      <div className="flex gap-4 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <Input
            type="text"
            placeholder="Search leads, opportunities, companies, or contacts..."
            value={searchTerm}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>
        <Button variant="outline" className="flex items-center gap-2">
          <Filter className="w-4 h-4" />
          Filters
        </Button>
      </div>

      {/* Leads Table */}
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                COMPANY & CONTACT
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                STATUS & SCORE
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                INTEREST & TIMELINE
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                BUDGET RANGE
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                PRODUCTS INTERESTED
              </th>
              <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                ACTIONS
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {filteredLeads.map((lead) => (
              <tr key={lead.lead_id} className="hover:bg-gray-50">
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center">
                    <Building2 className="w-4 h-4 text-gray-400 mr-2" />
                    <div>
                      <div className="text-sm font-medium text-gray-900">
                        {lead.company_name}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lead.contact_person}
                      </div>
                      <div className="text-sm text-gray-500">
                        {lead.email}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div className="flex items-center space-x-2">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(lead.status || 'NEW')}`}>
                      {lead.status || 'NEW'}
                    </span>
                    <div className="flex-1 bg-gray-200 rounded-full h-2 w-16">
                      <div
                        className="bg-blue-600 h-2 rounded-full"
                        style={{ width: `${lead.score || 0}%` }}
                      ></div>
                    </div>
                    <span className="text-sm text-gray-900">{lead.score || 0}</span>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap">
                  <div>
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getInterestColor(lead.interest_level || 'MEDIUM')}`}>
                      {lead.interest_level || 'MEDIUM'}
                    </span>
                    <div className="text-sm text-gray-500 mt-1">
                      {lead.interest_timeline || 'UNCERTAIN'}
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  {lead.expected_budget_min && lead.expected_budget_max
                    ? `${formatCurrency(lead.expected_budget_min)} - ${formatCurrency(lead.expected_budget_max)}`
                    : 'Not specified'
                  }
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                  <div className="space-y-1">
                    {lead.products?.slice(0, 2).map((product, index) => (
                      <div key={index} className="text-sm">
                        {product.product_name || 'Unnamed Product'} (Qty: {product.quantity})
                      </div>
                    ))}
                    {lead.products && lead.products.length > 2 && (
                      <div className="text-sm text-gray-500">+{lead.products.length - 2} more</div>
                    )}
                  </div>
                </td>
                <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => onEmailClick(lead)}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                      title="Send Email"
                    >
                      <Mail className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onCallClick(lead.phone || '')}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                      title="Make Call"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onMessageClick(lead)}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                      title="Send Message"
                    >
                      <MessageCircle className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => onViewDetails(lead)}
                      className="p-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100"
                      title="View Details"
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    {/* Only show convert button if lead is not converted */}
                    {lead.status !== 'CONVERTED' && (
                      <button
                        onClick={() => handleConvert(lead.lead_id!)}
                        className="p-2 text-green-600 hover:text-green-700 rounded-full hover:bg-green-100"
                        title="Move to Opportunity"
                      >
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {filteredLeads.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-400 mb-4">
            <Users className="w-16 h-16 mx-auto" />
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No leads found</h3>
          <p className="text-gray-500">Get started by adding your first lead.</p>
        </div>
      )}
    </div>
  );
};

export default LeadsTab;
