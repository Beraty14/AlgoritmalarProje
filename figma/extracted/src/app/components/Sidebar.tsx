import { useState, useEffect } from "react";
import { Dna, Search, BarChart2, Hospital, FileText, Settings, Activity, ChevronRight } from "lucide-react";

type Page = "sequence" | "pipeline" | "blast" | "bwa" | "clinvar" | "logs" | "settings";

interface SidebarProps {
  activePage: Page;
  onNavigate: (page: Page) => void;
  hasActivePipeline: boolean;
}

const navGroups = [
  {
    label: "ANALİZ",
    items: [
      { id: "sequence" as Page, icon: Dna, label: "Dizi Analizi", emoji: "🧬" },
      { id: "blast" as Page, icon: Search, label: "BLAST Arama", emoji: "🔍" },
      { id: "bwa" as Page, icon: BarChart2, label: "BWA-MEM", emoji: "📊" },
    ],
  },
  {
    label: "VERİTABANI",
    items: [
      { id: "clinvar" as Page, icon: Hospital, label: "ClinVar", emoji: "🏥" },
    ],
  },
  {
    label: "SİSTEM",
    items: [
      { id: "logs" as Page, icon: FileText, label: "Sistem Logları", emoji: "📝" },
      { id: "settings" as Page, icon: Settings, label: "Ayarlar & API", emoji: "⚙️" },
    ],
  },
];

export function Sidebar({ activePage, onNavigate, hasActivePipeline }: SidebarProps) {
  const [connected, setConnected] = useState(true);
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => setPulse(p => !p), 1200);
    return () => clearInterval(interval);
  }, []);

  return (
    <aside
      style={{
        background: "rgba(10, 14, 26, 0.7)",
        backdropFilter: "blur(20px)",
        borderRight: "1px solid rgba(255,255,255,0.06)",
        width: 220,
        minWidth: 220,
        display: "flex",
        flexDirection: "column",
        zIndex: 10,
      }}
    >
      {/* Logo */}
      <div style={{ padding: "24px 20px 20px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{
            width: 36, height: 36, borderRadius: 10,
            background: "linear-gradient(135deg, #00e5a0, #3b9eff)",
            display: "flex", alignItems: "center", justifyContent: "center",
            boxShadow: "0 0 20px rgba(0,229,160,0.3)",
          }}>
            <Dna size={20} color="#050810" strokeWidth={2.5} />
          </div>
          <div>
            <div style={{ color: "#fff", fontWeight: 700, fontSize: 15, letterSpacing: "-0.3px" }}>GenomLab</div>
            <div style={{ color: "#00e5a0", fontSize: 10, fontFamily: "'JetBrains Mono', monospace", opacity: 0.8 }}>v1.0 GRCh38</div>
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav style={{ flex: 1, padding: "12px 10px", overflowY: "auto" }}>
        {hasActivePipeline && (
          <button
            onClick={() => onNavigate("pipeline")}
            style={{
              width: "100%", display: "flex", alignItems: "center", gap: 8,
              padding: "9px 10px", borderRadius: 8, border: "none", cursor: "pointer",
              background: activePage === "pipeline" ? "rgba(0,229,160,0.12)" : "rgba(0,229,160,0.06)",
              marginBottom: 12,
            }}
          >
            <Activity size={15} color="#00e5a0" />
            <span style={{ color: "#00e5a0", fontSize: 13, fontWeight: 600, flex: 1, textAlign: "left" }}>Pipeline Sonuçları</span>
            <span style={{
              background: "#ff4d6a", color: "#fff", fontSize: 9, fontWeight: 700,
              padding: "2px 5px", borderRadius: 4, letterSpacing: 0.5,
              boxShadow: "0 0 8px rgba(255,77,106,0.5)",
            }}>LIVE</span>
          </button>
        )}

        {navGroups.map((group) => (
          <div key={group.label} style={{ marginBottom: 16 }}>
            <div style={{
              color: "#94a3b8", fontSize: 10, fontWeight: 600, letterSpacing: 1.2,
              padding: "0 10px", marginBottom: 4,
            }}>
              {group.label}
            </div>
            {group.items.map((item) => {
              const isActive = activePage === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onNavigate(item.id)}
                  style={{
                    width: "100%", display: "flex", alignItems: "center", gap: 8,
                    padding: "9px 10px", borderRadius: 8, border: "none", cursor: "pointer",
                    background: isActive ? "rgba(59,158,255,0.15)" : "transparent",
                    transition: "all 0.2s",
                    marginBottom: 2,
                  }}
                  onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "rgba(255,255,255,0.05)"; }}
                  onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLButtonElement).style.background = "transparent"; }}
                >
                  <span style={{ fontSize: 14 }}>{item.emoji}</span>
                  <span style={{ color: isActive ? "#fff" : "#94a3b8", fontSize: 13, fontWeight: isActive ? 600 : 400, flex: 1, textAlign: "left" }}>
                    {item.label}
                  </span>
                  {isActive && <ChevronRight size={12} color="#3b9eff" />}
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Footer - connection status */}
      <div style={{
        padding: "14px 20px", borderTop: "1px solid rgba(255,255,255,0.06)",
        display: "flex", alignItems: "center", gap: 8,
      }}>
        <div style={{
          width: 8, height: 8, borderRadius: "50%",
          background: connected ? "#00e5a0" : "#ff4d6a",
          boxShadow: connected ? `0 0 ${pulse ? 8 : 4}px #00e5a0` : "0 0 8px #ff4d6a",
          transition: "box-shadow 0.4s",
        }} />
        <span style={{ color: "#94a3b8", fontSize: 11 }}>
          {connected ? "Backend Bağlı" : "Bağlantı Yok"}
        </span>
      </div>
    </aside>
  );
}
