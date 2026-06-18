import { useState, useEffect, useRef } from "react";
import {
  RadarChart, PolarGrid, PolarAngleAxis, Radar,
  PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, ResponsiveContainer,
} from "recharts";
import { DNA3DCanvas } from "./DNA3DCanvas";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

const alignmentWindows = [
  { pos: "1-30", query: "ATGGTGCACCTGACTCCTGAGG", ref: "ATGGTGCACCTGACTCCTGAGG", mutations: [] },
  { pos: "31-60", query: "AGAAGTCTGCCGTTACTGCCCT", ref: "AGAAGTCTGCCGTTACTGCCCT", mutations: [] },
  { pos: "61-90", query: "GTGGGGCAAGGTGAACGTGGAT", ref: "GTGGGGCAAGGTGAACGTGGaT", mutations: [20] },
  { pos: "91-115", query: "GAAGTTGGTGGTGAGGCCCTGG", ref: "GAAGTTGGTGGTGAGGCCCTaG", mutations: [21] },
];

const variantData = [
  { name: "SNP", value: 67, color: "#00e5a0" },
  { name: "INS", value: 20, color: "#3b9eff" },
  { name: "DEL", value: 13, color: "#ff4d6a" },
];

const geneRiskData = [
  { gene: "HBB", risk: 92, color: "#ff4d6a" },
  { gene: "BRCA1", risk: 78, color: "#ffb020" },
  { gene: "TP53", risk: 65, color: "#8b5cf6" },
  { gene: "CFTR", risk: 42, color: "#3b9eff" },
  { gene: "EGFR", risk: 28, color: "#00e5a0" },
];

const clinvarEntries = [
  { disease: "Orak Hücre Anemisi", gene: "HBB", rsid: "rs334", pathogenicity: "Patojenik", cadd: 24.7, revel: 0.94, sift: 0.0 },
  { disease: "Herediter Meme Kanseri", gene: "BRCA1", rsid: "rs80357914", pathogenicity: "Patojenik", cadd: 31.2, revel: 0.88, sift: 0.01 },
  { disease: "Li-Fraumeni Sendromu", gene: "TP53", rsid: "rs28934578", pathogenicity: "Olası Patojenik", cadd: 19.5, revel: 0.72, sift: 0.05 },
];

function CountUp({ target, suffix = "" }: { target: number; suffix?: string }) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    const step = target / 60;
    let cur = 0;
    const iv = setInterval(() => {
      cur = Math.min(cur + step, target);
      setVal(Math.round(cur * 10) / 10);
      if (cur >= target) clearInterval(iv);
    }, 16);
    return () => clearInterval(iv);
  }, [target]);
  return <>{val}{suffix}</>;
}

function NeuralNet() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = canvas.width, H = canvas.height;
    const layers = [
      { x: 60, nodes: 4, label: "Input" },
      { x: 160, nodes: 6, label: "Hidden 1" },
      { x: 260, nodes: 5, label: "Hidden 2" },
      { x: 360, nodes: 3, label: "Output" },
    ];
    let offset = 0;
    let animId: number;
    function draw() {
      if (!ctx || !canvas) return;
      ctx.clearRect(0, 0, W, H);
      offset = (offset + 0.02) % 1;
      layers.forEach((layer, li) => {
        if (li === layers.length - 1) return;
        const nextLayer = layers[li + 1];
        for (let ni = 0; ni < layer.nodes; ni++) {
          const ny = (H / (layer.nodes + 1)) * (ni + 1);
          for (let nj = 0; nj < nextLayer.nodes; nj++) {
            const nny = (H / (nextLayer.nodes + 1)) * (nj + 1);
            const grad = ctx.createLinearGradient(layer.x, ny, nextLayer.x, nny);
            grad.addColorStop(0, "rgba(139,92,246,0.15)");
            grad.addColorStop(0.5 + Math.sin(offset * Math.PI * 2 + li) * 0.4, "rgba(139,92,246,0.6)");
            grad.addColorStop(1, "rgba(59,158,255,0.15)");
            ctx.beginPath();
            ctx.moveTo(layer.x, ny);
            ctx.lineTo(nextLayer.x, nny);
            ctx.strokeStyle = grad;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      });
      layers.forEach((layer) => {
        for (let ni = 0; ni < layer.nodes; ni++) {
          const ny = (H / (layer.nodes + 1)) * (ni + 1);
          ctx.beginPath();
          ctx.arc(layer.x, ny, 6, 0, Math.PI * 2);
          ctx.fillStyle = "#8b5cf6";
          ctx.shadowBlur = 10;
          ctx.shadowColor = "#8b5cf6";
          ctx.fill();
          ctx.shadowBlur = 0;
        }
        ctx.fillStyle = "#94a3b8";
        ctx.font = "10px Inter";
        ctx.textAlign = "center";
        ctx.fillText(layer.label, layer.x, H - 4);
      });
      animId = requestAnimationFrame(draw);
    }
    draw();
    return () => cancelAnimationFrame(animId);
  }, []);
  return <canvas ref={canvasRef} width={420} height={180} style={{ width: "100%", height: 180 }} />;
}

const TABS = ["Hizalama", "🧬 3D DNA", "📊 Grafikler", "Varyantlar", "ClinVar", "Risk Tahmini"];

export function PipelineView() {
  const [activeTab, setActiveTab] = useState(0);

  const metrics = [
    { label: "Hizalama Skoru", value: 487, suffix: "", color: "#00e5a0" },
    { label: "Kimlik Oranı", value: 98.4, suffix: "%", color: "#3b9eff" },
    { label: "Toplam Varyant", value: 23, suffix: "", color: "#ffb020" },
    { label: "Çalışma Süresi", value: 1247, suffix: "ms", color: "#8b5cf6" },
  ];

  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, overflow: "auto", height: "100%" }}>
      {/* Metrics */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16 }}>
        {metrics.map((m) => (
          <div key={m.label} style={{ ...glass, padding: "18px 20px" }}>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, marginBottom: 8 }}>
              {m.label.toUpperCase()}
            </div>
            <div style={{ color: m.color, fontSize: 28, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", lineHeight: 1 }}>
              <CountUp target={m.value} suffix={m.suffix} />
            </div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div style={{ ...glass, display: "flex", gap: 0, padding: "4px", overflow: "hidden" }}>
        {TABS.map((t, i) => (
          <button
            key={t}
            onClick={() => setActiveTab(i)}
            style={{
              flex: 1, padding: "9px 6px", border: "none", cursor: "pointer", fontSize: 12,
              background: activeTab === i ? "rgba(59,158,255,0.2)" : "transparent",
              color: activeTab === i ? "#fff" : "#94a3b8",
              borderRadius: 8, fontWeight: activeTab === i ? 600 : 400, transition: "all 0.2s",
              borderBottom: activeTab === i ? "2px solid #3b9eff" : "2px solid transparent",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Contents */}
      <div style={{ flex: 1 }}>
        {activeTab === 0 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {alignmentWindows.map((w) => (
              <div key={w.pos} style={{ ...glass, padding: 14 }}>
                <div style={{ color: "#94a3b8", fontSize: 10, fontFamily: "'JetBrains Mono', monospace", marginBottom: 8 }}>
                  POS: {w.pos}
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  <div style={{ display: "flex", gap: 8 }}>
                    <span style={{ color: "#3b9eff", fontSize: 10, minWidth: 40 }}>Query:</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: 1 }}>
                      {w.query.split("").map((c, i) => (
                        <span key={i} style={{ color: w.mutations.includes(i) ? "#ff4d6a" : "#94a3b8" }}>{c}</span>
                      ))}
                    </span>
                  </div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <span style={{ color: "#00e5a0", fontSize: 10, minWidth: 40 }}>Ref: &nbsp;</span>
                    <span style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 12, letterSpacing: 1 }}>
                      {w.ref.split("").map((c, i) => (
                        <span key={i} style={{
                          color: w.mutations.includes(i) ? "#00e5a0" : "#94a3b8",
                          background: w.mutations.includes(i) ? "rgba(0,229,160,0.15)" : "transparent",
                        }}>{c}</span>
                      ))}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 1 && (
          <div style={{ ...glass, height: 500, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <DNA3DCanvas />
          </div>
        )}

        {activeTab === 2 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            <div style={{ ...glass, padding: 20 }}>
              <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Varyant Tip Dağılımı</div>
              <ResponsiveContainer width="100%" height={220}>
                <PieChart>
                  <Pie data={variantData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} dataKey="value">
                    {variantData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: "#0f1423", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }} />
                </PieChart>
              </ResponsiveContainer>
              <div style={{ display: "flex", justifyContent: "center", gap: 16 }}>
                {variantData.map((v) => (
                  <div key={v.name} style={{ display: "flex", alignItems: "center", gap: 5 }}>
                    <div style={{ width: 8, height: 8, borderRadius: 2, background: v.color }} />
                    <span style={{ color: "#94a3b8", fontSize: 11 }}>{v.name} {v.value}%</span>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ ...glass, padding: 20 }}>
              <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 12 }}>Gen Bazlı Risk</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={geneRiskData}>
                  <XAxis dataKey="gene" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip contentStyle={{ background: "#0f1423", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, color: "#fff" }} />
                  <Bar dataKey="risk" radius={[4, 4, 0, 0]}>
                    {geneRiskData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div style={{ ...glass, padding: 20, gridColumn: "1 / -1" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 12 }}>
                <span style={{ fontSize: 14 }}>🤖</span>
                <span style={{ color: "#8b5cf6", fontWeight: 600, fontSize: 13 }}>ML Karar Ağacı (Neural Net)</span>
              </div>
              <NeuralNet />
            </div>
          </div>
        )}

        {activeTab === 3 && (
          <div style={{ ...glass, padding: 20 }}>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 14 }}>Tespit Edilen Varyantlar (23)</div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {["KONUM", "rsID", "REF", "ALT", "TİP", "CADD", "REVEL", "DURUM"].map((h) => (
                      <th key={h} style={{
                        color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 0.8,
                        padding: "8px 12px", textAlign: "left", borderBottom: "1px solid rgba(255,255,255,0.06)",
                      }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {[
                    { pos: "chr11:5246696", rsid: "rs334", ref: "A", alt: "T", type: "SNP", cadd: 24.7, revel: 0.94, status: "Patojenik" },
                    { pos: "chr17:41245466", rsid: "rs80357914", ref: "C", alt: "T", type: "SNP", cadd: 31.2, revel: 0.88, status: "Patojenik" },
                    { pos: "chr17:7578406", rsid: "rs28934578", ref: "G", alt: "A", type: "SNP", cadd: 19.5, revel: 0.72, status: "Olası Pat." },
                    { pos: "chr7:117559590", rsid: "rs113993960", ref: "CTT", alt: "C", type: "DEL", cadd: 33.0, revel: 0.91, status: "Patojenik" },
                    { pos: "chr12:25358180", rsid: "rs121913529", ref: "G", alt: "T", type: "SNP", cadd: 17.8, revel: 0.61, status: "Belirsiz" },
                  ].map((row, i) => (
                    <tr key={i} style={{ background: i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.02)" }}>
                      <td style={{ padding: "10px 12px", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#94a3b8" }}>{row.pos}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "'JetBrains Mono', monospace", fontSize: 11, color: "#3b9eff" }}>{row.rsid}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#94a3b8" }}>{row.ref}</td>
                      <td style={{ padding: "10px 12px", fontFamily: "'JetBrains Mono', monospace", fontSize: 12, color: "#ff4d6a" }}>{row.alt}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{ background: "rgba(59,158,255,0.15)", color: "#3b9eff", fontSize: 10, padding: "2px 7px", borderRadius: 4, fontWeight: 600 }}>{row.type}</span>
                      </td>
                      <td style={{ padding: "10px 12px", color: row.cadd > 25 ? "#ff4d6a" : "#ffb020", fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{row.cadd}</td>
                      <td style={{ padding: "10px 12px", color: row.revel > 0.8 ? "#ff4d6a" : "#ffb020", fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{row.revel}</td>
                      <td style={{ padding: "10px 12px" }}>
                        <span style={{
                          background: row.status === "Patojenik" ? "rgba(255,77,106,0.15)" : row.status === "Olası Pat." ? "rgba(255,176,32,0.15)" : "rgba(148,163,184,0.15)",
                          color: row.status === "Patojenik" ? "#ff4d6a" : row.status === "Olası Pat." ? "#ffb020" : "#94a3b8",
                          fontSize: 10, padding: "2px 7px", borderRadius: 4, fontWeight: 600,
                        }}>{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 4 && (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {clinvarEntries.map((entry, i) => (
              <div key={i} style={{ ...glass, padding: 18 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                  <div>
                    <div style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{entry.disease}</div>
                    <div style={{ display: "flex", gap: 8, marginTop: 4 }}>
                      <span style={{ color: "#00e5a0", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{entry.gene}</span>
                      <span style={{ color: "#94a3b8", fontSize: 11 }}>·</span>
                      <span style={{ color: "#3b9eff", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{entry.rsid}</span>
                    </div>
                  </div>
                  <span style={{
                    background: "rgba(255,77,106,0.15)", color: "#ff4d6a",
                    fontSize: 11, padding: "4px 10px", borderRadius: 6, fontWeight: 600,
                  }}>{entry.pathogenicity}</span>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                  {[
                    { label: "CADD", value: entry.cadd, max: 50, color: "#ff4d6a" },
                    { label: "REVEL", value: entry.revel * 50, max: 50, color: "#ffb020", display: entry.revel },
                    { label: "SIFT", value: (1 - entry.sift) * 50, max: 50, color: "#8b5cf6", display: entry.sift },
                  ].map((score) => (
                    <div key={score.label}>
                      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                        <span style={{ color: "#94a3b8", fontSize: 10, fontWeight: 600 }}>{score.label}</span>
                        <span style={{ color: score.color, fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>
                          {score.display ?? score.value}
                        </span>
                      </div>
                      <div style={{ height: 4, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
                        <div style={{
                          width: `${(score.value / score.max) * 100}%`, height: "100%",
                          background: score.color, borderRadius: 2,
                          boxShadow: `0 0 6px ${score.color}60`,
                        }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 5 && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
            {/* Gauge */}
            <div style={{ ...glass, padding: 24, display: "flex", flexDirection: "column", alignItems: "center" }}>
              <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 16, alignSelf: "flex-start" }}>Genel Risk Skoru</div>
              <div style={{ position: "relative", width: 200, height: 120 }}>
                <svg viewBox="0 0 200 120" width={200} height={120}>
                  <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={14} strokeLinecap="round" />
                  <path d="M 20 100 A 80 80 0 0 1 180 100" fill="none" stroke="url(#riskGrad)" strokeWidth={14} strokeLinecap="round"
                    strokeDasharray={`${0.85 * 251} 251`} />
                  <defs>
                    <linearGradient id="riskGrad" x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor="#00e5a0" />
                      <stop offset="50%" stopColor="#ffb020" />
                      <stop offset="100%" stopColor="#ff4d6a" />
                    </linearGradient>
                  </defs>
                  <text x="100" y="95" textAnchor="middle" fill="#ff4d6a" fontSize="28" fontWeight="700" fontFamily="JetBrains Mono, monospace">85%</text>
                  <text x="100" y="112" textAnchor="middle" fill="#94a3b8" fontSize="10">YÜKSEK RİSK</text>
                </svg>
              </div>
            </div>

            {/* AI Recommendations */}
            <div style={{ ...glass, padding: 20 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 14 }}>
                <span>🤖</span>
                <span style={{ color: "#8b5cf6", fontWeight: 600, fontSize: 13 }}>Klinik Öneriler</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  "HBB varyantı rs334 için hematoloji konsültasyonu önerilir",
                  "Orak hücre krizi önleme protokolü başlatılmalıdır",
                  "BRCA1 mutasyonu için genetik danışmanlık planlanmalı",
                  "6 aylık periyodik kan sayımı takibi",
                  "Aile üyelerine tarama yapılması düşünülmelidir",
                ].map((rec, i) => (
                  <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
                    <span style={{ color: "#8b5cf6", fontSize: 13, lineHeight: 1.4, flexShrink: 0 }}>▸</span>
                    <span style={{ color: "#94a3b8", fontSize: 12, lineHeight: 1.5 }}>{rec}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Top risk diseases */}
            <div style={{ ...glass, padding: 20, gridColumn: "1 / -1" }}>
              <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 14 }}>Yüksek Riskli Hastalıklar</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {[
                  { name: "Orak Hücre Anemisi", risk: 92, color: "#ff4d6a" },
                  { name: "Herediter Meme Kanseri", risk: 78, color: "#ffb020" },
                  { name: "Li-Fraumeni Sendromu", risk: 65, color: "#8b5cf6" },
                ].map((d) => (
                  <div key={d.name}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 5 }}>
                      <span style={{ color: "#fff", fontSize: 12 }}>{d.name}</span>
                      <span style={{ color: d.color, fontSize: 12, fontFamily: "'JetBrains Mono', monospace", fontWeight: 700 }}>{d.risk}%</span>
                    </div>
                    <div style={{ height: 6, background: "rgba(255,255,255,0.06)", borderRadius: 3, overflow: "hidden" }}>
                      <div style={{
                        width: `${d.risk}%`, height: "100%",
                        background: `linear-gradient(90deg, ${d.color}80, ${d.color})`,
                        borderRadius: 3, boxShadow: `0 0 8px ${d.color}50`,
                      }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
