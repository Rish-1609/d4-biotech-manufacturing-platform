import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';
import XLSX from 'xlsx';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// POST /api/export - Export data in specified format
router.post('/', authenticateToken, async (req, res) => {
  try {
    const { tables, format, fromDate, toDate, singleSheet } = req.body;

    if (!tables || !Array.isArray(tables) || tables.length === 0) {
      return res.status(400).json({ error: 'Tables array is required' });
    }

    if (!format || !['excel', 'csv'].includes(format)) {
      return res.status(400).json({ error: 'Format must be either "excel" or "csv"' });
    }

    // Build date filter condition
    const buildDateFilter = () => {
      const conditions = [];
      if (fromDate) {
        conditions.push({ gte: new Date(fromDate) });
      }
      if (toDate) {
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999); // End of day
        conditions.push({ lte: endDate });
      }
      
      if (conditions.length === 0) return {};
      
      const dateFilter = conditions.length === 1 ? conditions[0] : { AND: conditions };
      
      return {
        OR: [
          { created_at: dateFilter },
          { updated_at: dateFilter },
          { createdAt: dateFilter },
          { timestamp: dateFilter },
          { date_of_movement: dateFilter },
          { rfq_date: dateFilter },
          { invoice_date: dateFilter },
        ]
      };
    };

    const whereClause = (fromDate || toDate) ? buildDateFilter() : {};

    const exportData = {};

    // Export each requested table
    for (const table of tables) {
      let data = [];
      
      try {
        switch (table) {
          case 'suppliers':
            data = await prisma.supplier.findMany({
              where: whereClause,
              include: {
                pocs: true,
                rawMaterials: {
                  include: {
                    rawMaterial: true
                  }
                }
              }
            });
            // Flatten the data for export
            data = data.map(supplier => ({
              supplier_id: supplier.supplier_id,
              supplier_name: supplier.supplier_name,
              category: supplier.category,
              rating: supplier.rating,
              on_time_delivery: supplier.on_time_delivery,
              quality_score: supplier.quality_score,
              total_orders: supplier.total_orders,
              total_value: supplier.total_value,
              status: supplier.status,
              email: supplier.email,
              phone: supplier.phone,
              address: supplier.address,
              contact_person: supplier.contact_person,
              lead_time: supplier.lead_time,
              raw_materials: supplier.rawMaterials.map(rm => rm.rawMaterial?.name).join(', '),
              pocs: supplier.pocs.map(poc => `${poc.name} (${poc.email})`).join(', '),
              created_at: supplier.created_at,
              updated_at: supplier.updated_at
            }));
            break;

          case 'stock':
            data = await prisma.stock.findMany({
              where: whereClause,
              include: {
                raw_material: true,
                warehouse: true
              }
            });
            data = data.map(stock => ({
              stock_id: stock.stock_id,
              raw_material_id: stock.raw_material.raw_material_id,
              raw_material_name: stock.raw_material.name,
              warehouse_name: stock.warehouse.name,
              batch_no: stock.batch_no,
              live_stock: stock.live_stock,
              uom: stock.uom,
              expiry: stock.expiry,
              minimum_level: stock.minimum_level,
              maximum_level: stock.maximum_level,
              rate: stock.rate,
              moq: stock.moq,
              specification: stock.specification,
              lead_time: stock.lead_time,
              created_at: stock.raw_material.created_at,
              updated_at: stock.raw_material.updated_at
            }));
            break;

          case 'stock_movements':
            // Fix the movement filter to properly handle date filtering
            const movementDateFilter = {};
            if (fromDate || toDate) {
              if (fromDate && toDate) {
                const endDate = new Date(toDate);
                endDate.setHours(23, 59, 59, 999);
                movementDateFilter.date_of_movement = {
                  gte: new Date(fromDate),
                  lte: endDate
                };
              } else if (fromDate) {
                movementDateFilter.date_of_movement = { gte: new Date(fromDate) };
              } else if (toDate) {
                const endDate = new Date(toDate);
                endDate.setHours(23, 59, 59, 999);
                movementDateFilter.date_of_movement = { lte: endDate };
              }
            }
            
            data = await prisma.stockMovement.findMany({
              where: movementDateFilter,
              include: {
                raw_material: true,
                warehouse: true
              }
            });
            data = data.map(movement => ({
              movement_id: movement.movement_id,
              item_id: movement.raw_material.item_id,
              material_name: movement.raw_material.name,
              category: movement.raw_material.category,
              warehouse_name: movement.warehouse.name,
              quantity: movement.quantity,
              live_stock: movement.live_stock,
              punch_in_out: movement.punch_in_out,
              reference: movement.reference,
              user: movement.user,
              from: movement.from,
              to: movement.to,
              time: movement.time,
              date_of_movement: movement.date_of_movement,
              timestamp: movement.timestamp
            }));
            break;

          case 'rfq':
            data = await prisma.rFQ.findMany({
              where: whereClause,
              include: {
                invitedSuppliers: {
                  include: {
                    supplier: true
                  }
                },
                responses: {
                  include: {
                    supplier: true
                  }
                },
                details: true
              }
            });
            data = data.map(rfq => ({
              rfq_id: rfq.rfq_id,
              rfq_number: rfq.rfq_number,
              title: rfq.title,
              status: rfq.status,
              rfq_date: rfq.rfq_date,
              job_number: rfq.job_number,
              submission_deadline: rfq.rfq_submission_deadline,
              expected_delivery_date: rfq.expected_delivery_date,
              delivery_address: rfq.delivery_address,
              suppliers_invited: rfq.invitedSuppliers.length,
              responses_received: rfq.responses.length,
              contact_name: rfq.rfq_contact_name,
              contact_no: rfq.rfq_contact_no,
              remark: rfq.rfq_remark
            }));
            break;

          case 'purchase_orders':
            data = await prisma.purchaseOrder.findMany({
              where: whereClause,
              include: {
                supplier: true,
                rfq: true,
                supplierPOC: true
              }
            });
            data = data.map(po => ({
              po_id: po.po_id,
              po_number: po.po_number,
              supplier_name: po.supplier.supplier_name,
              rfq_number: po.rfq.rfq_number,
              total_amount: po.total_amount,
              delivery_date: po.delivery_date,
              status: po.status,
              supplier_poc: po.supplierPOC?.name,
              created_at: po.created_at
            }));
            break;

          case 'invoices':
            data = await prisma.invoice.findMany({
              where: whereClause,
              include: {
                purchaseOrder: {
                  include: {
                    supplier: true
                  }
                }
              }
            });
            data = data.map(invoice => ({
              invoice_id: invoice.invoice_id,
              invoice_number: invoice.invoice_number,
              po_number: invoice.purchaseOrder.po_number,
              supplier_name: invoice.purchaseOrder.supplier.supplier_name,
              amount: invoice.amount,
              gst_amount: invoice.gst_amount,
              total_amount: invoice.total_amount,
              payment_status: invoice.payment_status,
              invoice_date: invoice.invoice_date
            }));
            break;

          case 'bom':
            data = await prisma.bOM.findMany({
              where: whereClause,
              include: {
                finished_good: true,
                items: {
                  include: {
                    raw_material: true
                  }
                }
              }
            });
            data = data.map(bom => ({
              bom_id: bom.bom_id,
              product_name: bom.finished_good.product_name,
              version: bom.version,
              status: bom.status,
              created_by: bom.created_by,
              approved_by: bom.approved_by,
              items_count: bom.items.length,
              created_at: bom.created_at,
              updated_at: bom.updated_at
            }));
            break;

          case 'production_orders':
            data = await prisma.productionOrder.findMany({
              where: whereClause,
              include: {
                finished_good: true
              }
            });
            data = data.map(order => ({
              order_id: order.order_id,
              order_number: order.order_number,
              product_name: order.finished_good.product_name,
              customer_name: order.customer_name,
              quantity: order.quantity,
              priority: order.priority,
              due_date: order.due_date,
              status: order.status,
              created_by: order.created_by,
              created_at: order.created_at,
              updated_at: order.updated_at
            }));
            break;

          case 'jobs':
            data = await prisma.job.findMany({
              where: whereClause,
              include: {
                production_order: true,
                finished_good: true
              }
            });
            data = data.map(job => ({
              job_id: job.job_id,
              job_number: job.job_number,
              order_number: job.production_order.order_number,
              product_name: job.finished_good.product_name,
              quantity: job.quantity,
              status: job.status,
              created_at: job.created_at,
              updated_at: job.updated_at
            }));
            break;

          case 'equipment':
            data = await prisma.equipment.findMany({
              where: whereClause
            });
            break;

          case 'raw_materials':
            data = await prisma.rawMaterial.findMany({
              where: whereClause
            });
            break;

          case 'warehouses':
            data = await prisma.warehouse.findMany({
              where: whereClause
            });
            break;

          // Master data additions
          case 'customers':
            data = await prisma.customer.findMany({
              where: whereClause,
              include: {
                pocs: true
              }
            });
            data = data.map(c => ({
              customer_id: c.customer_id,
              name: c.name,
              type: c.type,
              industry: c.industry,
              status: c.status,
              rating: c.rating,
              credit_score: c.credit_score,
              credit_limit: c.credit_limit,
              payment_terms: c.payment_terms,
              payment_method: c.payment_method,
              email: c.email,
              phone: c.phone,
              website: c.website,
              primary_contact: c.primary_contact,
              address: c.address,
              city: c.city,
              state: c.state,
              pincode: c.pincode,
              country: c.country,
              gst_number: c.gst_number,
              pan_number: c.pan_number,
              registration_number: c.registration_number,
              total_orders: c.total_orders,
              lifetime_value: c.lifetime_value,
              pocs: c.pocs?.map(p => `${p.name} (${p.email})`).join(', '),
              created_at: c.created_at,
              updated_at: c.updated_at
            }));
            break;

          case 'finished_goods':
            data = await prisma.finishedGood.findMany({
              where: whereClause
            });
            data = data.map(fg => ({
              finished_good_id: fg.finished_good_id,
              product_name: fg.product_name,
              version: fg.version,
              status: fg.status,
              created_by: fg.created_by,
              approved_by: fg.approved_by,
              created_at: fg.created_at,
              updated_at: fg.updated_at
            }));
            break;

          case 'employees':
            data = await prisma.employee.findMany({
              where: whereClause,
              include: {
                documents: true
              }
            });
            data = data.map(emp => ({
              employee_id: emp.employee_id,
              employee_code: emp.employee_code,
              full_name: `${emp.first_name} ${emp.last_name}`,
              email: emp.email,
              phone: emp.phone,
              department: emp.department,
              job_title: emp.job_title,
              employment_status: emp.employment_status,
              employee_type: emp.employee_type,
              hire_date: emp.hire_date,
              reporting_manager: emp.reporting_manager,
              salary: emp.salary,
              work_location: emp.work_location,
              created_at: emp.created_at,
              updated_at: emp.updated_at
            }));
            break;

          case 'logistics_providers':
            data = await prisma.logisticsProvider.findMany({
              where: whereClause
            });
            data = data.map(lp => ({
              provider_id: lp.provider_id,
              name: lp.name,
              type: lp.type,
              rating: lp.rating,
              status: lp.status,
              price_per_trip: lp.price_per_trip,
              contact_email: lp.contact_email,
              contact_phone: lp.contact_phone,
              created_at: lp.created_at
            }));
            break;

          case 'qc_instructions':
            data = await prisma.qCInstruction.findMany({
              where: whereClause
            });
            data = data.map(q => ({
              instruction_id: q.instruction_id,
              sku_code: q.sku_code,
              sku_name: q.sku_name,
              instruction_title: q.instruction_title,
              instruction_type: q.instruction_type,
              instruction_description: q.instruction_description,
              acceptance_criteria: q.acceptance_criteria,
              required_tools: q.required_tools,
              sample_size: q.sample_size,
              inspection_frequency: q.inspection_frequency,
              reference_standards: q.reference_standards,
              created_at: q.created_at,
              updated_at: q.updated_at
            }));
            break;

          case 'qc_checklists':
            data = await prisma.qCChecklist.findMany({
              where: whereClause
            });
            data = data.map(q => ({
              checklist_id: q.checklist_id,
              sku_code: q.sku_code,
              checklist_name: q.checklist_name,
              checklist_type: q.checklist_type,
              priority: q.priority,
              estimated_time: q.estimated_time,
              checklist_description: q.checklist_description,
              applicable_stages: q.applicable_stages,
              created_at: q.created_at,
              updated_at: q.updated_at
            }));
            break;

          case 'bom_items':
            data = await prisma.bOMItem.findMany({
              where: whereClause,
              include: {
                raw_material: true,
                bom: true
              }
            });
            data = data.map(item => ({
              bom_item_id: item.bom_item_id,
              bom_id: item.bom_id,
              raw_material_id: item.raw_material_id,
              raw_material_name: item.raw_material.name,
              quantity: item.quantity,
              uom: item.uom,
              unit_cost: item.unit_cost,
              scrap_percent: item.scrap_percent,
              created_at: item.bom.created_at,
              updated_at: item.bom.updated_at
            }));
            break;

          // Add more comprehensive table cases
          case 'production_schedule':
            data = await prisma.productionSchedule.findMany({
              where: whereClause,
              include: {
                equipment: true,
                job: {
                  include: {
                    production_order: true,
                    finished_good: true
                  }
                },
                finished_good: true
              }
            });
            data = data.map(schedule => ({
              schedule_id: schedule.schedule_id,
              equipment_name: schedule.equipment.equipment_name,
              job_number: schedule.job.job_number,
              order_number: schedule.job.production_order.order_number,
              product_name: schedule.finished_good.product_name,
              balanced_qty_to_process: schedule.balanced_qty_to_process,
              production_planned_qty: schedule.production_planned_qty,
              scheduled_date: schedule.scheduled_date,
              time_from: schedule.time_from,
              time_to: schedule.time_to,
              status: schedule.status,
              created_at: schedule.created_at
            }));
            break;

          case 'qc_batches':
            data = await prisma.qCBatch.findMany({
              where: whereClause,
              include: {
                qc_results: true,
                shipments: true
              }
            });
            data = data.map(batch => ({
              batch_id: batch.batch_id,
              batch_number: batch.batch_number,
              job_id: batch.job_id,
              product_name: batch.product_name,
              sku_code: batch.sku_code,
              size: batch.size,
              submitted: batch.submitted,
              status: batch.status,
              priority: batch.priority,
              assignment: batch.assignment,
              qc_date_time: batch.qc_date_time,
              supervisor: batch.supervisor,
              created_at: batch.created_at,
              updated_at: batch.updated_at
            }));
            break;

          default:
            console.warn(`Unknown table: ${table}`);
            continue;
        }

        exportData[table] = data;
      } catch (error) {
        console.error(`Error exporting table ${table}:`, error);
        exportData[table] = [];
      }
    }

    // Generate file
    if (format === 'excel') {
      const workbook = XLSX.utils.book_new();

      // Column headers for empty datasets so sheets still show attributes
      const TABLE_HEADERS = {
        suppliers: ['supplier_id','supplier_name','category','rating','on_time_delivery','quality_score','total_orders','total_value','status','email','phone','address','contact_person','lead_time','raw_materials','pocs','created_at','updated_at'],
        stock: ['stock_id','item_id','material_name','category','type','warehouse_name','batch_no','live_stock','uom','expiry','minimum_level','maximum_level','rate','moq','specification','lead_time'],
        stock_movements: ['movement_id','item_id','material_name','category','warehouse_name','quantity','live_stock','punch_in_out','reference','user','from','to','time','date_of_movement','timestamp'],
        rfq: ['rfq_id','rfq_number','title','status','rfq_date','job_number','submission_deadline','expected_delivery_date','delivery_address','suppliers_invited','responses_received','contact_name','contact_no','remark'],
        purchase_orders: ['po_id','po_number','supplier_name','rfq_number','total_amount','delivery_date','status','supplier_poc','created_at'],
        invoices: ['invoice_id','invoice_number','po_number','supplier_name','amount','gst_amount','total_amount','payment_status','invoice_date'],
        bom: ['bom_id','product_name','version','status','created_by','approved_by','items_count','created_at','updated_at'],
        production_orders: ['order_id','order_number','product_name','customer_name','quantity','priority','due_date','status','created_by','created_at','updated_at'],
        jobs: ['job_id','job_number','order_number','product_name','quantity','status','created_at','updated_at'],
        equipment: ['equipment_id','equipment_name','equipment_code','type','status','manufacturer','model','location_id','department','capacity_per_hour','operating_cost_per_hour','power_consumption_kw','installation_date','warranty_expiry_date','efficiency','image','created_at'],
        raw_materials: ['raw_material_id','item_id','name','category','type','uom','moq','specification','image'],
        warehouses: ['location_id','name','capacity','type','latitude','longitude'],
        production_schedule: ['schedule_id','equipment_name','job_number','order_number','product_name','balanced_qty_to_process','production_planned_qty','scheduled_date','time_from','time_to','status','created_at'],
        customers: ['customer_id','name','type','industry','status','rating','credit_score','credit_limit','payment_terms','payment_method','email','phone','website','primary_contact','address','city','state','pincode','country','gst_number','pan_number','registration_number','total_orders','lifetime_value','pocs','created_at','updated_at'],
        finished_goods: ['finished_good_id','product_name','version','status','created_by','approved_by','created_at','updated_at'],
        logistics_providers: ['provider_id','name','type','rating','status','price_per_trip','contact_email','contact_phone','created_at'],
        qc_instructions: ['instruction_id','sku_code','sku_name','instruction_title','instruction_type','instruction_description','acceptance_criteria','required_tools','sample_size','inspection_frequency','reference_standards','created_at','updated_at'],
        qc_checklists: ['checklist_id','sku_code','checklist_name','checklist_type','priority','estimated_time','checklist_description','applicable_stages','created_at','updated_at'],
        bom_items: ['bom_item_id','bom_id','raw_material_id','raw_material_name','quantity','uom','unit_cost','scrap_percent','created_at','updated_at'],
        qc_batches: ['batch_id','batch_number','job_id','product_name','sku_code','size','submitted','status','priority','assignment','qc_date_time','supervisor','created_at','updated_at']
      };

      if (singleSheet) {
        // Combine all rows into a single sheet with table_name indicator
        let combinedRows = [];
        Object.entries(exportData).forEach(([tableName, data]) => {
          if (Array.isArray(data) && data.length > 0) {
            combinedRows = combinedRows.concat(data.map(row => ({ table_name: tableName, ...row })));
          }
        });

        if (combinedRows.length === 0) {
          combinedRows = [{ message: 'No data found for selected criteria' }];
        }

        const worksheet = XLSX.utils.json_to_sheet(combinedRows);
        XLSX.utils.book_append_sheet(workbook, worksheet, 'all_master');
      } else {
        Object.entries(exportData).forEach(([tableName, data]) => {
          if (data.length > 0) {
            const worksheet = XLSX.utils.json_to_sheet(data);
            XLSX.utils.book_append_sheet(workbook, worksheet, tableName);
          } else {
            const headers = TABLE_HEADERS[tableName] || [];
            if (headers.length > 0) {
              const worksheet = XLSX.utils.aoa_to_sheet([headers]);
              XLSX.utils.book_append_sheet(workbook, worksheet, tableName);
            } else {
              const worksheet = XLSX.utils.json_to_sheet([]);
              XLSX.utils.book_append_sheet(workbook, worksheet, tableName);
            }
          }
        });
      }

      // Ensure at least one sheet exists
      if (workbook.SheetNames.length === 0) {
        const emptyWorksheet = XLSX.utils.json_to_sheet([{ message: 'No data found for selected criteria' }]);
        XLSX.utils.book_append_sheet(workbook, emptyWorksheet, 'Export_Info');
      }

      const buffer = XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });

      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=d4_export.xlsx');
      res.send(buffer);
    } else {
      // For CSV, create separate files for each table or combine
      let csvData = [];
      Object.entries(exportData).forEach(([tableName, data]) => {
        if (data.length > 0) {
          // Add table identifier for combined CSV
          const dataWithTable = data.map(row => ({ table_name: tableName, ...row }));
          csvData = csvData.concat(dataWithTable);
        }
      });

      if (csvData.length === 0) {
        return res.status(404).json({ error: 'No data found for export' });
      }

      const headers = Object.keys(csvData[0]).join(',');
      const rows = csvData.map(row => 
        Object.values(row).map(value => {
          if (value === null || value === undefined) return '';
          const stringValue = String(value);
          return stringValue.includes(',') || stringValue.includes('"') || stringValue.includes('\n') 
            ? `"${stringValue.replace(/"/g, '""')}"` 
            : stringValue;
        }).join(',')
      );
      const csv = [headers, ...rows].join('\n');

      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename=d4_export.csv');
      res.send(csv);
    }

  } catch (error) {
    console.error('Export error:', error);
    res.status(500).json({ error: 'Failed to export data', message: error.message });
  }
});

export default router;

