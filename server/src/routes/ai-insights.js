import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import { GoogleGenerativeAI } from '@google/generative-ai';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Initialize AI with better error handling
let aiEnabled = true;
let genAI;
let model;

try {
  if (!process.env.GEMINI_API_KEY) {
    // Only show AI warning in production or if explicitly requested
    if (process.env.NODE_ENV === 'production' || process.env.SHOW_AI_WARNINGS === 'true') {
      console.warn('⚠️ GEMINI_API_KEY not set - AI features disabled');
    }
    aiEnabled = false;
  } else {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({
      model: 'gemini-1.5-flash',
      temperature: 0.3,
      maxOutputTokens: 256
    });
    console.log('AI service initialized successfully');
  }
} catch (error) {
  console.error('AI initialization failed:', error.message);
  aiEnabled = false;
}

// POST /api/ai-insights/ask - AI-powered Q&A
router.post('/ask', authenticateToken, async (req, res) => {
  try {
    const { query } = req.body;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Invalid request',
        message: 'A valid query string is required'
      });
    }

    // Get relevant context from database
    const context = await buildDatabaseContext(query);
    
    if (!aiEnabled) {
      const fallbackAnswer = generateIntelligentFallback(query, context);
      return res.json({
        success: true,
        data: {
          query,
          answer: fallbackAnswer,
          context_used: true,
          ai_service: false,
          fallback: true
        }
      });
    }

    try {
      const prompt = buildAIPrompt(query, context);
      const result = await model.generateContent(prompt);
      const response = await result.response;
      const answer = response.text();

      return res.json({
        success: true,
        data: {
          query,
          answer,
          context_used: true,
          ai_service: true
        }
      });
    } catch (aiError) {
      console.error('AI query failed:', aiError.message);
      
      const fallbackAnswer = generateIntelligentFallback(query, context);
      return res.json({
        success: true,
        data: {
          query,
          answer: fallbackAnswer,
          context_used: true,
          ai_service: false,
          fallback: true
        }
      });
    }

  } catch (error) {
    console.error('AI ask error:', error.message);
    return res.status(500).json({
      success: false,
      error: 'Failed to process query',
      message: error.message
    });
  }
});

// POST /api/ai-insights/suggestions - Get AI suggestions for optimization
router.post('/suggestions', authenticateToken, async (req, res) => {
  try {
    const { category = 'general' } = req.body;
    
    const validCategories = ['inventory', 'suppliers', 'procurement', 'production', 'general'];
    if (!validCategories.includes(category)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid category',
        message: `Category must be one of: ${validCategories.join(', ')}`
      });
    }

    const suggestions = await generateSuggestions(category);

    res.json({
      success: true,
      data: {
        category,
        suggestions,
        ai_service: aiEnabled
      }
    });

  } catch (error) {
    console.error('AI suggestions error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to generate suggestions',
      message: error.message
    });
  }
});

// POST /api/ai-insights/predict - Predictive analytics
router.post('/predict', authenticateToken, async (req, res) => {
  try {
    const { type, parameters = {} } = req.body;
    
    const validTypes = ['demand_forecast', 'stock_reorder', 'supplier_risk'];
    if (!validTypes.includes(type)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid prediction type',
        message: `Type must be one of: ${validTypes.join(', ')}`
      });
    }

    const prediction = await generatePrediction(type, parameters);

    res.json({
      success: true,
      data: {
        type,
        prediction,
        ai_service: aiEnabled
      }
    });

  } catch (error) {
    console.error('AI prediction error:', error.message);
    res.status(500).json({
      success: false,
      error: 'Failed to generate prediction',
      message: error.message
    });
  }
});

// --- ADVANCED AGENTIC CHAT SYSTEM ---
// Agent knowledge base - maps intents to required fields and database operations
const AGENT_KNOWLEDGE_BASE = {
  create_supplier: {
    table: 'supplier',
    required_fields: [
      'supplier_name', 'category', 'rating', 'on_time_delivery', 'quality_score',
      'total_orders', 'total_value', 'status', 'email', 'phone', 'address', 'contact_person'
    ],
    optional_fields: ['lead_time', 'gst_certificate', 'iso_certificate'],
    field_descriptions: {
      supplier_name: 'Company name of the supplier',
      category: 'Business category (Raw Materials, Electronics, Chemicals, etc.)',
      rating: 'Rating from 1-5 (default: 3)',
      on_time_delivery: 'On-time delivery percentage (0-100)',
      quality_score: 'Quality score percentage (0-100)',
      total_orders: 'Total number of orders (default: 0)',
      total_value: 'Total business value in dollars (default: 0)',
      status: 'Status: ACTIVE, BLOCKED, or PENDING (default: ACTIVE)',
      email: 'Primary contact email',
      phone: 'Primary contact phone',
      address: 'Business address',
      contact_person: 'Primary contact person name',
      lead_time: 'Lead time in days (optional)'
    },
    validation: {
      rating: (val) => val >= 1 && val <= 5,
      on_time_delivery: (val) => val >= 0 && val <= 100,
      quality_score: (val) => val >= 0 && val <= 100,
      email: (val) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)
    }
  },
  create_rfq: {
    table: 'rFQ',
    required_fields: ['title', 'rfq_submission_deadline', 'delivery_address'],
    optional_fields: ['job_number', 'rfq_remark', 'rfq_contact_name', 'rfq_contact_no'],
    field_descriptions: {
      title: 'RFQ title describing what you need',
      rfq_submission_deadline: 'Deadline for supplier responses (YYYY-MM-DD format)',
      delivery_address: 'Where items should be delivered',
      job_number: 'Related job number (optional)',
      rfq_remark: 'Additional remarks or requirements (optional)',
      rfq_contact_name: 'Contact person name (optional)',
      rfq_contact_no: 'Contact phone number (optional)'
    }
  },
  add_stock: {
    table: 'stock',
    required_fields: ['raw_material_id', 'location_id', 'batch_no', 'live_stock', 'uom', 'minimum_level', 'maximum_level', 'rate'],
    optional_fields: ['expiry', 'moq', 'specification', 'lead_time'],
    field_descriptions: {
      raw_material_id: 'Raw material ID from inventory',
      location_id: 'Warehouse location ID',
      batch_no: 'Unique batch number',
      live_stock: 'Current stock quantity',
      uom: 'Unit of measure (kg, pieces, etc.)',
      minimum_level: 'Minimum stock level for alerts',
      maximum_level: 'Maximum stock capacity',
      rate: 'Cost per unit',
      expiry: 'Expiry date (YYYY-MM-DD format, optional)',
      moq: 'Minimum order quantity (optional)',
      specification: 'Item specifications (optional)',
      lead_time: 'Lead time in days (optional)'
    }
  }
};

// Enhanced session state with conversation memory
const agentSessions = {};

// AI-powered intent detection and field extraction
async function detectIntentAndExtractFields(message, conversationHistory = []) {
  if (!aiEnabled) {
    return detectIntentFallback(message);
  }

  try {
    const context = conversationHistory.slice(-5).map(h => `${h.role}: ${h.content}`).join('\n');
    
    const prompt = `You are an intelligent ERP assistant. Analyze this user message and previous conversation to determine intent and extract field values.

Previous conversation:
${context}

Current message: "${message}"

Available operations: ${Object.keys(AGENT_KNOWLEDGE_BASE).join(', ')}

Respond with JSON only (no markdown formatting, no backticks):
{
  "intent": "operation_name or null",
  "extracted_fields": {"field_name": "value", ...},
  "confidence": 0.0-1.0
}

Examples:
- "add supplier ABC Corp" → {"intent": "create_supplier", "extracted_fields": {"supplier_name": "ABC Corp"}, "confidence": 0.9}
- "create rfq for steel" → {"intent": "create_rfq", "extracted_fields": {"title": "RFQ for steel"}, "confidence": 0.8}`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    let responseText = response.text().trim();
    
    // Clean up response - remove markdown formatting if present
    responseText = responseText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
    
    const aiResponse = JSON.parse(responseText);
    return aiResponse;
  } catch (error) {
    console.error('AI intent detection failed:', error);
    return detectIntentFallback(message);
  }
}

// Fallback intent detection for when AI is unavailable
function detectIntentFallback(message) {
  const messageLower = message.toLowerCase();
  
  if (/(add|create|new).*supplier/i.test(message)) {
    const extracted = {};
    
    // Extract supplier name - look for common patterns
    const supplierPatterns = [
      /(?:supplier|add|create)\s+([a-zA-Z0-9\s&.-]+?)(?:\s+with|\s*$)/i,
      /supplier_name[:\s]*([a-zA-Z0-9\s&.-]+?)(?:[,\n]|$)/i
    ];
    
    for (const pattern of supplierPatterns) {
      const match = message.match(pattern);
      if (match) {
        extracted.supplier_name = match[1].trim();
        break;
      }
    }
    
    // Extract email if present
    const emailMatch = message.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
    if (emailMatch) {
      extracted.email = emailMatch[1];
    }
    
    return {
      intent: 'create_supplier',
      extracted_fields: extracted,
      confidence: 0.8
    };
  }
  
  if (/(add|create|new).*rfq/i.test(message)) {
    const titleMatch = message.match(/rfq\s+for\s+([a-zA-Z0-9\s&.-]+)/i);
    return {
      intent: 'create_rfq',
      extracted_fields: titleMatch ? { title: `RFQ for ${titleMatch[1].trim()}` } : {},
      confidence: 0.7
    };
  }
  
  if (/(add|create|new).*stock/i.test(message)) {
    return {
      intent: 'add_stock',
      extracted_fields: {},
      confidence: 0.6
    };
  }
  
  return { intent: null, extracted_fields: {}, confidence: 0.0 };
}

// Enhanced field extraction using AI and regex patterns
async function enhanceFieldExtraction(message, knowledgeBase, existingData = {}) {
  const enhanced = { ...existingData };
  
  // Improved field extraction patterns
  const fieldPatterns = {
    supplier_name: /(?:supplier_name|supplier|name)[:\s]*([a-zA-Z0-9\s&.-]+?)(?:[,\n]|$)/i,
    email: /(?:email)[:\s]*([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/i,
    phone: /(?:phone)[:\s]*([+]?[\d\s\-\(\)]{7,})/i,
    rating: /(?:rating)[:\s]*([1-5](?:\.\d)?)/i,
    on_time_delivery: /(?:on.?time.?delivery|on_time_delivery)[:\s]*(\d{1,3})/i,
    quality_score: /(?:quality.?score|quality_score)[:\s]*(\d{1,3})/i,
    total_orders: /(?:total.?orders|total_orders)[:\s]*(\d+)/i,
    total_value: /(?:total.?value|total_value)[:\s]*(\d+(?:\.\d+)?)/i,
    status: /(?:status)[:\s]*(ACTIVE|BLOCKED|PENDING)/i,
    category: /(?:category)[:\s]*(Raw Materials|Electronics|Plastics|Chemicals|Textiles|Automotive|Construction|raw materials)/i,
    address: /(?:address)[:\s]*([^,\n]+)/i,
    contact_person: /(?:contact.?person|contact_person)[:\s]*([a-zA-Z\s]+?)(?:[,\n]|$)/i,
    title: /(?:title|rfq)[:\s]*([^,\n]+)/i,
    rfq_submission_deadline: /(?:deadline)[:\s]*(\d{4}-\d{2}-\d{2})/i,
    delivery_address: /(?:delivery.?address)[:\s]*([^,\n]+)/i
  };
  
  // Extract fields using patterns
  for (const [field, pattern] of Object.entries(fieldPatterns)) {
    if (enhanced[field]) continue; // Skip if already exists
    
    const match = message.match(pattern);
    if (match) {
      let value = match[1].trim();
      
      // Normalize specific fields
      if (field === 'category' && value.toLowerCase() === 'raw materials') {
        value = 'Raw Materials';
      }
      if (field === 'status') {
        value = value.toUpperCase();
      }
      
      enhanced[field] = value;
    }
  }
  
  return enhanced;
}

// Generate smarter prompts for missing fields
function generateFieldPrompt(missingFields, knowledgeBase) {
  if (missingFields.length === 0) return '';
  
  // Prioritize most important fields
  const priorityFields = ['supplier_name', 'email', 'phone', 'category', 'contact_person'];
  const importantMissing = missingFields.filter(f => priorityFields.includes(f));
  const otherMissing = missingFields.filter(f => !priorityFields.includes(f));
  
  if (importantMissing.length > 0) {
    if (importantMissing.length === 1) {
      const field = importantMissing[0];
      const description = knowledgeBase.field_descriptions[field];
      return `Please provide the ${field.replace(/_/g, ' ')}: ${description}`;
    }
    
    const fieldList = importantMissing.slice(0, 3).map(field => {
      const description = knowledgeBase.field_descriptions[field];
      return `• ${field.replace(/_/g, ' ')}: ${description}`;
    }).join('\n');
    
    return `I need a few more details:\n${fieldList}\n\nExample: "category: Raw Materials, phone: +1-555-0123, contact person: John Smith"`;
  }
  
  // For optional fields, provide defaults
  const defaults = {
    rating: '3',
    on_time_delivery: '0',
    quality_score: '0',
    total_orders: '0',
    total_value: '0',
    status: 'ACTIVE'
  };
  
  const fieldList = otherMissing.slice(0, 4).map(field => {
    const defaultValue = defaults[field] ? ` (default: ${defaults[field]})` : '';
    return `• ${field.replace(/_/g, ' ')}${defaultValue}`;
  }).join('\n');
  
  return `Almost done! Just need:\n${fieldList}\n\nYou can use defaults by typing "use defaults" or provide specific values.`;
}

// Execute database operation
async function executeOperation(intent, data) {
  const knowledgeBase = AGENT_KNOWLEDGE_BASE[intent];
  if (!knowledgeBase) throw new Error('Unknown operation');
  
  try {
    switch (intent) {
      case 'create_supplier':
        // Set defaults
        const supplierData = {
          supplier_name: data.supplier_name,
          category: data.category || 'Raw Materials',
          rating: parseFloat(data.rating) || 3.0,
          on_time_delivery: parseInt(data.on_time_delivery) || 0,
          quality_score: parseInt(data.quality_score) || 0,
          total_orders: parseInt(data.total_orders) || 0,
          total_value: parseFloat(data.total_value) || 0,
          status: data.status || 'ACTIVE',
          email: data.email,
          phone: data.phone,
          address: data.address,
          contact_person: data.contact_person,
          lead_time: data.lead_time ? parseFloat(data.lead_time) : null
        };
        
        const supplier = await prisma.supplier.create({ data: supplierData });
        return { success: true, result: supplier, message: `Supplier "${supplier.supplier_name}" created successfully!` };
        
      case 'create_rfq':
        const rfqData = {
          rfq_number: await generateNextRFQNumber(),
          title: data.title,
          status: 'DRAFT',
          rfq_date: new Date(),
          job_number: data.job_number || '',
          rfq_submission_deadline: new Date(data.rfq_submission_deadline),
          expected_delivery_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          delivery_address: data.delivery_address,
          rfq_remark: data.rfq_remark || null,
          rfq_contact_name: data.rfq_contact_name || null,
          rfq_contact_no: data.rfq_contact_no || null
        };
        
        const rfq = await prisma.rFQ.create({ data: rfqData });
        return { success: true, result: rfq, message: `RFQ "${rfq.rfq_number}" created successfully!` };
        
      case 'add_stock':
        const stockData = {
          raw_material_id: data.raw_material_id,
          location_id: data.location_id,
          batch_no: data.batch_no,
          live_stock: parseInt(data.live_stock),
          uom: data.uom,
          expiry: data.expiry ? new Date(data.expiry) : null,
          minimum_level: parseInt(data.minimum_level),
          maximum_level: parseInt(data.maximum_level),
          rate: parseFloat(data.rate),
          moq: data.moq ? parseInt(data.moq) : 0,
          specification: data.specification || null,
          lead_time: data.lead_time ? parseFloat(data.lead_time) : null
        };
        
        const stock = await prisma.stock.create({ data: stockData });
        return { success: true, result: stock, message: `Stock for ${data.batch_no} added successfully!` };
        
      default:
        throw new Error('Operation not implemented');
    }
  } catch (error) {
    throw new Error(`Database operation failed: ${error.message}`);
  }
}

// Helper function for RFQ number generation
async function generateNextRFQNumber() {
  const lastRFQ = await prisma.rFQ.findFirst({
    orderBy: { rfq_number: 'desc' },
    select: { rfq_number: true }
  });
  
  let nextNum = 1001;
  if (lastRFQ && lastRFQ.rfq_number && /^RFQ-\d+$/.test(lastRFQ.rfq_number)) {
    nextNum = parseInt(lastRFQ.rfq_number.split('-')[1], 10) + 1;
  }
  return `RFQ-${nextNum}`;
}

// Main agentic chat endpoint
router.post('/ai-agent/chat', authenticateToken, async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    if (!message || typeof message !== 'string') {
      return res.status(400).json({ success: false, error: 'Message required' });
    }

    // Initialize or get session
    if (!agentSessions[sessionId]) {
      agentSessions[sessionId] = {
        conversationHistory: [],
        currentIntent: null,
        collectedData: {},
        knowledgeBase: null,
        defaultsApplied: false, // Track if defaults have been applied
        missingFields: [] // Track missing fields to avoid repetitive prompts
      };
    }

    const session = agentSessions[sessionId];
    session.conversationHistory.push({ role: 'user', content: message });

    // --- Handle "use defaults" command ---
    if (message.toLowerCase().includes('use defaults')) {
      const defaults = {
        rating: 3,
        on_time_delivery: 0,
        quality_score: 0,
        total_orders: 0,
        total_value: 0,
        status: 'ACTIVE',
        address: 'Default Address'
      };

      session.collectedData = { ...session.collectedData, ...defaults };
      session.defaultsApplied = true;
    } else {
      // Detect intent and extract fields
      const detection = await detectIntentAndExtractFields(message, session.conversationHistory);
      if (detection.intent && detection.confidence > 0.5) {
        session.currentIntent = detection.intent;
        session.knowledgeBase = AGENT_KNOWLEDGE_BASE[detection.intent];
        session.collectedData = await enhanceFieldExtraction(message, session.knowledgeBase, detection.extracted_fields);
        session.defaultsApplied = false; // Reset defaults flag on new intent
      } else if (session.currentIntent) {
        session.collectedData = await enhanceFieldExtraction(message, session.knowledgeBase, session.collectedData);
      }
    }

    // --- Main agent logic ---
    if (session.currentIntent && session.knowledgeBase) {
      // Recalculate missing fields
      const missing = session.knowledgeBase.required_fields.filter(
        field => !session.collectedData[field] && session.collectedData[field] !== 0
      );

      // Avoid repetitive prompts for the same fields
      const newMissingFields = missing.filter(field => !session.missingFields.includes(field));
      session.missingFields = [...session.missingFields, ...newMissingFields];

      if (newMissingFields.length > 0) {
        const reply = generateFieldPrompt(newMissingFields, session.knowledgeBase);
        session.conversationHistory.push({ role: 'assistant', content: reply });
        return res.json({ success: true, data: { reply, session } });
      }

      // All required fields collected, execute operation
      try {
        const result = await executeOperation(session.currentIntent, session.collectedData);
        session.currentIntent = null;
        session.collectedData = {};
        session.knowledgeBase = null;
        session.defaultsApplied = false;
        session.missingFields = [];
        const reply = result.message;
        session.conversationHistory.push({ role: 'assistant', content: reply });
        return res.json({
          success: true,
          data: {
            reply,
            operation_result: result.result,
            session
          }
        });
      } catch (error) {
        const reply = `Error: ${error.message}`;
        session.conversationHistory.push({ role: 'assistant', content: reply });
        return res.json({ success: true, data: { reply, session } });
      }
    }

    // No clear intent detected
    const reply = `I can help you with:
• Creating suppliers ("add supplier ABC Corp")
• Creating RFQs ("create rfq for steel parts")  
• Adding stock ("add stock for raw materials")

What would you like to do?`;
    session.conversationHistory.push({ role: 'assistant', content: reply });
    return res.json({ success: true, data: { reply, session } });

  } catch (error) {
    console.error('Agent chat error:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Agent error', 
      message: error.message 
    });
  }
});

// POST /api/ai-insights/crud-agent - CRUD operations via Gemini
router.post('/crud-agent', authenticateToken, async (req, res) => {
  try {
    const { action, entity, data, query } = req.body;
    
    if (!action || !entity) {
      return res.status(400).json({
        success: false,
        error: 'Action and entity are required'
      });
    }

    // Validate supported operations
    const validActions = ['create', 'read', 'update', 'delete'];
    const validEntities = ['supplier', 'customer']; // <-- Add customer

    if (!validActions.includes(action) || !validEntities.includes(entity)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid action or entity'
      });
    }

    let result;
    
    switch (entity) {
      case 'supplier':
        result = await handleSupplierCrud(action, data, query);
        break;
      case 'customer':
        result = await handleCustomerCrud(action, data, query); // <-- Add customer handler
        break;
      default:
        throw new Error('Entity not supported');
    }

    // If AI is available, enhance the response with Gemini insights
    if (aiEnabled && result.success) {
      try {
        const prompt = `Operation completed: ${action} ${entity}. 
        Result: ${JSON.stringify(result.data)}
        
        Provide a brief, friendly confirmation message (max 50 words) about this ${action} operation.`;
        
        const aiResult = await model.generateContent(prompt);
        const response = await aiResult.response;
        result.aiMessage = response.text();
      } catch (aiError) {
        console.error('AI enhancement failed:', aiError);
        result.aiMessage = `${action} operation completed successfully.`;
      }
    } else {
      result.aiMessage = `${action} operation completed successfully.`;
    }

    res.json(result);

  } catch (error) {
    console.error('CRUD agent error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process CRUD operation',
      message: error.message
    });
  }
});

// Helper function for supplier CRUD operations
async function handleSupplierCrud(action, data, query) {
  switch (action) {
    case 'create':
      // Validate required fields
      if (!data.supplier_name) {
        throw new Error('Supplier name is required');
      }
      
      const supplierData = {
        supplier_name: data.supplier_name,
        category: data.category || 'Raw Materials',
        rating: parseFloat(data.rating) || 3.0,
        on_time_delivery: parseInt(data.on_time_delivery) || 0,
        quality_score: parseInt(data.quality_score) || 0,
        total_orders: parseInt(data.total_orders) || 0,
        total_value: parseFloat(data.total_value) || 0,
        status: data.status || 'ACTIVE',
        email: data.email || null,
        phone: data.phone || null,
        address: data.address || null,
        contact_person: data.contact_person || null,
        lead_time: data.lead_time ? parseFloat(data.lead_time) : null
      };
      
      const newSupplier = await prisma.supplier.create({ data: supplierData });
      return {
        success: true,
        action: 'create',
        data: newSupplier,
        message: `Supplier "${newSupplier.supplier_name}" created successfully`
      };

    case 'read':
      const suppliers = await prisma.supplier.findMany({
        where: query ? {
          OR: [
            { supplier_name: { contains: query } },
            { email: { contains: query } },
            { contact_person: { contains: query } }
          ]
        } : {},
        orderBy: { created_at: 'desc' },
        take: 50
      });
      
      return {
        success: true,
        action: 'read',
        data: suppliers,
        count: suppliers.length
      };

    case 'update':
      if (!data.supplier_id) {
        throw new Error('Supplier ID is required for update');
      }
      
      // Only allow updating specific fields
      const updateData = {};
      const allowedFields = ['supplier_name', 'category', 'email', 'phone', 'address', 'contact_person', 'lead_time'];
      
      for (const field of allowedFields) {
        if (data[field] !== undefined) {
          updateData[field] = data[field];
        }
      }
      
      const updatedSupplier = await prisma.supplier.update({
        where: { supplier_id: data.supplier_id },
        data: updateData
      });
      
      return {
        success: true,
        action: 'update',
        data: updatedSupplier,
        message: `Supplier "${updatedSupplier.supplier_name}" updated successfully`
      };

    case 'delete':
      if (!data.supplier_id) {
        throw new Error('Supplier ID is required for delete');
      }
      
      const deletedSupplier = await prisma.supplier.delete({
        where: { supplier_id: data.supplier_id }
      });
      
      return {
        success: true,
        action: 'delete',
        data: deletedSupplier,
        message: `Supplier "${deletedSupplier.supplier_name}" deleted successfully`
      };

    default:
      throw new Error('Invalid action');
  }
}

// Helper function for customer CRUD operations
async function handleCustomerCrud(action, data, query) {
  switch (action) {
    case 'create':
      if (!data.name) throw new Error('Customer name is required');
      const customerData = {
        name: data.name,
        type: data.type || 'B2B',
        industry: data.industry || '',
        status: data.status || 'ACTIVE',
        email: data.email || null,
        phone: data.phone || null,
        rating: data.rating !== undefined ? Number(data.rating) : null,
        credit_score: data.credit_score !== undefined ? Number(data.credit_score) : null,
        credit_limit: data.credit_limit !== undefined ? Number(data.credit_limit) : null,
        payment_terms: data.payment_terms || null,
        payment_method: data.payment_method || null,
        address: data.address || null,
        notes: data.notes || null
      };
      const newCustomer = await prisma.customer.create({ data: customerData });
      return {
        success: true,
        action: 'create',
        data: newCustomer,
        message: `Customer "${newCustomer.name}" created successfully`
      };

    case 'read':
      const customers = await prisma.customer.findMany({
        where: query ? {
          OR: [
            { name: { contains: query } },
            { email: { contains: query } },
            { phone: { contains: query } }
          ]
        } : {},
        orderBy: { updated_at: 'desc' },
        take: 50
      });
      return {
        success: true,
        action: 'read',
        data: customers,
        count: customers.length
      };

    case 'update':
      if (!data.customer_id) throw new Error('Customer ID is required for update');
      const updateData = {};
      const allowedFields = [
        'name', 'type', 'industry', 'status', 'email', 'phone', 'rating', 'credit_score', 'credit_limit',
        'payment_terms', 'payment_method', 'address', 'notes'
      ];
      for (const field of allowedFields) {
        if (data[field] !== undefined) updateData[field] = data[field];
      }
      const updatedCustomer = await prisma.customer.update({
        where: { customer_id: data.customer_id },
        data: updateData
      });
      return {
        success: true,
        action: 'update',
        data: updatedCustomer,
        message: `Customer "${updatedCustomer.name}" updated successfully`
      };

    case 'delete':
      if (!data.customer_id) throw new Error('Customer ID is required for delete');
      const deletedCustomer = await prisma.customer.delete({
        where: { customer_id: data.customer_id }
      });
      return {
        success: true,
        action: 'delete',
        data: deletedCustomer,
        message: `Customer "${deletedCustomer.name}" deleted successfully`
      };

    default:
      throw new Error('Invalid action');
  }
}

// POST /api/ai-insights/crud-chat - Enhanced conversational CRUD operations
router.post('/crud-chat', authenticateToken, async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Initialize or get session
    if (!agentSessions[sessionId]) {
      agentSessions[sessionId] = {
        conversationHistory: [],
        currentOperation: null,
        selectedEntity: null,
        entityData: {},
        waitingFor: null,
        initialized: false
      };
    }

    const session = agentSessions[sessionId];
    session.conversationHistory.push({ role: 'user', content: message });

    const isGreeting = (text) => {
      if (!text) return false;
      return /^(hello|hi|hey|greetings|good\s(morning|afternoon|evening))[\s!,.]*$/i.test(text.trim());
    };

    if (!session.initialized) {
      if (isGreeting(message)) {
        const welcomeMessage = "Hey! Welcome to D4-Workspace 👋\n\nI'm Nova, your personal assistant. I can help you with:\n\n• Creating new suppliers and customers\n• Viewing all suppliers and customers\n• Updating supplier and customer information\n• Deleting suppliers and customers\n• And much more!\n\nHow can I assist you today?";
        session.conversationHistory.push({ role: 'assistant', content: welcomeMessage });
        session.initialized = true;
        return res.json({
          success: true,
          data: {
            reply: welcomeMessage,
            operation: null,
            session
          }
        });
      } else {
        session.initialized = true;
      }
    }

    let intent, extractedData;
    if (aiEnabled) {
      try {
        const intentResult = await detectCrudIntent(message, session.conversationHistory);
        intent = intentResult.intent;
        extractedData = intentResult.data;
      } catch (error) {
        console.error('Gemini intent detection failed:', error);
        intent = detectCrudIntentFallback(message);
        extractedData = {};
      }
    } else {
      intent = detectCrudIntentFallback(message);
      extractedData = {};
    }

    let response = { reply: '', operation: null, data: null };

    // Handle different intents
    switch (intent) {
      // Supplier cases
      case 'create_supplier':
        response = {
          reply: "I'll help you create a new supplier! Please fill out the form that will appear on the right side of your screen.",
          operation: 'show_create_form',
          data: extractedData
        };
        session.currentOperation = 'create_supplier';
        break;

      case 'list_suppliers':
        try {
          const suppliersResult = await handleSupplierCrud('read', null, null);
          response = {
            reply: `Here are all your suppliers! I found ${suppliersResult.data.length} suppliers in your system.`,
            operation: 'show_suppliers_list',
            data: suppliersResult.data
          };
        } catch (error) {
          response = {
            reply: "I'm having trouble fetching the suppliers list right now. Please try again.",
            operation: null,
            data: null
          };
        }
        break;

      case 'update_supplier':
        if (extractedData.supplierName) {
          try {
            const suppliers = await prisma.supplier.findMany({
              where: {
                supplier_name: { contains: extractedData.supplierName, mode: 'insensitive' }
              }
            });

            if (suppliers.length === 1) {
              response = {
                reply: `I found the supplier "${suppliers[0].supplier_name}". I'll open the update form with their current information.`,
                operation: 'show_update_form',
                data: suppliers[0]
              };
              session.selectedEntity = suppliers[0];
            } else if (suppliers.length > 1) {
              response = {
                reply: `I found ${suppliers.length} suppliers matching "${extractedData.supplierName}". Please be more specific.`,
                operation: 'show_supplier_selection',
                data: suppliers
              };
            } else {
              response = {
                reply: `I couldn't find a supplier named "${extractedData.supplierName}". Would you like to see all suppliers?`,
                operation: null,
                data: null
              };
            }
          } catch (error) {
            response = {
              reply: "I'm having trouble searching for that supplier. Please try again.",
              operation: null,
              data: null
            };
          }
        } else {
          response = {
            reply: "Which supplier would you like to update? Please provide the supplier name.",
            operation: null,
            data: null
          };
          session.waitingFor = 'supplier_name_for_update';
        }
        break;

      case 'delete_supplier':
        try {
          const allSuppliers = await prisma.supplier.findMany({
            select: { supplier_id: true, supplier_name: true, status: true }
          });
          
          response = {
            reply: "I'll help you delete a supplier. Please select which supplier you'd like to remove from the dropdown.",
            operation: 'show_delete_dropdown',
            data: allSuppliers
          };
          session.currentOperation = 'delete_supplier';
        } catch (error) {
          response = {
            reply: "I'm having trouble loading the suppliers list for deletion. Please try again.",
            operation: null,
            data: null
          };
        }
        break;

      // Customer cases
      case 'create_customer':
        response = {
          reply: "I'll help you create a new customer! Please fill out the form that will appear on the right side of your screen.",
          operation: 'show_create_customer_form',
          data: extractedData
        };
        session.currentOperation = 'create_customer';
        break;

      case 'list_customers':
        try {
          const customersResult = await handleCustomerCrud('read', null, null);
          response = {
            reply: `Here are all your customers! I found ${customersResult.data.length} customers in your system.`,
            operation: 'show_customers_list',
            data: customersResult.data
          };
        } catch (error) {
          response = {
            reply: "I'm having trouble fetching the customers list right now. Please try again.",
            operation: null,
            data: null
          };
        }
        break;

      case 'update_customer':
        if (extractedData.customerName) {
          try {
            const customers = await prisma.customer.findMany({
              where: {
                name: { contains: extractedData.customerName, mode: 'insensitive' }
              }
            });

            if (customers.length === 1) {
              response = {
                reply: `I found the customer "${customers[0].name}". I'll open the update form with their current information.`,
                operation: 'show_update_customer_form',
                data: customers[0]
              };
              session.selectedEntity = customers[0];
            } else if (customers.length > 1) {
              response = {
                reply: `I found ${customers.length} customers matching "${extractedData.customerName}". Please be more specific.`,
                operation: 'show_customer_selection',
                data: customers
              };
            } else {
              response = {
                reply: `I couldn't find a customer named "${extractedData.customerName}". Would you like to see all customers?`,
                operation: null,
                data: null
              };
            }
          } catch (error) {
            response = {
              reply: "I'm having trouble searching for that customer. Please try again.",
              operation: null,
              data: null
            };
          }
        } else {
          response = {
            reply: "Which customer would you like to update? Please provide the customer name.",
            operation: null,
            data: null
          };
          session.waitingFor = 'customer_name_for_update';
        }
        break;

      case 'delete_customer':
        try {
          const allCustomers = await prisma.customer.findMany({
            select: { customer_id: true, name: true, status: true, type: true }
          });
          
          response = {
            reply: "I'll help you delete a customer. Please select which customer you'd like to remove from the dropdown.",
            operation: 'show_delete_customer_dropdown',
            data: allCustomers
          };
          session.currentOperation = 'delete_customer';
        } catch (error) {
          response = {
            reply: "I'm having trouble loading the customers list for deletion. Please try again.",
            operation: null,
            data: null
          };
        }
        break;

      case 'confirm_action':
        if (session.currentOperation === 'delete_supplier' && extractedData.supplierId) {
          try {
            const deleteResult = await handleSupplierCrud('delete', { supplier_id: extractedData.supplierId }, null);
            response = {
              reply: deleteResult.aiMessage || "Supplier deleted successfully! ✅",
              operation: 'refresh_suppliers',
              data: null
            };
            session.currentOperation = null;
            session.selectedEntity = null;
          } catch (error) {
            response = {
              reply: "I encountered an error while deleting the supplier. Please try again.",
              operation: null,
              data: null
            };
          }
        } else if (session.currentOperation === 'delete_customer' && extractedData.customerId) {
          try {
            const deleteResult = await handleCustomerCrud('delete', { customer_id: extractedData.customerId }, null);
            response = {
              reply: deleteResult.aiMessage || "Customer deleted successfully! ✅",
              operation: 'refresh_customers',
              data: null
            };
            session.currentOperation = null;
            session.selectedEntity = null;
          } catch (error) {
            response = {
              reply: "I encountered an error while deleting the customer. Please try again.",
              operation: null,
              data: null
            };
          }
        }
        break;

      default:
        // Handle follow-up questions
        if (session.waitingFor === 'supplier_name_for_update') {
          // Try to extract supplier name from the message
          const supplierName = message.trim();
          try {
            const suppliers = await prisma.supplier.findMany({
              where: {
                supplier_name: { contains: supplierName, mode: 'insensitive' }
              }
            });

            if (suppliers.length === 1) {
              response = {
                reply: `Great! I found "${suppliers[0].supplier_name}". Opening the update form now.`,
                operation: 'show_update_form',
                data: suppliers[0]
              };
              session.selectedEntity = suppliers[0];
              session.waitingFor = null;
            } else if (suppliers.length > 1) {
              response = {
                reply: `I found multiple suppliers matching "${supplierName}". Please select one from the list.`,
                operation: 'show_supplier_selection',
                data: suppliers
              };
            } else {
              response = {
                reply: `I couldn't find a supplier with that name. Would you like me to show all suppliers?`,
                operation: null,
                data: null
              };
            }
          } catch (error) {
            response = {
              reply: "I'm having trouble searching for that supplier. Please try again.",
              operation: null,
              data: null
            };
          }
        } else if (session.waitingFor === 'customer_name_for_update') {
          const customerName = message.trim();
          try {
            const customers = await prisma.customer.findMany({
              where: {
                name: { contains: customerName, mode: 'insensitive' }
              }
            });

            if (customers.length === 1) {
              response = {
                reply: `Great! I found "${customers[0].name}". Opening the update form now.`,
                operation: 'show_update_customer_form',
                data: customers[0]
              };
              session.selectedEntity = customers[0];
              session.waitingFor = null;
            } else if (customers.length > 1) {
              response = {
                reply: `I found multiple customers matching "${customerName}". Please select one from the list.`,
                operation: 'show_customer_selection',
                data: customers
              };
            } else {
              response = {
                reply: `I couldn't find a customer with that name. Would you like me to show all customers?`,
                operation: null,
                data: null
              };
            }
          } catch (error) {
            response = {
              reply: "I'm having trouble searching for that customer. Please try again.",
              operation: null,
              data: null
            };
          }
        } else {
          response = {
            reply: "I'm not sure how to help with that. I can assist you with:\n\n• Creating suppliers and customers (\"create a new supplier/customer\")\n• Viewing suppliers and customers (\"show me all suppliers/customers\")\n• Updating suppliers and customers (\"update supplier/customer [name]\")\n• Deleting suppliers and customers (\"delete a supplier/customer\")\n\nWhat would you like to do?",
            operation: null,
            data: null
          };
        }
        break;
    }

    session.conversationHistory.push({ role: 'assistant', content: response.reply });

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('CRUD chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message',
      message: error.message
    });
  }
});

// Enhanced intent detection with Gemini
async function detectCrudIntent(message, conversationHistory = []) {
  const context = conversationHistory.slice(-3).map(h => `${h.role}: ${h.content}`).join('\n');
  
  const prompt = `You are Nova, an AI assistant for D4-Workspace management. Analyze the user's message and determine their intent.

Previous conversation:
${context}

Current message: "${message}"

Available intents:
- create_supplier: User wants to create/add a new supplier
- list_suppliers: User wants to see/show/list all suppliers
- update_supplier: User wants to update/edit/modify a supplier
- delete_supplier: User wants to delete/remove a supplier
- create_customer: User wants to create/add a new customer
- list_customers: User wants to see/show/list all customers
- update_customer: User wants to update/edit/modify a customer
- delete_customer: User wants to delete/remove a customer
- confirm_action: User is confirming a previous action
- help: User needs help or unclear intent

Extract any mentioned names, and respond with JSON only:
{
  "intent": "intent_name",
  "data": {
    "supplierName": "extracted_name_if_any",
    "customerName": "extracted_name_if_any",
    "supplierId": "extracted_id_if_any",
    "customerId": "extracted_id_if_any"
  },
  "confidence": 0.0-1.0
}

Examples:
- "create a new supplier" → {"intent": "create_supplier", "data": {}, "confidence": 0.9}
- "add a new customer" → {"intent": "create_customer", "data": {}, "confidence": 0.9}
- "show me all customers" → {"intent": "list_customers", "data": {}, "confidence": 0.9}
- "update ABC Corp customer" → {"intent": "update_customer", "data": {"customerName": "ABC Corp"}, "confidence": 0.8}
- "delete customer" → {"intent": "delete_customer", "data": {}, "confidence": 0.7}`;

  const result = await model.generateContent(prompt);
  const response = await result.response;
  let responseText = response.text().trim();
  
  // Clean up response
  responseText = responseText.replace(/```json\s*/g, '').replace(/```\s*/g, '').trim();
  
  return JSON.parse(responseText);
}

// Fallback intent detection
function detectCrudIntentFallback(message) {
  const msg = message.toLowerCase().trim();
  
  // Supplier intents
  if (/(create|add|new).*supplier/i.test(msg)) {
    return 'create_supplier';
  }
  if (/(show|list|display|view|get|all).*supplier/i.test(msg)) {
    return 'list_suppliers';
  }
  if (/(update|edit|modify|change).*supplier/i.test(msg)) {
    return 'update_supplier';
  }
  if (/(delete|remove).*supplier/i.test(msg)) {
    return 'delete_supplier';
  }

  // Customer intents
  if (/(create|add|new).*customer/i.test(msg)) {
    return 'create_customer';
  }
  if (/(show|list|display|view|get|all).*customer/i.test(msg)) {
    return 'list_customers';
  }
  if (/(update|edit|modify|change).*customer/i.test(msg)) {
    return 'update_customer';
  }
  if (/(delete|remove).*customer/i.test(msg)) {
    return 'delete_customer';
  }

  if (/(yes|confirm|ok|proceed)/i.test(msg)) {
    return 'confirm_action';
  }
  
  return 'help';
}

// POST /api/ai-insights/rag-chat - Continuous RAG Chat with full DB access
router.post('/rag-chat', authenticateToken, async (req, res) => {
  try {
    const { message, sessionId } = req.body;
    
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'Message is required'
      });
    }

    // Initialize or get session
    if (!agentSessions[sessionId]) {
      agentSessions[sessionId] = {
        conversationHistory: [],
        initialized: false
      };
    }

    const session = agentSessions[sessionId];
    session.conversationHistory.push({ role: 'user', content: message });

    const isGreeting = (text) => {
      return /^(hello|hi|hey|greetings|good\s(morning|afternoon|evening))[\s!,.]*$/i.test(text.trim());
    };

    // Handle initial greeting
    if (!session.initialized) {
      if (isGreeting(message)) {
        const welcomeMessage = "Hello! I'm Sage, your intelligent data assistant powered by Gemini AI 🧠\n\nI have complete access to your manufacturing database and can answer any questions about:\n\n📊 **Suppliers** - Performance, ratings, contacts, orders\n📦 **Inventory** - Stock levels, categories, locations\n🛒 **Procurement** - RFQs, Purchase Orders, deliveries\n🏭 **Production** - Orders, jobs, equipment\n💰 **Financial** - Costs, values, budgets\n\nAsk me anything! I can provide deep insights, comparisons, recommendations, and detailed analysis of your data.";
        session.conversationHistory.push({ role: 'assistant', content: welcomeMessage });
        session.initialized = true;
        return res.json({
          success: true,
          data: {
            reply: welcomeMessage,
            suggestions: [
              "Who is my best performing supplier?",
              "What items are running low in stock?",
              "Show me suppliers with delivery issues",
              "Which categories have the highest inventory value?",
              "Compare supplier ratings and performance"
            ]
          }
        });
      } else {
        session.initialized = true;
      }
    }

    // Build comprehensive database context
    const context = await buildComprehensiveContext(message);
    
    let response;
    if (aiEnabled) {
      try {
        const prompt = buildIntelligentPrompt(message, context, session.conversationHistory);
        const result = await model.generateContent(prompt);
        const aiResponse = await result.response;
        response = {
          reply: aiResponse.text(),
          suggestions: generateSmartSuggestions(message, context)
        };
      } catch (aiError) {
        console.error('AI query failed:', aiError.message);
        response = generateIntelligentResponse(message, context);
      }
    } else {
      response = generateIntelligentResponse(message, context);
    }

    session.conversationHistory.push({ role: 'assistant', content: response.reply });

    res.json({
      success: true,
      data: response
    });

  } catch (error) {
    console.error('RAG chat error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to process chat message',
      message: error.message
    });
  }
});

// Build comprehensive database context for AI
async function buildComprehensiveContext(query) {
  const context = {
    suppliers: [],
    inventory: [],
    procurement: [],
    production: [],
    analytics: {}
  };

  try {
    // Get suppliers data
    const suppliers = await prisma.supplier.findMany({
      include: {
        pocs: true
      },
      orderBy: { rating: 'desc' }
    });
    context.suppliers = suppliers;

    // Get inventory/stock data
    const inventory = await prisma.stock.findMany({
      include: {
        raw_material: true,
        warehouse: true
      },
      orderBy: { live_stock: 'asc' }
    });
    context.inventory = inventory;

    // Get procurement data
    const [rfqs, purchaseOrders] = await Promise.all([
      prisma.rFQ.findMany({
        include: {
          responses: true
        },
        orderBy: { rfq_date: 'desc' },
        take: 50
      }),
      prisma.purchaseOrder.findMany({
        include: {
          supplier: true
        },
        orderBy: { created_at: 'desc' },
        take: 50
      })
    ]);
    context.procurement = { rfqs, purchaseOrders };

    // Calculate analytics
    context.analytics = {
      totalSuppliers: suppliers.length,
      activeSuppliers: suppliers.filter(s => s.status === 'ACTIVE').length,
      avgSupplierRating: suppliers.length > 0 ? suppliers.reduce((sum, s) => sum + (s.rating || 0), 0) / suppliers.length : 0,
      totalInventoryValue: inventory.reduce((sum, item) => sum + (item.live_stock * (item.rate || 0)), 0),
      lowStockItems: inventory.filter(item => item.live_stock <= item.minimum_level).length,
      outOfStockItems: inventory.filter(item => item.live_stock === 0).length,
      totalRFQs: rfqs.length,
      totalPOs: purchaseOrders.length,
      totalPOValue: purchaseOrders.reduce((sum, po) => sum + (po.total_amount || 0), 0)
    };

    // Query-specific context enhancement
    const queryLower = query.toLowerCase();
    if (queryLower.includes('best') || queryLower.includes('top') || queryLower.includes('perform')) {
      context.topSuppliers = suppliers.slice(0, 5);
    }
    if (queryLower.includes('low') || queryLower.includes('stock') || queryLower.includes('inventory')) {
      context.lowStockItems = inventory.filter(item => item.live_stock <= item.minimum_level);
    }
    if (queryLower.includes('delivery') || queryLower.includes('late') || queryLower.includes('problem')) {
      context.problematicSuppliers = suppliers.filter(s => (s.on_time_delivery || 0) < 80);
    }

  } catch (error) {
    console.error('Error building context:', error);
  }

  return context;
}

// Build intelligent prompt for Gemini
function buildIntelligentPrompt(query, context, history) {
  const recentHistory = history.slice(-6).map(h => `${h.role}: ${h.content}`).join('\n');
  
  return `You are Sage, an intelligent manufacturing data assistant with deep knowledge of the company's operations. You have access to comprehensive real-time data and can provide insightful analysis.

CONVERSATION HISTORY:
${recentHistory}

CURRENT QUERY: "${query}"

DATABASE CONTEXT:
Suppliers: ${context.suppliers.length} total (${context.analytics.activeSuppliers} active)
- Average Rating: ${context.analytics.avgSupplierRating.toFixed(1)}/5
- Top Suppliers: ${context.topSuppliers ? context.topSuppliers.map(s => `${s.supplier_name} (${s.rating}/5)`).join(', ') : 'Available on request'}

Inventory: ${context.inventory.length} items
- Total Value: $${context.analytics.totalInventoryValue.toLocaleString()}
- Low Stock: ${context.analytics.lowStockItems} items
- Out of Stock: ${context.analytics.outOfStockItems} items

Procurement: ${context.analytics.totalRFQs} RFQs, ${context.analytics.totalPOs} POs
- Total PO Value: $${context.analytics.totalPOValue.toLocaleString()}

INSTRUCTIONS:
1. Provide specific, data-driven answers using the actual numbers and names from the context
2. Be conversational yet professional
3. Offer insights and recommendations when appropriate
4. If asked about comparisons, use the actual data to make meaningful comparisons
5. For "best" or "top" questions, rank by relevant metrics (rating, performance, value)
6. Include specific supplier names, quantities, and values when relevant
7. Keep responses concise but comprehensive
8. End with a relevant follow-up question or suggestion

Respond naturally and intelligently based on the real data provided.`;
}

// Generate intelligent response without AI
function generateIntelligentResponse(query, context) {
  const queryLower = query.toLowerCase();
  let reply = "";
  let suggestions = [];

  if (queryLower.includes('best') || queryLower.includes('top')) {
    if (queryLower.includes('supplier')) {
      const topSuppliers = context.suppliers.slice(0, 3);
      reply = `Based on your data, here are your top performing suppliers:\n\n${topSuppliers.map((s, i) => 
        `${i + 1}. **${s.supplier_name}** - Rating: ${s.rating}/5, On-time Delivery: ${s.on_time_delivery}%`
      ).join('\n')}\n\nThese suppliers consistently deliver quality and reliability. Would you like details about any specific supplier?`;
      
      suggestions = [
        "Show me contact details for top suppliers",
        "Which supplier has the best delivery time?",
        "Compare supplier categories"
      ];
    }
  } else if (queryLower.includes('low stock') || queryLower.includes('running low')) {
    const lowStockItems = context.inventory.filter(item => item.live_stock <= item.minimum_level);
    reply = `You have ${lowStockItems.length} items running low on stock:\n\n${lowStockItems.slice(0, 5).map(item => 
      `• **${item.raw_material?.name || item.item_id}** - Current: ${item.live_stock}, Min: ${item.minimum_level}`
    ).join('\n')}\n\n${lowStockItems.length > 5 ? `...and ${lowStockItems.length - 5} more items` : ''}\n\nI recommend reviewing these for reordering.`;
    
    suggestions = [
      "Show me suppliers for these items",
      "What's the total value of low stock items?",
      "Create RFQ for low stock items"
    ];
  } else if (queryLower.includes('value') || queryLower.includes('worth')) {
    reply = `Your current inventory analysis:\n\n💰 **Total Inventory Value**: $${context.analytics.totalInventoryValue.toLocaleString()}\n📦 **Total Items**: ${context.inventory.length}\n⚠️ **Low Stock Items**: ${context.analytics.lowStockItems}\n🚫 **Out of Stock**: ${context.analytics.outOfStockItems}\n\nYour highest value categories are driving most of your inventory investment.`;
    
    suggestions = [
      "Which categories have highest value?",
      "Show me most expensive items",
      "Calculate inventory turnover"
    ];
  } else {
    reply = `I have access to your complete manufacturing database with:\n\n📊 **${context.analytics.totalSuppliers} Suppliers** (${context.analytics.activeSuppliers} active)\n📦 **${context.inventory.length} Inventory Items** worth $${context.analytics.totalInventoryValue.toLocaleString()}\n🛒 **${context.analytics.totalPOs} Purchase Orders** worth $${context.analytics.totalPOValue.toLocaleString()}\n\nWhat specific information would you like to know?`;
    
    suggestions = [
      "Who is my best performing supplier?",
      "What items are running low in stock?",
      "Show me recent purchase orders",
      "Which suppliers have delivery issues?"
    ];
  }

  return { reply, suggestions };
}

// Generate smart follow-up suggestions
function generateSmartSuggestions(query, context) {
  const queryLower = query.toLowerCase();
  
  if (queryLower.includes('supplier')) {
    return [
      "Compare supplier delivery performance",
      "Show me supplier contact information",
      "Which suppliers need performance improvement?"
    ];
  } else if (queryLower.includes('inventory') || queryLower.includes('stock')) {
    return [
      "Which items have highest turnover?",
      "Show me inventory by location",
      "What's my slowest moving inventory?"
    ];
  } else if (queryLower.includes('procurement') || queryLower.includes('purchase')) {
    return [
      "Show me pending purchase orders",
      "Which RFQs are overdue?",
      "Compare procurement costs by supplier"
    ];
  }
  
  return [
    "Analyze supplier performance trends",
    "Show me inventory optimization opportunities",
    "What are my biggest cost drivers?"
  ];
}

export default router;
