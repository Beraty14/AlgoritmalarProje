import { useState } from "react";
import { Search, CheckCircle, XCircle, BarChart2 } from "lucide-react";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

type Mode = "blast" | "bwa";

const blastResults = [
  { id: 1, subject: "Homo sapiens HBB mRNA", score: 487, identity: 98.4, evalue: "0.0", hit: true },
  { id: 2, subject: "Homo sapiens HBBP1 gene", score: 312, identity: 87.2, evalue: "2e-89", hit: true },
  { id: 3, subject: "Pan troglodytes HBB", score: 298, identity: 85.1, evalue: "7e-84", hit: true },
  { id: 4, subject: "Mus musculus Hbb-b1", score: 201, identity: 72.3, evalue: "4e-55", hit: true },
  { id: 5, subject: "Gallus gallus HBB", score: 87, identity: 51.2, evalue: "3e-18", hit: false },
];

const bwaResults = [
  { read: "READ001", chr: "chr11", pos: 5246696, mapq: 60, cigar: "91M", status: "mapped" },
  { read: "READ002", chr: "chr11", pos: 5246712, mapq: 60, cigar: "88M3S", status: "mapped" },
  { read: "READ003", chr: "chr17", pos: 41245466, mapq: 55, cigar: "90M1I", status: "mapped" },
  { read: "READ004", chr: "*", pos: 0, mapq: 0, cigar: "*", status: "unmapped" },
  { read: "READ005", chr: "chr17", pos: 7578406, mapq: 42, cigar: "85M6S", status: "mapped" },
];

const bwtOutput = `[BWA-MEM] Indexing reference genome...
[BWA-MEM] BWT construction completed in 0.42s
[BWA-MEM] SA interval construction completed
[BWA-MEM] Loading BWT index... OK
[BWA-MEM] Aligning reads to reference...
[mem_sam_pe] Paired-end reads detected
[BWA-MEM] Processed 1000 reads in 0.87s
[BWA-MEM] Mapping rate: 94.2%
[BWA-MEM] Total reads: 1000
[BWA-MEM] Mapped: 942
[BWA-MEM] Unmapped: 58
[BWA-MEM] Done. Output: alignment.sam`;

export function BlastBwaMem({ mode }: { mode: Mode }) {
  const [query, setQuery] = useState(mode === "blast"
    ? "ATGGTGCACCTGACTCCTGAGGAGAAGTCTGCCGTTACTGCCCTGTGGGGCAAGGTGAACGTGGATGAAGTTGGTGGTGAGGCCCTGGGCAGG"
    : "ATGGTGCACCTGACTCCTGAGG"
  );
  const [wordSize, setWordSize] = useState(mode === "blast" ? "11" : "19");
  const [readCount, setReadCount] = useState("1000");
  const [ran, setRan] = useState(false);

  const handleRun = () => setRan(true);

  return (
    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20, padding: 24, height: "100%", overflow: "auto" }}>
      {/* Left - Input */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ ...glass, padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 16 }}>
            {mode === "blast" ? <Search size={16} color="#3b9eff" /> : <BarChart2 size={16} color="#8b5cf6" />}
            <span style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>
              {mode === "blast" ? "BLAST Parametreleri" : "BWA-MEM Parametreleri"}
            </span>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>
              REFERANS GENOM
            </label>
            <select style={{
              width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 8, color: "#fff", fontSize: 12, padding: "9px 12px", outline: "none",
            }}>
              <option>GRCh38 / hg38 (Homo sapiens)</option>
              <option>GRCh37 / hg19 (Homo sapiens)</option>
              <option>mm39 (Mus musculus)</option>
            </select>
          </div>

          <div style={{ marginBottom: 12 }}>
            <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>
              SORGU DİZİSİ
            </label>
            <textarea
              value={query}
              onChange={e => setQuery(e.target.value)}
              rows={4}
              style={{
                width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                borderRadius: 8, color: "#3b9eff", fontFamily: "'JetBrains Mono', monospace",
                fontSize: 11, padding: "10px 12px", resize: "vertical", outline: "none", lineHeight: 1.6,
              }}
            />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
            <div>
              <label style={{ color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 4 }}>
                {mode === "blast" ? "WORD SIZE" : "SEED BOYUTU"}
              </label>
              <input
                type="number" value={wordSize} onChange={e => setWordSize(e.target.value)}
                style={{
                  width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 6, color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13, padding: "8px 10px", outline: "none",
                }}
              />
            </div>
            <div>
              <label style={{ color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 0.8, display: "block", marginBottom: 4 }}>READ SAYISI</label>
              <input
                type="number" value={readCount} onChange={e => setReadCount(e.target.value)}
                style={{
                  width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 6, color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace",
                  fontSize: 13, padding: "8px 10px", outline: "none",
                }}
              />
            </div>
          </div>

          <button
            onClick={handleRun}
            style={{
              width: "100%", padding: "12px", borderRadius: 8, border: "none", cursor: "pointer",
              background: "linear-gradient(135deg, #3b9eff, #8b5cf6)",
              color: "#fff", fontSize: 13, fontWeight: 700,
              boxShadow: "0 0 20px rgba(59,158,255,0.3)",
            }}
          >
            {mode === "blast" ? "🔍 BLAST Araması Başlat" : "📊 BWA-MEM Hizalama Başlat"}
          </button>
        </div>

        {ran && (
          <div style={{ ...glass, padding: 20 }}>
            <div style={{ color: "#94a3b8", fontSize: 11, fontWeight: 600, letterSpacing: 0.8, marginBottom: 10 }}>HIZLI METRİKLER</div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {mode === "blast" ? [
                { label: "Hit Sayısı", value: "4", color: "#00e5a0" },
                { label: "E-Value Min", value: "0.0", color: "#3b9eff" },
              ] : [
                { label: "Mapping Rate", value: "94.2%", color: "#00e5a0" },
                { label: "Mean MAPQ", value: "52.4", color: "#3b9eff" },
              ].map((m) => (
                <div key={m.label} style={{ background: "rgba(0,0,0,0.3)", borderRadius: 8, padding: "12px" }}>
                  <div style={{ color: "#94a3b8", fontSize: 10, marginBottom: 4 }}>{m.label}</div>
                  <div style={{ color: m.color, fontSize: 22, fontWeight: 700, fontFamily: "'JetBrains Mono', monospace" }}>{m.value}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right - Results */}
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        {!ran ? (
          <div style={{ ...glass, padding: 40, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, flex: 1 }}>
            {mode === "blast" ? <Search size={40} color="#94a3b8" /> : <BarChart2 size={40} color="#94a3b8" />}
            <span style={{ color: "#94a3b8", fontSize: 14 }}>
              {mode === "blast" ? "BLAST araması başlatın" : "BWA-MEM hizalamayı başlatın"}
            </span>
          </div>
        ) : mode === "blast" ? (
          <div style={{ ...glass, padding: 20, flex: 1 }}>
            <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 14 }}>BLAST Sonuçları (4 hit)</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {blastResults.map((r) => (
                <div key={r.id} style={{
                  padding: "12px 14px", borderRadius: 8,
                  background: r.hit ? "rgba(0,229,160,0.05)" : "rgba(255,77,106,0.05)",
                  border: `1px solid ${r.hit ? "rgba(0,229,160,0.15)" : "rgba(255,77,106,0.15)"}`,
                }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      {r.hit ? <CheckCircle size={13} color="#00e5a0" /> : <XCircle size={13} color="#ff4d6a" />}
                      <span style={{ color: "#fff", fontSize: 12, fontWeight: 500 }}>{r.subject}</span>
                    </div>
                    <span style={{ color: "#94a3b8", fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>E: {r.evalue}</span>
                  </div>
                  <div style={{ display: "flex", gap: 16 }}>
                    <span style={{ color: "#00e5a0", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>Score: {r.score}</span>
                    <span style={{ color: "#3b9eff", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>Identity: {r.identity}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1 }}>
            <div style={{ ...glass, padding: 20 }}>
              <div style={{ color: "#fff", fontWeight: 600, fontSize: 13, marginBottom: 14 }}>Hizalama Sonuçları</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {bwaResults.map((r, i) => (
                  <div key={i} style={{
                    padding: "10px 12px", borderRadius: 7,
                    background: r.status === "mapped" ? "rgba(0,229,160,0.05)" : "rgba(255,77,106,0.05)",
                    border: `1px solid ${r.status === "mapped" ? "rgba(0,229,160,0.12)" : "rgba(255,77,106,0.12)"}`,
                    display: "flex", justifyContent: "space-between", alignItems: "center",
                  }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      {r.status === "mapped" ? <CheckCircle size={12} color="#00e5a0" /> : <XCircle size={12} color="#ff4d6a" />}
                      <span style={{ color: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{r.read}</span>
                    </div>
                    <div style={{ display: "flex", gap: 12 }}>
                      <span style={{ color: "#3b9eff", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{r.chr}:{r.pos}</span>
                      <span style={{ color: "#00e5a0", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>MAPQ:{r.mapq}</span>
                      <span style={{ color: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{r.cigar}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div style={{ ...glass, padding: 16 }}>
              <div style={{ color: "#8b5cf6", fontWeight: 600, fontSize: 11, marginBottom: 8, letterSpacing: 0.8 }}>BWT ÇIKTISI</div>
              <pre style={{
                background: "#000", borderRadius: 8, padding: 12, margin: 0,
                color: "#00e5a0", fontFamily: "'JetBrains Mono', monospace", fontSize: 10,
                lineHeight: 1.7, overflow: "auto", maxHeight: 200,
              }}>
                {bwtOutput}
              </pre>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
