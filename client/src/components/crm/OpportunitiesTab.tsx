import React, { useEffect, useState } from 'react';
import { Eye, Edit2, Target } from 'lucide-react';
import Button from '../ui/Button';
import Input from '../ui/Input';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import toast from 'react-hot-toast';

const STAGES = [
  'Prospecting', 'Qualification', 'Proposal', 'Negotiation', 'Closing', 'Won', 'Lost'
];

export interface Opportunity {
  opportunity_id: string;
  company_name: string;
  contact_person: string;
  email: string;
  status: string;
  probability: number;
  expected_close_date?: string;
  deal_value: number;
  products?: any[];
  stage?: string;
  notes?: string;
}

const defaultOpportunity = {
  company_name: '',
  contact_person: '',
  email: '',
  status: 'Prospecting',
  probability: 25,
  expected_close_date: '',
  deal_value: 0,
  notes: '',
  products: []
};

interface OpportunitiesTabProps {
  showModal: boolean;
  setShowModal: (v: boolean) => void;
  refreshKey?: number;
  onCountChange?: (n:number) => void;
}

const OpportunitiesTab: React.FC<OpportunitiesTabProps> = ({ showModal, setShowModal, refreshKey, onCountChange }) => {
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ ...defaultOpportunity });
  const [editId, setEditId] = useState<string | null>(null);
  const [viewOpportunity, setViewOpportunity] = useState<Opportunity | null>(null); // For view modal

  useEffect(() => { fetchOpportunities(); }, []);

  // refetch when parent asks (refreshKey change)
  useEffect(() => {
    if (typeof refreshKey !== 'undefined') {
      fetchOpportunities();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  const fetchOpportunities = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/opportunities');
      const data = await res.json();
      const list = data.data || [];
      setOpportunities(list);
      // notify parent about count
      if (onCountChange) onCountChange(list.length);
    } catch {
      setOpportunities([]);
      if (onCountChange) onCountChange(0);
    }
    setLoading(false);
  };

  const handleCreateOrEdit = async () => {
    if (!form.company_name || !form.contact_person || !form.email || !form.expected_close_date) {
      toast.error('Please fill all required fields');
      return;
    }
    try {
      const payload = {
        ...form,
        status: form.status,
        probability: Number(form.probability),
        expected_close_date: form.expected_close_date,
        deal_value: Number(form.deal_value),
        notes: form.notes,
        products: form.products
      };
      let res;
      if (editId) {
        res = await fetch(`/api/opportunities/${editId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      } else {
        res = await fetch('/api/opportunities', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
      }
      if (res.ok) {
        toast.success(editId ? 'Opportunity updated' : 'Opportunity created');
        setShowModal(false);
        setForm({ ...defaultOpportunity });
        setEditId(null);
        fetchOpportunities();
      } else {
        toast.error('Failed to save opportunity');
      }
    } catch {
      toast.error('Failed to save opportunity');
    }
  };

  const handleView = (opp: Opportunity) => {
    setViewOpportunity(opp); // Set the opportunity to view
  };

  const handleEdit = (opp: Opportunity) => {
    setForm({ ...opp });
    setEditId(opp.opportunity_id);
    setShowModal(true);
  };

  return (
    <div>
      {/* Table UI */}
      {loading ? (
        <div className="text-center py-12">
          <Target className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Loading opportunities...</h3>
        </div>
      ) : opportunities.length === 0 ? (
        <div className="text-center py-12">
          <Target className="w-16 h-16 mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No opportunities yet</h3>
          <p className="text-gray-500">Convert your leads to opportunities or create a new one.</p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left">Company</th>
                <th className="px-4 py-2 text-left">Contact</th>
                <th className="px-4 py-2 text-left">Stage</th>
                <th className="px-4 py-2 text-left">Probability</th>
                <th className="px-4 py-2 text-left">Value (INR)</th>
                <th className="px-4 py-2 text-left">Close Date</th>
                <th className="px-4 py-2 text-left">Actions</th>
              </tr>
            </thead>
            <tbody>
              {opportunities.map(opp => (
                <tr key={opp.opportunity_id} className="border-t">
                  <td className="px-4 py-2">{opp.company_name}</td>
                  <td className="px-4 py-2">{opp.contact_person}</td>
                  <td className="px-4 py-2">{opp.status}</td>
                  <td className="px-4 py-2">{opp.probability}%</td>
                  <td className="px-4 py-2">₹{opp.deal_value.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-2">{opp.expected_close_date ? new Date(opp.expected_close_date).toLocaleDateString() : '-'}</td>
                  <td className="px-4 py-2">
                    <button
                      className="p-2 text-gray-600 hover:text-primary-600 rounded-full"
                      title="View"
                      onClick={() => handleView(opp)}
                    >
                      <Eye className="w-4 h-4" />
                    </button>
                    <button
                      className="p-2 text-gray-600 hover:text-primary-600 rounded-full"
                      title="Edit"
                      onClick={() => handleEdit(opp)}
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* View Opportunity Modal */}
      {viewOpportunity && (
        <Modal isOpen={!!viewOpportunity} onClose={() => setViewOpportunity(null)} title="View Opportunity">
          <div className="space-y-4">
            <div>
              <strong>Company Name:</strong> {viewOpportunity.company_name}
            </div>
            <div>
              <strong>Contact Person:</strong> {viewOpportunity.contact_person}
            </div>
            <div>
              <strong>Email:</strong> {viewOpportunity.email}
            </div>
            <div>
              <strong>Status:</strong> {viewOpportunity.status}
            </div>
            <div>
              <strong>Probability:</strong> {viewOpportunity.probability}%
            </div>
            <div>
              <strong>Deal Value:</strong> ₹{viewOpportunity.deal_value.toLocaleString('en-IN')}
            </div>
            <div>
              <strong>Expected Close Date:</strong> {viewOpportunity.expected_close_date ? new Date(viewOpportunity.expected_close_date).toLocaleDateString() : '-'}
            </div>
            <div>
              <strong>Notes:</strong> {viewOpportunity.notes || 'N/A'}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" onClick={() => setViewOpportunity(null)}>Close</Button>
          </div>
        </Modal>
      )}

      {/* Create/Edit Opportunity Modal */}
      <Modal isOpen={showModal} onClose={() => { setShowModal(false); setEditId(null); setForm({ ...defaultOpportunity }); }} title={editId ? "Edit Opportunity" : "Create New Opportunity"}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Input label="Opportunity Name *" value={form.company_name} onChange={e => setForm({ ...form, company_name: e.target.value })} />
          <Input label="Expected Close Date *" type="date" value={form.expected_close_date} onChange={e => setForm({ ...form, expected_close_date: e.target.value })} />
          <Input label="Contact Person *" value={form.contact_person} onChange={e => setForm({ ...form, contact_person: e.target.value })} />
          <Input label="Email *" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} />
          <Select label="Stage" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
            {STAGES.map(stage => <option key={stage} value={stage}>{stage}</option>)}
          </Select>
          <Input label="Probability (%)" type="number" value={form.probability} onChange={e => setForm({ ...form, probability: e.target.value })} />
          <Input label="Total Value (INR)" type="number" value={form.deal_value} onChange={e => setForm({ ...form, deal_value: e.target.value })} />
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
            <textarea className="w-full rounded-md border border-gray-300 p-2" rows={3} value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} />
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <Button variant="secondary" onClick={() => { setShowModal(false); setEditId(null); setForm({ ...defaultOpportunity }); }}>Cancel</Button>
          <Button variant="primary" onClick={handleCreateOrEdit}>{editId ? "Update Opportunity" : "Create Opportunity"}</Button>
        </div>
      </Modal>
    </div>
  );
};

export default OpportunitiesTab;
