/**
 * Copilot Integration Module
 * Handles natural language queries and provides intelligent responses
 */

class CopilotIntegration {
  constructor(apiKey) {
    this.apiKey = apiKey;
    this.baseURL = 'https://api.openai.com/v1';
  }

  /**
   * Process natural language query about data visualization
   * @param {String} query - User's natural language query
   * @param {Array} data - Dataset context
   * @param {Object} analysis - Data analysis results
   * @returns {Object} Structured response with chart recommendations
   */
  async processQuery(query, data = null, analysis = null) {
    try {
      const context = this.buildContext(data, analysis);
      const prompt = this.buildPrompt(query, context);
      
      const response = await this.callOpenAI(prompt);
      return this.parseResponse(response);
    } catch (error) {
      console.error('Error processing query:', error);
      return this.getFallbackResponse(query);
    }
  }

  /**
   * Build context for the AI prompt
   */
  buildContext(data, analysis) {
    let context = {};
    
    if (data && data.length > 0) {
      context.dataInfo = {
        rowCount: data.length,
        columns: Object.keys(data[0]),
        sampleData: data.slice(0, 3)
      };
    }
    
    if (analysis) {
      context.analysis = {
        columnTypes: {},
        patterns: analysis.patterns || {},
        recommendations: analysis.recommendations || []
      };
      
      // Simplify column analysis for context
      Object.keys(analysis.columnAnalysis || {}).forEach(col => {
        const colAnalysis = analysis.columnAnalysis[col];
        context.analysis.columnTypes[col] = {
          type: colAnalysis.dataType,
          isNumerical: colAnalysis.isNumerical,
          isCategorical: colAnalysis.isCategorical,
          uniqueValues: colAnalysis.uniqueValues
        };
      });
    }
    
    return context;
  }

  /**
   * Build prompt for OpenAI
   */
  buildPrompt(query, context) {
    const systemPrompt = `You are an expert data visualization assistant. Your role is to:
1. Understand user queries about data visualization and charting
2. Analyze data characteristics and recommend appropriate chart types
3. Provide clear explanations for chart type recommendations
4. Suggest chart configurations and styling options
5. Help users understand their data patterns

Always respond in JSON format with the following structure:
{
  "interpretation": "Your understanding of the user's request",
  "recommendations": [
    {
      "chartType": "chart type name",
      "confidence": 0.0-1.0,
      "reasoning": "explanation for this recommendation",
      "configuration": {
        "key": "value pairs for chart configuration"
      }
    }
  ],
  "insights": "Key insights about the data or visualization",
  "alternatives": "Alternative visualization approaches"
}`;

    const userPrompt = `User Query: "${query}"

${context.dataInfo ? `
Data Context:
- Rows: ${context.dataInfo.rowCount}
- Columns: ${context.dataInfo.columns.join(', ')}
- Sample: ${JSON.stringify(context.dataInfo.sampleData, null, 2)}
` : ''}

${context.analysis ? `
Data Analysis:
- Column Types: ${JSON.stringify(context.analysis.columnTypes, null, 2)}
- Detected Patterns: ${JSON.stringify(context.analysis.patterns, null, 2)}
- Existing Recommendations: ${JSON.stringify(context.analysis.recommendations.slice(0, 3), null, 2)}
` : ''}

Please provide visualization recommendations based on this context.`;

    return { systemPrompt, userPrompt };
  }

  /**
   * Call OpenAI API (mock implementation for POC)
   */
  async callOpenAI(prompt) {
    // This is a mock implementation for the POC
    // In a real implementation, you would call the actual OpenAI API
    
    if (!this.apiKey || this.apiKey === 'your_openai_api_key_here') {
      return this.getMockResponse(prompt.userPrompt);
    }

    try {
      const response = await fetch(`${this.baseURL}/chat/completions`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            { role: 'system', content: prompt.systemPrompt },
            { role: 'user', content: prompt.userPrompt }
          ],
          temperature: 0.7,
          max_tokens: 1500
        })
      });

      if (!response.ok) {
        throw new Error(`OpenAI API error: ${response.status}`);
      }

      const data = await response.json();
      return data.choices[0].message.content;
    } catch (error) {
      console.error('OpenAI API call failed:', error);
      return this.getMockResponse(prompt.userPrompt);
    }
  }

  /**
   * Mock response for development/testing
   */
  getMockResponse(query) {
    // Analyze query for keywords to provide relevant mock responses
    const lowerQuery = query.toLowerCase();
    
    if (lowerQuery.includes('time') || lowerQuery.includes('trend') || lowerQuery.includes('over time')) {
      return JSON.stringify({
        interpretation: "You want to visualize trends or changes over time",
        recommendations: [
          {
            chartType: "line",
            confidence: 0.9,
            reasoning: "Line charts are ideal for showing trends and changes over time periods",
            configuration: {
              xAxisType: "temporal",
              showTrendline: true,
              interpolation: "smooth"
            }
          },
          {
            chartType: "area",
            confidence: 0.7,
            reasoning: "Area charts can show cumulative changes over time",
            configuration: {
              xAxisType: "temporal",
              stackedSeries: false,
              fillOpacity: 0.3
            }
          }
        ],
        insights: "Time series data reveals patterns, seasonality, and trends that are best shown with temporal visualizations",
        alternatives: "Consider bar charts for discrete time periods or heatmaps for time vs category relationships"
      });
    }
    
    if (lowerQuery.includes('compare') || lowerQuery.includes('comparison')) {
      return JSON.stringify({
        interpretation: "You want to compare values across different categories",
        recommendations: [
          {
            chartType: "bar",
            confidence: 0.9,
            reasoning: "Bar charts excel at comparing values across categories",
            configuration: {
              orientation: "vertical",
              sortByValue: true,
              showValues: true
            }
          },
          {
            chartType: "radar",
            confidence: 0.6,
            reasoning: "Radar charts can show multi-dimensional comparisons",
            configuration: {
              polygonFill: true,
              gridLines: true
            }
          }
        ],
        insights: "Categorical comparisons help identify leaders, outliers, and relative performance",
        alternatives: "Consider horizontal bars for long category names or grouped bars for multiple series"
      });
    }
    
    if (lowerQuery.includes('distribution') || lowerQuery.includes('spread')) {
      return JSON.stringify({
        interpretation: "You want to understand the distribution or spread of values",
        recommendations: [
          {
            chartType: "histogram",
            confidence: 0.9,
            reasoning: "Histograms show the frequency distribution of numerical data",
            configuration: {
              binCount: "auto",
              showNormalCurve: true,
              showStatistics: true
            }
          },
          {
            chartType: "box",
            confidence: 0.8,
            reasoning: "Box plots reveal quartiles, outliers, and data spread",
            configuration: {
              showOutliers: true,
              showMean: true
            }
          }
        ],
        insights: "Distribution analysis reveals data shape, central tendency, and variability",
        alternatives: "Consider violin plots for more detailed distribution shape or scatter plots for bivariate distributions"
      });
    }
    
    if (lowerQuery.includes('correlation') || lowerQuery.includes('relationship')) {
      return JSON.stringify({
        interpretation: "You want to explore relationships or correlations between variables",
        recommendations: [
          {
            chartType: "scatter",
            confidence: 0.9,
            reasoning: "Scatter plots reveal correlations and relationships between two numerical variables",
            configuration: {
              showTrendline: true,
              correlationCoefficient: true,
              pointSize: 6
            }
          },
          {
            chartType: "bubble",
            confidence: 0.7,
            reasoning: "Bubble charts can show relationships between three variables",
            configuration: {
              sizeVariable: "third_dimension",
              colorByCategory: false
            }
          }
        ],
        insights: "Correlation analysis helps identify patterns, dependencies, and predictive relationships",
        alternatives: "Consider heatmaps for correlation matrices or parallel coordinates for multi-variable relationships"
      });
    }
    
    // Default response
    return JSON.stringify({
      interpretation: "I'll help you choose the best visualization for your data",
      recommendations: [
        {
          chartType: "auto",
          confidence: 0.8,
          reasoning: "Let me analyze your data characteristics to recommend the most suitable chart type",
          configuration: {
            adaptive: true,
            responsive: true
          }
        }
      ],
      insights: "The best chart type depends on your data structure, the story you want to tell, and your audience",
      alternatives: "I can provide multiple visualization options once I understand your data better"
    });
  }

  /**
   * Parse AI response
   */
  parseResponse(response) {
    try {
      if (typeof response === 'string') {
        return JSON.parse(response);
      }
      return response;
    } catch (error) {
      console.error('Error parsing AI response:', error);
      return {
        interpretation: "I had trouble processing your request",
        recommendations: [{
          chartType: "bar",
          confidence: 0.5,
          reasoning: "Using a safe default visualization",
          configuration: {}
        }],
        insights: "Please try rephrasing your question",
        alternatives: "You can also specify the type of chart you'd like to create"
      };
    }
  }

  /**
   * Fallback response for errors
   */
  getFallbackResponse(query) {
    return {
      interpretation: `I understand you're asking about: "${query}"`,
      recommendations: [{
        chartType: "auto",
        confidence: 0.6,
        reasoning: "I'll analyze your data to suggest the best visualization",
        configuration: { adaptive: true }
      }],
      insights: "I'm having trouble processing your request right now, but I can still help with basic visualizations",
      alternatives: "Try asking about specific chart types like 'bar chart', 'line chart', or 'pie chart'"
    };
  }

  /**
   * Suggest improvements for existing charts
   */
  async suggestImprovements(currentChart, data, userFeedback = null) {
    const suggestions = [];
    
    // Analyze current chart configuration
    if (currentChart.type === 'pie' && data.length > 10) {
      suggestions.push({
        type: 'warning',
        message: 'Pie charts work best with 5-7 categories. Consider using a bar chart instead.',
        alternative: 'bar'
      });
    }
    
    if (currentChart.type === 'line' && !this.hasTemporalData(data)) {
      suggestions.push({
        type: 'suggestion',
        message: 'Line charts are most effective with time-series data. Consider a scatter plot.',
        alternative: 'scatter'
      });
    }
    
    // Color and accessibility suggestions
    suggestions.push({
      type: 'accessibility',
      message: 'Consider adding patterns or shapes to make charts accessible to colorblind users',
      alternative: null
    });
    
    return {
      suggestions,
      overallScore: this.calculateChartScore(currentChart, data),
      improvementAreas: ['accessibility', 'clarity', 'storytelling']
    };
  }

  /**
   * Calculate chart effectiveness score
   */
  calculateChartScore(chart, data) {
    let score = 70; // Base score
    
    // Add points for appropriate chart type selection
    if (this.isAppropriateChartType(chart, data)) score += 20;
    
    // Add points for good configuration
    if (chart.options && chart.options.plugins && chart.options.plugins.title) score += 5;
    if (chart.options && chart.options.scales) score += 5;
    
    return Math.min(score, 100);
  }

  /**
   * Check if chart type is appropriate for data
   */
  isAppropriateChartType(chart, data) {
    // This would contain more sophisticated logic in a real implementation
    return true;
  }

  /**
   * Check if data has temporal characteristics
   */
  hasTemporalData(data) {
    if (!data || data.length === 0) return false;
    
    const firstRow = data[0];
    return Object.values(firstRow).some(value => {
      const date = new Date(value);
      return date instanceof Date && !isNaN(date);
    });
  }

  /**
   * Generate chart explanation in natural language
   */
  explainChart(chartConfig, data) {
    const { type, data: chartData } = chartConfig;
    const dataPoints = data.length;
    
    let explanation = `This ${type} chart visualizes ${dataPoints} data points. `;
    
    switch (type) {
      case 'line':
        explanation += "It shows trends and changes over time, making it easy to spot patterns and trajectories.";
        break;
      case 'bar':
        explanation += "It compares values across different categories, with bar height representing the magnitude.";
        break;
      case 'pie':
        explanation += "It shows parts of a whole, with each slice representing a proportion of the total.";
        break;
      case 'scatter':
        explanation += "It reveals relationships between two numerical variables, showing correlations and clusters.";
        break;
      default:
        explanation += "It provides insights into your data patterns and relationships.";
    }
    
    return explanation;
  }
}

module.exports = CopilotIntegration;