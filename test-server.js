// Minimal test server to diagnose issues
const express = require('express');
const app = express();
const PORT = 3000;

app.use(express.json());

app.get('/health', (req, res) => {
  res.json({ status: 'OK', message: 'Server is running' });
});

// Serve demo page
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/demo.html');
});

app.get('/api/simple-test', (req, res) => {
  res.json({ 
    message: 'Simple test working',
    timestamp: new Date().toISOString()
  });
});

// Test data analysis without complex modules
app.get('/api/basic-test', (req, res) => {
  try {
    const testData = [
      { category: 'A', value: 100 },
      { category: 'B', value: 150 },
      { category: 'C', value: 80 }
    ];

    const chartConfig = {
      type: 'bar',
      data: {
        labels: testData.map(d => d.category),
        datasets: [{
          label: 'Test Data',
          data: testData.map(d => d.value),
          backgroundColor: ['#FF6384', '#36A2EB', '#FFCE56']
        }]
      },
      options: {
        responsive: true,
        plugins: {
          title: { display: true, text: 'Test Bar Chart' }
        }
      }
    };

    res.json({
      message: 'Basic test successful',
      data: testData,
      chartConfig: chartConfig
    });
  } catch (error) {
    console.error('Basic test error:', error);
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Minimal Test Server running on port ${PORT}`);
  console.log(`📊 Test at: http://localhost:${PORT}/api/basic-test`);
});

// Handle errors
process.on('uncaughtException', (error) => {
  console.error('Uncaught Exception:', error);
});

process.on('unhandledRejection', (error) => {
  console.error('Unhandled Rejection:', error);
});