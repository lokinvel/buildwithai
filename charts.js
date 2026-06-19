/**
 * AI File Analyzer - Charts Engine
 * Manages Chart.js rendering, destruction, types toggles, and color palettes.
 */

const AI_CHARTS = {
  activeChart: null,
  currentType: 'pie', // default
  currentData: null,
  currentPalette: 'neon',

  palettes: {
    neon: {
      colors: ['#2563EB', '#7C3AED', '#EC4899', '#3B82F6', '#8B5CF6'],
      hover: ['#1D4ED8', '#6D28D9', '#DB2777', '#2563EB', '#7C3AED'],
      border: '#1E293B'
    },
    emerald: {
      colors: ['#0D9488', '#10B981', '#06B6D4', '#14B8A6', '#34D399'],
      hover: ['#0F766E', '#047857', '#0891B2', '#0D9488', '#059669'],
      border: '#1E293B'
    },
    coral: {
      colors: ['#F97316', '#EF4444', '#F43F5E', '#FB923C', '#F87171'],
      hover: ['#EA580C', '#DC2626', '#E11D48', '#D97706', '#EF4444'],
      border: '#1E293B'
    },
    mono: {
      colors: ['#475569', '#64748B', '#94A3B8', '#CBD5E1', '#E2E8F0'],
      hover: ['#334155', '#475569', '#64748B', '#94A3B8', '#CBD5E1'],
      border: '#1E293B'
    }
  },

  /**
   * Initialize or update the chart.
   */
  renderChart(canvasId, type, data, paletteName = 'neon') {
    this.currentType = type || this.currentType;
    this.currentData = data || this.currentData;
    this.currentPalette = paletteName || this.currentPalette;

    const ctx = document.getElementById(canvasId);
    if (!ctx) return;

    // Destroy active chart instance to prevent render overlapping
    if (this.activeChart) {
      this.activeChart.destroy();
    }

    if (!this.currentData || !this.currentData.labels || this.currentData.labels.length === 0) {
      document.getElementById('chartPlaceholderText').style.display = 'flex';
      ctx.style.display = 'none';
      return;
    }

    document.getElementById('chartPlaceholderText').style.display = 'none';
    ctx.style.display = 'block';

    const selectedPalette = this.palettes[this.currentPalette] || this.palettes.neon;
    
    // Check if the current theme is light and update border color
    const isLightTheme = document.documentElement.getAttribute('data-theme') === 'light';
    const gridColor = isLightTheme ? 'rgba(0, 0, 0, 0.05)' : 'rgba(255, 255, 255, 0.05)';
    const textColor = isLightTheme ? '#0F172A' : '#F8FAFC';
    const elementBorderColor = isLightTheme ? '#FFFFFF' : '#1E293B';

    // Deep copy datasets to apply palette styling
    const datasets = this.currentData.datasets.map(dataset => {
      const isSingleValued = dataset.data.length <= 2;
      return {
        ...dataset,
        backgroundColor: isSingleValued 
          ? [selectedPalette.colors[0], selectedPalette.colors[1] || selectedPalette.colors[0]]
          : selectedPalette.colors,
        hoverBackgroundColor: isSingleValued
          ? [selectedPalette.hover[0], selectedPalette.hover[1] || selectedPalette.hover[0]]
          : selectedPalette.hover,
        borderColor: elementBorderColor,
        borderWidth: 2,
        tension: 0.35, // smooth lines
        fill: this.currentType === 'line' ? false : true
      };
    });

    const config = {
      type: this.currentType,
      data: {
        labels: this.currentData.labels,
        datasets: datasets
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            display: ['pie', 'doughnut'].includes(this.currentType),
            position: 'bottom',
            labels: {
              color: textColor,
              font: {
                family: 'Outfit',
                size: 11
              }
            }
          },
          tooltip: {
            backgroundColor: isLightTheme ? '#FFFFFF' : '#1E293B',
            titleColor: isLightTheme ? '#0F172A' : '#F8FAFC',
            bodyColor: isLightTheme ? '#334155' : '#CBD5E1',
            borderColor: isLightTheme ? 'rgba(0,0,0,0.1)' : 'rgba(255,255,255,0.1)',
            borderWidth: 1,
            titleFont: { family: 'Outfit', weight: 'bold' },
            bodyFont: { family: 'Outfit' }
          }
        },
        scales: ['bar', 'line'].includes(this.currentType) ? {
          x: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: 'Outfit', size: 10 }
            }
          },
          y: {
            grid: { color: gridColor },
            ticks: {
              color: textColor,
              font: { family: 'Outfit', size: 10 }
            }
          }
        } : {}
      }
    };

    // Special line graph customizations
    if (this.currentType === 'line') {
      config.data.datasets.forEach(ds => {
        ds.borderColor = selectedPalette.colors[0];
        ds.backgroundColor = selectedPalette.colors[0];
        ds.pointBackgroundColor = selectedPalette.colors[1] || selectedPalette.colors[0];
        ds.pointHoverRadius = 6;
      });
    }

    this.activeChart = new Chart(ctx, config);
  },

  /**
   * Redraw chart with current configs
   */
  refresh() {
    if (this.currentData) {
      this.renderChart('dashboardChart', this.currentType, this.currentData, this.currentPalette);
    }
  }
};
