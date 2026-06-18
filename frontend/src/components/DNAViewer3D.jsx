import { useRef, useMemo, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, Float, PerspectiveCamera, Points, PointMaterial, Text } from '@react-three/drei';
import * as THREE from 'three';
import { motion, AnimatePresence } from 'framer-motion';

/* ════════════════════════════════════════════════════
   GLSL SHADERS — AAA Quality Holographic FX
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
    float fresnel = pow(1.0 - abs(dot(viewDir, vNorm)), 3.0);
    
    // Data flow effect
    float flow = sin(vUv.x * 60.0 - uTime * 3.5) * 0.5 + 0.5;
    flow = smoothstep(0.2, 0.8, flow);
    
    // Grid overlay
    float gridY = abs(sin(vWorldPos.y * 35.0)) * 0.05;
    float gridX = abs(sin(vWorldPos.x * 35.0)) * 0.05;
    
    // Scanning bar
    float scan = sin(vWorldPos.y * 8.0 - uTime * 1.5) * 0.5 + 0.5;
    scan = pow(scan, 8.0) * 0.4;

    vec3 col = mix(uColor, uColor2, fresnel * 0.7 + flow * 0.15);
    col += uColor2 * fresnel * 0.8; // Rim light
    col += vec3(0.0, 1.0, 0.8) * scan; // Scan color
    
    float alpha = 0.18 + fresnel * 0.82 + scan + gridY + gridX;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
  }
`;

/* ════════════════════════════════════════════════════
   DNA HELIX — Procedural Leonardo-style Architecture
   ════════════════════════════════════════════════════ */
function DNAHelix({ seq, ref2, muts, mid }) {
  const groupRef = useRef();
  
  const n = Math.min(seq.length, 70);
  const R = 2.4, P = 0.52, TW = (2 * Math.PI) / 10.5;
  const halfH = (n * P) / 2;

  const mutSet = useMemo(() => {
    const s = new Set();
    (muts || []).forEach(m => s.add((m.position || 0) - 1));
    return s;
  }, [muts]);

  // Points for backbone
  const { pts1, pts2 } = useMemo(() => {
    const p1 = [], p2 = [];
    for (let i = 0; i < n; i++) {
      const a = i * TW, y = i * P - halfH;
      p1.push(new THREE.Vector3(R * Math.cos(a), y, R * Math.sin(a)));
      p2.push(new THREE.Vector3(R * Math.cos(a + Math.PI), y, R * Math.sin(a + Math.PI)));
    }
    return { pts1: p1, pts2: p2 };
  }, [n, halfH]);

  // Tube Geometries
  const [tubeGeo1, tubeGeo2] = useMemo(() => {
    if (pts1.length < 2) return [null, null];
    return [
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts1), n * 8, 0.1, 12, false),
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts2), n * 8, 0.1, 12, false),
    ];
  }, [pts1, pts2, n]);

  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    if (groupRef.current) groupRef.current.rotation.y = t * 0.18;
  });

  const BC = { A: '#00e5a0', T: '#ff4d6a', C: '#3b9eff', G: '#8b5cf6', '-': '#333' };

  return (
    <group ref={groupRef}>
      {/* Backbones */}
      <mesh geometry={tubeGeo1}>
        <shaderMaterial 
          vertexShader={HOLO_VERT} 
          fragmentShader={HOLO_FRAG} 
          transparent 
          uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color('#3b9eff') }, uColor2: { value: new THREE.Color('#00e5a0') } }}
          onBeforeCompile={(s) => (s.uniforms.uTime = { value: 0 })}
          onUpdate={(m) => (m.uniforms.uTime.value = performance.now() / 1000)}
        />
      </mesh>
      <mesh geometry={tubeGeo2}>
        <shaderMaterial 
          vertexShader={HOLO_VERT} 
          fragmentShader={HOLO_FRAG} 
          transparent 
          uniforms={{ uTime: { value: 0 }, uColor: { value: new THREE.Color('#00e5a0') }, uColor2: { value: new THREE.Color('#22d3ee') } }}
          onBeforeCompile={(s) => (s.uniforms.uTime = { value: 0 })}
          onUpdate={(m) => (m.uniforms.uTime.value = performance.now() / 1000)}
        />
      </mesh>

      {/* Base Pairs & Nucleotides */}
      {pts1.map((p1, i) => {
        const p2 = pts2[i];
        const isMut = mutSet.has(i);
        const b1 = seq[i] || 'N', b2 = ref2[i] || 'N';
        const color1 = BC[b1] || '#666';
        const color2 = BC[b2] || '#666';

        return (
          <group key={i}>
            {/* Connector - High detail skeletal look */}
            <mesh position={[ (p1.x + p2.x) / 2, (p1.y + p2.y) / 2, (p1.z + p2.z) / 2 ]} rotation={[0, 0, Math.atan2(p2.y - p1.y, p2.x - p1.x)]}>
              <cylinderGeometry args={[0.02, 0.02, p1.distanceTo(p2), 6]} />
              <meshBasicMaterial color={isMut ? '#ff4d6a' : '#555'} transparent opacity={isMut ? 0.8 : 0.2} />
            </mesh>

            {/* Nucleotide Spheres with inner glow */}
            <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
              <mesh position={p1}>
                <sphereGeometry args={[isMut ? 0.16 : 0.1, 16, 16]} />
                <meshStandardMaterial 
                  color={isMut ? '#ff4d6a' : color1} 
                  emissive={isMut ? '#ff4d6a' : color1} 
                  emissiveIntensity={isMut ? 5 : 1}
                  roughness={0.1}
                />
                {isMut && <pointLight color="#ff4d6a" intensity={0.5} distance={2} />}
              </mesh>
              <mesh position={p2}>
                <sphereGeometry args={[isMut ? 0.16 : 0.1, 16, 16]} />
                <meshStandardMaterial 
                  color={isMut ? '#ff4d6a' : color2} 
                  emissive={isMut ? '#ff4d6a' : color2} 
                  emissiveIntensity={isMut ? 5 : 1}
                  roughness={0.1}
                />
              </mesh>
            </Float>

            {/* Mutation Ring Overlay */}
            {isMut && (
              <mesh position={[(p1.x+p2.x)/2, p1.y, (p1.z+p2.z)/2]} rotation={[Math.PI/2, 0, 0]}>
                <torusGeometry args={[1.2, 0.02, 8, 32]} />
                <meshBasicMaterial color="#ff4d6a" transparent opacity={0.4} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}

function DataClouds() {
  const count = 1000;
  const points = useMemo(() => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      p[i*3] = (Math.random() - 0.5) * 15;
      p[i*3+1] = (Math.random() - 0.5) * 20;
      p[i*3+2] = (Math.random() - 0.5) * 15;
    }
    return p;
  }, []);

  const ref = useRef();
  useFrame((state) => {
    ref.current.rotation.y = state.clock.getElapsedTime() * 0.05;
  });

  return (
    <Points ref={ref} positions={points} stride={3}>
      <PointMaterial transparent color="#3b9eff" size={0.05} sizeAttenuation={true} depthWrite={false} opacity={0.3} />
    </Points>
  );
}

function ScanningBeam() {
  const mesh = useRef();
  useFrame((state) => {
    const t = state.clock.getElapsedTime();
    mesh.current.position.y = Math.sin(t * 0.8) * 10;
  });

  return (
    <mesh ref={mesh} rotation={[Math.PI / 2, 0, 0]}>
      <planeGeometry args={[15, 15]} />
      <meshBasicMaterial color="#00e5a0" transparent opacity={0.03} side={THREE.DoubleSide} />
    </mesh>
  );
}

export default function DNAViewer3D({ sequence1, sequence2, mutations, midline }) {
  const [hovered, setHovered] = useState(null);

  return (
    <div className="dna-viewer-3d" style={{ height: '500px', width: '100%', position: 'relative', background: '#05080f', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border)' }}>
      <div style={{ position: 'absolute', top: 16, left: 16, zIndex: 10, pointerEvents: 'none' }}>
        <h4 style={{ margin: 0, color: 'var(--text)', fontSize: 14, letterSpacing: 2 }}>GENOMIC ARCHITECTURE</h4>
        <div style={{ fontSize: 10, color: 'var(--accent)', marginTop: 4 }}>LIVE RENDERING · 60 FPS</div>
      </div>

      <Canvas shadows dpr={[1, 2]}>
        <PerspectiveCamera makeDefault position={[0, 0, 15]} fov={40} />
        <ambientLight intensity={0.2} />
        <pointLight position={[10, 10, 10]} intensity={1} color="#3b9eff" />
        <pointLight position={[-10, -10, -10]} intensity={0.5} color="#8b5cf6" />
        
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        
        <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.2}>
          <DNAHelix seq={sequence1 || ""} ref2={sequence2 || ""} muts={mutations} mid={midline} />
        </Float>

        <DataClouds />
        <ScanningBeam />

        <OrbitControls enableZoom={true} enablePan={false} autoRotate autoRotateSpeed={0.5} />
      </Canvas>

      <div style={{ position: 'absolute', bottom: 16, right: 16, zIndex: 10, display: 'flex', gap: 12 }}>
        {Object.entries({ A: '#00e5a0', T: '#ff4d6a', C: '#3b9eff', G: '#8b5cf6' }).map(([k, v]) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 10, color: 'var(--text3)' }}>
            <div style={{ width: 8, height: 8, borderRadius: '50%', background: v }} />
            {k}
          </div>
        ))}
      </div>
      
      {/* Legend for mutations */}
      <div style={{ position: 'absolute', bottom: 16, left: 16, zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, background: 'rgba(255, 77, 106, 0.1)', padding: '6px 12px', borderRadius: '20px', border: '1px solid rgba(255, 77, 106, 0.3)' }}>
          <div style={{ width: 10, height: 10, borderRadius: '50%', background: '#ff4d6a', boxShadow: '0 0 10px #ff4d6a' }} />
          <span style={{ fontSize: 10, color: '#ff4d6a', fontWeight: 'bold' }}>DETECTED MUTATIONS</span>
        </div>
      </div>
    </div>
  );
}
