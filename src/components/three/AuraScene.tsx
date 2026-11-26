import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ScrollChoreographyState } from '../../types/scene';
import { AuraHardware, HardwareAnimationTargets } from './AuraHardware';
import { NeuralAura } from './NeuralAura';
import { createProceduralTextures, detectSoftwareWebGL } from './proceduralTextures';

interface AuraSceneProps {
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
}

// Module-scope reusable scratch objects (Zero GC in useFrame)
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 0.35, 0);
const _bgDaylight = new THREE.Color('#E8E6E1');
const _bgObsidian = new THREE.Color('#0B0C0E');
const _bgCurrent = new THREE.Color('#E8E6E1');
const _deskDaylight = new THREE.Color('#DDDAD3');
const _deskObsidian = new THREE.Color('#13151A');
const _deskCurrent = new THREE.Color('#DDDAD3');
const _keyDaylight = new THREE.Color('#FFF7EA');
const _keyNight = new THREE.Color('#CBEBFF');
const _rimNeutral = new THREE.Color('#DCEBFF');
const _rimCyan = new THREE.Color('#00F0FF');
const _rimViolet = new THREE.Color('#8A2BE2');
const _rimAmber = new THREE.Color('#FF6B00');
const _scratchColor = new THREE.Color();

function SceneRig({
  choreographyRef,
  isSoftwareGl,
}: {
  choreographyRef: React.MutableRefObject<ScrollChoreographyState>;
  isSoftwareGl: boolean;
}) {
  const { gl, scene, camera, size } = useThree();

  const hardwareGroupRef = useRef<THREE.Group>(null);
  const deskGroupRef = useRef<THREE.Group>(null);
  const keyLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const rimLightLeftRef = useRef<THREE.PointLight>(null);
  const rimLightRightRef = useRef<THREE.PointLight>(null);
  const underNeonLightRef = useRef<THREE.PointLight>(null);
  const auraIntensityRef = useRef(0);

  const hardwareTargetsRef = useRef<HardwareAnimationTargets>({
    lidOpen: 0,
    budLevitation: 0,
    budSpread: 0,
    budShowcaseAngle: 0,
    neonGlow: 0,
    aiPulse: 0,
    caseVisibleYOffset: 0,
    studioDockedLayout: 0,
  });

  // Procedural textures
  const textures = useMemo(() => {
    const maxAniso = isSoftwareGl ? 1 : Math.min(gl.capabilities.getMaxAnisotropy(), 8);
    return createProceduralTextures(maxAniso);
  }, [gl, isSoftwareGl]);

  // Architectural desk & contact shadow materials
  const deskMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      color: '#DDDAD3',
      roughness: 0.86,
      roughnessMap: textures.stoneDeskRoughness,
      metalness: 0.06,
      transparent: true,
      opacity: 1,
    });
  }, [textures]);

  const contactShadowMat = useMemo(() => {
    return new THREE.MeshBasicMaterial({
      map: textures.contactShadowMap,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
  }, [textures]);

  // Mandatory zero-dependency studio RoomEnvironment PMREM reflections
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.background = _bgCurrent;
    pmrem.dispose();

    return () => {
      envTex.dispose();
      textures.dispose();
      deskMaterial.dispose();
      contactShadowMat.dispose();
    };
  }, [gl, scene, textures, deskMaterial, contactShadowMat]);

  // Smooth camera + hardware + lighting choreography
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const c = choreographyRef.current;

    // Responsive aspect framing factor (pull camera gently back on portrait/narrow viewports)
    const aspect = size.width / Math.max(size.height, 1);
    const mobileScale = aspect < 0.85 ? 1.48 : aspect < 1.15 ? 1.2 : 1.0;

    // Determine Stage blend weights
    // Stage 1 (Hero): heroExit === 0
    // Stage 2 (Reveal): heroExit -> 1, revealProgress 0..1
    // Stage 3 (AI Glow): aiProgress 0..1
    // Stage 4 (Carousel): carouselPresence 0..1 (recedes 3D hardware smoothly)
    // Stage 5 (Studio Day/Night): studioPresence 0..1
    const heroToReveal = THREE.MathUtils.clamp(c.heroExit, 0, 1);
    const reveal = THREE.MathUtils.clamp(c.revealProgress, 0, 1);
    const ai = THREE.MathUtils.clamp(c.aiProgress, 0, 1);
    const carousel = THREE.MathUtils.clamp(c.carouselPresence, 0, 1);
    const studio = THREE.MathUtils.clamp(c.studioPresence, 0, 1);
    const isStudioNeon = c.studioMode === 'neon-night' ? 1 : 0;

    // Dark factor across stages:
    // Stage 1 = 0 (warm stone), Stage 2/3/4 = 1 (deep obsidian), Stage 5 = isStudioNeon
    const scrollDark = THREE.MathUtils.smoothstep(heroToReveal, 0.15, 0.72);
    const targetDark = THREE.MathUtils.lerp(scrollDark, isStudioNeon, studio);

    // Smooth background color interpolation
    _scratchColor.copy(_bgDaylight).lerp(_bgObsidian, targetDark);
    _bgCurrent.lerp(_scratchColor, 1 - Math.exp(-6 * dt));
    scene.background = _bgCurrent;

    // Desk presence: visible in Stage 1 (top-down resting) & Stage 5 (studio desk setup)
    const heroDesk = 1 - THREE.MathUtils.smoothstep(heroToReveal, 0.08, 0.55);
    const deskOpacity = Math.max(heroDesk, studio * (1 - carousel * 0.9));
    deskMaterial.opacity = THREE.MathUtils.damp(deskMaterial.opacity, deskOpacity, 6, dt);
    _deskCurrent.copy(_deskDaylight).lerp(_deskObsidian, targetDark);
    deskMaterial.color.copy(_deskCurrent);

    contactShadowMat.opacity = THREE.MathUtils.damp(
      contactShadowMat.opacity,
      deskOpacity * (targetDark > 0.5 ? 0.25 : 0.46),
      6,
      dt
    );
    if (deskGroupRef.current) {
      deskGroupRef.current.visible = deskMaterial.opacity > 0.015;
    }

    // Hardware animation targets
    const hw = hardwareTargetsRef.current;
    // Lid opens in Stage 2, stays open in Stage 3 & Stage 5
    hw.lidOpen = Math.max(
      THREE.MathUtils.smoothstep(reveal, 0.08, 0.52),
      ai * 0.96,
      studio * 0.88
    );
    // Earbuds levitate in Stage 2 & Stage 3, then rest gracefully beside case in Stage 5
    const revealLev = THREE.MathUtils.smoothstep(reveal, 0.28, 0.82);
    hw.budLevitation = Math.max(revealLev, ai) * (1 - studio);
    hw.budSpread = Math.max(THREE.MathUtils.smoothstep(reveal, 0.35, 0.9), ai) * (1 - studio);
    hw.budShowcaseAngle = Math.max(revealLev, ai);
    hw.studioDockedLayout = studio;

    // Lower case gently in Stage 3 so levitating earbuds take focal center over the iridescent aura
    hw.caseVisibleYOffset = -ai * 0.55 * (1 - studio);

    // Neon LED Glow & AI Pulse
    hw.aiPulse = ai * (1 - carousel) * (1 - studio);
    hw.neonGlow = Math.max(
      THREE.MathUtils.smoothstep(reveal, 0.4, 0.95) * 0.35 * (1 - studio),
      ai * 0.82 * (1 - studio),
      studio * isStudioNeon
    );

    // Neural Iridescent Aura intensity (strongest in Stage 3, subtle ambient halo in Stage 5 Neon Night)
    auraIntensityRef.current = Math.max(
      ai * (1 - carousel) * (1 - studio),
      studio * isStudioNeon * 0.32
    );

    // --- Camera Choreography ---
    // Stage 1: Architectural Top-Down Angled Daylight Hero
    const s1PosX = 0.42;
    const s1PosY = 4.95 * mobileScale;
    const s1PosZ = 2.65 * mobileScale;
    const s1LookX = -0.35;
    const s1LookY = 0.22;
    const s1LookZ = 0.05;

    // Stage 2: Dramatic Low-Angle 3/4 Hardware Reveal Spotlight
    const s2PosX = 0.0;
    const s2PosY = 1.68 * mobileScale;
    const s2PosZ = 4.85 * mobileScale;
    const s2LookX = 0.0;
    const s2LookY = 0.92;
    const s2LookZ = 0.0;

    // Stage 3: Closer Macro Front-Symmetry Framing for "Powered by AI" + Iridescent Aura
    const s3PosX = 0.0;
    const s3PosY = 1.38 * mobileScale;
    const s3PosZ = 3.95 * mobileScale;
    const s3LookX = 0.0;
    const s3LookY = 1.15;
    const s3LookZ = 0.0;

    // Stage 5: Sleek Studio Desk Showcase
    const s5PosX = 0.0;
    const s5PosY = 2.15 * mobileScale;
    const s5PosZ = 5.25 * mobileScale;
    const s5LookX = 0.0;
    const s5LookY = 0.45;
    const s5LookZ = 0.1;

    // Blend camera smoothly along stages
    let cx = THREE.MathUtils.lerp(s1PosX, s2PosX, heroToReveal);
    let cy = THREE.MathUtils.lerp(s1PosY, s2PosY, heroToReveal);
    let cz = THREE.MathUtils.lerp(s1PosZ, s2PosZ, heroToReveal);

    let lx = THREE.MathUtils.lerp(s1LookX, s2LookX, heroToReveal);
    let ly = THREE.MathUtils.lerp(s1LookY, s2LookY, heroToReveal);
    let lz = THREE.MathUtils.lerp(s1LookZ, s2LookZ, heroToReveal);

    if (ai > 0.001) {
      cx = THREE.MathUtils.lerp(cx, s3PosX, ai);
      cy = THREE.MathUtils.lerp(cy, s3PosY, ai);
      cz = THREE.MathUtils.lerp(cz, s3PosZ, ai);
      lx = THREE.MathUtils.lerp(lx, s3LookX, ai);
      ly = THREE.MathUtils.lerp(ly, s3LookY, ai);
      lz = THREE.MathUtils.lerp(lz, s3LookZ, ai);
    }

    if (studio > 0.001) {
      cx = THREE.MathUtils.lerp(cx, s5PosX, studio);
      cy = THREE.MathUtils.lerp(cy, s5PosY, studio);
      cz = THREE.MathUtils.lerp(cz, s5PosZ, studio);
      lx = THREE.MathUtils.lerp(lx, s5LookX, studio);
      ly = THREE.MathUtils.lerp(ly, s5LookY, studio);
      lz = THREE.MathUtils.lerp(lz, s5LookZ, studio);
    }

    // Subtle pointer parallax on camera
    const parallaxStrength = (1 - carousel) * 0.28;
    _camPosTarget.set(
      cx + c.pointerX * parallaxStrength,
      cy - c.pointerY * parallaxStrength * 0.55,
      cz
    );
    _camLookTarget.set(lx, ly, lz);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, 4.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, 4.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, 4.5, dt);

    _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _camLookTarget.x, 4.8, dt);
    _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _camLookTarget.y, 4.8, dt);
    _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _camLookTarget.z, 4.8, dt);
    camera.lookAt(_camLookCurrent);

    // Hardware root interactive tilt & visibility fade during Stage 4 horizontal carousel
    if (hardwareGroupRef.current) {
      const targetScale = 1 - carousel * 0.35;
      const curScale = THREE.MathUtils.damp(hardwareGroupRef.current.scale.x, targetScale, 5.5, dt);
      hardwareGroupRef.current.scale.setScalar(curScale);

      // Move hardware softly below viewport during carousel so it never intrudes
      const targetGroupY = -carousel * 3.8;
      hardwareGroupRef.current.position.y = THREE.MathUtils.damp(
        hardwareGroupRef.current.position.y,
        targetGroupY,
        5.0,
        dt
      );

      // Subtle tilt with mouse in Hero + interactive drag in Stage 5
      const heroYaw = -0.34 + c.pointerX * 0.16;
      const heroPitch = c.pointerY * 0.09;
      const revealYaw = Math.sin(t * 0.45) * 0.14 + c.pointerX * 0.12;
      const studioYaw = -0.22 + c.dragYaw + c.pointerX * 0.12;
      const studioPitch = c.dragPitch + c.pointerY * 0.05;

      let targetYaw = THREE.MathUtils.lerp(heroYaw, revealYaw, heroToReveal);
      let targetPitch = THREE.MathUtils.lerp(heroPitch, c.pointerY * 0.06, heroToReveal);

      if (studio > 0.001) {
        targetYaw = THREE.MathUtils.lerp(targetYaw, studioYaw, studio);
        targetPitch = THREE.MathUtils.lerp(targetPitch, studioPitch, studio);
      }

      hardwareGroupRef.current.rotation.y = THREE.MathUtils.damp(
        hardwareGroupRef.current.rotation.y,
        targetYaw,
        5.0,
        dt
      );
      hardwareGroupRef.current.rotation.x = THREE.MathUtils.damp(
        hardwareGroupRef.current.rotation.x,
        targetPitch,
        5.0,
        dt
      );
    }

    // --- Dynamic Studio Lighting Choreography ---
    if (keyLightRef.current) {
      const targetKeyIntensity = THREE.MathUtils.lerp(2.7, 1.35, targetDark);
      keyLightRef.current.intensity = THREE.MathUtils.damp(
        keyLightRef.current.intensity,
        targetKeyIntensity,
        5,
        dt
      );
      keyLightRef.current.color.lerp(targetDark > 0.5 ? _keyNight : _keyDaylight, 1 - Math.exp(-5 * dt));
    }

    if (hemiLightRef.current) {
      const targetHemi = THREE.MathUtils.lerp(1.05, 0.28, targetDark);
      hemiLightRef.current.intensity = THREE.MathUtils.damp(
        hemiLightRef.current.intensity,
        targetHemi,
        5,
        dt
      );
    }

    // Animated Iridescent Rim Lights illuminating metallic earbud edges in Stage 2/3 & Neon Night
    const neonActive = Math.max(ai * (1 - studio), studio * isStudioNeon);
    const revealRim = THREE.MathUtils.smoothstep(reveal, 0.1, 0.8) * (1 - studio);

    if (rimLightLeftRef.current) {
      const targetLeftInt = THREE.MathUtils.lerp(0.6, 5.5, Math.max(revealRim * 0.55, neonActive));
      rimLightLeftRef.current.intensity = THREE.MathUtils.damp(
        rimLightLeftRef.current.intensity,
        targetLeftInt,
        5,
        dt
      );
      _scratchColor.copy(_rimCyan).lerp(_rimAmber, (0.5 + 0.5 * Math.sin(t * 1.4)) * ai * 0.6);
      rimLightLeftRef.current.color.lerp(
        neonActive > 0.1 ? _scratchColor : _rimNeutral,
        1 - Math.exp(-5 * dt)
      );
    }

    if (rimLightRightRef.current) {
      const targetRightInt = THREE.MathUtils.lerp(0.5, 5.2, Math.max(revealRim * 0.5, neonActive));
      rimLightRightRef.current.intensity = THREE.MathUtils.damp(
        rimLightRightRef.current.intensity,
        targetRightInt,
        5,
        dt
      );
      _scratchColor.copy(_rimViolet).lerp(_rimCyan, (0.5 + 0.5 * Math.cos(t * 1.2)) * 0.35);
      rimLightRightRef.current.color.lerp(
        neonActive > 0.1 ? _scratchColor : _rimNeutral,
        1 - Math.exp(-5 * dt)
      );
    }

    if (underNeonLightRef.current) {
      const deskNeon = studio * isStudioNeon * (4.2 + Math.sin(t * 2.8) * 0.5);
      underNeonLightRef.current.intensity = THREE.MathUtils.damp(
        underNeonLightRef.current.intensity,
        deskNeon,
        5,
        dt
      );
    }
  });

  return (
    <>
      {/* Balanced Studio 3-Point Rig with Warm/Cool contrast */}
      <hemisphereLight ref={hemiLightRef} args={['#DCE6F2', '#B7B2A8', 1.05]} />

      <directionalLight
        ref={keyLightRef}
        position={[4.2, 7.5, 4.4]}
        intensity={2.7}
        color="#FFF7EA"
        castShadow={!isSoftwareGl}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.0004}
        shadow-normalBias={0.025}
      />

      {/* Dramatic Rim / AI Iridescent Edge Lights */}
      <pointLight ref={rimLightLeftRef} position={[-3.2, 2.2, -2.0]} intensity={0.6} distance={14} decay={2} color="#00F0FF" />
      <pointLight ref={rimLightRightRef} position={[3.2, 1.8, -1.8]} intensity={0.5} distance={14} decay={2} color="#8A2BE2" />
      <pointLight ref={underNeonLightRef} position={[0, 0.72, 1.15]} intensity={0} distance={7} decay={2} color="#00F0FF" />

      {/* Centerpiece Procedural 3D Hardware + Desk Grounding */}
      <group ref={hardwareGroupRef}>
        <AuraHardware
          textures={textures}
          targetsRef={hardwareTargetsRef}
          castShadow={!isSoftwareGl}
        />

        {/* Minimalist Architectural Desk Surface + Radial Contact Shadow */}
        <group ref={deskGroupRef} position={[0, -0.005, 0]}>
          <mesh
            rotation={[-Math.PI / 2, 0, 0]}
            material={deskMaterial}
            receiveShadow={!isSoftwareGl}
          >
            <planeGeometry args={[28, 28]} />
          </mesh>
          <mesh
            position={[0, 0.008, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
            material={contactShadowMat}
          >
            <planeGeometry args={[4.4, 3.2]} />
          </mesh>
        </group>
      </group>

      {/* Stage 3 Iridescent Neural Aura behind the levitating earbuds */}
      <NeuralAura intensityRef={auraIntensityRef} />
    </>
  );
}

export function AuraScene({ choreographyRef }: AuraSceneProps) {
  const [contextLost, setContextLost] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);

  if (contextLost) {
    return (
      <div className="fixed inset-0 z-10 pointer-events-none flex items-center justify-center bg-[#E8E6E1] dark:bg-[#0B0C0E]">
        <div className="text-center px-6">
          <p className="text-xs font-mono tracking-widest uppercase opacity-60">
            WebGL viewport paused
          </p>
          <button
            type="button"
            onClick={() => setContextLost(false)}
            className="pointer-events-auto mt-3 px-4 py-2 text-xs font-medium rounded-full border border-current/20"
          >
            Restore 3D View
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-10 pointer-events-none"
      aria-hidden="true"
    >
      <Canvas
        shadows={!isSoftwareGl}
        dpr={isSoftwareGl ? 1 : [1, 2]}
        camera={{ position: [0.42, 4.95, 2.65], fov: 36, near: 0.1, far: 60 }}
        gl={{
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
          outputColorSpace: THREE.SRGBColorSpace,
        }}
        onCreated={({ gl }) => {
          const canvas = gl.domElement;
          const handleLost = (e: Event) => {
            e.preventDefault();
            setContextLost(true);
          };
          const handleRestored = () => {
            setContextLost(false);
          };
          canvas.addEventListener('webglcontextlost', handleLost, false);
          canvas.addEventListener('webglcontextrestored', handleRestored, false);
        }}
      >
        <SceneRig choreographyRef={choreographyRef} isSoftwareGl={isSoftwareGl} />
      </Canvas>
    </div>
  );
}
