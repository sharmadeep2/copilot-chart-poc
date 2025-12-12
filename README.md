# Copilot Chart POC

A proof-of-concept application that demonstrates intelligent chart generation using AI. The system analyzes your data and automatically recommends the most appropriate chart types, then generates interactive visualizations.

## Features

### 🤖 AI-Powered Chart Intelligence
- **Automatic Chart Type Selection**: Analyzes data characteristics (numerical, categorical, temporal) to recommend optimal chart types
- **Confidence Scoring**: Provides confidence levels for each recommendation with detailed reasoning
- **Pattern Detection**: Identifies time series, correlations, distributions, and hierarchical patterns
- **Natural Language Queries**: Ask questions about your data in plain English

### 📊 Dynamic Chart Generation
- **Multiple Chart Libraries**: Supports Chart.js and Plotly for different visualization needs
- **Interactive Charts**: Fully interactive charts with hover effects, zoom, and pan
- **Export Capabilities**: Download charts as PNG images
- **Responsive Design**: Charts adapt to different screen sizes

### 🔍 Data Analysis Engine
- **Smart Data Type Detection**: Automatically identifies numerical, categorical, and temporal data
- **Statistical Analysis**: Calculates mean, median, standard deviation, correlations
- **Pattern Recognition**: Detects trends, seasonality, outliers, and relationships
- **Data Quality Assessment**: Identifies missing values and data inconsistencies

### 💬 Copilot Integration
- **Natural Language Processing**: Understands queries like "show me sales trends over time"
- **Context-Aware Responses**: Considers your data structure when providing recommendations
- **Chart Explanations**: Provides reasoning for each chart type recommendation
- **Alternative Suggestions**: Offers multiple visualization approaches

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn

### Installation

1. **Clone or download the project**
   ```bash
   cd copilot-chart-poc
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables (Optional)**
   ```bash
   cp .env.example .env
   # Edit .env and add your OpenAI API key for enhanced Copilot features
   ```

4. **Start the server**
   ```bash
   npm start
   # or for development with auto-reload
   npm run dev
   ```

5. **Open your browser**
   Navigate to `http://localhost:3000`

## Usage Guide

### 1. Data Input Methods

#### Sample Datasets
- **Sales Performance**: Monthly sales data across regions
- **Customer Segments**: Customer distribution and satisfaction metrics
- **Product Performance**: Product metrics with ratings and categories
- **Weather Trends**: Time-series temperature and humidity data

#### File Upload
- Supports CSV and Excel files (.csv, .xlsx, .xls)
- Automatic data parsing and type detection
- Handles up to 10MB files

#### Manual Input
- JSON format data entry
- Real-time validation
- Example templates provided

### 2. Copilot Queries

Ask natural language questions like:
- "Show me sales trends over time"
- "Compare customer segments by satisfaction"
- "What's the distribution of product ratings?"
- "How do temperature and humidity correlate?"
- "Create a chart showing regional performance"

### 3. Chart Types Supported

#### Time Series
- **Line Charts**: Trends over time
- **Area Charts**: Cumulative changes

#### Comparisons
- **Bar Charts**: Category comparisons
- **Horizontal Bars**: Long category names
- **Grouped Bars**: Multiple series

#### Distributions
- **Histograms**: Frequency distributions
- **Pie Charts**: Part-to-whole relationships

#### Relationships
- **Scatter Plots**: Correlations between variables
- **Bubble Charts**: Three-dimensional relationships

#### Advanced
- **Heatmaps**: Matrix visualizations
- **Treemaps**: Hierarchical data

## API Documentation

### Analyze Data
```http
POST /api/analyze
Content-Type: application/json

{
  "data": [
    {"category": "A", "value": 100},
    {"category": "B", "value": 150}
  ],
  "options": {
    "library": "chartjs"
  }
}
```

### Copilot Query
```http
POST /api/copilot/query
Content-Type: application/json

{
  "query": "Show me a trend chart",
  "data": [...],
  "context": {}
}
```

### Generate Specific Chart
```http
POST /api/chart/generate
Content-Type: application/json

{
  "data": [...],
  "chartType": "bar",
  "config": {},
  "library": "chartjs"
}
```

### Upload File
```http
POST /api/data/upload
Content-Type: multipart/form-data

dataFile: [file]
```

## Architecture

### Core Modules

1. **DataAnalyzer** (`src/modules/dataAnalyzer.js`)
   - Data type detection
   - Pattern recognition
   - Statistical analysis
   - Chart type recommendations

2. **ChartGenerator** (`src/modules/chartGenerator.js`)
   - Multi-library chart generation
   - Configuration optimization
   - Style and theming

3. **CopilotIntegration** (`src/modules/copilotIntegration.js`)
   - Natural language processing
   - Context-aware responses
   - Chart explanations

### Data Flow
```
User Input → Data Analysis → Pattern Detection → Chart Recommendations → Chart Generation → Interactive Display
```

## Customization

### Adding New Chart Types
1. Update `DataAnalyzer` recommendation logic
2. Implement chart generation in `ChartGenerator`
3. Add UI icons and descriptions

### Adding New Data Sources
1. Extend upload handlers in `server.js`
2. Add parsers for new formats
3. Update UI for new input methods

### Enhancing AI Intelligence
1. Improve pattern detection algorithms
2. Add more sophisticated statistical analysis
3. Enhance natural language understanding

## Development

### Project Structure
```
copilot-chart-poc/
├── server.js              # Main server
├── package.json           # Dependencies
├── public/                # Frontend files
│   ├── index.html        # Main interface
│   └── js/app.js         # Frontend logic
├── src/modules/          # Core modules
│   ├── dataAnalyzer.js   # Data analysis engine
│   ├── chartGenerator.js # Chart generation
│   └── copilotIntegration.js # AI integration
└── data/                 # Sample datasets
```

### Running Tests
```bash
npm test
```

### Development Mode
```bash
npm run dev
```

## Troubleshooting

### Common Issues

1. **Charts not displaying**
   - Check browser console for errors
   - Verify Chart.js is loaded
   - Ensure canvas elements exist

2. **File upload fails**
   - Check file format (CSV/Excel)
   - Verify file size < 10MB
   - Ensure proper column headers

3. **Copilot not responding**
   - Verify OpenAI API key (optional)
   - Check internet connection
   - Try with sample data first

### Performance Tips
- Large datasets (>1000 rows) may take longer to process
- Use data sampling for very large files
- Clear browser cache if charts appear corrupted

## Contributing

This is a proof-of-concept project. Areas for enhancement:
- Additional chart libraries (D3.js, Highcharts)
- Advanced statistical analysis
- Real-time data connections
- Enhanced AI models
- Mobile optimization

## License

MIT License - feel free to use and modify for your own projects.

---

**Note**: This POC demonstrates the potential of AI-powered data visualization. For production use, consider adding authentication, data validation, caching, and error recovery mechanisms.