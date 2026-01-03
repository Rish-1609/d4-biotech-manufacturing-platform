# Transactions CRUD & Attachments - Complete Implementation Plan

## 📋 Current State Analysis

### What Exists
1. **Backend API** (Node.js + Express):
   - `server/src/routes/accountsReceivable.js` - AR transactions (partial CRUD)
   - `server/src/routes/accountsPayable.js` - AP transactions (partial CRUD)
   - Database models in Prisma for SalesInvoice, PurchaseBill, ARPayment, APPayment

2. **Frontend** (React + TypeScript):
   - `client/src/pages/financials/TransactionsDashboard.tsx` - View-only read operations
   - Tables for invoices, bills, payments, aging reports
   - No edit/delete/add buttons - READ ONLY

3. **Current Limitations**:
   - ❌ No Create buttons for transactions
   - ❌ No Edit functionality 
   - ❌ No Delete functionality
   - ❌ No attachment support in database or UI
   - ❌ No attachment upload endpoint
   - ✅ CRUD endpoints exist but not exposed in UI

### API Endpoints Available
- **AR**:
  - `GET /ar/invoices` - List invoices ✅
  - `GET /ar/invoices/:id` - Get single invoice ✅
  - `POST /ar/invoices` - Create (not used in UI)
  - `PUT /ar/invoices/:id` - Update (not used in UI)
  - `DELETE /ar/invoices/:id` - Delete (not used in UI)
  - `POST /ar/payments` - Create payments ✅
  - `GET /ar/payments` - List payments ✅

- **AP**:
  - `GET /ap/bills` - List bills ✅
  - `GET /ap/bills/:id` - Get single bill ✅
  - `POST /ap/bills` - Create (not used in UI)
  - `PUT /ap/bills/:id` - Update (not used in UI)
  - `DELETE /ap/bills/:id` - Delete (not used in UI)
  - `POST /ap/payments` - Create payments ✅
  - `GET /ap/payments` - List payments ✅

---

## 🎯 Implementation Strategy

### Phase 1: Database Enhancement
**Goal**: Add attachment support to database

#### New Model: DocumentAttachment
```prisma
model DocumentAttachment {
  attachment_id        String    @id @default(cuid())
  document_type        String    // "SALES_INVOICE", "PURCHASE_BILL", "PAYMENT"
  document_id          String    // sales_invoice_id, purchase_bill_id, or payment_id
  
  file_name            String
  file_size            Int       // in bytes
  file_type            String    // MIME type
  file_path            String    // stored file path or S3 URL
  
  uploaded_by          String?
  uploaded_at          DateTime  @default(now())
  created_at           DateTime  @default(now())
  updated_at           DateTime  @updatedAt
  
  @@index([document_type, document_id])
  @@map("document_attachments")
}
```

#### Updates to Existing Models
- **SalesInvoice**: Add `attachments` relation
- **PurchaseBill**: Add `attachments` relation
- **ARPayment**: Add `attachments` relation
- **APPayment**: Add `attachments` relation

### Phase 2: Backend Enhancement
**Goal**: Add attachment endpoints and enhance transaction endpoints

#### New Routes (attachments.js)
- `POST /attachments/upload` - Upload file
- `GET /attachments/:documentType/:documentId` - List attachments
- `DELETE /attachments/:attachmentId` - Delete attachment
- `GET /attachments/download/:attachmentId` - Download file

#### Enhanced Routes
- Update existing endpoints to return attachments
- Add validation and error handling
- Add file size limits and type validation

### Phase 3: Frontend Enhancement
**Goal**: Add CRUD UI to TransactionsDashboard

#### UI Components
1. **Modal Forms** for Create/Edit:
   - Invoice/Bill form with fields
   - Payment form with fields
   - Attachment uploader component

2. **Action Buttons**:
   - Edit (pencil icon) - opens edit modal
   - Delete (trash icon) - with confirmation
   - View/Download (eye icon) - opens detail view
   - Add (+ button) - opens create modal

3. **Attachment Section**:
   - Display uploaded attachments
   - Upload button
   - Download/delete buttons for each attachment

#### Service Layer
- Add methods to handle CRUD operations
- Add file upload methods
- Error handling and validation

---

## 📁 Files to Create/Modify

### Database (Prisma)
- [x] Add DocumentAttachment model
- [x] Update relations in existing models
- [ ] Create and run migration

### Backend Files to Modify
1. `server/src/routes/attachments.js` - **NEW**
2. `server/src/routes/accountsReceivable.js` - **ENHANCE**
3. `server/src/routes/accountsPayable.js` - **ENHANCE**
4. `server/src/middleware/fileUpload.js` - **NEW** (multer config)
5. `server/src/config/storage.js` - **NEW** (file storage config)

### Frontend Files to Modify
1. `client/src/pages/financials/TransactionsDashboard.tsx` - **MAJOR REFACTOR**
2. `client/src/services/arService.ts` - **NEW**
3. `client/src/services/apService.ts` - **NEW**
4. `client/src/components/financials/InvoiceModal.tsx` - **NEW**
5. `client/src/components/financials/BillModal.tsx` - **NEW**
6. `client/src/components/financials/AttachmentUploader.tsx` - **NEW**
7. `client/src/components/financials/TransactionDetailModal.tsx` - **NEW**

---

## 🔧 Implementation Details

### Backend Attachment Handling
1. **Storage Options**:
   - Local file system: `server/uploads/`
   - Cloud: AWS S3, Azure Blob, etc.

2. **File Validation**:
   - Max file size: 10MB
   - Allowed types: PDF, DOC, DOCX, XLS, XLSX, JPG, PNG, GIF
   - Virus scanning (optional)

3. **Endpoints**:
```javascript
POST /attachments/upload
- Body: FormData with file + document_type + document_id
- Returns: { attachment_id, file_name, file_path, file_size }

GET /attachments/:documentType/:documentId
- Returns: [{ attachment_id, file_name, file_path, file_size, uploaded_at }]

DELETE /attachments/:attachmentId
- Returns: { success: true, message: 'Deleted' }

GET /attachments/download/:attachmentId
- Returns: File download
```

### Frontend CRUD Flow

#### Create Invoice/Bill
1. User clicks "Add" button
2. Modal opens with blank form
3. User fills form (invoice number, customer, amount, dates, etc.)
4. User can optionally add attachments
5. Click "Save"
6. POST to API
7. Show success toast
8. Refresh table
9. Close modal

#### Edit Invoice/Bill
1. User clicks Edit icon on row
2. Modal opens with pre-filled data
3. User modifies fields
4. User can add/remove attachments
5. Click "Save"
6. PUT to API
7. Show success toast
8. Refresh table
9. Close modal

#### Delete Invoice/Bill
1. User clicks Delete icon
2. Confirmation dialog appears
3. User confirms
4. DELETE to API
5. Show success toast
6. Refresh table

#### View Attachments
1. In detail view or modal, show attachment section
2. Display list of uploaded files
3. Buttons to:
   - Download file
   - Delete file
   - Upload new file

---

## 🛠️ Technical Stack

### Backend
- **Framework**: Express.js
- **File Upload**: Multer 1.4.5
- **Storage**: Local filesystem (expandable to S3/Azure)
- **Validation**: Custom middleware
- **Database**: Prisma ORM

### Frontend  
- **Framework**: React + TypeScript
- **UI**: Tailwind CSS
- **State**: React useState/useContext
- **HTTP**: Axios (api service)
- **Icons**: lucide-react
- **Notifications**: react-hot-toast

---

## 📊 Feature Checklist

### CRUD Operations
- [ ] Create Sales Invoice
- [ ] Edit Sales Invoice
- [ ] Delete Sales Invoice
- [ ] Create Purchase Bill
- [ ] Edit Purchase Bill
- [ ] Delete Purchase Bill
- [ ] Create AR Payment
- [ ] Edit AR Payment
- [ ] Delete AR Payment
- [ ] Create AP Payment
- [ ] Edit AP Payment
- [ ] Delete AP Payment

### Attachments
- [ ] Upload attachment to invoice
- [ ] Upload attachment to bill
- [ ] Upload attachment to payment
- [ ] Download attachment
- [ ] Delete attachment
- [ ] Display attachment list
- [ ] File validation (type, size)

### UI/UX
- [ ] Modal forms for all entities
- [ ] Edit buttons on all tables
- [ ] Delete buttons with confirmation
- [ ] Create buttons on all tabs
- [ ] Attachment section in modals
- [ ] File upload UI
- [ ] Loading states
- [ ] Error messages
- [ ] Success notifications

---

## ⚠️ Important Considerations

1. **Data Validation**:
   - Server-side validation required
   - Amount validations (positive numbers)
   - Date validations (due_date > invoice_date)
   - Required field checks

2. **Business Logic**:
   - Payment amount cannot exceed invoice/bill amount
   - Cannot delete invoices/bills with payments
   - Update payment status when payments recorded
   - Maintain audit trail (created_by, updated_at)

3. **Security**:
   - Authenticate all requests
   - Validate file types server-side
   - Sanitize file names
   - Implement file size limits
   - Add CSRF protection

4. **Performance**:
   - Pagination for large datasets
   - Lazy load attachments
   - Optimize file uploads

---

## 📝 Migration Steps

1. **Create Prisma Migration**:
   - Add DocumentAttachment model
   - Add relations to existing models
   - Run migration: `npx prisma migrate dev --name add_attachments`

2. **Deploy Backend**:
   - Add attachment routes
   - Add file upload middleware
   - Test all endpoints

3. **Deploy Frontend**:
   - Add new services
   - Create components
   - Refactor TransactionsDashboard
   - Test UI/UX

4. **Testing**:
   - Unit tests for backend
   - Integration tests for CRUD
   - UI testing for forms
   - File upload testing

---

## 🚀 Success Criteria

✅ Users can create, edit, delete transactions
✅ Users can upload attachments to transactions
✅ Users can download/delete attachments
✅ All changes persist in database
✅ UI is intuitive and responsive
✅ Error handling is comprehensive
✅ Performance is acceptable
