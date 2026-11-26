import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface NeuralAuraProps {
  /** Ref containing current aura intensity [0..1] */
  intensityRef: React.MutableRefObject<number>;
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  varying vec2 vUv;

  void main() {
    vec2 p = (vUv - 0.5) * 2.0;
    float r = length(p);
    float angle = atan(p.y, p.x);

    // Multi-harmonic acoustic frequency modulation
    float wave1 = sin(angle * 3.0 + uTime * 1.4) * 0.08;
    float wave2 = cos(angle * 5.0 - uTime * 2.1) * 0.05;
    float wave3 = sin(r * 9.0 - uTime * 2.8) * 0.04;
    float radial = r + wave1 + wave2 + wave3;

    // Soft organic radial falloff (no hard clipping edge)
    float coreGlow = exp(-radial * radial * 2.1);
    float ringBand = exp(-pow((radial - 0.56), 2.0) * 14.0) * 0.65;
    float outerHalo = exp(-radial * radial * 0.95) * 0.45;
    float mask = clamp(coreGlow + ringBand + outerHalo, 0.0, 1.0);
    mask *= smoothstep(1.0, 0.25, r);

    // Iridescent palette: Cyan (#00F0FF), Electric Violet (#8A2BE2), Neon Amber (#FF6B00)
    vec3 colCyan = vec3(0.0, 0.941, 1.0);
    vec3 colViolet = vec3(0.541, 0.169, 0.886);
    vec3 colAmber = vec3(1.0, 0.42, 0.0);

    float phaseA = 0.5 + 0.5 * sin(angle * 1.5 + uTime * 0.9 + r * 2.2);
    float phaseB = 0.5 + 0.5 * cos(angle * 2.0 - uTime * 1.15 - r * 1.6);

    vec3 iridescent = mix(colCyan, colViolet, phaseA);
    iridescent = mix(iridescent, colAmber, phaseB * 0.52);

    // Subtle simulated audio frequency pulse
    float pulse = 0.88 + 0.12 * sin(uTime * 3.6) * cos(uTime * 1.7);
    float alpha = mask * uIntensity * pulse * 0.78;

    gl_FragColor = vec4(iridescent * (1.05 + ringBand * 0.65), alpha);
  }
`;

export function NeuralAura({ intensityRef }: NeuralAuraProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ring1Ref = useRef<THREE.Mesh>(null);
  const ring2Ref = useRef<THREE.Mesh>(null);
  const ring3Ref = useRef<THREE.Mesh>(null);

  const shaderMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uIntensity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
  }, []);

  const ringMaterials = useMemo(() => {
    return [
      new THREE.MeshBasicMaterial({
        color: '#00F0FF',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      new THREE.MeshBasicMaterial({
        color: '#8A2BE2',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
      new THREE.MeshBasicMaterial({
        color: '#FF6B00',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    ];
  }, []);

  useEffect(() => {
    return () => {
      shaderMaterial.dispose();
      ringMaterials.forEach((m) => m.dispose());
    };
  }, [shaderMaterial, ringMaterials]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const targetIntensity = intensityRef.current;

    shaderMaterial.uniforms.uTime.value = t;
    shaderMaterial.uniforms.uIntensity.value = THREE.MathUtils.damp(
      shaderMaterial.uniforms.uIntensity.value,
      targetIntensity,
      5,
      dt
    );

    const active = shaderMaterial.uniforms.uIntensity.value;
    if (groupRef.current) {
      groupRef.current.visible = active > 0.004;
    }

    if (active > 0.004) {
      const pulse1 = 1 + Math.sin(t * 2.4) * 0.06;
      const pulse2 = 1 + Math.cos(t * 1.9 + 1.1) * 0.08;
      const pulse3 = 1 + Math.sin(t * 3.1 + 2.4) * 0.05;

      if (ring1Ref.current) {
        ring1Ref.current.scale.setScalar(pulse1);
        ring1Ref.current.rotation.z = t * 0.18;
        ring1Ref.current.rotation.x = Math.sin(t * 0.7) * 0.14;
      }
      if (ring2Ref.current) {
        ring2Ref.current.scale.setScalar(pulse2);
        ring2Ref.current.rotation.z = -t * 0.14;
        ring2Ref.current.rotation.y = Math.cos(t * 0.65) * 0.18;
      }
      if (ring3Ref.current) {
        ring3Ref.current.scale.setScalar(pulse3);
        ring3Ref.current.rotation.z = t * 0.11;
        ring3Ref.current.rotation.x = Math.cos(t * 0.5) * 0.12;
      }

      ringMaterials[0].opacity = active * 0.34;
      ringMaterials[1].opacity = active * 0.28;
      ringMaterials[2].opacity = active * 0.22;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.55, -1.35]} visible={false}>
      {/* Iridescent multi-color neural shader field */}
      <mesh material={shaderMaterial} renderOrder={-2}>
        <planeGeometry args={[7.4, 7.4, 1, 1]} />
      </mesh>

      {/* Concentric 3D acoustic frequency wave rings */}
      <mesh ref={ring1Ref} material={ringMaterials[0]}>
        <torusGeometry args={[1.45, 0.009, 12, 96]} />
      </mesh>
      <mesh ref={ring2Ref} material={ringMaterials[1]}>
        <torusGeometry args={[1.92, 0.007, 12, 96]} />
      </mesh>
      <mesh ref={ring3Ref} material={ringMaterials[2]}>
        <torusGeometry args={[2.42, 0.006, 12, 96]} />
      </mesh>
    </group>
  );
}
