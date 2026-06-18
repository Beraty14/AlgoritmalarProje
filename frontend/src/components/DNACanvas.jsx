import { useRef, useEffect } from 'react';

export default function DNACanvas({ mutations = [], width = 580, height = 420 }) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ref.current; if (!c) return;
    const ctx = c.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    c.width = width * dpr; c.height = height * dpr;
    c.style.width = width + 'px'; c.style.height = height + 'px';
    ctx.scale(dpr, dpr);
    const mutSet = new Set((mutations||[]).map(m => m.position - 1));
    let frame;
    const W = width, H = height, cx = W / 2, cy = H / 2;

    // Nebula particles
    const nebula = Array.from({ length: 200 }, () => ({
      x: Math.random()*W, y: Math.random()*H,
      vx: (Math.random()-0.5)*0.15, vy: (Math.random()-0.5)*0.15,
      r: Math.random()*1.8+0.3,
      color: ['#3b9eff','#00e5a0','#8b5cf6','#ff4d6a','#22d3ee','#ff80ab'][Math.floor(Math.random()*6)],
      alpha: Math.random()*0.3+0.05
    }));

    // Data streams (vertical flowing lines)
    const streams = Array.from({ length: 12 }, () => ({
      x: Math.random()*W, speed: Math.random()*1.5+0.5,
      len: Math.random()*80+40, offset: Math.random()*H,
      alpha: Math.random()*0.06+0.02
    }));

    const draw = (time) => {
      const t = time * 0.001;
      ctx.fillStyle = 'rgba(5,8,15,0.92)';
      ctx.fillRect(0, 0, W, H);

      // Subtle grid
      ctx.strokeStyle = 'rgba(59,158,255,0.018)'; ctx.lineWidth = 0.5;
      for (let i = 0; i < W; i += 40) { ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,H); ctx.stroke(); }
      for (let i = 0; i < H; i += 40) { ctx.beginPath(); ctx.moveTo(0,i); ctx.lineTo(W,i); ctx.stroke(); }

      // Data streams
      streams.forEach(s => {
        s.offset = (s.offset + s.speed) % (H + s.len);
        const g = ctx.createLinearGradient(s.x, s.offset-s.len, s.x, s.offset);
        g.addColorStop(0, 'transparent'); g.addColorStop(0.5, `rgba(59,158,255,${s.alpha})`); g.addColorStop(1, 'transparent');
        ctx.strokeStyle = g; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(s.x, s.offset-s.len); ctx.lineTo(s.x, s.offset); ctx.stroke();
      });

      // Nebula
      nebula.forEach(p => {
        p.x += p.vx; p.y += p.vy;
        if (p.x<0) p.x=W; if (p.x>W) p.x=0; if (p.y<0) p.y=H; if (p.y>H) p.y=0;
        ctx.beginPath(); ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
        ctx.fillStyle=p.color; ctx.globalAlpha=p.alpha; ctx.fill(); ctx.globalAlpha=1;
      });

      // === DNA HELIX - Leonardo quality ===
      const numBases = 50;
      const helixH = H * 0.82;
      const startY = (H - helixH) / 2;
      const amplitude = 70;
      const phase = t * 0.6;

      // Ambient glow behind DNA
      const ambGrad = ctx.createRadialGradient(cx, cy, 20, cx, cy, amplitude + 60);
      ambGrad.addColorStop(0, 'rgba(59,158,255,0.06)');
      ambGrad.addColorStop(0.4, 'rgba(139,92,246,0.03)');
      ambGrad.addColorStop(1, 'transparent');
      ctx.fillStyle = ambGrad; ctx.fillRect(cx-amplitude-60, startY-20, (amplitude+60)*2, helixH+40);

      const strand1 = [], strand2 = [];
      for (let i = 0; i <= numBases; i++) {
        const frac = i / numBases;
        const y = startY + frac * helixH;
        const angle = frac * Math.PI * 4.5 + phase;
        const x1 = cx + Math.sin(angle) * amplitude;
        const x2 = cx + Math.sin(angle + Math.PI) * amplitude;
        const depth1 = Math.cos(angle); // -1 to 1
        const depth2 = Math.cos(angle + Math.PI);
        strand1.push({ x: x1, y, depth: depth1, idx: i });
        strand2.push({ x: x2, y, depth: depth2, idx: i });
      }

      // Sort by depth for proper rendering
      const allPairs = [];
      for (let i = 0; i < numBases; i++) {
        allPairs.push({ s1: strand1[i], s2: strand2[i], idx: i, avgDepth: (strand1[i].depth + strand2[i].depth) / 2 });
      }

      // Draw back-to-front
      // Base pairs first (behind strands)
      allPairs.forEach(({ s1, s2, idx }) => {
        const isMut = mutSet.has(idx);
        const minD = Math.min(s1.depth, s2.depth);
        const opacity = 0.08 + (minD * 0.5 + 0.5) * 0.15;

        if (isMut) {
          const g = ctx.createLinearGradient(s1.x, s1.y, s2.x, s2.y);
          g.addColorStop(0, `rgba(255,77,106,${opacity*3})`);
          g.addColorStop(0.5, `rgba(255,120,160,${opacity*4})`);
          g.addColorStop(1, `rgba(255,77,106,${opacity*3})`);
          ctx.strokeStyle = g; ctx.lineWidth = 2.5;
        } else {
          const g = ctx.createLinearGradient(s1.x, s1.y, s2.x, s2.y);
          g.addColorStop(0, `rgba(59,158,255,${opacity})`);
          g.addColorStop(0.35, `rgba(139,92,246,${opacity*1.2})`);
          g.addColorStop(0.65, `rgba(139,92,246,${opacity*1.2})`);
          g.addColorStop(1, `rgba(0,229,160,${opacity})`);
          ctx.strokeStyle = g; ctx.lineWidth = 1;
        }
        ctx.beginPath(); ctx.moveTo(s1.x, s1.y); ctx.lineTo(s2.x, s2.y); ctx.stroke();

        // Hydrogen bond dots
        if (!isMut) {
          const mx = (s1.x+s2.x)/2, my = (s1.y+s2.y)/2;
          ctx.beginPath(); ctx.arc(mx, my, 1.2, 0, Math.PI*2);
          ctx.fillStyle = `rgba(139,92,246,${opacity*2})`; ctx.fill();
        }
      });

      // Draw backbone strands with depth-based rendering
      const drawBackbone = (pts, c1, c2) => {
        // Thick glow layer
        ctx.shadowColor = c1; ctx.shadowBlur = 25;
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i-1], curr = pts[i];
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x+curr.x)/2, (prev.y+curr.y)/2);
        }
        ctx.lineTo(pts[pts.length-1].x, pts[pts.length-1].y);
        const g = ctx.createLinearGradient(0, startY, 0, startY+helixH);
        g.addColorStop(0, c1); g.addColorStop(0.3, c2); g.addColorStop(0.7, c1); g.addColorStop(1, c2);
        ctx.strokeStyle = g; ctx.lineWidth = 3.5; ctx.stroke();
        ctx.shadowBlur = 0;

        // Thin bright core
        ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].y);
        for (let i = 1; i < pts.length; i++) {
          const prev = pts[i-1], curr = pts[i];
          ctx.quadraticCurveTo(prev.x, prev.y, (prev.x+curr.x)/2, (prev.y+curr.y)/2);
        }
        ctx.lineTo(pts[pts.length-1].x, pts[pts.length-1].y);
        ctx.strokeStyle = `rgba(255,255,255,0.15)`; ctx.lineWidth = 1.2; ctx.stroke();

        // Nucleotide spheres with 3D shading
        pts.forEach((p, i) => {
          if (i >= numBases) return;
          const isMut = mutSet.has(i);
          const depthFactor = p.depth * 0.5 + 0.5; // 0 to 1
          const sz = isMut ? 5 + Math.sin(t*5+i)*1.5 : 2.5 + depthFactor * 3;

          // 3D sphere gradient
          const sg = ctx.createRadialGradient(p.x - sz*0.3, p.y - sz*0.3, sz*0.1, p.x, p.y, sz);
          if (isMut) {
            sg.addColorStop(0, '#ffaacc');
            sg.addColorStop(0.4, '#ff4d6a');
            sg.addColorStop(1, 'rgba(255,77,106,0.2)');
            ctx.shadowColor = '#ff4d6a'; ctx.shadowBlur = 20;
          } else {
            const baseColor = depthFactor > 0.5 ? c1 : c2;
            sg.addColorStop(0, '#ffffff');
            sg.addColorStop(0.3, baseColor);
            sg.addColorStop(1, `rgba(0,0,0,0.3)`);
            ctx.shadowColor = baseColor; ctx.shadowBlur = depthFactor * 12;
          }
          ctx.beginPath(); ctx.arc(p.x, p.y, sz, 0, Math.PI*2);
          ctx.fillStyle = sg; ctx.globalAlpha = 0.5 + depthFactor * 0.5;
          ctx.fill(); ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        });
      };

      // Draw back strand first, then front
      const s1Front = strand1.filter(p => p.depth >= 0);
      const s2Front = strand2.filter(p => p.depth >= 0);
      const s1Back = strand1.filter(p => p.depth < 0);
      const s2Back = strand2.filter(p => p.depth < 0);

      // Back strands (dimmer)
      ctx.globalAlpha = 0.4;
      if (s1Back.length > 1) drawBackbone(s1Back, '#3b9eff', '#8b5cf6');
      if (s2Back.length > 1) drawBackbone(s2Back, '#00e5a0', '#22d3ee');
      ctx.globalAlpha = 1;

      // Front strands (bright)
      drawBackbone(strand1, '#3b9eff', '#8b5cf6');
      drawBackbone(strand2, '#00e5a0', '#22d3ee');

      // Mutation glow halos
      strand1.forEach((p, i) => {
        if (!mutSet.has(i)) return;
        const pulse = Math.sin(t*4+i)*0.3+0.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, 22+pulse*10, 0, Math.PI*2);
        ctx.fillStyle = `rgba(255,77,106,${0.02+pulse*0.03})`; ctx.fill();
      });

      // Scanning beam
      const scanY = startY + ((t*0.25)%1) * helixH;
      const scanG = ctx.createLinearGradient(cx-amplitude-50, scanY, cx+amplitude+50, scanY);
      scanG.addColorStop(0, 'transparent');
      scanG.addColorStop(0.2, 'rgba(0,229,160,0.15)');
      scanG.addColorStop(0.5, 'rgba(0,229,160,0.35)');
      scanG.addColorStop(0.8, 'rgba(0,229,160,0.15)');
      scanG.addColorStop(1, 'transparent');
      ctx.strokeStyle = scanG; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx-amplitude-50, scanY); ctx.lineTo(cx+amplitude+50, scanY); ctx.stroke();
      // Scan glow
      ctx.fillStyle = `rgba(0,229,160,0.03)`;
      ctx.fillRect(cx-amplitude-50, scanY-15, (amplitude+50)*2, 30);

      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [mutations, width, height]);

  return <canvas ref={ref} style={{ display:'block', borderRadius:8, width:'100%', height:'100%' }} />;
}
