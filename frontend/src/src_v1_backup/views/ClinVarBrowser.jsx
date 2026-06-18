import { useState, useEffect } from 'react';
import { getClinVarDB } from '../api';

export default function ClinVarBrowser() {
  const [db, setDb] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState(null);

  useEffect(() => {
    getClinVarDB()
      .then(d => { setDb(d.database || []); setLoading(false); })
      .catch(() => setLoading(false));
  }, []);

  const filtered = db.filter(v =>
    !filter || v.gene.toLowerCase().includes(filter.toLowerCase()) ||
    v.disease.toLowerCase().includes(filter.toLowerCase()) ||
    v.rsid.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <>
      <div className="panel">
        <div className="panel-header">
          <div className="panel-dot" style={{ background: '#ffb020' }} />
          <div className="panel-title">ClinVar Varyant Veritabanı</div>
          <div className="panel-subtitle">{db.length} kayıt</div>
        </div>
        <div className="panel-body">
          <div className="field">
            <input className="field-input" value={filter} onChange={e => setFilter(e.target.value)}
              placeholder="Gen, hastalık veya rsID ile ara..." style={{ letterSpacing: 0 }} />
          </div>
          {loading ? (
            <div className="empty"><span className="spinner" /> Yükleniyor...</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Gen</th><th>rsID</th><th>Chr</th><th>Ref/Alt</th>
                    <th>Sınıf</th><th>Hastalık</th><th>CADD</th><th>REVEL</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((v, i) => (
                    <tr key={i} style={{ cursor: 'pointer' }} onClick={() => setSelected(selected === i ? null : i)}>
                      <td style={{ fontFamily: 'var(--mono)', color: '#00e5a0', fontSize: 12 }}>{v.gene}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text3)' }}>{v.rsid}</td>
                      <td style={{ fontSize: 11 }}>{v.chromosome}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{v.ref}→{v.alt}</td>
                      <td>
                        <span className={`cv-significance ${v.clinical_significance.includes('Pathogenic') ? 'cv-pathogenic' : 'cv-risk'}`}>
                          {v.clinical_significance}
                        </span>
                      </td>
                      <td style={{ fontSize: 11, maxWidth: 200 }}>{v.disease_turkish}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{v.cadd_score}</td>
                      <td style={{ fontFamily: 'var(--mono)', fontSize: 11 }}>{v.revel_score}</td>
                      <td style={{ fontSize: 11, color: 'var(--text3)' }}>{selected === i ? '▾' : '▸'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {selected !== null && filtered[selected] && (
        <div className="panel fade-in">
          <div className="panel-header">
            <div className="panel-dot" style={{ background: '#8b5cf6' }} />
            <div className="panel-title">{filtered[selected].gene} — Detay</div>
          </div>
          <div className="panel-body">
            <VariantDetail v={filtered[selected]} />
          </div>
        </div>
      )}
    </>
  );
}

function VariantDetail({ v }) {
  const scores = [
    { label: 'CADD', value: v.cadd_score, max: 40, color: '#3b9eff' },
    { label: 'REVEL', value: v.revel_score, max: 1, color: '#8b5cf6' },
    { label: 'SIFT', value: v.sift_score, max: 1, color: v.sift_score <= 0.05 ? '#ff4d6a' : '#00e5a0', note: v.sift_prediction },
    { label: 'PolyPhen', value: v.polyphen_score, max: 1, color: '#ffb020', note: v.polyphen_prediction },
  ];
  return (
    <div className="grid-2">
      <div>
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 4 }}>Hastalık</div>
          <div style={{ fontSize: 14, fontWeight: 600 }}>{v.disease_turkish}</div>
          <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>{v.disease}</div>
        </div>
        <div className="grid-2" style={{ gap: 8 }}>
          {[
            { label: 'Kromozom', value: v.chromosome },
            { label: 'Pozisyon', value: v.position?.toLocaleString() },
            { label: 'OMIM', value: v.omim_id },
            { label: 'Frekans', value: v.frequency },
            { label: 'Review', value: v.review_status },
            { label: 'Sınıf', value: v.clinical_significance },
          ].map((item, i) => (
            <div key={i} style={{ padding: '6px 0', borderBottom: '1px solid var(--border)' }}>
              <div style={{ fontSize: 9, color: 'var(--text3)', fontFamily: 'var(--mono)', letterSpacing: 1 }}>{item.label}</div>
              <div style={{ fontSize: 12, marginTop: 2 }}>{item.value}</div>
            </div>
          ))}
        </div>
      </div>
      <div>
        <div style={{ fontSize: 11, color: 'var(--text3)', marginBottom: 10 }}>Patoloji Skorları</div>
        {scores.map((s, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 4 }}>
              <span style={{ fontFamily: 'var(--mono)' }}>{s.label}</span>
              <span style={{ color: s.color, fontFamily: 'var(--mono)' }}>{s.value}{s.note ? ` (${s.note})` : ''}</span>
            </div>
            <div style={{ height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
              <div style={{ height: '100%', width: `${(s.value / s.max) * 100}%`, background: s.color, borderRadius: 3, transition: 'width .5s ease' }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
