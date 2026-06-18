import { useEffect, useState } from "react";
import { Activity, Clock } from "lucide-react";

type Page = "sequence" | "pipeline" | "blast" | "bwa" | "clinvar" | "logs" | "settings";

interface TopbarProps {
  activePage: Page;
  pipelineProgress?: number;
}

const pageTitles: Record<Page, { title: string; crumb: string }> = {
  sequence: { title: "Dizi Analizi", crumb: "Analiz / Dizi Analizi" },
  pipeline: { title: "Pipeline Sonuçları", crumb: "Analiz / Pipeline View" },
  blast: { title: "BLAST Arama", crumb: "Analiz / BLAST" },
  bwa: { title: "BWA-MEM Hizalama", crumb: "Analiz / BWA-MEM" },
  clinvar: { title: "ClinVar Browser", crumb: "Veritabanı / ClinVar" },
  logs: { title: "Sistem Logları", crumb: "Sistem / Loglar" },
  settings: { title: "Ayarlar & API", crumb: "Sistem / Ayarlar" },
};

export function Topbar({ activePage, pipelineProgress }: TopbarProps) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  const { title, crumb } = pageTitles[activePage];

  return (
    <header
      style={{
        height: 52,
        background: "rgba(5, 8, 16, 0.8)",
        backdropFilter: "blur(16px)",
        borderBottom: "1px solid rgba(255,255,255,0.06)",
        display: "flex",
        alignItems: "center",
        padding: "0 24px",
        gap: 16,
        zIndex: 9,
        flexShrink: 0,
      }}
    >
      <div style={{ flex: 1 }}>
        <div style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{title}</div>
        <div style={{ color: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>{crumb}</div>
      </div>

      {pipelineProgress !== undefined && pipelineProgress < 100 && (
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Activity size={14} color="#00e5a0" />
          <div style={{ width: 120, height: 4, background: "rgba(255,255,255,0.1)", borderRadius: 2, overflow: "hidden" }}>
            <div style={{
              width: `${pipelineProgress}%`, height: "100%",
              background: "linear-gradient(90deg, #00e5a0, #3b9eff)",
              borderRadius: 2,
              transition: "width 0.3s",
              boxShadow: "0 0 8px rgba(0,229,160,0.5)",
            }} />
          </div>
          <span style={{ color: "#00e5a0", fontSize: 11, fontFamily: "'JetBrains Mono', monospace" }}>
            {pipelineProgress}%
          </span>
        </div>
      )}

      <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#94a3b8" }}>
        <Clock size={13} />
        <span style={{ fontSize: 12, fontFamily: "'JetBrains Mono', monospace" }}>
          {time.toLocaleTimeString("tr-TR")}
        </span>
      </div>
    </header>
  );
}
