'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Layers,
  RotateCcw,
  Scissors,
  X,
} from 'lucide-react';
import { BimPreset } from './types';

export type BimSystemKey = 'estrutura' | 'hidraulica' | 'eletrica' | 'hvac' | 'envelope';

interface BimElementMeta {
  id: string;
  name: string;
  ifcClass: string;
  system: BimSystemKey;
  software: string;
  lod: string;
  material: string;
  dimensions: string;
  clashStatus: string;
}

interface BimViewer3DProps {
  activePreset: BimPreset;
  onPresetChange: (preset: BimPreset) => void;
}

const PRESET_LABELS: Record<BimPreset, string> = {
  empresarial: 'Centro Empresarial (9.623 m²)',
  galpao: 'Galpão Metálico (8.160 m²)',
  educacional: 'Centro Educacional (5.591 m²)',
  residencial: 'Torre Residencial (4.280 m²)',
};

const SYSTEM_META: { key: BimSystemKey; label: string; swatch: string }[] = [
  { key: 'estrutura', label: 'Estrutura', swatch: '#64748B' },
  { key: 'hidraulica', label: 'Hidráulica (AF/ES)', swatch: '#0284C7' },
  { key: 'eletrica', label: 'Elétrica / VDI', swatch: '#D97706' },
  { key: 'hvac', label: 'HVAC / Dutos', swatch: '#0D9488' },
  { key: 'envelope', label: 'Envelope / Vidro', swatch: '#94A3B8' },
];

type CameraPresetKey = 'iso' | 'planta' | 'corte' | 'shaft';

const CAMERA_PRESETS: Record<
  CameraPresetKey,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  iso: { pos: [16, 12, 16], target: [0, 3.2, 0], label: 'Isométrica' },
  planta: { pos: [0.01, 22, 0.01], target: [0, 2.5, 0], label: 'Planta' },
  corte: { pos: [0, 4.5, 19], target: [0, 3.5, 0], label: 'Corte Frontal' },
  shaft: { pos: [7.5, 6.2, 7.5], target: [1.5, 4.0, -1.0], label: 'Detalhe Shaft' },
};

const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();

function createArchitecturalGridTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
    ctx.lineWidth = 1;
    const step = 32;
    for (let i = 0; i <= 512; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.2)';
    ctx.lineWidth = 2;
    ctx.strokeRect(0, 0, 512, 512);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  return tex;
}

export function BimViewer3D({ activePreset, onPresetChange }: BimViewer3DProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [visibleSystems, setVisibleSystems] = useState<Record<BimSystemKey, boolean>>({
    estrutura: true,
    hidraulica: true,
    eletrica: true,
    hvac: true,
    envelope: true,
  });
  const [sectionY, setSectionY] = useState<number>(11.5);
  const [sectionX, setSectionX] = useState<number>(11.5);
  const [explodeFactor, setExplodeFactor] = useState<number>(0);
  const [selectedElement, setSelectedElement] = useState<BimElementMeta | null>(null);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'layers' | 'section' | 'camera'>('layers');
  const [webglError, setWebglError] = useState<boolean>(false);

  const sceneApiRef = useRef<{
    setCameraPreset: (key: CameraPresetKey) => void;
    updateLayers: (layers: Record<BimSystemKey, boolean>) => void;
    updateSection: (yVal: number, xVal: number) => void;
    updateExplode: (val: number) => void;
    rebuildModel: (preset: BimPreset) => void;
    clearSelection: () => void;
  } | null>(null);

  const presetRef = useRef<BimPreset>(activePreset);
  const layersRef = useRef(visibleSystems);
  const sectionRef = useRef({ y: sectionY, x: sectionX });
  const explodeRef = useRef(explodeFactor);

  useEffect(() => {
    presetRef.current = activePreset;
    sceneApiRef.current?.rebuildModel(activePreset);
  }, [activePreset]);

  useEffect(() => {
    layersRef.current = visibleSystems;
    sceneApiRef.current?.updateLayers(visibleSystems);
  }, [visibleSystems]);

  useEffect(() => {
    sectionRef.current = { y: sectionY, x: sectionX };
    sceneApiRef.current?.updateSection(sectionY, sectionX);
  }, [sectionY, sectionX]);

  useEffect(() => {
    explodeRef.current = explodeFactor;
    sceneApiRef.current?.updateExplode(explodeFactor);
  }, [explodeFactor]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'h' || e.key === 'H') {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') {
          setDockCollapsed((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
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
      queueMicrotask(() => setWebglError(true));
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 540;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.localClippingEnabled = true;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(canvas);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const handleContextRestored = () => setWebglError(false);
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#E8EEF5');
    scene.fog = new THREE.FogExp2('#E8EEF5', 0.012);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTexture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 180);
    camera.position.set(...CAMERA_PRESETS.iso.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.autoRotate = false;
    controls.minDistance = 6;
    controls.maxDistance = 38;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...CAMERA_PRESETS.iso.target);
    controls.update();

    const hemiLight = new THREE.HemisphereLight('#DCEBFF', '#94A3B8', 0.75);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#FFF5E8', 1.8);
    keyLight.position.set(16, 24, 14);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.left = -16;
    keyLight.shadow.camera.right = 16;
    keyLight.shadow.camera.top = 16;
    keyLight.shadow.camera.bottom = -16;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.65);
    rimLight.position.set(-14, 10, -14);
    scene.add(rimLight);

    const gridTex = createArchitecturalGridTexture();
    gridTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    const groundGeo = new THREE.PlaneGeometry(64, 64);
    const groundMat = new THREE.MeshStandardMaterial({
      map: gridTex,
      roughness: 0.92,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.02;
    ground.receiveShadow = true;
    scene.add(ground);

    const clipPlaneY = new THREE.Plane(new THREE.Vector3(0, -1, 0), sectionRef.current.y);
    const clipPlaneX = new THREE.Plane(new THREE.Vector3(-1, 0, 0), sectionRef.current.x);
    const activeClipPlanes = [clipPlaneY, clipPlaneX];

    const modelRoot = new THREE.Group();
    scene.add(modelRoot);

    const systemGroups: Record<BimSystemKey, THREE.Group> = {
      estrutura: new THREE.Group(),
      hidraulica: new THREE.Group(),
      eletrica: new THREE.Group(),
      hvac: new THREE.Group(),
      envelope: new THREE.Group(),
    };
    Object.values(systemGroups).forEach((g) => modelRoot.add(g));

    const createMat = (opts: THREE.MeshStandardMaterialParameters) =>
      new THREE.MeshStandardMaterial({
        ...opts,
        clippingPlanes: activeClipPlanes,
        clipShadows: true,
        side: THREE.DoubleSide,
      });

    const materials = {
      concrete: createMat({ color: '#94A3B8', roughness: 0.85, metalness: 0.05 }),
      slab: createMat({ color: '#CBD5E1', roughness: 0.78, metalness: 0.04 }),
      steel: createMat({ color: '#334155', roughness: 0.32, metalness: 0.85 }),
      coldWater: createMat({ color: '#0284C7', roughness: 0.35, metalness: 0.25 }),
      hotWater: createMat({ color: '#DC2626', roughness: 0.35, metalness: 0.3 }),
      sewage: createMat({ color: '#B45309', roughness: 0.55, metalness: 0.1 }),
      electrical: createMat({ color: '#D97706', roughness: 0.28, metalness: 0.8 }),
      hvac: createMat({ color: '#0D9488', roughness: 0.25, metalness: 0.78 }),
      glass: new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        roughness: 0.1,
        metalness: 0.05,
        transparent: true,
        opacity: isSoftwareGl ? 0.28 : 0.34,
        depthWrite: false,
        clippingPlanes: activeClipPlanes,
        side: THREE.DoubleSide,
      }),
    };

    const clickableMeshes: THREE.Mesh[] = [];
    const explodeTargets: { mesh: THREE.Object3D; baseY: number; factorY: number }[] = [];
    let selectedMesh: THREE.Mesh | null = null;
    let selectedOriginalEmissive = new THREE.Color(0x000000);

    function registerElement(
      mesh: THREE.Mesh,
      meta: BimElementMeta,
      baseY: number,
      factorY: number
    ) {
      mesh.castShadow = meta.system !== 'envelope';
      mesh.receiveShadow = true;
      mesh.layers.enable(1);
      mesh.userData.bimMeta = meta;
      clickableMeshes.push(mesh);
      explodeTargets.push({ mesh, baseY, factorY });
    }

    function clearModel() {
      clickableMeshes.length = 0;
      explodeTargets.length = 0;
      selectedMesh = null;
      Object.values(systemGroups).forEach((group) => {
        while (group.children.length > 0) {
          const child = group.children[0];
          group.remove(child);
          if ((child as THREE.Mesh).geometry) {
            (child as THREE.Mesh).geometry.dispose();
          }
        }
      });
    }

    function buildPresetModel(preset: BimPreset) {
      clearModel();

      const floors = preset === 'galpao' ? 1 : preset === 'educacional' ? 3 : 4;
      const floorH = preset === 'galpao' ? 6.5 : 2.6;
      const spanX = preset === 'galpao' ? 14 : 11;
      const spanZ = preset === 'galpao' ? 10 : 8;

      const foundationGeo = new THREE.BoxGeometry(spanX + 1.2, 0.5, spanZ + 1.2);
      const foundation = new THREE.Mesh(foundationGeo, materials.concrete.clone());
      foundation.position.set(0, 0.25, 0);
      systemGroups.estrutura.add(foundation);
      registerElement(
        foundation,
        {
          id: 'IFC-FND-001',
          name: 'Radier & Blocos de Fundação',
          ifcClass: 'IfcFooting',
          system: 'estrutura',
          software: 'TQS / Revit',
          lod: 'LOD 350',
          material: 'Concreto Armado fck 35 MPa',
          dimensions: `${(spanX + 1.2).toFixed(1)}m × ${(spanZ + 1.2).toFixed(1)}m × 0.50m`,
          clashStatus: 'Exemplo coordenado de fundação',
        },
        0.25,
        -0.4
      );

      const colCoordsX = [-spanX / 2 + 0.6, 0, spanX / 2 - 0.6];
      const colCoordsZ = [-spanZ / 2 + 0.6, spanZ / 2 - 0.6];
      const totalH = floors * floorH;

      colCoordsX.forEach((cx, ix) => {
        colCoordsZ.forEach((cz, iz) => {
          const isSteel = preset === 'galpao';
          const colGeo = new THREE.BoxGeometry(
            isSteel ? 0.35 : 0.48,
            totalH,
            isSteel ? 0.35 : 0.48
          );
          const colMat = (isSteel ? materials.steel : materials.concrete).clone();
          const col = new THREE.Mesh(colGeo, colMat);
          const baseY = 0.5 + totalH / 2;
          col.position.set(cx, baseY, cz);
          systemGroups.estrutura.add(col);
          registerElement(
            col,
            {
              id: `IFC-COL-P${ix + 1}${iz + 1}`,
              name: isSteel ? `Pilar Metálico W310-${ix + 1}${iz + 1}` : `Pilar P${ix + 1}${iz + 1}`,
              ifcClass: 'IfcColumn',
              system: 'estrutura',
              software: isSteel ? 'Tekla / Revit' : 'TQS',
              lod: 'LOD 350',
              material: isSteel ? 'Aço ASTM A572 Gr.50' : 'Concreto fck 40 MPa',
              dimensions: `H=${totalH.toFixed(1)}m`,
              clashStatus: 'Elemento estrutural modelo demonstrativo',
            },
            baseY,
            0.2
          );
        });
      });

      for (let f = 1; f <= floors; f++) {
        const yLevel = 0.5 + f * floorH;
        const explodeY = f * 0.9;

        if (preset === 'galpao' && f === 1) {
          [-spanZ / 2 + 0.6, 0, spanZ / 2 - 0.6].forEach((tz, ti) => {
            const topChord = new THREE.Mesh(
              new THREE.BoxGeometry(spanX, 0.22, 0.22),
              materials.steel.clone()
            );
            topChord.position.set(0, yLevel + 0.85, tz);
            systemGroups.estrutura.add(topChord);
            registerElement(
              topChord,
              {
                id: `IFC-TRS-0${ti + 1}`,
                name: `Treliça Metálica T-0${ti + 1}`,
                ifcClass: 'IfcMember',
                system: 'estrutura',
                software: 'Tekla / Revit',
                lod: 'LOD 350',
                material: 'Aço ASTM A572',
                dimensions: `Vão ${spanX}m`,
                clashStatus: 'Modelo demonstrativo coordenado',
              },
              yLevel + 0.85,
              1.4
            );
          });
        } else {
          const slabW = preset === 'residencial' && f === floors ? spanX + 1.4 : spanX;
          const slabMesh = new THREE.Mesh(
            new THREE.BoxGeometry(slabW, 0.24, spanZ),
            materials.slab.clone()
          );
          slabMesh.position.set(0, yLevel, 0);
          systemGroups.estrutura.add(slabMesh);
          registerElement(
            slabMesh,
            {
              id: `IFC-SLB-0${f}`,
              name: `Laje Pavimento ${f}`,
              ifcClass: 'IfcSlab',
              system: 'estrutura',
              software: 'TQS',
              lod: 'LOD 350',
              material: 'Concreto Protendido fck 35 MPa',
              dimensions: `${slabW.toFixed(1)}m × ${spanZ.toFixed(1)}m`,
              clashStatus: 'Modelo demonstrativo coordenado',
            },
            yLevel,
            explodeY
          );

          const beam = new THREE.Mesh(
            new THREE.BoxGeometry(spanX - 0.6, 0.45, 0.35),
            materials.concrete.clone()
          );
          beam.position.set(0, yLevel - 0.34, 0);
          systemGroups.estrutura.add(beam);
          registerElement(
            beam,
            {
              id: `IFC-BM-V${f}01`,
              name: `Viga V${f}01`,
              ifcClass: 'IfcBeam',
              system: 'estrutura',
              software: 'TQS',
              lod: 'LOD 350',
              material: 'Concreto fck 40 MPa',
              dimensions: `35 × 45 cm`,
              clashStatus: 'Modelo demonstrativo coordenado',
            },
            yLevel - 0.34,
            explodeY
          );
        }

        const mepY = yLevel - 0.65;
        const coldPipe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.08, spanX - 1.5, 16),
          materials.coldWater.clone()
        );
        coldPipe.rotation.z = Math.PI / 2;
        coldPipe.position.set(0, mepY, -1.5);
        systemGroups.hidraulica.add(coldPipe);
        registerElement(
          coldPipe,
          {
            id: `IFC-PIP-AF${f}`,
            name: `Ramal Água Fria DN75 (Pav. ${f})`,
            ifcClass: 'IfcPipeSegment',
            system: 'hidraulica',
            software: 'AltoQi Builder',
            lod: 'LOD 350',
            material: 'PVC / PPR',
            dimensions: `DN 75 mm`,
            clashStatus: 'Modelo demonstrativo coordenado',
          },
          mepY,
          explodeY + 0.15
        );

        const hotPipe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.06, 0.06, spanX - 2.2, 14),
          materials.hotWater.clone()
        );
        hotPipe.rotation.z = Math.PI / 2;
        hotPipe.position.set(0, mepY - 0.18, -1.85);
        systemGroups.hidraulica.add(hotPipe);
        registerElement(
          hotPipe,
          {
            id: `IFC-PIP-AQ${f}`,
            name: `Linha Água Quente DN50 (Pav. ${f})`,
            ifcClass: 'IfcPipeSegment',
            system: 'hidraulica',
            software: 'AltoQi Builder',
            lod: 'LOD 350',
            material: 'CPVC / Cobre',
            dimensions: `DN 50 mm`,
            clashStatus: 'Modelo demonstrativo coordenado',
          },
          mepY - 0.18,
          explodeY + 0.15
        );

        const sewagePipe = new THREE.Mesh(
          new THREE.CylinderGeometry(0.11, 0.11, spanZ - 1.8, 16),
          materials.sewage.clone()
        );
        sewagePipe.rotation.x = Math.PI / 2;
        sewagePipe.position.set(2.2, mepY - 0.35, 0);
        systemGroups.hidraulica.add(sewagePipe);
        registerElement(
          sewagePipe,
          {
            id: `IFC-PIP-ES${f}`,
            name: `Coletor Esgoto DN100 (Pav. ${f})`,
            ifcClass: 'IfcPipeSegment',
            system: 'hidraulica',
            software: 'AltoQi Builder',
            lod: 'LOD 350',
            material: 'PVC Reforçado',
            dimensions: `DN 100 mm`,
            clashStatus: 'Modelo demonstrativo coordenado',
          },
          mepY - 0.35,
          explodeY + 0.15
        );

        const cableTray = new THREE.Mesh(
          new THREE.BoxGeometry(spanX - 1.6, 0.1, 0.38),
          materials.electrical.clone()
        );
        cableTray.position.set(0, mepY + 0.08, 1.4);
        systemGroups.eletrica.add(cableTray);
        registerElement(
          cableTray,
          {
            id: `IFC-ELC-0${f}`,
            name: `Eletrocalha Elétrica + VDI (Pav. ${f})`,
            ifcClass: 'IfcCableCarrierSegment',
            system: 'eletrica',
            software: 'AltoQi Builder / Revit',
            lod: 'LOD 350',
            material: 'Aço Galvanizado',
            dimensions: `380 × 100 mm`,
            clashStatus: 'Modelo demonstrativo coordenado',
          },
          mepY + 0.08,
          explodeY + 0.25
        );

        const hvacMain = new THREE.Mesh(
          new THREE.BoxGeometry(spanX - 2.0, 0.32, 0.68),
          materials.hvac.clone()
        );
        hvacMain.position.set(0, mepY - 0.22, 2.3);
        systemGroups.hvac.add(hvacMain);
        registerElement(
          hvacMain,
          {
            id: `IFC-HVC-D0${f}`,
            name: `Duto Principal HVAC (Pav. ${f})`,
            ifcClass: 'IfcDuctSegment',
            system: 'hvac',
            software: 'Autodesk Revit MEP',
            lod: 'LOD 350',
            material: 'Chapa Galvanizada #22',
            dimensions: `680 × 320 mm`,
            clashStatus: 'Modelo demonstrativo coordenado',
          },
          mepY - 0.22,
          explodeY + 0.35
        );
      }

      const envBack = new THREE.Mesh(
        new THREE.BoxGeometry(spanX, totalH, 0.08),
        materials.glass.clone()
      );
      envBack.position.set(0, 0.5 + totalH / 2, -spanZ / 2);
      envBack.renderOrder = 5;
      systemGroups.envelope.add(envBack);
    }

    buildPresetModel(presetRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let cameraAnimating = false;
    let currentExplode = explodeRef.current;
    let lastTime = performance.now();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        renderDirty = false;
        const now = performance.now();
        const delta = Math.min((now - lastTime) / 1000, 0.1);
        lastTime = now;

        let needsMoreFrames = false;

        if (cameraAnimating) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 7, delta);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 7, delta);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 7, delta);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLook.x, 7, delta);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLook.y, 7, delta);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLook.z, 7, delta);
          if (
            camera.position.distanceTo(_camTargetPos) < 0.05 &&
            controls.target.distanceTo(_camTargetLook) < 0.05
          ) {
            cameraAnimating = false;
          } else {
            needsMoreFrames = true;
          }
        }

        if (Math.abs(currentExplode - explodeRef.current) > 0.002) {
          currentExplode = THREE.MathUtils.damp(currentExplode, explodeRef.current, 8, delta);
          for (let i = 0; i < explodeTargets.length; i++) {
            const item = explodeTargets[i];
            item.mesh.position.y = item.baseY + item.factorY * currentExplode;
          }
          needsMoreFrames = true;
        }

        controls.update();
        renderer.render(scene, camera);

        const done = () => {
          renderBusy = false;
          if (renderDirty || needsMoreFrames) requestRender();
        };

        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    controls.addEventListener('start', () => {
      cameraAnimating = false;
    });
    controls.addEventListener('change', () => requestRender());

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 6) return;

      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const visibleClickables = clickableMeshes.filter((m) => m.parent?.visible !== false);
      const hits = raycaster.intersectObjects(visibleClickables, false);

      if (selectedMesh && selectedMesh.material instanceof THREE.MeshStandardMaterial) {
        selectedMesh.material.emissive.copy(selectedOriginalEmissive);
      }

      if (hits.length > 0) {
        const hitMesh = hits[0].object as THREE.Mesh;
        selectedMesh = hitMesh;
        if (hitMesh.material instanceof THREE.MeshStandardMaterial) {
          selectedOriginalEmissive = hitMesh.material.emissive.clone();
          hitMesh.material.emissive.set('#0284C7');
          hitMesh.material.emissiveIntensity = 0.45;
        }
        setSelectedElement(hitMesh.userData.bimMeta as BimElementMeta);
      } else {
        selectedMesh = null;
        setSelectedElement(null);
      }
      requestRender();
    };

    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 960;
      const h = container.clientHeight || 540;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    sceneApiRef.current = {
      setCameraPreset: (key: CameraPresetKey) => {
        const p = CAMERA_PRESETS[key];
        _camTargetPos.set(...p.pos);
        _camTargetLook.set(...p.target);
        cameraAnimating = true;
        requestRender();
      },
      updateLayers: (layers: Record<BimSystemKey, boolean>) => {
        (Object.keys(layers) as BimSystemKey[]).forEach((key) => {
          systemGroups[key].visible = layers[key];
        });
        requestRender();
      },
      updateSection: (yVal: number, xVal: number) => {
        clipPlaneY.constant = yVal;
        clipPlaneX.constant = xVal;
        requestRender();
      },
      updateExplode: () => requestRender(),
      rebuildModel: (preset: BimPreset) => {
        buildPresetModel(preset);
        setSelectedElement(null);
        requestRender();
      },
      clearSelection: () => {
        if (selectedMesh && selectedMesh.material instanceof THREE.MeshStandardMaterial) {
          selectedMesh.material.emissive.copy(selectedOriginalEmissive);
        }
        selectedMesh = null;
        setSelectedElement(null);
        requestRender();
      },
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', handleResize);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointerup', onPointerUp);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      clearModel();
      groundGeo.dispose();
      groundMat.dispose();
      gridTex.dispose();
      envTexture.dispose();
      controls.dispose();
      renderer.dispose();
    };
  }, []);

  const toggleSystem = (key: BimSystemKey) => {
    setVisibleSystems((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const isolateSystem = (key: BimSystemKey) => {
    const isAlreadyIsolated =
      visibleSystems[key] &&
      (Object.keys(visibleSystems) as BimSystemKey[]).every((k) =>
        k === key ? visibleSystems[k] : !visibleSystems[k]
      );
    setVisibleSystems(
      isAlreadyIsolated
        ? { estrutura: true, hidraulica: true, eletrica: true, hvac: true, envelope: true }
        : {
            estrutura: key === 'estrutura',
            hidraulica: key === 'hidraulica',
            eletrica: key === 'eletrica',
            hvac: key === 'hvac',
            envelope: key === 'envelope',
          }
    );
  };

  return (
    <section id="visualizador-3d" className="py-20 bg-white border-y border-slate-200">
      <div className="max-w-7xl mx-auto px-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-wide text-sky-700 mb-2">
              Visualização Paramétrica Interativa
            </p>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              Visualizador 3D de Coordenação BIM
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Modelo 3D paramétrico ilustrativo de coordenação BIM. Rotacione, aplique cortes dinâmicos de pavimento, isole disciplinas e clique nos elementos para inspecionar metadados.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(Object.keys(PRESET_LABELS) as BimPreset[]).map((presetKey) => (
              <button
                key={presetKey}
                type="button"
                onClick={() => onPresetChange(presetKey)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                  activePreset === presetKey
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                {PRESET_LABELS[presetKey]}
              </button>
            ))}
          </div>
        </div>

        <div className="relative w-full h-[540px] md:h-[600px] rounded-xl overflow-hidden border border-slate-200 bg-[#E8EEF5]">
          {webglError ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-slate-100">
              <p className="text-lg font-semibold text-slate-900">
                Visualização 3D WebGL indisponível neste dispositivo
              </p>
            </div>
          ) : (
            <div ref={mountRef} className="w-full h-full" />
          )}

          <div className="absolute top-4 left-4 z-10 pointer-events-auto bg-white/95 border border-slate-200 rounded-lg px-3.5 py-2">
            <div className="text-xs font-semibold text-slate-900">
              {PRESET_LABELS[activePreset]}
            </div>
            <div className="text-[11px] text-slate-600 font-mono mt-0.5">
              Modelo 3D paramétrico ilustrativo · Clique em um elemento para inspecionar metadados
            </div>
          </div>

          {selectedElement && (
            <div className="absolute top-20 left-4 z-10 w-80 max-w-[calc(100%-2rem)] bg-white/95 border border-slate-200 rounded-lg p-4 shadow-sm pointer-events-auto">
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-slate-200">
                <div>
                  <span className="text-[11px] font-mono text-sky-700 font-semibold">
                    {selectedElement.ifcClass} · {selectedElement.id}
                  </span>
                  <h3 className="text-sm font-semibold text-slate-900 mt-0.5">
                    {selectedElement.name}
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Fechar inspetor"
                  onClick={() => sceneApiRef.current?.clearSelection()}
                  className="p-1 text-slate-400 hover:text-slate-700 rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <dl className="mt-3 space-y-1.5 text-xs">
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Software Origem</dt>
                  <dd className="font-medium text-slate-900 text-right">{selectedElement.software}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Nível LOD</dt>
                  <dd className="font-mono font-medium text-slate-900">{selectedElement.lod}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Material</dt>
                  <dd className="font-medium text-slate-900 text-right">{selectedElement.material}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-slate-500">Dimensões</dt>
                  <dd className="font-mono font-medium text-slate-900 text-right">
                    {selectedElement.dimensions}
                  </dd>
                </div>
              </dl>
            </div>
          )}

          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 w-[min(920px,94%)] pointer-events-auto flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((prev) => !prev)}
              className="mb-1.5 inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium text-slate-700 bg-white/95 border border-slate-200 rounded-md hover:bg-slate-50"
            >
              {dockCollapsed ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" /> Mostrar Controles (H)
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" /> Ocultar Controles (H)
                </>
              )}
            </button>

            {!dockCollapsed && (
              <div className="w-full bg-white/95 border border-slate-200 rounded-xl p-3.5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-slate-200">
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg">
                    <button
                      type="button"
                      onClick={() => setActiveTab('layers')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                        activeTab === 'layers' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <Layers className="w-3.5 h-3.5" /> Disciplinas
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('section')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                        activeTab === 'section' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      <Scissors className="w-3.5 h-3.5" /> Cortes &amp; Explodir
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('camera')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md ${
                        activeTab === 'camera' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                      }`}
                    >
                      Vistas Rápidas
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setVisibleSystems({
                        estrutura: true,
                        hidraulica: true,
                        eletrica: true,
                        hvac: true,
                        envelope: true,
                      });
                      setSectionY(11.5);
                      setSectionX(11.5);
                      setExplodeFactor(0);
                      sceneApiRef.current?.setCameraPreset('iso');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-200 rounded-md hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> Resetar Vista
                  </button>
                </div>

                {activeTab === 'layers' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {SYSTEM_META.map((sys) => {
                      const active = visibleSystems[sys.key];
                      return (
                        <div
                          key={sys.key}
                          className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50 overflow-hidden"
                        >
                          <button
                            type="button"
                            onClick={() => toggleSystem(sys.key)}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium ${
                              active ? 'bg-white text-slate-900' : 'text-slate-400 bg-slate-100'
                            }`}
                          >
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: sys.swatch }}
                            />
                            {sys.label}
                            {active ? (
                              <Eye className="w-3.5 h-3.5 text-slate-500" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5 text-slate-400" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => isolateSystem(sys.key)}
                            className="px-2 py-1.5 text-[11px] font-medium text-sky-700 border-l border-slate-200 hover:bg-sky-50"
                          >
                            Isolar
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {activeTab === 'section' && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="flex justify-between font-medium text-slate-700">
                        <span>Corte Horizontal (Y)</span>
                        <span className="font-mono text-slate-500">{sectionY.toFixed(1)} m</span>
                      </span>
                      <input
                        type="range"
                        min={1.0}
                        max={11.5}
                        step={0.1}
                        value={sectionY}
                        onChange={(e) => setSectionY(parseFloat(e.target.value))}
                        className="accent-sky-600"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="flex justify-between font-medium text-slate-700">
                        <span>Corte Longitudinal (X)</span>
                        <span className="font-mono text-slate-500">{sectionX.toFixed(1)} m</span>
                      </span>
                      <input
                        type="range"
                        min={-6.0}
                        max={11.5}
                        step={0.1}
                        value={sectionX}
                        onChange={(e) => setSectionX(parseFloat(e.target.value))}
                        className="accent-sky-600"
                      />
                    </label>
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="flex justify-between font-medium text-slate-700">
                        <span>Vista Explodida</span>
                        <span className="font-mono text-slate-500">
                          {Math.round(explodeFactor * 100)}%
                        </span>
                      </span>
                      <input
                        type="range"
                        min={0}
                        max={1.2}
                        step={0.05}
                        value={explodeFactor}
                        onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                        className="accent-sky-600"
                      />
                    </label>
                  </div>
                )}

                {activeTab === 'camera' && (
                  <div className="flex flex-wrap items-center gap-2">
                    {(Object.keys(CAMERA_PRESETS) as CameraPresetKey[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => sceneApiRef.current?.setCameraPreset(key)}
                        className="px-3.5 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md"
                      >
                        {CAMERA_PRESETS[key].label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
