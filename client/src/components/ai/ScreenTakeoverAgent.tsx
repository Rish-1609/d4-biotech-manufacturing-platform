import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Button from '../ui/Button';
import Input from '../ui/Input';
import { Send, Monitor, Bot } from 'lucide-react';
import toast from 'react-hot-toast';

interface ChatMessage {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: Date;
  action?: string;
}

const Message: React.FC<{ message: ChatMessage }> = ({ message }) => {
  return (
    <div className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'} mb-4`}>
      <div className={`max-w-xs md:max-w-md px-4 py-2 rounded-lg ${
        message.sender === 'user' 
          ? 'bg-purple-600 text-white' 
          : 'bg-gray-100 text-gray-900'
      }`}>
        <div className="flex items-center gap-2 mb-1">
          {message.sender === 'agent' && <Bot className="h-4 w-4 text-purple-600" />}
          <span className="text-xs font-medium">
            {message.sender === 'user' ? 'You' : 'Screen Agent'}
          </span>
        </div>
        <p className="whitespace-pre-line">{message.text}</p>
        <span className="text-xs opacity-70 block mt-1">
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </span>
      </div>
    </div>
  );
};

const ScreenTakeoverAgent: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [sessionId] = useState(() => Math.random().toString(36).slice(2));
  const [hasWelcomed, setHasWelcomed] = useState(false);
  const [isMobile, setIsMobile] = useState<boolean>(window?.innerWidth < 768);
  const [pendingAction, setPendingAction] = useState<{type: string, data?: any} | null>(null);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onResize = () => {
      setIsMobile(window.innerWidth < 768);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const detectIntent = (message: string) => {
    const msg = message.toLowerCase();
    
    // Supplier intents
    if (/(add|create).*supplier/i.test(msg)) {
      return { action: 'add_supplier', entity: 'supplier' };
    }
    if (/(delete|remove).*suppliers?/i.test(msg)) { // allow plural
      return { action: 'delete_supplier', entity: 'supplier' };
    }
    if (/(go to|navigate to|open).*suppliers?/i.test(msg)) {
      return { action: 'navigate_suppliers', entity: 'supplier' };
    }

    // Customer intents (support singular and plural forms, and short forms)
    if (/(add|create|new).*customers?/i.test(msg)) {
      return { action: 'add_customer', entity: 'customer' };
    }
    if (/(delete|remove).*customers?/i.test(msg)) {
      return { action: 'delete_customer', entity: 'customer' };
    }
    // If user asks to "view customers" without a name we still prompt for which customer.
    if (/(view|show|see).*customers?/i.test(msg) || /^\s*(view|show|see)\s*customer(s)?\s*$/i.test(message)) {
      return { action: 'view_customer', entity: 'customer' };
    }
    if (/(edit|update|modify).*customers?/i.test(msg) || /^\s*(edit|update|modify)\s*customer(s)?\s*$/i.test(message)) {
      return { action: 'edit_customer', entity: 'customer' };
    }
    if (/(go to|navigate to|open).*customers?/i.test(msg)) {
      return { action: 'navigate_customers', entity: 'customer' };
    }

    // Inventory, RFQ, Dashboard
    if (/(go to|navigate to|open).*inventory/i.test(msg)) {
      return { action: 'navigate_inventory', entity: 'inventory' };
    }
    if (/(add|create).*rfq/i.test(msg)) {
      return { action: 'add_rfq', entity: 'rfq' };
    }
    if (/(go to|navigate to|open).*dashboard/i.test(msg)) {
      return { action: 'navigate_dashboard', entity: 'dashboard' };
    }
    
    return { action: 'unknown', entity: null };
  };

  const executeAction = async (action: string, entity: string) => {
    switch (action) {
      // Supplier cases
      case 'add_supplier':
        await addSupplierFlow();
        break;
      case 'delete_supplier':
        await initiateDeleteSupplierFlow();
        break;
      case 'navigate_suppliers':
        await navigateToSuppliers();
        break;

      // Customer cases
      case 'add_customer':
        await addCustomerFlow();
        break;
      case 'delete_customer':
        await initiateDeleteCustomerFlow();
        break;
      case 'view_customer':
        await initiateViewCustomerFlow();
        break;
      case 'edit_customer':
        await initiateEditCustomerFlow();
        break;
      case 'navigate_customers':
        await navigateToCustomers();
        break;

      // Other cases
      case 'navigate_inventory':
        await navigateToInventory();
        break;
      case 'navigate_dashboard':
        await navigateToDashboard();
        break;
      case 'add_rfq':
        await addRfqFlow();
        break;
      default:
        return "I'm not sure how to help with that. Try asking me to:\n• Add a new supplier/customer\n• Delete a supplier/customer\n• View/Edit a customer\n• Navigate to suppliers/customers page\n• Go to inventory\n• Open dashboard";
    }
  };

  const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (!hasWelcomed) {
      setMessages([
        {
          id: Date.now().toString(),
          sender: 'agent',
          text: "Hey! Welcome to D4-Workspace\n\nI'm your Screen Takeover Agent. I can navigate to different modules and perform actions automatically.\n\nI can help you:\n• Add new suppliers/customers\n• Delete suppliers/customers\n• View/Edit customers\n• Navigate to inventory/customers/suppliers pages\n• Open specific modules\n• Fill forms automatically\n\nJust tell me what you want to do!",
          timestamp: new Date(),
        },
      ]);
      setHasWelcomed(true);
    }
  }, [hasWelcomed]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // --- SUPPLIER FLOWS ---
  const navigateToSuppliers = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '🚀 Navigating to suppliers page...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      navigate('/dashboard/inventory/suppliers');
      
      await sleep(1500);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Successfully navigated to the suppliers page! You can now view all your suppliers.',
        timestamp: new Date()
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Failed to navigate to suppliers page. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const addSupplierFlow = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Navigating to suppliers page and opening Add Supplier modal...',
        timestamp: new Date()
      }]);
      
      // Navigate to suppliers page first
      navigate('/dashboard/inventory/suppliers');
      await sleep(2000);
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Now on suppliers page. Looking for Add Supplier button...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      
      // Try to find and click Add Supplier button
      const addBtn = Array.from(document.querySelectorAll('button'))
        .find(btn => btn.textContent?.includes('Add Supplier'));
      
      if (addBtn) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Found Add Supplier button! Clicking to open modal...',
          timestamp: new Date()
        }]);
        
        await sleep(500);
        (addBtn as HTMLButtonElement).click();
        
        await sleep(1500);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Add Supplier modal is now open! I have taken control of the screen. You can now add a new supplier using the form.',
          timestamp: new Date()
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Could not find Add Supplier button on this page. Please make sure you have the necessary permissions.',
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Failed to open Add Supplier modal. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const initiateDeleteSupplierFlow = async () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'agent',
      text: '🗑️ I can help you delete a supplier. Please tell me the name of the supplier you want to delete.',
      timestamp: new Date()
    }]);
    
    setPendingAction({ type: 'delete_supplier_with_name' });
  };

  const deleteSupplierFlow = async (supplierName: string) => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Searching for supplier "${supplierName}" and navigating to suppliers page...`,
        timestamp: new Date()
      }]);

      // Navigate to suppliers page
      navigate('/dashboard/inventory/suppliers');
      await sleep(3000); // Increased wait time for page to load

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ` Now on suppliers page. Looking for supplier "${supplierName}"...`,
        timestamp: new Date()
      }]);

      await sleep(1500);

      // Wait for table to be fully loaded
      const waitForTable = () => {
        return new Promise((resolve) => {
          const checkTable = () => {
            const table = document.querySelector('table');
            const rows = document.querySelectorAll('tbody tr');
            if (table && rows.length > 0) {
              resolve(true);
            } else {
              setTimeout(checkTable, 500);
            }
          };
          checkTable();
        });
      };

      await waitForTable();

      // Find all table rows in tbody (skip header)
      const tableRows = document.querySelectorAll('tbody tr');
      let supplierRow: Element | null = null;
      let foundSupplierName = '';
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Scanning ${tableRows.length} suppliers in the table...`,
        timestamp: new Date()
      }]);

      await sleep(1000);
      
      for (const row of tableRows) {
        // Get the first cell which typically contains the supplier name
        const nameCell = row.querySelector('td:first-child');
        const allCells = row.querySelectorAll('td');
        
        // Check first cell (supplier name column)
        if (nameCell && nameCell.textContent?.toLowerCase().includes(supplierName.toLowerCase())) {
          supplierRow = row;
          foundSupplierName = nameCell.textContent.trim();
          break;
        }
        
        // Fallback: check all cells in the row
        for (const cell of allCells) {
          const cellText = cell.textContent?.toLowerCase() || '';
          if (cellText.includes(supplierName.toLowerCase()) && cellText.length < 100) { // Avoid matching long descriptions
            supplierRow = row;
            foundSupplierName = cell.textContent?.trim() || supplierName;
            break;
          }
        }
        
        if (supplierRow) break;
      }

      if (supplierRow) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ` Found supplier "${foundSupplierName}"! Opening actions...`,
          timestamp: new Date()
        }]);

        await sleep(800);

        // Look for View button or other action buttons in the row
        const actionButtons = supplierRow.querySelectorAll('button, a');
        let viewBtn: Element | null = null;

        for (const btn of actionButtons) {
          const btnText = btn.textContent?.toLowerCase() || '';
          const btnTitle = btn.getAttribute('title')?.toLowerCase() || '';
          
          if (btnText.includes('view') || btnTitle.includes('view') || 
              btn.querySelector('[data-testid*="view"], [aria-label*="view"]')) {
            viewBtn = btn;
            break;
          }
        }

        // Fallback: look for any button that might open the supplier details
        if (!viewBtn) {
          // Try to find the first clickable button in the actions column (usually last column)
          const lastCell = supplierRow.querySelector('td:last-child');
          if (lastCell) {
            viewBtn = lastCell.querySelector('button, a');
          }
        }

        if (viewBtn) {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: ` Opening supplier "${foundSupplierName}" details...`,
            timestamp: new Date()
          }]);

          (viewBtn as HTMLButtonElement).click();
          await sleep(1500); // Wait for modal to open

          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: `🔍 Looking for Delete button in the modal...`,
            timestamp: new Date()
          }]);
          
          await sleep(800);

          // Find the Delete button inside the modal
          const deleteBtn = Array.from(document.querySelectorAll('button'))
            .find(btn => {
              const btnText = btn.textContent?.trim().toLowerCase() || '';
              const btnTitle = btn.getAttribute('title')?.toLowerCase() || '';
              return btnText.includes('delete') || btnTitle.includes('delete') ||
                     btn.querySelector('[data-testid*="delete"], [aria-label*="delete"]');
            });
          
          if (deleteBtn) {
            (deleteBtn as HTMLButtonElement).click();
            await sleep(1000);

            setMessages(prev => [...prev, {
              id: Date.now().toString(),
              sender: 'agent',
              text: ` Delete confirmation opened for supplier "${foundSupplierName}". You can now confirm the deletion.`,
              timestamp: new Date()
            }]);
          } else {
            setMessages(prev => [...prev, {
              id: Date.now().toString(),
              sender: 'agent',
              text: ` Could not find Delete button for supplier "${foundSupplierName}". The supplier details modal is open - you can manually look for the delete option.`,
              timestamp: new Date()
            }]);
          }
        } else {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: ` Could not find action buttons for supplier "${foundSupplierName}". Please try manually clicking on the supplier row.`,
            timestamp: new Date()
          }]);
        }
      } else {
        // List available suppliers for debugging
        const availableSuppliers: string[] = [];
        tableRows.forEach(row => {
          const nameCell = row.querySelector('td:first-child');
          if (nameCell && nameCell.textContent?.trim()) {
            availableSuppliers.push(nameCell.textContent.trim());
          }
        });

        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: `❌ Could not find supplier "${supplierName}" in the list.\n\nAvailable suppliers:\n${availableSuppliers.slice(0, 5).map(s => `• ${s}`).join('\n')}${availableSuppliers.length > 5 ? `\n... and ${availableSuppliers.length - 5} more` : ''}\n\nPlease check the spelling and try again.`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `❌ Failed to delete supplier "${supplierName}". Error: ${error}. Please try again.`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  // --- CUSTOMER FLOWS ---
  const navigateToCustomers = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '🚀 Navigating to customers page...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      navigate('/dashboard/customers');
      
      await sleep(1500);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Successfully navigated to the customers page! You can now view all your customers.',
        timestamp: new Date()
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Failed to navigate to customers page. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const addCustomerFlow = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Navigating to customers page and opening Add Customer modal...',
        timestamp: new Date()
      }]);
      
      navigate('/dashboard/customers');
      await sleep(2000);
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Looking for Add Customer button...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      
      const addBtn = Array.from(document.querySelectorAll('button'))
        .find(btn => btn.textContent?.toLowerCase().includes('add customer'));
      
      if (addBtn) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Found Add Customer button! Clicking to open modal...',
          timestamp: new Date()
        }]);
        
        await sleep(500);
        (addBtn as HTMLButtonElement).click();
        
        await sleep(1500);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Add Customer modal is now open! You can fill out the form to create a new customer.',
          timestamp: new Date()
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ' Could not find Add Customer button. Please check your permissions.',
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ' Failed to open Add Customer modal. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const initiateDeleteCustomerFlow = async () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'agent',
      text: '🗑️ I can help you delete a customer. Please tell me the name of the customer you want to delete.',
      timestamp: new Date()
    }]);
    
    setPendingAction({ type: 'delete_customer_with_name' });
  };

  // helper to find action button inside a row by keywords (checks text, title, aria-label, data-testid)
  const findActionButtonInRow = (row: Element, keywords: string[]) => {
    const candidates = Array.from(row.querySelectorAll('button, a'));
    for (const btn of candidates) {
      const text = (btn.textContent || '').toLowerCase();
      const title = (btn.getAttribute('title') || '').toLowerCase();
      const aria = (btn.getAttribute('aria-label') || '').toLowerCase();
      const testid = (btn.getAttribute('data-testid') || '').toLowerCase();
      // also check any child elements that may contain descriptive attributes
      const childAria = (btn.querySelector('[aria-label]')?.getAttribute('aria-label') || '').toLowerCase();
      const childTestid = (btn.querySelector('[data-testid]')?.getAttribute('data-testid') || '').toLowerCase();

      const combined = `${text} ${title} ${aria} ${testid} ${childAria} ${childTestid}`;
      if (keywords.some(k => combined.includes(k))) return btn;
    }
    return null;
  };

  const deleteCustomerFlow = async (customerName: string) => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Searching for customer "${customerName}" and navigating to customers page...`,
        timestamp: new Date()
      }]);

      navigate('/dashboard/customers');
      await sleep(3000);

      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: ` Now on customers page. Looking for customer "${customerName}"...`,
        timestamp: new Date()
      }]);

      await sleep(1500);

      const waitForTable = () => new Promise(resolve => {
        const checkTable = () => {
          const table = document.querySelector('table');
          const rows = document.querySelectorAll('tbody tr');
          if (table && rows.length > 0) resolve(true);
          else setTimeout(checkTable, 500);
        };
        checkTable();
      });

      await waitForTable();

      const tableRows = document.querySelectorAll('tbody tr');
      let customerRow: Element | null = null;
      let foundCustomerName = '';
      
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Scanning ${tableRows.length} customers in the table...`,
        timestamp: new Date()
      }]);

      await sleep(1000);
      
      for (const row of tableRows) {
        const nameCell = row.querySelector('td:first-child');
        if (nameCell && nameCell.textContent?.toLowerCase().includes(customerName.toLowerCase())) {
          customerRow = row;
          foundCustomerName = nameCell.textContent.trim();
          break;
        }
      }

      if (customerRow) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ` Found customer "${foundCustomerName}"! Opening actions...`,
          timestamp: new Date()
        }]);

        await sleep(800);

        // use helper to find delete button (checks title / aria-label / data-testid / text)
        const deleteBtn = findActionButtonInRow(customerRow, ['delete', 'trash', 'remove']);
        if (deleteBtn) {
          (deleteBtn as HTMLElement).click();
          await sleep(1000);
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: ` Delete confirmation opened for customer "${foundCustomerName}". You can now confirm the deletion.`,
            timestamp: new Date()
          }]);
        } else {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: ` Could not find Delete button for customer "${foundCustomerName}". Please check manually.`,
            timestamp: new Date()
          }]);
        }
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ` Could not find customer "${customerName}". Please check the spelling.`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `❌ Failed to delete customer "${customerName}". Error: ${error}. Please try again.`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  // make view/edit use the same robust finder
  const viewCustomerFlow = async (customerName: string) => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Searching for customer "${customerName}" and navigating to customers page...`,
        timestamp: new Date()
      }]);

      navigate('/dashboard/customers');
      await sleep(2500);

      const waitForTable = () => new Promise(resolve => {
        const checkTable = () => {
          const table = document.querySelector('table');
          const rows = document.querySelectorAll('tbody tr');
          if (table && rows.length > 0) resolve(true);
          else setTimeout(checkTable, 500);
        };
        checkTable();
      });

      await waitForTable();

      const tableRows = document.querySelectorAll('tbody tr');
      let customerRow: Element | null = null;
      let foundCustomerName = '';
      
      for (const row of tableRows) {
        const nameCell = row.querySelector('td:first-child');
        if (nameCell && nameCell.textContent?.toLowerCase().includes(customerName.toLowerCase())) {
          customerRow = row;
          foundCustomerName = nameCell.textContent.trim();
          break;
        }
      }

      if (customerRow) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ` Found customer "${foundCustomerName}". Opening details...`,
          timestamp: new Date()
        }]);

        const viewBtn = findActionButtonInRow(customerRow, ['view', 'open', 'details', 'eye']);
        if (viewBtn) {
          (viewBtn as HTMLElement).click();
          await sleep(1200);
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: `Customer details modal opened for "${foundCustomerName}".`,
            timestamp: new Date()
          }]);
        } else {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: `❌ Could not find View button for customer "${foundCustomerName}".`,
            timestamp: new Date()
          }]);
        }
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: `❌ Could not find customer "${customerName}".`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `❌ Failed to view customer "${customerName}". Error: ${error}.`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  const editCustomerFlow = async (customerName: string) => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `🔍 Searching for customer "${customerName}" and navigating to customers page...`,
        timestamp: new Date()
      }]);

      navigate('/dashboard/customers');
      await sleep(2500);

      const waitForTable = () => new Promise(resolve => {
        const checkTable = () => {
          const table = document.querySelector('table');
          const rows = document.querySelectorAll('tbody tr');
          if (table && rows.length > 0) resolve(true);
          else setTimeout(checkTable, 500);
        };
        checkTable();
      });

      await waitForTable();

      const tableRows = document.querySelectorAll('tbody tr');
      let customerRow: Element | null = null;
      let foundCustomerName = '';
      
      for (const row of tableRows) {
        const nameCell = row.querySelector('td:first-child');
        if (nameCell && nameCell.textContent?.toLowerCase().includes(customerName.toLowerCase())) {
          customerRow = row;
          foundCustomerName = nameCell.textContent.trim();
          break;
        }
      }

      if (customerRow) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: ` Found customer "${foundCustomerName}". Opening edit modal...`,
          timestamp: new Date()
        }]);

        const editBtn = findActionButtonInRow(customerRow, ['edit', 'update', 'modify', 'pencil']);
        if (editBtn) {
          (editBtn as HTMLElement).click();
          await sleep(1200);
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: `Edit modal opened for "${foundCustomerName}". You can now update the details.`,
            timestamp: new Date()
          }]);
        } else {
          setMessages(prev => [...prev, {
            id: Date.now().toString(),
            sender: 'agent',
            text: ` Could not find Edit button for customer "${foundCustomerName}".`,
            timestamp: new Date()
          }]);
        }
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: `❌ Could not find customer "${customerName}".`,
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: `❌ Failed to edit customer "${customerName}". Error: ${error}.`,
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
      setPendingAction(null);
    }
  };

  // --- NAVIGATION FLOWS ---
  const navigateToInventory = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '🚀 Navigating to inventory page...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      navigate('/dashboard/inventory');
      
      await sleep(1500);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '✅ Successfully navigated to the inventory page!',
        timestamp: new Date()
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '❌ Failed to navigate to inventory page. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const navigateToDashboard = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '🚀 Navigating to dashboard...',
        timestamp: new Date()
      }]);
      
      await sleep(1000);
      navigate('/dashboard');
      
      await sleep(1500);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '✅ Successfully navigated to the dashboard!',
        timestamp: new Date()
      }]);
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '❌ Failed to navigate to dashboard. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const addRfqFlow = async () => {
    setLoading(true);
    try {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '🚀 Navigating to RFQ page and opening Create RFQ form...',
        timestamp: new Date()
      }]);
      
      navigate('/dashboard/inventory/rfq');
      await sleep(2000);
      
      const addBtn = Array.from(document.querySelectorAll('button'))
        .find(btn => {
          const text = btn.textContent?.toLowerCase() || '';
          return text.includes('create rfq') || text.includes('add rfq') || text.includes('new rfq') || text.includes('create');
        });
      
      if (addBtn) {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: '✅ Found Create RFQ button! Clicking to open form...',
          timestamp: new Date()
        }]);
        
        await sleep(500);
        (addBtn as HTMLButtonElement).click();
        
        await sleep(1500);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: '✅ RFQ creation form is now open! You can fill in the details.',
          timestamp: new Date()
        }]);
      } else {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: '⚠️ Could not find Create RFQ button. The RFQ page is open — please look for the create option.',
          timestamp: new Date()
        }]);
      }
    } catch (error) {
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: '❌ Failed to open RFQ form. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || loading) return;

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
      // Check pending actions first so the agent asks for name then handles the reply
      if (pendingAction?.type === 'delete_supplier_with_name') {
        await deleteSupplierFlow(messageText);
        return;
      }
      if (pendingAction?.type === 'delete_customer_with_name') {
        await deleteCustomerFlow(messageText);
        return;
      }
      if (pendingAction?.type === 'view_customer_with_name') {
        await viewCustomerFlow(messageText);
        return;
      }
      if (pendingAction?.type === 'edit_customer_with_name') {
        await editCustomerFlow(messageText);
        return;
      }

      // Detect intent
      const intent = detectIntent(messageText);
      
      if (intent.action === 'unknown') {
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          sender: 'agent',
          text: "I'm not sure how to help with that. Try asking me to:\n• Add a new supplier/customer\n• Delete a supplier/customer\n• View/Edit a customer\n• Navigate to suppliers/customers page\n• Go to inventory\n• Open dashboard",
          timestamp: new Date()
        }]);
      } else {
        await executeAction(intent.action, intent.entity);
      }
    } catch (error) {
      console.error('Error processing message:', error);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        sender: 'agent',
        text: 'Sorry, something went wrong. Please try again.',
        timestamp: new Date()
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Add missing initiateViewCustomerFlow and initiateEditCustomerFlow
  const initiateViewCustomerFlow = async () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'agent',
      text: '👁️ Sure — which customer would you like to view? Please provide the customer name.',
      timestamp: new Date()
    }]);
    setPendingAction({ type: 'view_customer_with_name' });
  };

  const initiateEditCustomerFlow = async () => {
    setMessages(prev => [...prev, {
      id: Date.now().toString(),
      sender: 'agent',
      text: ' OK — which customer would you like to edit? Please provide the customer name.',
      timestamp: new Date()
    }]);
    setPendingAction({ type: 'edit_customer_with_name' });
  };

  return (
    <div className="flex flex-col h-full bg-gray-50">
      <div className="flex-1 flex flex-col p-4 gap-4">
        {/* Info Card */}
        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 border border-purple-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <div className="bg-purple-100 p-2 rounded-full">
              <Bot className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <h3 className="font-medium text-purple-900">Screen Agent</h3>
              <p className="text-sm text-purple-700 mt-1">
                Control your workspace automatically
              </p>
            </div>
          </div>
        </div>

        {/* Chat Messages */}
        <div className="flex-1 bg-white border rounded-lg p-4 overflow-y-auto">
          {messages.map((message) => (
            <Message key={message.id} message={message} />
          ))}
          {loading && (
            <div className="flex justify-start mb-4">
              <div className="bg-gray-100 text-gray-900 px-4 py-2 rounded-lg">
                <div className="flex items-center gap-2">
                  <Bot className="h-4 w-4 text-purple-600" />
                  <span className="text-xs font-medium text-purple-600">Screen Agent</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <div className="animate-spin h-4 w-4 border-2 border-purple-500 border-t-transparent rounded-full"></div>
                  <span>Taking control of screen...</span>
                </div>
              </div>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Input */}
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
              placeholder="Tell me what you want to do (e.g., 'Add a new supplier', 'Delete a supplier')..."
              className="flex-1"
              disabled={loading}
            />
            <Button type="submit" loading={loading} disabled={!input.trim()}>
              <Send className="h-4 w-4" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ScreenTakeoverAgent;