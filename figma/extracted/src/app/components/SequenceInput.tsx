import { useState } from "react";
import { ChevronDown, Zap, AlignCenter, Upload, Wand2, FlaskConical, Dna } from "lucide-react";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

const scenarios = [
  { id: "hbb", name: "HBB Orak Hücre", gene: "HBB", rsid: "rs334", desc: "Beta-globin mutasyon analizi", color: "#ff4d6a" },
  { id: "brca1", name: "BRCA1 Kanser", gene: "BRCA1", rsid: "rs80357914", desc: "Meme kanseri risk analizi", color: "#ffb020" },
  { id: "cftr", name: "CFTR Kistik Fibrozis", gene: "CFTR", rsid: "rs113993960", desc: "Kistik fibrozis taraması", color: "#8b5cf6" },
  { id: "tp53", name: "TP53 Tümör Baskılayıcı", gene: "TP53", rsid: "rs28934578", desc: "Tümör baskılayıcı gen", color: "#3b9eff" },
];

const piplineSteps = [
  { num: "01", label: "Hizalama (Alignment)" },
  { num: "02", label: "Varyant Tespiti" },
  { num: "03", label: "ClinVar Eşleştirme" },
  { num: "04", label: "ML Risk Tahmini" },
  { num: "05", label: "Rapor Oluşturma" },
];

interface SequenceInputProps {
  onStartPipeline: () => void;
}

export function SequenceInput({ onStartPipeline }: SequenceInputProps) {
  const [tab, setTab] = useState<"text" | "file" | "auto">("text");
  const [algorithm, setAlgorithm] = useState("smith-waterman");
  const [match, setMatch] = useState("2");
  const [mismatch, setMismatch] = useState("-1");
  const [gap, setGap] = useState("-2");
  const [realData, setRealData] = useState(false);
  const [querySeq, setQuerySeq] = useState("ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGG");
  const [refSeq, setRefSeq] = useState("ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGG");
  const [selectedScenario, setSelectedScenario] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [loading, setLoading] = useState(false);

  const handleStartPipeline = () => {
    setLoading(true);
    setProgress(0);
    let p = 0;
    const iv = setInterval(() => {
      p += Math.random() * 12 + 4;
      if (p >= 100) {
        p = 100;
        clearInterval(iv);
        setTimeout(() => {
          setLoading(false);
          onStartPipeline();
        }, 400);
      }
      setProgress(Math.min(100, Math.round(p)));
    }, 200);
  };

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 380px", gap: 20, height: "100%", overflow: "auto", padding: 24 }}>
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
                onClick={() => setTab(t.id as "text" | "file" | "auto")}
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
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>SORGU DİZİSİ</label>
                <textarea
                  value={querySeq}
                  onChange={e => setQuerySeq(e.target.value)}
                  rows={4}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12, padding: "10px 12px", resize: "vertical", outline: "none",
                    lineHeight: 1.6, letterSpacing: 0.5,
                  }}
                />
              </div>
              <div>
                <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>REFERANS DİZİSİ</label>
                <textarea
                  value={refSeq}
                  onChange={e => setRefSeq(e.target.value)}
                  rows={4}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                    borderRadius: 8, color: "#3b9eff", fontFamily: "'JetBrains Mono', monospace",
                    fontSize: 12, padding: "10px 12px", resize: "vertical", outline: "none",
                    lineHeight: 1.6, letterSpacing: 0.5,
                  }}
                />
              </div>
            </div>
          )}

          {tab === "file" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {[
                { label: "HASTA DNA (FASTQ)", accept: ".fastq,.fq,.gz", color: "#00e5a0" },
                { label: "REFERANS GENOM (FASTA)", accept: ".fasta,.fa,.gz", color: "#3b9eff" },
              ].map((f) => (
                <div key={f.label} style={{
                  border: `2px dashed ${f.color}30`, borderRadius: 10, padding: "24px",
                  display: "flex", flexDirection: "column", alignItems: "center", gap: 8,
                  cursor: "pointer", transition: "all 0.2s",
                }}>
                  <Upload size={24} color={f.color} />
                  <span style={{ color: f.color, fontSize: 12, fontWeight: 600 }}>{f.label}</span>
                  <span style={{ color: "#94a3b8", fontSize: 11 }}>Dosyayı buraya sürükleyin veya tıklayın</span>
                  <span style={{ color: "#94a3b8", fontSize: 10 }}>{f.accept}</span>
                </div>
              ))}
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
              <div style={{
                border: "2px dashed rgba(139,92,246,0.3)", borderRadius: 10, padding: "32px",
                display: "flex", flexDirection: "column", alignItems: "center", gap: 8, cursor: "pointer",
              }}>
                <Upload size={28} color="#8b5cf6" />
                <span style={{ color: "#8b5cf6", fontSize: 12, fontWeight: 600 }}>HASTA DNA (FASTQ)</span>
                <span style={{ color: "#94a3b8", fontSize: 11 }}>Dosyayı buraya sürükleyin</span>
              </div>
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
                <option value="smith-waterman">Smith-Waterman (Lokal)</option>
                <option value="needleman-wunsch">Needleman-Wunsch (Global)</option>
              </select>
              <ChevronDown size={14} color="#94a3b8" style={{ position: "absolute", right: 12, top: "50%", transform: "translateY(-50%)", pointerEvents: "none" }} />
            </div>
          </div>

          {/* Score params */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 14 }}>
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
                  onChange={e => p.setter(e.target.value)}
                  style={{
                    width: "100%", background: "rgba(0,0,0,0.4)", border: `1px solid ${p.color}30`,
                    borderRadius: 6, color: p.color, fontSize: 14, padding: "8px", outline: "none",
                    fontFamily: "'JetBrains Mono', monospace", textAlign: "center", fontWeight: 600,
                  }}
                />
              </div>
            ))}
          </div>

          {/* Real data mode */}
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "10px 12px", background: "rgba(0,0,0,0.3)", borderRadius: 8, marginBottom: 16,
          }}>
            <div>
              <div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>Gerçek Veri Modu</div>
              <div style={{ color: "#94a3b8", fontSize: 11 }}>NCBI ve ClinVar entegrasyonu</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {realData && (
                <div style={{ display: "flex", gap: 6 }}>
                  <span style={{ fontSize: 10, color: "#00e5a0", background: "rgba(0,229,160,0.1)", padding: "2px 6px", borderRadius: 4 }}>NCBI</span>
                  <span style={{ fontSize: 10, color: "#3b9eff", background: "rgba(59,158,255,0.1)", padding: "2px 6px", borderRadius: 4 }}>ClinVar</span>
                </div>
              )}
              <button
                onClick={() => setRealData(!realData)}
                style={{
                  width: 44, height: 24, borderRadius: 12, border: "none", cursor: "pointer",
                  background: realData ? "#00e5a0" : "rgba(255,255,255,0.15)",
                  position: "relative", transition: "all 0.3s",
                }}
              >
                <span style={{
                  position: "absolute", top: 3, left: realData ? 22 : 3,
                  width: 18, height: 18, borderRadius: "50%", background: "#fff",
                  transition: "left 0.3s", display: "block",
                }} />
              </button>
            </div>
          </div>

          {/* Action Buttons */}
          <div style={{ display: "flex", gap: 10 }}>
            <button style={{
              flex: 1, padding: "11px", borderRadius: 8, border: "1px solid rgba(255,255,255,0.15)",
              background: "transparent", color: "#94a3b8", fontSize: 13, cursor: "pointer",
              fontWeight: 500, display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}>
              <AlignCenter size={15} />
              Sadece Hizalama
            </button>
            <button
              onClick={handleStartPipeline}
              disabled={loading}
              style={{
                flex: 1.5, padding: "11px", borderRadius: 8, border: "none", cursor: "pointer",
                background: loading ? "rgba(0,229,160,0.3)" : "linear-gradient(135deg, #00e5a0, #3b9eff)",
                color: "#050810", fontSize: 13, fontWeight: 700,
                display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
                boxShadow: loading ? "none" : "0 0 20px rgba(0,229,160,0.35)",
                transition: "all 0.3s",
              }}
            >
              <Zap size={15} />
              {loading ? `Pipeline... ${progress}%` : "⚡ Tam Pipeline Başlat"}
            </button>
          </div>

          {/* Progress bar */}
          {loading && (
            <div style={{ marginTop: 12, height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2, overflow: "hidden" }}>
              <div style={{
                width: `${progress}%`, height: "100%",
                background: "linear-gradient(90deg, #00e5a0, #3b9eff)",
                borderRadius: 2, transition: "width 0.3s",
                boxShadow: "0 0 10px rgba(0,229,160,0.6)",
              }} />
            </div>
          )}
        </div>
      </div>

      {/* Right Column */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {/* Scenarios */}
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
            <span style={{ fontSize: 15 }}>🧬</span>
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>Ön Tanımlı Senaryolar</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {scenarios.map((s) => (
              <button
                key={s.id}
                onClick={() => setSelectedScenario(selectedScenario === s.id ? null : s.id)}
                style={{
                  width: "100%", padding: "12px 14px", borderRadius: 8, border: `1px solid ${selectedScenario === s.id ? s.color + "50" : "rgba(255,255,255,0.06)"}`,
                  background: selectedScenario === s.id ? `${s.color}10` : "rgba(0,0,0,0.25)",
                  cursor: "pointer", textAlign: "left", transition: "all 0.2s",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                  <span style={{ color: "#fff", fontSize: 13, fontWeight: 600 }}>{s.name}</span>
                  <span style={{
                    background: `${s.color}20`, color: s.color, fontSize: 10, padding: "2px 6px",
                    borderRadius: 4, fontFamily: "'JetBrains Mono', monospace",
                  }}>{s.rsid}</span>
                </div>
                <div style={{ color: "#94a3b8", fontSize: 11 }}>{s.desc}</div>
                <div style={{
                  display: "inline-block", marginTop: 6, background: `${s.color}15`, color: s.color,
                  fontSize: 10, padding: "2px 6px", borderRadius: 4, fontWeight: 600,
                }}>{s.gene}</div>
              </button>
            ))}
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
