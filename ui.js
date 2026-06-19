/**
 * AI File Analyzer - UI Controller
 * Manages view routing, DOM rendering, printing, copying, theme settings, and toasts.
 */

const AI_UI = {
  
  /**
   * Switches SPA tabs with animation.
   */
  switchTab(tabId) {
    // Update sidebar navigation elements
    const menuItems = document.querySelectorAll('.menu-item');
    menuItems.forEach(item => {
      if (item.getAttribute('data-tab') === tabId) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Update tab view visibility
    const views = document.querySelectorAll('.tab-view');
    views.forEach(view => {
      if (view.id === `tab-${tabId}`) {
        view.classList.add('active');
      } else {
        view.classList.remove('active');
      }
    });

    // Mobile sidebar auto-closing
    const sidebar = document.querySelector('.sidebar');
    if (sidebar.classList.contains('active')) {
      sidebar.classList.remove('active');
    }

    // Smooth scroll top on views change
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  /**
   * Show/Hide loading screen.
   */
  showLoader(title, message) {
    const overlay = document.getElementById('loadingOverlay');
    document.getElementById('loaderTitle').innerText = title || 'Processing File...';
    document.getElementById('loaderMessage').innerText = message || 'Please wait a moment.';
    overlay.classList.add('active');
  },

  hideLoader() {
    const overlay = document.getElementById('loadingOverlay');
    overlay.classList.remove('active');
  },

  /**
   * Shows a beautiful floating notification toast.
   */
  showToast(message, type = 'info') {
    // Remove existing toast container if present
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.style.position = 'fixed';
      container.style.bottom = '30px';
      container.style.right = '30px';
      container.style.zIndex = '9999';
      container.style.display = 'flex';
      container.style.flexDirection = 'column';
      container.style.gap = '10px';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `glass-panel toast-item border-${type}`;
    toast.style.margin = '0';
    toast.style.padding = '12px 24px';
    toast.style.borderRadius = '12px';
    toast.style.boxShadow = '0 10px 30px rgba(0,0,0,0.15)';
    toast.style.display = 'flex';
    toast.style.alignItems = 'center';
    toast.style.gap = '12px';
    toast.style.background = 'var(--bg-card)';
    toast.style.border = '1px solid var(--border-color)';
    toast.style.transform = 'translateY(20px)';
    toast.style.opacity = '0';
    toast.style.transition = 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)';
    
    // Choose status icon
    let icon = 'fa-circle-info text-primary';
    if (type === 'success') {
      icon = 'fa-circle-check text-success';
      toast.style.borderLeft = '3px solid var(--success)';
    } else if (type === 'warning') {
      icon = 'fa-circle-exclamation text-warning';
      toast.style.borderLeft = '3px solid var(--warning)';
    } else if (type === 'error') {
      icon = 'fa-circle-xmark text-danger';
      toast.style.borderLeft = '3px solid var(--danger)';
    } else {
      toast.style.borderLeft = '3px solid var(--primary)';
    }

    toast.innerHTML = `<i class="fa-solid ${icon}"></i> <span style="font-size: 13px; font-weight: 500;">${message}</span>`;
    container.appendChild(toast);

    // Fade in
    setTimeout(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    }, 50);

    // Autoremove
    setTimeout(() => {
      toast.style.transform = 'translateY(-20px)';
      toast.style.opacity = '0';
      setTimeout(() => {
        toast.remove();
      }, 400);
    }, 3000);
  },

  /**
   * Apply data to Dashboard components.
   */
  updateDashboard(report) {
    // Title & Subtitle updates
    document.getElementById('dashboardTitle').innerText = report.fileName;
    document.getElementById('dashboardSub').innerText = `Analysis Completed on ${report.uploadedAt}`;

    // KPI fields
    document.getElementById('kpiInsights').innerText = report.findings.length + report.recommendations.length;
    document.getElementById('kpiProcTime').innerText = `${report.processingTime}s`;
    document.getElementById('kpiConfidence').innerText = `${report.confidence}%`;

    // Metadata Card
    document.getElementById('metaName').innerText = report.fileName;
    document.getElementById('metaType').innerText = report.fileType;
    document.getElementById('metaSize').innerText = report.fileSizeStr;
    document.getElementById('metaDetails').innerText = report.detailsStr;
    document.getElementById('metaDate').innerText = report.uploadedAt;

    // Results Tab: Summary
    document.getElementById('analysisSummaryText').innerText = report.summary;

    // Results Tab: Findings
    const findingsList = document.getElementById('analysisFindingsList');
    findingsList.innerHTML = '';
    report.findings.forEach(f => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="fa-solid fa-circle-info text-primary" style="margin-top: 3px;"></i> <span>${f}</span>`;
      findingsList.appendChild(li);
    });

    // Results Tab: Issues
    const issuesList = document.getElementById('analysisIssuesList');
    issuesList.innerHTML = '';
    if (report.issues.length === 0) {
      issuesList.innerHTML = '<li class="empty-state-list">No anomalies or issues detected. Quality score is high.</li>';
    } else {
      report.issues.forEach(i => {
        const li = document.createElement('li');
        li.innerHTML = `<i class="fa-solid fa-triangle-exclamation text-danger" style="margin-top: 3px;"></i> <span>${i}</span>`;
        issuesList.appendChild(li);
      });
    }

    // AI Recommendations Card
    const recList = document.getElementById('recommendationList');
    recList.innerHTML = '';
    report.recommendations.forEach(r => {
      const li = document.createElement('li');
      li.innerHTML = `<i class="fa-solid fa-lightbulb text-warning" style="margin-top: 3px;"></i> <span>${r}</span>`;
      recList.appendChild(li);
    });

    // Next steps
    const nextStepsList = document.getElementById('nextStepsList');
    nextStepsList.innerHTML = `
      <li><i class="fa-solid fa-circle-right"></i> Export and share this report as PDF.</li>
      <li><i class="fa-solid fa-circle-right"></i> Search or reload this report from history.</li>
      <li><i class="fa-solid fa-circle-right"></i> Inspect chart visualization views.</li>
    `;

    // Render Charts
    const defaultChart = document.getElementById('defaultChartSelect').value || 'pie';
    const palette = document.getElementById('chartPaletteSelect').value || 'neon';
    
    // Select dynamic chart buttons active state
    const chartBtns = document.querySelectorAll('.chart-tab');
    chartBtns.forEach(btn => {
      if (btn.getAttribute('data-chart-type') === defaultChart) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    AI_CHARTS.renderChart('dashboardChart', defaultChart, report.chartData, palette);
  },

  /**
   * Format and display report on Reports Paper sheet.
   */
  updateReportView(report) {
    document.getElementById('repMetaDate').innerText = report.uploadedAt;
    document.getElementById('repMetaName').innerText = report.fileName;
    document.getElementById('repSummaryText').innerText = report.summary;

    // Findings List
    const repFindings = document.getElementById('repFindingsList');
    repFindings.innerHTML = '';
    report.findings.forEach(f => {
      const li = document.createElement('li');
      li.innerText = f;
      repFindings.appendChild(li);
    });

    // Issues List
    const repIssues = document.getElementById('repIssuesList');
    repIssues.innerHTML = '';
    if (report.issues.length === 0) {
      repIssues.innerHTML = '<li>No issues detected.</li>';
    } else {
      report.issues.forEach(i => {
        const li = document.createElement('li');
        li.innerText = i;
        repIssues.appendChild(li);
      });
    }

    // Recommendations List
    const repRecs = document.getElementById('repRecommendationsList');
    repRecs.innerHTML = '';
    report.recommendations.forEach(r => {
      const li = document.createElement('li');
      li.innerText = r;
      repRecs.appendChild(li);
    });

    // Metrics table
    document.getElementById('repMetricSize').innerText = report.fileSizeStr;
    document.getElementById('repMetricType').innerText = report.fileType;
    document.getElementById('repMetricTime').innerText = `${report.processingTime}s`;
    document.getElementById('repMetricConfidence').innerText = `${report.confidence}%`;
  },

  /**
   * Set theme (dark/light) on html root attribute.
   */
  setTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    const themeText = document.querySelector('.theme-text');
    const toggleIcon = document.getElementById('themeToggle');
    
    if (theme === 'dark') {
      themeText.innerText = 'Dark Mode';
      document.getElementById('themeSelect').value = 'dark';
    } else {
      themeText.innerText = 'Light Mode';
      document.getElementById('themeSelect').value = 'light';
    }

    // Refresh charts to update grids/text styling
    AI_CHARTS.refresh();
  },

  /**
   * Render files history lists.
   */
  renderHistory(historyArray, onReopen, onDelete) {
    const tbody = document.getElementById('historyTableBody');
    tbody.innerHTML = '';

    if (!historyArray || historyArray.length === 0) {
      tbody.innerHTML = `
        <tr class="empty-row">
          <td colspan="6">No previous analysis history found.</td>
        </tr>
      `;
      return;
    }

    historyArray.forEach((item, index) => {
      const tr = document.createElement('tr');
      
      tr.innerHTML = `
        <td><strong>${item.fileName}</strong></td>
        <td><span class="badge">${item.fileType}</span></td>
        <td>${item.fileSizeStr}</td>
        <td>${item.findings.length} findings</td>
        <td>${item.uploadedAt}</td>
        <td class="actions-col">
          <div class="history-actions-cell">
            <button class="btn-icon reopen-btn" title="View Dashboard" data-index="${index}">
              <i class="fa-solid fa-chart-pie"></i>
            </button>
            <button class="btn-icon delete-btn delete" title="Delete Report" data-index="${index}">
              <i class="fa-solid fa-trash-can"></i>
            </button>
          </div>
        </td>
      `;
      
      tbody.appendChild(tr);
    });

    // Add listeners
    tbody.querySelectorAll('.reopen-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = btn.getAttribute('data-index');
        onReopen(historyArray[idx]);
      });
    });

    tbody.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = btn.getAttribute('data-index');
        onDelete(idx);
      });
    });
  },

  /**
   * Copy plain markdown representation of report to clipboard.
   */
  copyReportToClipboard(report) {
    if (!report) {
      this.showToast('No active report loaded to copy.', 'warning');
      return;
    }

    const textContent = `
# AI File Analyzer Report - Executive Brief
Report Date: ${report.uploadedAt}
Source File: ${report.fileName} (${report.fileType})
File Size: ${report.fileSizeStr} | Processing Time: ${report.processingTime}s

## 1. Executive Summary
${report.summary}

## 2. Key Insights & Findings
${report.findings.map(f => `- ${f}`).join('\n')}

## 3. Potential Risks & Issues
${report.issues.length === 0 ? '- None detected.' : report.issues.map(i => `- ${i}`).join('\n')}

## 4. Recommendations
${report.recommendations.map(r => `- ${r}`).join('\n')}

---
Generated by AI File Analyzer. All data is processed client-side.
    `.trim();

    navigator.clipboard.writeText(textContent)
      .then(() => {
        this.showToast('Report copied to clipboard as Markdown!', 'success');
      })
      .catch(err => {
        console.error('Failed to copy text: ', err);
        this.showToast('Failed to copy report to clipboard.', 'error');
      });
  }
};
