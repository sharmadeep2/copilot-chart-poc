/**
 * Data Analysis Module
 * Analyzes datasets to determine characteristics and recommend optimal chart types
 */

class DataAnalyzer {
  constructor() {
    this.chartTypes = {
      LINE: 'line',
      BAR: 'bar',
      PIE: 'pie',
      SCATTER: 'scatter',
      HISTOGRAM: 'histogram',
      HEATMAP: 'heatmap',
      AREA: 'area',
      BUBBLE: 'bubble',
      RADAR: 'radar',
      TREEMAP: 'treemap'
    };
  }

  /**
   * Analyzes dataset and returns comprehensive analysis
   * @param {Array} data - Array of data objects
   * @param {Object} options - Analysis options
   * @returns {Object} Analysis results with chart recommendations
   */
  analyzeDataset(data, options = {}) {
    try {
      console.log('DataAnalyzer: Starting analysis of', data.length, 'rows');
      
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Invalid dataset: Data must be a non-empty array');
      }

      console.log('DataAnalyzer: Getting data info...');
      const dataInfo = this.getDataInfo(data);
      
      console.log('DataAnalyzer: Analyzing columns...');
      const columnAnalysis = this.analyzeColumns(data);
      
      console.log('DataAnalyzer: Detecting patterns...');
      const patterns = this.detectPatterns(data);
      
      const analysis = {
        dataInfo,
        columnAnalysis,
        patterns,
        recommendations: [],
        confidence: 0
      };

      console.log('DataAnalyzer: Recommending chart types...');
      analysis.recommendations = this.recommendChartTypes(analysis);
      
      console.log('DataAnalyzer: Analysis complete with', analysis.recommendations.length, 'recommendations');
      return analysis;
      
    } catch (error) {
      console.error('DataAnalyzer: Error during analysis:', error);
      throw error;
    }
  }

  /**
   * Get basic information about the dataset
   */
  getDataInfo(data) {
    const sampleRow = data[0];
    const columns = Object.keys(sampleRow);
    
    return {
      rowCount: data.length,
      columnCount: columns.length,
      columns: columns,
      sampleData: data.slice(0, 3)
    };
  }

  /**
   * Analyze each column for data types and characteristics
   */
  analyzeColumns(data) {
    const sampleRow = data[0];
    const columns = Object.keys(sampleRow);
    const analysis = {};

    columns.forEach(column => {
      const values = data.map(row => row[column]).filter(val => val != null);
      
      analysis[column] = {
        dataType: this.detectDataType(values),
        uniqueValues: new Set(values).size,
        nullCount: data.length - values.length,
        isNumerical: this.isNumerical(values),
        isCategorical: this.isCategorical(values),
        isTemporal: this.isTemporal(values),
        statistics: this.getStatistics(values)
      };
    });

    return analysis;
  }

  /**
   * Detect patterns in the data
   */
  detectPatterns(data) {
    try {
      const columns = Object.keys(data[0]);
      const patterns = {};

      console.log('DataAnalyzer: Detecting time series patterns...');
      patterns.timeSeries = this.detectTimeSeriesPattern(data, columns);
      
      console.log('DataAnalyzer: Detecting correlations...');
      patterns.correlations = this.detectCorrelations(data, columns);
      
      console.log('DataAnalyzer: Detecting category distributions...');
      patterns.categoryDistribution = this.detectCategoryDistribution(data, columns);
      
      console.log('DataAnalyzer: Detecting hierarchical patterns...');
      patterns.hierarchical = this.detectHierarchicalPattern(data, columns);

      console.log('DataAnalyzer: Pattern detection complete');
      return patterns;
    } catch (error) {
      console.error('DataAnalyzer: Error in pattern detection:', error);
      return {
        timeSeries: { detected: false },
        correlations: [],
        categoryDistribution: [],
        hierarchical: { detected: false }
      };
    }
  }

  /**
   * Recommend chart types based on analysis
   */
  recommendChartTypes(analysis) {
    const recommendations = [];
    const { columnAnalysis, patterns, dataInfo } = analysis;
    const columns = Object.keys(columnAnalysis);

    // Time series data
    if (patterns.timeSeries.detected) {
      recommendations.push({
        type: this.chartTypes.LINE,
        confidence: 0.9,
        reason: 'Time series data detected - line charts show trends over time effectively',
        config: this.getTimeSeriesConfig(patterns.timeSeries)
      });

      recommendations.push({
        type: this.chartTypes.AREA,
        confidence: 0.7,
        reason: 'Area charts can show cumulative trends in time series data',
        config: this.getAreaConfig(patterns.timeSeries)
      });
    }

    // Categorical data with numerical values
    const categoricalCols = columns.filter(col => columnAnalysis[col].isCategorical);
    const numericalCols = columns.filter(col => columnAnalysis[col].isNumerical);

    if (categoricalCols.length > 0 && numericalCols.length > 0) {
      // Bar chart for category comparison
      recommendations.push({
        type: this.chartTypes.BAR,
        confidence: 0.8,
        reason: 'Categorical data with numerical values - ideal for comparison',
        config: this.getBarConfig(categoricalCols[0], numericalCols[0])
      });

      // Pie chart for single category with parts-to-whole relationship
      if (categoricalCols.length === 1 && numericalCols.length === 1) {
        const uniqueCategories = columnAnalysis[categoricalCols[0]].uniqueValues;
        if (uniqueCategories <= 8) {
          recommendations.push({
            type: this.chartTypes.PIE,
            confidence: 0.7,
            reason: 'Single categorical variable with numerical values - shows part-to-whole relationship',
            config: this.getPieConfig(categoricalCols[0], numericalCols[0])
          });
        }
      }
    }

    // Two numerical variables - scatter plot
    if (numericalCols.length >= 2) {
      recommendations.push({
        type: this.chartTypes.SCATTER,
        confidence: 0.8,
        reason: 'Multiple numerical variables - scatter plot reveals correlations',
        config: this.getScatterConfig(numericalCols[0], numericalCols[1])
      });

      // Bubble chart if we have 3+ numerical columns
      if (numericalCols.length >= 3) {
        recommendations.push({
          type: this.chartTypes.BUBBLE,
          confidence: 0.6,
          reason: 'Three or more numerical dimensions - bubble chart shows multi-dimensional relationships',
          config: this.getBubbleConfig(numericalCols.slice(0, 3))
        });
      }
    }

    // Single numerical variable - histogram
    if (numericalCols.length === 1 && categoricalCols.length === 0) {
      recommendations.push({
        type: this.chartTypes.HISTOGRAM,
        confidence: 0.7,
        reason: 'Single numerical variable - histogram shows distribution',
        config: this.getHistogramConfig(numericalCols[0])
      });
    }

    // Hierarchical data
    if (patterns.hierarchical.detected) {
      recommendations.push({
        type: this.chartTypes.TREEMAP,
        confidence: 0.8,
        reason: 'Hierarchical structure detected - treemap shows nested relationships',
        config: this.getTreemapConfig(patterns.hierarchical)
      });
    }

    // Sort by confidence
    return recommendations.sort((a, b) => b.confidence - a.confidence);
  }

  // Helper methods for data type detection
  detectDataType(values) {
    const sample = values.slice(0, 10);
    
    if (sample.every(val => typeof val === 'number' || !isNaN(Number(val)))) {
      return 'numerical';
    }
    
    if (sample.every(val => this.isValidDate(val))) {
      return 'temporal';
    }
    
    return 'categorical';
  }

  isNumerical(values) {
    return values.every(val => typeof val === 'number' || !isNaN(Number(val)));
  }

  isCategorical(values) {
    const uniqueCount = new Set(values).size;
    return uniqueCount < values.length * 0.5 && uniqueCount < 50;
  }

  isTemporal(values) {
    return values.every(val => this.isValidDate(val));
  }

  isValidDate(value) {
    const date = new Date(value);
    return date instanceof Date && !isNaN(date);
  }

  getStatistics(values) {
    if (!this.isNumerical(values)) return null;
    
    const numbers = values.map(v => Number(v));
    const sorted = numbers.sort((a, b) => a - b);
    
    return {
      min: Math.min(...numbers),
      max: Math.max(...numbers),
      mean: numbers.reduce((a, b) => a + b, 0) / numbers.length,
      median: sorted[Math.floor(sorted.length / 2)],
      std: this.calculateStandardDeviation(numbers)
    };
  }

  calculateStandardDeviation(values) {
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const squaredDiffs = values.map(val => Math.pow(val - mean, 2));
    return Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length);
  }

  // Pattern detection methods
  detectTimeSeriesPattern(data, columns) {
    const timeColumns = columns.filter(col => 
      data.every(row => this.isValidDate(row[col]))
    );

    if (timeColumns.length > 0) {
      return {
        detected: true,
        timeColumn: timeColumns[0],
        valueColumns: columns.filter(col => 
          col !== timeColumns[0] && this.isNumerical(data.map(row => row[col]))
        )
      };
    }

    return { detected: false };
  }

  detectCorrelations(data, columns) {
    try {
      const numericalColumns = columns.filter(col => 
        this.isNumerical(data.map(row => row[col]))
      );

      console.log('DataAnalyzer: Found numerical columns:', numericalColumns);

      const correlations = [];
      // Limit to prevent excessive computation
      const maxColumns = Math.min(numericalColumns.length, 5);
      
      for (let i = 0; i < maxColumns; i++) {
        for (let j = i + 1; j < maxColumns; j++) {
          const col1 = numericalColumns[i];
          const col2 = numericalColumns[j];
          
          try {
            const correlation = this.calculateCorrelation(
              data.map(row => Number(row[col1])),
              data.map(row => Number(row[col2]))
            );
            correlations.push({ col1, col2, correlation });
          } catch (corrError) {
            console.warn('Correlation calculation failed for', col1, col2, corrError);
          }
        }
      }

      return correlations;
    } catch (error) {
      console.error('DataAnalyzer: Error detecting correlations:', error);
      return [];
    }
  }

  calculateCorrelation(x, y) {
    const n = x.length;
    const sumX = x.reduce((a, b) => a + b, 0);
    const sumY = y.reduce((a, b) => a + b, 0);
    const sumXY = x.reduce((sum, xi, i) => sum + xi * y[i], 0);
    const sumX2 = x.reduce((sum, xi) => sum + xi * xi, 0);
    const sumY2 = y.reduce((sum, yi) => sum + yi * yi, 0);

    const correlation = (n * sumXY - sumX * sumY) / 
      Math.sqrt((n * sumX2 - sumX * sumX) * (n * sumY2 - sumY * sumY));

    return isNaN(correlation) ? 0 : correlation;
  }

  detectCategoryDistribution(data, columns) {
    const categoricalColumns = columns.filter(col => 
      this.isCategorical(data.map(row => row[col]))
    );

    return categoricalColumns.map(col => {
      const values = data.map(row => row[col]);
      const distribution = {};
      values.forEach(val => {
        distribution[val] = (distribution[val] || 0) + 1;
      });
      return { column: col, distribution };
    });
  }

  detectHierarchicalPattern(data, columns) {
    // Simple heuristic: look for columns with nested structure or parent-child relationships
    const potentialHierarchy = columns.filter(col => {
      const values = data.map(row => row[col]);
      return values.some(val => 
        typeof val === 'string' && (val.includes('/') || val.includes('\\') || val.includes('.'))
      );
    });

    return {
      detected: potentialHierarchy.length > 0,
      hierarchicalColumns: potentialHierarchy
    };
  }

  // Configuration methods for different chart types
  getTimeSeriesConfig(timeSeriesInfo) {
    return {
      xAxis: timeSeriesInfo.timeColumn,
      yAxis: timeSeriesInfo.valueColumns,
      type: 'temporal'
    };
  }

  getAreaConfig(timeSeriesInfo) {
    return {
      xAxis: timeSeriesInfo.timeColumn,
      yAxis: timeSeriesInfo.valueColumns,
      type: 'temporal',
      stacked: timeSeriesInfo.valueColumns.length > 1
    };
  }

  getBarConfig(categoryColumn, valueColumn) {
    return {
      xAxis: categoryColumn,
      yAxis: valueColumn,
      orientation: 'vertical'
    };
  }

  getPieConfig(categoryColumn, valueColumn) {
    return {
      labelColumn: categoryColumn,
      valueColumn: valueColumn
    };
  }

  getScatterConfig(xColumn, yColumn) {
    return {
      xAxis: xColumn,
      yAxis: yColumn
    };
  }

  getBubbleConfig(columns) {
    return {
      xAxis: columns[0],
      yAxis: columns[1],
      sizeAxis: columns[2]
    };
  }

  getHistogramConfig(column) {
    return {
      column: column,
      bins: 'auto'
    };
  }

  getTreemapConfig(hierarchicalInfo) {
    return {
      hierarchicalColumns: hierarchicalInfo.hierarchicalColumns
    };
  }
}

module.exports = DataAnalyzer;