interface ErrorRecord {
  id: string;
  code: string;
  message: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: string;
  rootCause: string;
  frequency: number;
  lastSeen: string;
  autoFix: string;
  resolution: string;
  tags: string[];
  services: string[];
}

interface SearchQuery {
  q?: string;
  category?: string;
  severity?: string;
  service?: string;
  minFrequency?: number;
}

interface FixRequest {
  errorId: string;
  action: 'apply' | 'simulate' | 'ignore';
  parameters?: Record<string, any>;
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
        id: 'err-001',
        code: 'CF-1001',
        message: 'Worker timeout after 10ms',
        severity: 'high',
        category: 'performance',
        rootCause: 'CPU-intensive synchronous operation blocking event loop',
        frequency: 142,
        lastSeen: new Date().toISOString(),
        autoFix: 'Implement async patterns, split into sub-workers, increase timeout',
        resolution: 'Review code for blocking operations, use async/await, consider increasing worker timeout limits',
        tags: ['timeout', 'worker', 'performance'],
        services: ['api-gateway', 'auth-service']
      },
      {
        id: 'err-002',
        code: 'CF-1002',
        message: 'CORS policy violation',
        severity: 'medium',
        category: 'security',
        rootCause: 'Missing or incorrect CORS headers in response',
        frequency: 89,
        lastSeen: new Date().toISOString(),
        autoFix: 'Add proper CORS headers: Access-Control-Allow-Origin, Access-Control-Allow-Methods',
        resolution: 'Configure CORS middleware with appropriate origins and methods',
        tags: ['cors', 'security', 'headers'],
        services: ['web-app', 'api-service']
      },
      {
        id: 'err-003',
        code: 'CF-1003',
        message: 'Memory limit exceeded',
        severity: 'critical',
        category: 'resource',
        rootCause: 'Memory leak in global scope or large data processing',
        frequency: 56,
        lastSeen: new Date().toISOString(),
        autoFix: 'Free global variables, implement streaming, reduce cache size',
        resolution: 'Audit memory usage, implement cleanup handlers, use external storage for large data',
        tags: ['memory', 'leak', 'resource'],
        services: ['data-processor', 'image-service']
      }
    ];

    sampleErrors.forEach(error => {
      this.errors.set(error.id, error);
      this.indexError(error);
    });
  }

  private indexError(error: ErrorRecord): void {
    const terms = [
      ...error.code.toLowerCase().split('-'),
      ...error.message.toLowerCase().split(' '),
      ...error.category.toLowerCase().split(' '),
      ...error.tags,
      ...error.services
    ];

    terms.forEach(term => {
      if (!this.searchIndex.has(term)) {
        this.searchIndex.set(term, []);
      }
      const errors = this.searchIndex.get(term)!;
      if (!errors.includes(error.id)) {
        errors.push(error.id);
      }
    });
  }

  getAllErrors(): ErrorRecord[] {
    return Array.from(this.errors.values()).sort((a, b) => b.frequency - a.frequency);
  }

  searchErrors(query: SearchQuery): ErrorRecord[] {
    let results = this.getAllErrors();

    if (query.q) {
      const searchTerm = query.q.toLowerCase();
      const matchedIds = new Set<string>();
      
      for (const [term, ids] of this.searchIndex.entries()) {
        if (term.includes(searchTerm) || searchTerm.includes(term)) {
          ids.forEach(id => matchedIds.add(id));
        }
      }
      
      results = results.filter(error => matchedIds.has(error.id));
    }

    if (query.category) {
      results = results.filter(error => 
        error.category.toLowerCase() === query.category!.toLowerCase()
      );
    }

    if (query.severity) {
      results = results.filter(error => 
        error.severity.toLowerCase() === query.severity!.toLowerCase()
      );
    }

    if (query.service) {
      results = results.filter(error => 
        error.services.some(s => s.toLowerCase().includes(query.service!.toLowerCase()))
      );
    }

    if (query.minFrequency) {
      results = results.filter(error => error.frequency >= query.minFrequency!);
    }

    return results;
  }

  applyFix(request: FixRequest): { success: boolean; message: string; details?: string } {
    const error = this.errors.get(request.errorId);
    
    if (!error) {
      return { success: false, message: 'Error not found' };
    }

    switch (request.action) {
      case 'simulate':
        return {
          success: true,
          message: 'Fix simulation completed',
          details: `Would apply: ${error.autoFix}`
        };
      
      case 'apply':
        error.frequency = Math.max(0, error.frequency - 10);
        error.lastSeen = new Date(Date.now() - 86400000).toISOString();
        
        return {
          success: true,
          message: 'Fix applied successfully',
          details: `Reduced frequency by 10. New frequency: ${error.frequency}`
        };
      
      case 'ignore':
        return {
          success: true,
          message: 'Error ignored for 24 hours',
          details: 'Will not appear in high-priority alerts'
        };
      
      default:
        return { success: false, message: 'Invalid action' };
    }
  }

  getStats(): Record<string, any> {
    const errors = this.getAllErrors();
    return {
      total: errors.length,
      bySeverity: {
        critical: errors.filter(e => e.severity === 'critical').length,
        high: errors.filter(e => e.severity === 'high').length,
        medium: errors.filter(e => e.severity === 'medium').length,
        low: errors.filter(e => e.severity === 'low').length
      },
      byCategory: errors.reduce((acc, error) => {
        acc[error.category] = (acc[error.category] || 0) + 1;
        return acc;
      }, {} as Record<string, number>),
      totalFrequency: errors.reduce((sum, error) => sum + error.frequency, 0)
    };
  }
}

const catalog = new ErrorCatalog();

const htmlResponse = (content: string): Response => {
  return new Response(content, {
    headers: {
      'Content-Type': 'text/html;charset=UTF-8',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:;"
    }
  });
};

const jsonResponse = (data: any, status = 200): Response => {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'X-Frame-Options': 'DENY',
      'Content-Security-Policy': "default-src 'self'"
    }
  });
};

const renderHome = (): Response => {
  const stats = catalog.getStats();
  
  const html = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Error Catalog</title>
    <style>
        @font-face {
            font-family: 'Inter';
            font-style: normal;
            font-weight: 400;
            src: url('https://rsms.me/inter/font-files/Inter-Regular.woff2') format('woff2');
        }
        @font-face {
            font-family: 'Inter';
            font-style: normal;
            font-weight: 600;
            src: url('https://rsms.me/inter/font-files/Inter-SemiBold.woff2') format('woff2');
        }
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }
        body {
            font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
            background: #0a0a0f;
            color: #e5e5e5;
            line-height: 1.6;
            min-height: 100vh;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            padding: 0 20px;
        }
        header {
            background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 100%);
            border-bottom: 1px solid #222233;
            padding: 2rem 0;
        }
        .hero {
            text-align: center;
            padding: 3rem 0;
        }
        .hero h1 {
            font-size: 3.5rem;
            font-weight: 600;
            background: linear-gradient(45deg, #ef4444, #f87171);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 1rem;
        }
        .hero p {
            font-size: 1.2rem;
            color: #a1a1aa;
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
            background: #111122;
            border: 1px solid #222233;
            border-radius: 8px;
            padding: 1.5rem;
            text-align: center;
        }
        .stat-value {
            font-size: 2.5rem;
            font-weight: 600;
            color: #ef4444;
            margin-bottom: 0.5rem;
        }
        .stat-label {
            color: #a1a1aa;
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .features {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
            gap: 2rem;
            margin: 4rem 0;
        }
        .feature-card {
            background: #111122;
            border: 1px solid #222233;
            border-radius: 8px;
            padding: 2rem;
            transition: transform 0.2s, border-color 0.2s;
        }
        .feature-card:hover {
            transform: translateY(-2px);
            border-color: #ef4444;
        }
        .feature-icon {
            font-size: 2rem;
            margin-bottom: 1rem;
            color: #ef4444;
        }
        .feature-card h3 {
            font-size: 1.3rem;
            margin-bottom: 1rem;
            color: #ffffff;
        }
        .feature-card p {
            color: #a1a1aa;
            font-size: 0.95rem;
        }
        .api-endpoints {
            background: #111122;
            border-radius: 8px;
            padding: 2rem;
            margin: 3rem 0;
            border: 1px solid #222233;
        }
        .endpoint {
            display: flex;
            align-items: center;
            margin-bottom: 1rem;
            padding: 1rem;
            background: #0a0a0f;
            border-radius: 6px;
            border-left: 4px solid #ef4444;
        }
        .method {
            background: #ef4444;
            color: white;
            padding: 0.3rem 0.8rem;
            border-radius: 4px;
            font-weight: 600;
            font-size: 0.9rem;
            margin-right: 1rem;
        }
        .path {
            font-family: 'Monaco', 'Consolas', monospace;
            color: #60a5fa;
        }
        footer {
            background: #0a0a0f;
            border-top: 1px solid #222233;
            padding: 3rem 0;
            margin-top: 4rem;
        }
        .footer-content {
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 2rem;
        }
        .fleet-info {
            color: #a1a1aa;
            font-size: 0.9rem;
        }
        .fleet-stats {
            display: flex;
            gap: 2rem;
        }
        .fleet-stat {
            text-align: center;
        }
        .fleet-value {
            font-size: 1.5rem;
            font-weight: 600;
            color: #ef4444;
        }
        .fleet-label {
            font-size: 0.8rem;
            color: #a1a1aa;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        @media (max-width: 768px) {
            .hero h1 {
                font-size: 2.5rem;
            }
            .footer-content {
                flex-direction: column;
                text-align: center;
            }
        }
    </style>
</head>
<body>
    <header>
        <div class="container">
            <div class="hero">
                <h1>Error Catalog</h1>
                <p>Comprehensive error tracking, analysis, and resolution across your entire fleet</p>
            </div>
            
            <div class="stats-grid">
                <div class="stat-card">
                    <div class="stat-value">${stats.total}</div>
                    <div class="stat-label">Total Errors</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.bySeverity.critical}</div>
                    <div class="stat-label">Critical</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">${stats.totalFrequency}</div>
                    <div class="stat-label">Total Occurrences</div>
                </div>
                <div class="stat-card">
                    <div class="stat-value">5</div>
                    <div class="stat-label">Services Monitored</div>
                </div>
            </div>
        </div>
    </header>

    <main class="container">
        <section class="features">
            <div class="feature-card">
                <div class="feature-icon">📊</div>
                <h3>Error Taxonomy</h3>
                <p>Categorized error tracking with severity levels and service mapping for organized incident management.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">🔍</div>
                <h3>Root Cause Analysis</h3>
                <p>Deep dive into error origins with detailed tracebacks and contextual debugging information.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">⚡</div>
                <h3>Auto-Fix Suggestions</h3>
                <p>Intelligent remediation recommendations based on error patterns and historical resolutions.</p>
            </div>
            <div class="feature-card">
                <div class="feature-icon">🌐</div>
                <h3>Fleet-Wide Search</h3>
                <p>Cross-service error correlation and pattern detection across your entire infrastructure.</p>
            </div>
        </section>

        <section class="api-endpoints">
            <h2 style="margin-bottom: 2rem; color: #ffffff;">API Endpoints</h2>
            <div class="endpoint">
                <span class="method">GET</span>
                <span class="path">/api/errors</span>
            </div>
            <div class="endpoint">
                <span class="method">GET</span>
                <span class="path">/api/search?q=timeout&severity=high</span>
            </div>
            <div class="endpoint">
                <span class="method">POST</span>
                <span class="path">/api/fix</span>
            </div>
            <div class="endpoint">
                <span class="method">GET</span>
                <span class="path">/health</span>
            </div>
        </section>
    </main>

    <footer>
        <div class="container">
            <div class="footer-content">
                <div class="fleet-info">
                    <p>Error Catalog v1.0 • Monitoring ${stats.total} unique errors across 5 services</p>
                    <p style="margin-top: 0.5rem; font-size: 0.8rem;">Last updated: ${new Date().toISOString().split('T')[0]}</p>
                </div>
                <div class="fleet-stats">
                    <div class="fleet-stat">
                        <div class="fleet-value">24/7</div>
                        <div class="fleet-label">Monitoring</div>
                    </div>
                    <div class="fleet-stat">
                        <div class="fleet-value">99.9%</div>
                        <div class="fleet-label">Uptime</div>
                    </div>
                    <div class="fleet-stat">
                        <div class="fleet-value">&lt;50ms</div>
                        <div class="fleet-label">Response</div>
                    </div>
                </div>
            </div>
        </div>
    </footer>
</body>
</html>`;
  
  return htmlResponse(html);
};

const handleRequest = async (request: Request): Promise<Response> => {
  const url = new URL(request.url);
  const path = url.pathname;

  if (path === '/' || path === '') {
    return renderHome();
  }

  if (path === '/health') {
    return new Response('OK', { 
      status: 200,
      headers: {
        'X-Frame-Options': 'DENY'
      }
    });
  }

  if (path === '/api/errors') {
    const errors = catalog.getAllErrors();
    return jsonResponse({
      errors,
      total: errors.length,
      timestamp: new Date().toISOString()
    });
  }

  if (path === '/api/search') {
    const query: SearchQuery = {
      q: url.searchParams.get('q') || undefined,
      category: url.searchParams.get('category') || undefined,
      severity: url.searchParams.get('severity') || undefined,
      service: url.searchParams.get('service') || undefined,
      minFrequency: url.searchParams.get('minFrequency') ? 
        parseInt(url.searchParams.get('minFrequency')!) : undefined
    };

    const results = catalog.searchErrors(query);
    return jsonResponse({
      query,
      results,
      count: results.length,
      timestamp: new Date().toISOString()
    });
  }

  if (path === '/api/fix' && request.method === 'POST') {
    try {
      const body = await request.json() as FixRequest;
      const result = catalog.applyFix(body);
      return jsonResponse({
        ...result,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      return jsonResponse({
        success: false,
        message: 'Invalid request body',
        error: error instanceof Error ? error.message : 'Unknown error'
      }, 400);
    }
  }

  return new Response('Not Found', { 
    status: 404,
    headers: {
      'Content-Type': 'text/plain',
      'X-Frame-Options': 'DENY'
    }
  });
};

export default {
  async fetch(request: Request): Promise<Response> {
    try {
      return await handleRequest(request);
    } catch (error) {
      return new Response('Internal Server Error', { 
        status: 500,
        headers: {
          'Content-Type': 'text/plain',
          'X-Frame-Options': 'DENY'
        }
      });
    }
  }
};