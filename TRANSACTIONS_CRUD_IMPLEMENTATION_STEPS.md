# Transactions CRUD Implementation - Action Items

## Summary of Changes Made

### ✅ Completed
1. **Database Schema**: Added DocumentAttachment model to Prisma schema
2. **Backend Attachment Routes**: Created `/server/src/routes/attachments.js` with upload, download, and delete endpoints
3. **Frontend Services**: Created `arService.ts` and updated attachment service for AR/AP operations
4. **UI Components**:
   - `AttachmentUploader.tsx` - Reusable attachment upload/download/delete component
   - `InvoiceModal.tsx` - Create/edit sales invoices with attachment support
   - `BillModal.tsx` - Create/edit purchase bills with attachment support

### 🔄 Next Steps

#### 1. Update TransactionsDashboard Component
Location: `client/src/pages/financials/TransactionsDashboard.tsx`

**Changes needed**:
- Add state for managing modal visibility and editing
- Import new modal components: `InvoiceModal`, `BillModal`
- Add Create buttons to invoices and bills tables
- Add Edit and Delete buttons to each row
- Add confirmation dialogs for delete operations
- Refresh data after CRUD operations

**Key modifications**:
```typescript
// Add to imports
import InvoiceModal from '../../components/financials/InvoiceModal';
import BillModal from '../../components/financials/BillModal';

// Add to state
const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
const [billModalOpen, setBillModalOpen] = useState(false);
const [editingInvoice, setEditingInvoice] = useState<any>(null);
const [editingBill, setEditingBill] = useState<any>(null);

// Add handlers
const handleEditInvoice = (invoice: any) => {
  setEditingInvoice(invoice);
  setInvoiceModalOpen(true);
};

const handleDeleteInvoice = async (id: string) => {
  if (window.confirm('Delete this invoice?')) {
    try {
      await arInvoicesService.delete(id);
      toast.success('Deleted successfully');
      loadAllData();
    } catch (error) {
      toast.error('Failed to delete');
    }
  }
};
```

#### 2. Add CRUD buttons to InvoicesTable component
- Add "Add" button header
- Add Edit button to each row
- Add Delete button to each row
- Update Actions column header

#### 3. Add CRUD buttons to BillsTable component
- Same as invoices

#### 4. Enhance backend routes
Files: `accountsReceivable.js` and `accountsPayable.js`

**Needed updates**:
- Add PUT endpoint for updating payment records
- Add DELETE endpoint for removing payments (with validation)
- Add better error handling
- Add input validation

#### 5. Register attachment routes in main server file
Location: `server/src/index.js`

Add:
```javascript
import attachmentRoutes from './routes/attachments.js';
app.use('/api/attachments', attachmentRoutes);
```

#### 6. Install multer dependency
```bash
npm install multer
npm install -D @types/multer
```

#### 7. Create `.gitignore` entry for uploads
Add to `.gitignore`:
```
server/uploads/
```

#### 8. Create migration for new schema
```bash
cd server
npx prisma migrate dev --name add_attachments
```

---

## Implementation Checklist

### Phase 1: Backend Setup ⏳
- [ ] Update server index.js to register attachment routes
- [ ] Install multer package
- [ ] Create .gitignore entry for uploads directory
- [ ] Run Prisma migration for DocumentAttachment model
- [ ] Test attachment endpoints with Postman

### Phase 2: Frontend - Invoices ⏳
- [ ] Update TransactionsDashboard.tsx with invoice CRUD state
- [ ] Add import for InvoiceModal
- [ ] Add Create Invoice button and modal integration
- [ ] Update InvoicesTable to show Edit/Delete buttons
- [ ] Implement edit handler
- [ ] Implement delete handler
- [ ] Test invoice CRUD operations

### Phase 3: Frontend - Bills ⏳
- [ ] Add import for BillModal
- [ ] Add Create Bill button and modal integration
- [ ] Update BillsTable to show Edit/Delete buttons
- [ ] Implement edit handler
- [ ] Implement delete handler
- [ ] Test bill CRUD operations

### Phase 4: Payments Enhancement ⏳
- [ ] Update ARPayments table with delete functionality
- [ ] Update APPayments table with delete functionality
- [ ] Add validation to prevent deleting payments for PAID invoices
- [ ] Test payment deletion

### Phase 5: Testing & Validation ⏳
- [ ] Test all Create operations
- [ ] Test all Edit operations
- [ ] Test all Delete operations
- [ ] Test attachment upload
- [ ] Test attachment download
- [ ] Test attachment deletion
- [ ] Verify data persistence
- [ ] Test error scenarios
- [ ] Test user feedback (toasts)

---

## Code Snippets for Quick Implementation

### Add these imports to TransactionsDashboard.tsx
```typescript
import InvoiceModal from '../../components/financials/InvoiceModal';
import BillModal from '../../components/financials/BillModal';
import { arInvoicesService } from '../../services/arService';
import { apBillsService } from '../../services/apService';
```

### Add state management
```typescript
const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
const [billModalOpen, setBillModalOpen] = useState(false);
const [editingInvoice, setEditingInvoice] = useState<any>(null);
const [editingBill, setEditingBill] = useState<any>(null);
```

### Add handlers
```typescript
const handleOpenInvoiceModal = (invoice?: any) => {
  if (invoice) {
    setEditingInvoice(invoice);
  } else {
    setEditingInvoice(null);
  }
  setInvoiceModalOpen(true);
};

const handleCloseInvoiceModal = () => {
  setEditingInvoice(null);
  setInvoiceModalOpen(false);
};

const handleInvoiceSaved = () => {
  setEditingInvoice(null);
  setInvoiceModalOpen(false);
  loadAllData();
};

const handleDeleteInvoice = async (id: string) => {
  if (!window.confirm('Are you sure you want to delete this invoice?')) return;
  try {
    await arInvoicesService.delete(id);
    toast.success('Invoice deleted successfully');
    loadAllData();
  } catch (error: any) {
    toast.error(error.response?.data?.message || 'Failed to delete invoice');
  }
};
```

### Add modals to render
```typescript
<InvoiceModal
  isOpen={invoiceModalOpen}
  isEditing={editingInvoice !== null}
  invoice={editingInvoice}
  onClose={handleCloseInvoiceModal}
  onSave={handleInvoiceSaved}
/>

<BillModal
  isOpen={billModalOpen}
  isEditing={editingBill !== null}
  bill={editingBill}
  onClose={handleCloseBillModal}
  onSave={handleBillSaved}
/>
```

### Update InvoicesTable component
```typescript
function InvoicesTable({ invoices, onLoadData, onEdit, onDelete }: any) {
  return (
    <div className="space-y-4">
      <button
        onClick={() => onEdit(null)}
        className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
      >
        <Plus className="w-4 h-4" />
        Add Invoice
      </button>
      
      <div className="bg-white rounded-lg border border-gray-200 overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-100 border-b border-gray-200">
            <tr>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Invoice #</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Customer</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Invoice Date</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Due Date</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Total (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Paid (₹)</th>
              <th className="p-3 text-right text-sm font-semibold text-gray-900">Due (₹)</th>
              <th className="p-3 text-left text-sm font-semibold text-gray-900">Status</th>
              <th className="p-3 text-center text-sm font-semibold text-gray-900">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {invoices && invoices.length > 0 ? invoices.map((invoice: any) => (
              <tr key={invoice.sales_invoice_id} className="hover:bg-gray-50 transition-colors">
                <td className="p-3 font-mono text-sm text-gray-900">{invoice.invoice_number}</td>
                <td className="p-3 text-sm text-gray-900">{invoice.customer_name}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(invoice.invoice_date).toLocaleDateString()}</td>
                <td className="p-3 text-sm text-gray-900">{new Date(invoice.due_date).toLocaleDateString()}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{invoice.total_amount.toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(invoice.amount_paid || 0).toLocaleString('en-IN')}</td>
                <td className="p-3 text-right text-sm text-gray-900 font-medium">{(invoice.amount_due || 0).toLocaleString('en-IN')}</td>
                <td className="p-3">
                  <Badge variant={getStatusColor(invoice.payment_status)} className="text-xs">
                    {invoice.payment_status}
                  </Badge>
                </td>
                <td className="p-3 text-center space-x-2">
                  <button
                    onClick={() => onEdit(invoice)}
                    className="text-blue-600 hover:text-blue-700 text-sm"
                    title="Edit"
                  >
                    <Edit2 className="w-4 h-4 inline" />
                  </button>
                  <button
                    onClick={() => onDelete(invoice.sales_invoice_id)}
                    className="text-red-600 hover:text-red-700 text-sm"
                    title="Delete"
                  >
                    <Trash2 className="w-4 h-4 inline" />
                  </button>
                </td>
              </tr>
            )) : (
              <tr>
                <td colSpan={9} className="p-8 text-center text-gray-500">No invoices found</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
```

---

## Testing Scenarios

### Invoice CRUD
1. **Create**: Fill form → Save → Verify in table
2. **Read**: Load and display all invoices
3. **Update**: Edit existing → Change values → Save → Verify
4. **Delete**: Delete existing → Confirm → Verify removed

### Attachments
1. **Upload**: Add file → Upload → Verify appears
2. **Download**: Click download → File downloads
3. **Delete**: Delete file → Confirm → Verify removed

### Validations
1. Required fields cannot be empty
2. Amounts must be positive
3. Due date must be after invoice date
4. File size limited to 10MB
5. Only allowed file types accepted

---

## References

- Multer documentation: https://github.com/expressjs/multer
- Prisma relations: https://www.prisma.io/docs/concepts/relations
- React forms: https://react.dev/reference/react-dom/components/input
