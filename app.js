/**
 * AI File Analyzer - Main Application Bootstrapper
 * Connects Parsers, Charts, UI, and LocalStorage history states.
 */

const AI_APP = {
  activeReport: null,
  history: [],
  settings: {
    theme: 'dark',
    autoSave: true,
    language: 'en',
    chartPalette: 'neon',
    defaultChart: 'pie'
  },

  /**
   * Initializes application events and loads configurations.
   */
  init() {
    this.loadSettings();
    this.loadHistory();
    this.registerEvents();
    this.updateStatsCounters();
    
    // Check if URL has a tab hash (fallback to home)
    const hash = window.location.hash.replace('#', '');
    if (['home', 'upload', 'dashboard', 'reports', 'history', 'settings'].includes(hash)) {
      this.switchTab(hash);
    } else {
      this.switchTab('home');
    }

    AI_UI.showToast('AI File Analyzer Initialized!', 'success');
  },

  /**
   * Loads configurations from LocalStorage.
   */
  loadSettings() {
    const saved = localStorage.getItem('ai_analyzer_settings');
    if (saved) {
      try {
        this.settings = { ...this.settings, ...JSON.parse(saved) };
      } catch (e) {
        console.error('Failed to parse settings', e);
      }
    }
    
    // Apply theme
    AI_UI.setTheme(this.settings.theme);

    // Apply values to inputs on Settings tab
    document.getElementById('themeSelect').value = this.settings.theme;
    document.getElementById('autoSaveToggle').checked = this.settings.autoSave;
    document.getElementById('languageSelect').value = this.settings.language;
    document.getElementById('chartPaletteSelect').value = this.settings.chartPalette;
    document.getElementById('defaultChartSelect').value = this.settings.defaultChart;
  },

  /**
   * Saves current settings to LocalStorage.
   */
  saveSettings() {
    localStorage.setItem('ai_analyzer_settings', JSON.stringify(this.settings));
  },

  /**
   * Loads report history list.
   */
  loadHistory() {
    const saved = localStorage.getItem('ai_analyzer_history');
    if (saved) {
      try {
        this.history = JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse history', e);
        this.history = [];
      }
    }
    this.renderHistoryList();
  },

  /**
   * Saves history to LocalStorage.
   */
  saveHistory() {
    localStorage.setItem('ai_analyzer_history', JSON.stringify(this.history));
    this.renderHistoryList();
  },

  /**
   * Redraws history table elements.
   */
  renderHistoryList() {
    AI_UI.renderHistory(
      this.history,
      // On Reopen report
      (report) => {
        this.activeReport = report;
        AI_UI.updateDashboard(report);
        AI_UI.updateReportView(report);
        this.switchTab('dashboard');
        AI_UI.showToast(`Loaded report for ${report.fileName}`, 'success');
      },
      // On Delete report
      (index) => {
        const deletedName = this.history[index].fileName;
        this.history.splice(index, 1);
        this.saveHistory();
        this.updateStatsCounters();
        AI_UI.showToast(`Deleted ${deletedName} from history.`, 'info');
      }
    );
  },

  /**
   * Updates homepage analytics cards.
   */
  updateStatsCounters() {
    const totalUploads = this.history.length;
    document.getElementById('statTotalUploads').innerText = totalUploads;
    document.getElementById('kpiFilesUploaded').innerText = totalUploads;
    
    // Total reports generated
    document.getElementById('statReportsGenerated').innerText = totalUploads;
  },

  /**
   * Changes active SPA views.
   */
  switchTab(tabId) {
    AI_UI.switchTab(tabId);
    window.location.hash = tabId;
  },

  /**
   * Triggers processing queue for selected file buffers.
   */
  async processFiles(files) {
    if (files.length === 0) return;
    
    const queueWrapper = document.getElementById('uploadsListWrapper');
    const queue = document.getElementById('uploadsQueue');
    
    queueWrapper.style.display = 'block';
    
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fileType = file.name.split('.').pop().toLowerCase();
      
      // Create queue file element
      const fileId = `upload-${Date.now()}-${i}`;
      const item = document.createElement('div');
      item.className = 'upload-item';
      item.id = fileId;
      
      let typeClass = 'txt';
      let icon = 'fa-file-lines';
      
      if (['xlsx', 'xls', 'csv'].includes(fileType)) {
        typeClass = 'xls';
        icon = 'fa-file-excel';
      } else if (fileType === 'pdf') {
        typeClass = 'pdf';
        icon = 'fa-file-pdf';
      } else if (fileType === 'docx') {
        typeClass = 'doc';
        icon = 'fa-file-word';
      } else if (['png', 'jpg', 'jpeg', 'webp'].includes(fileType)) {
        typeClass = 'img';
        icon = 'fa-file-image';
      }
      
      item.innerHTML = `
        <div class="file-icon-box ${typeClass}">
          <i class="fa-solid ${icon}"></i>
        </div>
        <div class="upload-item-details">
          <div class="upload-item-header">
            <span>${file.name}</span>
            <span class="file-size">${AI_PARSERS.formatBytes(file.size)}</span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill" id="${fileId}-progress" style="width: 5%"></div>
          </div>
          <div class="status-badge-loading" id="${fileId}-status" style="margin-top: 6px;">
            <i class="fa-solid fa-spinner-third"></i> <span>Preparing upload...</span>
          </div>
        </div>
      `;
      
      queue.appendChild(item);
      
      try {
        // Parse File contents
        const report = await AI_PARSERS.analyzeFile(file, (progress, message) => {
          document.getElementById(`${fileId}-progress`).style.width = `${progress}%`;
          document.getElementById(`${fileId}-status`).innerHTML = `
            <i class="fa-solid fa-spinner" style="animation: rotate 1s linear infinite;"></i> 
            <span>${message}</span>
          `;
        });
        
        // Mark Queue Item as Complete
        document.getElementById(`${fileId}-progress`).style.width = '100%';
        document.getElementById(`${fileId}-status`).innerHTML = `
          <span class="badge badge-success"><i class="fa-solid fa-circle-check"></i> Analysis Completed</span>
        `;
        
        // Cache report in app state
        this.activeReport = report;
        
        // Auto save to history
        if (this.settings.autoSave) {
          this.history.unshift(report);
          this.saveHistory();
        }
        
        this.updateStatsCounters();
        
        // Update quick summary card details
        document.getElementById('quickAnalysisSummary').style.display = 'block';
        document.getElementById('quickName').innerText = report.fileName;
        document.getElementById('quickType').innerText = report.fileType;
        document.getElementById('quickSize').innerText = report.fileSizeStr;
        
        // Update Dashboard and Report Views
        AI_UI.updateDashboard(report);
        AI_UI.updateReportView(report);
        
        AI_UI.showToast(`Successfully analyzed "${file.name}"!`, 'success');
        
      } catch(err) {
        document.getElementById(`${fileId}-progress`).style.backgroundColor = 'var(--danger)';
        document.getElementById(`${fileId}-status`).innerHTML = `
          <span class="badge badge-danger"><i class="fa-solid fa-circle-xmark"></i> Failed: ${err.message}</span>
        `;
        AI_UI.showToast(`Failed to parse "${file.name}": ${err.message}`, 'error');
      }
    }
  },

  /**
   * Generates sample analytics details for immediate visualization evaluation.
   */
  loadDemo() {
    AI_UI.showLoader('Loading Analytics Demo...', 'Synthesizing mock data points.');
    
    setTimeout(() => {
      const demoReport = {
        fileName: 'q3_sales_growth_audit.xlsx',
        fileType: 'XLSX Spreadsheet',
        detailsStr: '6 columns, 142 rows',
        fileSizeStr: '1.24 MB',
        processingTime: '0.34',
        uploadedAt: new Date().toLocaleString(),
        summary: 'Comprehensive retail transaction ledger compiled for Q3 sales. Data monitors acquisition funnels, purchase rates, product categories, and profit margins. Overall dataset shows robust growth signals.',
        findings: [
          'Total Gross Profit sums to $384,120 for Q3, marking a 14.5% MoM increase.',
          'Organic Search channels represent the largest acquisition share (48.2%).',
          'Software licenses category generated the highest profit margin (62.4%).',
          'Keywords found: growth (14x), software (10x), profit (8x).'
        ],
        issues: [
          'Discovered 4 missing values in the Customer Zipcode fields.',
          'Product catalog ID variances found on 2 legacy item lines.'
        ],
        recommendations: [
          'Increase marketing budget for paid referrals since they yield the highest LTV.',
          'Normalize legacy item tags to maintain database structure.',
          'Impute missing zipcode entries using regional shipping records.'
        ],
        confidence: 96,
        chartData: {
          labels: ['Direct Traffic', 'Organic Search', 'Social Referrals', 'Paid Search', 'Affiliates'],
          datasets: [{
            data: [25400, 48200, 15300, 22100, 8900],
            label: 'Sales Revenue by Funnel Source ($)'
          }]
        }
      };

      this.activeReport = demoReport;
      
      // Auto save demo to history if enabled
      if (this.settings.autoSave) {
        this.history.unshift(demoReport);
        this.saveHistory();
      }
      
      this.updateStatsCounters();
      
      AI_UI.updateDashboard(demoReport);
      AI_UI.updateReportView(demoReport);
      AI_UI.hideLoader();
      this.switchTab('dashboard');
      AI_UI.showToast('Demo data loaded successfully!', 'success');
    }, 800);
  },

  /**
   * Bind event listeners.
   */
  registerEvents() {
    // Sidebar Tabs
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
      item.addEventListener('click', () => {
        const tab = item.getAttribute('data-tab');
        this.switchTab(tab);
      });
    });

    // Mobile Navigation Drawer Toggle
    const mobileToggle = document.getElementById('mobileMenuToggle');
    const sidebar = document.querySelector('.sidebar');
    if (mobileToggle) {
      mobileToggle.addEventListener('click', () => {
        sidebar.classList.toggle('active');
      });
    }

    // Drag & Drop Area listeners
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');

    if (dropZone) {
      dropZone.addEventListener('click', () => fileInput.click());
      
      ['dragenter', 'dragover'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
          e.preventDefault();
          dropZone.classList.add('dragover');
        }, false);
      });
      
      ['dragleave', 'drop'].forEach(eventName => {
        dropZone.addEventListener(eventName, (e) => {
          e.preventDefault();
          dropZone.classList.remove('dragover');
        }, false);
      });

      dropZone.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        this.processFiles(files);
      });
      
      fileInput.addEventListener('change', (e) => {
        this.processFiles(fileInput.files);
      });
    }

    // Sidebar Theme Toggle icon
    const themeBtn = document.getElementById('themeToggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const nextTheme = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
        this.settings.theme = nextTheme;
        this.saveSettings();
        AI_UI.setTheme(nextTheme);
      });
    }

    // Chart Toggles inside Dashboard Card
    const chartTabs = document.querySelectorAll('.chart-tab');
    chartTabs.forEach(tab => {
      tab.addEventListener('click', (e) => {
        chartTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        const type = tab.getAttribute('data-chart-type');
        AI_CHARTS.renderChart('dashboardChart', type);
      });
    });

    // Dashboard Results Sub-Tabbing
    const resultsTabs = document.querySelectorAll('.results-tab-btn');
    resultsTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        resultsTabs.forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        
        const subTabId = tab.getAttribute('data-res-tab');
        const panes = document.querySelectorAll('.res-tab-pane');
        panes.forEach(pane => {
          if (pane.id === `res-tab-${subTabId}`) {
            pane.classList.add('active');
          } else {
            pane.classList.remove('active');
          }
        });
      });
    });

    // History Search filter
    const historySearch = document.getElementById('historySearchInput');
    if (historySearch) {
      historySearch.addEventListener('input', (e) => {
        const q = e.target.value.toLowerCase();
        const rows = document.querySelectorAll('#historyTableBody tr:not(.empty-row)');
        
        rows.forEach(row => {
          const text = row.innerText.toLowerCase();
          if (text.includes(q)) {
            row.style.display = '';
          } else {
            row.style.display = 'none';
          }
        });
      });
    }

    // Clear History Button
    const clearBtn = document.getElementById('btnClearHistory');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        if (confirm('Are you sure you want to clear all analysis reports? This cannot be undone.')) {
          this.history = [];
          this.saveHistory();
          this.updateStatsCounters();
          AI_UI.showToast('Report history cleared.', 'info');
        }
      });
    }

    // Global Search Input top bar
    const globalSearch = document.getElementById('globalSearchInput');
    if (globalSearch) {
      globalSearch.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
          const q = globalSearch.value.toLowerCase();
          if (q.trim() === '') return;
          
          // Switch to history tab and input query there
          this.switchTab('history');
          const histInput = document.getElementById('historySearchInput');
          if (histInput) {
            histInput.value = q;
            histInput.dispatchEvent(new Event('input'));
          }
          globalSearch.value = '';
        }
      });
    }

    // Settings page binds
    document.getElementById('themeSelect').addEventListener('change', (e) => {
      this.settings.theme = e.target.value;
      this.saveSettings();
      AI_UI.setTheme(this.settings.theme);
    });

    document.getElementById('autoSaveToggle').addEventListener('change', (e) => {
      this.settings.autoSave = e.target.checked;
      this.saveSettings();
    });

    document.getElementById('languageSelect').addEventListener('change', (e) => {
      this.settings.language = e.target.value;
      this.saveSettings();
      AI_UI.showToast('Language updated (Mocked)', 'info');
    });

    document.getElementById('chartPaletteSelect').addEventListener('change', (e) => {
      this.settings.chartPalette = e.target.value;
      this.saveSettings();
      AI_CHARTS.renderChart('dashboardChart', null, null, this.settings.chartPalette);
      AI_UI.showToast('Chart colors updated!', 'success');
    });

    document.getElementById('defaultChartSelect').addEventListener('change', (e) => {
      this.settings.defaultChart = e.target.value;
      this.saveSettings();
    });

    // Report Actions Bindings
    document.getElementById('btnReportPrint').addEventListener('click', () => {
      window.print();
    });

    document.getElementById('btnReportCopy').addEventListener('click', () => {
      AI_UI.copyReportToClipboard(this.activeReport);
    });

    document.getElementById('btnReportPdf').addEventListener('click', () => {
      AI_UI.showToast('Opening print dialog. Set printer to "Save as PDF" to download report.', 'info');
      setTimeout(() => {
        window.print();
      }, 1000);
    });
  }
};

// Global demo handler called by HTML onclick attributes
function loadDemoData() {
  AI_APP.loadDemo();
}

function switchTab(tabId) {
  AI_APP.switchTab(tabId);
}

// Bootstrap Application on window loaded
window.addEventListener('DOMContentLoaded', () => {
  AI_APP.init();
});
