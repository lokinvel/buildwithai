/**
 * AI File Analyzer - Parsers Engine
 * Handles parsing for TXT, CSV, XLSX, PDF, DOCX, and Image OCR.
 * Generates structured, statistical reports.
 */

// Configure PDF.js Worker
if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

const AI_PARSERS = {
  
  /**
   * Main Router: analyzes file object and returns structured details.
   */
  async analyzeFile(file, progressCallback) {
    const fileType = file.name.split('.').pop().toLowerCase();
    const startTime = performance.now();
    let result = null;
    
    try {
      if (['txt', 'csv', 'xlsx', 'pdf', 'docx'].includes(fileType)) {
        progressCallback(20, 'Reading file buffer...');
      } else if (['png', 'jpg', 'jpeg', 'webp'].includes(fileType)) {
        progressCallback(10, 'Initializing OCR Engine...');
      }
      
      switch(fileType) {
        case 'txt':
          result = await this.parseTxt(file, progressCallback);
          break;
        case 'docx':
          result = await this.parseDocx(file, progressCallback);
          break;
        case 'pdf':
          result = await this.parsePdf(file, progressCallback);
          break;
        case 'csv':
        case 'xlsx':
          result = await this.parseSpreadsheet(file, fileType, progressCallback);
          break;
        case 'png':
        case 'jpg':
        case 'jpeg':
        case 'webp':
          result = await this.parseImageOCR(file, progressCallback);
          break;
        default:
          throw new Error('Unsupported file extension');
      }
      
      const endTime = performance.now();
      result.processingTime = ((endTime - startTime) / 1000).toFixed(2);
      result.uploadedAt = new Date().toLocaleString();
      result.fileSizeStr = this.formatBytes(file.size);
      
      return result;
    } catch(err) {
      console.error('Analysis failed', err);
      throw err;
    }
  },

  /**
   * Reads file as ArrayBuffer
   */
  readFileAsArrayBuffer(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(file);
    });
  },

  /**
   * Reads file as Text string
   */
  readFileAsText(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  },

  /**
   * Parse TXT files
   */
  async parseTxt(file, progressCallback) {
    progressCallback(50, 'Extracting plaintext strings...');
    const text = await this.readFileAsText(file);
    progressCallback(80, 'Analyzing word metrics and sentiment...');
    
    const analysis = this.analyzeTextContent(text);
    return {
      fileName: file.name,
      fileType: 'TXT Plain Text',
      detailsStr: `${analysis.wordCount} words`,
      summary: `Plaintext document containing approximately ${analysis.wordCount} words across ${analysis.sentenceCount} sentences. The overall text tone appears to be ${analysis.sentiment.toLowerCase()}.`,
      findings: [
        `Extracted ${analysis.wordCount} total words.`,
        `Identified ${analysis.sentenceCount} sentence boundaries.`,
        `Average sentence length is ${analysis.avgSentenceLength} words.`,
        `Top keywords: ${analysis.keywords.join(', ')}.`
      ],
      issues: analysis.wordCount < 10 
        ? ['Document is extremely short. Insufficient content for deep analysis.']
        : analysis.issues,
      recommendations: [
        'Organize high-frequency keywords into indexed taxonomies.',
        'Review sentence structure in sections with high complexity.',
        ...analysis.recommendations
      ],
      confidence: analysis.confidence,
      chartData: {
        labels: ['Positive Sentiment', 'Negative Sentiment', 'Objective Words'],
        datasets: [{
          data: [analysis.sentimentScore.pos, analysis.sentimentScore.neg, Math.max(1, analysis.wordCount - (analysis.sentimentScore.pos + analysis.sentimentScore.neg))],
          label: 'Sentiment Layout'
        }]
      }
    };
  },

  /**
   * Parse DOCX using Mammoth.js
   */
  async parseDocx(file, progressCallback) {
    progressCallback(40, 'Decompressing OpenXML structures...');
    const arrayBuffer = await this.readFileAsArrayBuffer(file);
    
    progressCallback(70, 'Running Mammoth parser conversion...');
    const docxResult = await mammoth.extractRawText({ arrayBuffer: arrayBuffer });
    const text = docxResult.value;
    
    progressCallback(90, 'Conducting natural text flow inspections...');
    const analysis = this.analyzeTextContent(text);
    
    return {
      fileName: file.name,
      fileType: 'Word Document (DOCX)',
      detailsStr: `${analysis.wordCount} words`,
      summary: `Word Document (.docx) successfully read. Extracted ${analysis.wordCount} words of running text. The writing style indicates a ${analysis.sentiment.toLowerCase()} sentiment orientation.`,
      findings: [
        `Parsed ${analysis.wordCount} total words.`,
        `Identified ${analysis.sentenceCount} structural sentences.`,
        `Identified key keywords: ${analysis.keywords.slice(0, 5).join(', ')}.`
      ],
      issues: docxResult.messages.length > 0 
        ? docxResult.messages.map(m => `Mammoth warning: ${m.message}`)
        : analysis.issues,
      recommendations: [
        'Audit Word document metadata styles for standardization.',
        ...analysis.recommendations
      ],
      confidence: Math.round(analysis.confidence * 0.95),
      chartData: {
        labels: ['Positive Sentiment', 'Negative Sentiment', 'Neutral Elements'],
        datasets: [{
          data: [analysis.sentimentScore.pos, analysis.sentimentScore.neg, Math.max(1, analysis.wordCount - (analysis.sentimentScore.pos + analysis.sentimentScore.neg))],
          label: 'Tone Breakdown'
        }]
      }
    };
  },

  /**
   * Parse PDF using PDF.js
   */
  async parsePdf(file, progressCallback) {
    progressCallback(30, 'Loading PDF structures...');
    const arrayBuffer = await this.readFileAsArrayBuffer(file);
    const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
    
    const pdf = await loadingTask.promise;
    const totalPages = pdf.numPages;
    let fullText = '';
    
    for (let i = 1; i <= totalPages; i++) {
      progressCallback(30 + Math.round((i / totalPages) * 50), `Extracting text page ${i}/${totalPages}...`);
      const page = await pdf.getPage(i);
      const textContent = await page.getTextContent();
      const pageText = textContent.items.map(item => item.str).join(' ');
      fullText += pageText + '\n';
    }
    
    progressCallback(90, 'Applying natural text metrics...');
    const analysis = this.analyzeTextContent(fullText);
    
    return {
      fileName: file.name,
      fileType: 'PDF Document',
      detailsStr: `${totalPages} page(s), ${analysis.wordCount} words`,
      summary: `PDF document consisting of ${totalPages} pages with ${analysis.wordCount} words extracted. Initial text parsing suggests a tone of ${analysis.sentiment.toLowerCase()}.`,
      findings: [
        `Extracted document text from ${totalPages} pages.`,
        `Total character count: ${fullText.length} characters.`,
        `Major subjects detected: ${analysis.keywords.join(', ')}.`
      ],
      issues: totalPages === 0 ? ['PDF file contains zero readable pages.'] : analysis.issues,
      recommendations: [
        'If scans are present, ensure OCR is run globally.',
        'Improve accessibility tags in primary headings.',
        ...analysis.recommendations
      ],
      confidence: Math.round(analysis.confidence * 0.98),
      chartData: {
        labels: ['Positive Word Density', 'Negative Word Density', 'Objective Density'],
        datasets: [{
          data: [analysis.sentimentScore.pos, analysis.sentimentScore.neg, Math.max(1, analysis.wordCount - (analysis.sentimentScore.pos + analysis.sentimentScore.neg))],
          label: 'Sentiment Distribution'
        }]
      }
    };
  },

  /**
   * Parse Excel/CSV using SheetJS
   */
  async parseSpreadsheet(file, extension, progressCallback) {
    progressCallback(30, 'Opening spreadsheet buffer...');
    const arrayBuffer = await this.readFileAsArrayBuffer(file);
    
    progressCallback(60, 'Reading worksheet matrices...');
    const options = extension === 'csv' ? { codepage: 65001 } : {};
    const workbook = XLSX.read(arrayBuffer, { type: 'array', ...options });
    
    const firstSheetName = workbook.SheetNames[0];
    const worksheet = workbook.Sheets[firstSheetName];
    
    // Read raw values
    progressCallback(80, 'Converting matrix cells...');
    const rows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });
    
    if (rows.length === 0) {
      throw new Error('Spreadsheet has zero rows of data.');
    }
    
    const headerRow = rows[0] || [];
    const columnsCount = headerRow.length;
    const rowsCount = rows.length - 1; // Subtract header
    
    // Analyze Types and missing cells
    let missingValuesCount = 0;
    let numericColumnsCount = 0;
    let dateColumnsCount = 0;
    let textColumnsCount = 0;
    
    const columnDataTypes = new Array(columnsCount).fill(null).map(() => ({ numeric: 0, text: 0, date: 0, empty: 0 }));
    
    // Sample first 100 rows for types
    const sampleLimit = Math.min(rows.length, 100);
    for (let r = 1; r < sampleLimit; r++) {
      const row = rows[r] || [];
      for (let c = 0; c < columnsCount; c++) {
        const val = row[c];
        if (val === undefined || val === null || val === '') {
          missingValuesCount++;
          columnDataTypes[c].empty++;
        } else if (typeof val === 'number') {
          columnDataTypes[c].numeric++;
        } else if (val instanceof Date) {
          columnDataTypes[c].date++;
        } else {
          // Check if string can be parsed as float
          if (!isNaN(parseFloat(val)) && isFinite(val)) {
            columnDataTypes[c].numeric++;
          } else if (!isNaN(Date.parse(val)) && val.length > 5) {
            columnDataTypes[c].date++;
          } else {
            columnDataTypes[c].text++;
          }
        }
      }
    }
    
    // Determine column classification
    columnDataTypes.forEach((col, index) => {
      const total = col.numeric + col.text + col.date + col.empty;
      if (col.numeric > total * 0.5) numericColumnsCount++;
      else if (col.date > total * 0.5) dateColumnsCount++;
      else textColumnsCount++;
    });

    const totalCells = columnsCount * rowsCount;
    const missingRatio = totalCells > 0 ? (missingValuesCount / totalCells) : 0;
    const completeness = Math.round((1 - missingRatio) * 100);
    
    // Identify trends (e.g. search for numeric column average trend)
    let trendFindings = 'Data sets appear stable.';
    let hasNumeric = false;
    let numericColIndex = -1;
    
    for (let c = 0; c < columnsCount; c++) {
      const colSummary = columnDataTypes[c];
      if (colSummary.numeric > (colSummary.text + colSummary.date)) {
        hasNumeric = true;
        numericColIndex = c;
        break;
      }
    }
    
    const chartLabels = [];
    const chartValues = [];
    
    if (hasNumeric && numericColIndex !== -1) {
      const colName = headerRow[numericColIndex] || `Column ${numericColIndex + 1}`;
      let sum = 0;
      let count = 0;
      let valuesArray = [];
      
      // Pull values for chart
      const chartRowsLimit = Math.min(rows.length, 15);
      for (let r = 1; r < chartRowsLimit; r++) {
        const row = rows[r] || [];
        const rawVal = row[numericColIndex];
        const val = parseFloat(rawVal);
        if (!isNaN(val)) {
          sum += val;
          count++;
          valuesArray.push(val);
          chartLabels.push(row[0] ? String(row[0]).substring(0, 10) : `Row ${r}`);
          chartValues.push(val);
        }
      }
      
      if (count > 0) {
        const avg = (sum / count).toFixed(2);
        trendFindings = `Average value in numerical column "${colName}" is calculated as ${avg}.`;
      }
    } else {
      // Build dummy chart counts based on column types
      chartLabels.push('Numeric Cols', 'Text Cols', 'Date Cols');
      chartValues.push(numericColumnsCount, textColumnsCount, dateColumnsCount);
    }
    
    const issues = [];
    if (missingValuesCount > 0) {
      issues.push(`Identified ${missingValuesCount} missing cell values. Clean data before pipeline deployment.`);
    }
    if (columnsCount < 2) {
      issues.push('Spreadsheet has only one column. Lacks multi-variable relationships.');
    }
    
    const recommendations = [
      'Impute or filter missing records to prevent model bias.',
      'Check database normalization styles for textual columns.',
      'Set indexes on time/date columns for accelerated querying.'
    ];

    const chartTitle = hasNumeric ? `First 15 Rows: Numerical Column Data` : `Spreadsheet Column Types`;
    
    return {
      fileName: file.name,
      fileType: extension.toUpperCase() + ' Spreadsheet',
      detailsStr: `${columnsCount} columns, ${rowsCount} rows`,
      summary: `Tabular file containing ${columnsCount} columns and ${rowsCount} data rows. Completeness is audited at ${completeness}% with ${missingValuesCount} empty cells.`,
      findings: [
        `Columns detected: ${columnsCount}, Rows: ${rowsCount}.`,
        `Column labels: ${headerRow.slice(0, 6).join(', ')}${columnsCount > 6 ? '...' : ''}.`,
        `Data Profile: ${numericColumnsCount} numeric, ${textColumnsCount} textual, and ${dateColumnsCount} date columns.`,
        trendFindings
      ],
      issues: issues,
      recommendations: recommendations,
      confidence: Math.max(60, completeness),
      chartData: {
        labels: chartLabels,
        datasets: [{
          data: chartValues,
          label: chartTitle
        }]
      }
    };
  },

  /**
   * Parse Image OCR using Tesseract.js
   */
  async parseImageOCR(file, progressCallback) {
    progressCallback(20, 'Reading image bitmap...');
    const imageUrl = URL.createObjectURL(file);
    
    progressCallback(40, 'Running Tesseract OCR Engine (local worker)...');
    
    const ocrResult = await Tesseract.recognize(
      imageUrl,
      'eng',
      {
        logger: m => {
          if (m.status === 'recognizing text') {
            const pct = Math.round(40 + (m.progress * 50));
            progressCallback(pct, `Transcribing pixels: ${Math.round(m.progress * 100)}%`);
          }
        }
      }
    );
    
    const extractedText = ocrResult.data.text || '';
    URL.revokeObjectURL(imageUrl);
    
    progressCallback(95, 'Synthesizing visual details...');
    const words = extractedText.trim().split(/\s+/).filter(Boolean);
    const wordCount = words.length;
    
    const analysis = this.analyzeTextContent(extractedText);
    const confidencePct = ocrResult.data.confidence || 85;
    
    const findings = [
      `Extracted ${wordCount} text elements.`,
      `OCR system confidence rated at ${confidencePct}%.`,
      `Estimated image width x height: ${file.width || 'N/A'}x${file.height || 'N/A'} pixels.`
    ];
    
    if (analysis.keywords.length > 0) {
      findings.push(`Extracted Keywords: ${analysis.keywords.slice(0, 5).join(', ')}.`);
    }

    const issues = [];
    if (confidencePct < 70) {
      issues.push('Low OCR confidence score. Image contrast or resolution might be insufficient.');
    }
    if (wordCount === 0) {
      issues.push('No readable english text was discovered in the image buffer.');
    }

    return {
      fileName: file.name,
      fileType: 'Image File (' + file.name.split('.').pop().toUpperCase() + ')',
      detailsStr: `OCR text length: ${wordCount} words`,
      summary: `Image processed via client-side OCR. Detected text contains approximately ${wordCount} words with an OCR transcription confidence of ${confidencePct}%.`,
      findings: findings,
      issues: issues,
      recommendations: [
        'To maximize OCR transcription, ensure high-contrast images are uploaded.',
        'Pre-process photo exposures to eliminate background visual noise.',
        ...analysis.recommendations
      ],
      confidence: Math.round(confidencePct),
      chartData: {
        labels: ['OCR Confidence', 'Noise Margin'],
        datasets: [{
          data: [confidencePct, 100 - confidencePct],
          label: 'OCR Reliability'
        }]
      }
    };
  },

  /**
   * Helper: Runs text statistics, keyword frequencies, and sentiment dictionary matches.
   */
  analyzeTextContent(text) {
    if (!text || text.trim() === '') {
      return {
        wordCount: 0,
        sentenceCount: 0,
        avgSentenceLength: 0,
        keywords: [],
        sentiment: 'Neutral',
        sentimentScore: { pos: 0, neg: 0 },
        confidence: 90,
        issues: ['Document appears empty.'],
        recommendations: ['Upload text files containing actual paragraph contents.']
      };
    }
    
    const words = text.toLowerCase().match(/\b[a-z]{3,15}\b/g) || [];
    const wordCount = words.length;
    
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 3);
    const sentenceCount = sentences.length || 1;
    const avgSentenceLength = Math.round(wordCount / sentenceCount);
    
    // Stopwords filter
    const stopWords = new Set([
      'the', 'and', 'for', 'you', 'that', 'this', 'with', 'from', 'our', 'are', 'not', 'but',
      'was', 'were', 'have', 'has', 'had', 'been', 'will', 'would', 'should', 'can', 'could',
      'into', 'than', 'then', 'them', 'their', 'they', 'here', 'there', 'about', 'some', 'these'
    ]);
    
    // Keyword count
    const frequencies = {};
    words.forEach(w => {
      if (!stopWords.has(w)) {
        frequencies[w] = (frequencies[w] || 0) + 1;
      }
    });
    
    const sortedKeywords = Object.entries(frequencies)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(entry => `${entry[0]} (${entry[1]}x)`);
      
    // Sentiment analysis (dictionary base)
    const posDict = new Set([
      'good', 'great', 'excellent', 'positive', 'beautiful', 'clean', 'success', 'progress', 
      'stable', 'increase', 'growth', 'benefit', 'advantage', 'easy', 'fast', 'efficient', 
      'improvement', 'solution', 'recommendation', 'recommendations', 'correct', 'valid'
    ]);
    
    const negDict = new Set([
      'bad', 'worst', 'poor', 'negative', 'warning', 'issue', 'error', 'failure', 'decline', 
      'decrease', 'loss', 'hazard', 'risk', 'damage', 'difficult', 'slow', 'bug', 'delay', 
      'missing', 'empty', 'broken', 'mistake', 'invalid', 'critical'
    ]);
    
    let posCount = 0;
    let negCount = 0;
    
    words.forEach(w => {
      if (posDict.has(w)) posCount++;
      if (negDict.has(w)) negCount++;
    });
    
    let sentiment = 'Neutral';
    if (posCount > negCount * 1.5) sentiment = 'Positive';
    else if (negCount > posCount * 1.3) sentiment = 'Negative';
    
    const issues = [];
    const recommendations = [];
    
    if (negCount > posCount * 1.5) {
      issues.push('High concentration of critical negative terms detected in text tone.');
      recommendations.push('Investigate identified points of friction or failures mentioned.');
    }
    if (avgSentenceLength > 28) {
      issues.push('Average sentence length exceeds 28 words. Reading complexity is high.');
      recommendations.push('Simplify sentence structures to improve readability scores.');
    }
    
    return {
      wordCount,
      sentenceCount,
      avgSentenceLength,
      keywords: sortedKeywords.length > 0 ? sortedKeywords : ['None'],
      sentiment,
      sentimentScore: { pos: posCount, neg: negCount },
      confidence: Math.min(98, Math.max(70, 100 - (negCount / (wordCount + 1)) * 100)),
      issues,
      recommendations
    };
  },

  /**
   * Helper: formatting file sizes
   */
  formatBytes(bytes, decimals = 2) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  }
};
