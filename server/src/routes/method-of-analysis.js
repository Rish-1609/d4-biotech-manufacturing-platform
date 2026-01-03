import express from 'express';

const router = express.Router();

// Get method of analysis tests by category
router.get('/:category', async (req, res) => {
  try {
    const { category } = req.params;
    
    // Define test configurations for each category
    const testConfigurations = {
      'Physical': [
        {
          test_name: 'Appearance',
          test_type: 'Visual',
          acceptance_criteria: 'White to off-white powder',
          is_mandatory: true
        },
        {
          test_name: 'Bulk Density',
          test_type: 'USP <616>',
          acceptance_criteria: '0.4-0.8 g/cm³',
          is_mandatory: true
        },
        {
          test_name: 'Particle Size Distribution',
          test_type: 'Laser Diffraction',
          acceptance_criteria: 'D90 ≤ 150 μm',
          is_mandatory: true
        },
        {
          test_name: 'Loss on Drying',
          test_type: 'USP <731>',
          acceptance_criteria: 'NMT 0.5%',
          is_mandatory: true
        },
        {
          test_name: 'pH',
          test_type: 'USP <791>',
          acceptance_criteria: '5.5-6.5',
          is_mandatory: false
        }
      ],
      'Chemical': [
        {
          test_name: 'Assay',
          test_type: 'HPLC',
          acceptance_criteria: '98.0-102.0%',
          is_mandatory: true
        },
        {
          test_name: 'Related Substances',
          test_type: 'HPLC',
          acceptance_criteria: 'Any single impurity: NMT 0.1%',
          is_mandatory: true
        },
        {
          test_name: 'Heavy Metals',
          test_type: 'ICP-MS',
          acceptance_criteria: 'NMT 20 ppm',
          is_mandatory: true
        },
        {
          test_name: 'Residual Solvents',
          test_type: 'GC',
          acceptance_criteria: 'Per ICH Q3C',
          is_mandatory: true
        },
        {
          test_name: 'Water Content',
          test_type: 'Karl Fischer',
          acceptance_criteria: 'NMT 1.0%',
          is_mandatory: false
        }
      ],
      'Microbiological': [
        {
          test_name: 'Total Aerobic Microbial Count',
          test_type: 'USP <61>',
          acceptance_criteria: 'NMT 1000 CFU/g',
          is_mandatory: true
        },
        {
          test_name: 'Total Yeast & Mold Count',
          test_type: 'USP <61>',
          acceptance_criteria: 'NMT 100 CFU/g',
          is_mandatory: true
        },
        {
          test_name: 'E. coli',
          test_type: 'USP <62>',
          acceptance_criteria: 'Absent/g',
          is_mandatory: true
        },
        {
          test_name: 'Salmonella',
          test_type: 'USP <62>',
          acceptance_criteria: 'Absent/25g',
          is_mandatory: true
        },
        {
          test_name: 'S. aureus',
          test_type: 'USP <62>',
          acceptance_criteria: 'Absent/g',
          is_mandatory: false
        }
      ],
      'Stability': [
        {
          test_name: 'Accelerated Stability',
          test_type: 'ICH Q1A(R2)',
          acceptance_criteria: '40°C/75% RH, 6 months',
          is_mandatory: true
        },
        {
          test_name: 'Long-term Stability',
          test_type: 'ICH Q1A(R2)',
          acceptance_criteria: '25°C/60% RH, 24 months',
          is_mandatory: true
        },
        {
          test_name: 'Photostability',
          test_type: 'ICH Q1B',
          acceptance_criteria: 'Per ICH guidelines',
          is_mandatory: false
        },
        {
          test_name: 'Freeze-Thaw Stability',
          test_type: 'Custom',
          acceptance_criteria: '3 cycles, -20°C to RT',
          is_mandatory: false
        }
      ]
    };

    const tests = testConfigurations[category] || [];
    
    res.json({
      success: true,
      data: tests
    });

  } catch (error) {
    console.error('Error fetching method of analysis tests:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch method of analysis tests'
    });
  }
});

export default router;
