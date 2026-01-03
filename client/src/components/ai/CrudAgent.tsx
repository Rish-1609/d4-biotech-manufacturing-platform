import React, { useState, useEffect, useRef } from 'react';
import { aiService } from '../../services/aiService';
import { customerService } from '../../services/customerService';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Plus, Edit, Trash2, Send, Database, Bot, ChevronLeft } from 'lucide-react';
import toast from 'react-hot-toast';

interface Supplier {
  supplier_id: string;
  supplier_name: string;
  category: string;
  rating: number;
  email: string;
  phone: string;
  contact_person: string;
  status: string;
}

interface Customer {
  customer_id: string;
  name: string;
  type?: string;
  email?: string;
  phone?: string;
  status?: string;
  industry?: string;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'nova';
  text: string;
  timestamp: Date;
  operation?: string;
  data?: any;
}

const CrudAgent: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [activeOperation, setActiveOperation] = useState<string | null>(null);
  const [operationData, setOperationData] = useState<any>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const [formData, setFormData] = useState({
    supplier_name: '',
    category: 'Raw Materials',
    rating: 3,
    email: '',
    phone: '',
    address: '',
    contact_person: '',
  });

  const [customerFormData, setCustomerFormData] = useState({
    name: '',
    type: 'B2B',
    email: '',
    phone: '',
    industry: '',
    status: 'ACTIVE'
  });

  const categories = [
    'Raw Materials', 'Electronics', 'Plastics', 'Chemicals', 
    'Textiles', 'Automotive', 'Construction'
  ];

  const [hasWelcomed, setHasWelcomed] = useState(false);
  // new responsive states
  const [isMobile, setIsMobile] = useState<boolean>(window?.innerWidth < 768);
  const [viewMode, setViewMode] = useState<'chat' | 'ops'>('chat');

  // make resize-aware and keep viewMode in sync
  useEffect(() => {
    const onResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile) setViewMode('chat'); // show both on desktop by default
    };
    window.addEventListener('resize', onResize);
    onResize();
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    // Show welcome message only once per mount, not on every render
    if (!hasWelcomed) {
      setMessages([
        {
          id: Date.now().toString(),
          sender: 'nova',
          text:
            "Hey! Welcome to D4-Workspace\n\nI'm Nova, your personal assistant.\n\nHow can I assist you today?",
          timestamp: new Date(),
        },
      ]);
      setHasWelcomed(true);
    }
    // Only run on mount
    // eslint-disable-next-line
  }, []);

  // ensure when an operation is set we switch to ops view on mobile
  useEffect(() => {
    if (activeOperation && isMobile) {
      setViewMode('ops');
    }
  }, [activeOperation, isMobile]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const sendInitialMessage = async () => {
    setLoading(true);
    try {
      // Only send welcome message once, and do not reply to it
      if (!hasWelcomed) {
        const result = await aiService.crudChat('Hello', sessionId);
        if (result.success) {
          const novaMessage: ChatMessage = {
            id: Date.now().toString(),
            sender: 'nova',
            text: result.data.reply,
            timestamp: new Date(),
            operation: result.data.operation,
            data: result.data.data
          };
          setMessages([novaMessage]);
          setHasWelcomed(true);
        }
      }
    } catch (error) {
      console.error('Failed to get welcome message:', error);
    } finally {
      setLoading(false);
    }
  };

  const greetingRegex = /^(hello|hi|hey|greetings|good\s(morning|afternoon|evening))[\s!,.]*$/i;

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

    // Only ignore trivial greeting if it's the very first user message after the welcome
    if (
      messages.length === 1 &&
      messages[0].sender === 'nova' &&
      greetingRegex.test(input.trim())
    ) {
      setInput('');
      return;
    }

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'user',
      text: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    const messageText = input;
    setInput('');
    setLoading(true);

    try {
      const result = await aiService.crudChat(messageText, sessionId);
      if (result.success) {
        const novaMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          sender: 'nova',
          text: result.data.reply,
          timestamp: new Date(),
          operation: result.data.operation,
          data: result.data.data
        };

        setMessages(prev => [...prev, novaMessage]);

        // Handle operations
        if (result.data.operation) {
          setActiveOperation(result.data.operation);
          setOperationData(result.data.data);
          // switch to ops view on mobile
          if (isMobile) setViewMode('ops');
          // Pre-fill form data for updates
          if (result.data.operation === 'show_update_form' && result.data.data) {
            const supplier = result.data.data;
            setFormData({
              supplier_name: supplier.supplier_name,
              category: supplier.category,
              rating: supplier.rating,
              email: supplier.email || '',
              phone: supplier.phone || '',
              address: supplier.address || '',
              contact_person: supplier.contact_person || '',
            });
          }
        }
      }
    } catch (error: any) {
      const errorMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        sender: 'nova',
        text: 'Sorry, I encountered an error. Please try again.',
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateSupplier = async () => {
    if (!formData.supplier_name.trim()) {
      toast.error('Supplier name is required');
      return;
    }

    setLoading(true);
    try {
      const result = await aiService.createSupplier(formData);
      if (result.success) {
        toast.success('Supplier created successfully! ✅');
        
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: `Great! I've successfully created the supplier "${formData.supplier_name}". Is there anything else I can help you with?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);

        // Reset form and operation
        setFormData({
          supplier_name: '',
          category: 'Raw Materials',
          rating: 3,
          email: '',
          phone: '',
          address: '',
          contact_person: '',
        });
        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateSupplier = async () => {
    if (!operationData?.supplier_id) return;

    setLoading(true);
    try {
      const result = await aiService.updateSupplier(operationData.supplier_id, formData);
      if (result.success) {
        toast.success('Supplier updated successfully! ✅');
        
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: `Perfect! I've updated the supplier "${formData.supplier_name}" with the new information. Anything else I can do for you?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);

        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update supplier');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSupplier = async (supplierId: string) => {
    setLoading(true);
    try {
      const result = await aiService.deleteSupplier(supplierId);
      if (result.success) {
        toast.success('Supplier deleted successfully! ✅');
        
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: 'Done! The supplier has been removed from your system. Is there anything else you need help with?',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);

        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete supplier');
    } finally {
      setLoading(false);
    }
  };

  // Handle create customer
  const handleCreateCustomer = async () => {
    if (!customerFormData.name.trim()) {
      toast.error('Customer name is required');
      return;
    }
    setLoading(true);
    try {
      const result = await customerService.create(customerFormData);
      if (result) {
        toast.success('Customer created successfully! ✅');
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: `Created customer "${customerFormData.name}". Anything else I can help with?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);
        setCustomerFormData({
          name: '',
          type: 'B2B',
          email: '',
          phone: '',
          industry: '',
          status: 'ACTIVE'
        });
        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to create customer');
    } finally {
      setLoading(false);
    }
  };

  // Handle update customer
  const handleUpdateCustomer = async () => {
    if (!operationData?.customer_id) return;
    setLoading(true);
    try {
      const result = await customerService.update(operationData.customer_id, customerFormData);
      if (result) {
        toast.success('Customer updated successfully! ✅');
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: `Updated customer "${customerFormData.name}". Anything else I can do for you?`,
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);
        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to update customer');
    } finally {
      setLoading(false);
    }
  };

  // Handle delete customer
  const handleDeleteCustomer = async (customerId: string) => {
    setLoading(true);
    try {
      const result = await customerService.remove(customerId);
      if (result) {
        toast.success('Customer deleted successfully! ✅');
        const successMessage: ChatMessage = {
          id: Date.now().toString(),
          sender: 'nova',
          text: 'Customer deleted. Anything else you need?',
          timestamp: new Date()
        };
        setMessages(prev => [...prev, successMessage]);
        setActiveOperation(null);
        setOperationData(null);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to delete customer');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Pre-fill customer form for update
    if (activeOperation === 'show_update_customer_form' && operationData) {
      setCustomerFormData({
        name: operationData.name || '',
        type: operationData.type || 'B2B',
        email: operationData.email || '',
        phone: operationData.phone || '',
        industry: operationData.industry || '',
        status: operationData.status || 'ACTIVE'
      });
    }
  }, [activeOperation, operationData]);

  const closeOperation = () => {
    setActiveOperation(null);
    setOperationData(null);
    // ensure mobile returns to chat view
    if (isMobile) setViewMode('chat');

    const cancelMessage: ChatMessage = {
      id: Date.now().toString(),
      sender: 'nova',
      text: 'No problem! Let me know if you need help with anything else.',
      timestamp: new Date()
    };
    setMessages(prev => [...prev, cancelMessage]);
  };

  // Remove fading animation from messages
  const Message: React.FC<{ message: ChatMessage; index: number }> = ({ message }) => (
    <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div
        className={`max-w-[80%] ${
          message.sender === 'user'
            ? 'bg-blue-500 text-white'
            : 'bg-gray-100 text-gray-900'
        } px-4 py-2 rounded-lg`}
      >
        {message.sender === 'nova' && (
          <div className="flex items-center gap-2 mb-1">
            <Bot className="h-4 w-4 text-green-600" />
            <span className="text-xs font-medium text-green-600">Nova</span>
          </div>
        )}
        <div className="whitespace-pre-wrap">{message.text}</div>
        <div className="text-xs opacity-70 mt-1">
          {message.timestamp.toLocaleTimeString()}
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen max-w-7xl mx-auto gap-6">
      {/* Chat Section - hide on mobile when viewing ops */}
      <div className={`flex-1 flex flex-col ${isMobile && viewMode === 'ops' ? 'hidden' : ''}`}>
        {/* Header */}
        <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-green-50 to-blue-50 rounded-lg border mb-4">
          <Database className="h-6 w-6 text-green-600" />
          <div>
            <h3 className="font-semibold text-gray-900">CRUD Agent - Nova</h3>
            <p className="text-sm text-gray-600">
              Your AI-powered database assistant
            </p>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 bg-white border rounded-lg p-4 overflow-y-auto">
          {messages.map((message, index) => (
            <Message key={message.id} message={message} index={index} />
          ))}
          {loading && (
            <div className="flex justify-start mb-4">
              <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-green-600" />
                  <span className="text-xs font-medium text-green-600">Nova</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="animate-spin h-4 w-4 border-2 border-green-500 border-t-transparent rounded-full"></div>
                  <span>Thinking...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Sticky Chat Input Bar */}
        <div className="sticky bottom-0 bg-white border-t px-4 py-3">
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask me to create, update, delete suppliers or anything else..."
              className="flex-1"
              disabled={loading}
            />
            <Button type="submit" loading={loading} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>

      {/* Operation Panel */}
      {activeOperation && (
        <div className={`${isMobile ? 'w-full' : 'w-96'} bg-white border rounded-lg p-6`}>
          {/* Mobile back button when viewing ops */}
          {isMobile && (
            <div className="mb-3">
              <button
                className="flex items-center gap-2 text-sm text-gray-600 px-2 py-1 rounded hover:bg-gray-100"
                onClick={() => setViewMode('chat')}
                aria-label="Back to chat"
              >
                <ChevronLeft className="h-4 w-4" /> Back
              </button>
            </div>
          )}

          {/* Create Form */}
          {activeOperation === 'show_create_form' && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Create New Supplier</h4>
              
              <div className="space-y-3">
                <Input
                  placeholder="Supplier Name *"
                  value={formData.supplier_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, supplier_name: e.target.value }))}
                />
                
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <Input
                  placeholder="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />

                <Input
                  placeholder="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />

                <Input
                  placeholder="Contact Person"
                  value={formData.contact_person}
                  onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                />

                <Input
                  placeholder="Address"
                  value={formData.address}
                  onChange={(e) => setFormData(prev => ({ ...prev, address: e.target.value }))}
                />
              </div>

              <div className="flex gap-3">
                <Button onClick={handleCreateSupplier} className="bg-green-600 hover:bg-green-700">
                  Create Supplier
                </Button>
                <Button variant="outline" onClick={closeOperation}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Update Form */}
          {activeOperation === 'show_update_form' && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">
                Update Supplier: {operationData?.supplier_name}
              </h4>
              
              <div className="space-y-3">
                <Input
                  placeholder="Supplier Name *"
                  value={formData.supplier_name}
                  onChange={(e) => setFormData(prev => ({ ...prev, supplier_name: e.target.value }))}
                />
                
                <select
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>

                <Input
                  placeholder="Email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />

                <Input
                  placeholder="Phone"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />

                <Input
                  placeholder="Contact Person"
                  value={formData.contact_person}
                  onChange={(e) => setFormData(prev => ({ ...prev, contact_person: e.target.value }))}
                />
              </div>

              <div className="flex gap-3">
                <Button onClick={handleUpdateSupplier} className="bg-blue-600 hover:bg-blue-700">
                  Update Supplier
                </Button>
                <Button variant="outline" onClick={closeOperation}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Suppliers List */}
          {activeOperation === 'show_suppliers_list' && operationData && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">All Suppliers</h4>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {operationData.map((supplier: Supplier) => (
                  <div key={supplier.supplier_id} className="p-3 border rounded-lg">
                    <div className="font-medium">{supplier.supplier_name}</div>
                    <div className="text-sm text-gray-600">{supplier.category}</div>
                    <div className="text-sm text-gray-600">{supplier.email}</div>
                    <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                      supplier.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {supplier.status}
                    </span>
                  </div>
                ))}
              </div>
              <Button variant="outline" onClick={closeOperation}>
                Close
              </Button>
            </div>
          )}

          {/* Delete Dropdown */}
          {activeOperation === 'show_delete_dropdown' && operationData && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Select Supplier to Delete</h4>
              <div className="space-y-2">
                {operationData.map((supplier: Supplier) => (
                  <button
                    key={supplier.supplier_id}
                    onClick={() => handleDeleteSupplier(supplier.supplier_id)}
                    className="w-full p-3 text-left border rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors"
                  >
                    <div className="font-medium">{supplier.supplier_name}</div>
                    <div className="text-sm text-gray-600">{supplier.category}</div>
                  </button>
                ))}
              </div>
              <Button variant="outline" onClick={closeOperation}>
                Cancel
              </Button>
            </div>
          )}

          {/* Create Customer Form */}
          {activeOperation === 'show_create_customer_form' && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Create New Customer</h4>
              <div className="space-y-3">
                <Input
                  placeholder="Customer Name *"
                  value={customerFormData.name}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, name: e.target.value }))}
                />
                <Input
                  placeholder="Email"
                  value={customerFormData.email}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, email: e.target.value }))}
                />
                <Input
                  placeholder="Phone"
                  value={customerFormData.phone}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
                <Input
                  placeholder="Industry"
                  value={customerFormData.industry}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, industry: e.target.value }))}
                />
                <select
                  value={customerFormData.type}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="B2B">B2B</option>
                  <option value="B2C">B2C</option>
                  <option value="SME">SME</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>
              <div className="flex gap-3">
                <Button onClick={handleCreateCustomer} className="bg-green-600 hover:bg-green-700">
                  Create Customer
                </Button>
                <Button variant="outline" onClick={closeOperation}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Update Customer Form */}
          {activeOperation === 'show_update_customer_form' && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">
                Update Customer: {operationData?.name}
              </h4>
              <div className="space-y-3">
                <Input
                  placeholder="Customer Name *"
                  value={customerFormData.name}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, name: e.target.value }))}
                />
                <Input
                  placeholder="Email"
                  value={customerFormData.email}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, email: e.target.value }))}
                />
                <Input
                  placeholder="Phone"
                  value={customerFormData.phone}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
                <Input
                  placeholder="Industry"
                  value={customerFormData.industry}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, industry: e.target.value }))}
                />
                <select
                  value={customerFormData.type}
                  onChange={e => setCustomerFormData(prev => ({ ...prev, type: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                >
                  <option value="B2B">B2B</option>
                  <option value="B2C">B2C</option>
                  <option value="SME">SME</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>
              <div className="flex gap-3">
                <Button onClick={handleUpdateCustomer} className="bg-blue-600 hover:bg-blue-700">
                  Update Customer
                </Button>
                <Button variant="outline" onClick={closeOperation}>
                  Cancel
                </Button>
              </div>
            </div>
          )}

          {/* Customers List */}
          {activeOperation === 'show_customers_list' && operationData && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">All Customers</h4>
              <div className="max-h-96 overflow-y-auto space-y-2">
                {operationData.map((customer: Customer) => (
                  <div key={customer.customer_id} className="p-3 border rounded-lg">
                    <div className="font-medium">{customer.name}</div>
                    <div className="text-sm text-gray-600">{customer.type}</div>
                    <div className="text-sm text-gray-600">{customer.email}</div>
                    <span className={`inline-flex px-2 py-1 text-xs rounded-full ${
                      customer.status === 'ACTIVE' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                    }`}>
                      {customer.status}
                    </span>
                  </div>
                ))}
              </div>
              <Button variant="outline" onClick={closeOperation}>
                Close
              </Button>
            </div>
          )}

          {/* Delete Customer Dropdown */}
          {activeOperation === 'show_delete_customer_dropdown' && operationData && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Select Customer to Delete</h4>
              <div className="space-y-2">
                {operationData.map((customer: Customer) => (
                  <button
                    key={customer.customer_id}
                    onClick={() => handleDeleteCustomer(customer.customer_id)}
                    className="w-full p-3 text-left border rounded-lg hover:bg-red-50 hover:border-red-200 transition-colors"
                  >
                    <div className="font-medium">{customer.name}</div>
                    <div className="text-sm text-gray-600">{customer.type}</div>
                  </button>
                ))}
              </div>
              <Button variant="outline" onClick={closeOperation}>
                Cancel
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Remove fade-in animation style */}
    </div>
  );
};

export default CrudAgent;
