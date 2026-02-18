/**
 * D4 Data API — Generic database table access for the D4 Agent system.
 * Provides read/write access to any Prisma model for the AI agents.
 * Auth: requires system token (x-system-token header).
 */

import express from 'express';
import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const router = express.Router();
const prisma = new PrismaClient();

// System token auth middleware
const requireSystemToken = (req, res, next) => {
  const token = req.headers['x-system-token'];
  if (token !== process.env.SYSTEM_TOKEN) {
    return res.status(401).json({ error: 'Invalid system token' });
  }
  next();
};

router.use(requireSystemToken);

// ─── Model registry: maps table names to Prisma model delegates ────
// We build this dynamically from Prisma's DMMF
const MODEL_MAP = {};
const MODEL_INFO = [];

// Get all model names from Prisma's internal metadata
try {
  const models = prisma._baseDmmf?.modelMap || {};
  const modelNames = Object.keys(models);
  
  for (const modelName of modelNames) {
    const lowerName = modelName.toLowerCase();
    // Prisma client exposes models as prisma.<modelName> (camelCase)
    const camelCase = modelName.charAt(0).toLowerCase() + modelName.slice(1);
    if (prisma[camelCase]) {
      MODEL_MAP[lowerName] = prisma[camelCase];
      MODEL_MAP[camelCase] = prisma[camelCase];
      MODEL_MAP[modelName] = prisma[camelCase];
      
      // Get field info
      const dmmfModel = models[modelName];
      const fields = dmmfModel?.fields?.map(f => ({
        name: f.name,
        type: f.type,
        isRequired: f.isRequired,
        isId: f.isId,
        isList: f.isList,
        kind: f.kind, // 'scalar', 'object', 'enum'
      })) || [];
      
      MODEL_INFO.push({
        name: modelName,
        tableName: lowerName,
        fields: fields.filter(f => f.kind === 'scalar'),
        relationFields: fields.filter(f => f.kind === 'object').map(f => f.name),
      });
    }
  }
} catch (err) {
  console.warn('[d4-data] Could not build model map from DMMF:', err.message);
}

/**
 * GET /tables — List all available database tables
 */
router.get('/tables', async (req, res) => {
  try {
    // If DMMF-based approach worked, use it
    if (MODEL_INFO.length > 0) {
      // Get row counts for each table
      const tablesWithCounts = await Promise.all(
        MODEL_INFO.map(async (model) => {
          try {
            const delegate = MODEL_MAP[model.name];
            const count = delegate ? await delegate.count() : 0;
            return {
              name: model.name,
              table_name: model.tableName,
              rows: count,
              columns: model.fields.map(f => f.name),
              field_types: model.fields.reduce((acc, f) => {
                acc[f.name] = f.type;
                return acc;
              }, {}),
            };
          } catch {
            return {
              name: model.name,
              table_name: model.tableName,
              rows: -1,
              columns: model.fields.map(f => f.name),
              field_types: {},
            };
          }
        })
      );
      return res.json({ tables: tablesWithCounts.filter(t => t.rows >= 0) });
    }

    // Fallback: query MySQL information_schema directly
    const result = await prisma.$queryRaw`
      SELECT TABLE_NAME as name, TABLE_ROWS as approx_rows 
      FROM information_schema.TABLES 
      WHERE TABLE_SCHEMA = DATABASE() 
      ORDER BY TABLE_NAME
    `;
    
    const tables = result.map(r => ({
      name: r.name,
      table_name: r.name.toLowerCase(),
      rows: Number(r.approx_rows) || 0,
      columns: [],
      field_types: {},
    }));
    
    return res.json({ tables });
  } catch (err) {
    console.error('[d4-data] Error listing tables:', err);
    res.status(500).json({ error: 'Failed to list tables', detail: err.message });
  }
});

/**
 * GET /tables/:name — Fetch data from a specific table
 * Query params: limit (default 1000), offset (default 0)
 */
router.get('/tables/:name', async (req, res) => {
  const { name } = req.params;
  const limit = Math.min(parseInt(req.query.limit) || 1000, 10000);
  const offset = parseInt(req.query.offset) || 0;

  try {
    const delegate = MODEL_MAP[name] || MODEL_MAP[name.toLowerCase()];
    
    if (delegate) {
      // Use Prisma client for known models
      const data = await delegate.findMany({
        take: limit,
        skip: offset,
      });
      const total = await delegate.count();
      
      return res.json({
        table: name,
        data: data.map(row => {
          // Convert BigInt, Date, etc. to JSON-safe values
          const clean = {};
          for (const [k, v] of Object.entries(row)) {
            if (typeof v === 'bigint') clean[k] = Number(v);
            else if (v instanceof Date) clean[k] = v.toISOString();
            else clean[k] = v;
          }
          return clean;
        }),
        total,
        limit,
        offset,
      });
    }

    // Fallback: raw SQL query
    const safeName = name.replace(/[^a-zA-Z0-9_]/g, '');
    const data = await prisma.$queryRawUnsafe(
      `SELECT * FROM \`${safeName}\` LIMIT ? OFFSET ?`,
      limit, offset
    );
    const countResult = await prisma.$queryRawUnsafe(
      `SELECT COUNT(*) as cnt FROM \`${safeName}\``
    );

    return res.json({
      table: name,
      data: data.map(row => {
        const clean = {};
        for (const [k, v] of Object.entries(row)) {
          if (typeof v === 'bigint') clean[k] = Number(v);
          else if (v instanceof Date) clean[k] = v.toISOString();
          else clean[k] = v;
        }
        return clean;
      }),
      total: Number(countResult[0]?.cnt) || 0,
      limit,
      offset,
    });
  } catch (err) {
    console.error(`[d4-data] Error fetching table '${name}':`, err);
    res.status(500).json({ error: `Failed to fetch table '${name}'`, detail: err.message });
  }
});

/**
 * POST /tables/:name — Insert rows into a table
 * Body: { rows: [{...}, {...}] }
 */
router.post('/tables/:name', async (req, res) => {
  const { name } = req.params;
  const { rows } = req.body;

  if (!rows || !Array.isArray(rows) || rows.length === 0) {
    return res.status(400).json({ error: 'Request body must contain a non-empty "rows" array' });
  }

  try {
    const delegate = MODEL_MAP[name] || MODEL_MAP[name.toLowerCase()];
    
    if (delegate) {
      // Use Prisma createMany for known models
      const result = await delegate.createMany({
        data: rows,
        skipDuplicates: true,
      });
      return res.json({
        status: 'inserted',
        table: name,
        inserted: result.count,
        total_rows: rows.length,
      });
    }

    // Fallback: raw SQL insert
    const safeName = name.replace(/[^a-zA-Z0-9_]/g, '');
    let insertedCount = 0;
    for (const row of rows) {
      const keys = Object.keys(row);
      const placeholders = keys.map(() => '?').join(', ');
      const values = keys.map(k => row[k]);
      const safeKeys = keys.map(k => `\`${k.replace(/[^a-zA-Z0-9_]/g, '')}\``).join(', ');
      
      await prisma.$queryRawUnsafe(
        `INSERT INTO \`${safeName}\` (${safeKeys}) VALUES (${placeholders})`,
        ...values
      );
      insertedCount++;
    }

    return res.json({
      status: 'inserted',
      table: name,
      inserted: insertedCount,
      total_rows: rows.length,
    });
  } catch (err) {
    console.error(`[d4-data] Error writing to table '${name}':`, err);
    res.status(500).json({ error: `Failed to write to table '${name}'`, detail: err.message });
  }
});

export default router;
