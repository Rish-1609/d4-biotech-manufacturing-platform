import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// Helper function to generate employee code
const generateEmployeeCode = async () => {
  const count = await prisma.employee.count();
  return `EMP${String(count + 1).padStart(4, '0')}`;
};

// ===== ATTENDANCE MANAGEMENT =====

// GET /api/employees/attendance - List attendance records
router.get('/attendance', authenticateToken, async (req, res) => {
  try {
    const { employee_id, status, date_from, date_to } = req.query;

    const where = {};
    if (employee_id) where.employee_id = employee_id;
    if (status) where.status = status;

    if (date_from || date_to) {
      where.date = {};
      if (date_from) where.date.gte = new Date(date_from);
      if (date_to) {
        const endDate = new Date(date_to);
        endDate.setHours(23, 59, 59, 999);
        where.date.lte = endDate;
      }
    }

    const records = await prisma.attendancerecord.findMany({
      where,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      },
      orderBy: { date: 'desc' }
    });

    res.json({ success: true, data: records });
  } catch (error) {
    console.error('Error fetching attendance records:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch attendance records' });
  }
});

// POST /api/employees/attendance - Create attendance record
router.post('/attendance', authenticateToken, async (req, res) => {
  try {
    const attendanceData = {
      ...req.body,
      date: new Date(req.body.date),
      check_in: req.body.check_in ? new Date(`${req.body.date}T${req.body.check_in}:00`) : null,
      check_out: req.body.check_out ? new Date(`${req.body.date}T${req.body.check_out}:00`) : null
    };

    // Calculate total hours if both check in and check out are provided
    if (attendanceData.check_in && attendanceData.check_out) {
      const diffMs = attendanceData.check_out - attendanceData.check_in;
      attendanceData.total_hours = diffMs / (1000 * 60 * 60); // Convert to hours
    }

    const record = await prisma.attendancerecord.create({
      data: attendanceData,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      }
    });

    res.status(201).json({ success: true, data: record });
  } catch (error) {
    console.error('Error creating attendance record:', error);
    res.status(500).json({ success: false, error: 'Failed to create attendance record' });
  }
});

// PUT /api/employees/attendance/:id - Update attendance record
router.put('/attendance/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.date) updateData.date = new Date(updateData.date);
    if (updateData.check_in) updateData.check_in = new Date(`${updateData.date || req.body.date}T${updateData.check_in}:00`);
    if (updateData.check_out) updateData.check_out = new Date(`${updateData.date || req.body.date}T${updateData.check_out}:00`);

    // Recalculate total hours
    if (updateData.check_in && updateData.check_out) {
      const diffMs = updateData.check_out - updateData.check_in;
      updateData.total_hours = diffMs / (1000 * 60 * 60);
    }

    const record = await prisma.attendancerecord.update({
      where: { attendance_id: id },
      data: updateData,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      }
    });

    res.json({ success: true, data: record });
  } catch (error) {
    console.error('Error updating attendance record:', error);
    res.status(500).json({ success: false, error: 'Failed to update attendance record' });
  }
});

// DELETE /api/employees/attendance/:id - Delete attendance record
router.delete('/attendance/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.attendancerecord.delete({
      where: { attendance_id: id }
    });
    res.json({ success: true, message: 'Attendance record deleted successfully' });
  } catch (error) {
    console.error('Error deleting attendance record:', error);
    res.status(500).json({ success: false, error: 'Failed to delete attendance record' });
  }
});

// ===== PERFORMANCE MANAGEMENT =====

// GET /api/employees/performance - List performance reviews
router.get('/performance', authenticateToken, async (req, res) => {
  try {
    const { employee_id, status, review_type, year } = req.query;

    const where = {};
    if (employee_id) where.employee_id = employee_id;
    if (status) where.status = status;
    if (review_type) where.review_type = review_type;
    if (year) where.review_period = { contains: year };

    const reviews = await prisma.performancereview.findMany({
      where,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      },
      orderBy: { review_date: 'desc' }
    });

    res.json({ success: true, data: reviews });
  } catch (error) {
    console.error('Error fetching performance reviews:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch performance reviews' });
  }
});

// POST /api/employees/performance - Create performance review
router.post('/performance', authenticateToken, async (req, res) => {
  try {
    const reviewData = {
      ...req.body,
      review_date: new Date(req.body.review_date),
      due_date: req.body.due_date ? new Date(req.body.due_date) : null,
      created_by: req.user?.email || 'system'
    };

    const review = await prisma.performancereview.create({
      data: reviewData,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      }
    });

    res.status(201).json({ success: true, data: review });
  } catch (error) {
    console.error('Error creating performance review:', error);
    res.status(500).json({ success: false, error: 'Failed to create performance review' });
  }
});

// PUT /api/employees/performance/:id - Update performance review
router.put('/performance/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.review_date) updateData.review_date = new Date(updateData.review_date);
    if (updateData.due_date) updateData.due_date = new Date(updateData.due_date);

    const review = await prisma.performancereview.update({
      where: { review_id: id },
      data: updateData,
      include: {
        employee: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        }
      }
    });

    res.json({ success: true, data: review });
  } catch (error) {
    console.error('Error updating performance review:', error);
    res.status(500).json({ success: false, error: 'Failed to update performance review' });
  }
});

// DELETE /api/employees/performance/:id - Delete performance review
router.delete('/performance/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.performancereview.delete({
      where: { review_id: req.params.id }
    });
    res.json({ success: true, message: 'Performance review deleted successfully' });
  } catch (error) {
    console.error('Error deleting performance review:', error);
    res.status(500).json({ success: false, error: 'Failed to delete performance review' });
  }
});

// ===== PAYROLL MANAGEMENT =====

// GET /api/employees/payroll - List payroll records
router.get('/payroll', authenticateToken, async (req, res) => {
  try {
    const { employee_id, pay_period, status, year, month } = req.query;
    
    const where = {};
    if (employee_id) where.employee_id = employee_id;
    if (status) where.status = status;
    if (pay_period) where.pay_period = pay_period;
    
    if (year || month) {
      let periodFilter = '';
      if (year && month) {
        periodFilter = `${year}-${month.padStart(2, '0')}`;
      } else if (year) {
        periodFilter = year;
      }
      if (periodFilter) {
        where.pay_period = { contains: periodFilter };
      }
    }

    const payrolls = await prisma.payrollrecord.findMany({
      where,
      include: {
        employee: {
          select: {
            employee_id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        },
        payrollgrade: true
      },
      orderBy: { pay_date: 'desc' }
    });

    res.json({ success: true, data: payrolls });
  } catch (error) {
    console.error('Error fetching payroll records:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch payroll records' });
  }
});

// POST /api/employees/payroll - Create payroll record
router.post('/payroll', authenticateToken, async (req, res) => {
  try {
    // Calculate derived fields
    const gross_salary = (req.body.basic_salary || 0) + (req.body.allowances || 0) + 
                        (req.body.overtime_pay || 0) + (req.body.bonus || 0) + (req.body.commission || 0);
    
    const total_deductions = (req.body.income_tax || 0) + (req.body.provident_fund || 0) + 
                           (req.body.professional_tax || 0) + (req.body.insurance || 0) + 
                           (req.body.loan_deduction || 0) + (req.body.other_deductions || 0);
    
    const net_salary = gross_salary - total_deductions;

    const payrollData = {
      ...req.body,
      pay_date: new Date(req.body.pay_date),
      paid_date: req.body.paid_date ? new Date(req.body.paid_date) : null,
      gross_salary,
      total_deductions,
      net_salary,
      processed_by: req.user?.email || 'system'
    };

    const payroll = await prisma.payrollrecord.create({
      data: payrollData,
      include: {
        employee: {
          select: {
            employee_id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        },
        payrollgrade: true
      }
    });

    res.status(201).json({ success: true, data: payroll });
  } catch (error) {
    console.error('Error creating payroll record:', error);
    res.status(500).json({ success: false, error: 'Failed to create payroll record' });
  }
});

// PUT /api/employees/payroll/:id - Update payroll record
router.put('/payroll/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.pay_date) updateData.pay_date = new Date(updateData.pay_date);
    if (updateData.paid_date) updateData.paid_date = new Date(updateData.paid_date);

    // Recalculate derived fields if salary components are updated
    if (updateData.basic_salary !== undefined || updateData.allowances !== undefined || 
        updateData.overtime_pay !== undefined || updateData.bonus !== undefined || 
        updateData.commission !== undefined) {
      updateData.gross_salary = (updateData.basic_salary || 0) + (updateData.allowances || 0) + 
                               (updateData.overtime_pay || 0) + (updateData.bonus || 0) + 
                               (updateData.commission || 0);
    }

    if (updateData.income_tax !== undefined || updateData.provident_fund !== undefined ||
        updateData.professional_tax !== undefined || updateData.insurance !== undefined ||
        updateData.loan_deduction !== undefined || updateData.other_deductions !== undefined) {
      updateData.total_deductions = (updateData.income_tax || 0) + (updateData.provident_fund || 0) + 
                                   (updateData.professional_tax || 0) + (updateData.insurance || 0) + 
                                   (updateData.loan_deduction || 0) + (updateData.other_deductions || 0);
    }

    if (updateData.gross_salary !== undefined && updateData.total_deductions !== undefined) {
      updateData.net_salary = updateData.gross_salary - updateData.total_deductions;
    }

    const payroll = await prisma.payrollrecord.update({
      where: { payroll_id: id },
      data: updateData,
      include: {
        employee: {
          select: {
            employee_id: true,
            employee_code: true,
            first_name: true,
            last_name: true,
            department: true,
            job_title: true
          }
        },
        payrollgrade: true
      }
    });

    res.json({ success: true, data: payroll });
  } catch (error) {
    console.error('Error updating payroll record:', error);
    res.status(500).json({ success: false, error: 'Failed to update payroll record' });
  }
});

// DELETE /api/employees/payroll/:id - Delete payroll record
router.delete('/payroll/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.payrollrecord.delete({
      where: { payroll_id: req.params.id }
    });
    res.json({ success: true, message: 'Payroll record deleted successfully' });
  } catch (error) {
    console.error('Error deleting payroll record:', error);
    res.status(500).json({ success: false, error: 'Failed to delete payroll record' });
  }
});

// GET /api/employees/payroll/grades - List payroll grades
router.get('/payroll/grades', authenticateToken, async (req, res) => {
  try {
    const grades = await prisma.payrollGrade.findMany({
      include: {
        employees: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true
          }
        }
      },
      orderBy: { grade_level: 'asc' }
    });

    res.json({ success: true, data: grades });
  } catch (error) {
    console.error('Error fetching payroll grades:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch payroll grades' });
  }
});

// POST /api/employees/payroll/grades - Create payroll grade
router.post('/payroll/grades', authenticateToken, async (req, res) => {
  try {
    const gradeData = {
      ...req.body,
      created_by: req.user?.email || 'system'
    };

    const grade = await prisma.payrollGrade.create({
      data: gradeData,
      include: {
        employees: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true
          }
        }
      }
    });

    res.status(201).json({ success: true, data: grade });
  } catch (error) {
    console.error('Error creating payroll grade:', error);
    res.status(500).json({ success: false, error: 'Failed to create payroll grade' });
  }
});

// PUT /api/employees/payroll/grades/:id - Update payroll grade
router.put('/payroll/grades/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const grade = await prisma.payrollGrade.update({
      where: { grade_id: id },
      data: req.body,
      include: {
        employees: {
          select: {
            employee_id: true,
            first_name: true,
            last_name: true
          }
        }
      }
    });

    res.json({ success: true, data: grade });
  } catch (error) {
    console.error('Error updating payroll grade:', error);
    res.status(500).json({ success: false, error: 'Failed to update payroll grade' });
  }
});

// DELETE /api/employees/payroll/grades/:id - Delete payroll grade
router.delete('/payroll/grades/:id', authenticateToken, async (req, res) => {
  try {
    await prisma.payrollGrade.delete({
      where: { grade_id: req.params.id }
    });
    res.json({ success: true, message: 'Payroll grade deleted successfully' });
  } catch (error) {
    console.error('Error deleting payroll grade:', error);
    res.status(500).json({ success: false, error: 'Failed to delete payroll grade' });
  }
});

// ===== STATISTICS =====

// GET /api/employees/attendance/stats - Get attendance statistics
router.get('/attendance/stats', authenticateToken, async (req, res) => {
  try {
    const today = new Date();
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    
    const [totalRecords, presentToday, avgHoursPerDay, lateCount] = await Promise.all([
      prisma.attendancerecord.count({
        where: { date: { gte: startOfMonth } }
      }),
      prisma.attendancerecord.count({
        where: {
          date: {
            gte: new Date(today.getFullYear(), today.getMonth(), today.getDate()),
            lt: new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)
          },
          status: 'PRESENT'
        }
      }),
      prisma.attendancerecord.aggregate({
        where: {
          date: { gte: startOfMonth },
          total_hours: { not: null }
        },
        _avg: { total_hours: true }
      }),
      prisma.attendancerecord.count({
        where: {
          date: { gte: startOfMonth },
          status: 'LATE'
        }
      })
    ]);

    // Calculate attendance rate
    const totalEmployees = await prisma.employee.count({ where: { employment_status: 'ACTIVE' } });
    const attendanceRate = totalEmployees > 0 ? Math.round((presentToday / totalEmployees) * 100) : 0;

    res.json({
      success: true,
      data: {
        totalRecords,
        presentToday,
        avgHoursPerDay: Math.round((avgHoursPerDay._avg.total_hours || 0) * 100) / 100,
        attendanceRate,
        lateCount
      }
    });
  } catch (error) {
    console.error('Error fetching attendance stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch attendance stats' });
  }
});

// GET /api/employees/performance/stats - Get performance statistics
router.get('/performance/stats', authenticateToken, async (req, res) => {
  try {
    const [totalReviews, completed, overdue, avgRating] = await Promise.all([
      prisma.performancereview.count(),
      prisma.performancereview.count({ where: { status: 'COMPLETED' } }),
      prisma.performancereview.count({ where: { status: 'OVERDUE' } }),
      prisma.performancereview.aggregate({
        where: { overall_rating: { not: null } },
        _avg: { overall_rating: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalReviews,
        completed,
        overdue,
        highPerformers: await prisma.performancereview.count({
          where: { overall_rating: { gte: 4.0 } }
        }),
        avgRating: Math.round((avgRating._avg.overall_rating || 0) * 10) / 10
      }
    });
  } catch (error) {
    console.error('Error fetching performance stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch performance stats' });
  }
});

// GET /api/employees/payroll/stats - Get payroll statistics
router.get('/payroll/stats', authenticateToken, async (req, res) => {
  try {
    const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM format
    
    const [totalPayrolls, processed, totalPayout, avgSalary] = await Promise.all([
      prisma.payrollrecord.count({ where: { pay_period: currentMonth } }),
      prisma.payrollrecord.count({ 
        where: { 
          pay_period: currentMonth, 
          status: { in: ['APPROVED', 'PAID'] } 
        } 
      }),
      prisma.payrollrecord.aggregate({
        where: { pay_period: currentMonth },
        _sum: { net_salary: true }
      }),
      prisma.payrollrecord.aggregate({
        where: { pay_period: currentMonth },
        _avg: { net_salary: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalPayrolls,
        processed,
        totalPayout: totalPayout._sum.net_salary || 0,
        avgSalary: Math.round(avgSalary._avg.net_salary || 0)
      }
    });
  } catch (error) {
    console.error('Error fetching payroll stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch payroll stats' });
  }
});

// GET /api/employees - List all employees with filters
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { 
      search, 
      department, 
      employment_status, 
      employee_type,
      page = 1, 
      limit = 50 
    } = req.query;

    const where = {};
    
    if (search) {
      where.OR = [
        { first_name: { contains: search } },
        { last_name: { contains: search } },
        { employee_code: { contains: search } },
        { email: { contains: search } },
        { job_title: { contains: search } }
      ];
    }
    
    if (department) where.department = department;
    if (employment_status) where.employment_status = employment_status;
    if (employee_type) where.employee_type = employee_type;

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const [employees, total] = await Promise.all([
      prisma.employee.findMany({
        where,
        orderBy: { created_at: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.employee.count({ where })
    ]);

    // Calculate stats
    const stats = await prisma.employee.groupBy({
      by: ['employment_status'],
      _count: { employment_status: true }
    });

    const statsMap = stats.reduce((acc, stat) => {
      acc[stat.employment_status] = stat._count.employment_status;
      return acc;
    }, {});

    res.json({
      success: true,
      data: {
        employees,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / parseInt(limit))
        },
        stats: {
          total,
          active: statsMap.ACTIVE || 0,
          inactive: statsMap.INACTIVE || 0,
          onLeave: statsMap.ON_LEAVE || 0,
          terminated: statsMap.TERMINATED || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching employees:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch employees' });
  }
});

// GET /api/employees/stats - Get employee statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const [
      totalEmployees,
      activeEmployees,
      departmentStats,
      employmentTypeStats
    ] = await Promise.all([
      prisma.employee.count(),
      prisma.employee.count({ where: { employment_status: 'ACTIVE' } }),
      prisma.employee.groupBy({
        by: ['department'],
        _count: { department: true },
        where: { department: { not: null } }
      }),
      prisma.employee.groupBy({
        by: ['employee_type'],
        _count: { employee_type: true }
      })
    ]);

    res.json({
      success: true,
      data: {
        totalEmployees,
        activeEmployees,
        departmentStats,
        employmentTypeStats
      }
    });
  } catch (error) {
    console.error('Error fetching employee stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch employee stats' });
  }
});

// GET /api/employees/lookup/departments - Get unique departments
router.get('/lookup/departments', authenticateToken, async (req, res) => {
  try {
    const departments = await prisma.employee.findMany({
      where: { department: { not: null } },
      select: { department: true },
      distinct: ['department']
    });

    res.json({ 
      success: true, 
      data: departments.map(d => d.department).filter(Boolean).sort() 
    });
  } catch (error) {
    console.error('Error fetching departments:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch departments' });
  }
});

// ===== TRAINING & DEVELOPMENT ROUTES ==========

// Helper function to generate program code
const generateProgramCode = async () => {
  const count = await prisma.trainingprogram.count();
  return `TRP${String(count + 1).padStart(4, '0')}`;
};

// Helper function to generate session code
const generateSessionCode = async () => {
  const count = await prisma.trainingsession.count();
  return `TRS${String(count + 1).padStart(4, '0')}`;
};

// ===== TRAINING PROGRAMS =====

// GET /api/employees/training/programs - List all training programs
router.get('/training/programs', authenticateToken, async (req, res) => {
  try {
    const { search, category, status } = req.query;
    
    const where = {};
    if (search) {
      where.OR = [
        { program_name: { contains: search } },
        { description: { contains: search } },
        { instructor: { contains: search } }
      ];
    }
    if (category) where.category = category;
    if (status) where.status = status;

    const programs = await prisma.trainingprogram.findMany({
      where,
      include: {
        trainingsession: {
          include: {
            trainingenrollment: true
          }
        },
        trainingprogramdocument: {
          include: {
            trainingdocument: true
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    // Calculate stats for each program
    const programsWithStats = programs.map(program => ({
      ...program,
      total_sessions: program.trainingsession.length,
      total_enrollments: program.trainingsession.reduce((sum, session) => sum + session.trainingenrollment.length, 0),
      completed_sessions: program.trainingsession.filter(s => s.status === 'COMPLETED').length
    }));

    res.json({ success: true, data: programsWithStats });
  } catch (error) {
    console.error('Error fetching training programs:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch training programs' });
  }
});

// POST /api/employees/training/programs - Create training program
router.post('/training/programs', authenticateToken, async (req, res) => {
  try {
    const programData = {
      ...req.body,
      created_by: req.user?.email || 'system'
    };

    const program = await prisma.trainingprogram.create({
      data: programData,
      include: {
        sessions: true,
        documents: {
          include: {
            document: true
          }
        }
      }
    });

    res.status(201).json({ success: true, data: program });
  } catch (error) {
    console.error('Error creating training program:', error);
    res.status(500).json({ success: false, error: 'Failed to create training program' });
  }
});

// PUT /api/employees/training/programs/:id - Update training program
router.put('/training/programs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const program = await prisma.trainingprogram.update({
      where: { program_id: id },
      data: updateData,
      include: {
        sessions: true,
        documents: {
          include: {
            document: true
          }
        }
      }
    });

    res.json({ success: true, data: program });
  } catch (error) {
    console.error('Error updating training program:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training program not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to update training program' });
  }
});

// DELETE /api/employees/training/programs/:id - Delete training program
router.delete('/training/programs/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.trainingprogram.delete({
      where: { program_id: id }
    });

    res.json({ success: true, message: 'Training program deleted successfully' });
  } catch (error) {
    console.error('Error deleting training program:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training program not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to delete training program' });
  }
});

// ===== TRAINING SESSIONS =====

// GET /api/employees/training/sessions - List all training sessions
router.get('/training/sessions', authenticateToken, async (req, res) => {
  try {
    const { search, program_id, status, start_date, end_date } = req.query;
    
    const where = {};
    if (search) {
      where.OR = [
        { session_name: { contains: search } },
        { location: { contains: search } },
        { instructor: { contains: search } }
      ];
    }
    if (program_id) where.program_id = program_id;
    if (status) where.status = status;
    
    if (start_date || end_date) {
      where.start_datetime = {};
      if (start_date) where.start_datetime.gte = new Date(start_date);
      if (end_date) {
        const endDate = new Date(end_date);
        endDate.setHours(23, 59, 59, 999);
        where.start_datetime.lte = endDate;
      }
    }

    const sessions = await prisma.trainingsession.findMany({
      where,
      include: {
        program: true,
        enrollments: {
          include: {
            employee: {
              select: {
                employee_id: true,
                first_name: true,
                last_name: true,
                department: true,
                job_title: true
              }
            }
          }
        }
      },
      orderBy: { start_datetime: 'desc' }
    });

    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('Error fetching training sessions:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch training sessions' });
  }
});

// POST /api/employees/training/sessions - Create training session
router.post('/training/sessions', authenticateToken, async (req, res) => {
  try {
    // Remove assigned_employees from sessionData
    const {
      assigned_employees, // <-- Remove from sessionData
      ...sessionDataRaw
    } = req.body;

    const sessionData = {
      ...sessionDataRaw,
      start_datetime: new Date(sessionDataRaw.start_datetime),
      end_datetime: new Date(sessionDataRaw.end_datetime),
      created_by: req.user?.email || 'system'
    };

    // Create session WITHOUT assigned_employees
    const session = await prisma.trainingsession.create({
      data: sessionData,
      include: {
        program: true,
        enrollments: {
          include: {
            employee: {
              select: {
                employee_id: true,
                first_name: true,
                last_name: true,
                department: true,
                job_title: true
              }
            }
          }
        }
      }
    });

    // If employees are assigned, create enrollments
    if (assigned_employees && Array.isArray(assigned_employees) && assigned_employees.length > 0) {
      const enrollmentData = assigned_employees.map(emp_id => ({
        session_id: session.session_id,
        employee_id: emp_id
      }));

      await prisma.trainingenrollment.createMany({
        data: enrollmentData,
        skipDuplicates: true
      });

      // Fetch updated session with enrollments
      const updatedSession = await prisma.trainingsession.findUnique({
        where: { session_id: session.session_id },
        include: {
          program: true,
          enrollments: {
            include: {
              employee: {
                select: {
                  employee_id: true,
                  first_name: true,
                  last_name: true,
                  department: true,
                  job_title: true
                }
              }
            }
          }
        }
      });

      return res.status(201).json({ success: true, data: updatedSession });
    }

    res.status(201).json({ success: true, data: session });
  } catch (error) {
    console.error('Error creating training session:', error);
    res.status(500).json({ success: false, error: 'Failed to create training session' });
  }
});

// PUT /api/employees/training/sessions/:id - Update training session
router.put('/training/sessions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    if (updateData.start_datetime) {
      updateData.start_datetime = new Date(updateData.start_datetime);
    }
    if (updateData.end_datetime) {
      updateData.end_datetime = new Date(updateData.end_datetime);
    }

    const session = await prisma.trainingsession.update({
      where: { session_id: id },
      data: updateData,
      include: {
        program: true,
        enrollments: {
          include: {
            employee: {
              select: {
                employee_id: true,
                first_name: true,
                last_name: true,
                department: true,
                job_title: true
              }
            }
          }
        }
      }
    });

    res.json({ success: true, data: session });
  } catch (error) {
    console.error('Error updating training session:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training session not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to update training session' });
  }
});

// DELETE /api/employees/training/sessions/:id - Delete training session
router.delete('/training/sessions/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.trainingsession.delete({
      where: { session_id: id }
    });

    res.json({ success: true, message: 'Training session deleted successfully' });
  } catch (error) {
    console.error('Error deleting training session:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training session not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to delete training session' });
  }
});

// ===== TRAINING DOCUMENTS =====

// GET /api/employees/training/documents - List all training documents
router.get('/training/documents', authenticateToken, async (req, res) => {
  try {
    const { search, document_type, status } = req.query;
    
    const where = {};
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { description: { contains: search } }
      ];
    }
    if (document_type) where.document_type = document_type;
    if (status) where.status = status;

    const documents = await prisma.trainingdocument.findMany({
      where,
      include: {
        program_documents: {
          include: {
            program: {
              select: {
                program_id: true,
                program_name: true
              }
            }
          }
        }
      },
      orderBy: { created_at: 'desc' }
    });

    res.json({ success: true, data: documents });
  } catch (error) {
    console.error('Error fetching training documents:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch training documents' });
  }
});

// POST /api/employees/training/documents - Create training document
router.post('/training/documents', authenticateToken, async (req, res) => {
  try {
    const documentData = {
      ...req.body,
      created_by: req.user?.email || 'system'
    };

    const document = await prisma.trainingdocument.create({
      data: documentData,
      include: {
        program_documents: {
          include: {
            program: {
              select: {
                program_id: true,
                program_name: true
              }
            }
          }
        }
      }
    });

    res.status(201).json({ success: true, data: document });
  } catch (error) {
    console.error('Error creating training document:', error);
    res.status(500).json({ success: false, error: 'Failed to create training document' });
  }
});

// PUT /api/employees/training/documents/:id - Update training document
router.put('/training/documents/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    const document = await prisma.trainingdocument.update({
      where: { document_id: id },
      data: updateData,
      include: {
        program_documents: {
          include: {
            program: {
              select: {
                program_id: true,
                program_name: true
              }
            }
          }
        }
      }
    });

    res.json({ success: true, data: document });
  } catch (error) {
    console.error('Error updating training document:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training document not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to update training document' });
  }
});

// DELETE /api/employees/training/documents/:id - Delete training document
router.delete('/training/documents/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.trainingdocument.delete({
      where: { document_id: id }
    });

    res.json({ success: true, message: 'Training document deleted successfully' });
  } catch (error) {
    console.error('Error deleting training document:', error);
    if (error.code === 'P2025') {
      return res.status(404).json({ success: false, error: 'Training document not found' });
    }
    res.status(500).json({ success: false, error: 'Failed to delete training document' });
  }
});

// ===== CALENDAR & ANALYTICS =====

// GET /api/employees/training/calendar - Get training sessions for calendar view
router.get('/training/calendar', authenticateToken, async (req, res) => {
  try {
    const { start_date, end_date } = req.query;
    
    const where = {};
    if (start_date || end_date) {
      where.start_datetime = {};
      if (start_date) where.start_datetime.gte = new Date(start_date);
      if (end_date) {
        const endDate = new Date(end_date);
        endDate.setHours(23, 59, 59, 999);
        where.start_datetime.lte = endDate;
      }
    }

    const sessions = await prisma.trainingsession.findMany({
      where,
      include: {
        program: {
          select: {
            program_id: true,
            program_name: true,
            category: true
          }
        },
        enrollments: {
          include: {
            employee: {
              select: {
                employee_id: true,
                first_name: true,
                last_name: true
              }
            }
          }
        }
      },
      orderBy: { start_datetime: 'asc' }
    });

    res.json({ success: true, data: sessions });
  } catch (error) {
    console.error('Error fetching training calendar:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch training calendar' });
  }
});

// GET /api/employees/training/stats - Get training statistics
router.get('/training/stats', authenticateToken, async (req, res) => {
  try {
    const [
      totalPrograms,
      activePrograms,
      scheduledSessions,
      totalEnrollments
    ] = await Promise.all([
      prisma.trainingprogram.count(),
      prisma.trainingprogram.count({ where: { status: 'ACTIVE' } }),
      prisma.trainingsession.count({ where: { status: 'SCHEDULED' } }),
      prisma.trainingenrollment.count()
    ]);

    // Calculate average training duration
    const programs = await prisma.trainingprogram.findMany({
      where: { duration_hours: { not: null } },
      select: { duration_hours: true }
    });

    const avgDuration = programs.length > 0 
      ? Math.round(programs.reduce((sum, p) => sum + (p.duration_hours || 0), 0) / programs.length)
      : 0;

    res.json({
      success: true,
      data: {
        totalPrograms,
        activePrograms,
        scheduledSessions,
        totalEnrollments,
        avgDuration
      }
    });
  } catch (error) {
    console.error('Error fetching training stats:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch training stats' });
  }
});

export default router;
    

