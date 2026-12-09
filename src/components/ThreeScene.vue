<template>
  <div ref="container" class="three-stage" aria-label="三维数字孪生场景" />
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { isSceneLight } from '@/composables/useAppBackground'

const container = ref<HTMLDivElement | null>(null)

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let world: THREE.Group | null = null
let globe: THREE.Group | null = null
let rings: THREE.Group | null = null
let radar: THREE.Mesh | null = null
let starfield: THREE.Points | null = null
let resizeObserver: ResizeObserver | null = null
let frameId = 0
let clock: THREE.Clock | null = null
let glowTexture: THREE.CanvasTexture | null = null

const pointer = new THREE.Vector2(0, 0)
const geometries: THREE.BufferGeometry[] = []
const materials: THREE.Material[] = []
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

interface Pulse {
  sprite: THREE.Sprite
  curve: THREE.QuadraticBezierCurve3
  offset: number
  speed: number
}
interface NodeGlow {
  sprite: THREE.Sprite
  phase: number
}

const pulses: Pulse[] = []
const nodeGlows: NodeGlow[] = []

const GLOBE_RADIUS = 78

function track<T extends THREE.BufferGeometry>(geometry: T): T {
  geometries.push(geometry)
  return geometry
}

function trackMaterial<T extends THREE.Material>(material: T): T {
  materials.push(material)
  return material
}

function createGlowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 128
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  gradient.addColorStop(0, 'rgba(255,255,255,1)')
  gradient.addColorStop(0.18, 'rgba(255,255,255,0.9)')
  gradient.addColorStop(0.45, 'rgba(255,255,255,0.28)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

function latLonToVector3(lat: number, lon: number, radius: number): THREE.Vector3 {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lon + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  )
}

function createGlobe() {
  const group = new THREE.Group()
  const light = isSceneLight.value

  // 实心球遮挡背面线条形成层次；浅色主题改用浅灰蓝，避免白底上出现黑洞
  const core = new THREE.Mesh(
    track(new THREE.SphereGeometry(GLOBE_RADIUS - 0.9, 48, 32)),
    trackMaterial(new THREE.MeshBasicMaterial({ color: light ? 0xe8f0f6 : 0x04101f })),
  )
  group.add(core)

  // 经纬网格：浅底上换深青并提高不透明度，保证可读
  const gridMaterial = trackMaterial(
    new THREE.LineBasicMaterial({
      color: light ? 0x0891b2 : 0x2ce3ff,
      transparent: true,
      opacity: light ? 0.36 : 0.14,
    }),
  )
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = GLOBE_RADIUS * Math.sin(lat * Math.PI / 180)
    const r = GLOBE_RADIUS * Math.cos(lat * Math.PI / 180)
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2
      points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
    group.add(new THREE.LineLoop(track(new THREE.BufferGeometry().setFromPoints(points)), gridMaterial))
  }
  for (let lon = 0; lon < 360; lon += 30) {
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 48; i++) {
      const lat = -90 + (i / 48) * 180
      points.push(latLonToVector3(lat, lon, GLOBE_RADIUS))
    }
    group.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(points)), gridMaterial))
  }

  // 外层低模数字网格
  const icoSource = track(new THREE.IcosahedronGeometry(GLOBE_RADIUS + 4, 2))
  const ico = new THREE.LineSegments(
    track(new THREE.WireframeGeometry(icoSource)),
    trackMaterial(
      new THREE.LineBasicMaterial({ color: 0x4fb4ff, transparent: true, opacity: 0.075 }),
    ),
  )
  group.add(ico)

  // 赤道高亮环
  const equatorPoints: THREE.Vector3[] = []
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2
    equatorPoints.push(new THREE.Vector3(Math.cos(a) * (GLOBE_RADIUS + 1), 0, Math.sin(a) * (GLOBE_RADIUS + 1)))
  }
  group.add(
    new THREE.LineLoop(
      track(new THREE.BufferGeometry().setFromPoints(equatorPoints)),
      trackMaterial(new THREE.LineBasicMaterial({ color: 0x2ce3ff, transparent: true, opacity: 0.42 })),
    ),
  )

  return group
}

function createNodes(group: THREE.Group) {
  const coreGeometry = track(new THREE.SphereGeometry(1.5, 10, 10))
  const coreMaterial = trackMaterial(new THREE.MeshBasicMaterial({ color: 0xc9f7ff }))
  const beamMaterial = trackMaterial(
    new THREE.LineBasicMaterial({ color: 0x2ce3ff, transparent: true, opacity: 0.55 }),
  )

  HUBS.forEach(([lat, lon], index) => {
    const direction = latLonToVector3(lat, lon, 1)
    const surface = direction.clone().multiplyScalar(GLOBE_RADIUS)

    const dot = new THREE.Mesh(coreGeometry, coreMaterial)
    dot.position.copy(surface)
    group.add(dot)

    const spriteMaterial = trackMaterial(
      new THREE.SpriteMaterial({
        map: glowTexture!,
        color: index % 5 === 0 ? 0xffb547 : 0x2ce3ff,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const sprite = new THREE.Sprite(spriteMaterial)
    sprite.position.copy(surface)
    sprite.scale.setScalar(index % 5 === 0 ? 11 : 7)
    group.add(sprite)
    nodeGlows.push({ sprite, phase: index * 0.7 })

    const tip = direction.clone().multiplyScalar(GLOBE_RADIUS + (index % 4 === 0 ? 16 : 9))
    const beam = new THREE.Line(
      track(new THREE.BufferGeometry().setFromPoints([surface, tip])),
      beamMaterial,
    )
    group.add(beam)

    if (index % 4 === 0) {
      const tipMaterial = trackMaterial(
        new THREE.SpriteMaterial({
          map: glowTexture!,
          color: 0xffffff,
          transparent: true,
          opacity: 0.9,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      )
      const tipSprite = new THREE.Sprite(tipMaterial)
      tipSprite.position.copy(tip)
      tipSprite.scale.setScalar(4)
      group.add(tipSprite)
    }
  })
}

function createArcs(group: THREE.Group) {
  const colorStart = new THREE.Color(0x2ce3ff)
  const colorEnd = new THREE.Color(0x2f6bff)

  for (let i = 0; i < hubsForArcs.length; i++) {
    const [fromIndex, toIndex] = hubsForArcs[i]
    const start = latLonToVector3(HUBS[fromIndex][0], HUBS[fromIndex][1], GLOBE_RADIUS)
    const end = latLonToVector3(HUBS[toIndex][0], HUBS[toIndex][1], GLOBE_RADIUS)
    const distance = start.distanceTo(end)
    const mid = start
      .clone()
      .add(end)
      .normalize()
      .multiplyScalar(GLOBE_RADIUS + 18 + distance * 0.22)
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
    const points = curve.getPoints(72)

    const positions: number[] = []
    const colors: number[] = []
    points.forEach((point, index) => {
      positions.push(point.x, point.y, point.z)
      const t = index / (points.length - 1)
      const c = colorStart.clone().lerp(colorEnd, Math.sin(t * Math.PI))
      colors.push(c.r, c.g, c.b)
    })

    const geometry = track(new THREE.BufferGeometry())
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    const line = new THREE.Line(
      geometry,
      trackMaterial(
        new THREE.LineBasicMaterial({
          vertexColors: true,
          transparent: true,
          opacity: 0.55,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    group.add(line)

    const spriteMaterial = trackMaterial(
      new THREE.SpriteMaterial({
        map: glowTexture!,
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    )
    const sprite = new THREE.Sprite(spriteMaterial)
    sprite.scale.setScalar(5)
    group.add(sprite)
    pulses.push({ sprite, curve, offset: i / hubsForArcs.length, speed: 0.07 + (i % 4) * 0.018 })
  }
}

const HUBS: Array<[number, number]> = [
  [39.9, 116.4], [31.2, 121.5], [23.1, 113.3], [22.5, 114.1],
  [30.6, 104.1], [34.3, 108.9], [45.8, 126.5], [41.8, 123.4],
  [25.0, 121.5], [18.3, 109.5], [36.1, 120.4], [28.2, 112.9],
  [37.8, 112.5], [43.8, 125.3], [26.6, 106.7], [32.1, 118.8],
  [35.7, 139.7], [1.3, 103.8], [37.3, -122.1], [51.5, -0.1],
  [48.9, 2.3], [35.7, 51.4], [-23.5, -46.6], [-33.9, 151.2],
  [19.4, -99.1], [13.7, 100.5], [52.5, 13.4], [55.8, 37.6],
]

const hubsForArcs: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 4], [4, 5], [5, 6], [6, 0],
  [0, 18], [1, 17], [3, 19], [7, 20], [8, 22], [9, 16],
  [10, 12], [11, 14], [13, 25], [21, 26], [23, 27], [15, 24],
]

function createRings(group: THREE.Group) {
  const configs = [
    { radius: 106, tilt: [1.45, 0.2, 0.3], opacity: 0.38, color: 0x2ce3ff },
    { radius: 122, tilt: [0.6, 1.1, -0.4], opacity: 0.2, color: 0x3d7dff },
    { radius: 138, tilt: [1.2, -0.7, 0.8], opacity: 0.14, color: 0x2ce3ff },
  ]

  configs.forEach((config) => {
    const ring = new THREE.Mesh(
      track(new THREE.TorusGeometry(config.radius, 0.32, 6, 160)),
      trackMaterial(
        new THREE.MeshBasicMaterial({
          color: config.color,
          transparent: true,
          opacity: config.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    ring.rotation.set(config.tilt[0], config.tilt[1], config.tilt[2])
    ring.userData.spin = 0.05 + configs.indexOf(config) * 0.03
    group.add(ring)
  })
}

function createRadar(): THREE.Mesh {
  const geometry = track(new THREE.CircleGeometry(150, 48, 0, Math.PI / 4.5))
  const material = trackMaterial(
    new THREE.MeshBasicMaterial({
      color: 0x2ce3ff,
      transparent: true,
      opacity: 0.075,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
  )
  const mesh = new THREE.Mesh(geometry, material)
  mesh.rotation.x = -Math.PI / 2
  mesh.position.y = -2
  return mesh
}

function createStarfield(): THREE.Points {
  const positions: number[] = []
  for (let i = 0; i < 900; i++) {
    const radius = 170 + Math.random() * 240
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) * 0.65,
      radius * Math.sin(phi) * Math.sin(theta),
    )
  }
  const geometry = track(new THREE.BufferGeometry())
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return new THREE.Points(
    geometry,
    trackMaterial(
      new THREE.PointsMaterial({
        color: 0x6ecbff,
        size: 1.6,
        transparent: true,
        opacity: 0.55,
        sizeAttenuation: true,
        depthWrite: false,
      }),
    ),
  )
}

function createGrid(): THREE.GridHelper {
  const grid = new THREE.GridHelper(640, 28, 0x1a7fae, 0x0d3d5e)
  grid.position.y = -150
  const materials = Array.isArray(grid.material) ? grid.material : [grid.material]
  materials.forEach((material) => {
    material.transparent = true
    material.opacity = 0.2
  })
  return grid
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
  const elapsed = clock?.getElapsedTime() ?? 0

  if (!reduceMotion) {
    if (globe) globe.rotation.y += delta * 0.075
    if (rings) {
      rings.children.forEach((child) => {
        child.rotation.z += delta * Number(child.userData.spin ?? 0.04)
      })
    }
    if (radar) radar.rotation.z -= delta * 0.35
    if (starfield) starfield.rotation.y -= delta * 0.012
  }

  // 飞线上的光点
  pulses.forEach((pulse) => {
    const t = reduceMotion ? pulse.offset : (pulse.offset + elapsed * pulse.speed) % 1
    pulse.sprite.position.copy(pulse.curve.getPoint(t))
  })

  // 节点呼吸
  nodeGlows.forEach((node) => {
    const scale = 7 + Math.sin(elapsed * 2.4 + node.phase) * 1.8
    node.sprite.scale.setScalar(scale)
  })

  if (camera) {
    const targetX = pointer.x * 16
    const targetY = 10 + pointer.y * 11
    camera.position.x += (targetX - camera.position.x) * 0.035
    camera.position.y += (targetY - camera.position.y) * 0.035
    camera.lookAt(0, 0, 0)
  }

  renderer?.render(scene!, camera!)
}

function resize() {
  if (!container.value || !renderer || !camera) return
  const { clientWidth, clientHeight } = container.value
  if (!clientWidth || !clientHeight) return
  camera.aspect = clientWidth / clientHeight
  camera.updateProjectionMatrix()
  renderer.setSize(clientWidth, clientHeight, false)
}

function dispose() {
  cancelAnimationFrame(frameId)
  resizeObserver?.disconnect()
  document.removeEventListener('visibilitychange', onVisibilityChange)
  container.value?.removeEventListener('pointermove', onPointerMove)

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  glowTexture?.dispose()
  renderer?.dispose()
  if (renderer?.domElement.parentNode) {
    renderer.domElement.parentNode.removeChild(renderer.domElement)
  }
  renderer = null
  scene = null
  camera = null
  world = null
  globe = null
  rings = null
  radar = null
  starfield = null
}

onMounted(() => {
  if (!container.value) return

  glowTexture = createGlowTexture()
  clock = new THREE.Clock()

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(isSceneLight.value ? 0xf5f5f5 : 0x030a14, 0.0016)

  camera = new THREE.PerspectiveCamera(42, 1, 1, 2000)
  camera.position.set(0, 10, 350)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.className = 'three-canvas'
  container.value.appendChild(renderer.domElement)

  world = new THREE.Group()
  scene.add(world)

  globe = createGlobe()
  world.add(globe)
  createNodes(globe)
  createArcs(globe)

  rings = new THREE.Group()
  createRings(rings)
  world.add(rings)

  world.add(createGrid())

  radar = createRadar()
  world.add(radar)

  starfield = createStarfield()
  scene.add(starfield)

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)
  container.value.addEventListener('pointermove', onPointerMove, { passive: true })
  document.addEventListener('visibilitychange', onVisibilityChange)

  resize()
  animate()
})

onBeforeUnmount(dispose)
</script>

<style scoped lang="scss">
.three-stage {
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
