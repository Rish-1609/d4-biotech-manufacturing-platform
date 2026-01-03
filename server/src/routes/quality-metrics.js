import express from 'express';
import pkg from '@prisma/client';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const { PrismaClient } = pkg;
const prisma = new PrismaClient();

// GET /api/quality-metrics/overview - Dashboard overview metrics
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    // Get QC batch statistics
    const [
      totalBatches,
      approvedBatches,
      readyForQCBatches,
      failedBatches,
      underTestingBatches,
      materialStats,
      recentTrends
    ] = await Promise.all([
      // Total batches
      prisma.qCBatch.count(),
      
      // Approved (PASSED) batches
      prisma.qCBatch.count({ where: { status: 'PASSED' } }),
      
      // Ready for QC (UNDER_TESTING)
      prisma.qCBatch.count({ where: { status: 'UNDER_TESTING' } }),
      
      // Failed batches
      prisma.qCBatch.count({ where: { status: 'FAILED' } }),
      
      // Under testing
      prisma.qCBatch.count({ where: { status: 'UNDER_TESTING' } }),
      
      // Material statistics
      prisma.qCMaterial.groupBy({
        by: ['quality_status'],
        _count: true
      }),
      
      // Recent 10 days trend data
      prisma.qCBatch.findMany({
        where: {
          created_at: {
            gte: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
          }
        },
        select: {
          created_at: true,
          status: true,
          overall_progress: true
        },
        orderBy: { created_at: 'asc' }
      })
    ]);

    // Calculate quality score (weighted average)
    const qualityScore = totalBatches > 0 ? 
      Math.round((approvedBatches / totalBatches) * 100 * 0.7 + 
                 (readyForQCBatches / totalBatches) * 100 * 0.2 + 
                 ((totalBatches - failedBatches) / totalBatches) * 100 * 0.1) : 0;

    // Calculate percentages
    const approvedPercentage = totalBatches > 0 ? Math.round((approvedBatches / totalBatches) * 100) : 0;
    const readyForQCPercentage = totalBatches > 0 ? Math.round((readyForQCBatches / totalBatches) * 100) : 0;
    const failedPercentage = totalBatches > 0 ? Math.round((failedBatches / totalBatches) * 100) : 0;
    const underTestingPercentage = totalBatches > 0 ? Math.round((underTestingBatches / totalBatches) * 100) : 0;

    // Process trends data for chart
    const trendData = {};
    recentTrends.forEach(batch => {
      const day = batch.created_at.toISOString().split('T')[0];
      if (!trendData[day]) {
        trendData[day] = { total: 0, passed: 0, qualityScore: 0 };
      }
      trendData[day].total++;
      if (batch.status === 'PASSED') trendData[day].passed++;
      trendData[day].qualityScore = batch.overall_progress || 0;
    });

    const chartData = Object.entries(trendData).map(([date, data], index) => ({
      day: `Day ${index + 1}`,
      date,
      qualityScore: data.qualityScore,
      passRate: data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0
    }));

    res.json({
      success: true,
      data: {
        overview: {
          approved: {
            count: approvedBatches,
            percentage: approvedPercentage
          },
          readyForQC: {
            count: readyForQCBatches,
            percentage: readyForQCPercentage
          },
          failed: {
            count: failedBatches,
            percentage: failedPercentage
          },
          underTesting: {
            count: underTestingBatches,
            percentage: underTestingPercentage
          },
          qualityScore: {
            score: qualityScore,
            rating: qualityScore >= 90 ? 'Excellent' : qualityScore >= 70 ? 'Good' : qualityScore >= 50 ? 'Average' : 'Poor'
          }
        },
        trends: chartData
      }
    });
  } catch (error) {
    console.error('Error fetching quality overview:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch quality overview' });
  }
});

// GET /api/quality-metrics/test-performance - Test performance by category
router.get('/test-performance', authenticateToken, async (req, res) => {
  try {
    // Get test performance by test type from QC material tests
    const testResults = await prisma.qCMaterialTest.groupBy({
      by: ['test_type', 'status'],
      _count: true
    });

    // Process data for chart
    const testCategories = {};
    testResults.forEach(result => {
      if (!testCategories[result.test_type]) {
        testCategories[result.test_type] = { total: 0, passed: 0 };
      }
      testCategories[result.test_type].total += result._count;
      if (result.status === 'PASS') {
        testCategories[result.test_type].passed += result._count;
      }
    });

    const chartData = Object.entries(testCategories).map(([testType, data]) => ({
      category: testType.replace(/_/g, ' '),
      passRate: data.total > 0 ? Math.round((data.passed / data.total) * 100) : 0,
      total: data.total,
      passed: data.passed,
      failed: data.total - data.passed
    }));

    res.json({
      success: true,
      data: chartData
    });
  } catch (error) {
    console.error('Error fetching test performance:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch test performance' });
  }
});

// GET /api/quality-metrics/material-types - Material types status breakdown
router.get('/material-types', authenticateToken, async (req, res) => {
  try {
    // Get material status by type
    const materialData = await prisma.qCMaterial.groupBy({
      by: ['material_type', 'quality_status'],
      _count: true
    });

    // Process data for stacked bar chart
    const materialTypes = {};
    materialData.forEach(item => {
      const type = item.material_type.replace(/_/g, ' ');
      if (!materialTypes[type]) {
        materialTypes[type] = {
          name: type,
          approved: 0,
          pending: 0,
          failed: 0,
          total: 0
        };
      }
      
      materialTypes[type].total += item._count;
      switch (item.quality_status) {
        case 'APPROVED':
          materialTypes[type].approved += item._count;
          break;
        case 'PENDING':
          materialTypes[type].pending += item._count;
          break;
        case 'FAILED':
          materialTypes[type].failed += item._count;
          break;
      }
    });

    const chartData = Object.values(materialTypes);

    res.json({
      success: true,
      data: chartData
    });
  } catch (error) {
    console.error('Error fetching material types:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch material types' });
  }
});

// GET /api/quality-metrics/material-distribution - Material status pie chart
router.get('/material-distribution', authenticateToken, async (req, res) => {
  try {
    const distribution = await prisma.qCMaterial.groupBy({
      by: ['quality_status'],
      _count: true
    });

    const total = distribution.reduce((sum, item) => sum + item._count, 0);
    
    const chartData = distribution.map(item => ({
      status: item.quality_status,
      count: item._count,
      percentage: total > 0 ? Math.round((item._count / total) * 100) : 0
    }));

    // Add summary for the right panel
    const approved = chartData.find(item => item.status === 'APPROVED')?.count || 0;
    const pending = chartData.find(item => item.status === 'PENDING')?.count || 0;
    const failed = chartData.find(item => item.status === 'FAILED')?.count || 0;
    const underTesting = chartData.find(item => item.status === 'UNDER_TESTING')?.count || 0;

    const summary = {
      passRate: total > 0 ? Math.round((approved / total) * 100) : 0,
      failureRate: total > 0 ? Math.round((failed / total) * 100) : 0,
      processingEfficiency: total > 0 ? Math.round(((approved + pending) / total) * 100) : 0,
      pendingWorkload: pending + underTesting
    };

    res.json({
      success: true,
      data: {
        distribution: chartData,
        summary,
        legend: [
          { status: 'APPROVED', count: approved, color: '#10B981' },
          { status: 'PENDING', count: pending, color: '#F59E0B' },
          { status: 'FAILED', count: failed, color: '#EF4444' },
          { status: 'UNDER_TESTING', count: underTesting, color: '#8B5CF6' }
        ]
      }
    });
  } catch (error) {
    console.error('Error fetching material distribution:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch material distribution' });
  }
});

export default router;

