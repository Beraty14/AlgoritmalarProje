import { useState, useEffect, useRef } from "react";
import { getHealthCheck } from "../api";
import { logger } from "../utils/logger";

const glass = {
  background: "rgba(15, 20, 35, 0.5)",
  backdropFilter: "blur(16px)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 12,
};

const logColors = {
  "info": "#3b9eff",
  "warn": "#ffb020",
  "error": "#ff4d6a",
  "success": "#00e5a0",
};

export default function SettingsView() {
  const [activeTab, setActiveTab] = useState("status");
  
  // Status State
  const [health, setHealth] = useState(null);
  const [checking, setChecking] = useState(false);
  const [lastChecked, setLastChecked] = useState(null);

  // Logs State
  const [logs, setLogs] = useState([]);
  const logsEndRef = useRef(null);

  const runHealthCheck = async () => {
    setChecking(true);
    try {
      const data = await getHealthCheck();
      setHealth(data);
      setLastChecked(new Date().toLocaleTimeString("tr-TR"));
    } catch (e) {
      setHealth({
        backend: { status: "offline", error: "Backend bağlantısı kurulamadı" },
        ncbi_clinvar: { status: "unknown" },
        ncbi_pubmed: { status: "unknown" },
        ensembl: { status: "unknown" }
      });
      setLastChecked(new Date().toLocaleTimeString("tr-TR"));
    }
    setChecking(false);
  };

  useEffect(() => {
    runHealthCheck();
  }, []);

  useEffect(() => {
    setLogs(logger.getLogs());
    const unsubscribe = logger.subscribe(newLogs => {
      setLogs(newLogs);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (activeTab === "logs") {
      logsEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [logs, activeTab]);

  const apis = health ? [
    {
      name: "FastAPI Backend",
      url: "http://localhost:8000",
      status: health.backend?.status === "online" ? "connected" : "timeout",
      latency: null,
      detail: `v${health.backend?.version || '?'} · Python ${health.backend?.python || '?'}`
    },
    {
      name: "NCBI ClinVar",
      url: "https://www.ncbi.nlm.nih.gov/clinvar/",
      status: health.ncbi_clinvar?.status === "online" ? "connected" : "timeout",
      latency: health.ncbi_clinvar?.response_ms || null,
      detail: health.ncbi_clinvar?.status === 'online' ? `${health.ncbi_clinvar.records} kayıt` : (health.ncbi_clinvar?.error || "Bağlantı bekleniyor")
    },
    {
      name: "NCBI PubMed",
      url: "https://pubmed.ncbi.nlm.nih.gov/",
      status: health.ncbi_pubmed?.status === "online" ? "connected" : "timeout",
      latency: health.ncbi_pubmed?.response_ms || null,
      detail: health.ncbi_pubmed?.status === 'online' ? `${Number(health.ncbi_pubmed.articles).toLocaleString()} makale` : (health.ncbi_pubmed?.error || "Bağlantı bekleniyor")
    },
    {
      name: "Ensembl REST",
      url: "https://rest.ensembl.org/",
      status: health.ensembl?.status === "online" ? "connected" : "timeout",
      latency: health.ensembl?.response_ms || null,
      detail: health.ensembl?.status === 'online' ? `Aktif` : (health.ensembl?.error || "Bağlantı bekleniyor")
    },
  ] : [];

  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 16, height: "100%", overflow: "hidden", color: "#fff" }} className="fade-in">
      {/* Tabs */}
      <div style={{ ...glass, display: "flex", gap: 4, padding: 4, alignItems: "center" }}>
        {[
          { id: "status", label: "🌐 Bağlantı Durumu" },
          { id: "logs", label: "📝 Sistem Logları" },
          { id: "api", label: "⚙️ API Ayarları" },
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
        
        {activeTab === "status" && (
          <button
            onClick={runHealthCheck}
            disabled={checking}
            style={{
              padding: "7px 12px", borderRadius: 7, border: "1px solid rgba(255,255,255,0.1)",
              background: "transparent", color: "#94a3b8", cursor: "pointer", fontSize: 12,
              marginLeft: "auto", display: "flex", alignItems: "center", gap: 6
            }}
          >
            {checking ? <span className="spinner" style={{ width: 12, height: 12 }} /> : "🔄"} Yenile
          </button>
        )}
      </div>

      {activeTab === "status" && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(350px, 1fr))", gap: 16, flex: 1, overflowY: "auto", paddingRight: 4 }}>
          {checking && !health ? (
             <div style={{ padding: 20, color: "#94a3b8" }}>Bağlantılar kontrol ediliyor...</div>
          ) : (
             apis.map((api) => {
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
                       <div style={{ color: "#94a3b8", fontSize: 10, marginBottom: 4 }}>DURAY / BİLGİ</div>
                       <div style={{ color: "#fff", fontSize: 12, fontWeight: 500, marginTop: 4 }}>
                         {api.detail}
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
             })
          )}
        </div>
      )}

      {activeTab === "logs" && (
        <div style={{ ...glass, flex: 1, overflow: "hidden", display: "flex", flexDirection: "column" }}>
          <div style={{
            padding: "10px 16px", borderBottom: "1px solid rgba(255,255,255,0.06)",
            display: "flex", alignItems: "center", justifyContent: "space-between",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#00e5a0", boxShadow: "0 0 8px #00e5a0", animation: "pulse 1s infinite" }} />
              <span style={{ color: "#00e5a0", fontSize: 11, fontWeight: 600 }}>CANLI LOG AKIŞI</span>
            </div>
            <button onClick={() => logger.clear()} style={{
              background: "transparent", border: "none", color: "#94a3b8", fontSize: 11, cursor: "pointer"
            }}>Temizle</button>
          </div>
          <div style={{ flex: 1, overflow: "auto", padding: 16, background: "rgba(0,0,0,0.5)" }}>
            <div style={{ fontFamily: "'JetBrains Mono', monospace", fontSize: 11, lineHeight: 2 }}>
              {logs.length === 0 ? (
                 <div style={{ color: "#94a3b8", textAlign: "center", marginTop: 20 }}>Henüz log kaydı yok.</div>
              ) : (
                logs.map((log) => (
                  <div key={log.id} style={{ display: "flex", gap: 12, marginBottom: 4, flexWrap: "wrap" }}>
                    <span style={{ color: "#94a3b8", flexShrink: 0 }}>{new Date(log.timestamp).toLocaleTimeString()}</span>
                    <span style={{
                      color: logColors[log.type] || "#fff", fontWeight: 700, minWidth: 50,
                    }}>[{log.type.toUpperCase()}]</span>
                    <span style={{ color: "#6b7280", minWidth: 70 }}>[{log.source}]</span>
                    <span style={{ color: log.type === "error" ? "#ff4d6a" : log.type === "warn" ? "#ffb020" : "#e2e8f0", flex: 1 }}>
                      {log.message}
                    </span>
                    {log.data && (
                      <pre style={{ width: "100%", margin: "4px 0 0 140px", padding: 8, background: "rgba(0,0,0,0.3)", borderRadius: 4, color: "#00e5a0", fontSize: 10 }}>
                        {JSON.stringify(log.data, null, 2)}
                      </pre>
                    )}
                  </div>
                ))
              )}
              <div ref={logsEndRef} />
            </div>
          </div>
        </div>
      )}

      {activeTab === "api" && (
        <div style={{ display: "flex", flexDirection: "column", gap: 14, overflow: "auto", flex: 1 }}>
          {[
            { label: "NCBI API Key", placeholder: "YOUR_NCBI_API_KEY", desc: "NCBI E-utilities için gerekli (İsteğe bağlı)" },
            { label: "Ensembl REST URL", placeholder: "https://rest.ensembl.org", desc: "Ensembl API endpoint" },
            { label: "Backend API URL", placeholder: "http://localhost:8000", desc: "FastAPI backend adresi" },
          ].map((field) => (
            <div key={field.label} style={{ ...glass, padding: 18, maxWidth: 600 }}>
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
          <div style={{ maxWidth: 600 }}>
            <button style={{
              padding: "12px 24px", borderRadius: 8, border: "none", cursor: "pointer",
              background: "linear-gradient(135deg, #00e5a0, #3b9eff)",
              color: "#050810", fontSize: 13, fontWeight: 700,
              boxShadow: "0 0 16px rgba(0,229,160,0.25)",
            }}>
              Ayarları Kaydet
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
