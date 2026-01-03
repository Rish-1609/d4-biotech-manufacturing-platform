import express from 'express';
import pkg from '@prisma/client';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper function to generate task number
const generateTaskNumber = async () => {
  const currentYear = new Date().getFullYear();
  const lastTask = await prisma.qATask.findFirst({
    where: {
      task_number: { startsWith: `QA-${currentYear}-` }
    },
    orderBy: { created_at: 'desc' }
  });

  let nextNumber = 1;
  if (lastTask && lastTask.task_number) {
    const match = lastTask.task_number.match(/QA-\d{4}-(\d{3})$/);
    if (match) {
      nextNumber = parseInt(match[1], 10) + 1;
    }
  }

  return `QA-${currentYear}-${String(nextNumber).padStart(3, '0')}`;
};

// Get QA overview stats
router.get('/overview', async (req, res) => {
  try {
    const [
      totalTasks,
      inProgressTasks,
      completedTasks,
      criticalTasks,
      totalEmployees,
      availableEmployees,
      busyEmployees,
      avgWorkload
    ] = await Promise.all([
      prisma.qATask.count(),
      prisma.qATask.count({ where: { status: 'IN_PROGRESS' } }),
      prisma.qATask.count({ where: { status: 'COMPLETED' } }),
      prisma.qATask.count({ where: { priority: 'CRITICAL', status: { not: 'COMPLETED' } } }),
      prisma.qAAssignment.count(),
      prisma.qAAssignment.count({ where: { status: 'AVAILABLE' } }),
      prisma.qAAssignment.count({ where: { status: 'BUSY' } }),
      prisma.qAAssignment.aggregate({ _avg: { workload_percentage: true } })
    ]);

    res.json({
      success: true,
      data: {
        totalTasks,
        inProgressTasks,
        completedTasks,
        criticalTasks,
        totalEmployees,
        availableEmployees,
        busyEmployees,
        avgWorkload: Math.round(avgWorkload._avg.workload_percentage || 0)
      }
    });
  } catch (error) {
    console.error('Error fetching QA overview:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch QA overview' });
  }
});

// Get all QA tasks
router.get('/tasks', async (req, res) => {
  try {
    const { status, priority, category, assigned_to } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;
    if (assigned_to) where.assigned_to = assigned_to;

    const tasks = await prisma.qATask.findMany({
      where,
      orderBy: [
        { priority: 'desc' },
        { due_date: 'asc' },
        { created_at: 'desc' }
      ]
    });

    // Collect material_ids and fetch names in batch
    const materialIds = Array.from(new Set(tasks.map(t => t.material_id).filter(Boolean)));
    let materialMap = {};
    if (materialIds.length > 0) {
      const materials = await prisma.qCMaterial.findMany({
        where: { qc_material_id: { in: materialIds } },
        select: { qc_material_id: true, material_name: true }
      });
      materialMap = materials.reduce((m, mat) => {
        m[mat.qc_material_id] = mat.material_name;
        return m;
      }, {});
    }

    // Group: parse checklist items and attach material_name
    const tasksWithChecklist = tasks.map(task => ({
      ...task,
      checklist_items: task.checklist_items ? JSON.parse(task.checklist_items) : [],
      calendar_tags: task.calendar_tags ? JSON.parse(task.calendar_tags) : [],
      material_name: task.material_id ? (materialMap[task.material_id] || null) : null
    }));

    res.json({ success: true, data: tasksWithChecklist });
  } catch (error) {
    console.error('Error fetching QA tasks:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch QA tasks' });
  }
});

// Create new QA task
router.post('/tasks', async (req, res) => {
  try {
    const task_number = await generateTaskNumber();
    const {
      title,
      description,
      category,
      priority,
      assigned_to,
      assigned_employee,
      department,
      due_date,
      estimated_hours,
      risk_level,
      checklist_items,
      material_id,
      // New calendar and recurring fields
      scheduled_date,
      is_recurring,
      recurrence_pattern,
      recurrence_interval,
      recurrence_end_date,
      calendar_tags,
      // Enhanced task update fields
      notes,
      bmr_number,
      bpr_number,
      po_number,
      equipment_number
    } = req.body;

    const taskData = {
      task_number,
      title,
      description,
      category,
      priority,
      assigned_to,
      assigned_employee,
      department,
      due_date: due_date ? new Date(due_date) : null,
      estimated_hours: estimated_hours ? parseInt(estimated_hours) : 1,
      risk_level,
      checklist_items: checklist_items ? JSON.stringify(checklist_items) : null,
      material_id: material_id || null,
      scheduled_date: scheduled_date ? new Date(scheduled_date) : null,
      is_recurring: is_recurring || false,
      recurrence_pattern: recurrence_pattern || null,
      recurrence_interval: recurrence_interval ? parseInt(recurrence_interval) : null,
      recurrence_end_date: recurrence_end_date ? new Date(recurrence_end_date) : null,
      calendar_tags: calendar_tags ? JSON.stringify(calendar_tags) : null,
      // Enhanced fields
      notes: notes || null,
      bmr_number: bmr_number || null,
      bpr_number: bpr_number || null,
      po_number: po_number || null,
      equipment_number: equipment_number || null,
      created_by: req.body.created_by || 'Current User'
    };

    const task = await prisma.qATask.create({ data: taskData });

    // Handle recurring task creation
    if (is_recurring && recurrence_pattern) {
      await createRecurringTasks(task);
    }

    // Enrich response with material_name if available
    let material_name = null;
    if (task.material_id) {
      const mat = await prisma.qCMaterial.findUnique({
        where: { qc_material_id: task.material_id },
        select: { material_name: true }
      });
      material_name = mat?.material_name || null;
    }

    // Update assigned employee's workload
    if (assigned_employee) {
      await updateEmployeeWorkload(assigned_employee);
    }

    res.json({ success: true, data: { ...task, material_name } });
  } catch (error) {
    console.error('Error creating QA task:', error);
    res.status(500).json({ success: false, error: 'Failed to create QA task' });
  }
});

// Update QA task
router.put('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    
    if (updateData.due_date) {
      updateData.due_date = new Date(updateData.due_date);
    }
    
    if (updateData.scheduled_date) {
      updateData.scheduled_date = new Date(updateData.scheduled_date);
    }
    
    if (updateData.recurrence_end_date) {
      updateData.recurrence_end_date = new Date(updateData.recurrence_end_date);
    }
    
    if (updateData.checklist_items) {
      updateData.checklist_items = JSON.stringify(updateData.checklist_items);
    }
    
    if (updateData.calendar_tags) {
      updateData.calendar_tags = JSON.stringify(updateData.calendar_tags);
    }

    if (updateData.estimated_hours) {
      updateData.estimated_hours = parseInt(updateData.estimated_hours);
    }

    if (updateData.recurrence_interval) {
      updateData.recurrence_interval = parseInt(updateData.recurrence_interval);
    }

    // Handle new enhanced fields
    if (updateData.notes !== undefined) {
      updateData.notes = updateData.notes || null;
    }
    if (updateData.bmr_number !== undefined) {
      updateData.bmr_number = updateData.bmr_number || null;
    }
    if (updateData.bpr_number !== undefined) {
      updateData.bpr_number = updateData.bpr_number || null;
    }
    if (updateData.po_number !== undefined) {
      updateData.po_number = updateData.po_number || null;
    }
    if (updateData.equipment_number !== undefined) {
      updateData.equipment_number = updateData.equipment_number || null;
    }

    if (updateData.progress_percentage !== undefined) {
      updateData.progress_percentage = parseInt(updateData.progress_percentage);
      
      // Auto-update status based on progress
      if (updateData.progress_percentage === 0) {
        updateData.status = 'NOT_STARTED';
      } else if (updateData.progress_percentage === 100) {
        updateData.status = 'COMPLETED';
      } else {
        updateData.status = 'IN_PROGRESS';
      }
    }

    const oldTask = await prisma.qATask.findUnique({ where: { task_id: id } });
    
    const updatedTask = await prisma.qATask.update({
      where: { task_id: id },
      data: {
        ...updateData,
        updated_at: new Date()
      }
    });

    // Enrich updated task with material_name
    let material_name = null;
    if (updatedTask.material_id) {
      const mat = await prisma.qCMaterial.findUnique({
        where: { qc_material_id: updatedTask.material_id },
        select: { material_name: true }
      });
      material_name = mat?.material_name || null;
    }

    // Update workload if assignment changed
    if (oldTask.assigned_employee !== updatedTask.assigned_employee) {
      if (oldTask.assigned_employee) {
        await updateEmployeeWorkload(oldTask.assigned_employee);
      }
      if (updatedTask.assigned_employee) {
        await updateEmployeeWorkload(updatedTask.assigned_employee);
      }
    }

    res.json({ success: true, data: { ...updatedTask, material_name } });
  } catch (error) {
    console.error('Error updating QA task:', error);
    res.status(500).json({ success: false, error: 'Failed to update QA task' });
  }
});

// Delete QA task
router.delete('/tasks/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const task = await prisma.qATask.findUnique({ where: { task_id: id } });
    if (!task) {
      return res.status(404).json({ success: false, error: 'Task not found' });
    }

    await prisma.qATask.delete({ where: { task_id: id } });

    // Update assigned employee's workload
    if (task.assigned_employee) {
      await updateEmployeeWorkload(task.assigned_employee);
    }

    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error) {
    console.error('Error deleting QA task:', error);
    res.status(500).json({ success: false, error: 'Failed to delete QA task' });
  }
});

// Get all QA assignments (employees)
router.get('/assignments', async (req, res) => {
  try {
    const { status, department, role } = req.query;
    const where = {};
    
    if (status) where.status = status;
    if (department) where.department = department;
    if (role) where.role = role;

    const assignments = await prisma.qAAssignment.findMany({
      where,
      orderBy: { employee_name: 'asc' }
    });

    // Parse skills and certifications for each assignment
    const assignmentsWithParsedData = assignments.map(assignment => ({
      ...assignment,
      skills: assignment.skills ? JSON.parse(assignment.skills) : [],
      certifications: assignment.certifications ? JSON.parse(assignment.certifications) : []
    }));

    res.json({ success: true, data: assignmentsWithParsedData });
  } catch (error) {
    console.error('Error fetching QA assignments:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch QA assignments' });
  }
});

// Create new QA assignment (employee)
router.post('/assignments', async (req, res) => {
  try {
    const {
      employee_name,
      email,
      role,
      department,
      location,
      shift,
      experience_level,
      skills,
      certifications,
      next_training_due
    } = req.body;

    const assignment = await prisma.qAAssignment.create({
      data: {
        employee_name,
        email,
        role,
        department,
        location,
        shift,
        experience_level,
        skills: skills ? JSON.stringify(skills) : null,
        certifications: certifications ? JSON.stringify(certifications) : null,
        next_training_due: next_training_due ? new Date(next_training_due) : null
      }
    });

    res.json({ success: true, data: assignment });
  } catch (error) {
    console.error('Error creating QA assignment:', error);
    res.status(500).json({ success: false, error: 'Failed to create QA assignment' });
  }
});

// Update QA assignment
router.put('/assignments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };
    
    if (updateData.skills) {
      updateData.skills = JSON.stringify(updateData.skills);
    }
    
    if (updateData.certifications) {
      updateData.certifications = JSON.stringify(updateData.certifications);
    }
    
    if (updateData.next_training_due) {
      updateData.next_training_due = new Date(updateData.next_training_due);
    }

    const updatedAssignment = await prisma.qAAssignment.update({
      where: { assignment_id: id },
      data: {
        ...updateData,
        updated_at: new Date()
      }
    });

    res.json({ success: true, data: updatedAssignment });
  } catch (error) {
    console.error('Error updating QA assignment:', error);
    res.status(500).json({ success: false, error: 'Failed to update QA assignment' });
  }
});

// Delete QA assignment
router.delete('/assignments/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    await prisma.qAAssignment.delete({ where: { assignment_id: id } });

    res.json({ success: true, message: 'Assignment deleted successfully' });
  } catch (error) {
    console.error('Error deleting QA assignment:', error);
    res.status(500).json({ success: false, error: 'Failed to delete QA assignment' });
  }
});

// Helper function to update employee workload
async function updateEmployeeWorkload(employeeName) {
  try {
    const [activeTasks, completedTasks] = await Promise.all([
      prisma.qATask.count({
        where: {
          assigned_employee: employeeName,
          status: { in: ['NOT_STARTED', 'IN_PROGRESS', 'ON_HOLD'] }
        }
      }),
      prisma.qATask.count({
        where: {
          assigned_employee: employeeName,
          status: 'COMPLETED'
        }
      })
    ]);

    // Calculate workload percentage (rough estimate based on active tasks)
    const workloadPercentage = Math.min(activeTasks * 25, 100); // Each task = 25% workload, max 100%
    
    // Determine status
    let status = 'AVAILABLE';
    if (workloadPercentage >= 75) {
      status = 'BUSY';
    } else if (workloadPercentage === 0) {
      status = 'AVAILABLE';
    } else {
      status = 'BUSY';
    }

    await prisma.qAAssignment.updateMany({
      where: { employee_name: employeeName },
      data: {
        active_tasks: activeTasks,
        completed_tasks: completedTasks,
        workload_percentage: workloadPercentage,
        status: status
      }
    });
  } catch (error) {
    console.error('Error updating employee workload:', error);
  }
}

// Helper function to create recurring tasks
async function createRecurringTasks(parentTask) {
  try {
    const { 
      recurrence_pattern, 
      recurrence_interval, 
      recurrence_end_date, 
      scheduled_date 
    } = parentTask;

    if (!scheduled_date || !recurrence_pattern) return;

    const startDate = new Date(scheduled_date);
    const endDate = recurrence_end_date ? new Date(recurrence_end_date) : new Date(Date.now() + 365 * 24 * 60 * 60 * 1000); // 1 year default
    const interval = recurrence_interval || 1;
    
    const recurringTasks = [];
    let currentDate = new Date(startDate);

    // Generate recurring task dates
    while (currentDate <= endDate && recurringTasks.length < 52) { // Limit to 52 occurrences
      // Skip the first occurrence (already created as parent)
      if (currentDate.getTime() !== startDate.getTime()) {
        const taskNumber = await generateTaskNumber();
        
        recurringTasks.push({
          task_number: taskNumber,
          title: parentTask.title,
          description: parentTask.description,
          category: parentTask.category,
          priority: parentTask.priority,
          assigned_to: parentTask.assigned_to,
          assigned_employee: parentTask.assigned_employee,
          department: parentTask.department,
          due_date: new Date(currentDate),
          scheduled_date: new Date(currentDate),
          estimated_hours: parentTask.estimated_hours,
          risk_level: parentTask.risk_level,
          material_id: parentTask.material_id,
          is_recurring: false, // Child tasks are not recurring
          parent_task_id: parentTask.task_id,
          calendar_tags: parentTask.calendar_tags,
          checklist_items: parentTask.checklist_items,
          // Enhanced fields for recurring tasks
          notes: parentTask.notes,
          bmr_number: parentTask.bmr_number,
          bpr_number: parentTask.bpr_number,
          po_number: parentTask.po_number,
          equipment_number: parentTask.equipment_number,
          created_by: parentTask.created_by
        });
      }

      // Calculate next occurrence
      switch (recurrence_pattern) {
        case 'daily':
          currentDate.setDate(currentDate.getDate() + interval);
          break;
        case 'weekly':
          currentDate.setDate(currentDate.getDate() + (7 * interval));
          break;
        case 'monthly':
          currentDate.setMonth(currentDate.getMonth() + interval);
          break;
        case 'yearly':
          currentDate.setFullYear(currentDate.getFullYear() + interval);
          break;
        default:
          break;
      }
    }

    // Create all recurring tasks in batch
    if (recurringTasks.length > 0) {
      await prisma.qATask.createMany({
        data: recurringTasks,
        skipDuplicates: true
      });
    }
  } catch (error) {
    console.error('Error creating recurring tasks:', error);
  }
}

// Get calendar view of tasks
router.get('/calendar', async (req, res) => {
  try {
    const { start_date, end_date, category, assigned_to } = req.query;
    
    const where = {};
    
    if (start_date && end_date) {
      where.OR = [
        {
          scheduled_date: {
            gte: new Date(start_date),
            lte: new Date(end_date)
          }
        },
        {
          due_date: {
            gte: new Date(start_date),
            lte: new Date(end_date)
          }
        }
      ];
    }
    
    if (category) where.category = category;
    if (assigned_to) where.assigned_to = assigned_to;

    const tasks = await prisma.qATask.findMany({
      where,
      orderBy: [
        { scheduled_date: 'asc' },
        { due_date: 'asc' },
        { created_at: 'desc' }
      ]
    });

    // Parse calendar tags and checklist items
    const calendarTasks = tasks.map(task => ({
      ...task,
      calendar_tags: task.calendar_tags ? JSON.parse(task.calendar_tags) : [],
      checklist_items: task.checklist_items ? JSON.parse(task.checklist_items) : []
    }));

    res.json({ success: true, data: calendarTasks });
  } catch (error) {
    console.error('Error fetching calendar tasks:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch calendar tasks' });
  }
});

// Get task categories with BMR/BPR
router.get('/categories', async (req, res) => {
  try {
    const categories = [
      'Equipment Qualification & Maintenance',
      'Quality Control',
      'Incoming Material Inspection',
      'Batch Release Review',
      'Supplier Audit Preparation',
      'BMR', // Batch Manufacturing Record
      'BPR', // Batch Production Record
      'Calibration',
      'Validation',
      'Documentation Review',
      'Training & Compliance',
      'Investigation',
      'Change Control'
    ];

    res.json({ success: true, data: categories });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch categories' });
  }
});

// Get equipment list for equipment number validation
router.get('/equipment', async (req, res) => {
  try {
    const equipment = await prisma.equipment.findMany({
      select: {
        equipment_id: true,
        equipment_code: true,
        equipment_name: true,
        type: true,
        status: true
      },
      orderBy: { equipment_code: 'asc' }
    });

    res.json({ success: true, data: equipment });
  } catch (error) {
    console.error('Error fetching equipment:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch equipment' });
  }
});

// Get purchase orders for PO number validation
router.get('/purchase-orders', async (req, res) => {
  try {
    const purchaseOrders = await prisma.purchaseOrder.findMany({
      select: {
        po_id: true,
        po_number: true,
        supplier_id: true,
        total_amount: true,
        status: true,
        delivery_date: true
      },
      orderBy: { po_number: 'desc' },
      take: 100 // Limit to recent 100 POs
    });

    res.json({ success: true, data: purchaseOrders });
  } catch (error) {
    console.error('Error fetching purchase orders:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch purchase orders' });
  }
});

export default router;

