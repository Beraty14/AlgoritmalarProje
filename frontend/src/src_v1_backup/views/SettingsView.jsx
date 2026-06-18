import { useState, useEffect } from 'react';
import { getHealthCheck } from '../api';

export default function SettingsView() {
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  const runHealthCheck = async () => {
    setChecking(true);
    try {
      const data = await getHealthCheck();
      setHealth(data);
      setLastChecked(new Date().toLocaleTimeString('tr-TR'));
    } catch (e) {
      setHealth({
        backend: { status: 'offline', error: 'Backend bağlantısı kurulamadı' },
        ncbi_clinvar: { status: 'unknown' },
        ncbi_pubmed: { status: 'unknown' },
        ensembl: { status: 'unknown' }
      });
      setLastChecked(new Date().toLocaleTimeString('tr-TR'));
    }
    setChecking(false);
  };

  useEffect(() => { runHealthCheck(); }, []);

  const StatusDot = ({ status }) => {
    const colors = { online: '#00e5a0', offline: '#ff4d6a', error: '#ffb020', unknown: '#6b7280' };
    return (
      <div style={{
        width: 10, height: 10, borderRadius: '50%',
        background: colors[status] || colors.unknown,
        boxShadow: status === 'online' ? '0 0 8px rgba(0,229,160,0.5)' : 'none',
        animation: status === 'online' ? 'pulse 2s infinite' : 'none'
      }} />
    );
  };

  const StatusLabel = ({ status }) => {
    const labels = { online: 'Bağlı ✓', offline: 'Bağlantı Yok ✗', error: 'Hata', unknown: 'Bilinmiyor' };
    const colors = { online: '#00e5a0', offline: '#ff4d6a', error: '#ffb020', unknown: '#6b7280' };
    return <span style={{ color: colors[status] || colors.unknown, fontSize: 12, fontWeight: 600 }}>{labels[status] || status}</span>;
  };

  const services = health ? [
    {
      name: 'FastAPI Backend',
      icon: '🖥️',
      status: health.backend?.status,
      detail: `v${health.backend?.version || '?'} · Python ${health.backend?.python || '?'}`,
      url: 'http://localhost:8000'
    },
    {
      name: 'NCBI ClinVar',
      icon: '🏥',
      status: health.ncbi_clinvar?.status,
      detail: health.ncbi_clinvar?.status === 'online'
        ? `${health.ncbi_clinvar.response_ms}ms · ${health.ncbi_clinvar.records} kayıt`
        : health.ncbi_clinvar?.error || 'Bağlantı bekleniyor',
      url: 'https://www.ncbi.nlm.nih.gov/clinvar/'
    },
    {
      name: 'NCBI PubMed',
      icon: '📚',
      status: health.ncbi_pubmed?.status,
      detail: health.ncbi_pubmed?.status === 'online'
        ? `${health.ncbi_pubmed.response_ms}ms · ${Number(health.ncbi_pubmed.articles).toLocaleString()} makale`
        : health.ncbi_pubmed?.error || 'Bağlantı bekleniyor',
      url: 'https://pubmed.ncbi.nlm.nih.gov/'
    },
    {
      name: 'Ensembl REST API',
      icon: '🧬',
      status: health.ensembl?.status,
      detail: health.ensembl?.status === 'online'
        ? `${health.ensembl.response_ms}ms · Aktif`
        : health.ensembl?.error || 'Bağlantı bekleniyor',
      url: 'https://rest.ensembl.org/'
    }
  ] : [];

  const onlineCount = services.filter(s => s.status === 'online').length;

  return (
    <div className="fade-in">
      {/* Canlı Bağlantı Durumu */}
      <div className="panel">
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <div className="panel-dot" style={{ background: onlineCount === services.length ? '#00e5a0' : '#ffb020' }} />
            <div className="panel-title">Sistem Bağlantı Durumu</div>
            <div className="panel-subtitle">
              {lastChecked ? `Son kontrol: ${lastChecked}` : 'Kontrol ediliyor...'}
              {health && ` · ${onlineCount}/${services.length} servis aktif`}
            </div>
          </div>
          <button
            className="btn btn-sm"
            onClick={runHealthCheck}
            disabled={checking}
            style={{ border: '1px solid var(--border)', color: 'var(--text2)', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            {checking ? <span className="spinner" /> : '🔄'} Yenile
          </button>
        </div>
        <div className="panel-body">
          {checking && !health ? (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 20 }}>
              <span className="spinner" />
              <span>API sunucuları kontrol ediliyor...</span>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(250px, 1fr))', gap: 12 }}>
              {services.map((svc, i) => (
                <div key={i} style={{
                  padding: 16, borderRadius: 'var(--radius)',
                  background: svc.status === 'online' ? 'rgba(0,229,160,0.04)' : 'rgba(255,77,106,0.04)',
                  border: `1px solid ${svc.status === 'online' ? 'rgba(0,229,160,0.15)' : 'rgba(255,77,106,0.15)'}`,
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                    <span style={{ fontSize: 20 }}>{svc.icon}</span>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{svc.name}</div>
                    </div>
                    <StatusDot status={svc.status} />
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <StatusLabel status={svc.status} />
                    <span style={{ fontSize: 10, color: 'var(--text3)' }}>{svc.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Sistem Bilgileri */}
      <div className="panel">
        <div className="panel-header">
          <div className="panel-dot" style={{ background: '#8b5cf6' }} />
          <div className="panel-title">Sistem Bilgileri</div>
        </div>
        <div className="panel-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
            {[
              { label: 'Platform', value: 'GenomLab v1.0', icon: '🧬' },
              { label: 'Referans Genom', value: 'GRCh38 / hg38', icon: '📊' },
              { label: 'Hizalama Motorları', value: 'SW, NW, BWA-MEM, BLAST', icon: '⚙️' },
              { label: 'ML Model', value: 'RF + XGBoost Ensemble', icon: '🤖' },
              { label: 'Risk Metrikleri', value: 'CADD, REVEL, SIFT, PolyPhen-2', icon: '📈' },
              { label: 'Raporlama', value: 'HL7 FHIR R4', icon: '📋' },
            ].map((item, i) => (
              <div key={i} style={{ padding: 12, background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                <div style={{ fontSize: 10, color: 'var(--text3)', marginBottom: 4 }}>{item.icon} {item.label}</div>
                <div style={{ fontSize: 13, fontWeight: 600 }}>{item.value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
