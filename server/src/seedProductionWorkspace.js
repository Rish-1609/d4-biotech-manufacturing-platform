import pkg from '@prisma/client';

const { PrismaClient } = pkg;
const prisma = new PrismaClient();

async function seedProductionWorkspace() {
  console.log('🌱 Seeding Production Workspace data...');

  try {
    // Create Production Batches with Stages
    const batches = [
      {
        batch_number: 'BTH-2024-001',
        product_name: 'Paracetamol Tablets 500mg',
        product_code: 'TAB-PARA-500',
        plant_location: 'Plant A - Mumbai',
        target_quantity: 50000,
        current_quantity: 41500,
        uom: 'tablets',
        progress_percentage: 63,
        status: 'in-progress',
        priority: 'high',
        assigned_to: 'David Chen',
        planned_start_date: new Date('2025-12-10'),
        planned_end_date: new Date('2025-12-19'),
        actual_start_date: new Date('2025-12-10'),
        yield_percentage: 96.0,
        created_by: 'admin@aagya.com',
        stages: [
          {
            stage_number: 1,
            stage_name: 'Dispensing',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'john.smith@company.com',
            operator_name: 'John Smith',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-08T03:00:00Z'),
            started_at: new Date('2024-12-02T03:00:00Z'),
            completed_at: new Date('2024-12-08T03:00:00Z'),
            duration_minutes: 180,
            notes: 'All materials dispensed as per BOM. Weight verified.'
          },
          {
            stage_number: 2,
            stage_name: 'Compression',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'david.chen@company.com',
            operator_name: 'David Chen',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-09T03:00:00Z'),
            started_at: new Date('2024-12-08T05:00:00Z'),
            completed_at: new Date('2024-12-09T03:00:00Z'),
            duration_minutes: 420,
            notes: 'Compression parameters within specification.'
          },
          {
            stage_number: 3,
            stage_name: 'Coating',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'emily.wang@company.com',
            operator_name: 'Emily Wang',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-10T05:30:00Z'),
            started_at: new Date('2024-12-09T05:00:00Z'),
            completed_at: new Date('2024-12-10T03:00:00Z'),
            duration_minutes: 360,
            notes: 'Coating uniformity acceptable. Minor viscosity adjustment needed.'
          },
          {
            stage_number: 4,
            stage_name: 'Drying',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'sarah.lee@company.com',
            operator_name: 'Sarah Lee',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-02T05:30:00Z'),
            started_at: new Date('2024-12-10T05:00:00Z'),
            completed_at: new Date('2024-12-03T03:00:00Z'),
            duration_minutes: 240,
            notes: 'Drying completed successfully.'
          },
          {
            stage_number: 5,
            stage_name: 'Compression',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'mike.johnson@company.com',
            operator_name: 'Mike Johnson',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-03T05:30:00Z'),
            started_at: new Date('2024-12-03T05:00:00Z'),
            completed_at: new Date('2024-12-03T12:00:00Z'),
            duration_minutes: 420,
            notes: 'Final compression stage completed.'
          },
          {
            stage_number: 6,
            stage_name: 'Compression',
            stage_type: 'production',
            status: 'in-progress',
            assigned_operator: 'david.chen@company.com',
            operator_name: 'David Chen',
            qc_status: 'pending',
            started_at: new Date('2024-12-04T03:00:00Z'),
            notes: 'In progress - temperature and humidity within limits.'
          },
          {
            stage_number: 7,
            stage_name: 'Coating',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 8,
            stage_name: 'Packaging',
            stage_type: 'production',
            status: 'not-started',
            assigned_operator: 'robert.kim@company.com',
            operator_name: 'Robert Kim',
            qc_status: 'pending'
          }
        ]
      },
      {
        batch_number: 'BTH-2024-002',
        product_name: 'Amoxicillin Capsules 250mg',
        product_code: 'CAP-AMOX-250',
        plant_location: 'Plant A - Mumbai',
        target_quantity: 100000,
        current_quantity: 0,
        uom: 'capsules',
        progress_percentage: 0,
        status: 'planned',
        priority: 'critical',
        assigned_to: 'Emily Wang',
        planned_start_date: new Date('2025-12-12'),
        planned_end_date: new Date('2025-12-18'),
        created_by: 'admin@aagya.com',
        stages: [
          {
            stage_number: 1,
            stage_name: 'Dispensing',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 2,
            stage_name: 'Granulation',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 3,
            stage_name: 'Drying',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 4,
            stage_name: 'Blending',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 5,
            stage_name: 'Encapsulation',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 6,
            stage_name: 'Packaging',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          }
        ]
      },
      {
        batch_number: 'BTH-2024-003',
        product_name: 'Cefuroxime Syrup 100mg/5ml',
        product_code: 'SYR-CEFU-100',
        plant_location: 'Plant B - Hyderabad',
        target_quantity: 25000,
        current_quantity: 25000,
        uom: 'bottles',
        progress_percentage: 100,
        status: 'completed',
        priority: 'medium',
        assigned_to: 'Sarah Lee',
        planned_start_date: new Date('2025-12-08'),
        planned_end_date: new Date('2025-12-16'),
        actual_start_date: new Date('2025-12-08'),
        actual_end_date: new Date('2025-12-16'),
        yield_percentage: 100.0,
        created_by: 'admin@aagya.com',
        stages: [
          {
            stage_number: 1,
            stage_name: 'Dispensing',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'john.smith@company.com',
            operator_name: 'John Smith',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-08T03:00:00Z'),
            started_at: new Date('2024-12-01T03:00:00Z'),
            completed_at: new Date('2024-12-08T03:00:00Z'),
            duration_minutes: 120
          },
          {
            stage_number: 2,
            stage_name: 'Compounding',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'david.chen@company.com',
            operator_name: 'David Chen',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-09T03:00:00Z'),
            started_at: new Date('2024-12-08T05:00:00Z'),
            completed_at: new Date('2024-12-09T03:00:00Z'),
            duration_minutes: 180
          },
          {
            stage_number: 3,
            stage_name: 'Filtration',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'emily.wang@company.com',
            operator_name: 'Emily Wang',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-09T08:00:00Z'),
            started_at: new Date('2024-12-09T05:00:00Z'),
            completed_at: new Date('2024-12-09T08:00:00Z'),
            duration_minutes: 90
          },
          {
            stage_number: 4,
            stage_name: 'Packaging',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'robert.kim@company.com',
            operator_name: 'Robert Kim',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-09T12:00:00Z'),
            started_at: new Date('2024-12-09T09:00:00Z'),
            completed_at: new Date('2024-12-09T12:00:00Z'),
            duration_minutes: 150
          }
        ]
      },
      {
        batch_number: 'BTH-2024-004',
        product_name: 'Ibuprofen Tablets 400mg',
        product_code: 'TAB-IBUP-400',
        plant_location: 'Plant A - Mumbai',
        target_quantity: 75000,
        current_quantity: 72000,
        uom: 'tablets',
        progress_percentage: 40,
        status: 'qc-hold',
        priority: 'high',
        assigned_to: 'Emily Wang',
        planned_start_date: new Date('2025-12-14'),
        planned_end_date: new Date('2025-12-20'),
        actual_start_date: new Date('2025-12-14'),
        yield_percentage: 96.0,
        created_by: 'admin@aagya.com',
        stages: [
          {
            stage_number: 1,
            stage_name: 'Dispensing',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'john.smith@company.com',
            operator_name: 'John Smith',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-08T03:00:00Z'),
            started_at: new Date('2024-12-07T03:00:00Z'),
            completed_at: new Date('2024-12-08T03:00:00Z'),
            duration_minutes: 180
          },
          {
            stage_number: 2,
            stage_name: 'Compression',
            stage_type: 'production',
            status: 'completed',
            assigned_operator: 'david.chen@company.com',
            operator_name: 'David Chen',
            qc_status: 'passed',
            qc_checked_by: 'qc@company.com',
            qc_checked_at: new Date('2024-12-09T03:00:00Z'),
            started_at: new Date('2024-12-08T05:00:00Z'),
            completed_at: new Date('2024-12-09T03:00:00Z'),
            duration_minutes: 420
          },
          {
            stage_number: 3,
            stage_name: 'Coating',
            stage_type: 'production',
            status: 'on-hold',
            assigned_operator: 'emily.wang@company.com',
            operator_name: 'Emily Wang',
            qc_status: 'pending',
            started_at: new Date('2024-12-10T03:00:00Z'),
            notes: 'QC hold initiated - pending investigation. Coating solution viscosity found to be 85 cps instead of 75-80 cps specification'
          },
          {
            stage_number: 4,
            stage_name: 'Drying',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 5,
            stage_name: 'Packaging',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          }
        ],
        deviations: [
          {
            stage_name: 'Coating',
            deviation_type: 'process',
            severity: 'high',
            description: 'Coating solution viscosity found to be 85 cps instead of 75-80 cps specification',
            root_cause: 'Incorrect dilution ratio during coating solution preparation',
            corrective_action: 'Adjusted coating solution viscosity. Re-verification in progress.',
            status: 'open',
            reported_by: 'emily.wang@company.com',
            reported_at: new Date('2024-12-10T05:30:00Z')
          }
        ]
      },
      {
        batch_number: 'BTH-2024-005',
        product_name: 'Ceftriaxone Injection 1g',
        product_code: 'INJ-CEFT-1G',
        plant_location: 'Plant C - Ahmedabad',
        target_quantity: 10000,
        current_quantity: 0,
        uom: 'vials',
        progress_percentage: 0,
        status: 'planned',
        priority: 'low',
        assigned_to: 'Mike Johnson',
        planned_start_date: new Date('2025-12-16'),
        planned_end_date: new Date('2025-12-23'),
        created_by: 'admin@aagya.com',
        stages: [
          {
            stage_number: 1,
            stage_name: 'Dispensing',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 2,
            stage_name: 'Mixing',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 3,
            stage_name: 'Filtration',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 4,
            stage_name: 'Filling',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 5,
            stage_name: 'Lyophilization',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 6,
            stage_name: 'Inspection',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          },
          {
            stage_number: 7,
            stage_name: 'Packaging',
            stage_type: 'production',
            status: 'not-started',
            qc_status: 'pending'
          }
        ]
      }
    ];

    // Create batches with stages
    for (const batchData of batches) {
      const { stages, deviations, ...batchInfo } = batchData;
      
      await prisma.productionBatch.create({
        data: {
          ...batchInfo,
          stages: {
            create: stages
          },
          deviations: deviations ? {
            create: deviations
          } : undefined
        }
      });
      
      console.log(`✓ Created batch ${batchData.batch_number}`);
    }

    // Create Production Releases for completed batches
    const releases = [
      {
        batch_number: 'BTH-2024-003',
        product_name: 'Cefuroxime Syrup 100mg/5ml',
        batch_size: 25000,
        release_status: 'released',
        qa_approved_by: 'qa.manager@company.com',
        qa_approved_at: new Date('2024-12-09T14:00:00Z'),
        qc_approved_by: 'qc.head@company.com',
        qc_approved_at: new Date('2024-12-09T15:00:00Z'),
        released_by: 'admin@aagya.com',
        released_at: new Date('2024-12-09T16:00:00Z'),
        certificate_number: 'COA-2024-0001',
        remarks: 'All QC tests passed. Batch released for distribution.'
      }
    ];

    for (const release of releases) {
      await prisma.productionRelease.create({
        data: release
      });
      console.log(`✓ Created release for ${release.batch_number}`);
    }

    // Add execution logs for stages
    const batch1 = await prisma.productionBatch.findFirst({
      where: { batch_number: 'BTH-2024-001' },
      include: { stages: true }
    });

    if (batch1) {
      const completedStage = batch1.stages.find(s => s.stage_name === 'Coating' && s.status === 'completed');
      if (completedStage) {
        await prisma.stageExecutionLog.create({
          data: {
            stage_id: completedStage.stage_id,
            log_type: 'stage_completed',
            severity: 'info',
            message: 'Coating stage completed successfully with minor viscosity adjustment',
            logged_by: 'emily.wang@company.com',
            logged_at: new Date('2024-12-10T05:30:00Z')
          }
        });
        console.log(`✓ Created execution log for Coating stage`);
      }
    }

    console.log('✅ Production Workspace seeding completed successfully!');
    
  } catch (error) {
    console.error('❌ Error seeding Production Workspace:', error);
    throw error;
  }
}

// Run the seed function
seedProductionWorkspace()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
