<template>
  <div ref="container" class="three-stage" aria-label="三维园区数字孪生场景" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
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

const container = ref<HTMLDivElement | null>(null)

/** 固定调色板：暗地面 + 亮银金属主体 + 高亮发光点的强对比 PBR 渲染 */
const C = {
  bg: 0x06131c,
  grid: 0x123642,
  deckSide: 0x0a1721,
  neon: 0x00f0ff,
  orange: 0xff8a00,
  car: 0xe8f0f4,
} as const

/** 场景根组：把运行时需要交接的资源/动画入口直接挂在类型上，避免用 userData 传值 */
type ParkGroup = THREE.Group & {
  update: (delta: number) => void
  mountMachines: (models: THREE.Group[]) => void
  textures: THREE.Texture[]
  pbrMaterials: Record<string, THREE.MeshStandardMaterial>
}

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let park: ParkGroup | null = null
let resizeObserver: ResizeObserver | null = null
let frameId = 0
let clock: THREE.Clock | null = null
let composer: EffectComposer | null = null
let gtaoPass: GTAOPass | null = null
let pmrem: THREE.PMREMGenerator | null = null
let envMap: THREE.Texture | null = null
let pbrTextures: THREE.Texture[] = []

const pointer = new THREE.Vector2(0, 0)
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** 低俯角透视：空间感来自透视收敛；中央舞台偏竖长，resize 时按 aspect 拉远机位 */
const CAM_BASE = new THREE.Vector3(-30, 25, 46)
const CAM_TARGET = new THREE.Vector3(0, 1.2, 0)
const CAM_FOV = 36
let camFit = 1

/** 平台与机台尺寸：机台放大到能在当前视野下看清部件 */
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

/**
 * 机台屏幕纹理：程序化生成监控画面（网格 + 波形 + 柱状图）。
 * 用 emissiveMap 调制，亮部才能越过 Bloom 阈值形成辉光，暗部保持暗。
 */
function makeScreenTexture(warn: boolean): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 160
  cv.height = 120
  const g = cv.getContext('2d')!
  const accent = warn ? '#ffae4d' : '#69f0ff'
  g.fillStyle = warn ? '#6b3205' : '#075b78'
  g.fillRect(0, 0, 160, 120)
  g.strokeStyle = warn ? 'rgba(255,190,100,0.28)' : 'rgba(150,245,255,0.26)'
  g.lineWidth = 1
  for (let x = 10; x < 160; x += 20) {
    g.beginPath(); g.moveTo(x, 8); g.lineTo(x, 112); g.stroke()
  }
  for (let y = 10; y < 120; y += 20) {
    g.beginPath(); g.moveTo(8, y); g.lineTo(152, y); g.stroke()
  }
  g.fillStyle = accent
  g.globalAlpha = 0.9
  g.fillRect(10, 10, 46, 4)
  g.fillRect(10, 18, 26, 2)
  g.globalAlpha = 1
  g.strokeStyle = accent
  g.lineWidth = 2.4
  g.beginPath()
  for (let i = 0; i <= 70; i++) {
    const x = 10 + i * 2
    const y = 68 - Math.sin(i * 0.3) * 12 - Math.sin(i * 0.09) * 6
    if (i === 0) g.moveTo(x, y)
    else g.lineTo(x, y)
  }
  g.stroke()
  for (let i = 0; i < 8; i++) {
    const h = 10 + ((i * 17) % 26)
    g.globalAlpha = 0.55 + (i % 3) * 0.14
    g.fillStyle = accent
    g.fillRect(12 + i * 18, 108 - h, 11, h)
  }
  g.globalAlpha = 1
  g.strokeStyle = accent
  g.globalAlpha = 0.65
  g.lineWidth = 2
  g.strokeRect(3, 3, 154, 114)
  g.globalAlpha = 1
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

/** 通用径向光晕纹理：用于车灯拖尾与告警机台暖光扩散 */
function makeGlowTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 64
  const ctx = cv.getContext('2d')!
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,0.6)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(cv)
}

/** 柏油地面纹理：细颗粒噪声 + 轻微压痕，避免纯色平面在 PBR 下像一块塑料 */
function makeAsphaltTexture(): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 256
  const g = cv.getContext('2d')!
  g.fillStyle = '#0d1a23'
  g.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2600; i++) {
    const v = 18 + Math.floor(Math.random() * 30)
    g.fillStyle = `rgba(${v},${v + 22},${v + 30},${0.12 + Math.random() * 0.3})`
    g.fillRect(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 2, 1 + Math.random() * 2)
  }
  g.strokeStyle = 'rgba(90,150,180,0.055)'
  g.lineWidth = 1
  for (let y = 8; y < 256; y += 22) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke()
  }
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(6, 2)
  tex.anisotropy = 4
  return tex
}

/**
 * 悬浮全息数据牌纹理：暗底 + 四角加粗角标 + ASCII 指标 + 迷你柱状图。
 * 用 ASCII 而非中文，避免无头/跨平台字体缺字导致方块乱码。
 */
function makeHoloCardTexture(
  code: string, metric: string, label: string, warn = false,
): THREE.CanvasTexture {
  const cv = document.createElement('canvas')
  cv.width = 320
  cv.height = 160
  const g = cv.getContext('2d')!
  const accent = warn ? '#ffae4d' : '#69f0ff'
  g.fillStyle = 'rgba(5,18,28,0.93)'
  g.fillRect(0, 0, 320, 160)
  g.strokeStyle = warn ? 'rgba(255,174,77,0.45)' : 'rgba(105,240,255,0.4)'
  g.lineWidth = 1
  g.strokeRect(6, 6, 308, 148)
  g.strokeStyle = accent
  g.lineWidth = 3
  ;[
    [6, 6, 34, 6], [6, 6, 6, 30], [314, 6, 286, 6], [314, 6, 314, 30],
    [6, 154, 34, 154], [6, 154, 6, 130], [314, 154, 286, 154], [314, 154, 314, 130],
  ].forEach(([x, y, x2, y2]) => {
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke()
  })
  g.fillStyle = accent
  g.font = 'bold 15px monospace'
  g.globalAlpha = 0.9
  g.fillText(code, 20, 34)
  g.globalAlpha = 0.28
  g.fillRect(20, 44, 280, 1)
  g.globalAlpha = 1
  g.font = 'bold 40px monospace'
  g.fillText(metric, 20, 92)
  g.globalAlpha = 0.55
  g.font = '12px monospace'
  g.fillText(label, 20, 114)
  for (let i = 0; i < 9; i++) {
    const h = 12 + ((i * 23 + code.length * 7) % 34)
    g.globalAlpha = 0.3 + (i % 3) * 0.2
    g.fillRect(196 + i * 12, 100 - h, 8, h)
  }
  g.globalAlpha = 0.75
  g.fillRect(20, 132, warn ? 110 : 220, 3)
  g.globalAlpha = 0.5
  g.font = '11px monospace'
  g.fillText(warn ? 'ALERT · CHECK' : 'RUNNING · SYNCED', 20, 148)
  g.globalAlpha = 1
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

type VanPart = { geo: THREE.BufferGeometry; pos: [number, number, number] }

/** 把一批部件几何按位置烘焙后合并；临时几何用完即释放，避免 HMR 泄漏 */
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

/**
 * 精细厢式物流车几何（车头朝局部 -X，车身沿 X、车宽沿 Z）。
 * 一体化底盘/驾驶室/引擎盖/货厢/导流罩、前挡风与侧窗、轮毂轮眉、前后保险杠、
 * 车门分缝、前大灯/尾灯/侧向发光条/车顶状态灯，按 6 种材质各合并成一个几何。
 * 三辆车共享这 6 个几何与 6 个材质，整车细节更多但每辆只需 6 次 draw call。
 */
function buildVanGeometry() {
  const box = (w: number, h: number, d: number, x: number, y: number, z: number): VanPart => ({
    geo: new THREE.BoxGeometry(w, h, d), pos: [x, y, z],
  })
  const wheel = (r: number, h: number, x: number, z: number): VanPart => {
    const geo = new THREE.CylinderGeometry(r, r, h, 10)
    geo.rotateX(Math.PI / 2) // 轮轴沿 Z（车宽方向）
    return { geo, pos: [x, 0.2, z] }
  }
  const wheels: [number, number][] = [[-1.02, -0.52], [-1.02, 0.52], [0.72, -0.52], [0.72, 0.52]]

  return {
    BODY: mergeVanParts([
      box(2.6, 0.36, 1.0, 0, 0.34, 0),          // 一体化底盘
      box(0.82, 0.62, 0.94, -0.88, 0.76, 0),    // 驾驶室
      box(0.46, 0.3, 0.9, -1.36, 0.6, 0),       // 引擎盖/车头
      box(1.46, 0.8, 0.96, 0.46, 0.88, 0),      // 货厢
      box(0.66, 0.15, 0.86, -0.94, 1.12, 0),    // 车顶导流罩
      box(1.5, 0.07, 1.0, 0.46, 1.31, 0),       // 货厢顶沿
    ]),
    GLASS: mergeVanParts([
      box(0.04, 0.34, 0.74, -1.3, 0.86, 0),     // 前挡风
      box(0.5, 0.26, 0.02, -0.9, 0.86, -0.48),  // 左侧窗
      box(0.5, 0.26, 0.02, -0.9, 0.86, 0.48),   // 右侧窗
    ]),
    DARK: mergeVanParts([
      ...wheels.map(([x, z]) => wheel(0.2, 0.12, x, z)),
      ...wheels.map(([x, z]) => box(0.46, 0.06, 0.16, x, 0.42, z)), // 轮眉
      box(0.12, 0.18, 1.02, -1.61, 0.32, 0),    // 前保险杠
      box(0.12, 0.18, 1.02, 1.22, 0.32, 0),     // 后保险杠
      box(0.02, 0.5, 0.01, -0.46, 0.76, -0.48), // 车门缝
      box(0.02, 0.5, 0.01, -0.46, 0.76, 0.48),
    ]),
    METAL: mergeVanParts(wheels.map(([x, z]) => wheel(0.09, 0.13, x, z))), // 轮毂
    LIGHT: mergeVanParts([
      box(0.06, 0.12, 0.16, -1.62, 0.5, -0.32), // 前大灯
      box(0.06, 0.12, 0.16, -1.62, 0.5, 0.32),
      box(1.16, 0.045, 0.02, 0.46, 0.66, -0.49),// 侧向发光条
      box(1.16, 0.045, 0.02, 0.46, 0.66, 0.49),
      box(0.18, 0.08, 0.18, -0.94, 1.23, 0),    // 车顶状态灯
    ]),
    TAIL: mergeVanParts([
      box(0.06, 0.1, 0.14, 1.24, 0.62, -0.32),  // 尾灯
      box(0.06, 0.1, 0.14, 1.24, 0.62, 0.32),
    ]),
  }
}

function createPark(): ParkGroup {
  const park = new THREE.Group() as ParkGroup
  const NEON = C.neon
  const ORANGE = C.orange
  const neon = (intensity: number, roughness: number) => new THREE.MeshStandardMaterial({
    color: NEON, emissive: NEON, emissiveIntensity: intensity, metalness: 0.2, roughness,
  })
  const screenMaterial = (map: THREE.Texture, intensity: number) => new THREE.MeshStandardMaterial({
    color: 0x000000, emissive: 0xffffff, emissiveMap: map,
    emissiveIntensity: intensity, roughness: 0.4, metalness: 0,
  })

  /** 装饰层工厂：按「颜色+透明度」缓存加色材质，线段几何一次成型，避免逐环逐线重复样板 */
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

  // ---- 光照：弱环境光 + 强主光 + 冷补光，制造明确的顶面/侧面明暗差 ----
  park.add(new THREE.AmbientLight(0xffffff, 0.45))
  const key = new THREE.DirectionalLight(0xffffff, 1.75)
  key.position.set(16, 30, 12)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  key.shadow.camera.near = 1
  key.shadow.camera.far = 100
  key.shadow.camera.left = -26
  key.shadow.camera.right = 26
  key.shadow.camera.top = 26
  key.shadow.camera.bottom = -26
  key.shadow.bias = -0.0006
  key.shadow.normalBias = 0.015
  park.add(key)
  const fill = new THREE.DirectionalLight(0x4a86a8, 0.45)
  fill.position.set(-18, 14, -12)
  park.add(fill)
  const rim = new THREE.DirectionalLight(NEON, 0.3)
  rim.position.set(-12, 8, 16)
  park.add(rim)

  // ---- 地面：暗网格 + 中央道路 ----
  const grid = new THREE.GridHelper(90, 60, C.grid, C.grid)
  grid.position.y = -0.02
  grid.material.transparent = true
  ;(grid.material as THREE.Material).opacity = 0.55
  park.add(grid)
  const asphaltTex = makeAsphaltTexture()
  const road = new THREE.Mesh(
    new THREE.PlaneGeometry(DECK_W + 12, ROAD_W),
    new THREE.MeshStandardMaterial({
      color: 0x9fb6c4, map: asphaltTex, metalness: 0.22, roughness: 0.78,
    }),
  )
  road.rotation.x = -Math.PI / 2
  road.position.y = 0.012
  road.receiveShadow = true
  park.add(road)

  // ---- 材质与动画状态：提前声明，供基座/护栏/机台/装饰各段共用 ----
  const sideMat = new THREE.MeshStandardMaterial({ color: C.deckSide, metalness: 0.35, roughness: 0.72 })
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x233846, metalness: 0.55, roughness: 0.55 })
  // 机身刻意保持亮银灰：参考图是「亮金属主体 + 暗地面」，而非全线框发光
  const deviceMat = new THREE.MeshStandardMaterial({ color: 0x6d8494, metalness: 0.55, roughness: 0.42 })
  const topMat = new THREE.MeshStandardMaterial({ color: 0x8fa9b8, metalness: 0.68, roughness: 0.32 })
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x182c39, metalness: 0.35, roughness: 0.68 })
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x476779, metalness: 0.6, roughness: 0.42 })
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0xa8c0cc, metalness: 0.75, roughness: 0.3 })
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1c3a4d, metalness: 0.6, roughness: 0.2 })
  const carMat = new THREE.MeshStandardMaterial({ color: C.car, metalness: 0.3, roughness: 0.35 })
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x0a131b, roughness: 0.8 })

  // 发光材质：强度拉高，配合 Bloom 阈值只让发光体产生辉光
  const neonMat = neon(1.9, 0.3)
  const neonDimMat = neon(0.85, 0.4)
  const railGlowMat = neon(0.95, 0.4)
  const orangeMat = new THREE.MeshStandardMaterial({
    color: ORANGE, emissive: ORANGE, emissiveIntensity: 1.9,
  })
  const pathDotMat = new THREE.MeshStandardMaterial({
    color: 0x2aa8ff, emissive: 0x2aa8ff, emissiveIntensity: 1.9,
  })

  const screenTexNormal = makeScreenTexture(false)
  const screenTexWarn = makeScreenTexture(true)
  const glowTexture = makeGlowTexture()
  const screenNormalMat = screenMaterial(screenTexNormal, 2.8)
  // 告警屏材质由 fallback 与 GLTF 版共用，闪烁只需改一次
  const screenWarnMat = screenMaterial(screenTexWarn, 3.2)

  const radarPivots: THREE.Group[] = []
  const flowDots: THREE.Mesh[] = []
  const cars: { mesh: THREE.Group; trail: THREE.Sprite; offset: number; speed: number }[] = []
  park.textures = [screenTexNormal, screenTexWarn, glowTexture, asphaltTex]
  park.pbrMaterials = { DARK: darkMat, BODY: deviceMat, TOP: topMat, METAL: railPostMat }

  // ---- 园区基座：把横向双平台扩成方形园区，填满竖向舞台并提供前后景纵深 ----
  const BASE_W = 44
  const BASE_D = 34
  const base = new THREE.Mesh(
    new THREE.BoxGeometry(BASE_W, 0.42, BASE_D),
    new THREE.MeshStandardMaterial({ color: 0x142531, metalness: 0.35, roughness: 0.82 }),
  )
  base.position.y = -0.24
  base.receiveShadow = true
  park.add(base)
  const baseEdgeLong = new THREE.BoxGeometry(BASE_W, 0.05, 0.07)
  const baseEdgeShort = new THREE.BoxGeometry(0.07, 0.05, BASE_D)
  const baseCornerLong = new THREE.BoxGeometry(1.6, 0.09, 0.11)
  const baseCornerShort = new THREE.BoxGeometry(0.11, 0.09, 1.6)
  ;[-1, 1].forEach((s) => {
    const eL = new THREE.Mesh(baseEdgeLong, neonDimMat)
    eL.position.set(0, -0.015, s * (BASE_D / 2 - 0.06))
    park.add(eL)
    const eS = new THREE.Mesh(baseEdgeShort, neonDimMat)
    eS.position.set(s * (BASE_W / 2 - 0.06), -0.015, 0)
    park.add(eS)
    ;[-1, 1].forEach((sx) => {
      const cL = new THREE.Mesh(baseCornerLong, neonMat)
      cL.position.set(sx * (BASE_W / 2 - 0.85), 0.01, s * (BASE_D / 2 - 0.06))
      park.add(cL)
      const cS = new THREE.Mesh(baseCornerShort, neonMat)
      cS.position.set(sx * (BASE_W / 2 - 0.06), 0.01, s * (BASE_D / 2 - 0.85))
      park.add(cS)
    })
  })

  // ---- 基座前后矮护栏 + 灯柱：实例化，制造参考图的近景/远景层次 ----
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
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(BASE_W - 2.6, 0.045, 0.045), neonDimMat,
      )
      bar.position.set(0, h, s * (BASE_D / 2 - 0.5))
      park.add(bar)
    })
  })
  fencePosts.instanceMatrix.needsUpdate = true
  fenceLamps.instanceMatrix.needsUpdate = true
  park.add(fencePosts, fenceLamps)

  // 灯柱细杆（与顶端灯对应）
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

  // ---- 机台装配：GLTF 精细模型（首选） + 程序化几何（加载失败回退） ----
  const fallbackRoot = new THREE.Group()
  const gltfRoot = new THREE.Group()
  gltfRoot.visible = false
  park.add(fallbackRoot, gltfRoot)
  const rackSlots: {
    x: number; z: number; warn: boolean; scaleY: number; kind: number; rot: number
  }[] = []

  // ---- 共享几何体 ----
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
    color: 0x000000, transparent: true, opacity: 0.34, depthWrite: false,
  })

  const flowDotGeo = new THREE.BoxGeometry(0.6, 0.06, 0.22)

  // ---- 台面网格 / 侧壁竖缝：用 LineSegments 一次绘制，避免大量 draw call ----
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
  const deckGrid = new THREE.LineSegments(gridLineGeo, new THREE.LineBasicMaterial({
    color: C.grid, transparent: true, opacity: 0.5,
  }))
  park.add(deckGrid)
  const seamLineGeo = new THREE.BufferGeometry()
  seamLineGeo.setAttribute('position', new THREE.Float32BufferAttribute(seamLinePts, 3))
  park.add(new THREE.LineSegments(seamLineGeo, new THREE.LineBasicMaterial({
    color: 0x1d4657, transparent: true, opacity: 0.6,
  })))

  // ---- 护栏立柱：全部实例化 ----
  const longPosts = 20
  const shortPosts = 7
  const postsPerDeck = 2 * longPosts + 2 * shortPosts
  const railPosts = new THREE.InstancedMesh(railPostGeo, railPostMat, postsPerDeck * 2)
  const dummy = new THREE.Object3D()
  let ri = 0

  /** 四角框架式控制塔：立柱 + 横梁 + 顶棚 + 青色状态灯（非实心柱） */
  function buildTower(x: number, z: number) {
    ;[-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      const post = new THREE.Mesh(towerPostGeo, railPostMat)
      post.position.set(x + sx * 0.48, TOP_Y + 1.2, z + sz * 0.48)
      post.castShadow = true
      park.add(post)
    }))
    ;[-1, 1].forEach((sz) => {
      const beam = new THREE.Mesh(towerBeamGeo, frameMat)
      beam.position.set(x, TOP_Y + 2.4, z + sz * 0.48)
      beam.castShadow = true
      park.add(beam)
    })
    const roof = new THREE.Mesh(towerRoofGeo, glassMat)
    roof.position.set(x, TOP_Y + 2.5, z)
    roof.castShadow = true
    park.add(roof)
    const lamp = new THREE.Mesh(towerLampGeo, neonMat)
    lamp.position.set(x, TOP_Y + 2.62, z)
    park.add(lamp)
  }

  /** 门式厂房钢架：立柱 + 贯通顶梁 + 横梁 + 顶部发光收边，形成参考图的厂房体量 */
  function buildHallFrame(z: number) {
    const spanX = DECK_W / 2 - 0.5
    const postsX = [-spanX, -spanX / 2, 0, spanX / 2, spanX]
    const edgeZ = DECK_D / 2 - 0.35
    postsX.forEach((x) => [-1, 1].forEach((s) => {
      const post = new THREE.Mesh(hallPostGeo, frameMat)
      post.position.set(x, TOP_Y + 1.6, z + s * edgeZ)
      post.castShadow = true
      park.add(post)
    }))
    ;[-1, 1].forEach((s) => {
      const beam = new THREE.Mesh(hallBeamLongGeo, frameMat)
      beam.position.set(0, TOP_Y + 3.2, z + s * edgeZ)
      beam.castShadow = true
      park.add(beam)
      const stripe = new THREE.Mesh(hallStripeGeo, neonDimMat)
      stripe.position.set(0, TOP_Y + 3.29, z + s * edgeZ)
      park.add(stripe)
    })
    postsX.forEach((x) => {
      const cross = new THREE.Mesh(hallBeamShortGeo, frameMat)
      cross.position.set(x, TOP_Y + 3.2, z)
      park.add(cross)
    })
  }

  /** 精细机台：底座 + 机身 + 顶盖分缝 + 大发光屏 + 散热条 + 侧灯 + 管线支架 */
  function buildRack(x: number, z: number, warn: boolean, scaleY: number) {
    const group = new THREE.Group()
    group.position.set(x, TOP_Y, z)
    // 轻微高低错落，避免机台像整齐排列的集装箱（确定性，不用随机数）
    group.scale.y = scaleY

    const base = new THREE.Mesh(rackBaseGeo, darkMat)
    base.position.y = 0.09
    base.castShadow = true
    base.receiveShadow = true
    group.add(base)

    const body = new THREE.Mesh(rackBodyGeo, deviceMat)
    body.position.y = 0.18 + RACK_H / 2
    body.castShadow = true
    body.receiveShadow = true
    group.add(body)

    // 接触阴影：让机台"落地"，补强软件渲染下不易显现的实时阴影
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

    if (warn) {
      const glow = new THREE.PointLight(ORANGE, 1.0, 4.5, 2)
      glow.position.set(x, TOP_Y + 1.5, z + RACK_D / 2)
      fallbackRoot.add(glow)
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture, color: ORANGE, transparent: true, opacity: 0.26,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }))
      halo.scale.setScalar(1.7)
      halo.position.set(x, TOP_Y + 1.05, z + RACK_D / 2 + 0.25)
      fallbackRoot.add(halo)
    }
  }

  ;[-DECK_Z, DECK_Z].forEach((z, deckIndex) => {
    // 深色侧壁（有厚度）+ 暗台面
    const side = new THREE.Mesh(sideGeo, sideMat)
    side.position.set(0, DECK_H / 2, z)
    side.castShadow = true
    side.receiveShadow = true
    park.add(side)
    const top = new THREE.Mesh(topGeo, deckMat)
    top.position.set(0, DECK_H + 0.06, z)
    top.receiveShadow = true
    park.add(top)

    // 多层发光轮廓：外圈亮 + 内圈暗，勾出建筑体的层次
    ;[-1, 1].forEach((s) => {
      const eL = new THREE.Mesh(edgeLongGeo, neonMat)
      eL.position.set(0, TOP_Y + 0.02, z + s * (DECK_D / 2 - 0.02))
      park.add(eL)
      const eS = new THREE.Mesh(edgeShortGeo, neonMat)
      eS.position.set(s * (DECK_W / 2 - 0.02), TOP_Y + 0.02, z)
      park.add(eS)
      const iL = new THREE.Mesh(edgeLongGeo, neonDimMat)
      iL.position.set(0, TOP_Y + 0.075, z + s * (DECK_D / 2 - 0.42))
      park.add(iL)
      const iS = new THREE.Mesh(edgeShortGeo, neonDimMat)
      iS.position.set(s * (DECK_W / 2 - 0.42), TOP_Y + 0.075, z)
      park.add(iS)
    })

    // 四边完整护栏：立柱 + 上下两道发光横杆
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
        const bar = new THREE.Mesh(railLongGeo, railGlowMat)
        bar.position.set(0, h, z + s * (DECK_D / 2 - 0.22))
        park.add(bar)
      })
      ;[TOP_Y + 0.28, TOP_Y + 0.82].forEach((h) => {
        const bar = new THREE.Mesh(railShortGeo, railGlowMat)
        bar.position.set(s * (DECK_W / 2 - 0.22), h, z)
        park.add(bar)
      })
    })

    ;[-1, 1].forEach((sx) => [-1, 1].forEach((sz) => {
      buildTower(sx * (DECK_W / 2 - 0.95), z + sz * (DECK_D / 2 - 0.85))
    }))
    buildHallFrame(z)

    for (let col = 0; col < RACK_COLS; col++) {
      for (let row = 0; row < RACK_ROWS; row++) {
        const x = -11.4 + col * (22.8 / (RACK_COLS - 1)) + ((col * 7 + row * 3) % 3 - 1) * 0.16
        const rz = z + (row === 0 ? -1.85 : 1.85) + ((col + row * 5) % 3 - 1) * 0.1
        rackSlots.push({
          x,
          z: rz,
          warn: (deckIndex * RACK_COLS + col + row * 3) % 7 === 0,
          scaleY: 0.88 + (Math.abs(Math.round(x * 10)) % 6) * 0.06,
          // 三种形态交错铺设 + 位置/朝向扰动，打破整齐集装箱阵列
          kind: (deckIndex * 5 + col * 2 + row * 3) % 3,
          rot: ((col + row * 2) % 3 - 1) * 0.13,
        })
      }
    }
  })
  railPosts.instanceMatrix.needsUpdate = true
  park.add(railPosts)

  /** 回退装配：沿用原有程序化精细机台，保证模型未加载完成/失败时画面完整 */
  function buildFallbackMachines() {
    rackSlots.forEach((s) => buildRack(s.x, s.z, s.warn, s.scaleY))
  }

  /**
   * GLTF 装配：每个模型按材质拆成 6 组几何，每组用一个 InstancedMesh 批量摆放。
   * 3 种形态 × 6 组 + 阴影 + 告警屏 ≈ 21 次 draw call，几何带倒角，PBR 下有明显高光边。
   */
  function buildGltfMachines(models: THREE.Group[]) {
    const machineDummy = new THREE.Object3D()

    models.forEach((model, kind) => {
      const parts = new Map<string, THREE.BufferGeometry>()
      model.traverse((obj) => {
        const mesh = obj as THREE.Mesh
        if (mesh.isMesh) {
          parts.set(mesh.name, mesh.geometry)
          // 运行时改用本场景的调色板材质，GLTF 自带材质不再需要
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

    // 接触阴影：让实例化机台"落地"，补强软件渲染下不易显现的实时阴影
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

    // 告警机台的橙色点光与暖光晕，挂在 gltfRoot 以便随切换显隐
    rackSlots.filter((s) => s.warn).forEach((s) => {
      const glow = new THREE.PointLight(ORANGE, 2.2, 6, 2)
      glow.position.set(s.x, TOP_Y + 1.5, s.z + RACK_D / 2)
      gltfRoot.add(glow)
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture, color: ORANGE, transparent: true, opacity: 0.4,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }))
      halo.scale.setScalar(2.2)
      halo.position.set(s.x, TOP_Y + 1.05, s.z + RACK_D / 2 + 0.25)
      gltfRoot.add(halo)
    })
  }

  park.mountMachines = (models) => {
    if (models.length === 0) return
    buildGltfMachines(models)
    fallbackRoot.visible = false
    gltfRoot.visible = true
  }
  buildFallbackMachines()

  // ---- 中央通道两侧的蓝色引导线，把两座平台明确分开 ----
  ;[-1, 1].forEach((s) => {
    const lane = new THREE.Mesh(laneGeo, pathDotMat)
    lane.position.set(0, 0.035, s * 3.3)
    park.add(lane)
  })

  // ---- 闭合跑道环线（单向）：下边沿 +X ↗、右端折返 ↖、上边沿 -X ↙、左端折回 ----
  // 整体内收到近侧平台与护栏之间，不铺到园区最外圈；closed=true 让首尾无缝循环
  const path = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-24, 0.06, 16.0),
    new THREE.Vector3(-12, 0.06, 16.0),
    new THREE.Vector3(0, 0.06, 16.0),
    new THREE.Vector3(12, 0.06, 16.0),
    new THREE.Vector3(24, 0.06, 16.0),
    new THREE.Vector3(28, 0.06, 14.3),   // 右端 U 型折返
    new THREE.Vector3(24, 0.06, 12.6),
    new THREE.Vector3(12, 0.06, 12.6),
    new THREE.Vector3(0, 0.06, 12.6),
    new THREE.Vector3(-12, 0.06, 12.6),
    new THREE.Vector3(-24, 0.06, 12.6),
    new THREE.Vector3(-28, 0.06, 14.3),  // 左端 U 型折返
  ], true)
  for (let i = 0; i < 56; i++) {
    const dot = new THREE.Mesh(flowDotGeo, pathDotMat)
    park.add(dot)
    flowDots.push(dot)
  }

  const vanGeo = buildVanGeometry()
  // 6 组几何 + 6 个共享材质：细节大幅增加，但每辆车仅 6 次 draw call
  const vanMats: [THREE.BufferGeometry, THREE.Material, boolean][] = [
    [vanGeo.BODY, carMat, true],
    [vanGeo.GLASS, glassMat, false],
    [vanGeo.DARK, wheelMat, true],
    [vanGeo.METAL, railPostMat, false],
    [vanGeo.LIGHT, neonMat, false],
    [vanGeo.TAIL, orangeMat, false],
  ]
  const CAR_SPEED = 0.022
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

    const trail = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture, color: 0x2aa8ff, transparent: true, opacity: 0.9,
      blending: THREE.AdditiveBlending, depthWrite: false,
    }))
    trail.scale.setScalar(1.3)
    park.add(trail)
    // 统一速度 + 等差间隔：三车排成一列，沿环线同一方向依次绕行，队形不散
    cars.push({ mesh: group, trail, offset: 0.06 + i * 0.13, speed: CAR_SPEED })
  }

  // ---- 对角两组雷达：缩小并移到边角，避免吃掉中央主体构图 ----
  ;[[-21, -20], [21, 20]].forEach(([cx, cz]) => {
    const pivot = new THREE.Group()
    pivot.position.set(cx, 0.045, cz)
    ;[1.6, 3.2, 4.8, 6.4].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.035, r, 80), glowMat(0.11))
      ring.rotation.x = -Math.PI / 2
      pivot.add(ring)
    })
    const fan = new THREE.Mesh(new THREE.CircleGeometry(6.4, 48, 0, Math.PI / 4), glowMat(0.02))
    fan.rotation.x = -Math.PI / 2
    pivot.add(fan)
    park.add(pivot)
    radarPivots.push(pivot)
  })

  // ---- 单条轨道弧：呼应参考图上方的扫描弧，不铺满整幅画面 ----
  ;[[20, 0.15, 1.5], [26, 2.1, 1.0]].forEach(([r, a, len]) => {
    const arc = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.035, 100, 1, a, len), glowMat(0.08),
    )
      arc.rotation.x = -Math.PI / 2
      arc.position.set(-6, 0.025, -8)
    park.add(arc)
  })

  // ---- 低密度漂浮粒子（Additive，不遮挡主体） ----
  const particleCount = 90
  const positions = new Float32Array(particleCount * 3)
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 76
    positions[i * 3 + 1] = Math.random() * 8 + 0.6
    positions[i * 3 + 2] = (Math.random() - 0.5) * 56
  }
  const particleGeo = new THREE.BufferGeometry()
  particleGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
  const particles = new THREE.Points(particleGeo, new THREE.PointsMaterial({
    color: NEON, size: 0.1, transparent: true, opacity: 0.45,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }))
  park.add(particles)

  // ---- 全息数据层：填充舞台上方/下方空白，语义为产线实时指标标注 ----
  // 整体标记为 aoIgnore，避免装饰性透明面片进入 GTAO 的 normal/depth pass 产生黑片伪影
  const holoRoot = new THREE.Group()
  holoRoot.userData.aoIgnore = true
  park.add(holoRoot)

  const holoSpecs = [
    { x: -11.5, y: 14.5, z: -4, code: 'LINE 01 / CNC', metric: '96.8%', label: 'OEE · ASSEMBLY' },
    { x: 0, y: 16.5, z: -7, code: 'LINE 02 / PAINT', metric: '2,753', label: 'KWH · ENERGY' },
    { x: 11.5, y: 14.5, z: -4, code: 'LINE 03 / PACK', metric: '98.5%', label: 'YIELD · QUALITY' },
    { x: -13.5, y: 9.5, z: 4, code: 'AGV FLEET', metric: '24', label: 'UNITS · ONLINE' },
    { x: 13.5, y: 9.5, z: 4, code: 'ALERT NODE', metric: '07', label: 'EVENTS · TODAY', warn: true },
  ]
  const holoCards: { sprite: THREE.Sprite; baseY: number; phase: number }[] = []
  const leaderPts: number[] = []
  holoSpecs.forEach((spec, i) => {
    const tex = makeHoloCardTexture(spec.code, spec.metric, spec.label, spec.warn ?? false)
    park.textures.push(tex)
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.94, depthWrite: false,
    }))
    sprite.scale.set(6, 3, 1)
    sprite.position.set(spec.x, spec.y, spec.z)
    holoRoot.add(sprite)
    holoCards.push({ sprite, baseY: spec.y, phase: i * 0.9 })
    // 引线：牌底 → 折点 → 园区锚点，全部合批成一次 draw call
    const ax = spec.x * 0.62
    const az = spec.z * 0.35
    leaderPts.push(spec.x, spec.y - 1.4, spec.z, spec.x, 5.4, spec.z)
    leaderPts.push(spec.x, 5.4, spec.z, ax, 3.6, az)
    leaderPts.push(ax - 0.6, 3.6, az, ax + 0.6, 3.6, az)
  })
  addSegments(holoRoot, leaderPts, 0.32)

  // 空中数据链路：两条弧线 + 沿弧流动的光点
  const linkCurves: THREE.CatmullRomCurve3[] = []
  ;[
    [[-11.5, 12.2, -4], [-6, 15.5, -8], [0, 16.5, -7], [6, 15.5, -8], [11.5, 12.2, -4]],
    [[-13.5, 8.2, 4], [-8, 11.5, 1], [0, 12.6, -2], [8, 11.5, 1], [13.5, 8.2, 4]],
  ].forEach((pts, idx) => {
    const curve = new THREE.CatmullRomCurve3(
      pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
    )
    linkCurves.push(curve)
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(40))
    holoRoot.add(new THREE.Line(geo, lineMat(0.2, idx === 0 ? NEON : 0x2aa8ff)))
  })
  const linkDotCount = 16
  const linkDotPos = new Float32Array(linkDotCount * 3)
  const linkDotAttr = new THREE.BufferAttribute(linkDotPos, 3)
  const linkDotGeo = new THREE.BufferGeometry()
  linkDotGeo.setAttribute('position', linkDotAttr)
  holoRoot.add(new THREE.Points(linkDotGeo, new THREE.PointsMaterial({
    color: NEON, size: 0.18, transparent: true, opacity: 0.85,
    blending: THREE.AdditiveBlending, depthWrite: false,
  })))

  // ---- 下方前景：两组地面扫描环 + 刻度 + 旋转扫描线 ----
  const scanGroups: THREE.Group[] = []
  ;[[-11, 18.5], [12, 20]].forEach(([cx, cz]) => {
    const pivot = new THREE.Group()
    pivot.position.set(cx, 0.03, cz)
    ;[1.8, 3.5, 5.2].forEach((r) => {
      const ring = new THREE.Mesh(new THREE.RingGeometry(r - 0.025, r, 72), glowMat(0.16))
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
    addSegments(pivot, ticks, 0.36)
    const sweep = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 0.1), glowMat(0.28))
    sweep.rotation.x = -Math.PI / 2
    sweep.position.set(2.6, 0.01, 0)
    pivot.add(sweep)
    holoRoot.add(pivot)
    scanGroups.push(pivot)
  })

  // ---- 园区状态光柱：实例化细发光柱，制造竖向层次 ----
  const beaconGeo = new THREE.BoxGeometry(0.08, 1, 0.08)
  const beaconSlots: [number, number][] = [
    [-20, -15], [20, -15], [-20, 15], [20, 15],
    [-8, 17.5], [8, 17.5], [-14, 19], [14, 19],
  ]
  const beacons = new THREE.InstancedMesh(beaconGeo, glowMat(0.4), beaconSlots.length)
  const beaconDummy = new THREE.Object3D()
  beaconSlots.forEach(([x, z], i) => {
    const h = 2.2 + (i % 3) * 0.8
    beaconDummy.position.set(x, h / 2, z)
    beaconDummy.scale.set(1, h, 1)
    beaconDummy.updateMatrix()
    beacons.setMatrixAt(i, beaconDummy.matrix)
  })
  beacons.instanceMatrix.needsUpdate = true
  holoRoot.add(beacons)

  // ---- 基座外围坐标刻度尺：补下方空白的横向秩序感 ----
  const rulerPts: number[] = []
  ;[-19, 19].forEach((z) => {
    for (let i = -8; i <= 8; i++) {
      const x = i * 2.5
      const len = i % 4 === 0 ? 1.1 : 0.55
      rulerPts.push(x, 0.02, z, x, 0.02, z + Math.sign(z) * len)
    }
  })
  rulerPts.push(-21, 0.02, -19, 21, 0.02, -19, -21, 0.02, 19, 21, 0.02, 19)
  addSegments(holoRoot, rulerPts, 0.16)

  let time = 0
  park.update = (delta: number) => {
    time += delta

    // 告警屏呼吸闪烁：fallback 与 GLTF 版共用材质，改一次即可驱动全部
    screenWarnMat.emissiveIntensity = Math.sin(time * 1.5) > 0 ? 3.2 : 0.6
    // 护栏光条轻微脉动
    railGlowMat.emissiveIntensity = 0.9 + Math.sin(time * 0.6) * 0.15

    // 物流路径流动光点（跑马灯）：放慢流动，避免闪动抢过主体
    flowDots.forEach((dot, i) => {
      path.getPointAt((i / flowDots.length + time * 0.045) % 1, dot.position)
    })

    // 厢式货车沿曲线循环 + 拖尾
    cars.forEach((car) => {
      const u = (car.offset + time * car.speed) % 1
      path.getPointAt(u, car.mesh.position)
      const tan = path.getTangentAt(u)
      // 车头朝局部 -X（挡风玻璃/车灯在 -X 端），旋转后让 -X 对齐行进切线
      car.mesh.rotation.y = Math.atan2(tan.z, -tan.x)
      path.getPointAt((u - 0.012 + 1) % 1, car.trail.position)
      car.trail.position.y = 0.34
    })

    // 雷达扫描匀速旋转
    radarPivots.forEach((pivot, i) => {
      pivot.rotation.y += delta * (0.5 + i * 0.12)
    })

    // 全息数据牌浮动 + 呼吸，空中链路光点沿弧流动，地面扫描环匀速转
    holoCards.forEach((c) => {
      c.sprite.position.y = c.baseY + Math.sin(time * 0.5 + c.phase) * 0.25
      ;(c.sprite.material as THREE.SpriteMaterial).opacity =
        0.9 + Math.sin(time * 0.7 + c.phase) * 0.06
    })
    for (let i = 0; i < linkDotCount; i++) {
      const u = (i / linkDotCount + time * 0.04) % 1
      const p = linkCurves[i % linkCurves.length].getPointAt(u)
      linkDotPos[i * 3] = p.x
      linkDotPos[i * 3 + 1] = p.y
      linkDotPos[i * 3 + 2] = p.z
    }
    linkDotAttr.needsUpdate = true
    scanGroups.forEach((p, i) => {
      p.rotation.y += delta * (i === 0 ? 0.22 : -0.16)
    })

    // 氛围粒子缓慢漂移
    particles.rotation.y = time * 0.006
    particles.position.y = Math.sin(time * 0.3) * 0.3
  }

  return park
}

function onPointerMove(event: PointerEvent) {
  const rect = container.value?.getBoundingClientRect()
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

  if (!reduceMotion) park?.update(delta)

  if (camera) {
    const targetX = CAM_BASE.x * camFit - pointer.x * 2.2
    const targetY = CAM_BASE.y * camFit + pointer.y * 1.8
    camera.position.x += (targetX - camera.position.x) * 0.035
    camera.position.y += (targetY - camera.position.y) * 0.035
    camera.position.z += (CAM_BASE.z * camFit - camera.position.z) * 0.035
    camera.lookAt(CAM_TARGET)
  }

  if (composer) composer.render()
  else if (renderer && scene && camera) renderer.render(scene, camera)
}

function resize() {
  if (!container.value || !renderer || !camera) return
  const { clientWidth, clientHeight } = container.value
  if (!clientWidth || !clientHeight) return
  const aspect = clientWidth / clientHeight
  // 竖向容器需要更远的机位才能把 28 单位宽的双平台完整收进画面
  camFit = Math.min(1.6, Math.max(1, 1.08 / aspect))
  camera.aspect = aspect
  camera.updateProjectionMatrix()
  renderer.setSize(clientWidth, clientHeight, false)
  composer?.setSize(clientWidth, clientHeight)
}

function disposePark(park: ParkGroup) {
  const geos = new Set<THREE.BufferGeometry>()
  const mats = new Set<THREE.Material>()
  park.traverse((obj) => {
    const mesh = obj as THREE.Mesh
    if (mesh.geometry) geos.add(mesh.geometry)
    const m = mesh.material as THREE.Material | THREE.Material[] | undefined
    if (Array.isArray(m)) m.forEach((x) => mats.add(x))
    else if (m) mats.add(m)
  })
  geos.forEach((g) => g.dispose())
  mats.forEach((m) => m.dispose())
  park.textures.forEach((t) => t.dispose())
}

/**
 * 美术资产异步注入：贴图按槽名挂到 4 个 PBR 材质，HDRI 换掉 RoomEnvironment。
 * 任一加载失败都保留程序化材质/环境，画面不中断；组件卸载后回调只释放资源。
 */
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
      mat.normalScale.set(0.28, 0.28)
      // Three 的 roughnessMap 读 G、metalnessMap 读 B（标准 glTF ORM 通道）
      mat.roughnessMap = orm
      mat.metalnessMap = orm
      // 贴图为乘性调制，常量置 1 让贴图完全决定 PBR 参数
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
  container.value?.removeEventListener('pointermove', onPointerMove)

  if (park) {
    disposePark(park)
    scene?.remove(park)
    park = null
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
  envMap = null
  pmrem = null
}

onMounted(() => {
  if (!container.value) return

  clock = new THREE.Clock()

  scene = new THREE.Scene()
  scene.background = new THREE.Color(C.bg)
  scene.fog = new THREE.FogExp2(C.bg, 0.018)

  camera = new THREE.PerspectiveCamera(CAM_FOV, 1, 0.1, 2000)
  camera.position.copy(CAM_BASE)
  camera.lookAt(CAM_TARGET)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(C.bg, 1)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.0
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.domElement.className = 'three-canvas'
  container.value.appendChild(renderer.domElement)

  // 环境贴图：只给金属提供柔和反射高光，强度压低避免整体发灰
  pmrem = new THREE.PMREMGenerator(renderer)
  const room = new RoomEnvironment()
  envMap = pmrem.fromScene(room, 0.04).texture
  room.dispose()
  scene.environment = envMap
  scene.environmentIntensity = 0.45

  park = createPark()
  scene.add(park)

  // 后处理链：RenderPass → GTAO 环境光遮蔽 → Bloom(只有发光体过阈值) → OutputPass
  composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  gtaoPass = new GTAOPass(
    scene, camera,
    Math.max(container.value.clientWidth, 1), Math.max(container.value.clientHeight, 1),
  )
  gtaoPass.output = GTAOPass.OUTPUT.Default
  // AO 混合压低：只保留接触暗部，避免把发光屏与霓虹一起压灰
  gtaoPass.blendIntensity = 0.28

  // GTAOPass 的 normal pass 只自动排除 Points/Line；Sprite（暖光晕、拖尾）与
  // userData.aoIgnore 的透明装饰层会被当成不透明面片，在 AO 通道产生黑片伪影。
  // GLTF 异步追加 Sprite，故每帧遍历；基类 restoreVisibility 会自动恢复 visible。
  const aoScene: THREE.Scene = scene
  const baseOverrideVisibility = GTAOPass.prototype.overrideVisibility
  gtaoPass.overrideVisibility = () => {
    baseOverrideVisibility.call(gtaoPass)
    aoScene.traverse((obj) => {
      if ((obj as THREE.Sprite).isSprite || obj.userData.aoIgnore) obj.visible = false
    })
  }
  gtaoPass.updateGtaoMaterial({
    radius: 0.6, distanceExponent: 1.4, thickness: 1.2,
    distanceFallOff: 1, scale: 1, samples: 8, screenSpaceRadius: false,
  })
  gtaoPass.updatePdMaterial({
    lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, samples: 8, rings: 2,
  })
  composer.addPass(gtaoPass)
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.5, 0.35, 1.05))
  composer.addPass(new OutputPass())

  // 三种形态的精细机台 GLB：全部成功后整体切换为实例化渲染，失败则保留程序化回退
  const loader = new GLTFLoader()
  Promise.all(
    ['machine-a.glb', 'machine-b.glb', 'machine-c.glb'].map((f) => loader.loadAsync(`/models/${f}`)),
  ).then((gltfs) => {
    // 组件可能已卸载，此时不能再往场景里挂资源
    if (!renderer || !park) return
    park.mountMachines(gltfs.map((g) => g.scene))
  }).catch(() => {
    console.warn('[ThreeScene] 机台 GLB 加载失败，使用程序化回退模型')
  })

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)
  container.value.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  resize()
  animate()
  loadArtAssets()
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

  :deep(.three-canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }
}

</style>
