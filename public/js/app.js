/**
 * Frontend JavaScript for Copilot Chart POC
 */

// Global variables
let currentData = null;
let currentAnalysis = null;
let charts = [];

// Initialize the application
document.addEventListener('DOMContentLoaded', function() {
    loadSampleDatasets();
});

/**
 * Load sample datasets
 */
async function loadSampleDatasets() {
    try {
        const response = await fetch('/api/data/samples');
        const datasets = await response.json();
        
        const container = document.getElementById('sampleDatasets');
        container.innerHTML = '';
        
        Object.entries(datasets).forEach(([key, dataset]) => {
            const card = createSampleDataCard(key, dataset);
            container.appendChild(card);
        });
    } catch (error) {
        console.error('Error loading sample datasets:', error);
        showAlert('Failed to load sample datasets', 'danger');
    }
}

/**
 * Create sample data card
 */
function createSampleDataCard(key, dataset) {
    const col = document.createElement('div');
    col.className = 'col-md-6 mb-3';
    
    col.innerHTML = `
        <div class="card sample-data-card h-100" onclick="loadSampleData('${key}')">
            <div class="card-body">
                <h5 class="card-title">
                    <i class="fas fa-chart-pie me-2"></i>${dataset.name}
                </h5>
                <p class="card-text">${dataset.description}</p>
                <div class="d-flex justify-content-between align-items-center">
                    <small class="text-muted">${dataset.data.length} records</small>
                    <span class="insight-badge">Click to analyze</span>
                </div>
            </div>
        </div>
    `;
    
    return col;
}

/**
 * Load sample data and analyze
 */
async function loadSampleData(key) {
    showLoadingModal();
    
    try {
        const response = await fetch('/api/data/samples');
        const datasets = await response.json();
        
        if (datasets[key]) {
            currentData = datasets[key].data;
            await analyzeData(currentData);
        }
    } catch (error) {
        console.error('Error loading sample data:', error);
        showAlert('Failed to load sample data', 'danger');
    } finally {
        hideLoadingModal();
    }
}

/**
 * Upload and analyze file
 */
async function uploadFile() {
    const fileInput = document.getElementById('fileInput');
    const file = fileInput.files[0];
    
    if (!file) {
        showAlert('Please select a file to upload', 'warning');
        return;
    }
    
    console.log('Uploading file:', file.name, 'Size:', file.size, 'Type:', file.type);
    showLoadingModal();
    
    const formData = new FormData();
    formData.append('dataFile', file);
    
    try {
        console.log('Starting upload...');
        const response = await fetch('/api/data/upload', {
            method: 'POST',
            body: formData
        });
        
        console.log('Upload response status:', response.status);
        
        if (!response.ok) {
            const errorText = await response.text();
            console.error('Server error response:', errorText);
            throw new Error(`Server error: ${response.status} - ${errorText}`);
        }
        
        const result = await response.json();
        console.log('Upload result:', result);
        
        if (!result.data || result.data.length === 0) {
            throw new Error('No data found in the uploaded file');
        }
        
        currentData = result.data;
        
        // Generate chart configurations
        try {
            await analyzeData(currentData);
        } catch (analysisError) {
            console.warn('Analysis failed, but showing data anyway:', analysisError);
            displayDataPreview(currentData);
        }
        
        showAlert(`Successfully uploaded ${result.metadata.fileName} with ${result.totalRows} rows`, 'success');
    } catch (error) {
        console.error('Error uploading file:', error);
        showAlert(`Upload failed: ${error.message}`, 'danger');
    } finally {
        hideLoadingModal();
    }
}

/**
 * Analyze manual data input
 */
async function analyzeManualData() {
    const input = document.getElementById('manualDataInput').value.trim();
    
    if (!input) {
        showAlert('Please enter some data', 'warning');
        return;
    }
    
    try {
        const data = JSON.parse(input);
        if (!Array.isArray(data)) {
            throw new Error('Data must be an array');
        }
        
        showLoadingModal();
        currentData = data;
        await analyzeData(data);
    } catch (error) {
        console.error('Error parsing manual data:', error);
        showAlert('Invalid JSON format. Please check your data structure.', 'danger');
    } finally {
        hideLoadingModal();
    }
}

/**
 * Analyze data using the API
 */
async function analyzeData(data) {
    try {
        const response = await fetch('/api/analyze', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ data })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        currentAnalysis = result;
        
        displayAnalysis(result);
        displayDataPreview(data);
        
    } catch (error) {
        console.error('Error analyzing data:', error);
        showAlert('Failed to analyze data', 'danger');
    }
}

/**
 * Display analysis results
 */
function displayAnalysis(analysis) {
    displayRecommendations(analysis.analysis.recommendations);
    displayCharts(analysis.chartConfigurations);
    
    document.getElementById('analysisSection').style.display = 'block';
}

/**
 * Display recommendations
 */
function displayRecommendations(recommendations) {
    const container = document.getElementById('recommendations');
    container.innerHTML = '';
    
    recommendations.forEach((rec, index) => {
        const card = document.createElement('div');
        card.className = 'card recommendation-card mb-3';
        
        const confidenceColor = rec.confidence > 0.8 ? 'success' : rec.confidence > 0.6 ? 'warning' : 'danger';
        
        card.innerHTML = `
            <div class="card-body">
                <h6 class="card-title">
                    <i class="fas fa-chart-${getChartIcon(rec.type)} me-2"></i>
                    ${rec.type.charAt(0).toUpperCase() + rec.type.slice(1)} Chart
                </h6>
                <p class="card-text small">${rec.reason}</p>
                <div class="confidence-bar mb-2">
                    <div class="confidence-fill bg-${confidenceColor}" style="width: ${rec.confidence * 100}%"></div>
                </div>
                <small class="text-muted">Confidence: ${Math.round(rec.confidence * 100)}%</small>
            </div>
        `;
        
        container.appendChild(card);
    });
}

/**
 * Display charts
 */
function displayCharts(chartConfigurations) {
    // Clear existing charts
    charts.forEach(chart => {
        if (chart && typeof chart.destroy === 'function') {
            chart.destroy();
        }
    });
    charts = [];
    
    const tabsContainer = document.getElementById('chartTabs');
    const contentContainer = document.getElementById('chartContent');
    
    // Create tabs
    tabsContainer.innerHTML = `
        <ul class="nav nav-pills mb-3">
            ${chartConfigurations.map((config, index) => `
                <li class="nav-item">
                    <a class="nav-link ${index === 0 ? 'active' : ''}" 
                       data-bs-toggle="pill" 
                       href="#chart-${index}">
                        <i class="fas fa-chart-${getChartIcon(config.recommendation.type)} me-2"></i>
                        ${config.recommendation.type.charAt(0).toUpperCase() + config.recommendation.type.slice(1)}
                    </a>
                </li>
            `).join('')}
        </ul>
    `;
    
    // Create content
    contentContainer.innerHTML = `
        <div class="tab-content">
            ${chartConfigurations.map((config, index) => `
                <div class="tab-pane fade ${index === 0 ? 'show active' : ''}" id="chart-${index}">
                    <div class="card">
                        <div class="card-header d-flex justify-content-between align-items-center">
                            <h6 class="mb-0">${config.recommendation.type.charAt(0).toUpperCase() + config.recommendation.type.slice(1)} Chart</h6>
                            <div>
                                <span class="badge bg-primary">Confidence: ${Math.round(config.recommendation.confidence * 100)}%</span>
                                <button class="btn btn-sm btn-outline-secondary ms-2" onclick="exportChart(${index})">
                                    <i class="fas fa-download"></i> Export
                                </button>
                            </div>
                        </div>
                        <div class="card-body">
                            <div class="chart-container">
                                <canvas id="chart-canvas-${index}"></canvas>
                            </div>
                            <p class="text-muted mt-2">
                                <i class="fas fa-info-circle me-2"></i>
                                ${config.recommendation.reason}
                            </p>
                        </div>
                    </div>
                </div>
            `).join('')}
        </div>
    `;
    
    // Render charts
    setTimeout(() => {
        chartConfigurations.forEach((config, index) => {
            const canvas = document.getElementById(`chart-canvas-${index}`);
            if (canvas) {
                const chart = new Chart(canvas, config.chartConfig);
                charts[index] = chart;
            }
        });
    }, 100);
}

/**
 * Display data preview
 */
function displayDataPreview(data) {
    const table = document.getElementById('dataPreviewTable');
    
    if (!data || data.length === 0) {
        table.innerHTML = '<tr><td colspan="100%">No data available</td></tr>';
        return;
    }
    
    const columns = Object.keys(data[0]);
    const preview = data.slice(0, 10); // Show first 10 rows
    
    table.innerHTML = `
        <thead class="table-dark">
            <tr>
                ${columns.map(col => `<th>${col}</th>`).join('')}
            </tr>
        </thead>
        <tbody>
            ${preview.map(row => `
                <tr>
                    ${columns.map(col => `<td>${row[col] || ''}</td>`).join('')}
                </tr>
            `).join('')}
            ${data.length > 10 ? `
                <tr>
                    <td colspan="${columns.length}" class="text-center text-muted">
                        ... and ${data.length - 10} more rows
                    </td>
                </tr>
            ` : ''}
        </tbody>
    `;
    
    document.getElementById('dataPreviewSection').style.display = 'block';
}

/**
 * Process Copilot query
 */
async function processCopilotQuery() {
    const query = document.getElementById('copilotQuery').value.trim();
    
    if (!query) {
        showAlert('Please enter a question about your data', 'warning');
        return;
    }
    
    showLoadingModal();
    
    try {
        const response = await fetch('/api/copilot/query', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ 
                query, 
                data: currentData 
            })
        });
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        displayCopilotResponse(result);
        
        // If we have chart configurations, display them
        if (result.chartConfigurations && result.chartConfigurations.length > 0) {
            displayCharts(result.chartConfigurations);
            document.getElementById('analysisSection').style.display = 'block';
        }
        
    } catch (error) {
        console.error('Error processing Copilot query:', error);
        showAlert('Failed to process your query', 'danger');
    } finally {
        hideLoadingModal();
    }
}

/**
 * Display Copilot response
 */
function displayCopilotResponse(result) {
    const container = document.getElementById('copilotResponse');
    const response = result.copilotResponse;
    
    container.innerHTML = `
        <div class="row">
            <div class="col-md-8">
                <h5><i class="fas fa-robot me-2"></i>Copilot's Analysis</h5>
                <p class="mb-3">${response.interpretation}</p>
                
                <h6><i class="fas fa-lightbulb me-2"></i>Key Insights</h6>
                <p class="mb-3">${response.insights}</p>
                
                <h6><i class="fas fa-chart-line me-2"></i>Recommendations</h6>
                <div class="row">
                    ${response.recommendations.map(rec => `
                        <div class="col-md-6 mb-2">
                            <div class="card border-primary h-100">
                                <div class="card-body p-3">
                                    <h6 class="card-title">
                                        <i class="fas fa-chart-${getChartIcon(rec.chartType)} me-2"></i>
                                        ${rec.chartType.charAt(0).toUpperCase() + rec.chartType.slice(1)}
                                    </h6>
                                    <p class="card-text small">${rec.reasoning}</p>
                                    <div class="progress" style="height: 6px;">
                                        <div class="progress-bar bg-primary" 
                                             style="width: ${rec.confidence * 100}%"></div>
                                    </div>
                                    <small class="text-muted">${Math.round(rec.confidence * 100)}% confidence</small>
                                </div>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            <div class="col-md-4">
                <div class="card bg-light">
                    <div class="card-body">
                        <h6><i class="fas fa-question-circle me-2"></i>Your Question</h6>
                        <p class="text-muted">"${result.query}"</p>
                        
                        <h6 class="mt-3"><i class="fas fa-alternate-list me-2"></i>Alternatives</h6>
                        <p class="small text-muted">${response.alternatives}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    document.getElementById('copilotResponseSection').style.display = 'block';
}

/**
 * Handle query input keypress
 */
function handleQueryKeyPress(event) {
    if (event.key === 'Enter') {
        processCopilotQuery();
    }
}

/**
 * Export chart
 */
function exportChart(index) {
    const chart = charts[index];
    if (chart) {
        const url = chart.toBase64Image();
        const link = document.createElement('a');
        link.download = `chart-${index}.png`;
        link.href = url;
        link.click();
    }
}

/**
 * Get chart icon for font awesome
 */
function getChartIcon(chartType) {
    const icons = {
        'line': 'line',
        'bar': 'bar',
        'pie': 'pie',
        'scatter': 'dot-circle',
        'area': 'area',
        'histogram': 'chart-histogram',
        'bubble': 'circle',
        'radar': 'compass',
        'heatmap': 'th',
        'treemap': 'tree'
    };
    
    return icons[chartType] || 'chart-bar';
}

/**
 * Show loading modal
 */
function showLoadingModal() {
    const modal = new bootstrap.Modal(document.getElementById('loadingModal'));
    modal.show();
}

/**
 * Hide loading modal
 */
function hideLoadingModal() {
    const modal = bootstrap.Modal.getInstance(document.getElementById('loadingModal'));
    if (modal) {
        modal.hide();
    }
}

/**
 * Test analysis with simple data
 */
async function testAnalysis() {
    showLoadingModal();
    
    try {
        const response = await fetch('/api/test');
        
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        
        const result = await response.json();
        
        // Set current data and analysis
        currentData = result.testData;
        currentAnalysis = result;
        
        // Display results
        displayAnalysis(result);
        displayDataPreview(result.testData);
        
        showAlert('Test analysis completed successfully!', 'success');
        
    } catch (error) {
        console.error('Test analysis error:', error);
        showAlert('Test analysis failed: ' + error.message, 'danger');
    } finally {
        hideLoadingModal();
    }
}

/**
 * Show alert message
 */
function showAlert(message, type = 'info') {
    // Remove existing alerts
    const existingAlerts = document.querySelectorAll('.alert-custom');
    existingAlerts.forEach(alert => alert.remove());
    
    // Create new alert
    const alert = document.createElement('div');
    alert.className = `alert alert-${type} alert-dismissible fade show alert-custom position-fixed`;
    alert.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    alert.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(alert);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (alert.parentNode) {
            alert.remove();
        }
    }, 5000);
}