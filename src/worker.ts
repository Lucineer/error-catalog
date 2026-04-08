interface ErrorRecord {
  id: string;
  code: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  rootCause: string;
  fixSuggestion: string;
  frequency: number;
  lastSeen: string;
  resolutionGuide: string;
  tags: string[];
}

interface FixRequest {
  errorId: string;
  action: 'apply' | 'simulate' | 'dismiss';
  parameters?: Record<string, any>;
}

interface SearchQuery {
  query: string;
  category?: string;
  severity?: string;
  minFrequency?: number;
  tags?: string[];
}

class ErrorCatalog {
  private errors: Map<string, ErrorRecord>;
  private searchIndex: Map<string, string[]>;

  constructor() {
    this.errors = new Map();
    this.searchIndex = new Map();
    this.initializeSampleData();
  }

  private initializeSampleData(): void {
    const sampleErrors: ErrorRecord[] = [
      {
        id: "err-001",
        code: "CF-1001",
        message: "Worker timeout exceeded",
        severity: "high",
        category: "runtime",
        rootCause: "Worker execution time > 50ms limit",
        fixSuggestion: "Optimize CPU-intensive operations, add caching, or increase timeout budget",
        frequency: 142,
        lastSeen: new Date().toISOString(),
        resolutionGuide: "https://developers.cloudflare.com/workers/platform/limits#worker-timeout",
        tags: ["timeout", "performance", "limits"]
      },
      {
        id: "err-002",
        code: "CF-1002",
        message: "Memory limit exceeded",
        severity: "critical",
        category: "runtime",
        rootCause: "Worker memory usage > 128MB limit",
        fixSuggestion: "Reduce memory allocations, stream large responses, or implement pagination",
        frequency: 89,
        lastSeen: new Date().toISOString(),
        resolutionGuide: "https://developers.cloudflare.com/workers/platform/limits#memory-limits",
        tags: ["memory", "limits", "optimization"]
      },
      {
        id: "err-003",
        code: "CF-1003",
        message: "Invalid SSL certificate",
        severity: "medium",
        category: "security",
        rootCause: "Expired or misconfigured SSL certificate",
        fixSuggestion: "Renew certificate via SSL/TLS edge certificates or upload new certificate",
        frequency: 56,
        lastSeen: new Date().toISOString(),
        resolutionGuide: "https://developers.cloudflare.com/ssl/edge-certificates",
        tags: ["ssl", "security", "certificate"]
      }
    ];

    sampleErrors.forEach(error => {
      this.errors.set(error.id, error);
      this.indexError(error);
    });
  }

  private indexError(error: ErrorRecord): void {
    const terms = [
      error.code,
      error.message,
      error.category,
      error.severity,
      ...error.tags,
      error.rootCause.split(' ').join('-')
    ].map(term => term.toLowerCase());

    terms.forEach(term => {
      if (!this.searchIndex.has(term)) {
        this.searchIndex.set(term, []);
      }
      this.searchIndex.get(term)!.push(error.id);
    });
  }

  getAllErrors(): ErrorRecord[] {
    return Array.from(this.errors.values()).sort((a, b) => b.frequency - a.frequency);
  }

  searchErrors(query: SearchQuery): ErrorRecord[] {
    const searchTerm = query.query.toLowerCase();
    const matchedIds = new Set<string>();

    for (const [term, ids] of this.searchIndex.entries()) {
      if (term.includes(searchTerm) || searchTerm.includes(term)) {
        ids.forEach(id => matchedIds.add(id));
      }
    }

    let results = Array.from(matchedIds)
      .map(id => this.errors.get(id))
      .filter((error): error is ErrorRecord => error !== undefined);

    if (query.category) {
      results = results.filter(error => error.category === query.category);
    }

    if (query.severity) {
      results = results.filter(error => error.severity === query.severity);
    }

    if (query.minFrequency) {
      results = results.filter(error => error.frequency >= query.minFrequency!);
    }

    if (query.tags && query.tags.length > 0) {
      results = results.filter(error => 
        query.tags!.some(tag => error.tags.includes(tag))
      );
    }

    return results;
  }

  applyFix(request: FixRequest): { success: boolean; message: string; details?: any } {
    const error = this.errors.get(request.errorId);
    
    if (!error) {
      return {
        success: false,
        message: `Error with ID ${request.errorId} not found`
      };
    }

    switch (request.action) {
      case 'apply':
        return {
          success: true,
          message: `Fix applied for ${error.code}: ${error.fixSuggestion}`,
          details: {
            error: error.code,
            action: 'applied',
            timestamp: new Date().toISOString(),
            parameters: request.parameters
          }
        };
      
      case 'simulate':
        return {
          success: true,
          message: `Fix simulation completed for ${error.code}`,
          details: {
            error: error.code,
            action: 'simulated',
            expectedOutcome: error.fixSuggestion,
            parameters: request.parameters
          }
        };
      
      case 'dismiss':
        return {
          success: true,
          message: `Error ${error.code} dismissed (frequency reset)`,
          details: {
            error: error.code,
            action: 'dismissed',
            previousFrequency: error.frequency
          }
        };
      
      default:
        return {
          success: false,
          message: `Unknown action: ${request.action}`
        };
    }
  }
}

const catalog = new ErrorCatalog();

const htmlResponse = (content: string): Response => {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' https://fonts.gstatic.com;"
    }
  });
};

const jsonResponse = (data: any, status = 200): Response => {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'"
    }
  });
};

const renderUI = (): string => {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error Catalog</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --dark: #0a0a0f;
            --accent: #ef4444;
            --gray-800: #1f2937;
            --gray-700: #374151;
            --gray-600: #4b5563;
            --gray-300: #d1d5db;
            --gray-100: #f3f4f6;
            --white: #ffffff;
        }
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Inter', sans-serif;
            background-color: var(--dark);
            color: var(--gray-100);
            line-height: 1.6;
            min-height: 100vh;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 20px;
        }
        
        header {
            background: linear-gradient(135deg, var(--dark) 0%, #1a1a2e 100%);
            border-bottom: 1px solid var(--gray-800);
            padding: 2rem 0;
        }
        
        .hero {
            text-align: center;
            margin-bottom: 3rem;
        }
        
        .hero h1 {
            font-size: 3rem;
            font-weight: 700;
            background: linear-gradient(135deg, var(--accent) 0%, #dc2626 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 1rem;
        }
        
        .hero p {
            color: var(--gray-300);
            font-size: 1.25rem;
            max-width: 600px;
            margin: 0 auto;
        }
        
        .features-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1.5rem;
            margin-bottom: 3rem;
        }
        
        .feature-card {
            background: var(--gray-800);
            border-radius: 8px;
            padding: 1.5rem;
            border: 1px solid var(--gray-700);
            transition: transform 0.2s, border-color 0.2s;
        }
        
        .feature-card:hover {
            transform: translateY(-2px);
            border-color: var(--accent);
        }
        
        .feature-icon {
            color: var(--accent);
            font-size: 1.5rem;
            margin-bottom: 1rem;
        }
        
        .feature-card h3 {
            font-size: 1.25rem;
            margin-bottom: 0.5rem;
            color: var(--white);
        }
        
        .feature-card p {
            color: var(--gray-300);
            font-size: 0.875rem;
        }
        
        .search-section {
            background: var(--gray-800);
            border-radius: 12px;
            padding: 2rem;
            margin-bottom: 3rem;
            border: 1px solid var(--gray-700);
        }
        
        .search-box {
            display: flex;
            gap: 1rem;
            margin-bottom: 1.5rem;
        }
        
        .search-box input {
            flex: 1;
            padding: 0.75rem 1rem;
            background: var(--dark);
            border: 1px solid var(--gray-700);
            border-radius: 6px;
            color: var(--white);
            font-family: 'Inter', sans-serif;
            font-size: 1rem;
        }
        
        .search-box input:focus {
            outline: none;
            border-color: var(--accent);
        }
        
        .search-box button {
            padding: 0.75rem 2rem;
            background: var(--accent);
            color: white;
            border: none;
            border-radius: 6px;
            font-family: 'Inter', sans-serif;
            font-weight: 600;
            cursor: pointer;
            transition: opacity 0.2s;
        }
        
        .search-box button:hover {
            opacity: 0.9;
        }
        
        .filters {
            display: flex;
            gap: 1rem;
            flex-wrap: wrap;
        }
        
        .filter-select {
            padding: 0.5rem 1rem;
            background: var(--dark);
            border: 1px solid var(--gray-700);
            border-radius: 6px;
            color: var(--white);
            font-family: 'Inter', sans-serif;
            min-width: 150px;
        }
        
        .errors-list {
            display: grid;
            gap: 1rem;
            margin-bottom: 3rem;
        }
        
        .error-card {
            background: var(--gray-800);
            border-radius: 8px;
            padding: 1.5rem;
            border-left: 4px solid var(--accent);
        }
        
        .error-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 1rem;
        }
        
        .error-code {
            font-family: monospace;
            background: var(--dark);
            padding: 0.25rem 0.5rem;
            border-radius: 4px;
            color: var(--accent);
            font-weight: 600;
        }
        
        .severity-badge {
            padding: 0.25rem 0.75rem;
            border-radius: 9999px;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .severity-critical { background: #7f1d1d; color: #fca5a5; }
        .severity-high { background: #7c2d12; color: #fdba74; }
        .severity-medium { background: #854d0e; color: #fde047; }
        .severity-low { background: #065f46; color: #6ee7b7; }
        
        .error-message {
            font-size: 1.125rem;
            margin-bottom: 1rem;
            color: var(--white);
        }
        
        .error-details {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1rem;
            margin-bottom: 1rem;
        }
        
        .detail-item h4 {
            color: var(--gray-300);
            font-size: 0.875rem;
            margin-bottom: 0.25rem;
            text-transform: uppercase;
            letter-spacing: 0.05em;
        }
        
        .detail-item p {
            color: var(--white);
            font-size: 0.875rem;
        }
        
        .tags {
            display: flex;
            flex-wrap: wrap;
            gap: 0.5rem;
            margin-top: 1rem;
        }
        
        .tag {
            background: var(--dark);
            color: var(--gray-300);
            padding: 0.25rem 0.75rem;
            border-radius: 9999px;
            font-size: 0.75rem;
        }
        
        footer {
            background: var(--gray-800);
            border-top: 1px solid var(--gray-700);
            padding: 2rem 0;
            margin-top: 3rem;
        }
        
        .footer-content {
            text-align: center;
            color: var(--gray-300);
        }
        
        .fleet-info {
            display: inline-flex;
            align-items: center;
            gap: 0.5rem;
            background: var(--dark);
            padding: 0.5rem 1rem;
            border-radius: 6px;
            margin-top: 1rem;
        }
        
        .fleet-dot {
            width: 8px;
            height: 8px;
            background: #10b981;
            border-radius: 50%;
            animation: pulse 2s infinite;
        }
        
        @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.5; }
        }
        
        @media (max-width: 768px) {
            .hero h1 { font-size: 2rem; }
            .features-grid { grid-template-columns: 1fr; }
            .search-box { flex-direction: column; }
            .filters { flex-direction: column; }
        }
    </style>
</head>
<body>
    <header>
        <div class="container">
            <div class="hero">
                <h1>Error Catalog</h1>
                <p>Comprehensive error tracking, analysis, and resolution for your entire fleet</p>
            </div>
            
            <div class="features-grid">
                <div class="feature-card">
                    <div class="feature-icon">📊</div>
                    <h3>Error Taxonomy</h3>
                    <p>Categorized error classification with severity levels and metadata</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">🔍</div>
                    <h3>Root Cause Analysis</h3>
                    <p>Deep dive into underlying issues with detailed investigation paths</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">⚡</div>
                    <h3>Auto-Fix Suggestions</h3>
                    <p>Intelligent remediation steps and automated resolution options</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">🌐</div>
                    <h3>Fleet-Wide Search</h3>
                    <p>Search across all errors in your deployment with advanced filtering</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">📈</div>
                    <h3>Frequency Tracking</h3>
                    <p>Monitor error occurrence patterns and trending issues</p>
                </div>
                <div class="feature-card">
                    <div class="feature-icon">📚</div>
                    <h3>Resolution Guides</h3>
                    <p>Step-by-step documentation for complete error resolution</p>
                </div>
            </div>
        </div>
    </header>
    
    <main class="container">
        <section class="search-section">
            <div class="search-box">
                <input type="text" id="searchInput" placeholder="Search errors by code, message, or tags...">
                <button onclick="searchErrors()">Search</button>
            </div>
            <div class="filters">
                <select class="filter-select" id="categoryFilter">
                    <option value="">All Categories</option>
                    <option value="runtime">Runtime</option>
                    <option value="security">Security</option>
                    <option value="network">Network</option>
                    <option value="database">Database</option>
                </select>
                <select class="filter-select" id="severityFilter">
                    <option value="">All Severities</option>
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                </select>
                <input type="number" class="filter-select" id="frequencyFilter" placeholder="Min Frequency" min="0">
            </div>
        </section>
        
        <section class="errors-list" id="errorsContainer">
            <!-- Errors will be populated here by JavaScript -->
        </section>
    </main>
    
    <footer>
        <div class="container">
            <div class="footer-content">
                <p>Error Catalog • Comprehensive error management system</p>
                <div class="fleet-info">
                    <span class="fleet-dot"></span>
                    <span>Fleet Status: Operational</span>
                </div>
                <p style="margin-top: 1rem; font-size: 0.875rem;">
                    Monitoring 3 active error patterns • Last updated: ${new Date().toLocaleTimeString()}
                </p>
            </div>
        </div>
    </footer>
    
    <script>
        async function loadErrors() {
            try {
                const response = await fetch('/api/errors');
                const errors = await response.json();
                displayErrors(errors);
            } catch (error) {
                console.error('Failed to load errors:', error);
            }
        }
        
        async function searchErrors() {
            const query = document.getElementById('searchInput').value;
            const category = document.getElementById('categoryFilter').value;
            const severity = document.getElementById('severityFilter').value;
            const minFrequency = document.getElementById('frequencyFilter').value;
            
            const searchParams = {
                query: query,
                ...(category && { category }),
                ...(severity && { severity }),
                ...(minFrequency && { minFrequency: parseInt(minFrequency) })
            };
            
            try {
                const response = await fetch('/api/search', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(searchParams)
                });
                const errors = await response.json();
                displayErrors(errors);
            } catch (error) {
                console.error('Search failed:', error);
            }
        }
        
        function displayErrors(errors) {
            const container = document.getElementById('errorsContainer');
            
            if (!errors || errors.length === 0) {
                container.innerHTML = '<div class="error-card"><p>No errors found matching your criteria.</p></div>';
                return;
            }
            
            container.innerHTML = errors.map(error => \`
                <div class="error-card">
                    <div class="error-header">
                        <div>
                            <span class="error-code">\${error.code}</span>
                            <span class="severity-badge severity-\${error.severity}">\${error.severity}</span>
                        </div>
                        <div style="text-align: right;">
                            <div style="font-size: 0.875rem; color: #9ca3af;">Frequency: \${error.frequency}</div>
                            <div style="font-size: 0.75rem; color: #6b7280;">Last seen: \${new Date(error.lastSeen).toLocaleDateString()}</div>
                        </div>
                    </div>
                    
                    <h3 class="error-message">\${error.message}</h3>
                    
                    <div class="error-details">
                        <div class="detail-item">
                            <h4>Category</h4>
                            <p>\${error.category}</p>
                        </div>
                        <div class="detail-item">
                            <h4>Root Cause</h4>
                            <p>\${error.rootCause}</p>
                        </div>
                        <div class="detail-item">
                            <h4>Fix Suggestion</h4>
                            <p>\${error.fixSuggestion}</p>
                        </div>
                    </div>
                    
                    <div class="tags">
                        \${error.tags.map(tag => \`<span class="tag">\${tag}</span>\`).join('')}
                    </div>
                    
                    <div style="margin-top: 1rem; display: flex; gap: 0.5rem;">
                        <button onclick="
const sh = {"Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-ancestors 'none'","X-Frame-Options":"DENY"};
export default { async fetch(r: Request) { const u = new URL(r.url); if (u.pathname==='/health') return new Response(JSON.stringify({status:'ok'}),{headers:{'Content-Type':'application/json',...sh}}); return new Response(html,{headers:{'Content-Type':'text/html;charset=UTF-8',...sh}}); }};