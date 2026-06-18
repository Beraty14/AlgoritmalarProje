import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

/**
 * Cinematic Mutation Analysis Dashboard
 * Canvas-based visualizations with HUD aesthetics
 */
export default function MutationChart({ mutations = [], clinvarResults = [] }) {
  const donutRef = useRef(null);
  const barRef = useRef(null);
  const heatmapRef = useRef(null);
  const networkRef = useRef(null);
  const [animPhase, setAnimPhase] = useState(0);

  useEffect(() => {
    const t1 = setTimeout(() => setAnimPhase(1), 300);
    const t2 = setTimeout(() => setAnimPhase(2), 800);
    const t3 = setTimeout(() => setAnimPhase(3), 1400);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  // ═══ DONUT — Mutation Type Distribution ═══
  useEffect(() => {
    const c = donutRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const S = 300;
    c.width = S * dpr; c.height = S * dpr;
    c.style.width = S + 'px'; c.style.height = S + 'px';
    ctx.scale(dpr, dpr);

    const types = { SNP: 0, INS: 0, DEL: 0 };
    mutations.forEach(m => { if (types[m.type] !== undefined) types[m.type]++; });
    const total = Object.values(types).reduce((a, b) => a + b, 0) || 1;
    const colors = { SNP: '#ffb020', INS: '#3b9eff', DEL: '#ff4d6a' };
    const cx = 150, cy = 150, r = 100, inner = 62;

    // Animate
    let frame;
    let progress = 0;
    const draw = () => {
      progress = Math.min(progress + 0.02, 1);
      ctx.clearRect(0, 0, S, S);

      // Outer ring glow
      ctx.beginPath();
      ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(0,229,160,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      // Inner ring glow
      ctx.beginPath();
      ctx.arc(cx, cy, inner - 4, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(59,158,255,0.08)';
      ctx.lineWidth = 1;
      ctx.stroke();

      let startAngle = -Math.PI / 2;
      Object.entries(types).forEach(([type, count]) => {
        const sweep = (count / total) * Math.PI * 2 * progress;
        if (count > 0) {
          // Arc segment
          ctx.beginPath();
          ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
          ctx.arc(cx, cy, inner, startAngle + sweep, startAngle, true);
          ctx.closePath();

          const grad = ctx.createRadialGradient(cx, cy, inner, cx, cy, r);
          grad.addColorStop(0, colors[type] + '44');
          grad.addColorStop(0.5, colors[type] + 'CC');
          grad.addColorStop(1, colors[type]);
          ctx.fillStyle = grad;
          ctx.fill();

          // Glow edge
          ctx.beginPath();
          ctx.arc(cx, cy, r, startAngle, startAngle + sweep);
          ctx.strokeStyle = colors[type];
          ctx.lineWidth = 2;
          ctx.shadowColor = colors[type];
          ctx.shadowBlur = 12;
          ctx.stroke();
          ctx.shadowBlur = 0;

          // Label
          if (progress > 0.8) {
            const mid = startAngle + sweep / 2;
            const lx = cx + (r + 22) * Math.cos(mid);
            const ly = cy + (r + 22) * Math.sin(mid);
            ctx.fillStyle = colors[type];
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.textAlign = 'center';
            ctx.fillText(type, lx, ly - 3);
            ctx.fillStyle = '#94a3b8';
            ctx.font = '10px "JetBrains Mono", monospace';
            ctx.fillText(`${count} (${Math.round(count / total * 100)}%)`, lx, ly + 11);
          }
        }
        startAngle += sweep;
      });

      // Center
      ctx.fillStyle = '#dfe6f0';
      ctx.font = '800 36px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(Math.round(total * progress), cx, cy - 6);
      ctx.fillStyle = '#5a6a82';
      ctx.font = '500 9px "JetBrains Mono", monospace';
      ctx.fillText('VARYANT', cx, cy + 16);

      // Scanning line
      const scanAngle = (Date.now() * 0.002) % (Math.PI * 2) - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + (r + 3) * Math.cos(scanAngle), cy + (r + 3) * Math.sin(scanAngle));
      ctx.strokeStyle = 'rgba(0,229,160,0.2)';
      ctx.lineWidth = 1;
      ctx.stroke();

      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [mutations]);

  // ═══ BAR CHART — Gene Risk Scores ═══
  useEffect(() => {
    const c = barRef.current;
    if (!c || !clinvarResults.length) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = 420, H = 220;
    c.width = W * dpr; c.height = H * dpr;
    c.style.width = W + 'px'; c.style.height = H + 'px';
    ctx.scale(dpr, dpr);

    const items = clinvarResults.slice(0, 6).map(r => ({
      label: r.clinvar_match?.gene || '?',
      score: r.risk_level?.composite_score || 0,
      color: r.risk_level?.color || '#3b9eff'
    }));

    let frame, progress = 0;
    const draw = () => {
      progress = Math.min(progress + 0.025, 1);
      ctx.clearRect(0, 0, W, H);

      // Grid lines
      for (let i = 0; i <= 4; i++) {
        const y = 20 + (H - 55) * (1 - i / 4);
        ctx.beginPath();
        ctx.moveTo(40, y); ctx.lineTo(W - 10, y);
        ctx.strokeStyle = 'rgba(100,200,255,0.05)';
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.fillStyle = '#3a4a62';
        ctx.font = '8px "JetBrains Mono", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(i * 25, 36, y + 3);
      }

      const barW = Math.min(42, (W - 70) / items.length - 10);
      const maxH = H - 60;

      items.forEach((item, i) => {
        const x = 52 + i * (barW + 14);
        const bh = (item.score / 100) * maxH * progress;
        const y = H - 36 - bh;

        // Bar glow
        ctx.shadowColor = item.color;
        ctx.shadowBlur = 16;
        const grad = ctx.createLinearGradient(x, y, x, H - 36);
        grad.addColorStop(0, item.color);
        grad.addColorStop(1, item.color + '22');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, barW, bh, [4, 4, 0, 0]);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Top cap glow
        ctx.fillStyle = item.color;
        ctx.fillRect(x, y, barW, 2);

        // Label
        ctx.fillStyle = '#7a8a9e';
        ctx.font = '600 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(item.label, x + barW / 2, H - 20);

        // Score
        if (progress > 0.7) {
          ctx.fillStyle = item.color;
          ctx.font = '700 11px "JetBrains Mono", monospace';
          ctx.fillText(Math.round(item.score * progress), x + barW / 2, y - 8);
        }
      });

      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [clinvarResults]);

  // ═══ HEATMAP — Mutation Position Map ═══
  useEffect(() => {
    const c = heatmapRef.current;
    if (!c || !mutations.length) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = 700, H = 70;
    c.width = W * dpr; c.height = H * dpr;
    c.style.width = '100%'; c.style.height = H + 'px';
    ctx.scale(dpr, dpr);

    const maxPos = Math.max(...mutations.map(m => m.position), 1);
    let frame, progress = 0;

    const draw = () => {
      progress = Math.min(progress + 0.03, 1);
      ctx.clearRect(0, 0, W, H);

      // Background with grid
      ctx.fillStyle = '#080c18';
      ctx.beginPath(); ctx.roundRect(0, 0, W, H, 8); ctx.fill();
      for (let i = 0; i < 20; i++) {
        const x = (i / 20) * W;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H);
        ctx.strokeStyle = 'rgba(100,200,255,0.04)'; ctx.stroke();
      }

      // Scanning sweep
      const sweepX = (progress * 1.2) * W;
      const sweepGrad = ctx.createLinearGradient(sweepX - 60, 0, sweepX, 0);
      sweepGrad.addColorStop(0, 'transparent');
      sweepGrad.addColorStop(1, 'rgba(0,229,160,0.06)');
      ctx.fillStyle = sweepGrad;
      ctx.fillRect(0, 0, sweepX, H);

      // Mutation marks
      mutations.forEach(m => {
        const x = (m.position / maxPos) * (W - 30) + 15;
        if (x > sweepX) return;
        const color = m.type === 'SNP' ? '#ffb020' : m.type === 'DEL' ? '#ff4d6a' : '#3b9eff';

        // Glow
        ctx.shadowColor = color;
        ctx.shadowBlur = 14;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(x - 2, 12, 4, H - 24, 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Pulse circle
        const pulse = Math.sin(Date.now() * 0.005 + m.position) * 0.3 + 0.7;
        ctx.globalAlpha = 0.12 * pulse;
        ctx.beginPath();
        ctx.arc(x, H / 2, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      });

      // 5' and 3' labels
      ctx.fillStyle = '#4a5a72';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'left'; ctx.fillText("5'", 6, H - 6);
      ctx.textAlign = 'right'; ctx.fillText("3'", W - 6, H - 6);
      ctx.textAlign = 'center'; ctx.fillText('GENOM POZİSYON HARİTASI', W / 2, H - 6);

      if (progress < 1) frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [mutations]);

  // ═══ NEURAL NETWORK — AI Decision Viz ═══
  useEffect(() => {
    const c = networkRef.current;
    if (!c || !clinvarResults.length) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const W = 300, H = 200;
    c.width = W * dpr; c.height = H * dpr;
    c.style.width = W + 'px'; c.style.height = H + 'px';
    ctx.scale(dpr, dpr);

    // Neural network layers
    const layers = [
      { n: 4, label: 'Input', color: '#3b9eff' },
      { n: 6, label: 'Hidden', color: '#8b5cf6' },
      { n: 4, label: 'Risk', color: '#00e5a0' },
      { n: 2, label: 'Output', color: '#ff4d6a' },
    ];

    let frame;
    const draw = () => {
      const t = Date.now() * 0.001;
      ctx.clearRect(0, 0, W, H);

      const positions = [];
      layers.forEach((layer, li) => {
        const x = 40 + li * ((W - 80) / (layers.length - 1));
        const nodes = [];
        for (let ni = 0; ni < layer.n; ni++) {
          const y = 30 + ni * ((H - 60) / (layer.n - 1));
          nodes.push({ x, y });
        }
        positions.push(nodes);
      });

      // Draw connections with flowing energy
      for (let li = 0; li < positions.length - 1; li++) {
        positions[li].forEach((from, fi) => {
          positions[li + 1].forEach((to, ti) => {
            const energy = Math.sin(t * 3 + fi + ti + li) * 0.5 + 0.5;
            ctx.beginPath();
            ctx.moveTo(from.x, from.y);
            ctx.lineTo(to.x, to.y);
            ctx.strokeStyle = `rgba(0,229,160,${0.03 + energy * 0.08})`;
            ctx.lineWidth = 0.5 + energy * 0.5;
            ctx.stroke();

            // Flowing dot
            const flowT = ((t * 0.8 + fi * 0.3 + ti * 0.2) % 1);
            const fx = from.x + (to.x - from.x) * flowT;
            const fy = from.y + (to.y - from.y) * flowT;
            ctx.beginPath();
            ctx.arc(fx, fy, 1.5, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(0,229,160,${0.3 + energy * 0.4})`;
            ctx.fill();
          });
        });
      }

      // Draw nodes
      positions.forEach((nodes, li) => {
        nodes.forEach((node, ni) => {
          const pulse = Math.sin(t * 2 + ni + li) * 0.3 + 0.7;
          // Glow
          ctx.shadowColor = layers[li].color;
          ctx.shadowBlur = 10;
          ctx.beginPath();
          ctx.arc(node.x, node.y, 4 + pulse * 2, 0, Math.PI * 2);
          ctx.fillStyle = layers[li].color + '88';
          ctx.fill();
          // Core
          ctx.beginPath();
          ctx.arc(node.x, node.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = layers[li].color;
          ctx.fill();
          ctx.shadowBlur = 0;
        });
        // Layer label
        ctx.fillStyle = '#5a6a82';
        ctx.font = '7px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(layers[li].label, positions[li][0].x, H - 8);
      });

      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [clinvarResults]);

  return (
    <div className="panel">
      <div className="panel-header">
        <div className="panel-dot" style={{ background: '#22d3ee' }} />
        <div className="panel-title">Sinematik Analiz Dashboard</div>
        <div className="panel-subtitle">GPU-Hızlandırılmış Görselleştirme</div>
      </div>
      <div className="panel-body" style={{ background: '#050810' }}>

        {/* Position Heatmap */}
        {mutations.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: animPhase >= 1 ? 1 : 0, y: 0 }} transition={{ duration: 0.6 }}
            style={{ marginBottom: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)', letterSpacing: 2 }}>
                ◆ MUTASYON POZİSYON HARİTASI
              </span>
              <span style={{ fontSize: 9, color: '#3b9eff', fontFamily: 'var(--mono)' }}>REAL-TIME SCAN</span>
            </div>
            <canvas ref={heatmapRef} style={{ borderRadius: 8, border: '1px solid rgba(100,200,255,0.08)' }} />
          </motion.div>
        )}

        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', justifyContent: 'center' }}>
          {/* Donut Chart */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: animPhase >= 2 ? 1 : 0, scale: 1 }} transition={{ duration: 0.6 }}
            style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)', marginBottom: 8, letterSpacing: 2 }}>
              ◆ VARYANT TİP DAĞILIMI
            </div>
            <canvas ref={donutRef} />
          </motion.div>

          {/* Bar Chart */}
          {clinvarResults.length > 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: animPhase >= 2 ? 1 : 0, scale: 1 }} transition={{ duration: 0.6, delay: 0.2 }}
              style={{ textAlign: 'center', flex: 1, minWidth: 320 }}>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)', marginBottom: 8, letterSpacing: 2 }}>
                ◆ GEN BAZLI RİSK SKORLARI
              </div>
              <canvas ref={barRef} />
            </motion.div>
          )}

          {/* Neural Network */}
          {clinvarResults.length > 0 && (
            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: animPhase >= 3 ? 1 : 0, scale: 1 }} transition={{ duration: 0.6, delay: 0.4 }}
              style={{ textAlign: 'center' }}>
              <div style={{ fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)', marginBottom: 8, letterSpacing: 2 }}>
                ◆ ML KARAR AĞACI — NEURAL NET
              </div>
              <canvas ref={networkRef} style={{ borderRadius: 8, border: '1px solid rgba(100,200,255,0.06)' }} />
            </motion.div>
          )}
        </div>

        {/* Legend */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: 20, marginTop: 20, paddingTop: 16, borderTop: '1px solid rgba(100,200,255,0.06)' }}>
          {[['SNP', '#ffb020'], ['INS', '#3b9eff'], ['DEL', '#ff4d6a'], ['Risk', '#8b5cf6'], ['AI Node', '#00e5a0']].map(([l, c]) => (
            <div key={l} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 9, color: '#5a6a82', fontFamily: 'var(--mono)' }}>
              <div style={{ width: 8, height: 8, borderRadius: '50%', background: c, boxShadow: `0 0 6px ${c}` }} />{l}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
