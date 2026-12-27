"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import type { DishSceneConfig } from "@/lib/dishScenes";

export interface ProjectedAnchor {
  id: string;
  x: number; // px in canvas space
  y: number; // px in canvas space
  visible: boolean;
}

interface Dish3DCanvasProps {
  sceneConfig: DishSceneConfig;
  progress: number; // 0..1 scroll progress
  explode: number; // 0..1 explosion factor
  macroFactor: number; // 0..1 macro zoom
  finalFactor: number; // 0..1 final reveal
  pointer: { x: number; y: number }; // -1..1
  onAnchors?: (anchors: ProjectedAnchor[]) => void;
}

interface AnimatedPart {
  id: string;
  group: THREE.Object3D;
  homePos: THREE.Vector3;
  explodePos: THREE.Vector3;
  homeRot: THREE.Euler;
  explodeRot: THREE.Euler;
  isAnchor?: boolean;
  floatAmp?: number;
  floatSpeed?: number;
  phase?: number;
  orbitSpeed?: number;
}

function makeMat(color: string, roughness = 0.45, metalness = 0.08, emissive?: string, emissiveIntensity = 0.08) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness,
    metalness,
    ...(emissive ? { emissive: new THREE.Color(emissive), emissiveIntensity } : {}),
  });
}

function makePhysicalDroplet(color: string) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(color),
    roughness: 0.08,
    metalness: 0.05,
    transmission: 0.72,
    thickness: 0.65,
    ior: 1.36,
    clearcoat: 1,
    clearcoatRoughness: 0.06,
  });
}

function createStarAnise(mat: THREE.Material): THREE.Group {
  const g = new THREE.Group();
  const petalGeo = new THREE.BoxGeometry(0.11, 0.055, 0.28);
  for (let i = 0; i < 8; i++) {
    const p = new THREE.Mesh(petalGeo, mat);
    const angle = (i / 8) * Math.PI * 2;
    p.position.set(Math.cos(angle) * 0.14, 0, Math.sin(angle) * 0.14);
    p.rotation.y = -angle + Math.PI / 2;
    g.add(p);
  }
  const core = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), mat);
  g.add(core);
  return g;
}

function createLeaf(color: string, scale = 1): THREE.Mesh {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(0.16, 0.08, 0.18, 0.28, 0, 0.42);
  shape.bezierCurveTo(-0.18, 0.28, -0.16, 0.08, 0, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: false });
  geo.center();
  const mat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    roughness: 0.42,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const m = new THREE.Mesh(geo, mat);
  m.scale.setScalar(scale);
  return m;
}

function createKatoriBowl(rimColor: string, fillColor: string, radius = 0.62): THREE.Group {
  const g = new THREE.Group();
  const bodyGeo = new THREE.CylinderGeometry(radius, radius * 0.68, 0.44, 32, 1, false);
  const bodyMat = makeMat(rimColor, 0.24, 0.78);
  const body = new THREE.Mesh(bodyGeo, bodyMat);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const rimGeo = new THREE.TorusGeometry(radius, 0.045, 14, 36);
  const rim = new THREE.Mesh(rimGeo, makeMat("#D8A64E", 0.22, 0.85));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.22;
  g.add(rim);

  const fillGeo = new THREE.CylinderGeometry(radius * 0.91, radius * 0.88, 0.08, 32);
  const fill = new THREE.Mesh(fillGeo, makeMat(fillColor, 0.26, 0.04));
  fill.position.y = 0.19;
  g.add(fill);
  return g;
}

function buildBiryaniScene(root: THREE.Group, parts: AnimatedPart[]) {
  // 1. Hammered dark brass Handi vessel (heart/base anchor)
  const vessel = new THREE.Group();
  const potGeo = new THREE.SphereGeometry(1.75, 42, 24, 0, Math.PI * 2, Math.PI * 0.46, Math.PI * 0.54);
  const pot = new THREE.Mesh(potGeo, makeMat("#4A2C22", 0.28, 0.82));
  pot.scale.set(1.06, 0.76, 1.06);
  pot.position.y = 0.15;
  pot.castShadow = true;
  pot.receiveShadow = true;
  vessel.add(pot);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(1.74, 0.1, 18, 48), makeMat("#D49B43", 0.22, 0.9));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.3;
  vessel.add(rim);

  // Brass side handles
  [-1, 1].forEach((dir) => {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.06, 12, 20), makeMat("#C88E38", 0.25, 0.88));
    h.position.set(dir * 1.88, 0.02, 0);
    h.rotation.y = Math.PI / 2;
    vessel.add(h);
  });

  // Base spiced masala layer inside pot
  const baseFill = new THREE.Mesh(new THREE.CylinderGeometry(1.58, 1.4, 0.36, 36), makeMat("#9C3D1A", 0.52, 0.04));
  baseFill.position.y = 0.12;
  vessel.add(baseFill);

  root.add(vessel);
  parts.push({
    id: "heart",
    group: vessel,
    homePos: new THREE.Vector3(0, -0.35, 0),
    explodePos: new THREE.Vector3(0, -1.55, 0),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.18, 0.2, 0),
    isAnchor: true,
    floatAmp: 0.04,
    phase: 0,
  });

  // 2. Spiced paneer/chicken tender pieces layer
  const corePieces = new THREE.Group();
  const cubeGeo = new THREE.BoxGeometry(0.38, 0.24, 0.34);
  const meatColors = ["#C44D1F", "#D96A27", "#A83B18", "#E07D32"];
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + (i % 2) * 0.2;
    const r = i % 3 === 0 ? 0.45 : 0.92;
    const m = new THREE.Mesh(cubeGeo, makeMat(meatColors[i % meatColors.length], 0.46, 0.03));
    m.position.set(Math.cos(a) * r, (i % 2) * 0.14, Math.sin(a) * r);
    m.rotation.set(i * 0.4, a, i * 0.2);
    m.castShadow = true;
    corePieces.add(m);
  }
  root.add(corePieces);
  parts.push({
    id: "pieces",
    group: corePieces,
    homePos: new THREE.Vector3(0, 0.02, 0),
    explodePos: new THREE.Vector3(0, -0.62, 0.3),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.08, 0.55, 0),
    floatAmp: 0.06,
    phase: 0.8,
  });

  // 3. Instanced long-grain Basmati rice cloud (220 real 3D rice grains!)
  const riceGroup = new THREE.Group();
  const riceBase = new THREE.Mesh(new THREE.CylinderGeometry(1.52, 1.56, 0.28, 36), makeMat("#FBF0D9", 0.65, 0));
  riceBase.castShadow = true;
  riceGroup.add(riceBase);

  const grainGeo = new THREE.CapsuleGeometry(0.032, 0.17, 4, 8);
  const grainMat = makeMat("#FFF5E0", 0.52, 0.02);
  const count = 210;
  const grains = new THREE.InstancedMesh(grainGeo, grainMat, count);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < count; i++) {
    const r = Math.sqrt((i + 1) / count) * 1.48;
    const theta = i * 2.39996;
    const domeY = Math.cos((r / 1.5) * (Math.PI / 2)) * 0.48 + 0.08;
    dummy.position.set(Math.cos(theta) * r, domeY + (i % 5) * 0.02, Math.sin(theta) * r);
    dummy.rotation.set(Math.PI / 2 + (Math.sin(i) * 0.4), theta, Math.cos(i * 1.7) * 0.5);
    dummy.updateMatrix();
    grains.setMatrixAt(i, dummy.matrix);
  }
  grains.instanceMatrix.needsUpdate = true;
  riceGroup.add(grains);
  root.add(riceGroup);
  parts.push({
    id: "rice",
    group: riceGroup,
    homePos: new THREE.Vector3(0, 0.18, 0),
    explodePos: new THREE.Vector3(0, 0.68, 0.1),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.16, -0.3, 0),
    isAnchor: true,
    floatAmp: 0.05,
    phase: 1.5,
  });

  // 4. Saffron golden crown & curved strands
  const saffronGroup = new THREE.Group();
  const sGrainGeo = new THREE.CapsuleGeometry(0.03, 0.16, 4, 6);
  const sGrains = new THREE.InstancedMesh(sGrainGeo, makeMat("#FFB82E", 0.36, 0.06, "#FF9D38", 0.22), 54);
  for (let i = 0; i < 54; i++) {
    const r = Math.sqrt(i / 54) * 1.05;
    const t = i * 2.4;
    dummy.position.set(Math.cos(t) * r, Math.cos(r * 0.9) * 0.24, Math.sin(t) * r);
    dummy.rotation.set(Math.PI / 2 + Math.sin(i) * 0.3, t, 0.3);
    dummy.updateMatrix();
    sGrains.setMatrixAt(i, dummy.matrix);
  }
  sGrains.instanceMatrix.needsUpdate = true;
  saffronGroup.add(sGrains);
  for (let i = 0; i < 7; i++) {
    const strand = new THREE.Mesh(
      new THREE.TorusGeometry(0.16, 0.016, 8, 18, Math.PI * 1.1),
      makeMat("#D92B1B", 0.3, 0.1, "#F04B32", 0.35)
    );
    const a = (i / 7) * Math.PI * 2;
    strand.position.set(Math.cos(a) * 0.55, 0.24 + (i % 2) * 0.1, Math.sin(a) * 0.55);
    strand.rotation.set(a, i, 0.5);
    saffronGroup.add(strand);
  }
  root.add(saffronGroup);
  parts.push({
    id: "saffron",
    group: saffronGroup,
    homePos: new THREE.Vector3(0, 0.42, 0),
    explodePos: new THREE.Vector3(0.45, 1.52, 0.25),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.12, 0.45, -0.08),
    isAnchor: true,
    floatAmp: 0.07,
    phase: 2.1,
  });

  // 5. Crispy caramelized fried onions (birista arcs)
  const onionGroup = new THREE.Group();
  const onionGeo = new THREE.TorusGeometry(0.24, 0.032, 8, 18, Math.PI * 0.85);
  for (let i = 0; i < 16; i++) {
    const m = new THREE.Mesh(onionGeo, makeMat(i % 2 === 0 ? "#8B4216" : "#A65620", 0.48, 0.04));
    const a = (i / 16) * Math.PI * 2;
    const r = 0.28 + (i % 3) * 0.36;
    m.position.set(Math.cos(a) * r, (i % 3) * 0.08, Math.sin(a) * r);
    m.rotation.set(Math.PI / 2 + Math.sin(i) * 0.45, a, Math.cos(i) * 0.5);
    onionGroup.add(m);
  }
  root.add(onionGroup);
  parts.push({
    id: "onions",
    group: onionGroup,
    homePos: new THREE.Vector3(0, 0.5, 0),
    explodePos: new THREE.Vector3(-1.35, 1.05, 0.55),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.25, 0.6, 0.18),
    isAnchor: true,
    floatAmp: 0.08,
    phase: 3.1,
  });

  // 6. Fresh Mint & Coriander leaves
  const herbGroup = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const lf = createLeaf(i % 2 === 0 ? "#4D8A38" : "#6D9D57", 0.9 + (i % 3) * 0.18);
    const a = (i / 10) * Math.PI * 2;
    const r = 0.25 + (i % 2) * 0.48;
    lf.position.set(Math.cos(a) * r, (i % 3) * 0.06, Math.sin(a) * r);
    lf.rotation.set(-Math.PI / 2 + Math.sin(i) * 0.35, a, i * 0.4);
    herbGroup.add(lf);
  }
  root.add(herbGroup);
  parts.push({
    id: "herbs",
    group: herbGroup,
    homePos: new THREE.Vector3(0, 0.62, 0),
    explodePos: new THREE.Vector3(1.42, 0.72, 0.6),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(-0.2, 0.8, 0.22),
    isAnchor: true,
    floatAmp: 0.09,
    phase: 4.0,
  });

  // 7. Whole aromatic spices (star anise, cinnamon, cardamom pods)
  const spiceGroup = new THREE.Group();
  const aniseMat = makeMat("#5A2D18", 0.52, 0.05);
  for (let i = 0; i < 3; i++) {
    const anise = createStarAnise(aniseMat);
    const a = (i / 3) * Math.PI * 2;
    anise.position.set(Math.cos(a) * 0.65, i * 0.12, Math.sin(a) * 0.65);
    anise.rotation.set(0.4 + i * 0.3, a, 0.2);
    spiceGroup.add(anise);
  }
  const cinn = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.75, 12), makeMat("#7A3A1E", 0.68, 0));
  cinn.position.set(-0.25, 0.1, 0.2);
  cinn.rotation.set(0.3, 0.4, Math.PI / 2.6);
  spiceGroup.add(cinn);
  for (let i = 0; i < 5; i++) {
    const pod = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.11, 6, 8), makeMat("#8EA452", 0.48, 0));
    pod.position.set(Math.cos(i * 1.3) * 0.55, 0.2, Math.sin(i * 1.3) * 0.55);
    pod.rotation.set(i, i * 0.6, 0.4);
    spiceGroup.add(pod);
  }
  root.add(spiceGroup);
  parts.push({
    id: "spices",
    group: spiceGroup,
    homePos: new THREE.Vector3(0, 0.16, 0),
    explodePos: new THREE.Vector3(-1.35, -0.55, 0.7),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.3, -0.7, 0.2),
    isAnchor: true,
    floatAmp: 0.08,
    phase: 2.5,
  });
}

function buildDosaScene(root: THREE.Group, parts: AnimatedPart[]) {
  // Base serving plate
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.05, 0.14, 48), makeMat("#2A2226", 0.4, 0.25));
  plate.position.y = -0.55;
  plate.receiveShadow = true;
  root.add(plate);

  // Two curved dosa wings that hinge open!
  const shellGeo = new THREE.CylinderGeometry(0.82, 0.66, 2.95, 36, 1, true, 0, Math.PI);
  const dosaMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#D99430"),
    roughness: 0.56,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });
  const topShell = new THREE.Mesh(shellGeo, dosaMat);
  topShell.rotation.z = Math.PI / 2;
  topShell.castShadow = true;
  root.add(topShell);
  parts.push({
    id: "shell-left",
    group: topShell,
    homePos: new THREE.Vector3(0, -0.02, 0),
    explodePos: new THREE.Vector3(-0.35, 1.08, 0.35),
    homeRot: new THREE.Euler(0, 0, Math.PI / 2),
    explodeRot: new THREE.Euler(-0.65, 0.3, Math.PI / 2 + 0.14),
    isAnchor: true,
    floatAmp: 0.05,
    phase: 0.4,
  });

  const bottomShell = new THREE.Mesh(shellGeo, dosaMat);
  bottomShell.rotation.set(Math.PI, 0, Math.PI / 2);
  root.add(bottomShell);
  parts.push({
    id: "shell-base",
    group: bottomShell,
    homePos: new THREE.Vector3(0, -0.04, 0),
    explodePos: new THREE.Vector3(0, -0.42, -0.15),
    homeRot: new THREE.Euler(Math.PI, 0, Math.PI / 2),
    explodeRot: new THREE.Euler(Math.PI + 0.15, -0.1, Math.PI / 2),
    floatAmp: 0.02,
  });

  // Golden potato masala filling
  const filling = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const chunk = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.24 + (i % 3) * 0.05, 1),
      makeMat(i % 2 === 0 ? "#F2B632" : "#E0991E", 0.58, 0.02)
    );
    chunk.position.set((i - 7.5) * 0.12, (i % 2) * 0.08, Math.sin(i * 1.4) * 0.28);
    chunk.castShadow = true;
    filling.add(chunk);
  }
  root.add(filling);
  parts.push({
    id: "potato",
    group: filling,
    homePos: new THREE.Vector3(0, 0, 0),
    explodePos: new THREE.Vector3(0, 0.42, 0.72),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.1, 0.25, 0),
    isAnchor: true,
    floatAmp: 0.06,
    phase: 1.2,
  });

  // Mustard seeds burst
  const seeds = new THREE.Group();
  const sGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const sMat = makeMat("#261710", 0.35, 0.2);
  for (let i = 0; i < 24; i++) {
    const m = new THREE.Mesh(sGeo, sMat);
    const a = (i / 24) * Math.PI * 2;
    m.position.set(Math.cos(a) * (0.4 + (i % 3) * 0.25), (i % 4) * 0.12, Math.sin(a) * 0.5);
    seeds.add(m);
  }
  root.add(seeds);
  parts.push({
    id: "mustard",
    group: seeds,
    homePos: new THREE.Vector3(0, 0.08, 0),
    explodePos: new THREE.Vector3(1.15, 1.12, 0.5),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.3, 0.8, 0.2),
    isAnchor: true,
    floatAmp: 0.09,
    phase: 2.0,
  });

  // Curry leaves
  const leaves = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const l = createLeaf("#3F7A33", 0.85);
    l.position.set((i - 3.5) * 0.18, (i % 2) * 0.14, Math.sin(i) * 0.26);
    l.rotation.set(i * 0.3, i * 0.8, 0.4);
    leaves.add(l);
  }
  root.add(leaves);
  parts.push({
    id: "curry-leaves",
    group: leaves,
    homePos: new THREE.Vector3(0, 0.1, 0),
    explodePos: new THREE.Vector3(-1.32, 0.65, 0.65),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.2, -0.5, 0.3),
    isAnchor: true,
    floatAmp: 0.09,
    phase: 2.8,
  });

  // Coconut chutney katori
  const chutney = createKatoriBowl("#8F949C", "#FAF6ED", 0.56);
  root.add(chutney);
  parts.push({
    id: "chutney",
    group: chutney,
    homePos: new THREE.Vector3(-1.55, -0.25, 0.7),
    explodePos: new THREE.Vector3(-2.15, -0.35, 0.95),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.18, 0.2, 0),
    isAnchor: true,
    floatAmp: 0.06,
    phase: 3.4,
  });

  // Steaming sambar katori
  const sambar = createKatoriBowl("#B9843B", "#D94F1E", 0.58);
  root.add(sambar);
  parts.push({
    id: "sambar",
    group: sambar,
    homePos: new THREE.Vector3(1.55, -0.25, 0.7),
    explodePos: new THREE.Vector3(2.15, -0.3, 0.95),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.18, -0.2, 0),
    isAnchor: true,
    floatAmp: 0.06,
    phase: 4.1,
  });
}

function buildPaniPuriScene(root: THREE.Group, parts: AnimatedPart[]) {
  const puriMat = makeMat("#D98F34", 0.58, 0.02);

  // Lower crisp puri hemisphere
  const bottomDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.18, 40, 22, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
    puriMat
  );
  bottomDome.castShadow = true;
  root.add(bottomDome);
  parts.push({
    id: "puri-base",
    group: bottomDome,
    homePos: new THREE.Vector3(0, 0, 0),
    explodePos: new THREE.Vector3(0, -0.82, 0),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.15, 0, 0),
    floatAmp: 0.04,
  });

  // Top cracked puri cap lifting up!
  const topDome = new THREE.Mesh(
    new THREE.SphereGeometry(1.16, 40, 22, 0, Math.PI * 2, 0, Math.PI * 0.48),
    puriMat
  );
  topDome.castShadow = true;
  root.add(topDome);
  parts.push({
    id: "puri-top",
    group: topDome,
    homePos: new THREE.Vector3(0, 0.02, 0),
    explodePos: new THREE.Vector3(0.08, 1.38, 0.15),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(-0.34, 0.25, -0.18),
    isAnchor: true,
    floatAmp: 0.07,
    phase: 0.5,
  });

  // Spiced potato & chickpea filling spheres
  const filling = new THREE.Group();
  for (let i = 0; i < 16; i++) {
    const g = i % 3 === 0 ? new THREE.SphereGeometry(0.18, 14, 14) : new THREE.DodecahedronGeometry(0.22, 1);
    const col = i % 3 === 0 ? "#D6A156" : i % 2 === 0 ? "#E4B238" : "#C46D28";
    const m = new THREE.Mesh(g, makeMat(col, 0.52, 0));
    const a = (i / 16) * Math.PI * 2;
    m.position.set(Math.cos(a) * 0.48, (i % 3) * 0.12 - 0.1, Math.sin(a) * 0.48);
    filling.add(m);
  }
  root.add(filling);
  parts.push({
    id: "filling",
    group: filling,
    homePos: new THREE.Vector3(0, -0.18, 0),
    explodePos: new THREE.Vector3(0, 0.08, 0.35),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.12, 0.65, 0),
    isAnchor: true,
    floatAmp: 0.06,
    phase: 1.4,
  });

  // Translucent Mint Water Droplets!
  const mintDrops = new THREE.Group();
  const dropGeo = new THREE.SphereGeometry(0.22, 24, 24);
  const mintMat = makePhysicalDroplet("#48B05A");
  [
    [0.1, 0.25, 0],
    [-0.35, 0.55, 0.22],
    [0.42, -0.18, -0.15],
    [0.2, 0.85, 0.35],
    [-0.12, -0.42, 0.3],
  ].forEach(([x, y, z], i) => {
    const d = new THREE.Mesh(dropGeo, mintMat);
    d.scale.setScalar(0.6 + (i % 3) * 0.28);
    d.position.set(x, y, z);
    mintDrops.add(d);
  });
  root.add(mintDrops);
  parts.push({
    id: "mint-water",
    group: mintDrops,
    homePos: new THREE.Vector3(0.4, 0, 0),
    explodePos: new THREE.Vector3(1.55, 0.55, 0.65),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.2, 0.7, 0.1),
    isAnchor: true,
    floatAmp: 0.12,
    phase: 2.0,
  });

  // Translucent Tamarind Ruby Droplets!
  const tamDrops = new THREE.Group();
  const tamMat = makePhysicalDroplet("#C93622");
  [
    [0, 0.15, 0],
    [0.35, 0.45, -0.2],
    [-0.35, -0.2, 0.25],
    [0.15, -0.5, 0.18],
  ].forEach(([x, y, z], i) => {
    const d = new THREE.Mesh(dropGeo, tamMat);
    d.scale.setScalar(0.55 + (i % 2) * 0.35);
    d.position.set(x, y, z);
    tamDrops.add(d);
  });
  root.add(tamDrops);
  parts.push({
    id: "tamarind",
    group: tamDrops,
    homePos: new THREE.Vector3(-0.35, 0, 0),
    explodePos: new THREE.Vector3(-1.58, 0.38, 0.55),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(-0.15, -0.55, 0.2),
    isAnchor: true,
    floatAmp: 0.12,
    phase: 2.9,
  });

  // Golden Crispy Sev
  const sev = new THREE.Group();
  const sevGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.45, 6);
  const sevMat = makeMat("#F5C342", 0.42, 0.05);
  for (let i = 0; i < 20; i++) {
    const s = new THREE.Mesh(sevGeo, sevMat);
    s.position.set(Math.cos(i) * 0.38, (i % 3) * 0.08, Math.sin(i * 1.4) * 0.38);
    s.rotation.set(i * 0.6, i * 0.9, Math.PI / 2);
    sev.add(s);
  }
  root.add(sev);
  parts.push({
    id: "sev",
    group: sev,
    homePos: new THREE.Vector3(0, 0.15, 0),
    explodePos: new THREE.Vector3(1.25, -0.82, 0.55),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.3, 0.4, 0.2),
    isAnchor: true,
    floatAmp: 0.08,
    phase: 3.6,
  });

  // Fresh Coriander
  const herb = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const lf = createLeaf("#5C9E42", 0.85);
    lf.position.set(Math.cos(i * 0.9) * 0.3, (i % 2) * 0.12, Math.sin(i * 0.9) * 0.3);
    lf.rotation.set(-0.6, i, 0.3);
    herb.add(lf);
  }
  root.add(herb);
  parts.push({
    id: "coriander",
    group: herb,
    homePos: new THREE.Vector3(0, 0.22, 0),
    explodePos: new THREE.Vector3(-1.18, -0.88, 0.55),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.18, -0.5, 0.2),
    isAnchor: true,
    floatAmp: 0.09,
    phase: 4.2,
  });
}

function buildPaneerTikkaScene(root: THREE.Group, parts: AnimatedPart[]) {
  // Steel skewer
  const skewer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.04, 0.04, 4.1, 14),
    makeMat("#C8CCD4", 0.18, 0.95)
  );
  skewer.rotation.z = Math.PI / 2;
  root.add(skewer);
  parts.push({
    id: "skewer",
    group: skewer,
    homePos: new THREE.Vector3(0, 0, 0),
    explodePos: new THREE.Vector3(0, -1.05, -0.5),
    homeRot: new THREE.Euler(0, 0, Math.PI / 2),
    explodeRot: new THREE.Euler(0, 0.25, Math.PI / 2),
    floatAmp: 0.02,
  });

  // Charred Paneer Cubes Core
  const cubes = new THREE.Group();
  const cubeGeo = new THREE.BoxGeometry(0.68, 0.62, 0.62);
  [-1.12, -0.36, 0.4, 1.15].forEach((x, i) => {
    const c = new THREE.Mesh(cubeGeo, makeMat(i % 2 === 0 ? "#E05B2B" : "#C9481E", 0.44, 0.05));
    c.position.set(x, 0, 0);
    c.rotation.x = i * 0.22;
    c.castShadow = true;
    cubes.add(c);

    // Subtle grill char stripe
    const charStripe = new THREE.Mesh(new THREE.BoxGeometry(0.69, 0.09, 0.64), makeMat("#2A1812", 0.8, 0));
    charStripe.position.set(x, 0.14, 0);
    cubes.add(charStripe);
  });
  root.add(cubes);
  parts.push({
    id: "paneer-core",
    group: cubes,
    homePos: new THREE.Vector3(0, 0, 0),
    explodePos: new THREE.Vector3(0, 0.08, 0.35),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.14, 0.2, 0),
    isAnchor: true,
    floatAmp: 0.05,
    phase: 0.3,
  });

  // Swirling Yogurt Marinade ring
  const marinade = new THREE.Mesh(
    new THREE.TorusGeometry(1.45, 0.11, 16, 48, Math.PI * 1.6),
    makeMat("#F26C36", 0.28, 0.08, "#F04B32", 0.18)
  );
  root.add(marinade);
  parts.push({
    id: "marinade",
    group: marinade,
    homePos: new THREE.Vector3(0, 0, -0.2),
    explodePos: new THREE.Vector3(0, 1.18, 0.25),
    homeRot: new THREE.Euler(Math.PI / 2, 0, 0),
    explodeRot: new THREE.Euler(Math.PI / 2.6, 0.4, 0.35),
    isAnchor: true,
    orbitSpeed: 0.6,
    floatAmp: 0.07,
    phase: 1.1,
  });

  // Bell Peppers orbiting
  const peppers = new THREE.Group();
  const pepGeo = new THREE.BoxGeometry(0.5, 0.16, 0.5);
  ["#4D8F38", "#F04B32", "#FFB830"].forEach((col, i) => {
    const p = new THREE.Mesh(pepGeo, makeMat(col, 0.34, 0.06));
    p.position.set(i * 0.45 - 0.45, i * 0.12, Math.sin(i) * 0.35);
    p.rotation.set(0.4, i * 0.9, 0.2);
    peppers.add(p);
  });
  root.add(peppers);
  parts.push({
    id: "peppers",
    group: peppers,
    homePos: new THREE.Vector3(-0.75, 0, 0.2),
    explodePos: new THREE.Vector3(-1.82, 0.35, 0.5),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.35, -0.6, 0.2),
    isAnchor: true,
    floatAmp: 0.09,
    phase: 1.9,
  });

  // Red Chilli embers
  const chillis = new THREE.Group();
  const chGeo = new THREE.ConeGeometry(0.11, 0.58, 12);
  for (let i = 0; i < 4; i++) {
    const ch = new THREE.Mesh(chGeo, makeMat("#D92B1B", 0.28, 0.08, "#F04B32", 0.25));
    ch.position.set(Math.cos(i * 1.5) * 0.3, Math.sin(i * 1.5) * 0.25, 0);
    ch.rotation.z = i * 0.9;
    chillis.add(ch);
  }
  root.add(chillis);
  parts.push({
    id: "chilli",
    group: chillis,
    homePos: new THREE.Vector3(0.75, 0.15, 0.15),
    explodePos: new THREE.Vector3(1.85, 0.42, 0.55),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.25, 0.8, 0.3),
    isAnchor: true,
    floatAmp: 0.1,
    phase: 2.6,
  });

  // Pickled Onion rings
  const onions = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.055, 10, 24), makeMat("#E3B2C8", 0.38, 0));
    r.position.set(i * 0.16 - 0.24, (i % 2) * 0.18, i * 0.08);
    onions.add(r);
  }
  root.add(onions);
  parts.push({
    id: "onion",
    group: onions,
    homePos: new THREE.Vector3(-0.6, -0.2, 0.3),
    explodePos: new THREE.Vector3(-1.35, -0.95, 0.65),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.4, -0.4, 0.25),
    isAnchor: true,
    floatAmp: 0.08,
    phase: 3.3,
  });

  // Mint chutney bowl
  const mintBowl = createKatoriBowl("#9CA3AF", "#4F9B46", 0.52);
  root.add(mintBowl);
  parts.push({
    id: "mint-chutney",
    group: mintBowl,
    homePos: new THREE.Vector3(1.4, -0.5, 0.6),
    explodePos: new THREE.Vector3(1.55, -0.92, 0.85),
    homeRot: new THREE.Euler(0, 0, 0),
    explodeRot: new THREE.Euler(0.22, -0.25, 0),
    isAnchor: true,
    floatAmp: 0.06,
    phase: 4.0,
  });
}

function buildThaliScene(root: THREE.Group, parts: AnimatedPart[]) {
  // Glossy Banana leaf base
  const leaf = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.35, 0.08, 48), makeMat("#3D7A36", 0.34, 0.08));
  leaf.scale.set(1.18, 1, 0.92);
  leaf.position.y = -0.35;
  leaf.receiveShadow = true;
  root.add(leaf);

  const items: Array<{ id: string; color: string; rim: string; angle: number; rHome: number; rExp: number; radius: number }> = [
    { id: "steamed-rice", color: "#FAF5EB", rim: "#D4A14E", angle: 0, rHome: 0, rExp: 0, radius: 0.68 },
    { id: "thali-sambar", color: "#D94F1E", rim: "#C89543", angle: -Math.PI / 2, rHome: 1.25, rExp: 2.05, radius: 0.44 },
    { id: "rasam", color: "#B83518", rim: "#C89543", angle: -Math.PI / 6, rHome: 1.25, rExp: 2.05, radius: 0.42 },
    { id: "poriyal", color: "#6D9D57", rim: "#C89543", angle: Math.PI / 6, rHome: 1.25, rExp: 2.05, radius: 0.43 },
    { id: "papad", color: "#F2CE74", rim: "#E0AF42", angle: Math.PI / 2, rHome: 1.28, rExp: 2.08, radius: 0.48 },
    { id: "pickle", color: "#9C1E1C", rim: "#C89543", angle: (5 * Math.PI) / 6, rHome: 1.25, rExp: 2.05, radius: 0.4 },
    { id: "curd", color: "#FFFFFF", rim: "#C89543", angle: (-5 * Math.PI) / 6, rHome: 1.25, rExp: 2.05, radius: 0.42 },
  ];

  items.forEach((item, idx) => {
    const bowl =
      item.id === "papad"
        ? (() => {
            const g = new THREE.Group();
            const disc = new THREE.Mesh(
              new THREE.CylinderGeometry(item.radius, item.radius, 0.055, 36),
              makeMat(item.color, 0.56, 0.02)
            );
            disc.castShadow = true;
            g.add(disc);
            return g;
          })()
        : createKatoriBowl(item.rim, item.color, item.radius);

    const hx = Math.cos(item.angle) * item.rHome;
    const hz = Math.sin(item.angle) * item.rHome;
    const ex = Math.cos(item.angle) * item.rExp;
    const ez = Math.sin(item.angle) * item.rExp;

    root.add(bowl);
    parts.push({
      id: item.id,
      group: bowl,
      homePos: new THREE.Vector3(hx, item.rHome === 0 ? -0.08 : -0.1, hz),
      explodePos: new THREE.Vector3(ex, item.rHome === 0 ? 0.55 : 0.25 + (idx % 2) * 0.22, ez),
      homeRot: new THREE.Euler(0, 0, 0),
      explodeRot: new THREE.Euler(0.18, idx * 0.2, 0),
      isAnchor: true,
      floatAmp: 0.07,
      phase: idx * 0.7,
    });
  });
}

export function Dish3DCanvas({
  sceneConfig,
  progress,
  explode,
  macroFactor,
  finalFactor,
  pointer,
  onAnchors,
}: Dish3DCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({ progress, explode, macroFactor, finalFactor, pointer });
  const onAnchorsRef = useRef(onAnchors);

  useEffect(() => {
    stateRef.current = { progress, explode, macroFactor, finalFactor, pointer };
  }, [progress, explode, macroFactor, finalFactor, pointer]);

  useEffect(() => {
    onAnchorsRef.current = onAnchors;
  }, [onAnchors]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 2.35, 6.8);

    // Three-point warm cinematic food-photography lighting
    const hemi = new THREE.HemisphereLight("#FFF4E6", "#251321", 1.1);
    scene.add(hemi);

    const key = new THREE.DirectionalLight("#FFF1DC", 2.4);
    key.position.set(4.5, 6.8, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    scene.add(key);

    const rim = new THREE.DirectionalLight(sceneConfig.accent, 1.5);
    rim.position.set(-5.2, 3.2, -4.5);
    scene.add(rim);

    const fill = new THREE.PointLight("#FF9D38", 1.1, 14);
    fill.position.set(-3.5, 1.4, 3.8);
    scene.add(fill);

    // Main rotating dish root
    const dishRoot = new THREE.Group();
    scene.add(dishRoot);

    const parts: AnimatedPart[] = [];
    if (sceneConfig.id === "biryani") buildBiryaniScene(dishRoot, parts);
    else if (sceneConfig.id === "dosa") buildDosaScene(dishRoot, parts);
    else if (sceneConfig.id === "panipuri") buildPaniPuriScene(dishRoot, parts);
    else if (sceneConfig.id === "paneer") buildPaneerTikkaScene(dishRoot, parts);
    else buildThaliScene(dishRoot, parts);

    // Ambient floating spice dust particles in real 3D
    const dustCount = 70;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 9;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 6;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 5;
    }
    dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
    const dustMat = new THREE.PointsMaterial({
      color: new THREE.Color("#FFD66B"),
      size: 0.06,
      transparent: true,
      opacity: 0.55,
    });
    const dust = new THREE.Points(dustGeo, dustMat);
    scene.add(dust);

    // Soft rising 3D steam puffs
    const steamGroup = new THREE.Group();
    const steamMat = new THREE.MeshBasicMaterial({
      color: "#FFF4E6",
      transparent: true,
      opacity: 0.08,
      depthWrite: false,
    });
    const steamPuffs: Array<{ mesh: THREE.Mesh; speed: number; offset: number; x: number; z: number }> = [];
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.45 + (i % 3) * 0.16, 12, 12), steamMat);
      const x = (Math.random() - 0.5) * 1.4;
      const z = (Math.random() - 0.5) * 1.0;
      m.position.set(x, 0.8 + i * 0.35, z);
      steamGroup.add(m);
      steamPuffs.push({ mesh: m, speed: 0.32 + Math.random() * 0.25, offset: i * 0.85, x, z });
    }
    scene.add(steamGroup);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    const projVec = new THREE.Vector3();
    let lastAnchorEmit = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { explode: ex, macroFactor: mf, finalFactor: ff, pointer: pt, progress: pr } = stateRef.current;

      // Camera choreography (Hero -> Explode pull-back -> Macro push-in -> Reassemble -> Final Reveal)
      const isNarrow = (container.clientWidth || 1000) < 768;
      const baseZ = isNarrow ? 9.2 : 6.7;
      const targetZ = baseZ + ex * 1.05 - mf * 2.15 + ff * 0.25;
      const targetY = 2.15 + ex * 0.38 - mf * 0.65 + pt.y * 0.35;
      const targetX = pt.x * 0.55;

      camera.position.x += (targetX - camera.position.x) * 0.08;
      camera.position.y += (targetY - camera.position.y) * 0.08;
      camera.position.z += (targetZ - camera.position.z) * 0.08;
      camera.lookAt(0, ex * 0.14, 0);

      // Gentle turntable rotation linked to scroll + breathing
      dishRoot.rotation.y = pr * Math.PI * 0.95 + Math.sin(t * 0.35) * 0.16 + pt.x * 0.22;
      dishRoot.rotation.x = Math.sin(t * 0.25) * 0.03 + pt.y * 0.08;

      // Animate every independent 3D ingredient part!
      for (const p of parts) {
        const floatY = Math.sin(t * (p.floatSpeed ?? 1.4) + (p.phase ?? 0)) * (p.floatAmp ?? 0.05) * (0.3 + ex * 0.9);
        p.group.position.lerpVectors(p.homePos, p.explodePos, ex);
        p.group.position.y += floatY;

        p.group.rotation.x = THREE.MathUtils.lerp(p.homeRot.x, p.explodeRot.x, ex);
        p.group.rotation.y =
          THREE.MathUtils.lerp(p.homeRot.y, p.explodeRot.y, ex) +
          (p.orbitSpeed ? t * p.orbitSpeed * ex : 0);
        p.group.rotation.z = THREE.MathUtils.lerp(p.homeRot.z, p.explodeRot.z, ex);
      }

      // Dust shimmer
      dust.rotation.y = t * 0.04;
      dustMat.opacity = 0.32 + ex * 0.36;

      // Rising steam
      steamPuffs.forEach((sp) => {
        const cycle = (t * sp.speed + sp.offset) % 3.2;
        sp.mesh.position.set(
          sp.x + Math.sin(t + sp.offset) * 0.18,
          0.55 + cycle * 0.95,
          sp.z
        );
        sp.mesh.scale.setScalar(0.55 + cycle * 0.38);
      });
      steamMat.opacity = (0.045 + ff * 0.055) * (1 - ex * 0.35);

      renderer.render(scene, camera);

      // Project real 3D ingredient anchors into 2D screen coordinates for Figma-sharp SVG callout lines
      const now = performance.now();
      if (onAnchorsRef.current && now - lastAnchorEmit > 32) {
        lastAnchorEmit = now;
        const w = container.clientWidth || 1;
        const h = container.clientHeight || 1;
        const anchors: ProjectedAnchor[] = parts
          .filter((p) => p.isAnchor)
          .map((p) => {
            p.group.getWorldPosition(projVec);
            projVec.project(camera);
            return {
              id: p.id,
              x: (projVec.x * 0.5 + 0.5) * w,
              y: (-projVec.y * 0.5 + 0.5) * h,
              visible: projVec.z < 1 && projVec.z > -1,
            };
          });
        onAnchorsRef.current(anchors);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.Points || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
    };
  }, [sceneConfig]);

  return <div ref={containerRef} className="absolute inset-0 h-full w-full" aria-label={`Interactive 3D model of ${sceneConfig.name}`} />;
}
