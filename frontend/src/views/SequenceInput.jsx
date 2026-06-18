import { useState, useEffect } from "react";
import { ChevronDown, Zap, AlignCenter, Upload, Wand2, FlaskConical, Dna } from "lucide-react";
import { getSampleSequences, runFullPipeline, alignNeedlemanWunsch, alignSmithWaterman, uploadFullPipeline, uploadAlignmentOnly, getJobStatus, autoDetectPipeline } from '../api';
import FileUpload from '../components/FileUpload';

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

const piplineSteps = [
  { num: "01", label: "Hizalama (Alignment)" },
  { num: "02", label: "Varyant Tespiti" },
  { num: "03", label: "ClinVar Eşleştirme" },
  { num: "04", label: "ML Risk Tahmini" },
  { num: "05", label: "Rapor Oluşturma" },
];

export default function SequenceInput({ onComplete }) {
  const [tab, setTab] = useState("text"); // text, file, auto
  const [algorithm, setAlgorithm] = useState("smith_waterman");
  const [match, setMatch] = useState(2);
  const [mismatch, setMismatch] = useState(-1);
  const [gap, setGap] = useState(-2);
  
  // Real mode is now ALWAYS true under the hood, removed from UI per request
  const realMode = true; 

  const [querySeq, setQuerySeq] = useState("");
  const [refSeq, setRefSeq] = useState("");
  
  const [queryFile, setQueryFile] = useState(null);
  const [refFile, setRefFile] = useState(null);
  const [autoFile, setAutoFile] = useState(null);

  const [scenarios, setScenarios] = useState([]);
  const [selectedScenario, setSelectedScenario] = useState(null);
  const [autoDetectInfo, setAutoDetectInfo] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [jobState, setJobState] = useState({ active: false, progress: 0, message: '' });

  useEffect(() => {
    getSampleSequences()
      .then(d => {
        setScenarios(d.scenarios || []);
        if (d.scenarios?.length) { 
          setQuerySeq(d.scenarios[0].query); 
          setRefSeq(d.scenarios[0].reference); 
          setSelectedScenario(0); 
        }
      })
      .catch(() => { });
  }, []);

  const pickScenario = (s, i) => { 
    setQuerySeq(s.query); 
    setRefSeq(s.reference); 
    setSelectedScenario(i); 
    setError(null); 
  };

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
        setTimeout(() => pollJob(jobId), 1000); 
      }
    } catch (e) {
      setError(e.message || 'Job polling hatası');
      setJobState({ active: false, progress: 0, message: '' });
      setLoading(false);
    }
  };

  const handleStartPipeline = async () => {
    if (tab === 'text') {
      if (!querySeq.trim() || !refSeq.trim()) { setError('Her iki dizi de gereklidir'); return; }
    } else if (tab === 'file') {
      if (!queryFile || !refFile) { setError('Her iki dosya da (Sorgu ve Referans) yüklenmelidir'); return; }
    }

    setLoading(true); setError(null);
    setJobState({ active: true, progress: 5, message: 'İş başlatılıyor...' });
    
    try {
      let res;
      if (tab === 'text') {
        res = await runFullPipeline({
          seq1: querySeq.toUpperCase(), seq2: refSeq.toUpperCase(),
          algorithm: algorithm, match, mismatch, gap, real_mode: realMode
        });
      } else if (tab === 'file') {
        const formData = new FormData();
        formData.append('query_file', queryFile);
        formData.append('ref_file', refFile);
        formData.append('algorithm', algorithm);
        formData.append('match', match);
        formData.append('mismatch', mismatch);
        formData.append('gap', gap);
        formData.append('real_mode', realMode);
        res = await uploadFullPipeline(formData);
      }
      
      if (res.job_id) {
        pollJob(res.job_id);
      } else {
        onComplete(res);
        setLoading(false);
      }
    } catch (e) {
      setError(e?.response?.data?.detail || e.message || 'Bağlantı hatası — backend çalışıyor mu?');
      setLoading(false);
      setJobState({ active: false, progress: 0, message: '' });
    }
  };

  const handleAlignmentOnly = async () => {
    if (tab === 'text') {
      if (!querySeq.trim() || !refSeq.trim()) { setError('Her iki dizi de gereklidir'); return; }
    } else if (tab === 'file') {
      if (!queryFile || !refFile) { setError('Her iki dosya da yüklenmelidir'); return; }
    }
    setLoading(true); setError(null);
    
    try {
      let res;
      if (tab === 'text') {
        const data = { seq1: querySeq.toUpperCase(), seq2: refSeq.toUpperCase(), match, mismatch, gap, real_mode: realMode };
        res = algorithm === 'smith_waterman' ? await alignSmithWaterman(data) : await alignNeedlemanWunsch(data);
      } else {
        const formData = new FormData();
        formData.append('query_file', queryFile);
        formData.append('ref_file', refFile);
        formData.append('algorithm', algorithm);
        formData.append('match', match);
        formData.append('mismatch', mismatch);
        formData.append('gap', gap);
        formData.append('real_mode', realMode);
        res = await uploadAlignmentOnly(formData);
      }
      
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
      formData.append('algorithm', algorithm);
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

  const isActiveJob = loading || jobState.active;

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, height: "100%", overflow: "auto", padding: 24 }} className="fade-in">
      {/* Left Column */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Input Panel */}
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <Dna size={16} color="#00e5a0" />
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>Dizi Girişi</span>
          </div>

          {/* Tabs */}
          <div style={{ display: "flex", gap: 4, marginBottom: 16, background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: 4 }}>
            {[
              { id: "text", label: "📝 Metin" },
              { id: "file", label: "📂 Dosya Yükle" },
              { id: "auto", label: "🔍 Otomatik" },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                style={{
                  flex: 1, padding: "7px 12px", borderRadius: 6, border: "none", cursor: "pointer",
                  background: tab === t.id ? "rgba(59,158,255,0.2)" : "transparent",
                  color: tab === t.id ? "#3b9eff" : "#94a3b8",
                  fontSize: 12, fontWeight: tab === t.id ? 600 : 400,
                  transition: "all 0.2s",
                  borderBottom: tab === t.id ? "2px solid #3b9eff" : "2px solid transparent",
                }}
              >
                {t.label}
              </button>
            ))}
          </div>

          {tab === "text" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>SORGU DİZİSİ (HASTA DNA)</label>
                <textarea
                  value={querySeq}
                  onChange={e => setQuerySeq(e.target.value.toUpperCase().replace(/[^ACGTN]/g, ''))}
                  rows={4}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12, padding: "10px 12px", resize: "vertical", outline: "none",
                    lineHeight: 1.6, letterSpacing: 0.5,
                  }}
                  placeholder="ACGT..."
                />
              </div>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>REFERANS DİZİSİ (GRCh38)</label>
                <textarea
                  value={refSeq}
                  onChange={e => setRefSeq(e.target.value.toUpperCase().replace(/[^ACGTN]/g, ''))}
                  rows={4}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, color: "#3b9eff", fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12, padding: "10px 12px", resize: "vertical", outline: "none",
                    lineHeight: 1.6, letterSpacing: 0.5,
                  }}
                  placeholder="ACGT..."
                />
              </div>
            </div>
          )}

          {tab === "file" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>HASTA DNA (FASTQ/FASTA)</label>
                <div style={{ background: "rgba(0,229,160,0.05)", border: "1px dashed rgba(0,229,160,0.3)", borderRadius: 8, padding: 12 }}>
                  <FileUpload onFileSelect={setQueryFile} />
                </div>
              </div>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>REFERANS GENOM (FASTA)</label>
                <div style={{ background: "rgba(59,158,255,0.05)", border: "1px dashed rgba(59,158,255,0.3)", borderRadius: 8, padding: 12 }}>
                  <FileUpload onFileSelect={setRefFile} />
                </div>
              </div>
            </div>
          )}

          {tab === "auto" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              <div style={{
                background: "rgba(139,92,246,0.1)", border: "1px solid rgba(139,92,246,0.3)",
                borderRadius: 10, padding: "14px 16px",
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
                  <Wand2 size={14} color="#8b5cf6" />
                  <span style={{ color: "#8b5cf6", fontSize: 12, fontWeight: 600 }}>Otomatik Referans Seçimi</span>
                </div>
                <p style={{ color: "#94a3b8", fontSize: 11, lineHeight: 1.6, margin: 0 }}>
                  Sistem, yerleşik referanslarla k-mer benzerlik analizi yaparak en uygun referansı otomatik bulur.
                  Sadece hasta DNA dosyanızı yükleyin.
                </p>
              </div>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>HASTA DNA DOSYASI (FASTA)</label>
                <div style={{ background: "rgba(139,92,246,0.05)", border: "1px dashed rgba(139,92,246,0.3)", borderRadius: 8, padding: 12 }}>
                  <FileUpload onFileSelect={setAutoFile} />
                </div>
              </div>
              
              {autoDetectInfo && (
                <div style={{ marginTop: 12, padding: 12, background: 'rgba(0,229,160,0.06)', borderRadius: 8, border: '1px solid rgba(0,229,160,0.15)' }}>
                  <div style={{ fontSize: 12, color: '#00e5a0', fontWeight: 600 }}>✔ {autoDetectInfo.msg}</div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Parameters Panel */}
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            <FlaskConical size={16} color="#3b9eff" />
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>Hizalama Parametreleri</span>
          </div>

          {/* Algorithm selector */}
          <div style={{ marginBottom: 14 }}>
            <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>ALGORİTMA</label>
            <div style={{ position: "relative" }}>
              <select
                value={algorithm}
                onChange={e => setAlgorithm(e.target.value)}
                style={{
                  width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8, color: "#fff", fontSize: 13, padding: "9px 36px 9px 12px",
                  outline: "none", appearance: "none", cursor: "pointer",
                }}
              >
                <option value="smith_waterman">Smith-Waterman (Lokal)</option>
                <option value="needleman_wunsch">Needleman-Wunsch (Global)</option>
              </select>
              <ChevronDown size={14} color="#94a3b8" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
            </div>
          </div>

          {/* Score params */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 20 }}>
            {[
              { label: "MATCH", value: match, setter: setMatch, color: "#00e5a0" },
              { label: "MISMATCH", value: mismatch, setter: setMismatch, color: "#ff4d6a" },
              { label: "GAP PENALTİ", value: gap, setter: setGap, color: "#ffb020" },
            ].map((p) => (
              <div key={p.label}>
                <label style={{ color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 4 }}>{p.label}</label>
                <input
                  type="number"
                  value={p.value}
                  onChange={e => p.setter(+e.target.value)}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: `1px solid ${p.color}30`,
                    borderRadius: 6, color: p.color, fontSize: 14, padding: "8px", outline: "none",
                    fontFamily: "'JetBrains Mono', monospace", textAlign: "center", fontWeight: 600,
                  }}
                />
              </div>
            ))}
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            {tab !== 'auto' && (
              <button 
                onClick={handleAlignmentOnly}
                disabled={isActiveJob}
                style={{
                  flex: 1, padding: "11px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.15)",
                  background: "transparent", color: "#94a3b8", fontSize: 13, cursor: "pointer",
                  fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                }}>
                <AlignCenter size={15} />
                Sadece Hizalama
              </button>
            )}
            <button
              onClick={tab === 'auto' ? runAutoDetect : handleStartPipeline}
              disabled={isActiveJob}
              style={{
                flex: tab === 'auto' ? 1 : 1.5, padding: "11px", borderRadius: 8, border: "none", cursor: isActiveJob ? "default" : "pointer",
                background: isActiveJob ? "rgba(0,229,160,0.3)" : "linear-gradient(135deg, #00e5a0, #3b9eff)",
                color: "#050810", fontSize: 13, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                boxShadow: isActiveJob ? "none" : "0 0 20px rgba(0,229,160,0.35)",
                transition: "all 0.3s",
              }}
            >
              {tab === 'auto' ? <Wand2 size={15}/> : <Zap size={15} />}
              {isActiveJob ? `Çalışıyor...` : tab === 'auto' ? "Otomatik Tespit & Pipeline" : "⚡ Tam Pipeline Başlat"}
            </button>
          </div>

          {/* Error Message */}
          {error && <div style={{ marginTop: 12, fontSize: 11, color: '#ff4d6a', fontFamily: 'var(--mono)' }}>⚠ {error}</div>}

          {/* Job Progress bar */}
          {jobState.active && (
            <div style={{ marginTop: 16, background: "rgba(0,0,0,0.4)", padding: 12, borderRadius: 8, border: "1px solid rgba(255,255,255,0.05)" }}>
               <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
                 <span style={{ color: '#00e5a0', fontWeight: 600 }}>{jobState.message}</span>
                 <span style={{ color: 'var(--text2)' }}>%{jobState.progress}</span>
               </div>
               <div style={{ height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2, overflow: "hidden" }}>
                <div style={{
                  width: `${jobState.progress}%`, height: "100%",
                  background: "linear-gradient(90deg, #00e5a0, #3b9eff)",
                  borderRadius: 2, transition: "width 0.4s",
                  boxShadow: "0 0 10px rgba(0,229,160,0.6)",
                }} />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Right Column */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Scenarios */}
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 15 }}>🧬</span>
              <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>Klinik Senaryolar</span>
            </div>
            <span style={{ fontSize: 11, color: "#94a3b8" }}>{scenarios.length} senaryo</span>
          </div>
          
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {scenarios.map((s, i) => {
              // Extract colors from original data or assign dynamic ones
              const color = i % 3 === 0 ? "#ff4d6a" : i % 3 === 1 ? "#ffb020" : "#3b9eff"; 
              const isSelected = selectedScenario === i;
              
              return (
                <button
                  key={i}
                  onClick={() => pickScenario(s, i)}
                  style={{
                    width: "100%", padding: "12px 14px", borderRadius: 8, border: `1px solid ${isSelected ? color + "50" : "rgba(255,255,255,0.06)"}`,
                    background: isSelected ? `${color}10` : "rgba(0,0,0,0.25)",
                    cursor: "pointer", textAlign: "left", transition: "all 0.2s",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                    <span style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>{s.name}</span>
                  </div>
                  <div style={{ color: "#94a3b8", fontSize: 11 }}>{s.description}</div>
                  <div style={{
                    display: "inline-block", marginTop: 6, background: `${color}15`, color: color,
                    fontSize: 10, padding: "2px 6px", borderRadius: 4, fontWeight: 600,
                  }}>{s.name.split(' ')[0]}</div>
                </button>
              )
            })}
            
            {scenarios.length === 0 && (
               <div style={{ color: "#94a3b8", fontSize: 12, fontStyle: "italic", textAlign: "center", padding: 20 }}>
                 Senaryolar yükleniyor...
               </div>
            )}
          </div>
        </div>

        {/* Pipeline Steps */}
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 15 }}>📋</span>
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>Pipeline Adımları</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {piplineSteps.map((step, i) => (
              <div key={step.num} style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{
                  color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 11, fontWeight: 700, minWidth: 20,
                }}>{step.num}</span>
                <div style={{ flex: 1, height: 1, background: "rgba(255,255,255,0.06)" }} />
                <span style={{ color: i === 0 ? "#fff" : "#94a3b8", fontSize: 12, fontWeight: i === 0 ? 500 : 400 }}>
                  {step.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
