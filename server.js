/**
 * Main Server for Copilot Chart POC
 */

const express = require('express');
const cors = require('cors');
const multer = require('multer');
const csv = require('csv-parser');
const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const DataAnalyzer = require('./src/modules/dataAnalyzer');
const ChartGenerator = require('./src/modules/chartGenerator');
const CopilotIntegration = require('./src/modules/copilotIntegration');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(express.static('public'));

// File upload configuration
const upload = multer({ dest: 'uploads/' });

// Initialize modules
const dataAnalyzer = new DataAnalyzer();
const chartGenerator = new ChartGenerator();
const copilotIntegration = new CopilotIntegration(process.env.OPENAI_API_KEY);

// Routes

/**
 * Health check endpoint
 */
app.get('/health', (req, res) => {
  res.json({ 
    status: 'healthy', 
    version: '1.0.0',
    timestamp: new Date().toISOString() 
  });
});

/**
 * Simple test endpoint
 */
app.get('/api/simple-test', (req, res) => {
  res.json({ 
    message: 'Server is working fine',
    timestamp: new Date().toISOString(),
    status: 'success'
  });
});

/**
 * Test endpoint with sample data
 */
app.get('/api/test', async (req, res) => {
  try {
    const testData = [
      { category: 'A', value: 100 },
      { category: 'B', value: 150 },
      { category: 'C', value: 80 }
    ];

    console.log('Running test analysis...');
    
    // Simple analysis without complex pattern detection
    const simpleAnalysis = {
      dataInfo: { 
        rowCount: testData.length, 
        columnCount: 2,
        columns: ['category', 'value']
      },
      recommendations: [
        {
          type: 'bar',
          confidence: 0.9,
          reason: 'Bar charts are perfect for categorical data comparison'
        },
        {
          type: 'pie',
          confidence: 0.7,
          reason: 'Pie charts show parts of a whole'
        }
      ]
    };

    // Generate simple chart config
    const chartConfigurations = simpleAnalysis.recommendations.map(rec => ({
      recommendation: rec,
      chartConfig: {
        type: rec.type,
        data: {
          labels: testData.map(d => d.category),
          datasets: [{
            label: 'Values',
            data: testData.map(d => d.value),
            backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56']
          }]
        },
        options: {
          responsive: true,
          plugins: {
            title: { display: true, text: `${rec.type.charAt(0).toUpperCase() + rec.type.slice(1)} Chart` }
          }
        }
      }
    }));

    console.log('Test analysis complete');
    
    res.json({
      message: 'Test successful',
      analysis: simpleAnalysis,
      chartConfigurations,
      testData
    });
  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({ error: 'Test failed', details: error.message, stack: error.stack });
  }
});

/**
 * Analyze data and get chart recommendations
 */
app.post('/api/analyze', async (req, res) => {
  try {
    const { data, options = {} } = req.body;
    
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ error: 'Invalid data format. Expected non-empty array.' });
    }

    // Analyze the data
    const analysis = dataAnalyzer.analyzeDataset(data, options);
    
    // Generate chart configurations for top recommendations
    const chartConfigurations = analysis.recommendations.slice(0, 3).map(recommendation => ({
      recommendation,
      chartConfig: chartGenerator.generateChart(data, recommendation, options.library || 'chartjs')
    }));

    res.json({
      analysis,
      chartConfigurations,
      metadata: {
        processedAt: new Date().toISOString(),
        dataPoints: data.length,
        recommendationCount: analysis.recommendations.length
      }
    });

  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ 
      error: 'Analysis failed', 
      details: error.message 
    });
  }
});

/**
 * Generate specific chart type
 */
app.post('/api/chart/generate', async (req, res) => {
  try {
    const { data, chartType, config = {}, library = 'chartjs' } = req.body;
    
    if (!Array.isArray(data) || data.length === 0) {
      return res.status(400).json({ error: 'Invalid data format' });
    }

    // Create a mock recommendation for the requested chart type
    const recommendation = {
      type: chartType,
      config: config,
      confidence: 0.8,
      reason: `User requested ${chartType} chart`
    };

    const chartConfig = chartGenerator.generateChart(data, recommendation, library);
    
    res.json({
      chartConfig,
      recommendation,
      metadata: {
        generatedAt: new Date().toISOString(),
        library: library,
        chartType: chartType
      }
    });

  } catch (error) {
    console.error('Chart generation error:', error);
    res.status(500).json({ 
      error: 'Chart generation failed', 
      details: error.message 
    });
  }
});

/**
 * Process natural language query with Copilot
 */
app.post('/api/copilot/query', async (req, res) => {
  try {
    const { query, data = null, context = null } = req.body;
    
    if (!query || typeof query !== 'string') {
      return res.status(400).json({ error: 'Query is required and must be a string' });
    }

    // Analyze data if provided
    let analysis = null;
    if (data && Array.isArray(data) && data.length > 0) {
      analysis = dataAnalyzer.analyzeDataset(data);
    }

    // Process query with Copilot integration
    const copilotResponse = await copilotIntegration.processQuery(query, data, analysis);
    
    // Generate chart configurations for Copilot recommendations
    let chartConfigurations = [];
    if (data && copilotResponse.recommendations) {
      chartConfigurations = copilotResponse.recommendations.slice(0, 2).map(rec => {
        try {
          const mockRecommendation = {
            type: rec.chartType,
            config: rec.configuration || {},
            confidence: rec.confidence,
            reason: rec.reasoning
          };
          
          return {
            recommendation: mockRecommendation,
            chartConfig: chartGenerator.generateChart(data, mockRecommendation)
          };
        } catch (error) {
          console.warn('Failed to generate chart for recommendation:', rec.chartType);
          return null;
        }
      }).filter(Boolean);
    }

    res.json({
      query,
      copilotResponse,
      chartConfigurations,
      metadata: {
        processedAt: new Date().toISOString(),
        hasData: !!data,
        recommendationCount: chartConfigurations.length
      }
    });

  } catch (error) {
    console.error('Copilot query error:', error);
    res.status(500).json({ 
      error: 'Query processing failed', 
      details: error.message 
    });
  }
});

/**
 * Upload and parse data file
 */
app.post('/api/data/upload', upload.single('dataFile'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filePath = req.file.path;
    const originalName = req.file.originalname;
    const extension = path.extname(originalName).toLowerCase();

    let data = [];

    if (extension === '.csv') {
      // Parse CSV
      data = await new Promise((resolve, reject) => {
        const results = [];
        fs.createReadStream(filePath)
          .pipe(csv())
          .on('data', (row) => {
            // Convert numeric strings to numbers
            const processedRow = {};
            Object.keys(row).forEach(key => {
              const value = row[key];
              if (value && !isNaN(value) && !isNaN(parseFloat(value))) {
                processedRow[key] = parseFloat(value);
              } else {
                processedRow[key] = value;
              }
            });
            results.push(processedRow);
          })
          .on('end', () => resolve(results))
          .on('error', (error) => {
            console.error('CSV parsing error:', error);
            reject(error);
          });
      });
    } else if (extension === '.xlsx' || extension === '.xls') {
      // Parse Excel
      const workbook = XLSX.readFile(filePath);
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      data = XLSX.utils.sheet_to_json(worksheet);
    } else {
      // Clean up uploaded file
      fs.unlinkSync(filePath);
      return res.status(400).json({ error: 'Unsupported file format. Please use CSV or Excel files.' });
    }

    // Clean up uploaded file
    fs.unlinkSync(filePath);

    if (data.length === 0) {
      return res.status(400).json({ error: 'No data found in file' });
    }

    console.log(`Successfully parsed ${data.length} rows from ${originalName}`);
    console.log('Sample data:', data.slice(0, 2));

    // Analyze the uploaded data
    console.log('Starting data analysis...');
    const analysis = dataAnalyzer.analyzeDataset(data);
    console.log('Analysis complete. Found', analysis.recommendations.length, 'recommendations');

    res.json({
      data: data.slice(0, 100), // Limit response size
      totalRows: data.length,
      analysis: {
        dataInfo: analysis.dataInfo,
        recommendations: analysis.recommendations.slice(0, 5)
      },
      metadata: {
        fileName: originalName,
        uploadedAt: new Date().toISOString()
      }
    });

  } catch (error) {
    console.error('File upload error:', error);
    console.error('Error stack:', error.stack);
    
    // Clean up file if it exists
    if (req.file && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (cleanupError) {
        console.error('File cleanup error:', cleanupError);
      }
    }
    
    res.status(500).json({ 
      error: 'File processing failed', 
      details: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * Get sample datasets
 */
app.get('/api/data/samples', (req, res) => {
  try {
    const sampleDatasets = {
      salesData: {
        name: 'Sales Performance',
        description: 'Monthly sales data across different regions',
        data: [
          { month: '2024-01', region: 'North', sales: 45000, units: 150 },
          { month: '2024-02', region: 'North', sales: 52000, units: 175 },
          { month: '2024-03', region: 'North', sales: 48000, units: 160 },
          { month: '2024-01', region: 'South', sales: 38000, units: 125 },
          { month: '2024-02', region: 'South', sales: 41000, units: 140 },
          { month: '2024-03', region: 'South', sales: 44000, units: 145 },
          { month: '2024-01', region: 'East', sales: 50000, units: 165 },
          { month: '2024-02', region: 'East', sales: 55000, units: 185 },
          { month: '2024-03', region: 'East', sales: 53000, units: 175 },
          { month: '2024-01', region: 'West', sales: 42000, units: 135 },
          { month: '2024-02', region: 'West', sales: 46000, units: 155 },
          { month: '2024-03', region: 'West', sales: 49000, units: 165 }
        ]
      },
      customerSegments: {
        name: 'Customer Segments',
        description: 'Customer distribution by segment and satisfaction',
        data: [
          { segment: 'Premium', customers: 1250, satisfaction: 8.5, revenue: 125000 },
          { segment: 'Standard', customers: 3500, satisfaction: 7.2, revenue: 87500 },
          { segment: 'Basic', customers: 2800, satisfaction: 6.8, revenue: 42000 },
          { segment: 'Enterprise', customers: 450, satisfaction: 9.1, revenue: 180000 }
        ]
      },
      productPerformance: {
        name: 'Product Performance',
        description: 'Product metrics including price, sales, and ratings',
        data: [
          { product: 'Widget A', price: 25.99, sales: 1200, rating: 4.2, category: 'Electronics' },
          { product: 'Widget B', price: 45.50, sales: 850, rating: 4.7, category: 'Electronics' },
          { product: 'Gadget X', price: 12.99, sales: 2100, rating: 3.9, category: 'Accessories' },
          { product: 'Gadget Y', price: 67.00, sales: 550, rating: 4.8, category: 'Accessories' },
          { product: 'Tool Pro', price: 89.99, sales: 450, rating: 4.5, category: 'Tools' },
          { product: 'Tool Lite', price: 34.50, sales: 1100, rating: 4.1, category: 'Tools' }
        ]
      },
      weatherData: {
        name: 'Weather Trends',
        description: 'Temperature and humidity data over time',
        data: [
          { date: '2024-01-01', temperature: 22.5, humidity: 65, precipitation: 0, wind_speed: 12 },
          { date: '2024-01-02', temperature: 25.1, humidity: 58, precipitation: 0, wind_speed: 8 },
          { date: '2024-01-03', temperature: 18.3, humidity: 72, precipitation: 5.2, wind_speed: 15 },
          { date: '2024-01-04', temperature: 20.7, humidity: 68, precipitation: 2.1, wind_speed: 10 },
          { date: '2024-01-05', temperature: 28.9, humidity: 45, precipitation: 0, wind_speed: 6 },
          { date: '2024-01-06', temperature: 32.1, humidity: 40, precipitation: 0, wind_speed: 4 },
          { date: '2024-01-07', temperature: 29.4, humidity: 52, precipitation: 0, wind_speed: 7 },
          { date: '2024-01-08', temperature: 23.6, humidity: 63, precipitation: 8.5, wind_speed: 18 },
          { date: '2024-01-09', temperature: 19.8, humidity: 75, precipitation: 12.3, wind_speed: 22 },
          { date: '2024-01-10', temperature: 21.2, humidity: 70, precipitation: 3.7, wind_speed: 14 },
          { date: '2024-01-11', temperature: 26.8, humidity: 55, precipitation: 0, wind_speed: 9 },
          { date: '2024-01-12', temperature: 30.5, humidity: 42, precipitation: 0, wind_speed: 5 }
        ]
      }
    };

    res.json(sampleDatasets);
  } catch (error) {
    console.error('Sample data error:', error);
    res.status(500).json({ error: 'Failed to load sample data' });
  }
});

/**
 * Get chart suggestions for improvement
 */
app.post('/api/chart/suggestions', async (req, res) => {
  try {
    const { chartConfig, data, userFeedback } = req.body;
    
    const suggestions = await copilotIntegration.suggestImprovements(
      chartConfig, 
      data, 
      userFeedback
    );

    res.json(suggestions);
  } catch (error) {
    console.error('Suggestions error:', error);
    res.status(500).json({ 
      error: 'Failed to generate suggestions', 
      details: error.message 
    });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  console.error('Unhandled error:', error);
  res.status(500).json({ 
    error: 'Internal server error',
    details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Copilot Chart POC Server running on port ${PORT}`);
  console.log(`📊 Dashboard available at: http://localhost:${PORT}`);
  console.log(`🔗 API endpoints:`);
  console.log(`   POST /api/analyze - Analyze data and get recommendations`);
  console.log(`   POST /api/chart/generate - Generate specific chart`);
  console.log(`   POST /api/copilot/query - Process natural language queries`);
  console.log(`   POST /api/data/upload - Upload and parse data files`);
  console.log(`   GET  /api/data/samples - Get sample datasets`);
});

module.exports = app;