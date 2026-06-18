import { useState, useEffect } from 'react';
import { getSampleSequences, runFullPipeline, alignNeedlemanWunsch, alignSmithWaterman, uploadFullPipeline, uploadAlignmentOnly, getJobStatus, autoDetectPipeline } from '../api';
import FileUpload from '../components/FileUpload';

export default function SequenceInput({ onComplete }) {
  const [seq1, setSeq1] = useState('');
  const [seq2, setSeq2] = useState('');
  const [algo, setAlgo] = useState('smith_waterman');
  const [match, setMatch] = useState(2);
  const [mismatch, setMismatch] = useState(-1);
  const [gap, setGap] = useState(-2);
  const [scenarios, setScenarios] = useState([]);
  const [selScenario, setSelScenario] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [realMode] = useState(true); // Her zaman gerçek veri modu
  const [inputType, setInputType] = useState('text'); // 'text', 'file', or 'auto'
  const [queryFile, setQueryFile] = useState(null);
  const [refFile, setRefFile] = useState(null);
  const [autoFile, setAutoFile] = useState(null);
  const [autoDetectInfo, setAutoDetectInfo] = useState(null);
  
  const [jobState, setJobState] = useState({ active: false, progress: 0, message: '' });

  useEffect(() => {
    getSampleSequences()
      .then(d => {
        setScenarios(d.scenarios || []);
        if (d.scenarios?.length) { setSeq1(d.scenarios[0].query); setSeq2(d.scenarios[0].reference); setSelScenario(0); }
      })
      .catch(() => {});
  }, []);

  const pick = (s, i) => { setSeq1(s.query); setSeq2(s.reference); setSelScenario(i); setError(null); };

  const pollJob = async (jobId) => {
    try {
      const status = await getJobStatus(jobId);
      setJobState({ active: true, progress: status.progress, message: status.message });
      
      if (status.status === 'completed') {
        setJobState({ active: false, progress: 0, message: '' });
        setLoading(false);
        onComplete(status.result);
      } else if (status.status === 'failed') {
        throw new Error(status.error || 'İşlem sırasında hata oluştu.');
      } else {
        setTimeout(() => pollJob(jobId), 1000); // Saniyede 1 kez poll
      }
    } catch (e) {
      setError(e.message || 'Job polling hatası');
      setJobState({ active: false, progress: 0, message: '' });
      setLoading(false);
    }
  };

  const runPipeline = async () => {
    if (inputType === 'text') {
      if (!seq1.trim() || !seq2.trim()) { setError('Her iki dizi de gereklidir'); return; }
    } else {
      if (!queryFile || !refFile) { setError('Her iki dosya da (Sorgu ve Referans) yüklenmelidir'); return; }
    }
    
    setLoading(true); setError(null);
    setJobState({ active: true, progress: 5, message: 'İş başlatılıyor...' });
    try {
      let res;
      if (inputType === 'text') {
        res = await runFullPipeline({
          seq1: seq1.toUpperCase(), seq2: seq2.toUpperCase(),
          algorithm: algo, match, mismatch, gap, real_mode: realMode
        });
      } else {
        const formData = new FormData();
        formData.append('query_file', queryFile);
        formData.append('ref_file', refFile);
        formData.append('algorithm', algo);
        formData.append('match', match);
        formData.append('mismatch', mismatch);
        formData.append('gap', gap);
        formData.append('real_mode', realMode);
        res = await uploadFullPipeline(formData);
      }
      // Artık API direkt sonucu dönmüyor, job_id dönüyor
      if (res.job_id) {
        pollJob(res.job_id);
      } else {
        // Fallback in case backend wasn't fully restarted
        onComplete(res);
        setLoading(false);
      }
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Bağlantı hatası — backend çalışıyor mu?');
      setLoading(false);
      setJobState({ active: false, progress: 0, message: '' });
    }
  };

  const runAlignmentOnly = async () => {
    if (inputType === 'text') {
      if (!seq1.trim() || !seq2.trim()) { setError('Her iki dizi de gereklidir'); return; }
    } else {
      if (!queryFile || !refFile) { setError('Her iki dosya da (Sorgu ve Referans) yüklenmelidir'); return; }
    }
    setLoading(true); setError(null);
    try {
      let res;
      if (inputType === 'text') {
        const data = { seq1: seq1.toUpperCase(), seq2: seq2.toUpperCase(), match, mismatch, gap, real_mode: realMode };
        res = algo === 'smith_waterman' ? await alignSmithWaterman(data) : await alignNeedlemanWunsch(data);
      } else {
        const formData = new FormData();
        formData.append('query_file', queryFile);
        formData.append('ref_file', refFile);
        formData.append('algorithm', algo);
        formData.append('match', match);
        formData.append('mismatch', mismatch);
        formData.append('gap', gap);
        formData.append('real_mode', realMode);
        res = await uploadAlignmentOnly(formData);
      }
      
      // Simulate pipeline response structure for PipelineView to render alignment/matrix tabs
      onComplete({
        alignment: res,
        execution_time_ms: res.execution_time_ms,
        variant_analysis: { clinvar_results: [], disease_prediction: { diseases: [], disease_count: 0, overall_risk: "LOW" } }
      });
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Bağlantı hatası');
    }
    setLoading(false);
  };

  const runAutoDetect = async () => {
    if (!autoFile) { setError('Hasta DNA dosyası yüklenmelidir'); return; }
    setLoading(true); setError(null); setAutoDetectInfo(null);
    setJobState({ active: true, progress: 5, message: 'Gen otomatik tespit ediliyor...' });
    try {
      const formData = new FormData();
      formData.append('patient_file', autoFile);
      formData.append('algorithm', algo);
      formData.append('match', match);
      formData.append('mismatch', mismatch);
      formData.append('gap', gap);
      const res = await autoDetectPipeline(formData);
      setAutoDetectInfo({ gene: res.auto_detected_gene, score: res.similarity_score, msg: res.message });
      if (res.job_id) {
        pollJob(res.job_id);
      }
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Otomatik tespit başarısız');
      setLoading(false);
      setJobState({ active: false, progress: 0, message: '' });
    }
  };

  return (
    <>
      <div className="grid-2" style={{ gap: 20 }}>
        {/* Left: Sequence Input */}
        <div>
          <div className="panel">
            <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div className="panel-dot" style={{ background: '#00e5a0' }} />
                <div className="panel-title">DNA Dizi Girişi</div>
              </div>
              <div style={{ display: 'flex', background: 'var(--bg)', borderRadius: 'var(--radius)', overflow: 'hidden', border: '1px solid var(--border)' }}>
                {['text', 'file', 'auto'].map(t => (
                  <button key={t}
                    onClick={() => setInputType(t)}
                    style={{ background: inputType === t ? 'var(--bg2)' : 'transparent', border: 'none', color: inputType === t ? 'var(--text)' : 'var(--text3)', padding: '4px 12px', fontSize: 11, cursor: 'pointer' }}
                  >{t === 'text' ? 'Metin' : t === 'file' ? 'Dosya Yükle' : '🔍 Otomatik'}</button>
                ))}
              </div>
            </div>
            <div className="panel-body">
              {inputType === 'text' ? (
                <>
                  <div className="field">
                    <div className="field-label">Sorgu Dizisi — Hasta DNA</div>
                    <textarea className="field-input" rows={3} value={seq1}
                      onChange={e => setSeq1(e.target.value.toUpperCase().replace(/[^ACGTN]/g, ''))}
                      placeholder="ACGTACGTACGT..." style={{ resize: 'vertical', letterSpacing: 2 }} />
                  </div>
                  <div className="field">
                    <div className="field-label">Referans Dizisi — GRCh38</div>
                    <textarea className="field-input" rows={3} value={seq2}
                      onChange={e => setSeq2(e.target.value.toUpperCase().replace(/[^ACGTN]/g, ''))}
                      placeholder="ACGTACGTACGT..." style={{ resize: 'vertical', letterSpacing: 2 }} />
                  </div>
                </>
              ) : inputType === 'file' ? (
                <>
                  <div className="field">
                    <div className="field-label">Hasta DNA (FASTQ / FASTA)</div>
                    <FileUpload onFileSelect={setQueryFile} />
                  </div>
                  <div className="field" style={{ marginTop: 24 }}>
                    <div className="field-label">Referans Genom (FASTA)</div>
                    <FileUpload onFileSelect={setRefFile} />
                  </div>
                </>
              ) : (
                <>
                  <div style={{ padding: 12, marginBottom: 12, background: 'rgba(59,158,255,0.06)', borderRadius: 'var(--radius)', border: '1px solid rgba(59,158,255,0.15)' }}>
                    <div style={{ fontSize: 12, color: '#3b9eff', fontWeight: 600, marginBottom: 4 }}>🔍 Otomatik Gen Tespiti</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.5 }}>
                      Sadece hasta DNA'sını yükleyin. Sistem, yerleşik referans gen kütüphanesindeki (HBB, BRCA1, vb.) dizilerle k-mer benzerlik analizi yaparak en uygun referansı otomatik bulur.
                    </div>
                  </div>
                  <div className="field">
                    <div className="field-label">Hasta DNA Dosyası (FASTA)</div>
                    <FileUpload onFileSelect={setAutoFile} />
                  </div>
                  {autoDetectInfo && (
                    <div style={{ marginTop: 12, padding: 12, background: 'rgba(0,229,160,0.06)', borderRadius: 'var(--radius)', border: '1px solid rgba(0,229,160,0.15)' }}>
                      <div style={{ fontSize: 12, color: '#00e5a0', fontWeight: 600 }}>✔ {autoDetectInfo.msg}</div>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="panel-dot" style={{ background: '#3b9eff' }} />
              <div className="panel-title">Parametreler</div>
            </div>
            <div className="panel-body">
              <div className="field">
                <div className="field-label">Hizalama Algoritması</div>
                <select className="field-input" value={algo} onChange={e => setAlgo(e.target.value)}>
                  <option value="smith_waterman">Smith-Waterman (Lokal Hizalama)</option>
                  <option value="needleman_wunsch">Needleman-Wunsch (Global Hizalama)</option>
                </select>
              </div>
              <div className="grid-3">
                <div className="field">
                  <div className="field-label">Match</div>
                  <input className="field-input field-input-sm" type="number" value={match} onChange={e => setMatch(+e.target.value)} />
                </div>
                <div className="field">
                  <div className="field-label">Mismatch</div>
                  <input className="field-input field-input-sm" type="number" value={mismatch} onChange={e => setMismatch(+e.target.value)} />
                </div>
                <div className="field">
                  <div className="field-label">Gap Penalty</div>
                  <input className="field-input field-input-sm" type="number" value={gap} onChange={e => setGap(+e.target.value)} />
                </div>
              </div>
              
              <div className="field" style={{ marginTop: 8, padding: 12, background: 'rgba(0,229,160,0.05)', borderRadius: 'var(--radius)', border: '1px solid rgba(0,229,160,0.15)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 16 }}>🌍</span>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 600, color: '#00e5a0' }}>Gerçek Veri Modu Aktif</div>
                    <div style={{ fontSize: 10, color: 'var(--text3)', marginTop: 2 }}>
                      NCBI ClinVar & PubMed API bağlantısı · Biopython C-bindings · Asenkron İş Kuyruğu
                    </div>
                  </div>
                </div>
              </div>
              
              <div style={{ display: 'flex', gap: 12, marginTop: 16 }}>
                {inputType !== 'auto' && (
                  <button className={`btn btn-secondary ${loading ? 'btn-loading' : ''}`} onClick={runAlignmentOnly} disabled={loading} style={{ flex: 1 }}>
                    {loading && !jobState.active ? <span className="spinner" /> : 'Sadece Hizalama'}
                  </button>
                )}
                <button className={`btn btn-primary ${loading ? 'btn-loading' : ''}`} onClick={inputType === 'auto' ? runAutoDetect : runPipeline} disabled={loading} style={{ flex: 2 }}>
                  {loading && !jobState.active ? <><span className="spinner" /> Çalışıyor...</> : inputType === 'auto' ? '🔍 Otomatik Tespit & Pipeline' : '⚡ Tam Pipeline'}
                </button>
              </div>
              
              {/* Asenkron İş İlerleme Çubuğu (Job Progress) */}
              {jobState.active && (
                <div style={{ marginTop: 20, padding: '16px', background: 'var(--bg2)', borderRadius: 'var(--radius)', border: '1px solid var(--border)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
                    <span style={{ color: '#00e5a0', fontWeight: 600 }}>{jobState.message}</span>
                    <span style={{ color: 'var(--text2)' }}>%{jobState.progress}</span>
                  </div>
                  <div style={{ width: '100%', height: 6, background: 'var(--bg)', borderRadius: 3, overflow: 'hidden' }}>
                    <div style={{ 
                      width: `${jobState.progress}%`, 
                      height: '100%', 
                      background: 'linear-gradient(90deg, #00e5a0, #3b9eff)',
                      transition: 'width 0.4s ease-out'
                    }} />
                  </div>
                </div>
              )}
              
              {error && <div style={{ marginTop: 10, fontSize: 11, color: '#ff4d6a', fontFamily: 'var(--mono)' }}>⚠ {error}</div>}
            </div>
          </div>
        </div>

        {/* Right: Scenarios */}
        <div>
          <div className="panel">
            <div className="panel-header">
              <div className="panel-dot" style={{ background: '#8b5cf6' }} />
              <div className="panel-title">Klinik Senaryolar</div>
              <div className="panel-subtitle">{scenarios.length} senaryo</div>
            </div>
            <div className="panel-body">
              <div className="scenario-list">
                {scenarios.map((s, i) => (
                  <div key={i} className={`scenario-btn ${selScenario === i ? 'active' : ''}`} onClick={() => pick(s, i)}>
                    <div className="scenario-btn-name">{s.name}</div>
                    <div className="scenario-btn-desc">{s.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="panel">
            <div className="panel-header">
              <div className="panel-dot" style={{ background: '#22d3ee' }} />
              <div className="panel-title">Pipeline Adımları</div>
            </div>
            <div className="panel-body">
              {['Hizalama', 'Varyant Tespiti', 'VCF Üretimi', 'ClinVar Eşleştirme', 'Risk Tahmini'].map((s, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', borderBottom: i < 4 ? '1px solid var(--border)' : 'none' }}>
                  <span style={{ fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--text3)', width: 20 }}>0{i + 1}</span>
                  <span style={{ fontSize: 12 }}>{s}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
