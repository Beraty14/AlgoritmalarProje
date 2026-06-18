import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Stars } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

/* ════════════════════════════════════════════════════
   GLSL SHADERS — Holographic DNA Backbone
   ════════════════════════════════════════════════════ */
const HOLO_VERT = `
  varying vec3 vWorldPos;
  varying vec3 vNorm;
  varying vec2 vUv;
  void main() {
    vWorldPos = (modelMatrix * vec4(position,1.0)).xyz;
    vNorm = normalize(normalMatrix * normal);
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
  }
`;

const HOLO_FRAG = `
  uniform float uTime;
  uniform vec3 uColor;
  uniform vec3 uColor2;
  varying vec3 vWorldPos;
  varying vec3 vNorm;
  varying vec2 vUv;

  void main() {
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    float fresnel = pow(1.0 - abs(dot(viewDir, vNorm)), 2.8);
    float flow = sin(vUv.x * 50.0 - uTime * 4.0) * 0.5 + 0.5;
    flow = smoothstep(0.2, 0.8, flow);
    float scan = sin(vWorldPos.y * 12.0 - uTime * 2.0) * 0.5 + 0.5;
    scan = smoothstep(0.35, 0.65, scan) * 0.25;
    float grid = abs(sin(vWorldPos.y * 40.0)) * 0.08;
    vec3 col = mix(uColor, uColor2, fresnel * 0.6 + flow * 0.2);
    col += uColor * fresnel * 0.5;
    col += vec3(0.0, 0.9, 0.7) * fresnel * 0.25;
    float alpha = 0.25 + fresnel * 0.75 + scan + grid;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.92));
  }
`;

const RING_FRAG = `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float pulse = sin(uTime * 3.0) * 0.3 + 0.7;
    float edge = smoothstep(0.0, 0.3, vUv.x) * smoothstep(1.0, 0.7, vUv.x);
    vec3 col = mix(vec3(0.0, 0.9, 0.63), vec3(0.23, 0.62, 1.0), vUv.x);
    gl_FragColor = vec4(col, edge * pulse * 0.6);
  }
`;

/* ════════════════════════════════════════════════════
   CONSTANTS
   ════════════════════════════════════════════════════ */
const BC = { A: '#00e5a0', T: '#ff4d6a', C: '#3b9eff', G: '#8b5cf6', '-': '#333', N: '#666' };
const R = 2.2, P = 0.55, TW = (2 * Math.PI) / 10;

/* ════════════════════════════════════════════════════
   DNA HELIX — Procedural holographic double helix
   ════════════════════════════════════════════════════ */
function DNAHelix({ seq, ref2, muts, mid }) {
  const groupRef = useRef();
  const mat1Ref = useRef();
  const mat2Ref = useRef();
  const ringRef = useRef();
  const ringMatRef = useRef();
  const mutRefs = useRef([]);

  const n = Math.min(seq.length, 60);
  const halfH = (n * P) / 2;
  const mutSet = useMemo(() => {
    const s = new Set();
    (muts || []).forEach(m => s.add((m.position || 0) - 1));
    if (mid) for (let i = 0; i < mid.length; i++) if (mid[i] !== '|') s.add(i);
    return s;
  }, [muts, mid]);

  // Generate helix geometry data
  const { pts1, pts2 } = useMemo(() => {
    const pts1 = [], pts2 = [];
    for (let i = 0; i < n; i++) {
      const a = i * TW, y = i * P - halfH;
      pts1.push(new THREE.Vector3(R * Math.cos(a), y, R * Math.sin(a)));
      pts2.push(new THREE.Vector3(R * Math.cos(a + Math.PI), y, R * Math.sin(a + Math.PI)));
    }
    return { pts1, pts2 };
  }, [n, halfH]);

  // Backbone tube geometries
  const [tubeGeo1, tubeGeo2] = useMemo(() => {
    if (pts1.length < 2) return [null, null];
    return [
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts1), n * 8, 0.12, 12, false),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), n * 8, 0.12, 12, false),
    ];
  }, [pts1, pts2, n]);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (mat1Ref.current) mat1Ref.current.uniforms.uTime.value = t;
    if (mat2Ref.current) mat2Ref.current.uniforms.uTime.value = t;
    if (ringMatRef.current) ringMatRef.current.uniforms.uTime.value = t;
    if (ringRef.current) ringRef.current.position.y = Math.sin(t * 0.6) * halfH;
    // Mutation pulse
    mutRefs.current.forEach((r, i) => {
      if (r) {
        const s = 0.38 + Math.sin(t * 4 + i * 1.2) * 0.15;
        r.scale.setScalar(s);
      }
    });
  });

  mutRefs.current = [];

  return (
    <group ref={groupRef}>
      {/* Holographic Backbone Strand 1 */}
      {tubeGeo1 && (
        <mesh geometry={tubeGeo1}>
          <shaderMaterial ref={mat1Ref} vertexShader={HOLO_VERT} fragmentShader={HOLO_FRAG}
            uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color('#00e5a0') }, uColor2: { value: new THREE.Color('#22d3ee') } }}
            transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}
      {/* Holographic Backbone Strand 2 */}
      {tubeGeo2 && (
        <mesh geometry={tubeGeo2}>
          <shaderMaterial ref={mat2Ref} vertexShader={HOLO_VERT} fragmentShader={HOLO_FRAG}
            uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color('#3b9eff') }, uColor2: { value: new THREE.Color('#8b5cf6') } }}
            transparent side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      )}

      {/* Nucleotides + Base Pair Bonds */}
      {pts1.map((p1, i) => {
        const p2 = pts2[i];
        const isMut = mutSet.has(i);
        const b1 = seq[i] || 'N', b2 = (ref2 || '')[i] || 'N';
        const c1 = BC[b1] || '#666', c2 = BC[b2] || '#666';
        const mid3 = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
        const dir = new THREE.Vector3().subVectors(p2, p1);
        const dist = dir.length();
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());

        return (
          <group key={i}>
            {/* Strand 1 node */}
            <mesh position={p1} scale={isMut ? 0.38 : 0.2}
              ref={isMut ? el => { mutRefs.current.push(el); } : undefined}>
              <sphereGeometry args={[1, 18, 14]} />
              <meshStandardMaterial color={isMut ? '#ff2244' : c1}
                emissive={isMut ? '#ff0033' : c1}
                emissiveIntensity={isMut ? 4.0 : 1.2}
                roughness={0.15} metalness={0.3}
                transparent opacity={0.95} />
            </mesh>
            {/* Strand 2 node */}
            <mesh position={p2} scale={isMut ? 0.38 : 0.2}>
              <sphereGeometry args={[1, 18, 14]} />
              <meshStandardMaterial color={isMut ? '#ff2244' : c2}
                emissive={isMut ? '#ff0033' : c2}
                emissiveIntensity={isMut ? 4.0 : 1.2}
                roughness={0.15} metalness={0.3}
                transparent opacity={0.95} />
            </mesh>
            {/* Base pair bond */}
            <mesh position={mid3} quaternion={q} scale={[1, dist, 1]}>
              <cylinderGeometry args={[0.03, 0.03, 1, 6]} />
              <meshStandardMaterial color={isMut ? '#ff4d6a' : '#0d2240'}
                emissive={isMut ? '#ff2244' : '#0a1a35'}
                emissiveIntensity={isMut ? 1.5 : 0.2}
                transparent opacity={isMut ? 0.85 : 0.4} />
            </mesh>
            {/* Mutation shockwave ring */}
            {isMut && <ShockwaveRing position={p1} delay={i * 0.4} />}
          </group>
        );
      })}

      {/* Scanning Ring */}
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[R + 0.8, 0.025, 8, 64]} />
        <shaderMaterial ref={ringMatRef}
          vertexShader={`varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`}
          fragmentShader={RING_FRAG}
          uniforms={{ uTime: { value: 0 } }}
          transparent side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ════════════════════════════════════════════════════
   MUTATION SHOCKWAVE — Expanding ring effect
   ════════════════════════════════════════════════════ */
function ShockwaveRing({ position, delay }) {
  const ref = useRef();
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = ((clock.getElapsedTime() + delay) % 3) / 3;
    const s = 0.3 + t * 1.2;
    ref.current.scale.set(s, s, s);
    ref.current.material.opacity = (1 - t) * 0.4;
  });
  return (
    <mesh ref={ref} position={position} rotation={[Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.8, 1.0, 32]} />
      <meshBasicMaterial color="#ff4d6a" transparent depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ════════════════════════════════════════════════════
   FLOATING PARTICLES — Ambient molecular dust
   ════════════════════════════════════════════════════ */
function FloatingParticles({ count = 800 }) {
  const ref = useRef();
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 1] = (Math.random() - 0.5) * 60;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 60;
    }
    return arr;
  }, [count]);

  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.rotation.y = clock.getElapsedTime() * 0.015;
      ref.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.008) * 0.1;
    }
  });

  return (
    <points ref={ref}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={positions} count={count} itemSize={3} /></bufferGeometry>
      <pointsMaterial size={0.06} color="#00e5a0" transparent opacity={0.35} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/* ════════════════════════════════════════════════════
   HUD OVERLAY — Cinematic floating interface
   ════════════════════════════════════════════════════ */
function HUDOverlay({ seq, muts, status }) {
  const mutCount = muts?.length || 0;
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    if (mutCount === 0) return;
    const timers = [];
    muts.forEach((m, i) => {
      timers.push(setTimeout(() => {
        setAlerts(prev => [...prev, { id: i, text: `${m.type} @ pos ${m.position}`, type: m.type }]);
      }, 1500 + i * 800));
    });
    return () => timers.forEach(clearTimeout);
  }, [muts, mutCount]);

  return (
    <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', fontFamily: 'var(--mono)', overflow: 'hidden' }}>
      {/* Corner brackets */}
      {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map(pos => (
        <div key={pos} style={{
          position: 'absolute',
          [pos.includes('top') ? 'top' : 'bottom']: 12,
          [pos.includes('left') ? 'left' : 'right']: 12,
          width: 24, height: 24,
          borderColor: 'rgba(0,229,160,0.4)', borderStyle: 'solid', borderWidth: 0,
          [`border${pos.includes('top') ? 'Top' : 'Bottom'}Width`]: '2px',
          [`border${pos.includes('left') ? 'Left' : 'Right'}Width`]: '2px',
        }} />
      ))}

      {/* Top-left: System status */}
      <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3, duration: 0.8 }}
        style={{ position: 'absolute', top: 20, left: 24, fontSize: 9, letterSpacing: 2 }}>
        <div style={{ color: '#00e5a0', marginBottom: 4 }}>◆ GENOMLAB v1.0 · ACTIVE</div>
        <div style={{ color: '#5a6a82' }}>THREE.JS WebGL · GLSL PIPELINE</div>
        <div style={{ color: '#3b9eff', marginTop: 4 }}>Bazlar: {seq?.length || 0} · Varyant: {mutCount}</div>
      </motion.div>

      {/* Top-right: Analysis badge */}
      <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.5, duration: 0.8 }}
        style={{ position: 'absolute', top: 20, right: 24, textAlign: 'right', fontSize: 9, letterSpacing: 1.5 }}>
        <div style={{ color: '#8b5cf6' }}>DNA ÇİFT SARMAL ANALİZİ</div>
        <div style={{ color: '#5a6a82', marginTop: 2 }}>GRCh38/hg38 · Holografik Mod</div>
      </motion.div>

      {/* Bottom: Scanning bar */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8, duration: 0.8 }}
        style={{ position: 'absolute', bottom: 20, left: 24, right: 24 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 8, color: '#5a6a82', letterSpacing: 2, marginBottom: 6 }}>
          <span>GENOM TARAMA AKTİF</span>
          <span>{mutCount > 0 ? `${mutCount} MUTASYON TESPİT EDİLDİ` : 'TARAMA TAMAMLANDI'}</span>
        </div>
        <div style={{ height: 2, background: 'rgba(0,229,160,0.1)', borderRadius: 1, overflow: 'hidden' }}>
          <motion.div
            initial={{ width: '0%' }}
            animate={{ width: '100%' }}
            transition={{ duration: 3, ease: 'easeInOut' }}
            style={{ height: '100%', background: 'linear-gradient(90deg, #00e5a0, #3b9eff, #8b5cf6)', borderRadius: 1 }}
          />
        </div>
      </motion.div>

      {/* Mutation alerts */}
      <div style={{ position: 'absolute', bottom: 60, right: 24, display: 'flex', flexDirection: 'column', gap: 6, alignItems: 'flex-end' }}>
        <AnimatePresence>
          {alerts.map(a => (
            <motion.div key={a.id}
              initial={{ opacity: 0, x: 40, scale: 0.8 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.5 }}
              style={{
                fontSize: 9, padding: '5px 12px', borderRadius: 4, letterSpacing: 1,
                background: 'rgba(255,77,106,0.12)', border: '1px solid rgba(255,77,106,0.3)',
                color: '#ff4d6a', backdropFilter: 'blur(4px)',
              }}>
              ⚠ MUTATION: {a.text}
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Legend */}
      <div style={{ position: 'absolute', top: '50%', right: 20, transform: 'translateY(-50%)', display: 'flex', flexDirection: 'column', gap: 8, fontSize: 8 }}>
        {[['A', '#00e5a0'], ['T', '#ff4d6a'], ['C', '#3b9eff'], ['G', '#8b5cf6']].map(([b, c]) => (
          <div key={b} style={{ display: 'flex', alignItems: 'center', gap: 6, color: c, letterSpacing: 1 }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: c, boxShadow: `0 0 6px ${c}` }} />{b}
          </div>
        ))}
      </div>
    </div>
  );
}

/* ════════════════════════════════════════════════════
   MAIN COMPONENT — Cinematic AAA Genome Viewer
   ════════════════════════════════════════════════════ */
export default function DNAViewer3D({ sequence1 = '', sequence2 = '', mutations = [], midline = '' }) {
  const seq = (sequence1 || 'ACGTACGTCGTACGTTACGTACGT').toUpperCase();
  const ref2 = (sequence2 || 'ACGTACGTACGTACGTACGTACGT').toUpperCase();
  const mutCount = mutations?.length || 0;

  return (
    <div className="panel" style={{ marginTop: 0, overflow: 'hidden' }}>
      <div className="panel-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div className="panel-dot" style={{ background: '#8b5cf6' }} />
          <div className="panel-title">3D Holografik DNA Görselleştirme</div>
          <div className="panel-subtitle">React Three Fiber · GLSL · PostProcessing</div>
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', height: 700, background: '#020408' }}>
        <Canvas camera={{ position: [8, 3, 10], fov: 55 }} dpr={[1, 2]}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.5 }}
          onCreated={({ gl }) => { gl.setClearColor('#020408'); }}>
          <fog attach="fog" args={['#020408', 25, 80]} />

          {/* Lighting — cinematic 3-point */}
          <ambientLight intensity={0.4} color="#334466" />
          <pointLight position={[6, 18, 6]} color="#00e5a0" intensity={4} distance={80} />
          <pointLight position={[-6, -12, 10]} color="#3b9eff" intensity={3} distance={80} />
          <pointLight position={[0, 0, -10]} color="#8b5cf6" intensity={2} distance={60} />
          <spotLight position={[0, 25, 0]} angle={0.5} penumbra={0.8} color="#ffffff" intensity={1.5} />

          {/* DNA */}
          <DNAHelix seq={seq} ref2={ref2} muts={mutations} mid={midline} />

          {/* Particles */}
          <FloatingParticles count={1000} />
          <Stars radius={80} depth={60} count={2000} factor={3} saturation={0.2} fade speed={0.5} />

          {/* Camera */}
          <OrbitControls
            autoRotate autoRotateSpeed={0.4}
            enableDamping dampingFactor={0.03}
            maxDistance={35} minDistance={5}
            maxPolarAngle={Math.PI * 0.85} minPolarAngle={Math.PI * 0.15}
          />
        </Canvas>

        {/* HUD Overlay */}
        <HUDOverlay seq={seq} muts={mutations} />
      </div>

      <div className="panel-footer" style={{ display: 'flex', gap: 24, fontSize: 10, color: 'var(--text3)', fontFamily: 'var(--mono)' }}>
        <span>🧬 Bazlar: {Math.min(seq.length, 60)}</span>
        <span>⚠ Mutasyonlar: <span style={{ color: mutCount > 0 ? '#ff4d6a' : '#00e5a0' }}>{mutCount}</span></span>
        <span>🎮 Sürükle: Döndür · Kaydır: Yakınlaştır · PostFX: Bloom + ChromAb</span>
      </div>
    </div>
  );
}
