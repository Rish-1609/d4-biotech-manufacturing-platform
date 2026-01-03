# D4 Agentic Workspace - Supplier Management System

A comprehensive full-stack supplier management system built with modern technologies, featuring AI-powered analytics and robust validation logic.

## 🚀 Project Overview

The D4 Agentic Workspace Supplier Management System is a production-ready application that enables businesses to efficiently manage their supplier relationships, track performance metrics, and maintain data quality through comprehensive validation and business logic.

### Key Features

- **Comprehensive Supplier Management**: Add, edit, and manage supplier information with robust validation
- **Performance Tracking**: Monitor supplier ratings, on-time delivery, and quality scores
- **Status Management**: Control supplier access with ACTIVE/BLOCKED/PENDING statuses
- **Advanced Search & Filtering**: Find suppliers by name, category, status with real-time search
- **Data Validation**: Multi-layer validation (frontend + backend) ensuring data integrity
- **Business Logic Protection**: Prevent unauthorized modification of performance metrics
- **Guest Mode**: Try the system without registration
- **Responsive Design**: Works seamlessly across all devices
- **Real-time Updates**: Live data synchronization between frontend and backend

## 🛠️ Technology Stack

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework with comprehensive middleware
- **Prisma** - Type-safe ORM with advanced query capabilities
- **NeonDB** - Serverless PostgreSQL database
- **JWT** - Secure authentication with role-based access
- **bcrypt** - Password hashing and security
- **express-validator** - Comprehensive input validation
- **helmet** - Security middleware
- **express-rate-limit** - API rate limiting

### Frontend
- **React 18** - Modern UI library with hooks
- **TypeScript** - Type safety and better development experience
- **Tailwind CSS** - Utility-first styling framework
- **Axios** - HTTP client with interceptors
- **React Router** - Client-side routing
- **React Hot Toast** - User-friendly notifications
- **Lucide React** - Beautiful icon library

### Database
- **PostgreSQL** (via NeonDB) - Robust relational database
- **Prisma Schema** - Type-safe database modeling
- **Migrations** - Version-controlled database changes

## 📦 Project Structure

```
├── server/                 # Backend application
│   ├── src/
│   │   ├── controllers/    # Request handlers (future expansion)
│   │   ├── middleware/     # Authentication, validation, business logic
│   │   ├── routes/         # API endpoint definitions
│   │   ├── seed.js         # Database seeding script
│   │   └── server.js       # Main server configuration
│   ├── prisma/
│   │   └── schema.prisma   # Database schema definition
│   ├── .env.example        # Environment variables template
│   └── package.json        # Backend dependencies
├── client/                 # Frontend application
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   │   ├── auth/       # Authentication components
│   │   │   ├── layout/     # Layout components (sidebar, dashboard)
│   │   │   ├── suppliers/  # Supplier-specific components
│   │   │   └── ui/         # Base UI components (buttons, inputs, etc.)
│   │   ├── contexts/       # React context providers
│   │   ├── pages/          # Page components
│   │   ├── services/       # API service layers
│   │   ├── utils/          # Utility functions
│   │   └── assets/         # Static assets (images, SVGs)
│   ├── .env.example        # Frontend environment template
│   └── package.json        # Frontend dependencies
└── README.md              # This file
```

## 🔧 Installation & Setup

### Prerequisites

- **Node.js** (v18 or higher)
- **npm** or **yarn**
- **NeonDB Account** (free tier available)

### 1. Clone the Repository

```bash
git clone <repository-url>
cd d4-supplier-management
```

### 2. Database Setup (NeonDB)

1. **Create NeonDB Account**
   - Visit [neon.tech](https://neon.tech)
   - Sign up for a free account
   - Create a new project

2. **Get Database URL**
   - Navigate to your project dashboard
   - Copy the connection string from the "Connection Details" section
   - It should look like: `postgresql://username:password@host/database?sslmode=require`

### 3. Backend Setup

```bash
cd server
npm install
```

**Create Environment File:**
```bash
cp .env.example .env
```

**Configure `.env` file:**
```env
# Database
DATABASE_URL="postgresql://username:password@host/database?sslmode=require"

# JWT Secret (generate a strong secret)
JWT_SECRET="your-super-secret-jwt-key-here-make-it-long-and-random"

# Server Configuration
PORT=5000
NODE_ENV=development
```

**Initialize Database:**
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# Seed database with sample data
npm run db:seed
```

**Start Backend Server:**
```bash
npm run dev
```

The server will start on `http://localhost:5000`

### 4. Frontend Setup

```bash
cd client
npm install
```

**Create Environment File:**
```bash
cp .env.example .env
```

**Configure `.env` file:**
```env
VITE_API_URL=http://localhost:5000/api
```

**Start Frontend Development Server:**
```bash
npm run dev
```

The client will start on `http://localhost:3000`

## 🔌 API Documentation

### Authentication Endpoints

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### Guest Login
```http
POST /api/auth/guest
```

### Supplier Management Endpoints

#### Get All Suppliers
```http
GET /api/suppliers?search=steel&category=Raw Materials&status=ACTIVE&sortBy=rating&order=desc
Authorization: Bearer <jwt_token>
```

**Query Parameters:**
- `search` - Search by supplier name, email, or contact person
- `category` - Filter by supplier category
- `status` - Filter by status (ACTIVE, BLOCKED, PENDING)
- `sortBy` - Sort field (supplierName, category, rating, etc.)
- `order` - Sort order (asc, desc)

#### Create Supplier
```http
POST /api/suppliers
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "supplierName": "Steel Corp Ltd",
  "category": "Raw Materials",
  "rating": 4.5,
  "onTimeDelivery": 95,
  "qualityScore": 98,
  "email": "contact@steelcorp.com",
  "phone": "+1-555-0101",
  "address": "123 Industrial Ave, Steel City, SC 12345",
  "contactPerson": "John Smith"
}
```

**Validation Rules:**
- `supplierName`: Required, 2-100 characters, alphanumeric + spaces & . -
- `category`: Required, must be from predefined list
- `rating`: Optional, 0.0-5.0 float
- `onTimeDelivery`: Optional, 0-100 integer
- `qualityScore`: Optional, 0-100 integer
- `email`: Optional, valid email format
- `phone`: Optional, valid phone number format

#### Update Supplier (Restricted Fields)
```http
PUT /api/suppliers/:id
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "supplierName": "Updated Steel Corp Ltd",
  "category": "Raw Materials",
  "email": "newemail@steelcorp.com",
  "phone": "+1-555-0102",
  "address": "456 New Industrial Ave",
  "contactPerson": "Jane Smith"
}
```

**Editable Fields Only:**
- `supplierName`, `category`, `email`, `phone`, `address`, `contactPerson`

**Protected Fields (Cannot Edit):**
- `rating`, `onTimeDelivery`, `qualityScore`, `totalOrders`, `totalValue`, `status`

#### Update Supplier Status
```http
PATCH /api/suppliers/:id/status
Authorization: Bearer <jwt_token>
Content-Type: application/json

{
  "status": "BLOCKED"
}
```

**Valid Status Values:**
- `ACTIVE` - Supplier is active and can receive orders
- `BLOCKED` - Supplier is blocked from receiving orders
- `PENDING` - Supplier is pending approval

#### Get Single Supplier
```http
GET /api/suppliers/:id
Authorization: Bearer <jwt_token>
```

#### Delete Supplier (Soft Delete)
```http
DELETE /api/suppliers/:id
Authorization: Bearer <jwt_token>
```

*Note: This performs a soft delete by setting status to BLOCKED*

## 🧪 Testing the API

### Using curl

1. **Register and Login:**
```bash
# Register
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123", "name": "Test User"}'

# Login (save the token from response)
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "test@example.com", "password": "password123"}'
```

2. **Supplier Operations:**
```bash
# Get all suppliers
curl -X GET http://localhost:5000/api/suppliers \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"

# Create supplier
curl -X POST http://localhost:5000/api/suppliers \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "supplierName": "Test Supplier",
    "category": "Electronics",
    "rating": 4.2,
    "onTimeDelivery": 88,
    "qualityScore": 92,
    "email": "test@supplier.com"
  }'

# Update supplier status
curl -X PATCH http://localhost:5000/api/suppliers/SUPPLIER_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"status": "BLOCKED"}'
```

### Using Postman

1. **Import Collection:**
   - Create requests for each endpoint listed above
   - Set up environment variables for `base_url` and `jwt_token`

2. **Authentication Flow:**
   - Register or login to get JWT token
   - Add token to Authorization header: `Bearer <token>`

3. **Test Validation:**
   - Try invalid data to test validation rules
   - Attempt to edit protected fields
   - Test business logic constraints

## 📊 Database Schema

### Users Table
```sql
CREATE TABLE users (
  id          TEXT PRIMARY KEY,
  email       TEXT UNIQUE NOT NULL,
  password    TEXT NOT NULL,
  name        TEXT NOT NULL,
  role        TEXT DEFAULT 'user',
  created_at  TIMESTAMP DEFAULT NOW(),
  updated_at  TIMESTAMP DEFAULT NOW()
);
```

### Suppliers Table
```sql
CREATE TABLE suppliers (
  id                TEXT PRIMARY KEY,
  supplier_name     TEXT NOT NULL,
  category          TEXT NOT NULL,
  rating            REAL DEFAULT 0,
  on_time_delivery  INTEGER DEFAULT 0,
  quality_score     INTEGER DEFAULT 0,
  total_orders      INTEGER DEFAULT 0,
  total_value       REAL DEFAULT 0,
  status            TEXT DEFAULT 'ACTIVE',
  email             TEXT,
  phone             TEXT,
  address           TEXT,
  contact_person    TEXT,
  created_at        TIMESTAMP DEFAULT NOW(),
  updated_at        TIMESTAMP DEFAULT NOW()
);
```

## 🔒 Security Features

### Authentication & Authorization
- **JWT-based authentication** with secure token generation
- **Role-based access control** (user, admin, guest)
- **Password hashing** using bcrypt with salt rounds
- **Token expiration** and refresh mechanisms

### Input Validation
- **Multi-layer validation** (frontend + backend)
- **SQL injection prevention** through Prisma ORM
- **XSS protection** through input sanitization
- **Rate limiting** to prevent abuse

### Business Logic Protection
- **Performance metrics protection** - prevents direct editing
- **Status change validation** - ensures proper workflow
- **Duplicate prevention** - checks for existing suppliers
- **Audit logging** - tracks all operations

## 🚀 Deployment

### Backend Deployment
1. **Environment Setup:**
   - Set production environment variables
   - Configure production database URL
   - Set secure JWT secret

2. **Database Migration:**
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```

3. **Build and Start:**
   ```bash
   npm run build
   npm start
   ```

### Frontend Deployment
1. **Build for Production:**
   ```bash
   npm run build
   ```

2. **Deploy to Static Hosting:**
   - Netlify, Vercel, or AWS S3
   - Configure environment variables
   - Set up proper routing for SPA

## 🔍 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   - Verify NeonDB connection string
   - Check network connectivity
   - Ensure database exists and is accessible

2. **CORS Errors**
   - Verify frontend URL in backend CORS configuration
   - Check API endpoint URLs
   - Ensure proper headers are set

3. **Authentication Issues**
   - Verify JWT secret configuration
   - Check token expiration
   - Ensure proper Authorization header format

4. **Validation Errors**
   - Check input data format
   - Verify required fields are provided
   - Review validation rules in middleware

### Debug Mode

Enable debug logging:
```bash
# Backend
NODE_ENV=development npm run dev

# Frontend
npm run dev
```

## 📈 Future Enhancements

### Planned Features
- **Real-time Notifications** - WebSocket integration for live updates
- **Advanced Analytics** - Performance dashboards and reporting
- **Bulk Operations** - Import/export suppliers via CSV
- **Document Management** - File attachments for supplier documents
- **Integration APIs** - Connect with external ERP systems
- **AI-Powered Insights** - Predictive analytics for supplier performance

### Agentic Integration (Current)
- **Nova (CRUD Agent)** - Automated data validation, creation, and management
- **Nexa (Analytics Agent)** - AI-powered analytics generation with charts and insights
- **Screen Takeover Agent** - Intelligent navigation and automated form interaction with chatbot interface
- **Ask Agent** - Conversational data queries and insights
- **Future Agents** - RFQ management, procurement automation, quality control

### Screen Takeover Agent Features
The Screen Takeover Agent is an intelligent chatbot that can:
- **Navigate Automatically**: "Go to suppliers page", "Open inventory", "Navigate to dashboard"
- **Module Control**: Automatically opens add/delete modals and forms
- **Smart Interaction**: Understands natural language commands
- **Screen Control**: Takes control of the interface to perform complex tasks
- **Form Automation**: Automatically fills forms and submits data
- **Multi-step Workflows**: Handles complex workflows across multiple pages

Example commands:
- "Add a new supplier" - Navigates to suppliers page and opens add modal
- "Delete a supplier" - Navigates to suppliers and shows delete options
- "Go to inventory" - Automatically navigates to inventory page
- "Open dashboard" - Navigates to main dashboard

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests for new functionality
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🆘 Support

For support and questions:
- Create an issue in the repository
- Check the troubleshooting section
- Review the API documentation

---

**Built with ❤️ using modern web technologies for the D4 Agentic Workspace ecosystem.**



