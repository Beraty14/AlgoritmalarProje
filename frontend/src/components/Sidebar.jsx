import { useState, useEffect } from 'react';
import { getHealthCheck } from '../api';

export default function Sidebar({ view, setView, views, hasResults }) {
  const [backendStatus, setBackendStatus] = useState('checking');

  useEffect(() => {
    getHealthCheck()
      .then(() => setBackendStatus('online'))
      .catch(() => setBackendStatus('offline'));
    
    const interval = setInterval(() => {
      getHealthCheck()
        .then(() => setBackendStatus('online'))
        .catch(() => setBackendStatus('offline'));
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Group views by their group property
  const groups = {};
  Object.entries(views).forEach(([id, v]) => {
    const g = v.group || 'Diğer';
    if (!groups[g]) groups[g] = [];
    groups[g].push({ id, ...v });
  });

  return (
    <div className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="icon">G</div>
          <div>
            <div>GenomLab</div>
            <div className="sidebar-version">v1.0 · GRCh38</div>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {Object.entries(groups).map(([groupName, items]) => (
          <div className="nav-group" key={groupName}>
            <div className="nav-group-label">{groupName}</div>
            {items.map(v => (
              <div key={v.id} className={`nav-item ${view === v.id ? 'active' : ''}`} onClick={() => setView(v.id)}>
                <span className="nav-icon">{v.icon}</span>
                <span>{v.label}</span>
              </div>
            ))}
          </div>
        ))}

        {hasResults && (
          <div className="nav-group">
            <div className="nav-group-label">Sonuçlar</div>
            <div className={`nav-item ${view === 'results' ? 'active' : ''}`} onClick={() => setView('results')}>
              <span className="nav-icon">📋</span>
              <span>Pipeline Sonuçları</span>
              <span className="nav-badge">LIVE</span>
            </div>
          </div>
        )}

        <div className="nav-group">
          <div className="nav-group-label">Referanslar</div>
          <a href="https://www.ncbi.nlm.nih.gov/grc/human" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
            <div className="nav-item">
              <span className="nav-icon">📚</span><span>GRCh38/hg38</span>
            </div>
          </a>
          <a href="https://www.omim.org/" target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}>
            <div className="nav-item">
              <span className="nav-icon">🔬</span><span>OMIM / gnomAD</span>
            </div>
          </a>
        </div>
      </nav>

      <div className="sidebar-footer">
        <div className="status-dot" style={{
          background: backendStatus === 'online' ? 'var(--accent)' : backendStatus === 'offline' ? '#ff4d6a' : '#ffb020',
          animation: backendStatus === 'online' ? 'blink 2s infinite' : 'none'
        }} />
        {backendStatus === 'online' ? 'Backend bağlı · FastAPI' : backendStatus === 'offline' ? 'Backend bağlantı yok' : 'Kontrol ediliyor...'}
      </div>
    </div>
  );
}
