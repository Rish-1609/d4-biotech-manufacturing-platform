import pkg from '@prisma/client';
import { randomUUID } from 'crypto';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedEquipmentAndMaintenance() {
  try {
    console.log('🏭 Starting Equipment and Maintenance Seeding...\n');

    // Clear existing equipment and maintenance
    console.log('🗑️  Clearing existing equipment and maintenance data...');
    await prisma.equipmentmaintenance.deleteMany({});
    await prisma.equipment.deleteMany({});
    console.log('✅ Cleared existing data\n');

    // Get the first warehouse/location
    const warehouse = await prisma.warehouse.findFirst();
    if (!warehouse) {
      console.log('❌ No warehouse found. Please seed warehouses first.');
      return;
    }

    // Define equipment data based on pharmaceutical manufacturing
    const equipmentData = [
      {
        equipment_id: randomUUID(),
        equipment_code: 'TAB-PRESS-001',
        equipment_name: 'High-Speed Tablet Press Machine',
        type: 'TABLET PRESS',
        status: 'RUNNING',
        manufacturer: 'Fette Compacting',
        model: 'P3200i',
        location_id: warehouse.location_id,
        department: 'Solid Dosage Production',
        capacity_per_hour: 250000,
        operating_cost_per_hour: 120.50,
        power_consumption_kw: 45.5,
        installation_date: new Date('2022-03-15'),
        warranty_expiry_date: new Date('2027-03-15'),
        efficiency: 94.5,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'CAP-FILL-001',
        equipment_name: 'Automatic Capsule Filling Machine',
        type: 'CAPSULE FILLING MACHINE',
        status: 'AVAILABLE',
        manufacturer: 'IMA',
        model: 'Zanasi AZ 60',
        location_id: warehouse.location_id,
        department: 'Capsule Production',
        capacity_per_hour: 60000,
        operating_cost_per_hour: 85.00,
        power_consumption_kw: 32.0,
        installation_date: new Date('2021-08-20'),
        warranty_expiry_date: new Date('2026-08-20'),
        efficiency: 92.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'REACTOR-001',
        equipment_name: 'Jacketed Glass Reactor',
        type: 'REACTOR',
        status: 'RUNNING',
        manufacturer: 'Pfaudler',
        model: 'Glasteel 500L',
        location_id: warehouse.location_id,
        department: 'API Synthesis',
        capacity_per_hour: 100,
        operating_cost_per_hour: 150.00,
        power_consumption_kw: 55.0,
        installation_date: new Date('2020-11-10'),
        warranty_expiry_date: new Date('2025-11-10'),
        efficiency: 91.5,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'COAT-001',
        equipment_name: 'Film Coating Machine',
        type: 'COATING MACHINE',
        status: 'AVAILABLE',
        manufacturer: 'GEA',
        model: 'Accela-Cota 60',
        location_id: warehouse.location_id,
        department: 'Coating Department',
        capacity_per_hour: 1800,
        operating_cost_per_hour: 95.00,
        power_consumption_kw: 38.0,
        installation_date: new Date('2021-05-12'),
        warranty_expiry_date: new Date('2026-05-12'),
        efficiency: 93.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'MIX-001',
        equipment_name: 'High Shear Mixer',
        type: 'MIXER',
        status: 'AVAILABLE',
        manufacturer: 'Lodige',
        model: 'MGT 500',
        location_id: warehouse.location_id,
        department: 'Granulation',
        capacity_per_hour: 500,
        operating_cost_per_hour: 75.00,
        power_consumption_kw: 28.5,
        installation_date: new Date('2022-01-20'),
        warranty_expiry_date: new Date('2027-01-20'),
        efficiency: 95.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'DRY-001',
        equipment_name: 'Fluid Bed Dryer',
        type: 'DRYER',
        status: 'MAINTENANCE',
        manufacturer: 'Glatt',
        model: 'GPCG 120',
        location_id: warehouse.location_id,
        department: 'Drying Section',
        capacity_per_hour: 300,
        operating_cost_per_hour: 110.00,
        power_consumption_kw: 42.0,
        installation_date: new Date('2020-09-05'),
        warranty_expiry_date: new Date('2025-09-05'),
        efficiency: 88.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'PACK-001',
        equipment_name: 'Blister Packaging Machine',
        type: 'PACKAGING MACHINE',
        status: 'RUNNING',
        manufacturer: 'Uhlmann',
        model: 'UPS 3 ET',
        location_id: warehouse.location_id,
        department: 'Packaging',
        capacity_per_hour: 400,
        operating_cost_per_hour: 90.00,
        power_consumption_kw: 35.0,
        installation_date: new Date('2021-12-01'),
        warranty_expiry_date: new Date('2026-12-01'),
        efficiency: 94.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'GRAN-001',
        equipment_name: 'Rapid Mixer Granulator',
        type: 'GRANULATOR',
        status: 'AVAILABLE',
        manufacturer: 'Diosna',
        model: 'P250',
        location_id: warehouse.location_id,
        department: 'Granulation',
        capacity_per_hour: 250,
        operating_cost_per_hour: 70.00,
        power_consumption_kw: 25.0,
        installation_date: new Date('2022-04-15'),
        warranty_expiry_date: new Date('2027-04-15'),
        efficiency: 92.5,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'HPLC-001',
        equipment_name: 'HPLC System',
        type: 'ANALYTICAL INSTRUMENT',
        status: 'AVAILABLE',
        manufacturer: 'Agilent',
        model: '1260 Infinity II',
        location_id: warehouse.location_id,
        department: 'Quality Control Lab',
        capacity_per_hour: 12,
        operating_cost_per_hour: 50.00,
        power_consumption_kw: 2.5,
        installation_date: new Date('2023-01-10'),
        warranty_expiry_date: new Date('2028-01-10'),
        efficiency: 98.0,
      },
      {
        equipment_id: randomUUID(),
        equipment_code: 'CNC-001',
        equipment_name: 'CNC Milling Machine',
        type: 'CNC MACHINE',
        status: 'AVAILABLE',
        manufacturer: 'Haas Automation',
        model: 'VF-2SS',
        location_id: warehouse.location_id,
        department: 'Tooling & Maintenance',
        capacity_per_hour: 50,
        operating_cost_per_hour: 65.00,
        power_consumption_kw: 22.0,
        installation_date: new Date('2021-06-01'),
        warranty_expiry_date: new Date('2026-06-01'),
        efficiency: 90.0,
      },
    ];

    console.log(`📋 Creating ${equipmentData.length} equipment records...\n`);

    const createdEquipment = [];
    for (const equip of equipmentData) {
      const created = await prisma.equipment.create({
        data: equip,
      });
      createdEquipment.push(created);
      console.log(`✅ Created: ${created.equipment_name} (${created.equipment_code})`);
    }

    console.log(`\n✅ Successfully created ${createdEquipment.length} equipment records!\n`);

    // Now create maintenance schedules
    console.log('🔧 Creating Maintenance Schedules...\n');

    const maintenanceData = [
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[0].equipment_id, // Tablet Press
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'High',
        scheduled_date: new Date('2025-12-20'),
        assigned_to: 'John Smith',
        description: 'Quarterly preventive maintenance - check punches, dies, and lubrication system',
        parts_cost: 1500.00,
        labor_cost: 800.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[1].equipment_id, // Capsule Filling
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Medium',
        scheduled_date: new Date('2025-12-25'),
        assigned_to: 'David Chen',
        description: 'Monthly inspection of dosing discs and cleaning of filling mechanism',
        parts_cost: 800.00,
        labor_cost: 600.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[2].equipment_id, // Reactor
        maintenance_type: 'Corrective',
        category: 'Electrical',
        priority: 'High',
        scheduled_date: new Date('2025-12-18'),
        assigned_to: 'Emily Wang',
        description: 'Temperature controller calibration and heating element inspection',
        parts_cost: 2200.00,
        labor_cost: 1200.00,
        external_service_cost: 500.00,
        status: 'In Progress',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[3].equipment_id, // Coating Machine
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Medium',
        scheduled_date: new Date('2025-12-28'),
        assigned_to: 'Michael Brown',
        description: 'Spray nozzle cleaning and air pressure system check',
        parts_cost: 650.00,
        labor_cost: 450.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[4].equipment_id, // High Shear Mixer
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Medium',
        scheduled_date: new Date('2025-12-22'),
        assigned_to: 'John Smith',
        description: 'Blade inspection, seal replacement, and gearbox oil change',
        parts_cost: 900.00,
        labor_cost: 700.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[5].equipment_id, // Fluid Bed Dryer
        maintenance_type: 'Corrective',
        category: 'Electrical',
        priority: 'High',
        scheduled_date: new Date('2025-12-16'),
        assigned_to: 'Emily Wang',
        description: 'URGENT: Filter bags replacement and blower motor repair',
        parts_cost: 3500.00,
        labor_cost: 1500.00,
        external_service_cost: 800.00,
        status: 'In Progress',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[6].equipment_id, // Blister Packaging
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Low',
        scheduled_date: new Date('2025-12-30'),
        assigned_to: 'David Chen',
        description: 'Monthly cleaning and sealing element inspection',
        parts_cost: 500.00,
        labor_cost: 400.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[7].equipment_id, // Granulator
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Medium',
        scheduled_date: new Date('2025-12-24'),
        assigned_to: 'Michael Brown',
        description: 'Impeller and chopper blade sharpening and alignment',
        parts_cost: 700.00,
        labor_cost: 550.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[8].equipment_id, // HPLC
        maintenance_type: 'Calibration',
        category: 'Calibration',
        priority: 'High',
        scheduled_date: new Date('2025-12-19'),
        assigned_to: 'Emily Wang',
        description: 'Annual calibration and detector lamp replacement',
        parts_cost: 1200.00,
        labor_cost: 900.00,
        external_service_cost: 1500.00,
        status: 'Scheduled',
      },
      {
        maintenance_id: randomUUID(),
        equipment_id: createdEquipment[9].equipment_id, // CNC
        maintenance_type: 'Preventive',
        category: 'Mechanical',
        priority: 'Low',
        scheduled_date: new Date('2026-01-05'),
        assigned_to: 'John Smith',
        description: 'Spindle lubrication and way covers inspection',
        parts_cost: 600.00,
        labor_cost: 500.00,
        external_service_cost: 0,
        status: 'Scheduled',
      },
    ];

    const createdMaintenance = [];
    for (const maint of maintenanceData) {
      const created = await prisma.equipmentmaintenance.create({
        data: maint,
      });
      createdMaintenance.push(created);
      console.log(`✅ Scheduled ${created.maintenance_type} maintenance for ${created.equipment_id}`);
    }

    console.log(`\n✅ Successfully created ${createdMaintenance.length} maintenance schedules!\n`);

    // Print summary
    console.log('📊 SEEDING SUMMARY:');
    console.log('═'.repeat(50));
    console.log(`Total Equipment Created: ${createdEquipment.length}`);
    console.log(`Total Maintenance Schedules: ${createdMaintenance.length}`);
    console.log('');
    console.log('Equipment by Status:');
    const statusCount = createdEquipment.reduce((acc, eq) => {
      acc[eq.status] = (acc[eq.status] || 0) + 1;
      return acc;
    }, {});
    Object.entries(statusCount).forEach(([status, count]) => {
      console.log(`  ${status}: ${count}`);
    });
    console.log('');
    console.log('Maintenance by Priority:');
    const priorityCount = createdMaintenance.reduce((acc, m) => {
      acc[m.priority] = (acc[m.priority] || 0) + 1;
      return acc;
    }, {});
    Object.entries(priorityCount).forEach(([priority, count]) => {
      console.log(`  ${priority}: ${count}`);
    });
    console.log('═'.repeat(50));
    console.log('\n✨ Equipment and Maintenance seeding completed successfully!\n');

  } catch (error) {
    console.error('❌ Error seeding equipment:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

seedEquipmentAndMaintenance()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
