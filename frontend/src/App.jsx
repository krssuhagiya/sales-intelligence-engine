import React, { useState, useEffect, useRef } from 'react';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000/api/pipeline';

const SAMPLE_URLS = [
  { label: 'Microsoft', url: 'https://www.microsoft.com' },
  { label: 'Stripe', url: 'https://stripe.com' },
  { label: 'Snowflake', url: 'https://www.snowflake.com' },
  { label: 'HubSpot', url: 'https://www.hubspot.com' }
];

function App() {
  const [companyUrl, setCompanyUrl] = useState('');
  const [runId, setRunId] = useState('');
  const [status, setStatus] = useState(null);
  const [errorMessages, setErrorMessages] = useState(null);
  const [treeData, setTreeData] = useState(null);
  const [isPolling, setIsPolling] = useState(false);
  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'products' | 'icps' | 'personas' | 'tree'
  const [selectedProductIdx, setSelectedProductIdx] = useState(0);
  const [selectedIcpIdx, setSelectedIcpIdx] = useState(0);
  const [showProvenance, setShowProvenance] = useState(false);
  const [copied, setCopied] = useState(false);
  const [expandedNodes, setExpandedNodes] = useState({ company: true });

  const pollIntervalRef = useRef(null);

  // Poll status endpoint
  const pollStatus = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/run/${id}`);
      if (!response.ok) throw new Error('Failed to fetch status');
      const data = await response.json();
      
      setStatus(data.status);
      setErrorMessages(data.errorMessages);

      const allDone = Object.values(data.status).every((s) => s === 'done');
      const hasFailed = Object.values(data.status).some((s) => s === 'failed');

      if (allDone) {
        clearInterval(pollIntervalRef.current);
        setIsPolling(false);
        fetchTree(id);
      } else if (hasFailed) {
        clearInterval(pollIntervalRef.current);
        setIsPolling(false);
        if (data.companyId) {
          fetchTree(id);
        }
      }
    } catch (err) {
      console.error('Polling error:', err);
      clearInterval(pollIntervalRef.current);
      setIsPolling(false);
    }
  };

  const fetchTree = async (id) => {
    try {
      const response = await fetch(`${API_BASE}/run/${id}/tree`);
      if (!response.ok) throw new Error('Failed to load tree data');
      const data = await response.json();
      setTreeData(data);
    } catch (err) {
      console.error('Failed to fetch tree:', err);
    }
  };

  const handleStart = async (urlToRun) => {
    const targetUrl = urlToRun || companyUrl;
    if (!targetUrl) return;

    if (urlToRun) {
      setCompanyUrl(urlToRun);
    }

    setRunId('');
    setStatus({
      company: 'running',
      products: 'pending',
      icps: 'pending',
      personas: 'pending'
    });
    setErrorMessages(null);
    setTreeData(null);
    setActiveTab('overview');
    setSelectedProductIdx(0);
    setSelectedIcpIdx(0);
    setIsPolling(true);

    try {
      const response = await fetch(`${API_BASE}/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ companyUrl: targetUrl })
      });

      if (!response.ok) throw new Error('Failed to start run');
      const data = await response.json();
      
      setRunId(data.runId);
      
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
      pollIntervalRef.current = setInterval(() => pollStatus(data.runId), 1500);
    } catch (err) {
      console.error('Start pipeline failed:', err);
      setIsPolling(false);
      setStatus(null);
      alert('Could not connect to backend server. Make sure backend is running on port 5000.');
    }
  };

  useEffect(() => {
    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, []);

  const toggleNode = (nodeKey) => {
    setExpandedNodes((prev) => ({
      ...prev,
      [nodeKey]: !prev[nodeKey]
    }));
  };

  const handleCopyJSON = () => {
    if (!treeData) return;
    navigator.clipboard.writeText(JSON.stringify(treeData, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Helper for confidence badge
  const ProvenanceBadge = ({ envelope }) => {
    if (!envelope || !showProvenance) return null;
    const { source, confidence, evidence } = envelope;
    const color = confidence >= 85 ? 'var(--badge-high)' : confidence >= 70 ? 'var(--badge-med)' : 'var(--badge-low)';
    return (
      <div className="prov-chip" title={evidence ? `Evidence: "${evidence}"` : `Source: ${source}`}>
        <span className="prov-dot" style={{ background: color }}></span>
        <span>{confidence}% ({source})</span>
      </div>
    );
  };

  // Extract all ICPs flattened with product association
  const allIcps = treeData?.products?.flatMap((p, pIdx) =>
    (p.icps || []).map((icp, iIdx) => ({
      ...icp,
      productName: p.name?.value,
      productIndex: pIdx,
      icpIndex: iIdx
    }))
  ) || [];

  // Extract all personas flattened with parent associations
  const allPersonas = allIcps.flatMap((icp) =>
    (icp.personas || []).map((pers, persIdx) => ({
      ...pers,
      icpName: icp.name?.value,
      productName: icp.productName,
      personaIndex: persIdx
    }))
  ) || [];

  const getStepStatusIcon = (stepStatus) => {
    if (stepStatus === 'done') return '✓';
    if (stepStatus === 'running') return '⏳';
    if (stepStatus === 'failed') return '✕';
    return '○';
  };

  return (
    <div className="clean-app">
      {/* Top Header */}
      <header className="clean-header">
        <div className="header-brand">
          <div className="brand-icon">⚡</div>
          <div>
            <h1>Sales Intelligence Engine</h1>
            <p className="subtitle">Enter any company website to extract structured products, ICPs, and buyer personas</p>
          </div>
        </div>
      </header>

      {/* Main Search Card */}
      <section className="search-card">
        <form onSubmit={(e) => { e.preventDefault(); handleStart(); }} className="search-form">
          <div className="input-group">
            <span className="input-icon">🌐</span>
            <input
              type="url"
              className="clean-input"
              placeholder="Enter company website (e.g. https://www.microsoft.com)"
              value={companyUrl}
              onChange={(e) => setCompanyUrl(e.target.value)}
              required
              disabled={isPolling}
            />
            <button type="submit" className="clean-button" disabled={isPolling || !companyUrl.trim()}>
              {isPolling ? (
                <>
                  <span className="btn-spinner"></span>
                  Analyzing...
                </>
              ) : (
                'Generate Intelligence'
              )}
            </button>
          </div>
        </form>

        {/* Quick Sample Links */}
        <div className="sample-chips">
          <span className="sample-label">Try sample:</span>
          {SAMPLE_URLS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              className="chip-btn"
              disabled={isPolling}
              onClick={() => handleStart(sample.url)}
            >
              {sample.label}
            </button>
          ))}
        </div>
      </section>

      {/* Progress Status Bar */}
      {status && (
        <section className="status-tracker">
          <div className="tracker-steps">
            <div className={`track-step ${status.company}`}>
              <div className="step-num">{getStepStatusIcon(status.company)}</div>
              <div className="step-text">
                <strong>1. Company</strong>
                <span>{status.company}</span>
              </div>
            </div>
            <div className="step-connector"></div>
            <div className={`track-step ${status.products}`}>
              <div className="step-num">{getStepStatusIcon(status.products)}</div>
              <div className="step-text">
                <strong>2. Products</strong>
                <span>{status.products === 'done' ? '3 Products' : status.products}</span>
              </div>
            </div>
            <div className="step-connector"></div>
            <div className={`track-step ${status.icps}`}>
              <div className="step-num">{getStepStatusIcon(status.icps)}</div>
              <div className="step-text">
                <strong>3. ICPs</strong>
                <span>{status.icps === 'done' ? '9 ICPs' : status.icps}</span>
              </div>
            </div>
            <div className="step-connector"></div>
            <div className={`track-step ${status.personas}`}>
              <div className="step-num">{getStepStatusIcon(status.personas)}</div>
              <div className="step-text">
                <strong>4. Personas</strong>
                <span>{status.personas === 'done' ? '27 Personas' : status.personas}</span>
              </div>
            </div>
          </div>

          {/* Any error messages */}
          {errorMessages && Object.values(errorMessages).some(Boolean) && (
            <div className="status-error-box">
              <strong>Pipeline Notice:</strong>
              {Object.entries(errorMessages).map(([step, msg]) =>
                msg ? <div key={step}>• {step.toUpperCase()}: {msg}</div> : null
              )}
            </div>
          )}
        </section>
      )}

      {/* Structured Output Section */}
      {treeData && (
        <section className="output-section">
          {/* Action Header & Tabs */}
          <div className="output-header">
            <div className="tabs-nav">
              <button
                className={`tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
                onClick={() => setActiveTab('overview')}
              >
                🏢 Company Overview
              </button>
              <button
                className={`tab-btn ${activeTab === 'products' ? 'active' : ''}`}
                onClick={() => setActiveTab('products')}
              >
                📦 Products <span className="tab-badge">{treeData.products?.length || 3}</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'icps' ? 'active' : ''}`}
                onClick={() => setActiveTab('icps')}
              >
                🎯 Target ICPs <span className="tab-badge">{allIcps.length || 9}</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'personas' ? 'active' : ''}`}
                onClick={() => setActiveTab('personas')}
              >
                👤 Personas <span className="tab-badge">{allPersonas.length || 27}</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'tree' ? 'active' : ''}`}
                onClick={() => setActiveTab('tree')}
              >
                🌳 Full Tree
              </button>
            </div>

            <div className="output-controls">
              <label className="toggle-provenance">
                <input
                  type="checkbox"
                  checked={showProvenance}
                  onChange={(e) => setShowProvenance(e.target.checked)}
                />
                Show AI Confidence
              </label>
              <button className="copy-btn" onClick={handleCopyJSON}>
                {copied ? '✓ Copied JSON' : '📋 Export JSON'}
              </button>
            </div>
          </div>

          {/* TAB 1: COMPANY OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="tab-content fade-in">
              <div className="hero-company-card">
                <div className="hero-top">
                  <div>
                    <span className="industry-pill">{treeData.industry?.value || 'Industry'}</span>
                    <h2 className="company-title">{treeData.name?.value}</h2>
                  </div>
                  <a href={treeData.website} target="_blank" rel="noopener noreferrer" className="external-link">
                    {treeData.website} ↗
                  </a>
                </div>

                <div className="hero-grid">
                  <div className="info-block">
                    <div className="info-title">
                      <span>Description</span>
                      <ProvenanceBadge envelope={treeData.description} />
                    </div>
                    <p>{treeData.description?.value}</p>
                  </div>

                  <div className="info-block">
                    <div className="info-title">
                      <span>Value Proposition</span>
                      <ProvenanceBadge envelope={treeData.valueProposition} />
                    </div>
                    <p className="highlight-text">{treeData.valueProposition?.value}</p>
                  </div>

                  <div className="info-block full-width">
                    <div className="info-title">
                      <span>Target Market Summary</span>
                      <ProvenanceBadge envelope={treeData.targetMarketSummary} />
                    </div>
                    <p>{treeData.targetMarketSummary?.value}</p>
                  </div>
                </div>

                {/* Quick Stats Banner */}
                <div className="stats-row">
                  <div className="stat-card" onClick={() => setActiveTab('products')}>
                    <span className="stat-num">{treeData.products?.length || 3}</span>
                    <span className="stat-label">Products Defined</span>
                  </div>
                  <div className="stat-card" onClick={() => setActiveTab('icps')}>
                    <span className="stat-num">{allIcps.length || 9}</span>
                    <span className="stat-label">Ideal Customer Profiles</span>
                  </div>
                  <div className="stat-card" onClick={() => setActiveTab('personas')}>
                    <span className="stat-num">{allPersonas.length || 27}</span>
                    <span className="stat-label">Buyer Personas Mapped</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: PRODUCTS */}
          {activeTab === 'products' && (
            <div className="tab-content fade-in">
              <div className="cards-grid">
                {treeData.products?.map((product, pIdx) => (
                  <div key={pIdx} className="structured-card">
                    <div className="card-top">
                      <span className="card-badge product-badge">Product #{pIdx + 1}</span>
                      <ProvenanceBadge envelope={product.name} />
                    </div>
                    <h3 className="card-title">{product.name?.value}</h3>
                    <p className="card-desc">{product.description?.value}</p>

                    <div className="card-section">
                      <h4>Key Features</h4>
                      <ul className="features-list">
                        {product.keyFeatures?.value?.map((feat, fIdx) => (
                          <li key={fIdx}>{feat}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="card-section">
                      <h4>Target Use Case</h4>
                      <p className="use-case-text">{product.targetUseCase?.value}</p>
                    </div>

                    <div className="card-footer-box">
                      <strong>Ideal Customer:</strong> {product.idealCustomerSummary?.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ICPS */}
          {activeTab === 'icps' && (
            <div className="tab-content fade-in">
              {/* Product Selector Filter */}
              <div className="sub-filter">
                <span>Filter by Product:</span>
                <button
                  className={`sub-btn ${selectedProductIdx === -1 ? 'active' : ''}`}
                  onClick={() => setSelectedProductIdx(-1)}
                >
                  All (9)
                </button>
                {treeData.products?.map((p, pIdx) => (
                  <button
                    key={pIdx}
                    className={`sub-btn ${selectedProductIdx === pIdx ? 'active' : ''}`}
                    onClick={() => setSelectedProductIdx(pIdx)}
                  >
                    {p.name?.value}
                  </button>
                ))}
              </div>

              <div className="cards-grid">
                {allIcps
                  .filter((icp) => selectedProductIdx === -1 || icp.productIndex === selectedProductIdx)
                  .map((icp, iIdx) => (
                    <div key={iIdx} className="structured-card">
                      <div className="card-top">
                        <span className="card-badge icp-badge">🎯 {icp.industry?.value || 'ICP'}</span>
                        <span className="parent-tag">For: {icp.productName}</span>
                      </div>

                      <h3 className="card-title">{icp.name?.value}</h3>
                      <div className="company-size-tag">🏢 Company Size: <strong>{icp.companySizeRange?.value}</strong></div>

                      <div className="card-section">
                        <h4>Key Pain Points</h4>
                        <ul className="pain-list">
                          {icp.keyPainPoints?.value?.map((pain, pIdx) => (
                            <li key={pIdx}>{pain}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="card-section">
                        <h4>Buying Triggers</h4>
                        <ul className="triggers-list">
                          {icp.buyingTriggers?.value?.map((trig, tIdx) => (
                            <li key={tIdx}>{trig}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* TAB 4: PERSONAS */}
          {activeTab === 'personas' && (
            <div className="tab-content fade-in">
              <div className="cards-grid personas-grid">
                {allPersonas.map((persona, persIdx) => {
                  const channel = persona.preferredChannel?.value?.channel || 'email';
                  return (
                    <div key={persIdx} className="structured-card persona-card">
                      <div className="card-top">
                        <span className="card-badge persona-badge">{persona.seniorityLevel?.value || 'Executive'}</span>
                        <span className={`channel-pill ${channel.toLowerCase()}`}>
                          {channel === 'LinkedIn' ? '💼' : channel === 'phone' ? '📞' : '✉️'} {channel}
                        </span>
                      </div>

                      <h3 className="card-title">{persona.name?.value}</h3>
                      <div className="persona-meta">
                        <span>ICP: {persona.icpName}</span>
                        <span>Product: {persona.productName}</span>
                      </div>

                      <div className="card-section">
                        <h4>Core Responsibilities</h4>
                        <ul className="clean-bullet-list">
                          {persona.responsibilities?.value?.map((r, rIdx) => (
                            <li key={rIdx}>{r}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="card-section">
                        <h4>Goals & KPIs</h4>
                        <ul className="clean-bullet-list goals">
                          {persona.goals?.value?.map((g, gIdx) => (
                            <li key={gIdx}>{g}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="card-section">
                        <h4>Common Objections</h4>
                        <ul className="clean-bullet-list objections">
                          {persona.objections?.value?.map((o, oIdx) => (
                            <li key={oIdx}>{o}</li>
                          ))}
                        </ul>
                      </div>

                      {persona.preferredChannel?.value?.reason && (
                        <div className="channel-reason">
                          💡 <em>&quot;{persona.preferredChannel.value.reason}&quot;</em>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 5: FULL TREE VIEW */}
          {activeTab === 'tree' && (
            <div className="tab-content fade-in">
              <div className="tree-explorer">
                {/* Company Root */}
                <div className="tree-node root-node">
                  <div className="tree-node-header" onClick={() => toggleNode('company')}>
                    <span className="tree-arrow">{expandedNodes['company'] ? '▼' : '▶'}</span>
                    <span className="tree-type">🏢 Company</span>
                    <strong>{treeData.name?.value}</strong>
                    <span className="tree-count">{treeData.products?.length || 0} Products</span>
                  </div>

                  {expandedNodes['company'] && (
                    <div className="tree-children">
                      {treeData.products?.map((prod, pIdx) => {
                        const pKey = `prod-${pIdx}`;
                        return (
                          <div key={pIdx} className="tree-node product-tree-node">
                            <div className="tree-node-header" onClick={() => toggleNode(pKey)}>
                              <span className="tree-arrow">{expandedNodes[pKey] ? '▼' : '▶'}</span>
                              <span className="tree-type">📦 Product #{pIdx + 1}</span>
                              <strong>{prod.name?.value}</strong>
                              <span className="tree-count">{prod.icps?.length || 0} ICPs</span>
                            </div>

                            {expandedNodes[pKey] && (
                              <div className="tree-children">
                                {prod.icps?.map((icp, iIdx) => {
                                  const iKey = `${pKey}-icp-${iIdx}`;
                                  return (
                                    <div key={iIdx} className="tree-node icp-tree-node">
                                      <div className="tree-node-header" onClick={() => toggleNode(iKey)}>
                                        <span className="tree-arrow">{expandedNodes[iKey] ? '▼' : '▶'}</span>
                                        <span className="tree-type">🎯 ICP #{iIdx + 1}</span>
                                        <strong>{icp.name?.value}</strong>
                                        <span className="tree-count">{icp.personas?.length || 0} Personas</span>
                                      </div>

                                      {expandedNodes[iKey] && (
                                        <div className="tree-children">
                                          {icp.personas?.map((pers, persIdx) => (
                                            <div key={persIdx} className="tree-leaf persona-leaf">
                                              <span className="tree-type">👤 Persona</span>
                                              <strong>{pers.name?.value}</strong>
                                              <span className="seniority-tag">({pers.seniorityLevel?.value})</span>
                                              <span className="channel-mini">{pers.preferredChannel?.value?.channel}</span>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default App;
