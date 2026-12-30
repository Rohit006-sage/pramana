"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export default function WalkScene() {
  const host = useRef<HTMLDivElement>(null);
  const [available, setAvailable] = useState(true);

  useEffect(() => {
    const canvasHost = host.current;
    if (!canvasHost || window.matchMedia("(prefers-reduced-motion: reduce)").matches || window.matchMedia("(max-width: 700px), (pointer: coarse)").matches) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ alpha: false, antialias: false, powerPreference: "low-power" });
    } catch {
      setAvailable(false);
      return;
    }
    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#0e1513");
    scene.fog = new THREE.FogExp2("#101a17", 0.025);
    const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 130);
    camera.position.set(0, 4.1, 13);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    canvasHost.appendChild(renderer.domElement);

    const world = new THREE.Group();
    scene.add(world);
    scene.add(new THREE.HemisphereLight(0x9ac9c0, 0x17221d, 1.15));
    const moon = new THREE.DirectionalLight(0xa4c9da, 2.2);
    moon.position.set(-7, 12, 8);
    scene.add(moon);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.MeshStandardMaterial({ color: 0x1a2822, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.4;
    world.add(ground);

    const pathMaterial = new THREE.MeshStandardMaterial({ color: 0x53645b, roughness: 0.8, metalness: 0.08 });
    for (let index = 0; index < 38; index += 1) {
      const z = 10 - index * 2.35;
      const bend = Math.sin(index * 0.12) * 1.7;
      const stone = new THREE.Mesh(new THREE.BoxGeometry(2.3 - Math.min(index * 0.02, 0.7), 0.09, 1.18), pathMaterial);
      stone.position.set(bend, -0.18, z);
      stone.rotation.y = Math.sin(index * 0.12) * 0.08;
      world.add(stone);
      if (index % 3 === 0) {
        const lantern = new THREE.Group();
        lantern.position.set(bend + (index % 2 ? 2.15 : -2.15), 0.45, z - 0.25);
        const core = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 1), new THREE.MeshBasicMaterial({ color: 0xffc77c }));
        lantern.add(core);
        const halo = new THREE.PointLight(0xf0a752, 2.4, 6, 2);
        lantern.add(halo);
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.65, 5), new THREE.MeshStandardMaterial({ color: 0x718379, roughness: 0.9 }));
        stem.position.y = -0.42;
        lantern.add(stem);
        world.add(lantern);
      }
    }

    const buildingMaterial = new THREE.MeshStandardMaterial({ color: 0x263b34, roughness: 0.95 });
    const windowMaterial = new THREE.MeshBasicMaterial({ color: 0xd9a86e });
    const hall = new THREE.Group();
    hall.position.set(0, 0, 18);
    const hallBody = new THREE.Mesh(new THREE.BoxGeometry(12, 5, 2.3), buildingMaterial);
    hallBody.position.y = 2.1;
    hall.add(hallBody);
    const roof = new THREE.Mesh(new THREE.ConeGeometry(8.5, 2.6, 4), new THREE.MeshStandardMaterial({ color: 0x31443b, roughness: 0.9 }));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 5.8;
    hall.add(roof);
    for (let row = 0; row < 2; row += 1) for (let column = 0; column < 7; column += 1) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.15), windowMaterial);
      pane.position.set(-4.7 + column * 1.55, 1.2 + row * 1.75, 1.17);
      hall.add(pane);
    }
    world.add(hall);

    for (let index = 0; index < 8; index += 1) {
      const width = 2.8 + Math.sin(index * 9) * 0.55;
      const height = 3 + (index % 4) * 1.15;
      const building = new THREE.Mesh(new THREE.BoxGeometry(width, height, 2.5), new THREE.MeshStandardMaterial({ color: index % 2 ? 0x31483c : 0x263e36, roughness: 0.95, emissive: 0x17251e, emissiveIntensity: 0.5 }));
      building.position.set((index - 3.5) * 3.8, height / 2 - 0.25, -62 - Math.sin(index) * 3);
      world.add(building);
      for (let row = 0; row < 3; row += 1) for (let column = 0; column < 2; column += 1) {
        const window = new THREE.Mesh(new THREE.PlaneGeometry(0.35, 0.5), windowMaterial);
        window.position.set(building.position.x - 0.5 + column * 0.9, 0.8 + row * 0.85, building.position.z + 1.26);
        world.add(window);
      }
    }

    const starsGeometry = new THREE.BufferGeometry();
    const stars = new Float32Array(420 * 3);
    for (let index = 0; index < stars.length; index += 3) {
      stars[index] = (Math.random() - 0.5) * 65;
      stars[index + 1] = Math.random() * 17 + 2;
      stars[index + 2] = Math.random() * -95 + 12;
    }
    starsGeometry.setAttribute("position", new THREE.BufferAttribute(stars, 3));
    const starField = new THREE.Points(starsGeometry, new THREE.PointsMaterial({ color: 0xd2e2d6, size: 0.045, transparent: true, opacity: 0.62 }));
    world.add(starField);

    let progress = 0;
    let targetProgress = 0;
    let frame = 0;
    let visible = !document.hidden;
    const pointer = { x: 0, targetX: 0 };
    const setProgress = () => { targetProgress = window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight); };
    const setPointer = (event: PointerEvent) => { pointer.targetX = (event.clientX / Math.max(1, window.innerWidth) - 0.5) * 0.55; };
    const resize = () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); };
    const visibility = () => { visible = !document.hidden; if (visible) frame = requestAnimationFrame(render); else cancelAnimationFrame(frame); };
    const render = () => {
      if (!visible) return;
      progress += (targetProgress - progress) * 0.045;
      pointer.x += (pointer.targetX - pointer.x) * 0.04;
      const z = 13 - progress * 68;
      camera.position.set(Math.sin(progress * Math.PI * 1.3) * 1.5 + pointer.x, 4.05 - Math.sin(progress * Math.PI) * 1.7, z);
      camera.lookAt(Math.sin(progress * Math.PI * 1.3) * 0.65, 0.25, z - 18);
      const dawn = new THREE.Color("#0e1513").lerp(new THREE.Color("#6b583f"), Math.max(0, (progress - 0.55) / 0.45));
      scene.background = dawn;
      if (scene.fog instanceof THREE.FogExp2) scene.fog.color.copy(dawn);
      renderer.render(scene, camera);
      frame = requestAnimationFrame(render);
    };
    setProgress();
    window.addEventListener("scroll", setProgress, { passive: true });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", setPointer, { passive: true });
    document.addEventListener("visibilitychange", visibility);
    frame = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", setProgress);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", setPointer);
      document.removeEventListener("visibilitychange", visibility);
      scene.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const material = object.material; if (Array.isArray(material)) material.forEach(item => item.dispose()); else material.dispose(); } });
      starsGeometry.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return <div className={`walk-scene ${available ? "" : "walk-scene-fallback"}`} ref={host} aria-hidden="true" />;
}
