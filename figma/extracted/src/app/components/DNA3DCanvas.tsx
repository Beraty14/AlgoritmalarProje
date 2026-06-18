import { useEffect, useRef } from "react";

const MUTATION_POSITIONS = [12, 27, 43, 61, 78];

export function DNA3DCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const angleRef = useRef(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animId: number;

    function draw() {
      if (!canvas || !ctx) return;
      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const cx = W / 2;
      const cy = H / 2;
      const amplitude = 90;
      const strands = 80;
      const verticalSpacing = H / strands;
      const angle = angleRef.current;

      // Draw connecting rungs first
      for (let i = 0; i < strands; i++) {
        const t = (i / strands) * Math.PI * 4 + angle;
        const y = i * verticalSpacing;
        const x1 = cx + Math.cos(t) * amplitude;
        const x2 = cx + Math.cos(t + Math.PI) * amplitude;
        const midY = y + verticalSpacing / 2;

        const rungT = (i / strands) * Math.PI * 4 + angle + Math.PI / 2;
        const ry = midY;
        const rx1 = cx + Math.cos(rungT) * amplitude * 0.6;
        const rx2 = cx + Math.cos(rungT + Math.PI) * amplitude * 0.6;

        const isMutation = MUTATION_POSITIONS.some(p => Math.abs(i - p * (strands / 100)) < 0.8);

        ctx.beginPath();
        ctx.moveTo(rx1, ry);
        ctx.lineTo(rx2, ry);
        ctx.strokeStyle = isMutation ? "rgba(255,77,106,0.35)" : "rgba(59,158,255,0.2)";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }

      // Draw strands
      for (let strand = 0; strand < 2; strand++) {
        const offset = strand === 0 ? 0 : Math.PI;
        ctx.beginPath();
        for (let i = 0; i < strands; i++) {
          const t = (i / strands) * Math.PI * 4 + angle + offset;
          const y = i * verticalSpacing;
          const x = cx + Math.cos(t) * amplitude;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        const grad = ctx.createLinearGradient(0, 0, 0, H);
        if (strand === 0) {
          grad.addColorStop(0, "rgba(0,229,160,0.2)");
          grad.addColorStop(0.5, "rgba(0,229,160,0.8)");
          grad.addColorStop(1, "rgba(0,229,160,0.2)");
        } else {
          grad.addColorStop(0, "rgba(59,158,255,0.2)");
          grad.addColorStop(0.5, "rgba(59,158,255,0.8)");
          grad.addColorStop(1, "rgba(59,158,255,0.2)");
        }
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Nucleotide dots
        for (let i = 0; i < strands; i += 4) {
          const t = (i / strands) * Math.PI * 4 + angle + offset;
          const y = i * verticalSpacing;
          const x = cx + Math.cos(t) * amplitude;
          const isMutation = MUTATION_POSITIONS.some(p => Math.abs(i - p * (strands / 100)) < 2);

          ctx.beginPath();
          ctx.arc(x, y, isMutation ? 5 : 3, 0, Math.PI * 2);
          if (isMutation) {
            ctx.fillStyle = "#ff4d6a";
            ctx.shadowBlur = 12;
            ctx.shadowColor = "#ff4d6a";
          } else {
            ctx.fillStyle = strand === 0 ? "#00e5a0" : "#3b9eff";
            ctx.shadowBlur = 6;
            ctx.shadowColor = strand === 0 ? "#00e5a0" : "#3b9eff";
          }
          ctx.fill();
          ctx.shadowBlur = 0;
        }
      }

      angleRef.current += 0.012;
      animId = requestAnimationFrame(draw);
    }

    draw();
    return () => cancelAnimationFrame(animId);
  }, []);

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <canvas ref={canvasRef} width={400} height={460} style={{ display: "block" }} />
      {/* Legend */}
      <div style={{
        position: "absolute", right: 16, top: "50%", transform: "translateY(-50%)",
        display: "flex", flexDirection: "column", gap: 10,
      }}>
        <div style={{ fontSize: 10, color: "#94a3b8", fontWeight: 700, letterSpacing: 0.8, marginBottom: 4 }}>DETECTED MUTATIONS</div>
        {["rs334 (HBB:c.20A>T)", "rs80357914 (BRCA1)", "rs28934578 (TP53)"].map((m, i) => (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff4d6a", boxShadow: "0 0 6px #ff4d6a" }} />
            <span style={{ color: "#ff4d6a", fontSize: 10, fontFamily: "'JetBrains Mono', monospace" }}>{m}</span>
          </div>
        ))}
        <div style={{ marginTop: 8 }}>
          {[
            { color: "#00e5a0", label: "Strand A" },
            { color: "#3b9eff", label: "Strand B" },
          ].map((l) => (
            <div key={l.label} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 4 }}>
              <div style={{ width: 20, height: 2, background: l.color, borderRadius: 1 }} />
              <span style={{ color: l.color, fontSize: 10 }}>{l.label}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
