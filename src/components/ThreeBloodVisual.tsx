import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export const ThreeBloodVisual: React.FC = () => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [webglSupported, setWebglSupported] = useState(true);

  useEffect(() => {
    if (!mountRef.current) return;

    // Check WebGL availability
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglSupported(false);
        return;
      }
    } catch {
      setWebglSupported(false);
      return;
    }

    const container = mountRef.current;
    const width = container.clientWidth || 400;
    const height = container.clientHeight || 400;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(0, 0, 7.5);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambientLight);

    const pointLight1 = new THREE.PointLight(0xff2244, 4, 20);
    pointLight1.position.set(3, 4, 4);
    scene.add(pointLight1);

    const pointLight2 = new THREE.PointLight(0x880022, 3, 20);
    pointLight2.position.set(-4, -3, 2);
    scene.add(pointLight2);

    const rimLight = new THREE.DirectionalLight(0xffffff, 1.5);
    rimLight.position.set(0, 5, -3);
    scene.add(rimLight);

    // 3. Central 3D Stylized Blood Droplet / Cell Geometry
    // We construct a teardrop/ellipsoid by modifying a sphere geometry
    const sphereGeo = new THREE.SphereGeometry(1.5, 64, 64);
    const pos = sphereGeo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      let y = pos.getY(i);
      let x = pos.getX(i);
      let z = pos.getZ(i);

      // Taper the top to form a smooth organic blood droplet shape
      if (y > 0) {
        const factor = 1.0 - y * 0.35;
        x *= factor;
        z *= factor;
        y *= 1.35;
      } else {
        // Broaden base
        const factor = 1.0 + Math.abs(y) * 0.1;
        x *= factor;
        z *= factor;
      }
      pos.setXYZ(i, x, y, z);
    }
    sphereGeo.computeVertexNormals();

    // Translucent Medical Gel Material
    const dropMaterial = new THREE.MeshPhysicalMaterial({
      color: 0xb91c1c, // Crimson Red
      emissive: 0x450a0a,
      roughness: 0.12,
      metalness: 0.1,
      transmission: 0.65, // Glass/fluid transmission
      ior: 1.35, // Fluid index of refraction
      thickness: 1.8,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      reflectivity: 0.9,
    });

    const dropMesh = new THREE.Mesh(sphereGeo, dropMaterial);
    dropMesh.position.y = 0.2;
    scene.add(dropMesh);

    // 4. Inner Glowing Life Core
    const coreGeo = new THREE.SphereGeometry(0.7, 32, 32);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xff3355,
      wireframe: true,
      transparent: true,
      opacity: 0.25,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    coreMesh.position.y = 0.2;
    scene.add(coreMesh);

    // 5. Orbital Cellular Rings (Representing ABO Blood Groups & Platelets)
    const ringGeo1 = new THREE.TorusGeometry(2.4, 0.025, 16, 100);
    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0xf87171,
      metalness: 0.8,
      roughness: 0.2,
      emissive: 0x991b1b,
    });
    const ring1 = new THREE.Mesh(ringGeo1, ringMat1);
    ring1.rotation.x = Math.PI / 3;
    ring1.rotation.y = Math.PI / 6;
    scene.add(ring1);

    const ringGeo2 = new THREE.TorusGeometry(2.7, 0.02, 16, 100);
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      metalness: 0.9,
      roughness: 0.1,
      transparent: true,
      opacity: 0.4,
    });
    const ring2 = new THREE.Mesh(ringGeo2, ringMat2);
    ring2.rotation.x = -Math.PI / 4;
    ring2.rotation.y = -Math.PI / 5;
    scene.add(ring2);

    // 6. Floating Micro-Cell Particles (Platelets, Erythrocytes)
    const particleCount = 45;
    const particleGeo = new THREE.SphereGeometry(0.06, 12, 12);
    const particleMat = new THREE.MeshStandardMaterial({
      color: 0xff4d6d,
      roughness: 0.2,
      emissive: 0x991b1b,
    });
    const particleGroup = new THREE.Group();

    for (let i = 0; i < particleCount; i++) {
      const pMesh = new THREE.Mesh(particleGeo, particleMat);
      const angle = (i / particleCount) * Math.PI * 2;
      const radius = 2.1 + Math.sin(i * 3) * 0.8;
      const yOffset = (Math.sin(i * 5) * 1.5);
      pMesh.position.set(
        Math.cos(angle) * radius,
        yOffset,
        Math.sin(angle) * radius
      );
      pMesh.scale.setScalar(0.7 + Math.random() * 0.8);
      particleGroup.add(pMesh);
    }
    scene.add(particleGroup);

    // 7. Mouse interaction parallax
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = event.clientX - rect.left - rect.width / 2;
      const y = event.clientY - rect.top - rect.height / 2;
      mouseX = (x / rect.width) * 2;
      mouseY = -(y / rect.height) * 2;
    };

    window.addEventListener('mousemove', handleMouseMove);

    // 8. Animation Loop
    let animationFrameId: number;
    let clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Gentle floating / pulsation
      const breath = 1.0 + Math.sin(elapsedTime * 2.2) * 0.035;
      dropMesh.scale.set(breath, breath, breath);
      dropMesh.position.y = 0.2 + Math.sin(elapsedTime * 1.5) * 0.12;

      // Drop rotation
      dropMesh.rotation.y = elapsedTime * 0.35;
      coreMesh.rotation.y = -elapsedTime * 0.5;

      // Orbital rings rotation
      ring1.rotation.z = elapsedTime * 0.25;
      ring2.rotation.z = -elapsedTime * 0.2;

      // Particles orbit
      particleGroup.rotation.y = elapsedTime * 0.18;
      particleGroup.rotation.x = Math.sin(elapsedTime * 0.5) * 0.15;

      // Parallax easing
      targetX += (mouseX * 0.8 - targetX) * 0.05;
      targetY += (mouseY * 0.8 - targetY) * 0.05;

      camera.position.x = targetX * 1.2;
      camera.position.y = targetY * 1.2;
      camera.lookAt(0, 0.2, 0);

      renderer.render(scene, camera);
    };

    animate();

    // 9. Resize Handling
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      sphereGeo.dispose();
      dropMaterial.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      ringGeo1.dispose();
      ringMat1.dispose();
      ringGeo2.dispose();
      ringMat2.dispose();
      particleGeo.dispose();
      particleMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[400px] sm:h-[480px] lg:h-[540px] flex items-center justify-center">
      {/* Background glow effects */}
      <div className="absolute w-72 h-72 sm:w-96 sm:h-96 rounded-full bg-red-600/20 blur-3xl pointer-events-none -z-10 animate-pulse"></div>
      <div className="absolute w-48 h-48 rounded-full bg-rose-500/15 blur-2xl pointer-events-none -z-10"></div>

      {webglSupported ? (
        <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
      ) : (
        /* CSS 3D Fallback for non-WebGL devices */
        <div className="relative w-64 h-64 flex items-center justify-center">
          <div className="w-44 h-56 bg-gradient-to-b from-red-600 to-red-900 rounded-[50%_50%_50%_50%/60%_60%_40%_40%] shadow-2xl shadow-red-900/60 border-2 border-red-400/40 animate-pulse flex items-center justify-center">
            <div className="w-16 h-16 rounded-full bg-white/10 blur-xs"></div>
          </div>
          <div className="absolute inset-0 border-2 border-red-500/30 rounded-full animate-spin [animation-duration:12s]"></div>
          <div className="absolute inset-4 border border-rose-400/20 rounded-full animate-spin [animation-duration:8s] [animation-direction:reverse]"></div>
        </div>
      )}

      {/* Floating Info Cards for Depth */}
      <div className="absolute -bottom-2 -left-2 sm:bottom-6 sm:left-4 bg-slate-900/80 backdrop-blur-md border border-slate-700/80 p-3 sm:p-3.5 rounded-xl shadow-xl text-left pointer-events-none max-w-[200px]">
        <span className="text-[10px] text-red-400 font-bold uppercase tracking-wider block">Bio-Preservation</span>
        <div className="text-xs font-bold text-white mt-0.5">Tested &amp; Traceable Stock</div>
        <div className="text-[10px] text-slate-400 mt-0.5">5-point pathogen certified</div>
      </div>

      <div className="absolute -top-2 -right-2 sm:top-6 sm:right-4 bg-slate-900/80 backdrop-blur-md border border-slate-700/80 p-3 sm:p-3.5 rounded-xl shadow-xl text-right pointer-events-none max-w-[200px]">
        <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider block">Atomic Lock</span>
        <div className="text-xs font-bold text-white mt-0.5">Zero Double-Allocation</div>
        <div className="text-[10px] text-slate-400 mt-0.5">Pessimistic row locking</div>
      </div>
    </div>
  );
};
