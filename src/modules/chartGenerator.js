/**
 * Chart Generator Module
 * Creates dynamic charts based on data analysis recommendations
 */

class ChartGenerator {
  constructor() {
    this.supportedLibraries = ['chartjs', 'plotly', 'd3'];
    this.defaultLibrary = 'chartjs';
  }

  /**
   * Generate chart configuration based on analysis recommendations
   * @param {Array} data - Dataset
   * @param {Object} recommendation - Chart recommendation from DataAnalyzer
   * @param {String} library - Chart library to use
   * @returns {Object} Chart configuration
   */
  generateChart(data, recommendation, library = this.defaultLibrary) {
    const { type, config } = recommendation;
    
    switch (library.toLowerCase()) {
      case 'chartjs':
        return this.generateChartJS(data, type, config);
      case 'plotly':
        return this.generatePlotly(data, type, config);
      case 'd3':
        return this.generateD3(data, type, config);
      default:
        throw new Error(`Unsupported chart library: ${library}`);
    }
  }

  /**
   * Generate Chart.js configuration
   */
  generateChartJS(data, type, config) {
    const baseConfig = {
      type: this.mapToChartJSType(type),
      data: {},
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          title: {
            display: true,
            text: this.generateTitle(type, config)
          },
          legend: {
            display: true,
            position: 'top'
          }
        }
      }
    };

    switch (type) {
      case 'line':
        return this.generateLineChartJS(data, config, baseConfig);
      case 'bar':
        return this.generateBarChartJS(data, config, baseConfig);
      case 'pie':
        return this.generatePieChartJS(data, config, baseConfig);
      case 'scatter':
        return this.generateScatterChartJS(data, config, baseConfig);
      case 'area':
        return this.generateAreaChartJS(data, config, baseConfig);
      case 'histogram':
        return this.generateHistogramChartJS(data, config, baseConfig);
      default:
        throw new Error(`Unsupported chart type for Chart.js: ${type}`);
    }
  }

  /**
   * Generate Plotly configuration
   */
  generatePlotly(data, type, config) {
    const layout = {
      title: this.generateTitle(type, config),
      showlegend: true,
      margin: { l: 50, r: 50, t: 50, b: 50 }
    };

    switch (type) {
      case 'line':
        return this.generateLinePlotly(data, config, layout);
      case 'bar':
        return this.generateBarPlotly(data, config, layout);
      case 'pie':
        return this.generatePiePlotly(data, config, layout);
      case 'scatter':
        return this.generateScatterPlotly(data, config, layout);
      case 'bubble':
        return this.generateBubblePlotly(data, config, layout);
      case 'heatmap':
        return this.generateHeatmapPlotly(data, config, layout);
      case 'treemap':
        return this.generateTreemapPlotly(data, config, layout);
      default:
        throw new Error(`Unsupported chart type for Plotly: ${type}`);
    }
  }

  // Chart.js specific implementations
  generateLineChartJS(data, config, baseConfig) {
    const { xAxis, yAxis } = config;
    
    if (Array.isArray(yAxis)) {
      // Multiple series
      baseConfig.data.datasets = yAxis.map((col, index) => ({
        label: col,
        data: data.map(row => ({ x: row[xAxis], y: row[col] })),
        borderColor: this.getColor(index),
        backgroundColor: this.getColor(index, 0.1),
        fill: false
      }));
    } else {
      // Single series
      baseConfig.data.datasets = [{
        label: yAxis,
        data: data.map(row => ({ x: row[xAxis], y: row[yAxis] })),
        borderColor: this.getColor(0),
        backgroundColor: this.getColor(0, 0.1),
        fill: false
      }];
    }

    baseConfig.options.scales = {
      x: {
        type: config.type === 'temporal' ? 'time' : 'linear',
        display: true,
        title: {
          display: true,
          text: xAxis
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: Array.isArray(yAxis) ? 'Value' : yAxis
        }
      }
    };

    return baseConfig;
  }

  generateBarChartJS(data, config, baseConfig) {
    const { xAxis, yAxis } = config;
    
    const labels = [...new Set(data.map(row => row[xAxis]))];
    const values = labels.map(label => {
      const matchingRows = data.filter(row => row[xAxis] === label);
      return matchingRows.reduce((sum, row) => sum + Number(row[yAxis]), 0);
    });

    baseConfig.data.labels = labels;
    baseConfig.data.datasets = [{
      label: yAxis,
      data: values,
      backgroundColor: labels.map((_, index) => this.getColor(index, 0.7)),
      borderColor: labels.map((_, index) => this.getColor(index)),
      borderWidth: 1
    }];

    baseConfig.options.scales = {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: yAxis
        }
      },
      x: {
        title: {
          display: true,
          text: xAxis
        }
      }
    };

    return baseConfig;
  }

  generatePieChartJS(data, config, baseConfig) {
    const { labelColumn, valueColumn } = config;
    
    const aggregated = {};
    data.forEach(row => {
      const label = row[labelColumn];
      const value = Number(row[valueColumn]);
      aggregated[label] = (aggregated[label] || 0) + value;
    });

    const labels = Object.keys(aggregated);
    const values = Object.values(aggregated);

    baseConfig.type = 'pie';
    baseConfig.data.labels = labels;
    baseConfig.data.datasets = [{
      data: values,
      backgroundColor: labels.map((_, index) => this.getColor(index, 0.7)),
      borderColor: labels.map((_, index) => this.getColor(index)),
      borderWidth: 1
    }];

    return baseConfig;
  }

  generateScatterChartJS(data, config, baseConfig) {
    const { xAxis, yAxis } = config;
    
    baseConfig.type = 'scatter';
    baseConfig.data.datasets = [{
      label: `${yAxis} vs ${xAxis}`,
      data: data.map(row => ({
        x: Number(row[xAxis]),
        y: Number(row[yAxis])
      })),
      backgroundColor: this.getColor(0, 0.6),
      borderColor: this.getColor(0)
    }];

    baseConfig.options.scales = {
      x: {
        type: 'linear',
        position: 'bottom',
        title: {
          display: true,
          text: xAxis
        }
      },
      y: {
        title: {
          display: true,
          text: yAxis
        }
      }
    };

    return baseConfig;
  }

  generateAreaChartJS(data, config, baseConfig) {
    const lineConfig = this.generateLineChartJS(data, config, baseConfig);
    
    // Convert line chart to area chart
    lineConfig.data.datasets.forEach(dataset => {
      dataset.fill = config.stacked ? 'stack' : 'origin';
      dataset.backgroundColor = dataset.borderColor.replace('1)', '0.3)');
    });

    return lineConfig;
  }

  generateHistogramChartJS(data, config, baseConfig) {
    const { column, bins } = config;
    const values = data.map(row => Number(row[column])).filter(val => !isNaN(val));
    
    const { binEdges, frequencies } = this.createHistogramBins(values, bins);
    
    baseConfig.type = 'bar';
    baseConfig.data.labels = binEdges.slice(1).map((edge, i) => 
      `${binEdges[i].toFixed(1)} - ${edge.toFixed(1)}`
    );
    baseConfig.data.datasets = [{
      label: 'Frequency',
      data: frequencies,
      backgroundColor: this.getColor(0, 0.7),
      borderColor: this.getColor(0),
      borderWidth: 1
    }];

    baseConfig.options.scales = {
      y: {
        beginAtZero: true,
        title: {
          display: true,
          text: 'Frequency'
        }
      },
      x: {
        title: {
          display: true,
          text: column
        }
      }
    };

    return baseConfig;
  }

  // Plotly specific implementations
  generateLinePlotly(data, config, layout) {
    const { xAxis, yAxis } = config;
    const traces = [];

    if (Array.isArray(yAxis)) {
      yAxis.forEach((col, index) => {
        traces.push({
          x: data.map(row => row[xAxis]),
          y: data.map(row => row[col]),
          type: 'scatter',
          mode: 'lines+markers',
          name: col,
          line: { color: this.getColor(index) }
        });
      });
    } else {
      traces.push({
        x: data.map(row => row[xAxis]),
        y: data.map(row => row[yAxis]),
        type: 'scatter',
        mode: 'lines+markers',
        name: yAxis,
        line: { color: this.getColor(0) }
      });
    }

    layout.xaxis = { title: xAxis };
    layout.yaxis = { title: Array.isArray(yAxis) ? 'Value' : yAxis };

    return { data: traces, layout };
  }

  generateBarPlotly(data, config, layout) {
    const { xAxis, yAxis } = config;
    
    const labels = [...new Set(data.map(row => row[xAxis]))];
    const values = labels.map(label => {
      const matchingRows = data.filter(row => row[xAxis] === label);
      return matchingRows.reduce((sum, row) => sum + Number(row[yAxis]), 0);
    });

    const trace = {
      x: labels,
      y: values,
      type: 'bar',
      marker: {
        color: labels.map((_, index) => this.getColor(index))
      }
    };

    layout.xaxis = { title: xAxis };
    layout.yaxis = { title: yAxis };

    return { data: [trace], layout };
  }

  generatePiePlotly(data, config, layout) {
    const { labelColumn, valueColumn } = config;
    
    const aggregated = {};
    data.forEach(row => {
      const label = row[labelColumn];
      const value = Number(row[valueColumn]);
      aggregated[label] = (aggregated[label] || 0) + value;
    });

    const trace = {
      values: Object.values(aggregated),
      labels: Object.keys(aggregated),
      type: 'pie',
      marker: {
        colors: Object.keys(aggregated).map((_, index) => this.getColor(index))
      }
    };

    return { data: [trace], layout };
  }

  generateScatterPlotly(data, config, layout) {
    const { xAxis, yAxis } = config;
    
    const trace = {
      x: data.map(row => Number(row[xAxis])),
      y: data.map(row => Number(row[yAxis])),
      mode: 'markers',
      type: 'scatter',
      marker: {
        color: this.getColor(0),
        size: 8
      }
    };

    layout.xaxis = { title: xAxis };
    layout.yaxis = { title: yAxis };

    return { data: [trace], layout };
  }

  generateBubblePlotly(data, config, layout) {
    const { xAxis, yAxis, sizeAxis } = config;
    
    const trace = {
      x: data.map(row => Number(row[xAxis])),
      y: data.map(row => Number(row[yAxis])),
      mode: 'markers',
      type: 'scatter',
      marker: {
        size: data.map(row => Number(row[sizeAxis])),
        color: this.getColor(0),
        sizemode: 'diameter',
        sizeref: 2. * Math.max(...data.map(row => Number(row[sizeAxis]))) / (40.**2),
        sizemin: 4
      }
    };

    layout.xaxis = { title: xAxis };
    layout.yaxis = { title: yAxis };

    return { data: [trace], layout };
  }

  generateHeatmapPlotly(data, config, layout) {
    // This is a simplified heatmap - in practice, you'd need more sophisticated data processing
    const trace = {
      z: data.map(row => Object.values(row).filter(val => !isNaN(Number(val)))),
      type: 'heatmap',
      colorscale: 'Viridis'
    };

    return { data: [trace], layout };
  }

  generateTreemapPlotly(data, config, layout) {
    const { hierarchicalColumns } = config;
    
    // Simplified treemap - would need more complex hierarchy processing
    const trace = {
      type: 'treemap',
      labels: data.map((row, index) => `Item ${index}`),
      parents: data.map(() => ''),
      values: data.map(row => {
        const numericValues = Object.values(row).filter(val => !isNaN(Number(val)));
        return numericValues.length > 0 ? Number(numericValues[0]) : 1;
      })
    };

    return { data: [trace], layout };
  }

  // Utility methods
  mapToChartJSType(type) {
    const mapping = {
      'line': 'line',
      'bar': 'bar',
      'pie': 'pie',
      'scatter': 'scatter',
      'area': 'line',
      'histogram': 'bar'
    };
    return mapping[type] || 'line';
  }

  getColor(index, alpha = 1) {
    const colors = [
      `rgba(54, 162, 235, ${alpha})`,   // Blue
      `rgba(255, 99, 132, ${alpha})`,   // Red
      `rgba(75, 192, 192, ${alpha})`,   // Green
      `rgba(153, 102, 255, ${alpha})`,  // Purple
      `rgba(255, 159, 64, ${alpha})`,   // Orange
      `rgba(255, 205, 86, ${alpha})`,   // Yellow
      `rgba(201, 203, 207, ${alpha})`,  // Grey
      `rgba(255, 99, 255, ${alpha})`,   // Pink
      `rgba(99, 255, 132, ${alpha})`,   // Light Green
      `rgba(132, 99, 255, ${alpha})`    // Light Purple
    ];
    
    return colors[index % colors.length];
  }

  generateTitle(type, config) {
    switch (type) {
      case 'line':
        return `${Array.isArray(config.yAxis) ? config.yAxis.join(', ') : config.yAxis} over ${config.xAxis}`;
      case 'bar':
        return `${config.yAxis} by ${config.xAxis}`;
      case 'pie':
        return `Distribution of ${config.valueColumn} by ${config.labelColumn}`;
      case 'scatter':
        return `${config.yAxis} vs ${config.xAxis}`;
      case 'bubble':
        return `${config.yAxis} vs ${config.xAxis} (Size: ${config.sizeAxis})`;
      case 'histogram':
        return `Distribution of ${config.column}`;
      default:
        return 'Chart';
    }
  }

  createHistogramBins(values, binCount) {
    const min = Math.min(...values);
    const max = Math.max(...values);
    const numBins = binCount === 'auto' ? Math.ceil(Math.sqrt(values.length)) : binCount;
    const binWidth = (max - min) / numBins;
    
    const binEdges = [];
    for (let i = 0; i <= numBins; i++) {
      binEdges.push(min + i * binWidth);
    }
    
    const frequencies = new Array(numBins).fill(0);
    values.forEach(value => {
      let binIndex = Math.floor((value - min) / binWidth);
      if (binIndex >= numBins) binIndex = numBins - 1;
      if (binIndex < 0) binIndex = 0;
      frequencies[binIndex]++;
    });
    
    return { binEdges, frequencies };
  }

  /**
   * Generate multiple chart options for comparison
   */
  generateMultipleOptions(data, recommendations, library = this.defaultLibrary) {
    return recommendations.slice(0, 3).map(recommendation => ({
      ...this.generateChart(data, recommendation, library),
      recommendation: {
        type: recommendation.type,
        confidence: recommendation.confidence,
        reason: recommendation.reason
      }
    }));
  }
}

module.exports = ChartGenerator;