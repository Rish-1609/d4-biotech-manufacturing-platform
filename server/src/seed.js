import pkg from '@prisma/client';
import bcrypt from 'bcryptjs';
import XLSX from 'xlsx';
import path from 'path';
import fs from 'fs';
import seedManufacturingFinance from '../seedManufacturingFinance.js';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();


function readSheetsFromExcel(fileName) {
  const filePath = path.join(process.cwd(), fileName);

  if (!fs.existsSync(filePath)) {
    console.log(`⚠️  Excel file ${fileName} not found. Skipping...`);
    return {};
  }

  try {
    const workbook = XLSX.readFile(filePath);
    const sheets = {};
    workbook.SheetNames.forEach(sheetName => {
      const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
      sheets[sheetName] = data;
      console.log(`📊 Successfully read ${data.length} rows from sheet "${sheetName}"`);
    });
    return sheets;
  } catch (error) {
    console.error(`❌ Error reading ${fileName}:`, error.message);
    return {};
  }
}

async function seed() {
  try {
    console.log('🌱 Seeding database...');

    // Only create essential users for login
    const adminPassword = await bcrypt.hash('admin123', 12);
    await prisma.user.upsert({
      where: { email: 'admin@d4workspace.com' },
      update: {},
      create: {
        id: 'admin-user-001',
        email: 'admin@d4workspace.com',
        password: adminPassword,
        name: 'Admin User',
        role: 'admin',
        updatedAt: new Date()
      }
    });

    const guestPassword = await bcrypt.hash('guest123', 12);
    await prisma.user.upsert({
      where: { email: 'guest@d4workspace.com' },
      update: {},
      create: {
        id: 'guest-user-001',
        email: 'guest@d4workspace.com',
        password: guestPassword,
        name: 'Guest User',
        role: 'guest',
        updatedAt: new Date()
      }
    });

    // --- CLEAR EXISTING DATA (children before parents to satisfy FKs) ---
    // Use a safeDelete helper to avoid TypeError if a model is missing on the Prisma client
    const safeDelete = async (modelName) => {
      try {
        if (prisma[modelName] && typeof prisma[modelName].deleteMany === 'function') {
          await prisma[modelName].deleteMany();
        } else {
          console.log(`Skipping deleteMany for model "${modelName}" (not present on Prisma client)`);
        }
      } catch (err) {
        console.warn(`Failed to deleteMany on "${modelName}":`, err.message);
      }
    };

    // Clear existing data (children before parents)
    await safeDelete('payment');
    await safeDelete('invoice');
    await safeDelete('purchaseorder');
    await safeDelete('salesinvoice');
    await safeDelete('shipmentchecklist');
    await safeDelete('shipmenttracking');
    await safeDelete('Renamedreturn');
    await safeDelete('route');
    await safeDelete('shipment');
    await safeDelete('logisticsprovider');

    // --- LOGISTICS PROVIDERS ---
    const providers = [
      {
        provider_id: 'default-provider',
        name: 'Default Logistics',
        type: 'Ground',
        rating: 4.0,
        status: 'AVAILABLE',
        price_per_trip: 500.0,
        contact_email: 'logistics@company.com',
        contact_phone: '+1-555-0100'
      },
      {
        provider_id: 'express-provider',
        name: 'Express Delivery',
        type: 'Express',
        rating: 4.5,
        status: 'AVAILABLE',
        price_per_trip: 800.0,
        contact_email: 'express@delivery.com',
        contact_phone: '+1-555-0200'
      }
    ];
    await prisma.logisticsProvider.createMany({
      data: providers,
      skipDuplicates: true
    });
    console.log(`✅ Created ${providers.length} logistics providers`);

    // RFQ
    await safeDelete('rFQResponse');
    await safeDelete('rFQSupplierInvite');
    await safeDelete('rFQ');

    // Production
    await safeDelete('productionSchedule');
    await safeDelete('job');
    await safeDelete('productionOrder');

    // Stocks
    await safeDelete('stockMovement');
    await safeDelete('stock');

    // BOMs
    await safeDelete('bOMSubAssembly');
    await safeDelete('bOMItem');
    await safeDelete('bOM');

    // Equipment
    await safeDelete('equipmentMaintenance');
    await safeDelete('equipment');

    // QC
    await safeDelete('qCResult');
    // qualityInspection might not exist in schema - safeDelete will skip if missing
    await safeDelete('qualityInspection');
    await safeDelete('qCBatch');
    await safeDelete('qCChecklist');
    await safeDelete('qCInstruction');

    // Root entities
    await safeDelete('finishedGood');
    await safeDelete('rawMaterial');
    await safeDelete('supplierRawMaterial');
    await safeDelete('supplierPOC');
    await safeDelete('supplier');
    await safeDelete('warehouse');

    // initialize counters used later to avoid undefined refs
    let stockMovementsCount = 0;

    // --- READ ALL SHEETS FROM SINGLE EXCEL FILE ---
    const sheets = readSheetsFromExcel('seed_data.xlsx');
    const rawMaterialsData = sheets['raw_materials'] || [];
    const suppliersData = sheets['suppliers'] || [];
    const warehousesData = sheets['warehouses'] || [];
    const stocksData = sheets['stock'] || sheets['stocks'] || [];
    const stockMovementsData = sheets['stock_movements'] || [];
    // keep a count variable so final logs don't reference an undefined name
    stockMovementsCount = stockMovementsData.length || 0;
    const equipmentData = sheets['equipment'] || [];
    const finishedGoodsData = sheets['finished_goods'] || [];
    const bomItemsData = sheets['bom_items'] || [];
    const jobsData = sheets['jobs'] || [];
    const invoicesData = sheets['invoices'] || [];
    const paymentsData = sheets['payments'] || [];
    const customersData = sheets['customers'] || []; // <-- Add this line

    // --- CUSTOMERS ---
    let customersCount = 0;
    if (customersData.length > 0) {
      console.log('⏳ Seeding customers...');
      try {
        await prisma.customer.createMany({
          data: customersData.map(row => ({
            customer_id: row.customer_id || undefined,
            name: row.name || row.customer_name || row.email || 'Unknown',
            type: row.type || 'B2B',
            industry: row.industry || null,
            status: row.status || 'ACTIVE',
            rating: row.rating !== undefined ? parseFloat(row.rating) : null,
            credit_score: row.credit_score !== undefined ? parseInt(row.credit_score) : null,
            credit_limit: row.credit_limit !== undefined ? parseFloat(row.credit_limit) : null,
            payment_terms: row.payment_terms || null,
            payment_method: row.payment_method || null,
            email: row.email || null,
            // Fix phone: always string or null
            phone: (row.phone === null || row.phone === undefined)
              ? null
              : (typeof row.phone === 'string'
                ? row.phone
                : String(row.phone)),
            website: row.website || null,
            primary_contact: row.primary_contact || null,
            address: row.address || null,
            city: row.city || null,
            state: row.state || null,
            pincode: row.pincode !== undefined ? String(row.pincode) : null,
            country: row.country || null,
            gst_number: row.gst_number || null,
            pan_number: row.pan_number || null,
            registration_number: row.registration_number || null,
            bank_name: row.bank_name || null,
            account_number: row.account_number || null,
            ifsc_code: row.ifsc_code || null,
            acquisition_source: row.acquisition_source || null,
            assigned_sales_rep: row.assigned_sales_rep || null,
            notes: row.notes || null,
            total_orders: row.total_orders !== undefined ? parseInt(row.total_orders) : 0,
            lifetime_value: row.lifetime_value !== undefined ? parseFloat(row.lifetime_value) : 0,
            created_at: row.created_at ? new Date(row.created_at) : undefined,
            updated_at: row.updated_at ? new Date(row.updated_at) : undefined,
          })),
          skipDuplicates: true
        });
        customersCount = customersData.length;
        console.log(`✅ Created ${customersCount} customers`);
      } catch (error) {
        console.error(`❌ Error creating customers:`, error.message);
      }
    }

    // --- RAW MATERIALS ---
    let rawMaterialsCount = 0;
    let rawMaterialIdMap = {};
    let failedRawMaterials = [];
    if (rawMaterialsData.length > 0) {
      console.log('⏳ Seeding raw materials...');
      let nextRawMaterialId = 1001;
      rawMaterialIdMap = {};
      for (const [idx, row] of rawMaterialsData.entries()) {
        // Assign ID if missing
        if (!row.raw_material_id) row.raw_material_id = String(nextRawMaterialId++);
        // Fill missing fields dynamically
        const data = {
          raw_material_id: row.raw_material_id,
          item_id: row.item_id ?? '-',
          name: row.name ?? row.item_id ?? '-',
          category: row.category ?? '-',
          type: row.type ?? '-',
          uom: row.uom ?? '-',
          moq: row.moq !== undefined && row.moq !== '' ? parseInt(row.moq) : 0,
          specification: row.specification ?? null,
          image: row.image ?? null,
        };
        // Build map for later lookup
        if (data.item_id) rawMaterialIdMap[data.item_id] = data.raw_material_id;
        try {
          await prisma.rawMaterial.create({ data });
          rawMaterialsCount++;
        } catch (error) {
          failedRawMaterials.push({ idx, error: error.message, data });
          console.error(`❌ Error creating raw material at row ${idx}:`, error.message, data);
        }
      }
      console.log(`✅ Created ${rawMaterialsCount} raw materials`);
      if (failedRawMaterials.length > 0) {
        console.warn(`⚠️ Failed to create ${failedRawMaterials.length} raw materials. See logs above for details.`);
      }
    }

    // --- SUPPLIERS ---
    let suppliersCount = 0;
    if (suppliersData.length > 0) {
      console.log('⏳ Seeding suppliers...');
      try {
        await prisma.supplier.createMany({
          data: suppliersData.map(row => ({
            supplier_name: row.supplier_name,
            category: row.category,
            rating: parseFloat(row.rating) || 0,
            on_time_delivery: parseInt(row.on_time_delivery) || 0,
            quality_score: parseInt(row.quality_score) || 0,
            total_orders: parseInt(row.total_orders) || 0,
            total_value: parseFloat(row.total_value) || 0,
            status: row.status || 'ACTIVE',
            email: row.email || null,
            phone: row.phone || null,
            address: row.address || null,
            contact_person: row.contact_person || null,
            lead_time: parseFloat(row.lead_time) || null,
          })),
          skipDuplicates: true
        });
        suppliersCount = suppliersData.length;
        console.log(`✅ Created ${suppliersCount} suppliers`);
      } catch (error) {
        console.error(`❌ Error creating suppliers:`, error.message);
      }
      // POCs and SupplierRawMaterial links must still be done in a loop if needed
    }

    // --- WAREHOUSES ---
    let warehousesCount = 0;
    let warehouseIdMap = {};
    if (warehousesData.length > 0) {
      console.log('⏳ Seeding warehouses...');
      try {
        // Assign sequential IDs for missing location_id
        let nextLocationId = 1001;
        warehousesData.forEach(row => {
          if (!row.location_id) {
            row.location_id = "L" + String(nextLocationId++);
          }
        });
        // Build a map from name to location_id for later lookup
        warehouseIdMap = {};
        warehousesData.forEach(row => {
          if (row.name) warehouseIdMap[row.name] = row.location_id;
        });
        await prisma.warehouse.createMany({
          data: warehousesData.map(row => ({
            location_id: row.location_id,
            name: row.name,
            capacity: parseInt(row.capacity) || 0,
            type: row.type,
            latitude: parseFloat(row.latitude) || null,
            longitude: parseFloat(row.longitude) || null,
          })),
          skipDuplicates: true
        });
        warehousesCount = warehousesData.length;
        console.log(`✅ Created ${warehousesCount} warehouses`);
      } catch (error) {
        console.error(`❌ Error creating warehouses:`, error.message);
      }
    }

    // --- STOCKS ---
    let stocksCount = 0;
    if (stocksData.length > 0) {
      console.log('⏳ Seeding stock from Excel...');
      try {
        // Map stock raw_material_id and location_id using the above maps
        const validStocks = stocksData.map(row => {
          let raw_material_id = row.raw_material_id;
          let location_id = row.location_id;
          // Try to map by item_id if raw_material_id is missing or not found
          if ((!raw_material_id || !Object.values(rawMaterialIdMap).includes(raw_material_id)) && row.item_id && rawMaterialIdMap[row.item_id]) {
            raw_material_id = rawMaterialIdMap[row.item_id];
          }
          // Try to map by warehouse name if location_id is missing or not found
          if ((!location_id || !Object.values(warehouseIdMap).includes(location_id)) && row.warehouse_name && warehouseIdMap[row.warehouse_name]) {
            location_id = warehouseIdMap[row.warehouse_name];
          }
          return {
            ...row,
            raw_material_id,
            location_id
          };
        }).filter(row => row.raw_material_id && row.location_id);
        if (validStocks.length > 0) {
          await prisma.stock.createMany({
            data: validStocks.map(row => ({
              stock_id: row.stock_id || undefined,
              raw_material_id: row.raw_material_id,
              location_id: row.location_id,
              batch_no: row.batch_no,
              live_stock: parseInt(row.live_stock) || 0,
              uom: row.uom,
              expiry: row.expiry ? new Date(row.expiry) : null,
              minimum_level: parseInt(row.minimum_level) || 0,
              maximum_level: parseInt(row.maximum_level) || 0,
              image: row.image || null,
              rate: parseFloat(row.rate) || 0,
              moq: parseInt(row.moq) || 0,
              specification: row.specification || null,
              lead_time: parseFloat(row.lead_time) || null,
            })),
            skipDuplicates: true
          });
          stocksCount = validStocks.length;
          console.log(`✅ Created ${stocksCount} stock records from Excel`);
        }
      } catch (error) {
        console.error(`❌ Error creating stock from Excel:`, error.message);
      }
    }

    // --- CREATE STOCK RECORDS FROM RAW MATERIALS ---
    if (rawMaterialsCount > 0) {
      console.log('⏳ Creating stock records from raw materials...');
      try {
        // Ensure we have at least one warehouse
        let defaultWarehouse = await prisma.warehouse.findFirst();
        if (!defaultWarehouse) {
          defaultWarehouse = await prisma.warehouse.create({
            data: {
              location_id: 'default-warehouse-001',
              name: 'Main Warehouse',
              capacity: 10000,
              type: 'Central',
              latitude: 28.6139,
              longitude: 77.2090,
            }
          });
          console.log('✅ Created default warehouse');
        }

        // Get all raw materials that don't have stock records yet
        const allRawMaterials = await prisma.rawMaterial.findMany();
        const existingStockRawMaterialIds = new Set(
          (await prisma.stock.findMany({ select: { raw_material_id: true } }))
            .map(s => s.raw_material_id)
        );
        
        const rawMaterialsWithoutStock = allRawMaterials.filter(
          rm => !existingStockRawMaterialIds.has(rm.raw_material_id)
        );

        if (rawMaterialsWithoutStock.length > 0) {
          const stockRecords = rawMaterialsWithoutStock.map((rm, idx) => ({
            raw_material_id: rm.raw_material_id,
            location_id: defaultWarehouse.location_id,
            batch_no: `BATCH-${rm.item_id || rm.raw_material_id}-001`,
            live_stock: Math.floor(Math.random() * 1000) + 100, // Random stock between 100-1100
            uom: rm.uom || 'pcs',
            expiry: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
            minimum_level: 50,
            maximum_level: 2000,
            image: null,
            rate: Math.floor(Math.random() * 100) + 10, // Random rate between 10-110
            moq: rm.moq || 10,
            specification: rm.specification,
            lead_time: Math.floor(Math.random() * 14) + 1, // Random lead time 1-14 days
          }));

          // Create in batches to avoid memory issues
          const batchSize = 100;
          let createdStockCount = 0;
          for (let i = 0; i < stockRecords.length; i += batchSize) {
            const batch = stockRecords.slice(i, i + batchSize);
            await prisma.stock.createMany({
              data: batch,
              skipDuplicates: true
            });
            createdStockCount += batch.length;
          }
          
          stocksCount += createdStockCount;
          console.log(`✅ Created ${createdStockCount} stock records from raw materials`);
        }
      } catch (error) {
        console.error(`❌ Error creating stock from raw materials:`, error.message);
      }
    }

    // --- FINISHED GOODS ---
    let finishedGoodsCount = 0;
    if (finishedGoodsData.length > 0) {
      console.log('⏳ Seeding finished goods...');
      try {
        await prisma.finishedGood.createMany({
          data: finishedGoodsData.map(row => ({
            finished_good_id: row.finished_good_id || undefined,
            product_name: row.product_name,
            version: row.version || '1.0',
            status: row.status || 'Active',
            created_by: row.created_by || 'system',
            approved_by: row.approved_by || 'admin@d4workspace.com'
          })),
          skipDuplicates: true
        });
        finishedGoodsCount = finishedGoodsData.length;
        console.log(`✅ Created ${finishedGoodsCount} finished goods`);
      } catch (error) {
        console.error(`❌ Error creating finished goods:`, error.message);
      }
    }

    // --- CREATE BOMS FROM FINISHED GOODS ---
    let bomCount = 0;
    let bomItemsCount = 0;
    if (finishedGoodsCount > 0) {
      console.log('⏳ Creating BOMs from finished goods...');
      try {
        // Get all finished goods and raw materials for BOM creation
        const allFinishedGoods = await prisma.finishedGood.findMany();
        const allRawMaterials = await prisma.rawMaterial.findMany();
        
        if (allRawMaterials.length === 0) {
          console.warn('⚠️ No raw materials found to create BOM items');
        } else {
          // Create BOMs and BOM Items for each finished good
          for (let i = 0; i < allFinishedGoods.length; i++) {
            const fg = allFinishedGoods[i];
            
            // Generate BOM ID in SKU-000001 format
            const bomId = `SKU-${(i + 1).toString().padStart(6, '0')}`;
            
            // Create BOM
            const bom = await prisma.bOM.create({
              data: {
                bom_id: bomId,
                finished_good_id: fg.finished_good_id,
                version: '1.0',
                status: 'Active',
                created_by: 'system',
                approved_by: 'admin@d4workspace.com'
              }
            });
            bomCount++;

            // Create 3-8 random BOM items for each BOM
            const numItems = Math.floor(Math.random() * 6) + 3; // 3-8 items
            const selectedRawMaterials = allRawMaterials
              .sort(() => 0.5 - Math.random()) // Shuffle
              .slice(0, numItems); // Take first numItems

            const bomItems = selectedRawMaterials.map(rm => ({
              bom_id: bomId,
              raw_material_id: rm.raw_material_id,
              raw_material_description: rm.name,
              quantity: Math.floor(Math.random() * 10) + 1, // 1-10 quantity
              uom: rm.uom,
              unit_cost: Math.floor(Math.random() * 100) + 10, // 10-110 cost
              scrap_percent: Math.floor(Math.random() * 5), // 0-4% scrap
            }));

            await prisma.bOMItem.createMany({
              data: bomItems,
              skipDuplicates: true
            });
            bomItemsCount += bomItems.length;

            // Log progress every 100 BOMs
            if ((i + 1) % 100 === 0) {
              console.log(`⏳ Created ${i + 1}/${allFinishedGoods.length} BOMs...`);
            }
          }
          
          console.log(`✅ Created ${bomCount} BOMs with ${bomItemsCount} BOM items from finished goods`);
        }
      } catch (error) {
        console.error(`❌ Error creating BOMs from finished goods:`, error.message);
      }
    }

    // --- EQUIPMENT ---
    let equipmentCount = 0;
    if (equipmentData.length > 0) {
      console.log('⏳ Seeding equipment...');
      try {
        // Build set of valid warehouse location_ids
        const validWarehouseIds = new Set((warehousesData || []).map(w => w.location_id));

        let nextEquipId = 1001;
        let usedCodes = new Set();
        let usedIds = new Set();
        const validEquipmentRows = [];

        equipmentData.forEach((row, idx) => {
          // Assign equipment_id if missing or duplicate
          if (!row.equipment_id || usedIds.has(row.equipment_id)) {
            row.equipment_id = `auto-eq-${nextEquipId++}`;
          }
          usedIds.add(row.equipment_id);

          // Assign equipment_code if missing or duplicate
          if (!row.equipment_code || usedCodes.has(row.equipment_code)) {
            row.equipment_code = `EQ-AUTO-${row.equipment_id}`;
          }
          usedCodes.add(row.equipment_code);

          // Required fields
          if (!row.equipment_name) row.equipment_name = `Equipment ${row.equipment_id}`;
          if (!row.type) row.type = 'UNKNOWN';
          if (!row.status) row.status = 'AVAILABLE';

          // Validate location_id (must be null or in warehouse list)
          if (row.location_id && !validWarehouseIds.has(row.location_id)) {
            row.location_id = null;
          }

          validEquipmentRows.push(row);
        });

        await prisma.equipment.createMany({
          data: validEquipmentRows.map(row => ({
            equipment_id: row.equipment_id,
            equipment_name: row.equipment_name,
            equipment_code: row.equipment_code,
            type: row.type,
            status: row.status,
            manufacturer: row.manufacturer || null,
            model: row.model || null,
            location_id: row.location_id || null,
            department: row.department || null,
            capacity_per_hour: row.capacity_per_hour !== undefined
              ? parseFloat(row.capacity_per_hour)
              : (row.capacity !== undefined ? parseFloat(row.capacity) : null),
            operating_cost_per_hour: row.operating_cost_per_hour !== undefined
              ? parseFloat(row.operating_cost_per_hour)
              : null,
            power_consumption_kw: row.power_consumption_kw !== undefined
              ? parseFloat(row.power_consumption_kw)
              : null,
            installation_date: row.installation_date ? new Date(row.installation_date) : null,
            warranty_expiry_date: row.warranty_expiry_date ? new Date(row.warranty_expiry_date) : null,
            efficiency: row.efficiency !== undefined ? parseFloat(row.efficiency) : null,
            image: row.image || null,
          })),
          skipDuplicates: true
        });
        equipmentCount = validEquipmentRows.length;
        const actualEquipmentCount = await prisma.equipment.count();
        console.log(`✅ Created ${equipmentCount} equipment records (actual in DB: ${actualEquipmentCount})`);
      } catch (error) {
        console.error(`❌ Error creating equipment:`, error.message);
      }
    }

    console.log('✅ Database seeded successfully!');
    console.log(`👤 Admin user: admin@d4workspace.com / admin123`);
    console.log(`👤 Guest user: guest@d4workspace.com / guest123`);
    console.log(`📦 Created ${rawMaterialsCount} raw materials with ${stocksCount} stock records`);
    console.log(`🏭 Created ${finishedGoodsCount} finished goods with ${bomCount} BOMs`);
    console.log(`🔧 Created ${bomItemsCount} BOM items linking finished goods to raw materials`);
    if (
      rawMaterialsCount === 0 &&
      suppliersCount === 0 &&
      warehousesCount === 0 &&
      stocksCount === 0 &&
      stockMovementsCount === 0 &&
      equipmentCount === 0 &&
      finishedGoodsCount === 0 &&
      customersCount === 0
    ) {
      console.log('⚠️  No data was seeded from Excel file. Make sure "seed_data.xlsx" is present in the root directory and sheets are named correctly.');
    }

    // Seed manufacturing finance data
    console.log('\n📊 Seeding Manufacturing Finance data...');
    await seedManufacturingFinance(prisma);
  } catch ( error) {
    console.error('❌ Seeding error:', error);
  } finally {
    await prisma.$disconnect();
  }
}

seed();