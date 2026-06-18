import { useState } from "react";
import { Search, X } from "lucide-react";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

const variants = [
  { id: 1, gene: "HBB", rsid: "rs334", chr: "11", ref: "A", alt: "T", classification: "Patojenik", disease: "Orak Hücre Anemisi", cadd: 24.7, revel: 0.94, sift: 0.0 },
  { id: 2, gene: "BRCA1", rsid: "rs80357914", chr: "17", ref: "C", alt: "T", classification: "Patojenik", disease: "Herediter Meme/Over Kanseri", cadd: 31.2, revel: 0.88, sift: 0.01 },
  { id: 3, gene: "TP53", rsid: "rs28934578", chr: "17", ref: "G", alt: "A", classification: "Olası Patojenik", disease: "Li-Fraumeni Sendromu", cadd: 19.5, revel: 0.72, sift: 0.05 },
  { id: 4, gene: "CFTR", rsid: "rs113993960", chr: "7", ref: "CTT", alt: "C", classification: "Patojenik", disease: "Kistik Fibrozis", cadd: 33.0, revel: 0.91, sift: 0.0 },
  { id: 5, gene: "LDLR", rsid: "rs121908028", chr: "19", ref: "G", alt: "A", classification: "Olası Patojenik", disease: "Ailesel Hiperkolesterolemi", cadd: 22.1, revel: 0.68, sift: 0.03 },
  { id: 6, gene: "APOE", rsid: "rs429358", chr: "19", ref: "T", alt: "C", classification: "Risk Faktörü", disease: "Alzheimer Hastalığı", cadd: 15.7, revel: 0.44, sift: 0.28 },
  { id: 7, gene: "MTHFR", rsid: "rs1801133", chr: "1", ref: "G", alt: "A", classification: "Belirsiz Önemi", disease: "Tromboz Riski", cadd: 9.4, revel: 0.31, sift: 0.18 },
  { id: 8, gene: "F5", rsid: "rs6025", chr: "1", ref: "G", alt: "A", classification: "Patojenik", disease: "Faktör V Leiden", cadd: 27.3, revel: 0.83, sift: 0.0 },
];

const classColors: Record<string, { bg: string; text: string }> = {
  "Patojenik": { bg: "rgba(255,77,106,0.15)", text: "#ff4d6a" },
  "Olası Patojenik": { bg: "rgba(255,176,32,0.15)", text: "#ffb020" },
  "Risk Faktörü": { bg: "rgba(139,92,246,0.15)", text: "#8b5cf6" },
  "Belirsiz Önemi": { bg: "rgba(148,163,184,0.15)", text: "#94a3b8" },
};

export function ClinVarBrowser() {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<typeof variants[0] | null>(null);

  const filtered = variants.filter(v =>
    !query || v.gene.toLowerCase().includes(query.toLowerCase()) ||
    v.rsid.toLowerCase().includes(query.toLowerCase()) ||
    v.disease.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, height: "100%", overflow: "hidden" }}>
      {/* Search */}
      <div style={{ ...glass, padding: "10px 16px", display: "flex", alignItems: "center", gap: 10 }}>
        <Search size={16} color="#94a3b8" />
        <input
          type="text"
          placeholder="Gen adı, hastalık veya rsID ara... (örn: HBB, rs334, Alzheimer)"
          value={query}
          onChange={e => setQuery(e.target.value)}
          style={{
            flex: 1, background: "transparent", border: "none", outline: "none",
            color: "#fff", fontSize: 13, fontFamily: "Inter, sans-serif",
          }}
        />
        {query && <button onClick={() => setQuery("")} style={{ background: "none", border: "none", cursor: "pointer" }}>
          <X size={14} color="#94a3b8" />
        </button>}
      </div>

      {/* Table */}
      <div style={{ ...glass, flex: 1, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ position: "sticky", top: 0, background: "rgba(5, 8, 16, 0.9)", backdropFilter: "blur(8px)" }}>
            <tr>
              {["GEN", "rsID", "CHR", "REF", "ALT", "SINIF", "HASTALIK"].map((h) => (
                <th key={h} style={{
                  color: "#94a3b8", fontSize: 10, fontWeight: 700, letterSpacing: 1,
                  padding: "12px 16px", textAlign: "left",
                  borderBottom: "1px solid rgba(255,255,255,0.08)",
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((v, i) => {
              const cls = classColors[v.classification] || classColors["Belirsiz Önemi"];
              const isSelected = selected?.id === v.id;
              return (
                <tr
                  key={v.id}
                  onClick={() => setSelected(isSelected ? null : v)}
                  style={{
                    background: isSelected
                      ? "rgba(59,158,255,0.08)"
                      : i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)",
                    cursor: "pointer",
                    transition: "background 0.15s",
                    borderBottom: "1px solid rgba(255,255,255,0.04)",
                  }}
                  onMouseEnter={e => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = "rgba(255,255,255,0.04)"; }}
                  onMouseLeave={e => { if (!isSelected) (e.currentTarget as HTMLTableRowElement).style.background = i % 2 === 0 ? "transparent" : "rgba(255,255,255,0.015)"; }}
                >
                  <td style={{ padding: "11px 16px" }}>
                    <span style={{ color: "#00e5a0", fontWeight: 700, fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{v.gene}</span>
                  </td>
                  <td style={{ padding: "11px 16px", color: "#3b9eff", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{v.rsid}</td>
                  <td style={{ padding: "11px 16px", color: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>chr{v.chr}</td>
                  <td style={{ padding: "11px 16px", color: "#94a3b8", fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{v.ref}</td>
                  <td style={{ padding: "11px 16px", color: "#ff4d6a", fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>{v.alt}</td>
                  <td style={{ padding: "11px 16px" }}>
                    <span style={{
                      background: cls.bg, color: cls.text,
                      fontSize: 10, padding: "3px 8px", borderRadius: 5, fontWeight: 600,
                    }}>{v.classification}</span>
                  </td>
                  <td style={{ padding: "11px 16px", color: "#94a3b8", fontSize: 12 }}>{v.disease}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detail Panel */}
      {selected && (
        <div style={{
          ...glass,
          padding: 20,
          borderTop: "2px solid rgba(59,158,255,0.3)",
          animation: "slideUp 0.3s ease",
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
            <div>
              <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                <span style={{ color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace", fontSize: 18, fontWeight: 700 }}>{selected.gene}</span>
                <span style={{ color: "#3b9eff", fontFamily: "'JetBrains Mono', monospace", fontSize: 14 }}>{selected.rsid}</span>
                <span style={{ ...classColors[selected.classification], background: classColors[selected.classification]?.bg, fontSize: 11, padding: "3px 9px", borderRadius: 5, fontWeight: 600 }}>
                  {selected.classification}
                </span>
              </div>
              <div style={{ color: "#fff", fontSize: 14, marginTop: 4 }}>{selected.disease}</div>
            </div>
            <button onClick={() => setSelected(null)} style={{ background: "none", border: "none", cursor: "pointer" }}>
              <X size={16} color="#94a3b8" />
            </button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16 }}>
            {[
              { label: "CADD Skoru", value: selected.cadd, max: 50, color: "#ff4d6a", desc: "Kombinatif Annot." },
              { label: "REVEL Skoru", value: selected.revel, max: 1, color: "#ffb020", desc: "Missense Tahmin" },
              { label: "SIFT Skoru", value: selected.sift, max: 1, color: "#8b5cf6", desc: "Evrimsel Koruma" },
            ].map((s) => (
              <div key={s.label} style={{ background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: "14px 16px" }}>
                <div style={{ color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 0.8, marginBottom: 8 }}>{s.label}</div>
                <div style={{ color: s.color, fontSize: 20, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace", marginBottom: 8 }}>{s.value}</div>
                <div style={{ height: 6, background: "rgba(255,255,255,0.08)", borderRadius: 3, overflow: "hidden", marginBottom: 4 }}>
                  <div style={{
                    width: `${(s.value / s.max) * 100}%`, height: "100%",
                    background: s.color, borderRadius: 3,
                    boxShadow: `0 0 8px ${s.color}50`,
                  }} />
                </div>
                <div style={{ color: "#94a3b8", fontSize: 10 }}>{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
