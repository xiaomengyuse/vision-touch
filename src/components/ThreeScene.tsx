/**
 * ThreeScene.tsx — Three.js 3D 场景组件
 *
 * 在页面中央渲染一个可交互的 3D 物体（八面体 + 环形粒子环），
 * 根据手势数据实时变换旋转、缩放和颜色。
 *
 * 手势映射：
 *   OPEN_PALM  → 旋转物体（手部位置控制旋转角度）
 *   FIST       → 触发脉冲动画 + 颜色变化
 *   POINTING_UP → 旋转物体（同 OPEN_PALM）
 *   PINCH      → 缩放物体
 *   NONE       → 物体缓慢自动旋转
 */

import React, { useRef, useEffect, useCallback } from 'react';
import * as THREE from 'three';
import { GestureOutput } from '../utils/gestureMapping';

interface ThreeSceneProps {
  gestureData: GestureOutput;
  width?: number;
  height?: number;
}

const ThreeScene: React.FC<ThreeSceneProps> = ({
  gestureData,
  width = 500,
  height = 400,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const mainMeshRef = useRef<THREE.Mesh | null>(null);
  const particlesRef = useRef<THREE.Points | null>(null);
  const animFrameRef = useRef<number>(0);
  const targetRotation = useRef({ x: 0, y: 0 });
  const targetScale = useRef(1.0);
  const pulseRef = useRef(0); // 脉冲动画值

  // ---- 初始化 Three.js 场景 ----
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // ----- 场景 -----
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    // ----- 相机 -----
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 100);
    camera.position.set(0, 0, 5);
    cameraRef.current = camera;

    // ----- 渲染器 -----
    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // ----- 灯光 -----
    // 环境光 — 提供基础照明
    const ambientLight = new THREE.AmbientLight(0x404060, 1.5);
    scene.add(ambientLight);

    // 主方向光 — 产生立体感
    const directionalLight = new THREE.DirectionalLight(0xffffff, 2);
    directionalLight.position.set(5, 5, 5);
    scene.add(directionalLight);

    // 补光 — 减少暗面
    const fillLight = new THREE.DirectionalLight(0x8888ff, 1);
    fillLight.position.set(-5, -2, -3);
    scene.add(fillLight);

    // ----- 主体：八面体 (Octahedron) -----
    const geometry = new THREE.OctahedronGeometry(1, 0);
    const material = new THREE.MeshStandardMaterial({
      color: 0x00ff88,
      roughness: 0.3,
      metalness: 0.6,
      flatShading: false,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    scene.add(mesh);
    mainMeshRef.current = mesh;

    // ----- 装饰：线框球体 -----
    const wireGeo = new THREE.SphereGeometry(1.6, 24, 24);
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x00ff88,
      wireframe: true,
      transparent: true,
      opacity: 0.15,
    });
    const wireSphere = new THREE.Mesh(wireGeo, wireMat);
    scene.add(wireSphere);

    // ----- 粒子环 -----
    const particlesGeo = new THREE.BufferGeometry();
    const particlesCount = 200;
    const positions = new Float32Array(particlesCount * 3);
    for (let i = 0; i < particlesCount; i++) {
      const angle = (i / particlesCount) * Math.PI * 2;
      const radius = 2.0 + Math.random() * 0.3;
      positions[i * 3] = Math.cos(angle) * radius;
      positions[i * 3 + 1] = (Math.random() - 0.5) * 0.4;
      positions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particlesMat = new THREE.PointsMaterial({
      color: 0x44ffaa,
      size: 0.03,
      blending: THREE.AdditiveBlending,
    });
    const particles = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particles);
    particlesRef.current = particles;

    // ---- 动画循环 ----
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);

      // 目标值平滑过渡（lerp）
      const mesh = mainMeshRef.current;
      if (mesh) {
        mesh.rotation.y += (targetRotation.current.y - mesh.rotation.y) * 0.08;
        mesh.rotation.x += (targetRotation.current.x - mesh.rotation.x) * 0.08;

        const currentScale = mesh.scale.x;
        const nextScale = currentScale + (targetScale.current - currentScale) * 0.1;
        mesh.scale.setScalar(nextScale);

        // 脉冲效果衰减
        if (pulseRef.current > 0) {
          pulseRef.current *= 0.9;
          const pulseScale = 1 + pulseRef.current * 0.1;
          mesh.scale.setScalar(nextScale * pulseScale);
          if (pulseRef.current < 0.001) pulseRef.current = 0;
        }
      }

      // 粒子环缓慢旋转
      if (particlesRef.current) {
        particlesRef.current.rotation.y += 0.003;
        particlesRef.current.rotation.x += 0.001;
      }

      // 无手势时自动缓慢旋转
      if (gestureData.gesture === 'NONE') {
        targetRotation.current.y += 0.005;
      }

      renderer.render(scene, camera);
    };
    animate();

    // ---- 清理 ----
    return () => {
      cancelAnimationFrame(animFrameRef.current);
      renderer.dispose();
      geometry.dispose();
      material.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      particlesGeo.dispose();
      particlesMat.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [width, height]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---- 响应手势数据更新 ----
  useEffect(() => {
    targetRotation.current.y = gestureData.rotationY;
    targetRotation.current.x = gestureData.rotationX;
  }, [gestureData.rotationY, gestureData.rotationX]);

  useEffect(() => {
    targetScale.current = gestureData.scale;
  }, [gestureData.scale]);

  // ---- 确认动作（握拳瞬间）→ 颜色脉冲 ----
  const prevConfirmedRef = useRef(false);
  useEffect(() => {
    if (gestureData.confirmed && !prevConfirmedRef.current) {
      // 触发脉冲
      pulseRef.current = 1.0;

      // 随机切换物体颜色
      const mesh = mainMeshRef.current;
      if (mesh && mesh.material instanceof THREE.MeshStandardMaterial) {
        const colors = [0x00ff88, 0xff6b6b, 0xffd93d, 0x6bc5ff, 0xff6bd6, 0x6bff6b];
        const newColor = colors[Math.floor(Math.random() * colors.length)];
        mesh.material.color.setHex(newColor);
      }
    }
    prevConfirmedRef.current = gestureData.confirmed;
  }, [gestureData.confirmed]);

  // ---- 根据手势改变物体发光 ----
  useEffect(() => {
    const mesh = mainMeshRef.current;
    if (!mesh || !(mesh.material instanceof THREE.MeshStandardMaterial)) return;

    switch (gestureData.gesture) {
      case 'FIST':
        mesh.material.emissive?.setHex(0x331111);
        mesh.material.metalness = 0.8;
        break;
      case 'PINCH':
        mesh.material.emissive?.setHex(0x111133);
        mesh.material.metalness = 0.4;
        break;
      case 'OPEN_PALM':
      case 'POINTING_UP':
        mesh.material.emissive?.setHex(0x001111);
        mesh.material.metalness = 0.6;
        break;
      default:
        mesh.material.emissive?.setHex(0x000000);
        mesh.material.metalness = 0.6;
    }
  }, [gestureData.gesture]);

  return (
    <div
      ref={containerRef}
      className="relative rounded-xl overflow-hidden border-2 border-gray-700 shadow-lg
                 flex items-center justify-center bg-gradient-to-br from-gray-950 to-gray-900"
      style={{ width, height }}
    >
      {/* 占位 — Three.js canvas 由 useEffect 注入 */}
      {!containerRef.current && (
        <span className="text-gray-600">3D 场景加载中...</span>
      )}
    </div>
  );
};

export default ThreeScene;
