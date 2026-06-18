import { useState } from "react";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { SequenceInput } from "./components/SequenceInput";
import { PipelineView } from "./components/PipelineView";
import { BlastBwaMem } from "./components/BlastBwaMem";
import { ClinVarBrowser } from "./components/ClinVarBrowser";
import { SystemSettings } from "./components/SystemSettings";

type Page = "sequence" | "pipeline" | "blast" | "bwa" | "clinvar" | "logs" | "settings";

export default function App() {
  const [activePage, setActivePage] = useState<Page>("sequence");
  const [hasActivePipeline, setHasActivePipeline] = useState(false);

  const handleStartPipeline = () => {
    setHasActivePipeline(true);
    setActivePage("pipeline");
  };

  const handleNavigate = (page: Page) => {
    if (page === "logs") {
      setActivePage("settings");
    } else {
      setActivePage(page);
    }
  };

  return (
    <div
      style={{
        width: "100vw",
        height: "100vh",
        background: "#050810",
        display: "flex",
        overflow: "hidden",
        fontFamily: "'Inter', sans-serif",
        position: "relative",
      }}
    >
      {/* Ambient background effects */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0,
        background: `
          radial-gradient(ellipse 800px 600px at 15% 40%, rgba(0,229,160,0.04) 0%, transparent 60%),
          radial-gradient(ellipse 600px 500px at 85% 20%, rgba(59,158,255,0.05) 0%, transparent 60%),
          radial-gradient(ellipse 400px 400px at 50% 80%, rgba(139,92,246,0.04) 0%, transparent 60%)
        `,
      }} />

      {/* Grid overlay */}
      <div style={{
        position: "absolute", inset: 0, pointerEvents: "none", zIndex: 0,
        backgroundImage: `
          linear-gradient(rgba(255,255,255,0.015) 1px, transparent 1px),
          linear-gradient(90deg, rgba(255,255,255,0.015) 1px, transparent 1px)
        `,
        backgroundSize: "40px 40px",
      }} />

      <Sidebar
        activePage={activePage}
        onNavigate={handleNavigate}
        hasActivePipeline={hasActivePipeline}
      />

      <div style={{ flex: 1, display: "flex", flexDirection: "column", overflow: "hidden", position: "relative", zIndex: 1 }}>
        <Topbar activePage={activePage} />
        <main style={{ flex: 1, overflow: "auto" }}>
          {activePage === "sequence" && <SequenceInput onStartPipeline={handleStartPipeline} />}
          {activePage === "pipeline" && <PipelineView />}
          {activePage === "blast" && <BlastBwaMem mode="blast" />}
          {activePage === "bwa" && <BlastBwaMem mode="bwa" />}
          {activePage === "clinvar" && <ClinVarBrowser />}
          {activePage === "settings" && <SystemSettings />}
        </main>
      </div>

      <style>{`
        * { box-sizing: border-box; }
        body { margin: 0; }
        ::-webkit-scrollbar { width: 6px; height: 6px; }
        ::-webkit-scrollbar-track { background: rgba(255,255,255,0.03); }
        ::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 3px; }
        ::-webkit-scrollbar-thumb:hover { background: rgba(255,255,255,0.2); }
        @keyframes slideUp {
          from { transform: translateY(20px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
}
