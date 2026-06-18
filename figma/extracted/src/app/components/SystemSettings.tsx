import { useState, useEffect, useRef } from "react";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

type Tab = "status" | "logs" | "api";

const apis = [
  { name: "FastAPI Backend", url: "localhost:8000", status: "connected", latency: 12 },
  { name: "NCBI ClinVar", url: "api.ncbi.nlm.nih.gov", status: "connected", latency: 287 },
  { name: "PubMed API", url: "pubmed.ncbi.nlm.nih.gov", status: "connected", latency: 341 },
  { name: "Ensembl REST", url: "rest.ensembl.org", status: "timeout", latency: null },
];

const logLevels = ["INFO", "WARN", "ERROR", "INFO", "INFO", "WARN", "INFO", "ERROR", "INFO", "INFO"] as const;
const logMessages = [
  "Server başlatıldı. Port: 8000",
  "NCBI API bağlantısı yavaş: 287ms",
  "Ensembl API bağlantı zaman aşımı",
  "HBB gen analizi tamamlandı: 1247ms",
  "ClinVar veritabanı güncellendi: 847 yeni kayıt",
  "Yüksek bellek kullanımı: %78.3",
  "BWA-MEM hizalama başlatıldı",
  "BLAST sorgu hatası: Geçersiz sekans formatı",
  "Pipeline tamamlandı: 23 varyant tespit edildi",
  "Rapor oluşturuldu: genomlab_report_20260516.pdf",
];

const logColors: Record<typeof logLevels[number], string> = {
  "INFO": "#3b9eff",
  "WARN": "#ffb020",
  "ERROR": "#ff4d6a",
};

export function SystemSettings() {
  const [activeTab, setActiveTab] = useState<Tab>("status");
  const [logs, setLogs] = useState<Array<{ level: typeof logLevels[number]; msg: string; time: string; id: number }>>([]);
  const logsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initial = logMessages.map((msg, i) => ({
      level: logLevels[i],
      msg,
      time: new Date(Date.now() - (logMessages.length - i) * 4000).toLocaleTimeString("tr-TR"),
      id: i,
    }));
    setLogs(initial);
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const idx = Math.floor(Math.random() * logMessages.length);
      setLogs(prev => [...prev.slice(-49), {
        level: logLevels[idx],
        msg: logMessages[idx],
        time: new Date().toLocaleTimeString("tr-TR"),
        id: Date.now(),
      }]);
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [logs]);

  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, height: "100%", overflow: "hidden" }}>
      {/* Tabs */}
      <div style={{ ...glass, display: "flex", gap: 4, padding: 4 }}>
        {[
          { id: "status" as Tab, label: "🌐 Bağlantı Durumu" },
          { id: "logs" as Tab, label: "📝 Sistem Logları" },
          { id: "api" as Tab, label: "⚙️ API Ayarları" },
        ].map((t) => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            style={{
              flex: 1, padding: "9px", borderRadius: 7, border: "none", cursor: "pointer", fontSize: 12,
              background: activeTab === t.id ? "rgba(59,158,255,0.2)" : "transparent",
              color: activeTab === t.id ? "#fff" : "#94a3b8",
              fontWeight: activeTab === t.id ? 600 : 400, transition: "all 0.2s",
            }}
          >{t.label}</button>
        ))}
      </div>

      {activeTab === "status" && (
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, flex: 1 }}>
          {apis.map((api) => {
            const ok = api.status === "connected";
            return (
              <div key={api.name} style={{ ...glass, padding: 20 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 14 }}>
                  <div>
                    <div style={{ color: "#fff", fontWeight: 600, fontSize: 14 }}>{api.name}</div>
                    <div style={{ color: "#94a3b8", fontSize: 11, fontFamily: "'JetBrains Mono', monospace", marginTop: 3 }}>{api.url}</div>
                  </div>
                  <div style={{
                    display: "flex", alignItems: "center", gap: 6,
                    background: ok ? "rgba(0,229,160,0.1)" : "rgba(255,77,106,0.1)",
                    border: `1px solid ${ok ? "rgba(0,229,160,0.25)" : "rgba(255,77,106,0.25)"}`,
                    padding: "4px 10px", borderRadius: 20,
                  }}>
                    <div style={{
                      width: 7, height: 7, borderRadius: "50%",
                      background: ok ? "#00e5a0" : "#ff4d6a",
                      boxShadow: ok ? "0 0 6px #00e5a0" : "0 0 6px #ff4d6a",
                    }} />
                    <span style={{ fontSize: 11, color: ok ? "#00e5a0" : "#ff4d6a", fontWeight: 600 }}>
                      {ok ? "Bağlı" : "Zaman Aşımı"}
                    </span>
                  </div>
                </div>
                <div style={{ display: "flex", gap: 20 }}>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: 10, marginBottom: 4 }}>GECİKME</div>
                    <div style={{ color: ok ? "#00e5a0" : "#ff4d6a", fontFamily: "'JetBrains Mono', monospace", fontSize: 18, fontWeight: 700 }}>
                      {api.latency !== null ? `${api.latency}ms` : "—"}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: "#94a3b8", fontSize: 10, marginBottom: 4 }}>DURUM</div>
                    <div style={{ color: "#fff", fontSize: 13, fontWeight: 500 }}>
                      {ok ? "Aktif" : "Offline"}
                    </div>
                  </div>
                </div>
                {api.latency !== null && (
                  <div style={{ marginTop: 12 }}>
                    <div style={{ height: 3, background: "rgba(255,255,255,0.08)", borderRadius: 2, overflow: "hidden" }}>
                      <div style={{
                        width: `${Math.min((api.latency / 500) * 100, 100)}%`, height: "100%",
                        background: api.latency < 100 ? "#00e5a0" : api.latency < 300 ? "#ffb020" : "#ff4d6a",
                        borderRadius: 2,
                      }} />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {activeTab === "logs" && (
        <div style={{ ...glass, flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{
            padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", gap: 10,
          }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00e5a0", boxShadow: "0 0 8px #00e5a0", animation: "pulse 1s infinite" }} />
            <span style={{ color: "#00e5a0", fontSize: 11, fontWeight: 600 }}>CANLI LOG AKIŞI</span>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 16, background: "rgba(0,0,0,0.5)" }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, lineHeight: 2 }}>
              {logs.map((log) => (
                <div key={log.id} style={{ display: "flex", gap: 12 }}>
                  <span style={{ color: "#94a3b8", flexShrink: 0 }}>{log.time}</span>
                  <span style={{
                    color: logColors[log.level], fontWeight: 700, minWidth: 40,
                  }}>[{log.level}]</span>
                  <span style={{ color: log.level === "ERROR" ? "#ff4d6a" : log.level === "WARN" ? "#ffb020" : "#e2e8f0" }}>
                    {log.msg}
                  </span>
                </div>
              ))}
              <div ref={logsEndRef} />
            </div>
          </div>
        </div>
      )}

      {activeTab === "api" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, overflow: "auto", flex: 1 }}>
          {[
            { label: "NCBI API Key", placeholder: "YOUR_NCBI_API_KEY", desc: "NCBI E-utilities için gerekli" },
            { label: "Ensembl REST URL", placeholder: "https://rest.ensembl.org", desc: "Ensembl API endpoint" },
            { label: "Backend API URL", placeholder: "http://localhost:8000", desc: "FastAPI backend adresi" },
          ].map((field) => (
            <div key={field.label} style={{ ...glass, padding: 18 }}>
              <label style={{ color: "#94a3b8", fontSize: 11, fontWeight: 700, letterSpacing: 0.8, display: "block", marginBottom: 6 }}>
                {field.label.toUpperCase()}
              </label>
              <input
                type="text"
                placeholder={field.placeholder}
                style={{
                  width: "100%", background: "rgba(0,0,0,0.4)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 7, color: "#fff", fontSize: 12, padding: "10px 12px", outline: "none",
                  fontFamily: "'JetBrains Mono', monospace",
                }}
              />
              <div style={{ color: "#94a3b8", fontSize: 11, marginTop: 6 }}>{field.desc}</div>
            </div>
          ))}
          <button style={{
            padding: "12px", borderRadius: 8, border: "none", cursor: "pointer",
            background: "linear-gradient(135deg, #00e5a0, #3b9eff)",
            color: "#050810", fontSize: 13, fontWeight: 700,
            boxShadow: "0 0 16px rgba(0,229,160,0.25)",
          }}>
            Ayarları Kaydet
          </button>
        </div>
      )}
    </div>
  );
}
