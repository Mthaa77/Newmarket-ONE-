'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  Layers,
  MapPin,
  Maximize2,
} from 'lucide-react';
import type { Unit } from '@/lib/types';
import {
  CONTEXT_PADS,
  ENTRANCE_MARKERS,
  generateParkingStalls,
  mapUnitsToNewmarket3DSlots,
  ROAD_SEGMENTS,
  type BlueprintSlot,
} from '@/lib/newmarket-3d-layout';

export interface MallUnitVisual {
  unit: Unit;
  colorHex: string;
  label: string;
  statusText?: string;
}

interface MallThreeTwinProps {
  unitVisuals: MallUnitVisual[];
  propertyId: string;
  layer?: 'occupancy' | 'maintenance' | 'leasing' | 'campaigns';
  selectedUnitId: string | null;
  onSelectUnit: (unitId: string) => void;
  compact?: boolean;
}

type CameraPreset = 'overview' | 'west' | 'central' | 'east' | 'south';
type MassingMode = 'architectural' | 'gla_extrude';
type ColorFinishMode = 'reference' | 'layer';

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [-0.5, 58, 38], target: [-0.5, 0, -1] },
  west: { pos: [-16, 17, 15], target: [-11, 0.5, -2.5] },
  central: { pos: [-5, 14.5, 13], target: [-5.5, 0.5, -0.5] },
  east: { pos: [14, 18, 14], target: [11.5, 0.5, -6.5] },
  south: { pos: [18, 17, 21], target: [17, 0.5, 5] },
};

function createSiteDraftingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#F7F9FC';
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
    ctx.lineWidth = 1;
    for (let i = 0; i <= 512; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 12);
  return tex;
}

function createTextPlaqueTexture(
  lines: string[],
  opts: {
    bg?: string;
    fg?: string;
    subFg?: string;
    border?: string;
    fontSize?: number;
    subSize?: number;
    width?: number;
    height?: number;
    bold?: boolean;
  } = {}
): THREE.CanvasTexture {
  const w = opts.width ?? 512;
  const h = opts.height ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    if (opts.bg && opts.bg !== 'transparent') {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(0, 0, w, h);
    } else {
      ctx.clearRect(0, 0, w, h);
    }

    if (opts.border) {
      ctx.strokeStyle = opts.border;
      ctx.lineWidth = 6;
      ctx.strokeRect(4, 4, w - 8, h - 8);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (!opts.fg || opts.fg.toUpperCase() === '#FFFFFF') {
      ctx.shadowColor = 'rgba(15, 23, 42, 0.55)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 2;
    }

    const mainSize = opts.fontSize ?? 52;
    const subSize = opts.subSize ?? 34;

    if (lines.length === 1) {
      ctx.fillStyle = opts.fg ?? '#FFFFFF';
      ctx.font = `${opts.bold === false ? '600' : '900'} ${mainSize}px Inter, system-ui, sans-serif`;
      ctx.fillText(lines[0], w / 2, h / 2, w - 24);
    } else {
      const totalH = mainSize + (lines.length - 1) * (subSize + 10);
      let y = h / 2 - totalH / 2 + mainSize / 2;
      lines.forEach((line, idx) => {
        ctx.fillStyle = idx === 0 ? opts.fg ?? '#FFFFFF' : opts.subFg ?? opts.fg ?? '#E2E8F0';
        const size = idx === 0 ? mainSize : subSize;
        ctx.font = `${idx === 0 ? '900' : '800'} ${size}px Inter, system-ui, sans-serif`;
        ctx.fillText(line, w / 2, y, w - 24);
        y += size + 10;
      });
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCircleBadgeTexture(letter: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 128);
    ctx.fillStyle = '#4B74A7';
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 5;
    ctx.strokeStyle = '#FFFFFF';
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 58px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 64, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPolygonExtrudeGeometry(
  points: Array<[number, number]>,
  height: number,
  bevel = true
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  // Shape XY maps to XZ once rotated -PI/2 around X (with Y negated to keep orientation)
  shape.moveTo(points[0][0], -points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], -points[i][1]);
  }
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevel,
    bevelThickness: 0.04,
    bevelSize: 0.04,
    bevelSegments: 2,
    steps: 1,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

function buildRoadRibbonMesh(
  points: Array<[number, number]>,
  width: number,
  mat: THREE.Material
): THREE.Mesh {
  const curvePts = points.map(([x, z]) => new THREE.Vector3(x, 0, z));
  const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.25);
  const segs = Math.max(24, points.length * 14);
  const sampled = curve.getPoints(segs);

  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfW = width / 2;

  for (let i = 0; i < sampled.length; i++) {
    const p = sampled[i];
    const prev = sampled[Math.max(0, i - 1)];
    const next = sampled[Math.min(sampled.length - 1, i + 1)];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = -tz / len;
    const nz = tx / len;

    positions.push(p.x + nx * halfW, 0, p.z + nz * halfW);
    positions.push(p.x - nx * halfW, 0, p.z - nz * halfW);

    const t = i / (sampled.length - 1);
    uvs.push(t, 0, t, 1);

    if (i < sampled.length - 1) {
      const base = i * 2;
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = 0.025;
  mesh.receiveShadow = true;
  return mesh;
}

function getGlaExtrudeHeight(unit: Unit, slot: BlueprintSlot): number {
  const areaScale = Math.max(0.95, Math.min(4.8, 0.7 + Math.sqrt(unit.areaSqm) * 0.068));
  return slot.isAnchor ? Math.max(areaScale, 2.4) : areaScale;
}

export function MallThreeTwin({
  unitVisuals,
  propertyId,
  layer = 'occupancy',
  selectedUnitId,
  onSelectUnit,
  compact = false,
}: MallThreeTwinProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onSelectRef = useRef(onSelectUnit);
  const visualsRef = useRef(unitVisuals);
  const selectedRef = useRef(selectedUnitId);

  const updateColorsRef = useRef<(() => void) | null>(null);
  const updateMassingRef = useRef<((mode: MassingMode) => void) | null>(null);
  const presetTriggerRef = useRef<((preset: CameraPreset) => void) | null>(null);
  const focusUnitRef = useRef<((unitId: string) => void) | null>(null);

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [legendOpen, setLegendOpen] = useState(!compact);
  const [activePreset, setActivePreset] = useState<CameraPreset>('overview');
  const [massingMode, setMassingMode] = useState<MassingMode>('architectural');
  const [manualFinishOverride, setManualFinishOverride] = useState<{
    mode: ColorFinishMode;
    layer: string;
  } | null>(null);
  const colorFinishMode: ColorFinishMode =
    manualFinishOverride && manualFinishOverride.layer === layer
      ? manualFinishOverride.mode
      : layer === 'occupancy'
      ? 'reference'
      : 'layer';

  const [hoveredUnitId, setHoveredUnitId] = useState<string | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  const colorFinishModeRef = useRef<ColorFinishMode>('reference');
  const massingModeRef = useRef<MassingMode>('architectural');

  useEffect(() => {
    onSelectRef.current = onSelectUnit;
    visualsRef.current = unitVisuals;
    selectedRef.current = selectedUnitId;
  }, [onSelectUnit, unitVisuals, selectedUnitId]);

  useEffect(() => {
    colorFinishModeRef.current = colorFinishMode;
    updateColorsRef.current?.();
  }, [colorFinishMode]);

  useEffect(() => {
    massingModeRef.current = massingMode;
    updateMassingRef.current?.(massingMode);
  }, [massingMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2') || probe.getContext('webgl');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      queueMicrotask(() => setWebglError('WebGL context unavailable in this browser.'));
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 420);

    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = '#F4F7FA';
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 95, 165);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.5, 240);
    camera.position.set(...CAMERA_PRESETS.overview.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 11;
    controls.maxDistance = 95;
    controls.target.set(...CAMERA_PRESETS.overview.target);

    // Balanced daylight architectural lighting (warm sun key + cool sky hemisphere + subtle back rim)
    const hemi = new THREE.HemisphereLight('#E6F0FA', '#CBD5E1', 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF5E4', 1.55);
    keyLight.position.set(22, 38, 24);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      keyLight.shadow.camera.left = -40;
      keyLight.shadow.camera.right = 40;
      keyLight.shadow.camera.top = 28;
      keyLight.shadow.camera.bottom = -28;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
    }
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight('#D8E6F5', 0.45);
    fillLight.position.set(-28, 18, -22);
    scene.add(fillLight);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const createdTextures: THREE.Texture[] = [];
    const registerTex = <T extends THREE.Texture>(t: T): T => {
      t.anisotropy = maxAniso;
      createdTextures.push(t);
      return t;
    };

    // 1. Bright Architectural Site Drafting Ground
    const siteGroup = new THREE.Group();
    const siteTex = registerTex(createSiteDraftingTexture());
    const groundMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      map: siteTex,
      roughness: 0.92,
      metalness: 0.02,
    });
    const groundPlane = new THREE.Mesh(new THREE.PlaneGeometry(180, 140), groundMat);
    groundPlane.rotation.x = -Math.PI / 2;
    groundPlane.position.y = -0.02;
    groundPlane.receiveShadow = true;
    siteGroup.add(groundPlane);

    // Subtle crisp mall pedestrian concourse slab (angled L-crescent uniting main mall wings)
    const concourseMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.55,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });

    if (propertyId === 'prop-newmarket') {
      // Main Crescent Concourse Pad connecting Checkers -> Dis-Chem -> Food Lovers -> Builders -> Promenade -> West Wing
      const concoursePoly: Array<[number, number]> = [
        [-19.2, 10.6],
        [-19.8, 3.8],
        [-16.8, -3.5],
        [-15.2, -9.8],
        [-5.2, -11.8],
        [3.6, -10.8],
        [5.8, -12.6],
        [19.2, -7.2],
        [17.6, -3.2],
        [4.8, -6.2],
        [0.4, -0.4],
        [-2.8, 3.4],
        [-9.8, 6.4],
        [-16.4, 11.2],
      ];
      const concourseGeo = createPolygonExtrudeGeometry(concoursePoly, 0.09, false);
      const concourseMesh = new THREE.Mesh(concourseGeo, concourseMat);
      concourseMesh.position.y = 0;
      concourseMesh.receiveShadow = true;
      siteGroup.add(concourseMesh);

      // Subtle architectural outline under the main concourse
      const concourseEdge = new THREE.LineSegments(
        new THREE.EdgesGeometry(concourseGeo, 25),
        new THREE.LineBasicMaterial({ color: '#94A3B8' })
      );
      concourseEdge.position.y = 0.005;
      siteGroup.add(concourseEdge);

      // Parking Asphalt Apron Slab (concave crescent inside the drive loop)
      const parkingApronPoly: Array<[number, number]> = [
        [-16.4, 10.4],
        [-10.2, 6.2],
        [-1.8, 2.2],
        [3.8, -4.6],
        [17.2, -2.4],
        [14.8, 1.4],
        [1.2, 7.8],
        [-12.2, 14.6],
      ];
      const parkingApronMat = new THREE.MeshStandardMaterial({
        color: '#EEF2F6',
        roughness: 0.85,
        metalness: 0.02,
      });
      const parkingApron = new THREE.Mesh(
        createPolygonExtrudeGeometry(parkingApronPoly, 0.04, false),
        parkingApronMat
      );
      parkingApron.position.y = 0;
      parkingApron.receiveShadow = true;
      siteGroup.add(parkingApron);
    }

    // 2. Perimeter Roads (Heidelberg Rd, Voortrekker Rd, Ring Rd East, Crescent Loop)
    const roadMat = new THREE.MeshStandardMaterial({
      color: '#1E2730',
      roughness: 0.9,
      metalness: 0.05,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const arrowMat = new THREE.MeshBasicMaterial({ color: '#1E2730' });
    const arrowGeo = new THREE.ConeGeometry(0.42, 0.72, 3);
    arrowGeo.rotateX(Math.PI / 2);

    const roadLabelMatOpts = {
      bg: 'transparent',
      fg: '#334155',
      fontSize: 46,
      width: 512,
      height: 96,
      bold: true,
    };

    for (const seg of ROAD_SEGMENTS) {
      const ribbon = buildRoadRibbonMesh(seg.points, seg.width, roadMat);
      ribbon.position.y = 0.036;
      siteGroup.add(ribbon);

      if (seg.hasArrows && seg.points.length >= 2) {
        const midIdx = Math.floor(seg.points.length / 2);
        const pA = seg.points[midIdx - 1];
        const pB = seg.points[midIdx];
        const mx = (pA[0] + pB[0]) / 2;
        const mz = (pA[1] + pB[1]) / 2;
        const dx = pB[0] - pA[0];
        const dz = pB[1] - pA[1];
        const len = Math.hypot(dx, dz) || 1;
        // Offset directional arrow outside the road edge just like the architectural map
        const nx = -dz / len;
        const nz = dx / len;
        const arrow = new THREE.Mesh(arrowGeo, arrowMat);
        arrow.position.set(mx + nx * (seg.width * 1.15), 0.05, mz + nz * (seg.width * 1.15));
        arrow.rotation.y = Math.atan2(dx, dz);
        siteGroup.add(arrow);
      }

      if (seg.label && seg.labelPos) {
        const labelTex = registerTex(createTextPlaqueTexture([seg.label], roadLabelMatOpts));
        const labelPlane = new THREE.Mesh(
          new THREE.PlaneGeometry(4.6, 0.9),
          new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false })
        );
        labelPlane.rotation.x = -Math.PI / 2;
        labelPlane.rotation.z = seg.labelRot ?? 0;
        labelPlane.position.set(seg.labelPos[0], 0.07, seg.labelPos[1]);
        labelPlane.renderOrder = 2;
        siteGroup.add(labelPlane);
      }
    }

    // 3. Entrance & Landmark Markers A–H (Blue Circles matching Reference Legend)
    for (const marker of ENTRANCE_MARKERS) {
      const markerGroup = new THREE.Group();
      const podium = new THREE.Mesh(
        new THREE.CylinderGeometry(0.85, 0.92, 0.14, 24),
        new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4, metalness: 0.1 })
      );
      podium.position.y = 0.07;

      const discTex = registerTex(createCircleBadgeTexture(marker.code));
      const disc = new THREE.Mesh(
        new THREE.CircleGeometry(0.82, 24),
        new THREE.MeshBasicMaterial({ map: discTex, transparent: true })
      );
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.155;
      disc.renderOrder = 3;

      markerGroup.add(podium, disc);
      markerGroup.position.set(marker.x, 0, marker.z);
      siteGroup.add(markerGroup);
    }

    // 4. Context Pads (Makro, Pegasus, Car Wash, Nupay, Netcare Hospital Future Site + Cross)
    for (const pad of CONTEXT_PADS) {
      const padGroup = new THREE.Group();
      padGroup.position.set(pad.x, 0, pad.z);
      padGroup.rotation.y = pad.rotY;

      if (pad.style === 'hospital') {
        // Dashed boundary polygon + extruded Hospital "+" cross + title
        const hw = pad.w / 2;
        const hd = pad.d / 2;
        const borderPts = [
          new THREE.Vector3(-hw, 0.05, -hd),
          new THREE.Vector3(hw * 0.72, 0.05, -hd),
          new THREE.Vector3(hw, 0.05, -hd * 0.15),
          new THREE.Vector3(hw * 0.85, 0.05, hd),
          new THREE.Vector3(-hw * 0.55, 0.05, hd),
          new THREE.Vector3(-hw, 0.05, hd * 0.15),
          new THREE.Vector3(-hw, 0.05, -hd),
        ];
        const lineGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
        const dashedMat = new THREE.LineDashedMaterial({
          color: '#475569',
          dashSize: 0.45,
          gapSize: 0.3,
        });
        const outline = new THREE.Line(lineGeo, dashedMat);
        outline.computeLineDistances();
        padGroup.add(outline);

        // Extruded "+" Hospital Cross
        const cArm = 1.45;
        const cThick = 0.52;
        const crossPoly: Array<[number, number]> = [
          [-cThick, -cArm],
          [cThick, -cArm],
          [cThick, -cThick],
          [cArm, -cThick],
          [cArm, cThick],
          [cThick, cThick],
          [cThick, cArm],
          [-cThick, cArm],
          [-cThick, cThick],
          [-cArm, cThick],
          [-cArm, -cThick],
          [-cThick, -cThick],
        ];
        const crossMesh = new THREE.Mesh(
          createPolygonExtrudeGeometry(crossPoly, 0.32, true),
          new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.4, metalness: 0.1 })
        );
        crossMesh.position.set(0.4, 0.02, -1.7);
        crossMesh.castShadow = !isSoftwareGl;
        const crossOutline = new THREE.LineSegments(
          new THREE.EdgesGeometry(crossMesh.geometry, 25),
          new THREE.LineBasicMaterial({ color: '#334155' })
        );
        crossOutline.position.copy(crossMesh.position);
        padGroup.add(crossMesh, crossOutline);

        const hospTex = registerTex(
          createTextPlaqueTexture(
            ['NEWMARKET NEW UNION', 'NETCARE HOSPITAL', '(New development coming soon)'],
            {
              bg: 'transparent',
              fg: '#1E293B',
              subFg: '#475569',
              fontSize: 34,
              subSize: 24,
              width: 768,
              height: 256,
            }
          )
        );
        const hospLabel = new THREE.Mesh(
          new THREE.PlaneGeometry(10.5, 3.5),
          new THREE.MeshBasicMaterial({ map: hospTex, transparent: true, depthWrite: false })
        );
        hospLabel.rotation.x = -Math.PI / 2;
        hospLabel.position.set(0.2, 0.06, 1.75);
        padGroup.add(hospLabel);
      } else if (pad.style === 'dashed') {
        const hw = pad.w / 2;
        const hd = pad.d / 2;
        const pts = [
          new THREE.Vector3(-hw, 0.04, -hd),
          new THREE.Vector3(hw, 0.04, -hd),
          new THREE.Vector3(hw, 0.04, hd),
          new THREE.Vector3(-hw, 0.04, hd),
          new THREE.Vector3(-hw, 0.04, -hd),
        ];
        const line = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(pts),
          new THREE.LineDashedMaterial({ color: '#64748B', dashSize: 0.35, gapSize: 0.25 })
        );
        line.computeLineDistances();
        padGroup.add(line);

        const tex = registerTex(
          createTextPlaqueTexture([pad.title], {
            bg: 'transparent',
            fg: '#64748B',
            fontSize: 54,
            width: 512,
            height: 160,
          })
        );
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(pad.w * 0.85, pad.w * 0.26),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        label.rotation.x = -Math.PI / 2;
        label.position.y = 0.05;
        padGroup.add(label);
      } else if (pad.style === 'apron') {
        const tex = registerTex(
          createTextPlaqueTexture(pad.title.split('\n'), {
            bg: 'transparent',
            fg: '#334155',
            fontSize: 52,
            subSize: 48,
            width: 384,
            height: 220,
          })
        );
        const label = new THREE.Mesh(
          new THREE.PlaneGeometry(pad.w * 0.9, pad.d * 0.8),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        label.rotation.x = -Math.PI / 2;
        label.position.y = 0.05;
        padGroup.add(label);
      } else {
        // Solid raised pad (Makro, Nupay)
        const base = new THREE.Mesh(
          new THREE.BoxGeometry(pad.w, 0.28, pad.d),
          new THREE.MeshStandardMaterial({
            color: pad.fillColor,
            roughness: 0.72,
            metalness: 0.06,
          })
        );
        base.position.y = 0.14;
        base.receiveShadow = true;
        base.castShadow = !isSoftwareGl;

        const edge = new THREE.LineSegments(
          new THREE.EdgesGeometry(base.geometry, 25),
          new THREE.LineBasicMaterial({ color: pad.borderColor ?? '#94A3B8' })
        );
        edge.position.copy(base.position);

        const lines = pad.subtitle ? [pad.title, pad.subtitle] : [pad.title];
        const tex = registerTex(
          createTextPlaqueTexture(lines, {
            bg: 'transparent',
            fg: pad.textColor ?? '#0F2540',
            subFg: pad.textColor ?? '#475569',
            fontSize: 64,
            subSize: 22,
            width: 512,
            height: 256,
          })
        );
        const plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(pad.w * 0.88, pad.d * 0.56),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        plaque.rotation.x = -Math.PI / 2;
        plaque.position.y = 0.295;
        if (pad.id === 'pad-nupay') plaque.position.z = 0.85;
        padGroup.add(base, edge, plaque);
      }

      siteGroup.add(padGroup);
    }

    // 5. Instanced Parking Bay Lines across West, Central, and Builders Crescent
    if (propertyId === 'prop-newmarket') {
      const stalls = generateParkingStalls();
      const stallGeo = new THREE.BoxGeometry(0.08, 0.03, 1.0);
      const stallMat = new THREE.MeshStandardMaterial({
        color: '#64748B',
        roughness: 0.85,
        metalness: 0.05,
      });
      const stallMesh = new THREE.InstancedMesh(stallGeo, stallMat, stalls.length);
      const dummy = new THREE.Object3D();
      stalls.forEach((s, idx) => {
        dummy.position.set(s.x, 0.048, s.z);
        dummy.rotation.set(0, s.rotY, 0);
        dummy.scale.set(1, 1, s.len);
        dummy.updateMatrix();
        stallMesh.setMatrixAt(idx, dummy.matrix);
      });
      stallMesh.instanceMatrix.needsUpdate = true;
      stallMesh.computeBoundingSphere();
      siteGroup.add(stallMesh);

      // Subtle landscaped boulevard trees (InstancedMesh trunks + crowns) along entrances
      const treeCoords: Array<[number, number]> = [
        [-17.2, -10.8],
        [-14.5, -11.4],
        [-1.0, -13.0],
        [4.5, -12.8],
        [15.6, -11.4],
        [19.2, -7.8],
        [-13.8, 12.6],
        [-5.2, 8.8],
        [2.8, 5.2],
        [11.2, 1.8],
        [16.8, -0.8],
      ];
      const trunkGeo = new THREE.CylinderGeometry(0.08, 0.11, 0.55, 8);
      const trunkMat = new THREE.MeshStandardMaterial({ color: '#6D4C3D', roughness: 0.85 });
      const crownGeo = new THREE.DodecahedronGeometry(0.38, 1);
      const crownMat = new THREE.MeshStandardMaterial({ color: '#3F8F5C', roughness: 0.72 });
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
      const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCoords.length);
      treeCoords.forEach(([tx, tz], i) => {
        const s = 0.88 + (i % 3) * 0.12;
        dummy.position.set(tx, 0.275, tz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(s, s, s);
        dummy.updateMatrix();
        trunks.setMatrixAt(i, dummy.matrix);

        dummy.position.set(tx, 0.72 * s, tz);
        dummy.rotation.set(0, i * 0.7, 0);
        dummy.scale.set(s, s * 0.9, s);
        dummy.updateMatrix();
        crowns.setMatrixAt(i, dummy.matrix);
      });
      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      siteGroup.add(trunks, crowns);
    }

    scene.add(siteGroup);

    // 6. 66 Mapped Retail Building Volumes (3-part composite groups with exact footprints)
    const mallGroup = new THREE.Group();
    const mappedUnits = mapUnitsToNewmarket3DSlots(visualsRef.current, propertyId);

    const unitMaterialMap = new Map<string, THREE.MeshStandardMaterial>();
    const unitRigMap = new Map<
      string,
      {
        unit: Unit;
        slot: BlueprintSlot;
        body: THREE.Mesh;
        cap: THREE.Mesh | null;
        plaque: THREE.Mesh | null;
        baseHeight: number;
        glaHeight: number;
        centerX: number;
        centerZ: number;
      }
    >();
    const interactables: THREE.Object3D[] = [];

    const storefrontGlazingMat = new THREE.MeshPhysicalMaterial({
      color: '#1E293B',
      roughness: 0.18,
      metalness: 0.28,
      clearcoat: 0.65,
    });
    const edgeRimMat = new THREE.LineBasicMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.5,
    });

    for (const { visual, slot } of mappedUnits) {
      const { unit, colorHex } = visual;
      const hBase = slot.baseHeight;
      const hGla = getGlaExtrudeHeight(unit, slot);

      const mat = new THREE.MeshStandardMaterial({
        color: colorFinishModeRef.current === 'reference' ? slot.refColor : colorHex,
        roughness: 0.62,
        metalness: 0.04,
      });
      unitMaterialMap.set(unit.id, mat);

      const unitGroup = new THREE.Group();
      unitGroup.position.set(slot.x, 0.06, slot.z);
      unitGroup.rotation.y = slot.rotY;

      let bodyGeo: THREE.BufferGeometry;
      if (slot.polygon && slot.polygon.length >= 3) {
        bodyGeo = createPolygonExtrudeGeometry(slot.polygon, 1, true);
      } else {
        bodyGeo = new THREE.BoxGeometry(slot.w, 1, slot.d);
        bodyGeo.translate(0, 0.5, 0);
      }

      const body = new THREE.Mesh(bodyGeo, mat);
      body.scale.y = hBase;
      body.castShadow = !isSoftwareGl;
      body.receiveShadow = true;
      body.userData.unitId = unit.id;
      body.layers.enable(1);
      unitGroup.add(body);

      // Crisp architectural perimeter outline around the building volume
      const bodyEdges = new THREE.LineSegments(new THREE.EdgesGeometry(bodyGeo, 25), edgeRimMat);
      bodyEdges.scale.y = hBase;
      unitGroup.add(bodyEdges);

      // Part 2: Storefront recessed glazing/plinth collar (contrasting roughness <= 0.2)
      let plinthMesh: THREE.Mesh;
      if (slot.polygon && slot.polygon.length >= 3) {
        const plinthGeo = createPolygonExtrudeGeometry(slot.polygon, 0.22, false);
        plinthMesh = new THREE.Mesh(plinthGeo, storefrontGlazingMat);
        plinthMesh.scale.set(1.012, 1, 1.012);
      } else {
        plinthMesh = new THREE.Mesh(
          new THREE.BoxGeometry(slot.w * 1.015, 0.22, slot.d * 1.015),
          storefrontGlazingMat
        );
        plinthMesh.position.y = 0.11;
      }
      unitGroup.add(plinthMesh);

      // Part 3: Crisp roof signage plaque directly on the saturated building roof
      let plaque: THREE.Mesh | null = null;
      const shouldShowPlaque = slot.showRoofLabel || (!slot.isKiosk && Math.min(slot.w, slot.d) >= 0.72);
      if (shouldShowPlaque) {
        const plaqueLines =
          slot.showRoofLabel && slot.brandBadge
            ? [slot.brandBadge, slot.mapNumber]
            : [slot.mapNumber];
        const tex = registerTex(
          createTextPlaqueTexture(plaqueLines, {
            bg: 'transparent',
            fg: '#FFFFFF',
            subFg: '#F8FAFC',
            fontSize: slot.showRoofLabel ? (slot.isAnchor ? 70 : 62) : 74,
            subSize: 48,
            width: 512,
            height: 256,
          })
        );
        const pw = Math.min(slot.w * 0.92, slot.isAnchor ? 6.8 : 2.3);
        const pd = Math.min(slot.d * 0.8, slot.isAnchor ? 3.4 : 1.2);
        plaque = new THREE.Mesh(
          new THREE.PlaneGeometry(pw, pd),
          new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
        );
        plaque.rotation.x = -Math.PI / 2;
        plaque.position.y = slot.polygon ? hBase * 1.04 + 0.06 : hBase + 0.06;
        plaque.renderOrder = 3;
        unitGroup.add(plaque);
      }

      mallGroup.add(unitGroup);

      unitRigMap.set(unit.id, {
        unit,
        slot,
        body,
        cap: bodyEdges as unknown as THREE.Mesh,
        plaque,
        baseHeight: hBase,
        glaHeight: hGla,
        centerX: slot.x,
        centerZ: slot.z,
      });
      interactables.push(body);
    }

    scene.add(mallGroup);

    // Update materials for Reference Palette vs Live Data Layer & Selection highlight
    const syncMaterials = () => {
      const useRef = colorFinishModeRef.current === 'reference';
      for (const item of visualsRef.current) {
        const mat = unitMaterialMap.get(item.unit.id);
        const rig = unitRigMap.get(item.unit.id);
        if (!mat || !rig) continue;

        mat.color.set(useRef ? rig.slot.refColor : item.colorHex);
        if (selectedRef.current === item.unit.id) {
          mat.emissive.set('#D2B17C');
          mat.emissiveIntensity = 0.65;
        } else {
          mat.emissive.set('#000000');
          mat.emissiveIntensity = 0;
        }
      }
      requestRender();
    };
    updateColorsRef.current = syncMaterials;

    const syncMassing = (mode: MassingMode) => {
      unitRigMap.forEach((rig) => {
        const targetH = mode === 'gla_extrude' ? rig.glaHeight : rig.baseHeight;
        rig.body.scale.y = targetH;
        if (rig.cap) {
          rig.cap.scale.y = targetH;
        }
        if (rig.plaque) {
          rig.plaque.position.y = rig.slot.polygon ? targetH * 1.04 + 0.06 : targetH + 0.06;
        }
      });
      requestRender();
    };
    updateMassingRef.current = syncMassing;

    // On-demand render scheduler with afterDraw pacing for software WebGL
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const targetCamPos = new THREE.Vector3(...CAMERA_PRESETS.overview.pos);
    const targetLookAt = new THREE.Vector3(...CAMERA_PRESETS.overview.target);
    let transitionActive = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let lastTime = performance.now();
    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;

        if (transitionActive) {
          const factor = 1 - Math.exp(-6.5 * dt);
          camera.position.lerp(targetCamPos, factor);
          controls.target.lerp(targetLookAt, factor);
          if (
            camera.position.distanceTo(targetCamPos) < 0.08 &&
            controls.target.distanceTo(targetLookAt) < 0.08
          ) {
            camera.position.copy(targetCamPos);
            controls.target.copy(targetLookAt);
            transitionActive = false;
          } else {
            renderDirty = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty && !disposed) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    presetTriggerRef.current = (preset: CameraPreset) => {
      const cfg = CAMERA_PRESETS[preset];
      targetCamPos.set(...cfg.pos);
      targetLookAt.set(...cfg.target);
      if (isSoftwareGl) {
        camera.position.copy(targetCamPos);
        controls.target.copy(targetLookAt);
        transitionActive = false;
      } else {
        transitionActive = true;
      }
      requestRender();
    };

    focusUnitRef.current = (uid: string) => {
      const rig = unitRigMap.get(uid);
      if (!rig) return;
      targetLookAt.set(rig.centerX, 0.6, rig.centerZ);
      targetCamPos.set(rig.centerX + 4.5, 11.5, rig.centerZ + 11.5);
      if (isSoftwareGl) {
        camera.position.copy(targetCamPos);
        controls.target.copy(targetLookAt);
        transitionActive = false;
      } else {
        transitionActive = true;
      }
      requestRender();
    };

    const onControlStart = () => {
      transitionActive = false;
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', requestRender);

    // Raycasting on layer 1 interactables
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 65) return;
      lastHoverCheck = now;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      const hitId = hits.length > 0 ? ((hits[0].object.userData.unitId as string) ?? null) : null;
      setHoveredUnitId((prev) => (prev === hitId ? prev : hitId));
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerLeave = () => {
      setHoveredUnitId(null);
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (dist > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactables, false);
      if (hits.length > 0) {
        const uid = hits[0].object.userData.unitId as string | undefined;
        if (uid) onSelectRef.current(uid);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      const w = Math.max(container.clientWidth, 320);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => onResize()) : null;
    resizeObserver?.observe(container);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    syncMassing(massingModeRef.current);
    syncMaterials();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      resizeObserver?.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', requestRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      createdTextures.forEach((t) => t.dispose());
      envTex.dispose();
      scene.traverse((obj) => {
        if (
          obj instanceof THREE.Mesh ||
          obj instanceof THREE.InstancedMesh ||
          obj instanceof THREE.Line ||
          obj instanceof THREE.LineSegments
        ) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      renderer.dispose();
    };
  }, [propertyId]);

  useEffect(() => {
    updateColorsRef.current?.();
  }, [unitVisuals, selectedUnitId]);

  const selectPreset = (preset: CameraPreset) => {
    setActivePreset(preset);
    presetTriggerRef.current?.(preset);
  };

  const hoveredVisual = hoveredUnitId
    ? unitVisuals.find((v) => v.unit.id === hoveredUnitId) ?? null
    : null;

  if (webglError) {
    return (
      <div className="h-[560px] flex items-center justify-center rounded-[20px] bg-[#0F1E31] text-[#F7F0E5] p-6 text-center text-sm">
        {webglError} Use the 2D Schematic SVG view above.
      </div>
    );
  }

  return (
    <div className="space-y-0 rounded-[20px] overflow-hidden border border-[#CBD5E1] dark:border-[#243952] shadow-lg bg-[#F4F7FA]">
      {/* 3D Architectural Canvas Viewport */}
      <div
        className={
          compact
            ? 'relative w-full h-[420px] xl:h-[480px] bg-[#F4F7FA]'
            : 'relative w-full h-[500px] xl:h-[540px] bg-[#F4F7FA]'
        }
      >
        <div
          ref={mountRef}
          data-testid="mall-3d-canvas"
          data-property={propertyId}
          data-finish={colorFinishMode}
          className="w-full h-full cursor-grab active:cursor-grabbing"
        />

        {/* Minimal Top-Left Header Badge (solid rgba, zero backdrop-filter over WebGL) */}
        <div
          className="pointer-events-none absolute top-3 left-3 rounded-[12px] px-3.5 py-2 border border-[#193B5C]/25 flex items-center gap-2.5 shadow-sm"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.94)' }}
        >
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-[8px] bg-[#193B5C] text-[#F7F0E5]">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div>
            <div className="text-[11px] font-bold text-[#193B5C] leading-tight">
              {propertyId === 'prop-newmarket' ? 'Mall at Newmarket · 3D Site Layout' : 'Portfolio 3D Layout'}
            </div>
            <div className="text-[10px] text-[#4A5B6E] leading-tight">
              Drag to orbit · Scroll to zoom · Click unit to inspect
            </div>
          </div>
        </div>

        {/* Live Hover Readout (Top-Right, only when hovering a unit) */}
        {hoveredVisual && (
          <div
            className="pointer-events-none absolute top-3 right-3 rounded-[12px] px-3.5 py-2 text-[11px] border border-[#D2B17C]/60 text-[#F7F0E5] max-w-[260px] shadow-md"
            style={{ backgroundColor: 'rgba(15, 30, 49, 0.94)' }}
          >
            <div className="flex items-center gap-2 font-mono text-[#D2B17C] font-semibold">
              <span>{hoveredVisual.unit.unitCode}</span>
              <span className="text-[#CBD5E1] font-normal tabular-nums">
                {hoveredVisual.unit.areaSqm.toLocaleString('en-ZA')} m²
              </span>
            </div>
            <div className="truncate font-medium mt-0.5">{hoveredVisual.label}</div>
            {hoveredVisual.statusText && (
              <div className="text-[10px] text-[#9CB0C6] mt-0.5">{hoveredVisual.statusText}</div>
            )}
          </div>
        )}

        {/* Collapsible Bottom Camera & Style Dock */}
        <div className="absolute bottom-2.5 left-1/2 -translate-x-1/2 z-10 flex flex-col items-center w-[96%] max-w-[820px] pointer-events-none">
          <button
            type="button"
            onClick={() => setDockCollapsed((v) => !v)}
            className="pointer-events-auto mb-1 inline-flex items-center gap-1 rounded-t-[8px] px-3 py-1 text-[11px] font-medium text-[#F7F0E5] border border-[#2A4059] cursor-pointer whitespace-nowrap shadow-sm"
            style={{ backgroundColor: 'rgba(25, 59, 92, 0.95)' }}
          >
            {dockCollapsed ? (
              <>
                <ChevronUp className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
                <span>Show 3D Controls</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
                <span>Hide Controls</span>
              </>
            )}
          </button>

          {!dockCollapsed && (
            <div
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-1 rounded-[14px] border border-[#2A4059] px-2 py-1.5 shadow-lg"
              style={{ backgroundColor: 'rgba(15, 30, 49, 0.95)' }}
            >
              <span className="hidden lg:inline-flex items-center gap-1 px-1 text-[10px] uppercase tracking-wider text-[#9CB0C6] font-semibold">
                <Compass className="h-3 w-3 text-[#D2B17C]" aria-hidden="true" />
              </span>
              {(
                [
                  ['overview', 'Overview'],
                  ['west', 'West & Checkers'],
                  ['central', 'Promenade'],
                  ['east', 'Builders & East'],
                  ['south', 'South Pads'],
                ] as const
              ).map(([preset, label]) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => selectPreset(preset)}
                  className={`px-2 py-1 rounded-[8px] text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    activePreset === preset
                      ? 'bg-[#D2B17C] text-[#09121E]'
                      : 'text-[#F7F0E5] hover:bg-[#1E354E]'
                  }`}
                >
                  {label}
                </button>
              ))}

              {selectedUnitId && (
                <>
                  <span className="h-3.5 w-px bg-[#2A4059] mx-0.5" aria-hidden="true" />
                  <button
                    type="button"
                    onClick={() => focusUnitRef.current?.(selectedUnitId)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[10.5px] font-medium text-[#D2B17C] hover:bg-[#1E354E] cursor-pointer whitespace-nowrap"
                  >
                    <MapPin className="h-3 w-3" aria-hidden="true" />
                    <span>Focus</span>
                  </button>
                </>
              )}

              <span className="h-3.5 w-px bg-[#2A4059] mx-0.5" aria-hidden="true" />

              <button
                type="button"
                onClick={() =>
                  setManualFinishOverride({
                    mode: colorFinishMode === 'reference' ? 'layer' : 'reference',
                    layer,
                  })
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  colorFinishMode === 'reference'
                    ? 'bg-[#4B74A7] text-white'
                    : 'bg-[#2E8B6E] text-white'
                }`}
                title="Switch between exact Mall at Newmarket reference map palette and operational data layer colors"
              >
                {colorFinishMode === 'reference' ? (
                  <>
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    <span>Ref Map Style</span>
                  </>
                ) : (
                  <>
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    <span>Layer Overlay</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() =>
                  setMassingMode((m) => (m === 'architectural' ? 'gla_extrude' : 'architectural'))
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-[8px] text-[10.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  massingMode === 'gla_extrude'
                    ? 'bg-[#D2B17C] text-[#09121E]'
                    : 'text-[#CBD5E1] hover:bg-[#1E354E] hover:text-white'
                }`}
                title="Scale building heights by unit GLA square metres"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>{massingMode === 'gla_extrude' ? 'GLA Extrude: On' : 'GLA Height'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Reference-Matched Deep Navy Legend Strip (A–H Entrances + Mall at Newmarket Signature) */}
      {propertyId === 'prop-newmarket' && (
        <div className="bg-[#193B5C] text-white px-4 sm:px-6 py-4 border-t border-[#2A4D73]">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="font-display text-xs tracking-[0.22em] font-semibold uppercase text-[#E2E8F0]">
                  LEGEND
                </span>
                <button
                  type="button"
                  onClick={() => setLegendOpen((v) => !v)}
                  className={
                    compact
                      ? 'text-[11px] text-[#D2B17C] hover:underline cursor-pointer'
                      : 'text-[11px] text-[#D2B17C] hover:underline cursor-pointer lg:hidden'
                  }
                >
                  {legendOpen ? 'Hide A–H Key' : 'Show A–H Key'}
                </button>
              </div>
              {legendOpen && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-[11px]">
                  {ENTRANCE_MARKERS.map((m) => (
                    <div key={m.code} className="flex items-center gap-2 min-w-0">
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#4B74A7] border border-white/80 text-[9px] font-bold text-white">
                        {m.code}
                      </span>
                      <span className="text-[#E2E8F0] leading-snug">{m.label}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="shrink-0 flex items-center lg:flex-col lg:items-end justify-between border-t lg:border-t-0 lg:border-l border-white/15 pt-2.5 lg:pt-0 lg:pl-5">
              <div className="text-left lg:text-right">
                <div className="font-display text-base font-bold tracking-tight text-white">
                  Mall <span className="italic font-normal text-[#D2B17C]">at</span> Newmarket
                </div>
                <div className="text-[10px] text-[#B9CCE0]">
                  Alberton · Conceptual 3D Twin
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
