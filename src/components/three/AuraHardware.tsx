import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { ProceduralTextureSet } from './proceduralTextures';

export interface HardwareAnimationTargets {
  lidOpen: number;
  budLevitation: number;
  budSpread: number;
  budShowcaseAngle: number;
  neonGlow: number;
  aiPulse: number;
  caseVisibleYOffset: number;
  studioDockedLayout: number;
}

interface AuraHardwareProps {
  textures: ProceduralTextureSet;
  targetsRef: React.MutableRefObject<HardwareAnimationTargets>;
  castShadow: boolean;
}

const _cyanColor = new THREE.Color('#00F0FF');
const _violetColor = new THREE.Color('#8A2BE2');
const _amberColor = new THREE.Color('#FF6B00');
const _daylightRingColor = new THREE.Color('#9AA3AD');
const _blendedLed = new THREE.Color();
const _blendedStemLed = new THREE.Color();

/**
 * Builds a closed rounded-rectangle TubeGeometry perimeter ring that hugs the charging case seam.
 */
function createPerimeterRingGeometry(
  width: number,
  depth: number,
  cornerRadius: number,
  tubeRadius: number
): THREE.TubeGeometry {
  const hw = width / 2;
  const hd = depth / 2;
  const r = cornerRadius;
  const pts: THREE.Vector3[] = [];
  const arcSteps = 10;

  const corners = [
    { cx: hw - r, cz: hd - r, start: 0, end: Math.PI / 2 },
    { cx: -hw + r, cz: hd - r, start: Math.PI / 2, end: Math.PI },
    { cx: -hw + r, cz: -hd + r, start: Math.PI, end: Math.PI * 1.5 },
    { cx: hw - r, cz: -hd + r, start: Math.PI * 1.5, end: Math.PI * 2 },
  ];

  for (const c of corners) {
    for (let i = 0; i <= arcSteps; i++) {
      const a = c.start + (c.end - c.start) * (i / arcSteps);
      pts.push(new THREE.Vector3(c.cx + Math.cos(a) * r, 0, c.cz + Math.sin(a) * r));
    }
  }

  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal', 0.2);
  return new THREE.TubeGeometry(curve, 96, tubeRadius, 12, true);
}

/**
 * Builds an ergonomic acoustic chamber profile via LatheGeometry.
 */
function createEarbudBodyGeometry(): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const segments = 24;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const angle = t * Math.PI;
    // Slight teardrop contour wider near the driver crown, tapering softly toward nozzle side
    const radius = Math.sin(angle) * (0.245 + 0.045 * Math.sin(t * Math.PI * 1.15));
    const y = -Math.cos(angle) * 0.27;
    points.push(new THREE.Vector2(Math.max(0.002, radius), y));
  }
  const geo = new THREE.LatheGeometry(points, 36);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a realistic flanged soft-touch silicone ear tip via LatheGeometry.
 */
function createSiliconeTipGeometry(): THREE.LatheGeometry {
  const pts = [
    new THREE.Vector2(0.068, 0.0),
    new THREE.Vector2(0.088, 0.03),
    new THREE.Vector2(0.142, 0.065),
    new THREE.Vector2(0.172, 0.125),
    new THREE.Vector2(0.165, 0.185),
    new THREE.Vector2(0.126, 0.235),
    new THREE.Vector2(0.072, 0.255),
    new THREE.Vector2(0.052, 0.242),
    new THREE.Vector2(0.052, 0.17),
  ];
  const geo = new THREE.LatheGeometry(pts, 32);
  geo.computeVertexNormals();
  return geo;
}

interface EarbudProps {
  side: 'left' | 'right';
  materials: HardwareMaterials;
  geometries: HardwareGeometries;
  castShadow: boolean;
}

interface HardwareMaterials {
  titaniumMatte: THREE.MeshPhysicalMaterial;
  titaniumPolished: THREE.MeshPhysicalMaterial;
  obsidianSatin: THREE.MeshStandardMaterial;
  siliconeTip: THREE.MeshStandardMaterial;
  acousticMesh: THREE.MeshStandardMaterial;
  goldContacts: THREE.MeshStandardMaterial;
  caseLedRing: THREE.MeshStandardMaterial;
  stemLedStrip: THREE.MeshStandardMaterial;
  driverAccentRing: THREE.MeshStandardMaterial;
}

interface HardwareGeometries {
  perimeterRing: THREE.TubeGeometry;
  earbudBody: THREE.LatheGeometry;
  siliconeTip: THREE.LatheGeometry;
  dispose: () => void;
}

function AuraEarbud({ side, materials, geometries, castShadow }: EarbudProps) {
  const mirror = side === 'left' ? -1 : 1;

  return (
    <group>
      {/* 1. Primary sculpted ergonomic acoustic chamber */}
      <mesh
        geometry={geometries.earbudBody}
        material={materials.titaniumMatte}
        scale={[0.96, 1.0, 1.12]}
        castShadow={castShadow}
        receiveShadow={castShadow}
      />

      {/* 2. Outer precision acoustic driver faceplate housing */}
      <mesh
        position={[mirror * 0.19, 0.02, 0.03]}
        rotation={[0, 0, mirror * -Math.PI / 2]}
        material={materials.obsidianSatin}
        castShadow={castShadow}
      >
        <cylinderGeometry args={[0.165, 0.178, 0.08, 32]} />
      </mesh>

      {/* 3. Metallic micro-perforated acoustic driver mesh */}
      <mesh
        position={[mirror * 0.232, 0.02, 0.03]}
        rotation={[0, 0, mirror * -Math.PI / 2]}
        material={materials.acousticMesh}
      >
        <cylinderGeometry args={[0.148, 0.148, 0.012, 32]} />
      </mesh>

      {/* 4. Chamfered driver accent ring (Torus) */}
      <mesh
        position={[mirror * 0.232, 0.02, 0.03]}
        rotation={[0, Math.PI / 2, 0]}
        material={materials.driverAccentRing}
      >
        <torusGeometry args={[0.156, 0.012, 16, 48]} />
      </mesh>

      {/* 5. Tapered ergonomic blade stem */}
      <group position={[mirror * 0.11, -0.34, -0.02]} rotation={[0.1, 0, mirror * -0.14]}>
        <RoundedBox
          args={[0.115, 0.56, 0.145]}
          radius={0.048}
          smoothness={6}
          material={materials.titaniumMatte}
          castShadow={castShadow}
          receiveShadow={castShadow}
        />

        {/* 6. Capacitive touch groove on outer face */}
        <mesh
          position={[mirror * 0.056, 0.04, 0]}
          material={materials.obsidianSatin}
        >
          <boxGeometry args={[0.012, 0.24, 0.052]} />
        </mesh>

        {/* 7. Glowing optical LED light-guide blade along front stem edge */}
        <mesh
          position={[mirror * 0.032, 0.0, 0.072]}
          material={materials.stemLedStrip}
        >
          <boxGeometry args={[0.018, 0.34, 0.012]} />
        </mesh>

        {/* 8. Lower beamforming voice-pickup microphone ring */}
        <mesh
          position={[0, -0.278, 0]}
          rotation={[Math.PI / 2, 0, 0]}
          material={materials.titaniumPolished}
        >
          <torusGeometry args={[0.042, 0.008, 12, 24]} />
        </mesh>

        {/* 9. Twin flush gold magnetic charging contacts */}
        <mesh position={[-mirror * 0.058, -0.19, 0.024]} rotation={[0, 0, Math.PI / 2]} material={materials.goldContacts}>
          <cylinderGeometry args={[0.018, 0.018, 0.01, 16]} />
        </mesh>
        <mesh position={[-mirror * 0.058, -0.19, -0.024]} rotation={[0, 0, Math.PI / 2]} material={materials.goldContacts}>
          <cylinderGeometry args={[0.018, 0.018, 0.01, 16]} />
        </mesh>
      </group>

      {/* 10. Upper feed-forward ANC microphone acoustic vent */}
      <group position={[mirror * 0.04, 0.23, 0.08]} rotation={[0.45, 0, mirror * -0.25]}>
        <mesh material={materials.titaniumPolished}>
          <cylinderGeometry args={[0.044, 0.048, 0.025, 20]} />
        </mesh>
        <mesh position={[0, 0.014, 0]} material={materials.acousticMesh}>
          <cylinderGeometry args={[0.034, 0.034, 0.006, 20]} />
        </mesh>
      </group>

      {/* 11. Angled acoustic sound nozzle + soft-touch matte silicone ear tip */}
      <group
        position={[-mirror * 0.16, 0.02, 0.11]}
        rotation={[0.32, mirror * -0.32, mirror * Math.PI / 2.25]}
      >
        <mesh material={materials.obsidianSatin}>
          <cylinderGeometry args={[0.068, 0.082, 0.13, 24]} />
        </mesh>
        <mesh
          position={[0, 0.03, 0]}
          geometry={geometries.siliconeTip}
          material={materials.siliconeTip}
          castShadow={castShadow}
        />
        {/* Inner ear nozzle protective metallic mesh */}
        <mesh position={[0, 0.16, 0]} material={materials.acousticMesh}>
          <cylinderGeometry args={[0.05, 0.05, 0.008, 20]} />
        </mesh>
      </group>
    </group>
  );
}

export function AuraHardware({ textures, targetsRef, castShadow }: AuraHardwareProps) {
  const caseRootRef = useRef<THREE.Group>(null);
  const lidPivotRef = useRef<THREE.Group>(null);
  const leftBudRef = useRef<THREE.Group>(null);
  const rightBudRef = useRef<THREE.Group>(null);

  // Smoothed internal animation scalars (zero GC)
  const animState = useRef({
    lidOpen: 0,
    budLevitation: 0,
    budSpread: 0,
    budShowcaseAngle: 0,
    neonGlow: 0,
    aiPulse: 0,
    caseY: 0,
    studioDocked: 0,
  });

  const geometries = useMemo<HardwareGeometries>(() => {
    const perimeterRing = createPerimeterRingGeometry(2.43, 1.54, 0.25, 0.017);
    const earbudBody = createEarbudBodyGeometry();
    const siliconeTip = createSiliconeTipGeometry();
    return {
      perimeterRing,
      earbudBody,
      siliconeTip,
      dispose: () => {
        perimeterRing.dispose();
        earbudBody.dispose();
        siliconeTip.dispose();
      },
    };
  }, []);

  const materials = useMemo<HardwareMaterials>(() => {
    const titaniumMatte = new THREE.MeshPhysicalMaterial({
      color: '#B8B5AE',
      metalness: 0.82,
      roughness: 0.34,
      roughnessMap: textures.brushedTitaniumRoughness,
      bumpMap: textures.brushedTitaniumBump,
      bumpScale: 0.004,
      clearcoat: 0.16,
      clearcoatRoughness: 0.28,
      anisotropy: 0.55,
      envMapIntensity: 1.15,
    });

    const titaniumPolished = new THREE.MeshPhysicalMaterial({
      color: '#D9D8D3',
      metalness: 0.96,
      roughness: 0.12,
      clearcoat: 0.35,
      envMapIntensity: 1.4,
    });

    const obsidianSatin = new THREE.MeshStandardMaterial({
      color: '#191B1F',
      metalness: 0.28,
      roughness: 0.62,
      envMapIntensity: 0.8,
    });

    const siliconeTip = new THREE.MeshStandardMaterial({
      color: '#15171A',
      metalness: 0.02,
      roughness: 0.82,
      envMapIntensity: 0.4,
    });

    const acousticMesh = new THREE.MeshStandardMaterial({
      color: '#8E949E',
      map: textures.acousticMeshColor,
      bumpMap: textures.acousticMeshBump,
      bumpScale: 0.015,
      metalness: 0.72,
      roughness: 0.38,
      envMapIntensity: 1.0,
    });

    const goldContacts = new THREE.MeshStandardMaterial({
      color: '#D4AF37',
      metalness: 0.95,
      roughness: 0.18,
      envMapIntensity: 1.3,
    });

    const caseLedRing = new THREE.MeshStandardMaterial({
      color: '#A5B0BA',
      emissive: new THREE.Color('#00F0FF'),
      emissiveIntensity: 0.08,
      metalness: 0.3,
      roughness: 0.22,
      toneMapped: false,
    });

    const stemLedStrip = new THREE.MeshStandardMaterial({
      color: '#8E98A4',
      emissive: new THREE.Color('#00F0FF'),
      emissiveIntensity: 0.05,
      metalness: 0.2,
      roughness: 0.2,
      toneMapped: false,
    });

    const driverAccentRing = new THREE.MeshStandardMaterial({
      color: '#C7CCD4',
      emissive: new THREE.Color('#8A2BE2'),
      emissiveIntensity: 0.0,
      metalness: 0.92,
      roughness: 0.16,
      toneMapped: false,
    });

    return {
      titaniumMatte,
      titaniumPolished,
      obsidianSatin,
      siliconeTip,
      acousticMesh,
      goldContacts,
      caseLedRing,
      stemLedStrip,
      driverAccentRing,
    };
  }, [textures]);

  useEffect(() => {
    return () => {
      geometries.dispose();
      Object.values(materials).forEach((m) => m.dispose());
    };
  }, [geometries, materials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const target = targetsRef.current;
    const cur = animState.current;

    cur.lidOpen = THREE.MathUtils.damp(cur.lidOpen, target.lidOpen, 5.5, dt);
    cur.budLevitation = THREE.MathUtils.damp(cur.budLevitation, target.budLevitation, 4.8, dt);
    cur.budSpread = THREE.MathUtils.damp(cur.budSpread, target.budSpread, 4.8, dt);
    cur.budShowcaseAngle = THREE.MathUtils.damp(cur.budShowcaseAngle, target.budShowcaseAngle, 4.5, dt);
    cur.neonGlow = THREE.MathUtils.damp(cur.neonGlow, target.neonGlow, 5.0, dt);
    cur.aiPulse = THREE.MathUtils.damp(cur.aiPulse, target.aiPulse, 4.5, dt);
    cur.caseY = THREE.MathUtils.damp(cur.caseY, target.caseVisibleYOffset, 5.0, dt);
    cur.studioDocked = THREE.MathUtils.damp(cur.studioDocked, target.studioDockedLayout, 5.0, dt);

    // Subtle organic hover when levitating
    const floatWave = Math.sin(t * 2.1) * 0.045 * cur.budLevitation;
    const floatWaveAlt = Math.sin(t * 2.1 + 1.25) * 0.045 * cur.budLevitation;

    if (caseRootRef.current) {
      caseRootRef.current.position.y = cur.caseY;
    }

    // Smooth magnetic clamshell lid rotation around rear hinge
    if (lidPivotRef.current) {
      lidPivotRef.current.rotation.x = -cur.lidOpen * 1.76;
    }

    // Position Left & Right Earbuds seamlessly across Docked -> Levitating -> Stage 5 Studio Desk Display
    const studioOffset = cur.studioDocked;
    if (leftBudRef.current) {
      const dockedX = -0.56;
      const levX = -0.56 - cur.budSpread * 0.42;
      const studioX = -1.68;

      const dockedY = 0.56;
      const levY = dockedY + cur.budLevitation * 1.18 + floatWave;
      const studioY = 0.62;

      const dockedZ = 0.04;
      const levZ = 0.04 + cur.budLevitation * 0.24;
      const studioZ = 0.52;

      leftBudRef.current.position.set(
        THREE.MathUtils.lerp(levX, studioX, studioOffset),
        THREE.MathUtils.lerp(levY, studioY, studioOffset),
        THREE.MathUtils.lerp(levZ, studioZ, studioOffset)
      );

      const yaw = THREE.MathUtils.lerp(
        0.15 + cur.budShowcaseAngle * 0.52 + Math.sin(t * 0.9) * 0.06 * cur.budLevitation,
        0.58,
        studioOffset
      );
      const pitch = THREE.MathUtils.lerp(
        -0.08 + cur.budLevitation * 0.14,
        0.18,
        studioOffset
      );
      const roll = THREE.MathUtils.lerp(
        0.04 + cur.budLevitation * 0.16,
        -0.12,
        studioOffset
      );
      leftBudRef.current.rotation.set(pitch, yaw, roll);
    }

    if (rightBudRef.current) {
      const dockedX = 0.56;
      const levX = 0.56 + cur.budSpread * 0.42;
      const studioX = 1.68;

      const dockedY = 0.56;
      const levY = dockedY + cur.budLevitation * 1.18 + floatWaveAlt;
      const studioY = 0.62;

      const dockedZ = 0.04;
      const levZ = 0.04 + cur.budLevitation * 0.24;
      const studioZ = 0.52;

      rightBudRef.current.position.set(
        THREE.MathUtils.lerp(levX, studioX, studioOffset),
        THREE.MathUtils.lerp(levY, studioY, studioOffset),
        THREE.MathUtils.lerp(levZ, studioZ, studioOffset)
      );

      const yaw = THREE.MathUtils.lerp(
        -0.15 - cur.budShowcaseAngle * 0.85 - Math.sin(t * 0.9 + 0.8) * 0.06 * cur.budLevitation,
        -0.78,
        studioOffset
      );
      const pitch = THREE.MathUtils.lerp(
        -0.08 + cur.budLevitation * 0.1,
        0.14,
        studioOffset
      );
      const roll = THREE.MathUtils.lerp(
        -0.04 - cur.budLevitation * 0.14,
        0.14,
        studioOffset
      );
      rightBudRef.current.rotation.set(pitch, yaw, roll);
    }

    // Dynamic LED ring & stem illumination (Daylight quiet vs AI Iridescent vs Neon Night)
    const activeGlow = Math.max(cur.neonGlow, cur.aiPulse * 0.85);
    const wave = 0.5 + 0.5 * Math.sin(t * 2.2);
    const wave2 = 0.5 + 0.5 * Math.cos(t * 1.65);

    _blendedLed.copy(_cyanColor).lerp(_violetColor, wave * 0.65);
    if (cur.aiPulse > 0.15) {
      _blendedLed.lerp(_amberColor, wave2 * 0.28 * cur.aiPulse);
    }

    _blendedStemLed.copy(_violetColor).lerp(_cyanColor, 0.35 + wave * 0.65);

    materials.caseLedRing.emissive.copy(_blendedLed);
    materials.caseLedRing.color.copy(_daylightRingColor).lerp(_blendedLed, activeGlow);
    materials.caseLedRing.emissiveIntensity = 0.04 + activeGlow * (2.6 + Math.sin(t * 3.4) * 0.35);

    materials.stemLedStrip.emissive.copy(_blendedStemLed);
    materials.stemLedStrip.color.copy(_daylightRingColor).lerp(_blendedStemLed, activeGlow);
    materials.stemLedStrip.emissiveIntensity = 0.02 + activeGlow * (2.4 + Math.cos(t * 3.0) * 0.3);

    materials.driverAccentRing.emissive.copy(_blendedLed);
    materials.driverAccentRing.emissiveIntensity = activeGlow * 0.85;
  });

  return (
    <group>
      {/* Smart Charging Case Assembly (bottom flush at y = 0) */}
      <group ref={caseRootRef}>
        {/* 1. Lower matte-titanium shell */}
        <RoundedBox
          args={[2.45, 0.56, 1.56]}
          radius={0.24}
          smoothness={8}
          position={[0, 0.28, 0]}
          material={materials.titaniumMatte}
          castShadow={castShadow}
          receiveShadow={castShadow}
        />

        {/* 2. Inner dark anodized obsidian cradle deck */}
        <RoundedBox
          args={[2.24, 0.08, 1.36]}
          radius={0.03}
          smoothness={4}
          position={[0, 0.535, 0]}
          material={materials.obsidianSatin}
          receiveShadow={castShadow}
        />

        {/* 3. Sculpted Left & Right earbud charging bay wells */}
        <mesh position={[-0.56, 0.562, 0.04]} material={materials.siliconeTip}>
          <cylinderGeometry args={[0.31, 0.25, 0.04, 32]} />
        </mesh>
        <mesh position={[0.56, 0.562, 0.04]} material={materials.siliconeTip}>
          <cylinderGeometry args={[0.31, 0.25, 0.04, 32]} />
        </mesh>

        {/* 4. Precision gold-plated Pogo charging pins */}
        {[-0.62, -0.5, 0.5, 0.62].map((px, i) => (
          <mesh key={i} position={[px, 0.582, 0.04]} material={materials.goldContacts}>
            <cylinderGeometry args={[0.022, 0.022, 0.03, 16]} />
          </mesh>
        ))}

        {/* 5. Continuous Glowing LED Perimeter Status Ring hugging the case seam */}
        <mesh
          position={[0, 0.56, 0]}
          geometry={geometries.perimeterRing}
          material={materials.caseLedRing}
        />

        {/* 6. Front signature LED Status Torus Ring */}
        <mesh position={[0, 0.34, 0.782]} material={materials.caseLedRing}>
          <torusGeometry args={[0.072, 0.013, 14, 36]} />
        </mesh>
        <mesh position={[0, 0.34, 0.778]} material={materials.obsidianSatin}>
          <circleGeometry args={[0.062, 24]} />
        </mesh>

        {/* 7. Machined rear titanium-chrome barrel hinge */}
        <mesh
          position={[0, 0.56, -0.775]}
          rotation={[0, 0, Math.PI / 2]}
          material={materials.titaniumPolished}
          castShadow={castShadow}
        >
          <cylinderGeometry args={[0.055, 0.055, 1.05, 24]} />
        </mesh>

        {/* 8. Recessed USB-C charging port on bottom-front chamfer */}
        <group position={[0, 0.14, 0.775]}>
          <RoundedBox args={[0.34, 0.095, 0.03]} radius={0.04} smoothness={4} material={materials.titaniumPolished} />
          <RoundedBox args={[0.28, 0.058, 0.035]} radius={0.025} smoothness={4} material={materials.siliconeTip} />
        </group>

        {/* 9. Articulated Magnetic Clamshell Upper Lid (pivots cleanly at rear hinge) */}
        <group ref={lidPivotRef} position={[0, 0.56, -0.74]}>
          <group position={[0, 0.185, 0.74]}>
            {/* Outer matte-titanium lid dome */}
            <RoundedBox
              args={[2.45, 0.37, 1.56]}
              radius={0.18}
              smoothness={8}
              material={materials.titaniumMatte}
              castShadow={castShadow}
              receiveShadow={castShadow}
            />
            {/* Interior soft-touch dark charcoal lid liner */}
            <RoundedBox
              args={[2.22, 0.04, 1.34]}
              radius={0.015}
              smoothness={4}
              position={[0, -0.17, 0]}
              material={materials.obsidianSatin}
            />
            {/* Minimal engraved acoustic emblem ring on top of lid */}
            <mesh position={[0, 0.186, 0]} rotation={[-Math.PI / 2, 0, 0]} material={materials.titaniumPolished}>
              <ringGeometry args={[0.22, 0.242, 48]} />
            </mesh>
            {/* Subtle glowing inner crown ring visible when top-down or neon mode */}
            <mesh position={[0, 0.187, 0]} rotation={[Math.PI / 2, 0, 0]} material={materials.caseLedRing}>
              <torusGeometry args={[0.14, 0.008, 12, 48]} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Left & Right Procedural Wireless Earbuds */}
      <group ref={leftBudRef} position={[-0.56, 0.56, 0.04]}>
        <AuraEarbud side="left" materials={materials} geometries={geometries} castShadow={castShadow} />
      </group>
      <group ref={rightBudRef} position={[0.56, 0.56, 0.04]}>
        <AuraEarbud side="right" materials={materials} geometries={geometries} castShadow={castShadow} />
      </group>
    </group>
  );
}
