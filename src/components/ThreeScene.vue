<template>
  <div
    ref="stage"
    class="three-stage"
    aria-label="三维园区数字孪生场景"
    @pointermove="onPointerMove"
  >
    <div ref="container" class="three-host" />

    <div class="fx" aria-hidden="true">
      <div class="fx-vignette" />
      <div class="fx-horizon" />
      <div class="fx-scan" />
      <div class="fx-grain" />
      <i class="fx-corner tl" />
      <i class="fx-corner tr" />
      <i class="fx-corner bl" />
      <i class="fx-corner br" />
      <div class="fx-pulse" />
    </div>

    <Transition name="boot">
      <div v-if="!ready" class="boot">
        <div class="boot-ring" />
        <div class="boot-core" />
        <p class="boot-title">数字孪生场景构建中</p>
        <p class="boot-sub">FACTORY TWIN · LIGHTING THE FLOOR</p>
      </div>
    </Transition>
  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { ViewMode } from '@/types/stage'

const props = withDefaults(defineProps<{
  view?: ViewMode
  showTopData?: boolean
}>(), { view: 'overview', showTopData: true })

const stage = ref<HTMLDivElement | null>(null)
const container = ref<HTMLDivElement | null>(null)
const ready = ref(false)

/** 驾驶舱青蓝主色 */
const C = {
  bg: 0x041018,
  grid: 0x1a4d62,
  deckSide: 0x0c1c28,
  neon: 0x2ce3ff,
  orange: 0xffb547,
  blue: 0x3d7dff,
  car: 0xeaf4f8,
} as const

type ParkGroup = THREE.Group & {
  update: (delta: number) => void
  mountMachines: (models: THREE.Group[]) => void
  textures: THREE.Texture[]
  pbrMaterials: Record<string, THREE.MeshStandardMaterial>
}

type ScreenCanvas = {
  ctx: CanvasRenderingContext2D
  tex: THREE.CanvasTexture
  warn: boolean
}

function canvasTex(cv: HTMLCanvasElement, srgb = true) {
  const tex = new THREE.CanvasTexture(cv)
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function glowSprite(map: THREE.Texture, color: number, opacity: number, scale: number) {
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map, color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  sprite.scale.setScalar(scale)
  return sprite
}

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let park: ParkGroup | null = null
let holoLayer: THREE.Group | null = null
let resizeObserver: ResizeObserver | null = null
let frameId = 0
let clock: THREE.Clock | null = null
let composer: EffectComposer | null = null
let gtaoPass: GTAOPass | null = null
let bloomPass: UnrealBloomPass | null = null
let pmrem: THREE.PMREMGenerator | null = null
let envMap: THREE.Texture | null = null
let pbrTextures: THREE.Texture[] = []
let intro = 0
let elapsed = 0

const pointer = new THREE.Vector2(0, 0)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 低俯角透视；竖向舞台按 aspect 拉远机位 */
const CAM_BASE = new THREE.Vector3(-28, 23.5, 44)
/** 低机位：压低俯角并贴近产线，突出设备立面 */
const CAM_LOW = new THREE.Vector3(-25, 10.5, 38)
const CAM_TARGET = new THREE.Vector3(0, 1.6, 0)
const CAM_FOV = 34
let camFit = 1

const RACK_COLS = 8
const RACK_ROWS = 2
const DECK_W = 28
const DECK_H = 1.0
const DECK_D = 7.5
const DECK_Z = 8
const ROAD_W = 9
const TOP_Y = DECK_H + 0.12
const RACK_W = 2.2
const RACK_H = 1.7
const RACK_D = 1.9

function roundRect(
  g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number,
) {
  g.beginPath()
  g.moveTo(x + r, y)
  g.arcTo(x + w, y, x + w, y + h, r)
  g.arcTo(x + w, y + h, x, y + h, r)
  g.arcTo(x, y + h, x, y, r)
  g.arcTo(x, y, x + w, y, r)
  g.closePath()
}

/** 机台屏幕：网格、波形与柱图，亮部越过 Bloom 阈值 */
function drawScreen(screen: ScreenCanvas, time: number) {
  const { ctx: g, warn } = screen
  const accent = warn ? '#ffc46a' : '#7af4ff'
  g.fillStyle = warn ? '#4a2206' : '#06384c'
  g.fillRect(0, 0, 160, 120)
  g.strokeStyle = warn ? 'rgba(255,196,106,0.22)' : 'rgba(122,244,255,0.2)'
  g.lineWidth = 1
  for (let x = 10; x < 160; x += 20) {
    g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 112); g.stroke()
  }
  for (let y = 10; y < 120; y += 20) {
    g.beginPath(); g.moveTo(8, y); g.lineTo(152, y); g.stroke()
  }
  const scanY = 10 + ((time * 38) % 100)
  g.fillStyle = warn ? 'rgba(255,196,106,0.12)' : 'rgba(122,244,255,0.12)'
  g.fillRect(8, scanY, 144, 8)
  g.fillStyle = accent
  g.globalAlpha = 0.95
  g.fillRect(10, 10, 46, 4)
  g.fillRect(10, 18, 26, 2)
  g.globalAlpha = 1
  g.strokeStyle = accent
  g.lineWidth = 2.4
  g.beginPath()
  for (let i = 0; i <= 70; i++) {
    const x = 10 + i * 2
    const y = 68 - Math.sin(i * 0.3 + time * 2.4) * 12 - Math.sin(i * 0.09 + time * 1.1) * 6
    if (i === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
  g.stroke()
  for (let i = 0; i < 8; i++) {
    const h = 10 + ((i * 17 + Math.floor(time * 8 + i * 3)) % 26)
    g.globalAlpha = 0.55 + (i % 3) * 0.14
    g.fillStyle = accent
    g.fillRect(12 + i * 18, 108 - h, 11, h)
  }
  g.globalAlpha = 1
  g.strokeStyle = accent
  g.globalAlpha = 0.7
  g.lineWidth = 2
  g.strokeRect(3, 3, 154, 114)
  g.globalAlpha = 1
  screen.tex.needsUpdate = true
}

function makeScreen(warn: boolean): ScreenCanvas {
  const canvas = document.createElement('canvas')
  canvas.width = 160
  canvas.height = 120
  const ctx = canvas.getContext('2d')!
  const screen = { ctx, tex: canvasTex(canvas), warn }
  drawScreen(screen, 0)
  return screen
}

function makeGlowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const ctx = cv.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.28, 'rgba(255,255,255,0.7)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return canvasTex(cv, false)
}

/** 竖向光柱贴图 */
function makeShaftTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 64
  cv.height = 256
  const ctx = cv.getContext('2d')!
  const g = ctx.createLinearGradient(0, 0, 0, 256)
  g.addColorStop(0, 'rgba(255,255,255,0)')
  g.addColorStop(0.18, 'rgba(180,245,255,0.55)')
  g.addColorStop(0.55, 'rgba(90,220,255,0.18)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 256)
  const side = ctx.createLinearGradient(0, 0, 64, 0)
  side.addColorStop(0, 'rgba(0,0,0,1)')
  side.addColorStop(0.5, 'rgba(0,0,0,0)')
  side.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = side
  ctx.fillRect(0, 0, 64, 256)
  return canvasTex(cv, false)
}

function makeSkyTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 32
  cv.height = 256
  const g = cv.getContext('2d')!
  const grd = g.createLinearGradient(0, 0, 0, 256)
  grd.addColorStop(0, '#01060c')
  grd.addColorStop(0.38, '#041018')
  grd.addColorStop(0.68, '#072433')
  grd.addColorStop(0.86, '#0a3344')
  grd.addColorStop(1, '#061820')
  g.fillStyle = grd
  g.fillRect(0, 0, 32, 256)
  return canvasTex(cv)
}

function makeAsphaltTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const g = cv.getContext('2d')!
  g.fillStyle = '#0b1822'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2800; i++) {
    const v = 18 + Math.floor(Math.random() * 34)
    g.fillStyle = `rgba(${v},${v + 24},${v + 34},${0.12 + Math.random() * 0.32})`
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2)
  }
  g.strokeStyle = 'rgba(90,170,200,0.07)'
  g.lineWidth = 1
  for (let y = 8; y < 256; y += 22) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke()
  }
  const tex = canvasTex(cv)
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 2)
  return tex
}

/** 悬浮全息数据牌 */
function makeHoloCardTexture(
  code: string, metric: string, label: string, warn = false,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 384
  cv.height = 192
  const g = cv.getContext('2d')!
  const accent = warn ? '#ffc46a' : '#7af4ff'
  const fill = g.createLinearGradient(0, 0, 0, 192)
  fill.addColorStop(0, warn ? 'rgba(48,24,8,0.92)' : 'rgba(6,28,42,0.92)')
  fill.addColorStop(1, 'rgba(3,12,20,0.88)')
  roundRect(g, 8, 8, 368, 176, 10)
  g.fillStyle = fill
  g.fill()
  g.strokeStyle = warn ? 'rgba(255,196,106,0.55)' : 'rgba(122,244,255,0.5)'
  g.lineWidth = 1.5
  g.stroke()
  g.strokeStyle = accent
  g.lineWidth = 3
  ;[
    [16, 16, 52, 16], [16, 16, 16, 48], [368, 16, 332, 16], [368, 16, 368, 48],
    [16, 176, 52, 176], [16, 176, 16, 144], [368, 176, 332, 176], [368, 176, 368, 144],
  ].forEach(([x, y, x2, y2]) => {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke()
  })
  g.fillStyle = accent
  g.font = '600 18px "Microsoft YaHei", "PingFang SC", sans-serif'
  g.globalAlpha = 0.95
  g.fillText(code, 28, 46)
  g.globalAlpha = 0.28
  g.fillRect(28, 58, 328, 1)
  g.globalAlpha = 1
  g.font = '700 48px "Bahnschrift", "Segoe UI", sans-serif'
  g.fillText(metric, 28, 116)
  g.globalAlpha = 0.62
  g.font = '14px "Microsoft YaHei", "PingFang SC", sans-serif'
  g.fillText(label, 28, 142)
  for (let i = 0; i < 9; i++) {
    const h = 14 + ((i * 23 + code.length * 7) % 38)
    g.globalAlpha = 0.32 + (i % 3) * 0.2
    g.fillRect(236 + i * 14, 128 - h, 9, h)
  }
  g.globalAlpha = 0.85
  g.fillRect(28, 156, warn ? 128 : 248, 3)
  g.globalAlpha = 0.55
  g.font = '12px "Microsoft YaHei", "PingFang SC", sans-serif'
  g.fillText(warn ? '告警 · 待复核' : '运行中 · 已同步', 28, 176)
  g.globalAlpha = 1
  return canvasTex(cv)
}

type VanPart = { geo: THREE.BufferGeometry; pos: [number, number, number] }

function mergeVanParts(parts: VanPart[]): THREE.BufferGeometry {
  const baked = parts.map(({ geo, pos }) => {
    const g = geo.clone()
    g.applyMatrix4(new THREE.Matrix4().makeTranslation(pos[0], pos[1], pos[2]))
    return g
  })
  const merged = mergeGeometries(baked, false)!
  baked.forEach((g) => g.dispose())
  parts.forEach(({ geo }) => geo.dispose())
  return merged
}

function buildVanGeometry() {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number): VanPart => ({
    geo: new THREE.BoxGeometry(w, h, d), pos: [x, y, z],
  })
  const wheel = (r: number, h: number, x: number, z: number): VanPart => {
    const geo = new THREE.CylinderGeometry(r, r, h, 10)
    geo.rotateX(Math.PI / 2)
    return { geo, pos: [x, 0.2, z] }
  }
  const wheels: [number, number][] = [[-1.02, -0.52], [-1.02, 0.52], [0.72, -0.52], [0.72, 0.52]]

  return {
    BODY: mergeVanParts([
      box(2.6, 0.36, 1.0, 0, 0.34, 0),
      box(0.82, 0.62, 0.94, -0.88, 0.76, 0),
      box(0.46, 0.3, 0.9, -1.36, 0.6, 0),
      box(1.46, 0.8, 0.96, 0.46, 0.88, 0),
      box(0.66, 0.15, 0.86, -0.94, 1.12, 0),
      box(1.5, 0.07, 1.0, 0.46, 1.31, 0),
    ]),
    GLASS: mergeVanParts([
      box(0.04, 0.34, 0.74, -1.3, 0.86, 0),
      box(0.5, 0.26, 0.02, -0.9, 0.86, -0.48),
      box(0.5, 0.26, 0.02, -0.9, 0.86, 0.48),
    ]),
    DARK: mergeVanParts([
      ...wheels.map(([x, z]) => wheel(0.2, 0.12, x, z)),
      ...wheels.map(([x, z]) => box(0.46, 0.06, 0.16, x, 0.42, z)),
      box(0.12, 0.18, 1.02, -1.61, 0.32, 0),
      box(0.12, 0.18, 1.02, 1.22, 0.32, 0),
      box(0.02, 0.5, 0.01, -0.46, 0.76, -0.48),
      box(0.02, 0.5, 0.01, -0.46, 0.76, 0.48),
    ]),
    METAL: mergeVanParts(wheels.map(([x, z]) => wheel(0.09, 0.13, x, z))),
    LIGHT: mergeVanParts([
      box(0.06, 0.12, 0.16, -1.62, 0.5, -0.32),
      box(0.06, 0.12, 0.16, -1.62, 0.5, 0.32),
      box(1.16, 0.045, 0.02, 0.46, 0.66, -0.49),
      box(1.16, 0.045, 0.02, 0.46, 0.66, 0.49),
      box(0.18, 0.08, 0.18, -0.94, 1.23, 0),
    ]),
    TAIL: mergeVanParts([
      box(0.06, 0.1, 0.14, 1.24, 0.62, -0.32),
      box(0.06, 0.1, 0.14, 1.24, 0.62, 0.32),
    ]),
  }
}

function createPark(): ParkGroup {
  const park = new THREE.Group() as ParkGroup
  const NEON = C.neon
  const ORANGE = C.orange
  const neon = (intensity: number, roughness: number) => new THREE.MeshStandardMaterial({
    color: NEON, emissive: NEON, emissiveIntensity: intensity, metalness: 0.18, roughness,
  })
  const screenMaterial = (map: THREE.Texture, intensity: number) => new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: map,
    emissiveIntensity: intensity, roughness: 0.35, metalness: 0,
  })

  const glowMats = new Map<string, THREE.MeshBasicMaterial>()
  const lineMats = new Map<string, THREE.LineBasicMaterial>()
  const glowMat = (opacity: number, color: number = NEON) => {
    const key = `${color}:${opacity}`
    if (!glowMats.has(key)) glowMats.set(key, new THREE.MeshBasicMaterial({
      color, transparent: true, opacity, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }))
    return glowMats.get(key)!
  }
  const lineMat = (opacity: number, color: number = NEON) => {
    const key = `${color}:${opacity}`
    if (!lineMats.has(key)) lineMats.set(key, new THREE.LineBasicMaterial({
      color, transparent: true, opacity,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }))
    return lineMats.get(key)!
  }
  const addSegments = (
    parent: THREE.Object3D, points: number[], opacity: number, color: number = NEON,
  ) => {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
    parent.add(new THREE.LineSegments(geo, lineMat(opacity, color)))
  }
  const put = (
    parent: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material,
    x: number, y: number, z: number, shadow = false,
  ) => {
    const obj = new THREE.Mesh(geo, mat)
    obj.position.set(x, y, z)
    if (shadow) {
      obj.castShadow = true
      obj.receiveShadow = true
    }
    parent.add(obj)
    return obj
  }
  const addWarnHalo = (
    root: THREE.Object3D, x: number, z: number, intensity: number, opacity: number, scale: number,
  ) => {
    const glow = new THREE.PointLight(ORANGE, intensity, intensity > 2 ? 6.5 : 5.2, 2)
    glow.position.set(x, TOP_Y + 1.5, z + RACK_D / 2)
    root.add(glow)
    const halo = glowSprite(glowTexture, ORANGE, opacity, scale)
    halo.position.set(x, TOP_Y + 1.05, z + RACK_D / 2 + 0.25)
    root.add(halo)
  }

  park.add(new THREE.HemisphereLight(0x9fd8ee, 0x071018, 0.55))
  park.add(new THREE.AmbientLight(0xb7d4e4, 0.28))
  const key = new THREE.DirectionalLight(0xf2fbff, 2.05)
  key.position.set(18, 32, 14)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.near = 1
  key.shadow.camera.far = 110
  key.shadow.camera.left = -28
  key.shadow.camera.right = 28
  key.shadow.camera.top = 28
  key.shadow.camera.bottom = -28
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.015
  park.add(key)
  const fill = new THREE.DirectionalLight(0x4aa0c4, 0.55)
  fill.position.set(-18, 16, -12)
  park.add(fill)
  const rim = new THREE.DirectionalLight(NEON, 0.48)
  rim.position.set(-14, 10, 18)
  park.add(rim)
  const warm = new THREE.DirectionalLight(0xffc48a, 0.22)
  warm.position.set(10, 8, -16)
  park.add(warm)

  const skyTex = makeSkyTexture()
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(220, 24, 16),
    new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false, depthWrite: false }),
  )
  sky.userData.aoIgnore = true
  park.add(sky)

  const grid = new THREE.GridHelper(96, 64, C.grid, 0x0e2a38)
  grid.position.y = -0.02
  grid.material.transparent = true
  ;(grid.material as THREE.Material).opacity = 0.28
  park.add(grid)

  const floorPulse = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(NEON) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      uniform float uTime;
      uniform vec3 uColor;
      void main() {
        vec2 p = vUv * 36.0;
        vec2 g = abs(fract(p) - 0.5);
        float line = 1.0 - smoothstep(0.46, 0.5, max(g.x, g.y));
        float wave = 0.45 + 0.55 * sin(uTime * 1.15 + vUv.y * 10.0 + vUv.x * 4.0);
        float fade = smoothstep(0.02, 0.18, vUv.x) * smoothstep(0.98, 0.82, vUv.x)
          * smoothstep(0.02, 0.18, vUv.y) * smoothstep(0.98, 0.82, vUv.y);
        gl_FragColor = vec4(uColor, line * 0.07 * wave * fade);
      }
    `,
  })
  const pulseFloor = new THREE.Mesh(new THREE.PlaneGeometry(92, 72), floorPulse)
  pulseFloor.rotation.x = -Math.PI / 2
  pulseFloor.position.y = 0.005
  pulseFloor.userData.aoIgnore = true
  park.add(pulseFloor)

  const asphaltTex = makeAsphaltTexture()
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(DECK_W + 12, ROAD_W),
    new THREE.MeshStandardMaterial({
      color: 0xb7c9d4, map: asphaltTex, metalness: 0.28, roughness: 0.62,
    }),
  )
  road.rotation.x = -Math.PI / 2
  road.position.y = 0.012
  road.receiveShadow = true
  park.add(road)

  const sideMat = new THREE.MeshStandardMaterial({ color: C.deckSide, metalness: 0.42, roughness: 0.62 })
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x2b4656, metalness: 0.58, roughness: 0.46 })
  const deviceMat = new THREE.MeshStandardMaterial({ color: 0x86a0b0, metalness: 0.62, roughness: 0.34 })
  const topMat = new THREE.MeshStandardMaterial({ color: 0xa9c2d0, metalness: 0.72, roughness: 0.26 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1a3140, metalness: 0.4, roughness: 0.58 })
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x54788a, metalness: 0.64, roughness: 0.36 })
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0xc0d4de, metalness: 0.8, roughness: 0.24 })
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x245066, metalness: 0.7, roughness: 0.12, transparent: true, opacity: 0.82,
  })
  const carMat = new THREE.MeshStandardMaterial({ color: C.car, metalness: 0.38, roughness: 0.28 })
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0a131b, roughness: 0.8 })

  const neonMat = neon(1.95, 0.28)
  const neonDimMat = neon(0.92, 0.4)
  const railGlowMat = neon(1.0, 0.38)
  const orangeMat = new THREE.MeshStandardMaterial({
    color: ORANGE, emissive: ORANGE, emissiveIntensity: 2.2,
  })
  const pathDotMat = new THREE.MeshStandardMaterial({
    color: C.blue, emissive: C.blue, emissiveIntensity: 2.15,
  })

  const screenNormal = makeScreen(false)
  const screenWarn = makeScreen(true)
  const glowTexture = makeGlowTexture()
  const shaftTexture = makeShaftTexture()
  const screenNormalMat = screenMaterial(screenNormal.tex, 2.7)
  const screenWarnMat = screenMaterial(screenWarn.tex, 3.1)

  const radarPivots: THREE.Group[] = []
  const flowDots: THREE.Mesh[] = []
  const cars: { mesh: THREE.Group; trail: THREE.Sprite; head: THREE.Sprite; offset: number; speed: number }[] = []
  park.textures = [
    screenNormal.tex, screenWarn.tex, glowTexture, shaftTexture, skyTex, asphaltTex,
  ]
  park.pbrMaterials = { DARK: darkMat, BODY: deviceMat, TOP: topMat, METAL: railPostMat }

  const BASE_W = 44
  const BASE_D = 34
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(BASE_W, 0.42, BASE_D),
    new THREE.MeshStandardMaterial({ color: 0x173040, metalness: 0.42, roughness: 0.7 }),
  )
  base.position.y = -0.24
  base.receiveShadow = true
  park.add(base)
  const baseEdgeLong = new THREE.BoxGeometry(BASE_W, 0.05, 0.07)
  const baseEdgeShort = new THREE.BoxGeometry(0.07, 0.05, BASE_D)
  const baseCornerLong = new THREE.BoxGeometry(1.6, 0.09, 0.11)
  const baseCornerShort = new THREE.BoxGeometry(0.11, 0.09, 1.6)
  ;[-1, 1].forEach((s) => {
    put(park, baseEdgeLong, neonDimMat, 0, -0.015, s * (BASE_D / 2 - 0.06))
    put(park, baseEdgeShort, neonDimMat, s * (BASE_W / 2 - 0.06), -0.015, 0)
    ;[-1, 1].forEach((sx) => {
      put(park, baseCornerLong, neonMat, sx * (BASE_W / 2 - 0.85), 0.01, s * (BASE_D / 2 - 0.06))
      put(park, baseCornerShort, neonMat, sx * (BASE_W / 2 - 0.06), 0.01, s * (BASE_D / 2 - 0.85))
    })
  })

  const fencePostGeo = new THREE.BoxGeometry(0.075, 0.85, 0.075)
  const fenceLampGeo = new THREE.BoxGeometry(0.16, 0.12, 0.16)
  const fencePoleGeo = new THREE.BoxGeometry(0.06, 1.5, 0.06)
  const fenceCount = 2 * 15
  const fencePosts = new THREE.InstancedMesh(fencePostGeo, frameMat, fenceCount)
  const fenceLamps = new THREE.InstancedMesh(fenceLampGeo, neonDimMat, 2 * 7)
  const fenceDummy = new THREE.Object3D()
  let fi = 0
  let li = 0
  ;[-1, 1].forEach((s) => {
    for (let i = 0; i < 15; i++) {
      const px = -BASE_W / 2 + 1.3 + i * ((BASE_W - 2.6) / 14)
      fenceDummy.position.set(px, 0.4, s * (BASE_D / 2 - 0.5))
      fenceDummy.updateMatrix()
      fencePosts.setMatrixAt(fi++, fenceDummy.matrix)
      if (i % 2 === 0 && li < 2 * 7) {
        fenceDummy.position.set(px, 1.62, s * (BASE_D / 2 - 0.5))
        fenceDummy.updateMatrix()
        fenceLamps.setMatrixAt(li++, fenceDummy.matrix)
      }
    }
    ;[0.28, 0.75].forEach((h) => {
      put(park, new THREE.BoxGeometry(BASE_W - 2.6, 0.045, 0.045), neonDimMat, 0, h, s * (BASE_D / 2 - 0.5))
    })
  })
  fencePosts.instanceMatrix.needsUpdate = true
  fenceLamps.instanceMatrix.needsUpdate = true
  park.add(fencePosts, fenceLamps)

  const poles = new THREE.InstancedMesh(fencePoleGeo, frameMat, 2 * 7)
  let pi = 0
  ;[-1, 1].forEach((s) => {
    for (let i = 0; i < 7; i++) {
      const px = -BASE_W / 2 + 1.3 + i * ((BASE_W - 2.6) / 7)
      fenceDummy.position.set(px, 0.86, s * (BASE_D / 2 - 0.5))
      fenceDummy.updateMatrix()
      poles.setMatrixAt(pi++, fenceDummy.matrix)
    }
  })
  poles.instanceMatrix.needsUpdate = true
  park.add(poles)

  const fallbackRoot = new THREE.Group()
  const gltfRoot = new THREE.Group()
  gltfRoot.visible = false
  park.add(fallbackRoot, gltfRoot)
  const rackSlots: {
    x: number; z: number; warn: boolean; scaleY: number; kind: number; rot: number
  }[] = []

  const sideGeo = new THREE.BoxGeometry(DECK_W, DECK_H, DECK_D)
  const topGeo = new THREE.BoxGeometry(DECK_W - 0.4, 0.12, DECK_D - 0.4)
  const edgeLongGeo = new THREE.BoxGeometry(DECK_W, 0.055, 0.09)
  const edgeShortGeo = new THREE.BoxGeometry(0.09, 0.055, DECK_D)
  const railPostGeo = new THREE.BoxGeometry(0.09, 0.9, 0.09)
  const railLongGeo = new THREE.BoxGeometry(DECK_W - 0.6, 0.055, 0.055)
  const railShortGeo = new THREE.BoxGeometry(0.055, 0.055, DECK_D - 0.6)
  const towerPostGeo = new THREE.BoxGeometry(0.12, 2.4, 0.12)
  const towerBeamGeo = new THREE.BoxGeometry(1.08, 0.1, 0.12)
  const towerRoofGeo = new THREE.BoxGeometry(1.08, 0.08, 1.08)
  const towerLampGeo = new THREE.BoxGeometry(0.22, 0.14, 0.22)
  const hallPostGeo = new THREE.BoxGeometry(0.14, 3.2, 0.14)
  const hallBeamLongGeo = new THREE.BoxGeometry(DECK_W - 0.6, 0.13, 0.13)
  const hallBeamShortGeo = new THREE.BoxGeometry(0.13, 0.13, DECK_D - 0.7)
  const hallStripeGeo = new THREE.BoxGeometry(DECK_W - 0.6, 0.035, 0.035)

  const rackBaseGeo = new THREE.BoxGeometry(RACK_W + 0.16, 0.18, RACK_D + 0.16)
  const rackBodyGeo = new THREE.BoxGeometry(RACK_W, RACK_H, RACK_D)
  const rackTopGeo = new THREE.BoxGeometry(RACK_W + 0.08, 0.14, RACK_D + 0.08)
  const rackSeamGeo = new THREE.BoxGeometry(RACK_W * 0.86, 0.02, 0.03)
  const rackFrameGeo = new THREE.BoxGeometry(1.62, 1.22, 0.06)
  const rackScreenGeo = new THREE.PlaneGeometry(1.45, 1.05)
  const rackVentGeo = new THREE.BoxGeometry(0.03, 0.09, RACK_D * 0.66)
  const rackDotGeo = new THREE.BoxGeometry(0.09, 0.09, 0.05)
  const rackLampGeo = new THREE.BoxGeometry(0.22, 0.14, 0.22)
  const pipeGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.9, 6)
  const pipeBoxGeo = new THREE.BoxGeometry(0.46, 0.38, 0.46)
  const rackCapGeo = new THREE.BoxGeometry(0.78, 0.3, 0.72)
  const rackGlowFrameGeo = new THREE.BoxGeometry(1.58, 1.18, 0.02)
  const rackPanelGeo = new THREE.BoxGeometry(0.05, 0.66, 0.9)
  const laneGeo = new THREE.BoxGeometry(DECK_W + 2, 0.03, 0.07)
  const rackShadowGeo = new THREE.PlaneGeometry(2.9, 2.6)
  const contactShadowMat = new THREE.MeshBasicMaterial({
    color: 0x000000, transparent: true, opacity: 0.38, depthWrite: false,
  })

  const flowDotGeo = new THREE.BoxGeometry(0.6, 0.06, 0.22)

  const gridLinePts: number[] = []
  const seamLinePts: number[] = []
  ;[-DECK_Z, DECK_Z].forEach((z) => {
    for (let x = -DECK_W / 2 + 1; x <= DECK_W / 2 - 1; x += 2) {
      gridLinePts.push(x, TOP_Y + 0.075, z - DECK_D / 2 + 0.35, x, TOP_Y + 0.075, z + DECK_D / 2 - 0.35)
    }
    for (let dz = -DECK_D / 2 + 1; dz <= DECK_D / 2 - 1; dz += 2) {
      gridLinePts.push(-DECK_W / 2 + 0.35, TOP_Y + 0.075, z + dz, DECK_W / 2 - 0.35, TOP_Y + 0.075, z + dz)
    }
    for (let x = -DECK_W / 2 + 2; x < DECK_W / 2; x += 3) {
      ;[-1, 1].forEach((s) => {
        seamLinePts.push(x, 0.08, z + s * (DECK_D / 2 + 0.005), x, DECK_H - 0.08, z + s * (DECK_D / 2 + 0.005))
      })
    }
  })
  const gridLineGeo = new THREE.BufferGeometry()
  gridLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridLinePts, 3))
  park.add(new THREE.LineSegments(gridLineGeo, new THREE.LineBasicMaterial({
    color: 0x3d7f96, transparent: true, opacity: 0.55,
  })))
  const seamLineGeo = new THREE.BufferGeometry()
  seamLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamLinePts, 3))
  park.add(new THREE.LineSegments(seamLineGeo, new THREE.LineBasicMaterial({
    color: 0x2a5d72, transparent: true, opacity: 0.65,
  })))

  const longPosts = 20
  const shortPosts = 7
  const postsPerDeck = 2 * longPosts + 2 * shortPosts
  const railPosts = new THREE.InstancedMesh(railPostGeo, railPostMat, postsPerDeck * 2)
  const dummy = new THREE.Object3D()
  let ri = 0

  function buildTower(x: number, z: number) {
    ;[-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      put(park, towerPostGeo, railPostMat, x + sx * 0.48, TOP_Y + 1.2, z + sz * 0.48, true)
    }))
    ;[-1, 1].forEach((sz) => put(park, towerBeamGeo, frameMat, x, TOP_Y + 2.4, z + sz * 0.48, true))
    put(park, towerRoofGeo, glassMat, x, TOP_Y + 2.5, z, true)
    put(park, towerLampGeo, neonMat, x, TOP_Y + 2.62, z)
  }

  function buildHallFrame(z: number) {
    const spanX = DECK_W / 2 - 0.5
    const postsX = [-spanX, -spanX / 2, 0, spanX / 2, spanX]
    const edgeZ = DECK_D / 2 - 0.35
    postsX.forEach((x) => [-1, 1].forEach((s) => {
      put(park, hallPostGeo, frameMat, x, TOP_Y + 1.6, z + s * edgeZ, true)
    }))
    ;[-1, 1].forEach((s) => {
      put(park, hallBeamLongGeo, frameMat, 0, TOP_Y + 3.2, z + s * edgeZ, true)
      put(park, hallStripeGeo, neonDimMat, 0, TOP_Y + 3.29, z + s * edgeZ)
    })
    postsX.forEach((x) => put(park, hallBeamShortGeo, frameMat, x, TOP_Y + 3.2, z))
  }

  function buildRack(x: number, z: number, warn: boolean, scaleY: number) {
    const group = new THREE.Group()
    group.position.set(x, TOP_Y, z)
    group.scale.y = scaleY

    const rackBase = new THREE.Mesh(rackBaseGeo, darkMat)
    rackBase.position.y = 0.09
    rackBase.castShadow = true
    rackBase.receiveShadow = true
    group.add(rackBase)

    const body = new THREE.Mesh(rackBodyGeo, deviceMat)
    body.position.y = 0.18 + RACK_H / 2
    body.castShadow = true
    body.receiveShadow = true
    group.add(body)

    const shadow = new THREE.Mesh(rackShadowGeo, contactShadowMat)
    shadow.rotation.x = -Math.PI / 2
    shadow.position.set(0.12, 0.012, 0.16)
    group.add(shadow)

    const top = new THREE.Mesh(rackTopGeo, topMat)
    top.position.y = 0.18 + RACK_H + 0.07
    top.castShadow = true
    group.add(top)
    ;[-0.72, -0.36, 0.36, 0.72].forEach((dz) => {
      const seam = new THREE.Mesh(rackSeamGeo, darkMat)
      seam.position.set(0, 0.18 + RACK_H + 0.145, dz)
      group.add(seam)
    })
    const cap = new THREE.Mesh(rackCapGeo, deviceMat)
    cap.position.set(-0.5, 0.18 + RACK_H + 0.29, -0.35)
    cap.castShadow = true
    group.add(cap)

    const frame = new THREE.Mesh(rackFrameGeo, frameMat)
    frame.position.set(0, 0.18 + RACK_H * 0.53, RACK_D / 2 + 0.02)
    group.add(frame)
    const glowFrame = new THREE.Mesh(rackGlowFrameGeo, neonDimMat)
    glowFrame.position.set(0, 0.18 + RACK_H * 0.53, RACK_D / 2 + 0.045)
    group.add(glowFrame)
    const screen = new THREE.Mesh(rackScreenGeo, warn ? screenWarnMat : screenNormalMat)
    screen.position.set(0, 0.18 + RACK_H * 0.53, RACK_D / 2 + 0.055)
    group.add(screen)

    for (let k = 0; k < 3; k++) {
      const vent = new THREE.Mesh(rackVentGeo, darkMat)
      vent.position.set(-(RACK_W / 2 + 0.02), 0.55 + k * 0.28, 0)
      vent.rotation.y = Math.PI / 2
      group.add(vent)
    }
    const panel = new THREE.Mesh(rackPanelGeo, frameMat)
    panel.position.set(RACK_W / 2 + 0.025, 0.18 + RACK_H * 0.5, -0.28)
    group.add(panel)
    ;[0.42, 0.72].forEach((h) => {
      const dot = new THREE.Mesh(rackDotGeo, warn ? orangeMat : neonDimMat)
      dot.position.set(RACK_W / 2 + 0.02, h, RACK_D / 2 - 0.28)
      group.add(dot)
    })

    const lamp = new THREE.Mesh(rackLampGeo, warn ? orangeMat : neonMat)
    lamp.position.set(0.7, 0.18 + RACK_H + 0.2, 0)
    group.add(lamp)

    const pipe = new THREE.Mesh(pipeGeo, railPostMat)
    pipe.position.set(-(RACK_W / 2 + 0.28), 0.4, RACK_D / 2 - 0.3)
    group.add(pipe)
    const pipeBox = new THREE.Mesh(pipeBoxGeo, darkMat)
    pipeBox.position.set(-(RACK_W / 2 + 0.28), 0.72, RACK_D / 2 - 0.3)
    group.add(pipeBox)

    fallbackRoot.add(group)

    if (warn) addWarnHalo(fallbackRoot, x, z, 1.4, 0.34, 2)
  }

  ;[-DECK_Z, DECK_Z].forEach((z, deckIndex) => {
    const side = new THREE.Mesh(sideGeo, sideMat)
    side.position.set(0, DECK_H / 2, z)
    side.castShadow = true
    side.receiveShadow = true
    park.add(side)
    const top = new THREE.Mesh(topGeo, deckMat)
    top.position.set(0, DECK_H + 0.06, z)
    top.receiveShadow = true
    park.add(top)

    ;[-1, 1].forEach((s) => {
      put(park, edgeLongGeo, neonMat, 0, TOP_Y + 0.02, z + s * (DECK_D / 2 - 0.02))
      put(park, edgeShortGeo, neonMat, s * (DECK_W / 2 - 0.02), TOP_Y + 0.02, z)
      put(park, edgeLongGeo, neonDimMat, 0, TOP_Y + 0.075, z + s * (DECK_D / 2 - 0.42))
      put(park, edgeShortGeo, neonDimMat, s * (DECK_W / 2 - 0.42), TOP_Y + 0.075, z)
    })

    ;[-1, 1].forEach((s) => {
      for (let i = 0; i < longPosts; i++) {
        const px = -DECK_W / 2 + 0.5 + i * ((DECK_W - 1) / (longPosts - 1))
        dummy.position.set(px, TOP_Y + 0.45, z + s * (DECK_D / 2 - 0.22))
        dummy.updateMatrix()
        railPosts.setMatrixAt(ri++, dummy.matrix)
      }
      for (let i = 0; i < shortPosts; i++) {
        const pz = -DECK_D / 2 + 0.5 + i * ((DECK_D - 1) / (shortPosts - 1))
        dummy.position.set(s * (DECK_W / 2 - 0.22), TOP_Y + 0.45, z + pz)
        dummy.updateMatrix()
        railPosts.setMatrixAt(ri++, dummy.matrix)
      }
      ;[TOP_Y + 0.28, TOP_Y + 0.82].forEach((h) => {
        put(park, railLongGeo, railGlowMat, 0, h, z + s * (DECK_D / 2 - 0.22))
        put(park, railShortGeo, railGlowMat, s * (DECK_W / 2 - 0.22), h, z)
      })
    })

    ;[-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      buildTower(sx * (DECK_W / 2 - 0.95), z + sz * (DECK_D / 2 - 0.85))
    }))
    buildHallFrame(z)

    const deckLight = new THREE.PointLight(NEON, 1.15, 16, 2)
    deckLight.position.set(0, TOP_Y + 4.2, z)
    park.add(deckLight)

    for (let col = 0; col < RACK_COLS; col++) {
      for (let row = 0; row < RACK_ROWS; row++) {
        const x = -11.4 + col * (22.8 / (RACK_COLS - 1)) + ((col * 7 + row * 3) % 3 - 1) * 0.16
        const rz = z + (row === 0 ? -1.85 : 1.85) + ((col + row * 5) % 3 - 1) * 0.1
        rackSlots.push({
          x,
          z: rz,
          warn: (deckIndex * RACK_COLS + col + row * 3) % 7 === 0,
          scaleY: 0.88 + (Math.abs(Math.round(x * 10)) % 6) * 0.06,
          kind: (deckIndex * 5 + col * 2 + row * 3) % 3,
          rot: ((col + row * 2) % 3 - 1) * 0.13,
        })
      }
    }
  })
  railPosts.instanceMatrix.needsUpdate = true
  park.add(railPosts)

  function buildFallbackMachines() {
    rackSlots.forEach((s) => buildRack(s.x, s.z, s.warn, s.scaleY))
  }

  function buildGltfMachines(models: THREE.Group[]) {
    const machineDummy = new THREE.Object3D()

    models.forEach((model, kind) => {
      const parts = new Map<string, THREE.BufferGeometry>()
      model.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.isMesh) {
          parts.set(mesh.name, mesh.geometry)
          const m = mesh.material as THREE.Material | THREE.Material[]
          if (Array.isArray(m)) m.forEach((x) => x.dispose())
          else m.dispose()
        }
      })

      const slots = rackSlots.filter((s) => s.kind === kind)
      const setInstances = (name: string, mat: THREE.Material, list: typeof rackSlots) => {
        const geo = parts.get(name)
        if (!geo || list.length === 0) return
        const instanced = new THREE.InstancedMesh(geo, mat, list.length)
        list.forEach((s, i) => {
          machineDummy.position.set(s.x, TOP_Y, s.z)
          machineDummy.rotation.set(0, s.rot, 0)
          machineDummy.scale.set(1, s.scaleY, 1)
          machineDummy.updateMatrix()
          instanced.setMatrixAt(i, machineDummy.matrix)
        })
        machineDummy.rotation.set(0, 0, 0)
        machineDummy.scale.set(1, 1, 1)
        instanced.instanceMatrix.needsUpdate = true
        instanced.castShadow = name !== 'SCREEN'
        instanced.receiveShadow = name !== 'SCREEN'
        gltfRoot.add(instanced)
      }

      setInstances('DARK', darkMat, slots)
      setInstances('BODY', deviceMat, slots)
      setInstances('TOP', topMat, slots)
      setInstances('METAL', railPostMat, slots)
      setInstances('LIGHT', neonMat, slots)
      setInstances('SCREEN', screenNormalMat, slots.filter((s) => !s.warn))
      setInstances('SCREEN', screenWarnMat, slots.filter((s) => s.warn))
    })

    const shadows = new THREE.InstancedMesh(rackShadowGeo, contactShadowMat, rackSlots.length)
    rackSlots.forEach((s, i) => {
      machineDummy.position.set(s.x + 0.12, TOP_Y + 0.012, s.z + 0.16)
      machineDummy.rotation.set(-Math.PI / 2, 0, 0)
      machineDummy.updateMatrix()
      shadows.setMatrixAt(i, machineDummy.matrix)
    })
    machineDummy.rotation.set(0, 0, 0)
    shadows.instanceMatrix.needsUpdate = true
    gltfRoot.add(shadows)

    rackSlots.filter((s) => s.warn).forEach((s) => {
      addWarnHalo(gltfRoot, s.x, s.z, 2.6, 0.48, 2.4)
    })
  }

  park.mountMachines = (models) => {
    if (models.length === 0) return
    buildGltfMachines(models)
    fallbackRoot.visible = false
    gltfRoot.visible = true
  }
  buildFallbackMachines()

  ;[-1, 1].forEach((s) => put(park, laneGeo, pathDotMat, 0, 0.035, s * 3.3))

  const pulseRoot = new THREE.Group()
  pulseRoot.userData.aoIgnore = true
  pulseRoot.position.set(0, 0.04, 0)
  park.add(pulseRoot)
  const pulseCore = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 24, 16),
    new THREE.MeshStandardMaterial({
      color: NEON, emissive: NEON, emissiveIntensity: 2.8, roughness: 0.2, metalness: 0.1,
    }),
  )
  pulseCore.position.y = 1.15
  pulseRoot.add(pulseCore)
  const pulseBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.38, 5.4, 20, 1, true),
    glowMat(0.12),
  )
  pulseBeam.position.y = 2.8
  pulseRoot.add(pulseBeam)
  const pulseRings: THREE.Mesh[] = []
  ;[1.15, 1.85, 2.55].forEach((r, i) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 8, 64), glowMat(0.55 - i * 0.1))
    ring.rotation.x = Math.PI / 2
    ring.position.y = 0.08 + i * 0.04
    pulseRoot.add(ring)
    pulseRings.push(ring)
  })
  const pulseHalo = glowSprite(glowTexture, NEON, 0.55, 3.4)
  pulseHalo.position.y = 1.15
  pulseRoot.add(pulseHalo)
  const pulseLight = new THREE.PointLight(NEON, 2.4, 14, 2)
  pulseLight.position.y = 1.4
  pulseRoot.add(pulseLight)

  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-24, 0.06, 16.0),
    new THREE.Vector3(-12, 0.06, 16.0),
    new THREE.Vector3(0, 0.06, 16.0),
    new THREE.Vector3(12, 0.06, 16.0),
    new THREE.Vector3(24, 0.06, 16.0),
    new THREE.Vector3(28, 0.06, 14.3),
    new THREE.Vector3(24, 0.06, 12.6),
    new THREE.Vector3(12, 0.06, 12.6),
    new THREE.Vector3(0, 0.06, 12.6),
    new THREE.Vector3(-12, 0.06, 12.6),
    new THREE.Vector3(-24, 0.06, 12.6),
    new THREE.Vector3(-28, 0.06, 14.3),
  ], true)
  for (let i = 0; i < 64; i++) {
    const dot = new THREE.Mesh(flowDotGeo, pathDotMat)
    park.add(dot)
    flowDots.push(dot)
  }

  const vanGeo = buildVanGeometry()
  const vanMats: [THREE.BufferGeometry, THREE.Material, boolean][] = [
    [vanGeo.BODY, carMat, true],
    [vanGeo.GLASS, glassMat, false],
    [vanGeo.DARK, wheelMat, true],
    [vanGeo.METAL, railPostMat, false],
    [vanGeo.LIGHT, neonMat, false],
    [vanGeo.TAIL, orangeMat, false],
  ]
  const CAR_SPEED = 0.028
  for (let i = 0; i < 3; i++) {
    const group = new THREE.Group()
    group.scale.setScalar(1.15)
    vanMats.forEach(([geo, mat, shadow]) => {
      const mesh = new THREE.Mesh(geo, mat)
      mesh.castShadow = shadow
      mesh.receiveShadow = shadow
      group.add(mesh)
    })
    park.add(group)

    const trail = glowSprite(glowTexture, C.blue, 0.95, 1.55)
    park.add(trail)
    const head = glowSprite(glowTexture, 0xd8fbff, 0.7, 1)
    head.scale.set(1.1, 0.55, 1)
    park.add(head)
    cars.push({ mesh: group, trail, head, offset: 0.06 + i * 0.13, speed: CAR_SPEED })
  }

  ;[[-21, -20], [21, 20]].forEach(([cx, cz]) => {
    const pivot = new THREE.Group()
    pivot.position.set(cx, 0.045, cz)
    ;[1.6, 3.2, 4.8, 6.4].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.04, r, 80), glowMat(0.16))
      ring.rotation.x = -Math.PI / 2
      pivot.add(ring)
    })
    const fan = new THREE.Mesh(new THREE.CircleGeometry(6.4, 48, 0, Math.PI / 3.2), glowMat(0.05))
    fan.rotation.x = -Math.PI / 2
    pivot.add(fan)
    park.add(pivot)
    radarPivots.push(pivot)
  })

  ;[[20, 0.15, 1.5], [26, 2.1, 1.0]].forEach(([r, a, len]) => {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.04, 100, 1, a, len), glowMat(0.12),
    )
    arc.rotation.x = -Math.PI / 2
    arc.position.set(-6, 0.025, -8)
    park.add(arc)
  })

  const particleCount = 140
  const positions = new Float32Array(particleCount * 3)
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 76
    positions[i * 3 + 1] = Math.random() * 10 + 0.6
    positions[i * 3 + 2] = (Math.random() - 0.5) * 56
  }
  const particleGeo = new THREE.BufferGeometry()
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
    color: NEON, size: 0.12, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  park.add(particles)

  const shaftRoot = new THREE.Group()
  shaftRoot.userData.aoIgnore = true
  park.add(shaftRoot)
  const shafts: THREE.Mesh[] = []
  ;[[-10, -8], [10, -8], [-10, 8], [10, 8], [0, 0]].forEach(([x, z], i) => {
    const shaft = new THREE.Mesh(
      new THREE.PlaneGeometry(i === 4 ? 3.2 : 2.2, i === 4 ? 16 : 12),
      new THREE.MeshBasicMaterial({
        map: shaftTexture, color: i === 4 ? NEON : 0x8fefff, transparent: true,
        opacity: i === 4 ? 0.16 : 0.09, blending: THREE.AdditiveBlending,
        depthWrite: false, side: THREE.DoubleSide,
      }),
    )
    shaft.position.set(x, i === 4 ? 8 : 6.4, z)
    shaftRoot.add(shaft)
    shafts.push(shaft)
  })

  const scanPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(BASE_W - 2, 1.1),
    glowMat(0.16),
  )
  scanPlane.rotation.x = -Math.PI / 2
  scanPlane.position.y = 0.06
  scanPlane.userData.aoIgnore = true
  park.add(scanPlane)

  const holoRoot = new THREE.Group()
  holoRoot.userData.aoIgnore = true
  park.add(holoRoot)

  const holoSpecs = [
    { x: -12.2, y: 12.6, z: -5.2, code: '产线 01 · 装配', metric: '96.8%', label: '综合效率 OEE' },
    { x: 0.2, y: 13.6, z: -8.2, code: '产线 02 · 涂装', metric: '2,753', label: '实时能耗 kWh' },
    { x: 12.4, y: 12.6, z: -5.2, code: '产线 03 · 包装', metric: '98.5%', label: '良品率 · 质量' },
    { x: -15.6, y: 10.8, z: 0.2, code: 'AGV 车队', metric: '24', label: '在线单元' },
    { x: 14.6, y: 11.2, z: 5.6, code: '告警节点', metric: '07', label: '今日事件', warn: true },
  ]
  const holoCards: { sprite: THREE.Sprite; baseY: number; phase: number }[] = []
  const leaderPts: number[] = []
  holoSpecs.forEach((spec, i) => {
    const tex = makeHoloCardTexture(spec.code, spec.metric, spec.label, spec.warn ?? false)
    park.textures.push(tex)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.96, depthWrite: false,
    }))
    sprite.scale.set(5.5, 2.75, 1)
    sprite.position.set(spec.x, spec.y, spec.z)
    holoRoot.add(sprite)
    holoCards.push({ sprite, baseY: spec.y, phase: i * 0.9 })
    const ax = spec.x * 0.62
    const az = spec.z * 0.35
    leaderPts.push(spec.x, spec.y - 1.5, spec.z, spec.x, 5.4, spec.z)
    leaderPts.push(spec.x, 5.4, spec.z, ax, 3.6, az)
    leaderPts.push(ax - 0.6, 3.6, az, ax + 0.6, 3.6, az)
  })
  addSegments(holoRoot, leaderPts, 0.42)

  const linkCurves: THREE.CatmullRomCurve3[] = []
  ;[
    [[-12.2, 10.8, -5.2], [-6, 13.2, -8], [0.2, 13.6, -8.2], [6, 13.2, -8], [12.4, 10.8, -5.2]],
    [[-15.6, 9.2, 0.2], [-8, 11.4, 1], [0, 12.2, -2], [8, 11.4, 2], [14.6, 9.6, 5.6]],
  ].forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    )
    linkCurves.push(curve)
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(48))
    holoRoot.add(new THREE.Line(geo, lineMat(0.28, idx === 0 ? NEON : C.blue)))
  })
  const linkDotCount = 20
  const linkDotPos = new Float32Array(linkDotCount * 3)
  const linkDotAttr = new THREE.BufferAttribute(linkDotPos, 3)
  const linkDotGeo = new THREE.BufferGeometry()
  linkDotGeo.setAttribute('position', linkDotAttr)
  holoRoot.add(new THREE.Points(linkDotGeo, new THREE.PointsMaterial({
    color: NEON, size: 0.22, transparent: true, opacity: 0.9,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })))

  const scanGroups: THREE.Group[] = []
  ;[[-11, 18.5], [12, 20]].forEach(([cx, cz]) => {
    const pivot = new THREE.Group()
    pivot.position.set(cx, 0.03, cz)
    ;[1.8, 3.5, 5.2].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.03, r, 72), glowMat(0.22))
      ring.rotation.x = -Math.PI / 2
      pivot.add(ring)
    })
    const ticks: number[] = []
    for (let a = 0; a < 24; a++) {
      const ang = (a / 24) * Math.PI * 2
      const r1 = a % 6 === 0 ? 6.0 : 5.6
      ticks.push(
        Math.cos(ang) * 5.2, 0, Math.sin(ang) * 5.2,
        Math.cos(ang) * r1, 0, Math.sin(ang) * r1,
      )
    }
    addSegments(pivot, ticks, 0.42)
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.12), glowMat(0.36))
    sweep.rotation.x = -Math.PI / 2
    sweep.position.set(2.6, 0.01, 0)
    pivot.add(sweep)
    holoRoot.add(pivot)
    scanGroups.push(pivot)
  })

  const beaconGeo = new THREE.BoxGeometry(0.08, 1, 0.08)
  const beaconSlots: [number, number][] = [
    [-20, -15], [20, -15], [-20, 15], [20, 15],
    [-8, 17.5], [8, 17.5], [-14, 19], [14, 19],
  ]
  const beacons = new THREE.InstancedMesh(beaconGeo, glowMat(0.5), beaconSlots.length)
  const beaconDummy = new THREE.Object3D()
  beaconSlots.forEach(([x, z], i) => {
    const h = 2.4 + (i % 3) * 0.9
    beaconDummy.position.set(x, h / 2, z)
    beaconDummy.scale.set(1, h, 1)
    beaconDummy.updateMatrix()
    beacons.setMatrixAt(i, beaconDummy.matrix)
  })
  beacons.instanceMatrix.needsUpdate = true
  holoRoot.add(beacons)

  const rulerPts: number[] = []
  ;[-19, 19].forEach((z) => {
    for (let i = -8; i <= 8; i++) {
      const x = i * 2.5
      const len = i % 4 === 0 ? 1.1 : 0.55
      rulerPts.push(x, 0.02, z, x, 0.02, z + Math.sign(z) * len)
    }
  })
  rulerPts.push(-21, 0.02, -19, 21, 0.02, -19, -21, 0.02, 19, 21, 0.02, 19)
  addSegments(holoRoot, rulerPts, 0.22)

  let time = 0
  let screenTick = 0
  park.update = (delta: number) => {
    time += delta
    screenTick += delta
    if (screenTick > 0.05) {
      screenTick = 0
      drawScreen(screenNormal, time)
      drawScreen(screenWarn, time)
    }

    screenWarnMat.emissiveIntensity = 1.8 + (Math.sin(time * 3.2) * 0.5 + 0.5) * 1.8
    railGlowMat.emissiveIntensity = 0.92 + Math.sin(time * 1.4) * 0.18
    neonMat.emissiveIntensity = 1.85 + Math.sin(time * 1.1) * 0.18
    floorPulse.uniforms.uTime.value = time

    flowDots.forEach((dot, i) => {
      path.getPointAt((i / flowDots.length + time * 0.06) % 1, dot.position)
    })

    cars.forEach((car) => {
      const u = (car.offset + time * car.speed) % 1
      path.getPointAt(u, car.mesh.position)
      const tan = path.getTangentAt(u)
      car.mesh.rotation.y = Math.atan2(tan.z, -tan.x)
      path.getPointAt((u - 0.014 + 1) % 1, car.trail.position)
      car.trail.position.y = 0.34
      path.getPointAt((u + 0.012) % 1, car.head.position)
      car.head.position.y = 0.42
    })

    radarPivots.forEach((pivot, i) => {
      pivot.rotation.y += delta * (0.72 + i * 0.16)
    })

    pulseRoot.rotation.y += delta * 0.55
    pulseRings.forEach((ring, i) => {
      const s = 1 + Math.sin(time * 1.6 + i) * 0.06
      ring.scale.set(s, s, s)
      ring.rotation.z += delta * (0.4 + i * 0.15)
    })
    const beat = 0.85 + Math.sin(time * 2.2) * 0.15
    pulseCore.scale.setScalar(beat)
    pulseHalo.scale.setScalar(3.1 + beat * 0.6)
    pulseLight.intensity = 2.1 + Math.sin(time * 2.2) * 0.7
    pulseBeam.scale.y = 0.92 + Math.sin(time * 1.4) * 0.08

    scanPlane.position.z = Math.sin(time * 0.35) * 15.5
    shafts.forEach((shaft, i) => {
      shaft.rotation.y = time * (0.12 + i * 0.03)
      const mat = shaft.material as THREE.MeshBasicMaterial
      mat.opacity = (i === 4 ? 0.14 : 0.08) + Math.sin(time * 0.8 + i) * 0.03
    })

    holoCards.forEach((c) => {
      c.sprite.position.y = c.baseY + Math.sin(time * 0.7 + c.phase) * 0.32
      ;(c.sprite.material as THREE.SpriteMaterial).opacity =
        0.9 + Math.sin(time * 0.9 + c.phase) * 0.07
    })
    for (let i = 0; i < linkDotCount; i++) {
      const u = (i / linkDotCount + time * 0.055) % 1
      const p = linkCurves[i % linkCurves.length].getPointAt(u)
      linkDotPos[i * 3] = p.x
      linkDotPos[i * 3 + 1] = p.y
      linkDotPos[i * 3 + 2] = p.z
    }
    linkDotAttr.needsUpdate = true
    scanGroups.forEach((p, i) => {
      p.rotation.y += delta * (i === 0 ? 0.32 : -0.24)
    })

    particles.rotation.y = time * 0.01
    particles.position.y = Math.sin(time * 0.35) * 0.4
  }

  // 全息数据牌整组对外暴露，供「顶部数据」开关显隐
  holoLayer = holoRoot

  return park
}

function onPointerMove(event: PointerEvent) {
  const rect = stage.value?.getBoundingClientRect()
  if (!rect) return
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)
}

function onVisibilityChange() {
  if (document.hidden) {
    cancelAnimationFrame(frameId)
  } else if (renderer) {
    clock?.getDelta()
    animate()
  }
}

function animate() {
  frameId = requestAnimationFrame(animate)
  const delta = Math.min(clock?.getDelta() ?? 0.016, 0.05)
  elapsed += delta

  if (!reduceMotion) park?.update(delta)

  if (camera) {
    intro = Math.min(1, intro + delta * (reduceMotion ? 4 : 0.55))
    const ease = 1 - (1 - intro) ** 3
    const fit = camFit * (1.22 - ease * 0.22)
    const base = props.view === 'low' ? CAM_LOW : CAM_BASE
    let bx = base.x
    let bz = base.z
    if (props.view === 'orbit' && !reduceMotion) {
      // 自动环绕：沿基准机位的水平半径匀速绕场
      const radius = Math.hypot(base.x, base.z)
      const angle = Math.atan2(base.x, base.z) + elapsed * 0.12
      bx = Math.sin(angle) * radius
      bz = Math.cos(angle) * radius
    } else if (!reduceMotion) {
      bx += Math.sin(elapsed * 0.07) * 2.6
      bz += Math.cos(elapsed * 0.07 * 0.85) * 1.8
    }
    const targetX = bx * fit - pointer.x * 2.6
    const targetY = base.y * fit + pointer.y * 2.0
    const targetZ = bz * fit
    camera.position.x += (targetX - camera.position.x) * 0.04
    camera.position.y += (targetY - camera.position.y) * 0.04
    camera.position.z += (targetZ - camera.position.z) * 0.04
    camera.lookAt(CAM_TARGET)
  }

  if (bloomPass) {
    bloomPass.strength = 0.46 + Math.sin(elapsed * 0.7) * 0.04
  }

  if (composer) composer.render()
  else if (renderer && scene && camera) renderer.render(scene, camera)

  if (!ready.value && intro > 0.18) ready.value = true
}

function resize() {
  if (!container.value || !renderer || !camera) return
  const { clientWidth, clientHeight } = container.value
  if (!clientWidth || !clientHeight) return
  const aspect = clientWidth / clientHeight
  camFit = Math.min(1.6, Math.max(1, 1.08 / aspect))
  camera.aspect = aspect
  camera.updateProjectionMatrix()
  renderer.setSize(clientWidth, clientHeight, false)
  composer?.setSize(clientWidth, clientHeight)
}

function disposePark(target: ParkGroup) {
  const geos = new Set<THREE.BufferGeometry>()
  const mats = new Set<THREE.Material>()
  target.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) geos.add(mesh.geometry)
    const m = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(m)) m.forEach((x) => mats.add(x))
    else if (m) mats.add(m)
  })
  geos.forEach((g) => g.dispose())
  mats.forEach((m) => m.dispose())
  target.textures.forEach((t) => t.dispose())
}

function loadArtAssets() {
  const texLoader = new THREE.TextureLoader()
  const slots = ['DARK', 'BODY', 'TOP', 'METAL']

  Promise.all(slots.map(async (slot) => {
    const [normal, orm] = await Promise.all([
      texLoader.loadAsync(`/textures/machines/${slot}_normal.png`),
      texLoader.loadAsync(`/textures/machines/${slot}_orm.png`),
    ])
    return { slot, normal, orm }
  })).then((list) => {
    if (!park) {
      list.forEach((x) => { x.normal.dispose(); x.orm.dispose() })
      return
    }
    const mats = park.pbrMaterials
    list.forEach(({ slot, normal, orm }) => {
      ;[normal, orm].forEach((t) => {
        t.wrapS = t.wrapT = THREE.RepeatWrapping
        t.repeat.set(2, 2)
        t.colorSpace = THREE.NoColorSpace
        t.anisotropy = 4
        pbrTextures.push(t)
      })
      const mat = mats[slot]
      if (!mat) return
      mat.normalMap = normal
      mat.normalScale.set(0.32, 0.32)
      mat.roughnessMap = orm
      mat.metalnessMap = orm
      mat.roughness = 1
      mat.metalness = 1
      mat.needsUpdate = true
    })
  }).catch(() => {
    console.warn('[ThreeScene] PBR 贴图加载失败，保留纯色材质')
  })

  new RGBELoader().loadAsync('/env/studio_env.hdr').then((hdr) => {
    if (!renderer || !scene || !pmrem) { hdr.dispose(); return }
    const next = pmrem.fromEquirectangular(hdr).texture
    hdr.dispose()
    envMap?.dispose()
    envMap = next
    scene.environment = envMap
  }).catch(() => {
    console.warn('[ThreeScene] HDRI 加载失败，保留 RoomEnvironment')
  })
}

function dispose() {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  document.removeEventListener('visibilitychange', onVisibilityChange)

  if (park) {
    disposePark(park)
    scene?.remove(park)
    park = null
    holoLayer = null
  }
  gtaoPass?.dispose()
  composer?.dispose()
  envMap?.dispose()
  pbrTextures.forEach((t) => t.dispose())
  pbrTextures = []
  pmrem?.dispose()
  renderer?.dispose()
  if (renderer?.domElement.parentNode) {
    renderer.domElement.parentNode.removeChild(renderer.domElement)
  }
  renderer = null
  scene = null
  camera = null
  composer = null
  gtaoPass = null
  bloomPass = null
  envMap = null
  pmrem = null
}

onMounted(() => {
  if (!container.value) return

  clock = new THREE.Clock()
  intro = 0
  elapsed = 0
  ready.value = false

  scene = new THREE.Scene()
  scene.background = new THREE.Color(C.bg)
  scene.fog = new THREE.FogExp2(C.bg, 0.014)

  camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.1, 2000)
  camera.position.copy(CAM_BASE).multiplyScalar(1.22)
  camera.lookAt(CAM_TARGET)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(C.bg, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.04
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.className = 'three-canvas'
  container.value.appendChild(renderer.domElement)

  pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  envMap = pmrem.fromScene(room, 0.04).texture
  room.dispose()
  scene.environment = envMap
  scene.environmentIntensity = 0.52

  park = createPark()
  scene.add(park)
  if (holoLayer) holoLayer.visible = props.showTopData

  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  gtaoPass = new GTAOPass(
    scene, camera,
    Math.max(container.value.clientWidth, 1), Math.max(container.value.clientHeight, 1),
  )
  gtaoPass.output = GTAOPass.OUTPUT.Default
  gtaoPass.blendIntensity = 0.26

  const aoScene: THREE.Scene = scene
  const baseOverrideVisibility = GTAOPass.prototype.overrideVisibility
  gtaoPass.overrideVisibility = () => {
    baseOverrideVisibility.call(gtaoPass)
    aoScene.traverse((obj) => {
      if ((obj as THREE.Sprite).isSprite || obj.userData.aoIgnore) obj.visible = false
    })
  }
  gtaoPass.updateGtaoMaterial({
    radius: 0.55, distanceExponent: 1.4, thickness: 1.2,
    distanceFallOff: 1, scale: 1, samples: 8, screenSpaceRadius: false,
  })
  gtaoPass.updatePdMaterial({
    lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, samples: 8, rings: 2,
  })
  composer.addPass(gtaoPass)
  bloomPass = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.46, 0.36, 1.02)
  composer.addPass(bloomPass)
  composer.addPass(new OutputPass())

  const loader = new GLTFLoader()
  Promise.all(
    ['machine-a.glb', 'machine-b.glb', 'machine-c.glb'].map((f) => loader.loadAsync(`/models/${f}`)),
  ).then((gltfs) => {
    if (!renderer || !park) return
    park.mountMachines(gltfs.map((g) => g.scene))
  }).catch(() => {
    console.warn('[ThreeScene] 机台 GLB 加载失败，使用程序化回退模型')
  })

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)
  document.addEventListener('visibilitychange', onVisibilityChange)

  resize()
  animate()
  loadArtAssets()
})

watch(() => props.showTopData, (visible) => {
  if (holoLayer) holoLayer.visible = visible
})

onBeforeUnmount(dispose)
</script>

<style scoped lang="scss">
.three-stage {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: crosshair;
  background: #041018;
}

.three-host {
  position: absolute;
  inset: 0;

  :deep(.three-canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }
}

.fx {
  position: absolute;
  inset: 0;
  pointer-events: none;
  z-index: 2;
}

.fx-vignette {
  position: absolute;
  inset: 0;
  background:
    radial-gradient(ellipse 72% 64% at 50% 46%, transparent 42%, rgba(2, 8, 14, 0.55) 100%),
    linear-gradient(180deg, rgba(4, 16, 24, 0.28), transparent 18%, transparent 78%, rgba(3, 10, 16, 0.42));
}

.fx-horizon {
  position: absolute;
  left: 8%;
  right: 8%;
  bottom: 10%;
  height: 28%;
  background: radial-gradient(ellipse 70% 80% at 50% 100%, rgba(44, 227, 255, 0.06), transparent 70%);
}

.fx-scan {
  position: absolute;
  left: 0;
  right: 0;
  height: 18%;
  background: linear-gradient(
    180deg,
    transparent,
    rgba(44, 227, 255, 0.04) 46%,
    rgba(180, 250, 255, 0.09) 50%,
    rgba(44, 227, 255, 0.04) 54%,
    transparent
  );
  animation: stage-scan 6.4s linear infinite;
  mix-blend-mode: screen;
}

.fx-grain {
  position: absolute;
  inset: 0;
  opacity: 0.08;
  background-image: repeating-linear-gradient(
    0deg,
    rgba(255, 255, 255, 0.05) 0,
    rgba(255, 255, 255, 0.05) 1px,
    transparent 1px,
    transparent 3px
  );
}

.fx-corner {
  position: absolute;
  width: 22px;
  height: 22px;
  border: 0 solid rgba(44, 227, 255, 0.85);
  filter: drop-shadow(0 0 6px rgba(44, 227, 255, 0.55));

  &.tl { top: 10px; left: 10px; border-top-width: 2px; border-left-width: 2px; }
  &.tr { top: 10px; right: 10px; border-top-width: 2px; border-right-width: 2px; }
  &.bl { bottom: 10px; left: 10px; border-bottom-width: 2px; border-left-width: 2px; }
  &.br { bottom: 10px; right: 10px; border-bottom-width: 2px; border-right-width: 2px; }
}

.fx-pulse {
  position: absolute;
  left: 50%;
  top: 54%;
  width: 120px;
  height: 120px;
  margin: -60px 0 0 -60px;
  border-radius: 50%;
  border: 1px solid rgba(44, 227, 255, 0.18);
  box-shadow: 0 0 24px rgba(44, 227, 255, 0.08) inset;
  animation: stage-pulse 3.2s ease-out infinite;
}

.boot {
  position: absolute;
  inset: 0;
  z-index: 3;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  background: radial-gradient(ellipse 50% 40% at 50% 48%, rgba(8, 32, 46, 0.72), rgba(3, 10, 16, 0.92));
  pointer-events: none;
}

.boot-ring,
.boot-core {
  position: absolute;
  border-radius: 50%;
}

.boot-ring {
  width: 86px;
  height: 86px;
  border: 1px solid rgba(44, 227, 255, 0.25);
  border-top-color: #2ce3ff;
  animation: boot-spin 1.1s linear infinite;
}

.boot-core {
  width: 10px;
  height: 10px;
  background: #2ce3ff;
  box-shadow: 0 0 16px #2ce3ff;
  animation: boot-breathe 1.4s ease-in-out infinite;
}

.boot-title {
  margin: 72px 0 0;
  color: #d9ecff;
  font-size: 13px;
  letter-spacing: 4px;
}

.boot-sub {
  margin: 8px 0 0;
  color: #7fa3c4;
  font-size: 10px;
  letter-spacing: 2px;
}

.boot-enter-active,
.boot-leave-active {
  transition: opacity 0.55s ease;
}
.boot-enter-from,
.boot-leave-to {
  opacity: 0;
}

@keyframes stage-scan {
  from { transform: translateY(-30%); }
  to { transform: translateY(520%); }
}

@keyframes stage-pulse {
  0% { transform: scale(0.72); opacity: 0.55; }
  100% { transform: scale(1.55); opacity: 0; }
}

@keyframes boot-spin {
  to { transform: rotate(360deg); }
}

@keyframes boot-breathe {
  0%, 100% { transform: scale(1); opacity: 1; }
  50% { transform: scale(0.7); opacity: 0.45; }
}

@media (prefers-reduced-motion: reduce) {
  .fx-scan,
  .fx-pulse,
  .boot-ring,
  .boot-core {
    animation: none;
  }
}
</style>
