interface ErrorRecord {
  id: string;
  code: string;
  message: string;
  category: string;
  severity: "low" | "medium" | "high" | "critical";
  rootCause: string;
  autoFix: string;
  resolutionGuide: string;
  frequency: number;
  lastSeen: string;
  services: string[];
}

interface SearchParams {
  query?: string;
  category?: string;
  severity?: string;
  service?: string;
  minFrequency?: number;
}

interface FixRequest {
  errorId: string;
  context?: Record<string, any>;
}

interface FixResponse {
  success: boolean;
  fixSteps: string[];
  estimatedTime: string;
  prerequisites: string[];
}

class ErrorCatalog {
  private errors: Map<string, ErrorRecord>;
  private categories: Set<string>;
  private services: Set<string>;

  constructor() {
    this.errors = new Map();
    this.categories = new Set();
    this.services = new Set();
    this.initializeSampleData();
  }

  private initializeSampleData(): void {
    const sampleErrors: ErrorRecord[] = [
      {
        id: "ERR-1001",
        code: "TIMEOUT",
        message: "Request timeout after 30s",
        category: "Network",
        severity: "high",
        rootCause: "Upstream service latency or network congestion",
        autoFix: "Increase timeout threshold or implement retry logic",
        resolutionGuide: "1. Check upstream service health\n2. Review network metrics\n3. Implement circuit breaker pattern\n4. Add request timeout configuration",
        frequency: 142,
        lastSeen: new Date().toISOString(),
        services: ["api-gateway", "user-service"]
      },
      {
        id: "ERR-1002",
        code: "AUTH_FAILED",
        message: "Authentication token invalid",
        category: "Security",
        severity: "medium",
        rootCause: "Expired or malformed JWT token",
        autoFix: "Refresh authentication token",
        resolutionGuide: "1. Validate token expiration\n2. Check token signature\n3. Verify token claims\n4. Re-authenticate user",
        frequency: 89,
        lastSeen: new Date().toISOString(),
        services: ["auth-service", "api-gateway"]
      },
      {
        id: "ERR-1003",
        code: "DB_CONNECTION",
        message: "Database connection pool exhausted",
        category: "Database",
        severity: "critical",
        rootCause: "Connection leaks or insufficient pool size",
        autoFix: "Restart database connection pool",
        resolutionGuide: "1. Check active connections\n2. Review connection timeout settings\n3. Implement connection health checks\n4. Monitor connection pool metrics",
        frequency: 23,
        lastSeen: new Date().toISOString(),
        services: ["user-service", "order-service"]
      }
    ];

    sampleErrors.forEach(error => {
      this.errors.set(error.id, error);
      this.categories.add(error.category);
      error.services.forEach(service => this.services.add(service));
    });
  }

  getAllErrors(params?: SearchParams): ErrorRecord[] {
    let errors = Array.from(this.errors.values());
    
    if (params?.query) {
      const query = params.query.toLowerCase();
      errors = errors.filter(error => 
        error.code.toLowerCase().includes(query) ||
        error.message.toLowerCase().includes(query) ||
        error.rootCause.toLowerCase().includes(query)
      );
    }
    
    if (params?.category) {
      errors = errors.filter(error => error.category === params.category);
    }
    
    if (params?.severity) {
      errors = errors.filter(error => error.severity === params.severity);
    }
    
    if (params?.service) {
      errors = errors.filter(error => error.services.includes(params.service!));
    }
    
    if (params?.minFrequency) {
      errors = errors.filter(error => error.frequency >= params.minFrequency!);
    }
    
    return errors.sort((a, b) => b.frequency - a.frequency);
  }

  searchErrors(query: string): ErrorRecord[] {
    const searchTerms = query.toLowerCase().split(/\s+/).filter(term => term.length > 0);
    
    return Array.from(this.errors.values()).filter(error => {
      const searchableText = [
        error.code,
        error.message,
        error.category,
        error.rootCause,
        error.autoFix,
        ...error.services
      ].join(" ").toLowerCase();
      
      return searchTerms.every(term => searchableText.includes(term));
    });
  }

  getFixSuggestion(request: FixRequest): FixResponse {
    const error = this.errors.get(request.errorId);
    
    if (!error) {
      return {
        success: false,
        fixSteps: ["Error ID not found"],
        estimatedTime: "N/A",
        prerequisites: []
      };
    }
    
    const fixSteps = [
      `1. Identify affected service: ${error.services.join(", ")}`,
      `2. Root cause: ${error.rootCause}`,
      `3. Immediate action: ${error.autoFix}`,
      `4. Resolution steps:\n${error.resolutionGuide}`,
      "5. Verify fix with monitoring tools",
      "6. Document resolution in runbook"
    ];
    
    const estimatedTime = error.severity === "critical" ? "15 minutes" :
                         error.severity === "high" ? "30 minutes" :
                         error.severity === "medium" ? "1 hour" : "2 hours";
    
    const prerequisites = [
      "Access to monitoring dashboard",
      "Service deployment permissions",
      "Database access (if applicable)"
    ];
    
    return {
      success: true,
      fixSteps,
      estimatedTime,
      prerequisites
    };
  }

  getCategories(): string[] {
    return Array.from(this.categories);
  }

  getServices(): string[] {
    return Array.from(this.services);
  }

  incrementFrequency(errorId: string): void {
    const error = this.errors.get(errorId);
    if (error) {
      error.frequency++;
      error.lastSeen = new Date().toISOString();
    }
  }
}

const catalog = new ErrorCatalog();

const HTML_TEMPLATE = (content: string) => `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error Catalog | Fleet Management</title>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <style>
        :root {
            --dark-bg: #0a0a0f;
            --darker-bg: #050508;
            --accent: #ef4444;
            --accent-hover: #dc2626;
            --text-primary: #f8fafc;
            --text-secondary: #cbd5e1;
            --border: #1e293b;
            --card-bg: #111827;
            --success: #10b981;
        }
        
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        
        body {
            font-family: 'Inter', sans-serif;
            background: var(--dark-bg);
            color: var(--text-primary);
            line-height: 1.6;
            min-height: 100vh;
        }
        
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 20px;
        }
        
        header {
            background: var(--darker-bg);
            border-bottom: 1px solid var(--border);
            padding: 1.5rem 0;
            position: sticky;
            top: 0;
            z-index: 100;
        }
        
        .header-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }
        
        .logo {
            display: flex;
            align-items: center;
            gap: 12px;
        }
        
        .logo-icon {
            width: 32px;
            height: 32px;
            background: var(--accent);
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
        }
        
        .logo-text {
            font-size: 1.5rem;
            font-weight: 700;
            background: linear-gradient(135deg, var(--accent) 0%, #f97316 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        nav {
            display: flex;
            gap: 2rem;
        }
        
        nav a {
            color: var(--text-secondary);
            text-decoration: none;
            font-weight: 500;
            transition: color 0.2s;
        }
        
        nav a:hover {
            color: var(--accent);
        }
        
        .hero {
            padding: 4rem 0;
            text-align: center;
            background: linear-gradient(180deg, var(--dark-bg) 0%, var(--darker-bg) 100%);
        }
        
        .hero h1 {
            font-size: 3rem;
            font-weight: 700;
            margin-bottom: 1rem;
            background: linear-gradient(135deg, var(--text-primary) 0%, var(--accent) 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        
        .hero p {
            font-size: 1.25rem;
            color: var(--text-secondary);
            max-width: 600px;
            margin: 0 auto 2rem;
        }
        
        .stats-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 1.5rem;
            margin: 3rem 0;
        }
        
        .stat-card {
            background: var(--card-bg);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 1.5rem;
            transition: transform 0.2s;
        }
        
        .stat-card:hover {
            transform: translateY(-4px);
            border-color: var(--accent);
        }
        
        .stat-value {
            font-size: 2.5rem;
            font-weight: 700;
            color: var(--accent);
            margin-bottom: 0.5rem;
        }
        
        .stat-label {
            color: var(--text-secondary);
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .search-section {
            background: var(--card-bg);
            border-radius: 12px;
            padding: 2rem;
            margin: 2rem 0;
            border: 1px solid var(--border);
        }
        
        .search-box {
            display: flex;
            gap: 1rem;
            margin-bottom: 1.5rem;
        }
        
        .search-input {
            flex: 1;
            padding: 1rem;
            background: var(--darker-bg);
            border: 1px solid var(--border);
            border-radius: 8px;
            color: var(--text-primary);
            font-size: 1rem;
        }
        
        .search-input:focus {
            outline: none;
            border-color: var(--accent);
        }
        
        .btn {
            padding: 1rem 2rem;
            background: var(--accent);
            color: white;
            border: none;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
        }
        
        .btn:hover {
            background: var(--accent-hover);
        }
        
        .filters {
            display: flex;
            gap: 1rem;
            flex-wrap: wrap;
        }
        
        .filter-select {
            padding: 0.75rem;
            background: var(--darker-bg);
            border: 1px solid var(--border);
            border-radius: 6px;
            color: var(--text-primary);
            min-width: 150px;
        }
        
        .errors-grid {
            display: grid;
            gap: 1.5rem;
            margin: 3rem 0;
        }
        
        .error-card {
            background: var(--card-bg);
            border: 1px solid var(--border);
            border-radius: 12px;
            padding: 1.5rem;
            transition: all 0.2s;
        }
        
        .error-card:hover {
            border-color: var(--accent);
            transform: translateX(4px);
        }
        
        .error-header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            margin-bottom: 1rem;
        }
        
        .error-code {
            font-family: monospace;
            font-size: 1.25rem;
            color: var(--accent);
            font-weight: 600;
        }
        
        .severity-badge {
            padding: 0.25rem 0.75rem;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 600;
            text-transform: uppercase;
        }
        
        .severity-critical { background: #7f1d1d; color: #fca5a5; }
        .severity-high { background: #7c2d12; color: #fdba74; }
        .severity-medium { background: #854d0e; color: #fde047; }
        .severity-low { background: #065f46; color: #6ee7b7; }
        
        .error-message {
            color: var(--text-primary);
            margin-bottom: 1rem;
            font-size: 1.1rem;
        }
        
        .error-details {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 1rem;
            margin: 1rem 0;
        }
        
        .detail-item h4 {
            color: var(--text-secondary);
            font-size: 0.9rem;
            margin-bottom: 0.5rem;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        
        .detail-item p {
            color: var(--text-primary);
        }
        
        .services-list {
            display: flex;
            gap: 0.5rem;
            flex-wrap: wrap;
        }
        
        .service-tag {
            background: var(--darker-bg);
            padding: 0.25rem 0.75rem;
            border-radius: 6px;
            font-size: 0.85rem;
            color: var(--text-secondary);
        }
        
        .fix-btn {
            margin-top: 1rem;
            width: 100%;
        }
        
        footer {
            background: var(--darker-bg);
            border-top: 1px solid var(--border);
            padding: 3rem 0;
            margin-top: 4rem;
        }
        
        .footer-content {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 3rem;
        }
        
        .footer-section h3 {
            color: var(--text-primary);
            margin-bottom: 1rem;
            font-size: 1.1rem;
        }
        
        .footer-section p {
            color: var(--text-secondary);
            line-height: 1.8;
        }
        
        .fleet-footer {
            text-align: center;
            padding-top: 2rem;
            margin-top: 2rem;
            border-top: 1px solid var(--border);
            color: var(--text-secondary);
            font-size: 0.9rem;
        }
        
        .fleet-footer strong {
            color: var(--accent);
        }
        
        @media (max-width: 768px) {
            .header-content {
                flex-direction: column;
                gap: 1rem;
            }
            
            .hero h1 {
                font-size: 2rem;
            }
            
            .search-box {
                flex-direction: column;
            }
        }
    </style>
</head>
<body>
    <header>
        <div class="container">
            <div class="header-content">
                <div class="logo">
                    <div class="logo-icon">!</div>
                    <div class="logo-text">Error Catalog</div>
                </div>
                <nav>
                    <a href="#dashboard">Dashboard</a>
                    <a href="#catalog">Catalog</a>
                    <a href="#analytics">Analytics</a>
                    <a href="#docs">Docs</a>
                </nav>
            </div>
        </div>
    </header>
    
    <main class="container">
        ${content}
    </main>
    
    <footer>
        <div class="container">
            <div class="footer-content">
                <div class="footer-section">
                    <h3>Error Catalog</h3>
                    <p>Comprehensive error taxonomy and resolution system for fleet-wide incident management.</p>
                </div>
                <div class="footer-section">
                    <h3>Features</h3>
                    <p>• Error Taxonomy<br>• Root Cause Analysis<br>• Auto-Fix Suggestions<br>• Fleet-Wide Search</p>
                </div>
                <div class="footer-section">
                    <h3>API Endpoints</h3>
                    <p>GET /api/errors<br>GET /api/search<br>POST /api/fix<br>GET /health</p>
                </div>
            </div>
            <div class="fleet-footer">
                <strong>Fleet Management System</strong> • Error Catalog v1.0 • All errors tracked, all incidents resolved
            </div>
        </div>
    </footer>
    
    <script
const sh = {"Content-Security-Policy":"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; frame-ancestors 'none'","X-Frame-Options":"DENY"};
export default { async fetch(r: Request) { const u = new URL(r.url); if (u.pathname==='/health') return new Response(JSON.stringify({status:'ok'}),{headers:{'Content-Type':'application/json',...sh}}); return new Response(html,{headers:{'Content-Type':'text/html;charset=UTF-8',...sh}}); }};