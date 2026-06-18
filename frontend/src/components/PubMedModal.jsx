import { useState, useEffect } from 'react';
import { getPubMedArticles } from '../api';

export default function PubMedModal({ query, onClose }) {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!query) return;
    setLoading(true);
    setError(null);
    getPubMedArticles(query)
      .then(res => {
        setArticles(res.articles || []);
      })
      .catch(err => {
        setError('Makaleler yüklenirken hata oluştu veya bağlantı kurulamadı.');
        console.error(err);
      })
      .finally(() => setLoading(false));
  }, [query]);

  if (!query) return null;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.8)', zIndex: 1000,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      backdropFilter: 'blur(4px)'
    }}>
      <div className="panel" style={{ width: '90%', maxWidth: 700, maxHeight: '85vh', overflowY: 'auto', position: 'relative' }}>
        <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div className="panel-dot" style={{ background: '#3b9eff' }} />
            <div className="panel-title">PubMed Literatür Taraması</div>
            <div className="panel-subtitle">{query} için bilimsel makaleler</div>
          </div>
          <button onClick={onClose} style={{ 
            background: 'var(--border)', border: 'none', color: 'white', 
            width: 32, height: 32, borderRadius: '50%', cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 20
          }}>×</button>
        </div>
        
        <div className="panel-body">
          {loading ? (
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', padding: 20 }}>
              <span className="spinner" /> 
              <span>NCBI PubMed veritabanı sorgulanıyor... Lütfen bekleyin.</span>
            </div>
          ) : error ? (
            <div style={{ color: '#ff4d6a', padding: 20 }}>{error}</div>
          ) : articles.length === 0 ? (
            <div style={{ color: 'var(--text3)', padding: 20 }}>Bu varyant veya gen için güncel makale bulunamadı.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {articles.map(article => (
                <div key={article.pmid} style={{ padding: 16, background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <a href={article.url} target="_blank" rel="noreferrer" style={{ color: '#3b9eff', textDecoration: 'none', fontWeight: 600, fontSize: 16, display: 'block', marginBottom: 8 }}>
                    {article.title}
                  </a>
                  <div style={{ fontSize: 13, color: 'var(--text2)', marginBottom: 8 }}>
                    <strong>Yazarlar:</strong> {article.authors.join(', ')} et al.
                  </div>
                  <div style={{ display: 'flex', gap: 16, fontSize: 12, color: 'var(--text3)' }}>
                    <span>📚 {article.journal}</span>
                    <span>📅 {article.pub_date}</span>
                    <span>🔗 PMID: {article.pmid}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
