import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame } from '@react-three/fiber';
import { ContactShadows, Environment, Html, Lightformer, Sparkles } from '@react-three/drei';
import gsap from 'gsap';
import { useTheme } from '@/context/ThemeContext';
import { truncateUrl } from '@/lib/utils';

interface ShortenUrl3DSceneProps {
  stage: 'transforming' | 'success';
  longUrl: string;
  shortUrl?: string;
  onSuccessAnimationComplete: () => void;
}

function createChainLinkGeometry(): THREE.ExtrudeGeometry {
  const outerW = 1.42;
  const outerH = 0.82;
  const outerR = outerH / 2;

  const innerW = 0.96;
  const innerH = 0.38;
  const innerR = innerH / 2;

  const shape = new THREE.Shape();
  const ox = outerW / 2 - outerR;
  shape.moveTo(-ox, -outerR);
  shape.lineTo(ox, -outerR);
  shape.absarc(ox, 0, outerR, -Math.PI / 2, Math.PI / 2, false);
  shape.lineTo(-ox, outerR);
  shape.absarc(-ox, 0, outerR, Math.PI / 2, (Math.PI * 3) / 2, false);

  const hole = new THREE.Path();
  const ix = innerW / 2 - innerR;
  hole.moveTo(-ix, -innerR);
  hole.lineTo(ix, -innerR);
  hole.absarc(ix, 0, innerR, -Math.PI / 2, Math.PI / 2, false);
  hole.lineTo(-ix, innerR);
  hole.absarc(-ix, 0, innerR, Math.PI / 2, (Math.PI * 3) / 2, false);

  shape.holes.push(hole);

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.14,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.04,
    bevelSegments: 5,
    curveSegments: 28,
  });

  geometry.center();
  return geometry;
}

function createCheckmarkGeometry(): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.26, 0.01);
  shape.lineTo(-0.19, 0.09);
  shape.lineTo(-0.07, -0.04);
  shape.lineTo(0.21, 0.24);
  shape.lineTo(0.28, 0.17);
  shape.lineTo(-0.07, -0.19);
  shape.closePath();

  const geometry = new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.018,
    bevelSize: 0.015,
    bevelSegments: 3,
  });

  geometry.center();
  return geometry;
}

function ChainTransformationRig({
  stage,
  longUrl,
  shortUrl,
  isDark,
  onSuccessAnimationComplete,
}: ShortenUrl3DSceneProps & { isDark: boolean }) {
  const chainGroupRef = useRef<THREE.Group>(null);
  const longCardRef = useRef<THREE.Group>(null);
  const shortCardRef = useRef<THREE.Group>(null);
  const checkGroupRef = useRef<THREE.Group>(null);
  const capsuleOrbRef = useRef<THREE.Mesh>(null);
  const longLabelRef = useRef<HTMLDivElement>(null);
  const shortLabelRef = useRef<HTMLDivElement>(null);

  const linkGeometry = useMemo(() => createChainLinkGeometry(), []);
  const checkGeometry = useMemo(() => createCheckmarkGeometry(), []);
  const ringGeometry = useMemo(() => new THREE.TorusGeometry(0.42, 0.065, 20, 48), []);
  const orbGeometry = useMemo(() => new THREE.SphereGeometry(0.14, 24, 24), []);

  useEffect(() => {
    return () => {
      linkGeometry.dispose();
      checkGeometry.dispose();
      ringGeometry.dispose();
      orbGeometry.dispose();
    };
  }, [linkGeometry, checkGeometry, ringGeometry, orbGeometry]);

  // Phase 1: Lift long URL from input & travel into rotating 3D chain structure
  useEffect(() => {
    if (stage !== 'transforming') return;

    const ctx = gsap.context(() => {
      if (chainGroupRef.current) {
        gsap.fromTo(
          chainGroupRef.current.scale,
          { x: 0.55, y: 0.55, z: 0.55 },
          { x: 1, y: 1, z: 1, duration: 0.85, ease: 'power3.out' }
        );
        gsap.to(chainGroupRef.current.position, {
          x: 0,
          y: 0.08,
          z: 0,
          duration: 0.65,
          ease: 'power2.out',
        });
      }

      if (shortCardRef.current) {
        gsap.set(shortCardRef.current.scale, { x: 0.01, y: 0.01, z: 0.01 });
      }
      if (checkGroupRef.current) {
        gsap.set(checkGroupRef.current.scale, { x: 0.01, y: 0.01, z: 0.01 });
      }

      if (longCardRef.current && capsuleOrbRef.current) {
        const tl = gsap.timeline();

        // Step 2: Lift long URL out of input plane
        tl.fromTo(
          longCardRef.current.position,
          { x: -2.2, y: -1.15, z: 0.4 },
          { x: -2.05, y: 0.2, z: 0.35, duration: 0.85, ease: 'power3.out' }
        );

        if (longLabelRef.current) {
          tl.fromTo(
            longLabelRef.current,
            { opacity: 0, y: 8 },
            { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
            '<'
          );
        }

        // Step 4: Travel into the 3D chain-link structure
        tl.to(longCardRef.current.position, {
          x: -0.15,
          y: 0.08,
          z: 0,
          duration: 1.15,
          ease: 'power2.inOut',
        });
        tl.to(
          longCardRef.current.scale,
          { x: 0.22, y: 0.22, z: 0.22, duration: 1.0, ease: 'power2.in' },
          '<'
        );
        if (longLabelRef.current) {
          tl.to(
            longLabelRef.current,
            { opacity: 0, duration: 0.45, ease: 'power1.in' },
            '-=0.45'
          );
        }

        // Orbiting data capsule inside the chain core while awaiting API
        tl.fromTo(
          capsuleOrbRef.current.scale,
          { x: 0.01, y: 0.01, z: 0.01 },
          { x: 1, y: 1, z: 1, duration: 0.4, ease: 'back.out(1.7)' },
          '-=0.25'
        );
      }
    });

    return () => ctx.revert();
  }, [stage]);

  // Phase 2: Coordinated emergence on real API success
  useEffect(() => {
    if (stage !== 'success') return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          onSuccessAnimationComplete();
        },
      });

      if (capsuleOrbRef.current) {
        tl.to(capsuleOrbRef.current.scale, {
          x: 0.01,
          y: 0.01,
          z: 0.01,
          duration: 0.22,
          ease: 'power2.in',
        });
      }

      // Shift chain structure slightly left to frame emerging short URL & checkmark
      if (chainGroupRef.current) {
        tl.to(
          chainGroupRef.current.position,
          { x: -1.15, y: 0.08, z: -0.1, duration: 0.65, ease: 'power3.out' },
          '<'
        );
        tl.to(
          chainGroupRef.current.scale,
          { x: 0.78, y: 0.78, z: 0.78, duration: 0.65, ease: 'power3.out' },
          '<'
        );
      }

      // Step 6: Transformed short URL emerges from the 3D structure
      if (shortCardRef.current) {
        tl.fromTo(
          shortCardRef.current.position,
          { x: -0.6, y: 0.08, z: 0 },
          { x: 1.05, y: -0.12, z: 0.35, duration: 0.8, ease: 'power3.out' },
          '-=0.4'
        );
        tl.fromTo(
          shortCardRef.current.scale,
          { x: 0.2, y: 0.2, z: 0.2 },
          { x: 1, y: 1, z: 1, duration: 0.7, ease: 'back.out(1.4)' },
          '<'
        );
      }

      if (shortLabelRef.current) {
        tl.fromTo(
          shortLabelRef.current,
          { opacity: 0, scale: 0.92 },
          { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' },
          '<'
        );
      }

      // Step 7: 3D success checkmark reveals cleanly
      if (checkGroupRef.current) {
        tl.fromTo(
          checkGroupRef.current.position,
          { x: 1.05, y: 0.35, z: 0 },
          { x: 1.05, y: 0.72, z: 0.35, duration: 0.7, ease: 'back.out(1.6)' },
          '-=0.45'
        );
        tl.fromTo(
          checkGroupRef.current.scale,
          { x: 0.01, y: 0.01, z: 0.01 },
          { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(1.7)' },
          '<'
        );
        tl.fromTo(
          checkGroupRef.current.rotation,
          { y: -Math.PI * 0.6 },
          { y: 0, duration: 0.7, ease: 'power3.out' },
          '<'
        );
      }

      // Hold the completed 3D result briefly before returning to UI
      tl.to({}, { duration: 2.15 });
    });

    return () => ctx.revert();
  }, [stage, onSuccessAnimationComplete]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);

    if (chainGroupRef.current) {
      const speed = stage === 'transforming' ? 1.35 : 0.45;
      chainGroupRef.current.rotation.y += delta * speed;
      chainGroupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 1.1) * 0.16;
    }

    if (capsuleOrbRef.current && stage === 'transforming') {
      const t = state.clock.elapsedTime * 3.2;
      capsuleOrbRef.current.position.set(Math.cos(t) * 0.35, Math.sin(t) * 0.18 + 0.08, Math.sin(t) * 0.35);
    }

    if (checkGroupRef.current && stage === 'success') {
      checkGroupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 2) * 0.14;
    }
  });

  const secondaryLinkColor = isDark ? '#475569' : '#0B0D12';

  return (
    <>
      {/* Interlocking 3D Chain-Link Structure */}
      <group ref={chainGroupRef} position={[0, 0.08, 0]}>
        <mesh
          geometry={linkGeometry}
          position={[-0.34, 0, 0]}
          rotation={[0.25, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color="#2563EB"
            metalness={0.35}
            roughness={0.2}
            clearcoat={0.7}
            clearcoatRoughness={0.18}
          />
        </mesh>

        <mesh
          geometry={linkGeometry}
          position={[0.34, 0, 0]}
          rotation={[Math.PI / 2 + 0.25, 0, 0]}
          castShadow
          receiveShadow
        >
          <meshPhysicalMaterial
            color={secondaryLinkColor}
            metalness={0.45}
            roughness={0.26}
            clearcoat={0.5}
            clearcoatRoughness={0.22}
          />
        </mesh>
      </group>

      {/* Travelling URL data capsule */}
      <mesh ref={capsuleOrbRef} geometry={orbGeometry} scale={0.01} castShadow>
        <meshStandardMaterial color="#14B8A6" metalness={0.25} roughness={0.22} />
      </mesh>

      {/* Subtle brand-colored ambient particles */}
      <Sparkles
        count={22}
        scale={[4.2, 2.1, 2.2]}
        size={1.6}
        speed={0.35}
        opacity={0.42}
        color="#14B8A6"
      />

      {/* Lifting Long URL Card */}
      <group ref={longCardRef} position={[-2.2, -1.15, 0.4]}>
        <Html transform center distanceFactor={6.2}>
          <div
            ref={longLabelRef}
            className="pointer-events-none select-none rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 font-mono text-[11px] font-medium text-[#0B0D12] shadow-md dark:border-[#1E293B] dark:bg-[#11151D] dark:text-slate-100"
          >
            {truncateUrl(longUrl, 34)}
          </div>
        </Html>
      </group>

      {/* Emerging Short URL Card */}
      <group ref={shortCardRef} position={[-0.6, 0.08, 0]} scale={0.01}>
        <Html transform center distanceFactor={5.8}>
          <div
            ref={shortLabelRef}
            className="pointer-events-none select-none rounded-xl border border-[#14B8A6]/45 bg-white px-3.5 py-2 font-mono text-xs font-semibold text-[#2563EB] shadow-lg dark:bg-[#11151D]"
          >
            {shortUrl || 'https://linkora.app/...'}
          </div>
        </Html>
      </group>

      {/* 3D Success Checkmark */}
      <group ref={checkGroupRef} position={[1.05, 0.72, 0.35]} scale={0.01}>
        <mesh geometry={ringGeometry} castShadow>
          <meshPhysicalMaterial
            color="#14B8A6"
            metalness={0.3}
            roughness={0.2}
            clearcoat={0.65}
          />
        </mesh>
        <mesh geometry={checkGeometry} position={[0, 0, 0.02]} castShadow>
          <meshStandardMaterial color="#14B8A6" metalness={0.2} roughness={0.25} />
        </mesh>
      </group>
    </>
  );
}

export default function ShortenUrl3DScene({
  stage,
  longUrl,
  shortUrl,
  onSuccessAnimationComplete,
}: ShortenUrl3DSceneProps) {
  const { isDark } = useTheme();
  const bgColor = isDark ? '#0B0D12' : '#F8FAFC';

  return (
    <div className="relative h-[240px] w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] dark:border-[#1E293B] dark:bg-[#0B0D12] sm:h-[260px]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [0, 0.35, 5.2], fov: 38 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <color attach="background" args={[bgColor]} />

        <ambientLight intensity={isDark ? 0.5 : 0.7} />
        <directionalLight
          position={[4, 6, 5]}
          intensity={1.35}
          castShadow
          shadow-mapSize-width={512}
          shadow-mapSize-height={512}
        />
        <directionalLight position={[-4, 2, -3]} intensity={0.45} color="#2563EB" />

        <Environment resolution={256}>
          <Lightformer
            form="rect"
            intensity={2.2}
            position={[0, 4, 2]}
            scale={[6, 2, 1]}
            rotation={[Math.PI / 2, 0, 0]}
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[-4, 1, 2]}
            scale={[3, 3, 1]}
            rotation={[0, Math.PI / 2, 0]}
            color="#EFF6FF"
          />
          <Lightformer
            form="rect"
            intensity={1.0}
            position={[4, 1, 2]}
            scale={[3, 3, 1]}
            rotation={[0, -Math.PI / 2, 0]}
            color="#CCFBF1"
          />
        </Environment>

        <ChainTransformationRig
          stage={stage}
          longUrl={longUrl}
          shortUrl={shortUrl}
          isDark={isDark}
          onSuccessAnimationComplete={onSuccessAnimationComplete}
        />

        <ContactShadows
          position={[0, -1.05, 0]}
          opacity={isDark ? 0.45 : 0.22}
          scale={8}
          blur={2.4}
          far={3}
        />
      </Canvas>

      {/* Subtle status caption inside stage */}
      <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex items-center justify-between text-[11px] font-medium text-[#64748B] dark:text-slate-400">
        <span className="flex items-center gap-1.5">
          <span
            className={`h-2 w-2 rounded-full ${
              stage === 'success' ? 'bg-[#14B8A6]' : 'bg-[#2563EB] animate-pulse'
            }`}
          />
          {stage === 'success' ? 'Short link ready' : 'Generating Linkora short URL...'}
        </span>
        <span className="font-mono text-[10px]">linkora.app</span>
      </div>
    </div>
  );
}
