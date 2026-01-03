# D4 Manufacturing Platform - Biotech ERP System

A comprehensive manufacturing and enterprise resource planning (ERP) platform designed specifically for biotech companies. Built with modern technologies to handle complex manufacturing workflows, inventory management, quality control, and financial operations.

## 🌟 Key Features

### Manufacturing Management
- **Production Planning & Scheduling** - Gantt charts, job scheduling, batch management
- **Bill of Materials (BOM)** - Multi-level BOMs with change management
- **Production Orders** - Complex multi-product orders with real-time tracking
- **Equipment Management** - Track equipment, maintenance schedules, and capacity
- **Job Scheduling** - Advanced scheduling with resource allocation

### Inventory Management
- **Stock Movements** - Track IN/OUT/SCHEDULED inventory transactions
- **Item Master** - Comprehensive raw materials and finished goods catalog
- **Inventory Dashboard** - Real-time KPIs (total items, values, low stock alerts)
- **Warehouse Management** - Multi-location inventory tracking
- **Stock Valuation** - Multiple valuation methods support

### Quality Control & Assurance
- **QC Materials Management** - Material testing and validation
- **Quality Metrics** - Track quality indicators and trends
- **Risk Management** - Risk identification and control systems
- **CAPA Management** - Corrective and preventive action tracking
- **SOP Management** - Standard Operating Procedures documentation
- **Batch Release** - Quality approval workflow for production batches

### Financial Management
- **General Ledger** - Complete GL accounting with multi-currency support
- **Accounts Payable** - Supplier invoice and payment management
- **Accounts Receivable** - Customer invoicing and collections
- **Manufacturing Finance** - Production costing and overhead allocation
- **Financial Reports** - Comprehensive reporting suite (P&L, Balance Sheet, etc.)
- **Transaction Management** - COGS tracking and journal entries

### Procurement & Supplier Management
- **RFQ Management** - Request for quote creation and tracking
- **Supplier Management** - Supplier profiles and performance metrics
- **Purchase Orders** - PO creation and delivery tracking
- **Procurement Analytics** - Supplier performance and spend analysis

### CRM & Sales
- **Leads & Opportunities** - Pipeline management
- **Customer Management** - Customer database and interactions
- **Social Media Marketing** - Campaign tracking and content management

### HR & Administration
- **Employee Management** - Payroll, attendance, performance tracking
- **Training Development** - Employee training and certification records
- **Payroll Management** - Automated salary and benefits processing
- **Attendance Tracking** - Real-time attendance management

### Advanced Features
- **AI Integration** - Intelligent insights and recommendations
- **Analytics & Reporting** - Comprehensive analytics across all modules
- **User Management** - Role-based access control (RBAC)
- **Email Integration** - Automated notifications and communications
- **File Management** - Document upload and management
- **Audit Trail** - Complete system activity logging

## 🏗️ Technology Stack

### Frontend
- **React 18** - Modern UI framework
- **TypeScript** - Type-safe development
- **Vite** - Fast development server and build tool
- **Tailwind CSS** - Utility-first styling
- **Lucide Icons** - Beautiful icon library
- **React Router** - Client-side routing
- **Axios** - HTTP client
- **React Hot Toast** - Toast notifications

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Prisma ORM** - Database abstraction
- **MySQL** - Relational database
- **JWT** - Authentication
- **Multer** - File upload handling
- **Nodemailer** - Email notifications

## 📋 Project Structure

```
aagyabiotechs-main/
├── client/                          # Frontend (React + TypeScript)
│   ├── src/
│   │   ├── components/              # Reusable React components
│   │   │   ├── stock/              # Inventory components
│   │   │   ├── production/         # Production components
│   │   │   ├── qc/                 # Quality control components
│   │   │   ├── financials/         # Finance components
│   │   │   ├── layout/             # Layout components
│   │   │   └── ...
│   │   ├── pages/                  # Full-page components
│   │   ├── services/               # API service layer
│   │   ├── contexts/               # React contexts
│   │   ├── utils/                  # Utility functions
│   │   └── App.tsx                 # Main app component
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
│
├── server/                          # Backend (Node.js + Express)
│   ├── src/
│   │   ├── routes/                 # API endpoints
│   │   │   ├── stock.js           # Stock/Inventory API
│   │   │   ├── production.js      # Production API
│   │   │   ├── qc.js              # QC API
│   │   │   ├── finance.js         # Finance API
│   │   │   ├── auth.js            # Authentication API
│   │   │   └── ...
│   │   ├── middleware/             # Express middleware
│   │   ├── utils/                  # Utility functions
│   │   ├── server.js              # Express server setup
│   │   └── index.js               # Entry point
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   ├── migrations/            # Database migrations
│   │   └── seed.js                # Database seeding
│   ├── package.json
│   └── .env.example               # Environment variables template

└── README.md                        # This file
```

## 🚀 Getting Started

### Prerequisites
- Node.js 18+ (LTS recommended)
- npm or yarn
- MySQL 8.0+
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/rushabh1609rs/d4-biotech-manufacturing-platform.git
   cd d4-biotech-manufacturing-platform
   ```

2. **Setup Backend**
   ```bash
   cd server
   npm install
   cp .env.example .env
   # Edit .env with your database credentials
   npx prisma migrate dev
   npm start
   ```

3. **Setup Frontend**
   ```bash
   cd client
   npm install
   npm run dev
   ```

4. **Access the Application**
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:5000/api

### Default Login Credentials
- **Email**: admin@aagyabiotech.com
- **Password**: Admin@123

## 📚 API Documentation

### Authentication
- **POST** `/api/auth/login` - User login
- **POST** `/api/auth/logout` - User logout
- **GET** `/api/profile` - Get current user profile

### Inventory Management
- **GET** `/api/stock/movements` - List stock movements
- **POST** `/api/stock/movement` - Create stock movement
- **GET** `/api/stock/overview` - Stock metrics
- **GET** `/api/suppliers/raw-materials` - List raw materials

### Production
- **GET** `/api/production/orders` - List production orders
- **POST** `/api/production/order` - Create production order
- **GET** `/api/production/schedules` - List schedules

### Quality Control
- **GET** `/api/qc/materials` - List QC materials
- **POST** `/api/qc/test` - Create QC test

### Finance
- **GET** `/api/finance/journals` - Journal entries
- **POST** `/api/finance/journal` - Create journal entry
- **GET** `/api/finance/reports` - Financial reports

## 🔐 Security Features

- JWT-based authentication
- Password encryption with bcrypt
- Role-based access control (RBAC)
- Request validation
- SQL injection prevention via Prisma ORM
- CORS configuration
- Rate limiting (ready for implementation)
- Audit logging for critical operations

## 📊 Database Schema

Key tables include:
- **users** - User accounts and authentication
- **stock** - Current inventory levels
- **stockmovement** - Inventory transaction history
- **productionorder** - Production orders
- **bom** - Bill of materials
- **supplier** - Supplier information
- **gljournal** - General ledger entries
- **qcmaterial** - QC material tests
- And many more...

## 🛠️ Development

### Running Tests
```bash
cd server
npm test
```

### Building for Production
```bash
# Frontend
cd client
npm run build

# Backend
cd server
npm run build
```

### Database Migrations
```bash
# Create new migration
npx prisma migrate dev --name migration_name

# Apply migrations
npx prisma migrate deploy
```

## 📈 Performance Considerations

- Database indexing on frequently queried fields
- API response pagination
- Frontend component code-splitting
- Database connection pooling
- Caching strategies for read-heavy operations

## 🐛 Troubleshooting

### Server won't start
- Check if port 5000 is available
- Verify database connection string in .env
- Check database credentials

### Frontend build errors
- Clear node_modules and reinstall: `rm -rf node_modules && npm install`
- Clear build cache: `npm run build -- --reset-cache`

### Database connection issues
- Verify MySQL is running
- Check .env database credentials
- Ensure database exists and is accessible

## 🤝 Contributing

1. Create a feature branch: `git checkout -b feature/amazing-feature`
2. Commit changes: `git commit -m 'Add amazing feature'`
3. Push to branch: `git push origin feature/amazing-feature`
4. Open a Pull Request

## 📝 License

This project is proprietary software. All rights reserved.

## 👥 Team

- **Product Owner**: Rushabh
- **Developers**: Full stack team
- **QA**: Quality assurance team

## 📞 Support & Contact

For issues, feature requests, or questions:
- Email: rushabh1609rs@gmail.com
- GitHub Issues: [Project Issues](https://github.com/rushabh1609rs/d4-biotech-manufacturing-platform/issues)

## 🎯 Roadmap

### Q1 2026
- [ ] Mobile app development
- [ ] Advanced analytics dashboard
- [ ] Machine learning predictions

### Q2 2026
- [ ] Multi-language support
- [ ] Advanced reporting
- [ ] API rate limiting

### Q3 2026
- [ ] Blockchain integration for supply chain
- [ ] IoT device integration
- [ ] Advanced security features

## 🔄 Version History

- **v1.0.0** (Jan 2026) - Initial release with core modules
  - Manufacturing management
  - Inventory control
  - Quality assurance
  - Financial operations
  - HR management
  - CRM functionality

## 📦 Dependencies

### Frontend Key Dependencies
- react: ^18.2.0
- typescript: ^5.0.0
- vite: ^5.0.0
- tailwindcss: ^3.3.0
- axios: ^1.6.0

### Backend Key Dependencies
- express: ^4.18.0
- prisma: ^5.0.0
- jsonwebtoken: ^9.0.0
- bcryptjs: ^2.4.0
- multer: ^1.4.5-lts.1

---

**Made with ❤️ for biotech manufacturing excellence**
