<template>
  <div ref="container" class="login-globe" aria-label="可交互三维地球">
    <Transition name="globe-tip">
      <div
        v-if="hoverLabel"
        class="globe-tooltip"
        :style="{ left: tooltip.x + 'px', top: tooltip.y + 'px' }"
      >
        <span class="tip-dot" />
        <span class="tip-name">{{ hoverLabel }}</span>
        <span class="tip-sub">在线节点</span>
      </div>
    </Transition>

  </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'

const container = ref<HTMLDivElement | null>(null)
const hoverLabel = ref('')
const tooltip = ref({ x: 0, y: 0 })

let renderer: THREE.WebGLRenderer | null = null
let scene: THREE.Scene | null = null
let camera: THREE.PerspectiveCamera | null = null
let globe: THREE.Group | null = null
let orbitGroup: THREE.Group | null = null
let hexGroup: THREE.Group | null = null
let rippleGroup: THREE.Group | null = null
let lightTrails: THREE.Group | null = null
let bokehGroup: THREE.Group | null = null
let particleNet: ParticleNetwork | null = null
let starfield: THREE.Points | null = null
let beam: THREE.Mesh | null = null
let resizeObserver: ResizeObserver | null = null
let frameId = 0
let clock: THREE.Clock | null = null
let glowTexture: THREE.CanvasTexture | null = null
let beamTexture: THREE.CanvasTexture | null = null

const pointer = new THREE.Vector2(0, 0)
const raycaster = new THREE.Raycaster()
const hitTargets: THREE.Mesh[] = []
const pulses: Array<{ sprite: THREE.Sprite; curve: THREE.QuadraticBezierCurve3; offset: number; speed: number }> = []
const trailPulses: Array<{ sprite: THREE.Sprite; curve: THREE.CatmullRomCurve3; offset: number; speed: number }> = []
const nodeGlows: Array<{ sprite: THREE.Sprite; phase: number; base: number }> = []
const geometries: THREE.BufferGeometry[] = []
const materials: THREE.Material[] = []

let dragging = false
let lastPointer = { x: 0, y: 0 }
let velocity = { x: 0, y: 0 }
let lastInteract = 0
let hovered: THREE.Mesh | null = null

const R = 74

const HUBS: Array<[number, number, string]> = [
  [39.9, 116.4, '北京'], [31.2, 121.5, '上海'], [23.1, 113.3, '广州'], [22.5, 114.1, '深圳'],
  [30.6, 104.1, '成都'], [34.3, 108.9, '西安'], [45.8, 126.5, '哈尔滨'], [41.8, 123.4, '沈阳'],
  [25.0, 121.5, '台北'], [18.3, 109.5, '海口'], [36.1, 120.4, '青岛'], [28.2, 112.9, '长沙'],
  [37.8, 112.5, '太原'], [43.8, 125.3, '长春'], [26.6, 106.7, '贵阳'], [32.1, 118.8, '南京'],
  [35.7, 139.7, '东京'], [1.3, 103.8, '新加坡'], [37.3, -122.1, '硅谷'], [51.5, -0.1, '伦敦'],
  [48.9, 2.3, '巴黎'], [35.7, 51.4, '迪拜'], [-23.5, -46.6, '圣保罗'], [-33.9, 151.2, '悉尼'],
  [19.4, -99.1, '墨西哥城'], [13.7, 100.5, '曼谷'], [52.5, 13.4, '柏林'], [55.8, 37.6, '莫斯科'],
]

const ARCS: Array<[number, number]> = [
  [0, 1], [1, 2], [2, 4], [4, 5], [5, 6], [6, 0],
  [0, 18], [1, 17], [3, 19], [7, 20], [8, 22], [9, 16],
  [10, 12], [11, 14], [13, 25], [21, 26], [23, 27], [15, 24],
  [0, 10], [1, 15], [2, 11], [5, 12], [16, 17], [19, 20],
]

type ParticleNetwork = {
  points: THREE.Points
  lines: THREE.LineSegments
  positions: THREE.Vector3[]
  velocities: THREE.Vector3[]
  pairs: Array<[number, number]>
  lineAttr: THREE.BufferAttribute
  pointAttr: THREE.BufferAttribute
}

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
  gradient.addColorStop(0.14, 'rgba(255,255,255,0.95)')
  gradient.addColorStop(0.38, 'rgba(255,255,255,0.32)')
  gradient.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(canvas)
}

function createBeamTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = 128
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  const vertical = ctx.createLinearGradient(0, 0, 0, 256)
  vertical.addColorStop(0, 'rgba(90,225,255,0.75)')
  vertical.addColorStop(0.4, 'rgba(53,220,255,0.3)')
  vertical.addColorStop(1, 'rgba(53,220,255,0)')
  ctx.fillStyle = vertical
  ctx.fillRect(0, 0, 128, 256)
  const horizontal = ctx.createLinearGradient(0, 0, 128, 0)
  horizontal.addColorStop(0, 'rgba(0,0,0,1)')
  horizontal.addColorStop(0.5, 'rgba(0,0,0,0)')
  horizontal.addColorStop(1, 'rgba(0,0,0,1)')
  ctx.globalCompositeOperation = 'destination-out'
  ctx.fillStyle = horizontal
  ctx.fillRect(0, 0, 128, 256)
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

function createGlobe(): THREE.Group {
  const group = new THREE.Group()

  const core = new THREE.Mesh(
    track(new THREE.SphereGeometry(R - 0.5, 48, 32)),
    trackMaterial(new THREE.MeshBasicMaterial({ color: 0x04203a, transparent: true, opacity: 0.92 })),
  )
  group.add(core)

  const halo = new THREE.Mesh(
    track(new THREE.SphereGeometry(R + 1.5, 32, 24)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        color: 0x35c8ff,
        transparent: true,
        opacity: 0.1,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  group.add(halo)

  const gridMaterial = trackMaterial(
    new THREE.LineBasicMaterial({ color: 0x74eaff, transparent: true, opacity: 0.34 }),
  )
  for (let lat = -75; lat <= 75; lat += 15) {
    const y = R * Math.sin(lat * Math.PI / 180)
    const r = R * Math.cos(lat * Math.PI / 180)
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * Math.PI * 2
      points.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r))
    }
    group.add(new THREE.LineLoop(track(new THREE.BufferGeometry().setFromPoints(points)), gridMaterial))
  }
  for (let lon = 0; lon < 360; lon += 15) {
    const points: THREE.Vector3[] = []
    for (let i = 0; i <= 64; i++) {
      const lat = -90 + (i / 64) * 180
      points.push(latLonToVector3(lat, lon, R))
    }
    group.add(new THREE.Line(track(new THREE.BufferGeometry().setFromPoints(points)), gridMaterial))
  }

  const icoSource = track(new THREE.IcosahedronGeometry(R + 0.8, 3))
  const ico = new THREE.LineSegments(
    track(new THREE.WireframeGeometry(icoSource)),
    trackMaterial(
      new THREE.LineBasicMaterial({ color: 0x9af0ff, transparent: true, opacity: 0.24, blending: THREE.AdditiveBlending, depthWrite: false }),
    ),
  )
  group.add(ico)

  return group
}

function createNodes(group: THREE.Group) {
  const dotGeometry = track(new THREE.SphereGeometry(1.1, 10, 10))
  const dotMaterial = trackMaterial(new THREE.MeshBasicMaterial({ color: 0xe8fcff }))
  const hitGeometry = track(new THREE.SphereGeometry(4.5, 8, 8))
  const hitMaterial = trackMaterial(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }))
  const beamMaterial = trackMaterial(
    new THREE.LineBasicMaterial({ color: 0x6ceaff, transparent: true, opacity: 0.75 }),
  )

  HUBS.forEach(([lat, lon, label], index) => {
    const direction = latLonToVector3(lat, lon, 1)
    const surface = direction.clone().multiplyScalar(R)
    const highlight = index % 4 === 0

    const dot = new THREE.Mesh(dotGeometry, dotMaterial)
    dot.position.copy(surface)
    group.add(dot)

    const hit = new THREE.Mesh(hitGeometry, hitMaterial)
    hit.position.copy(surface)
    hit.userData.label = label
    hitTargets.push(hit)
    group.add(hit)

    const sprite = new THREE.Sprite(
      trackMaterial(
        new THREE.SpriteMaterial({
          map: glowTexture!,
          color: highlight ? 0xa4f2ff : 0x4fdcff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    sprite.position.copy(surface)
    const base = highlight ? 12 : 8
    sprite.scale.setScalar(base)
    group.add(sprite)
    nodeGlows.push({ sprite, phase: index * 0.6, base })

    const tip = direction.clone().multiplyScalar(R + (highlight ? 14 : 8))
    group.add(
      new THREE.Line(
        track(new THREE.BufferGeometry().setFromPoints([surface, tip])),
        beamMaterial,
      ),
    )
  })
}

function createArcs(group: THREE.Group) {
  const colorStart = new THREE.Color(0x8ef4ff)
  const colorEnd = new THREE.Color(0x3d8bff)

  ARCS.forEach(([from, to], i) => {
    const start = latLonToVector3(HUBS[from][0], HUBS[from][1], R)
    const end = latLonToVector3(HUBS[to][0], HUBS[to][1], R)
    const distance = start.distanceTo(end)
    const mid = start.clone().add(end).normalize().multiplyScalar(R + 10 + distance * 0.18)
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end)
    const points = curve.getPoints(64)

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
    group.add(
      new THREE.Line(
        geometry,
        trackMaterial(
          new THREE.LineBasicMaterial({
            vertexColors: true,
            transparent: true,
            opacity: 0.85,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      ),
    )

    const sprite = new THREE.Sprite(
      trackMaterial(
        new THREE.SpriteMaterial({
          map: glowTexture!,
          color: 0xffffff,
          transparent: true,
          opacity: 1,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    sprite.scale.setScalar(5.5)
    group.add(sprite)
    pulses.push({ sprite, curve, offset: i / ARCS.length, speed: 0.09 + (i % 5) * 0.017 })
  })
}

function createOrbits(group: THREE.Group) {
  const configs = [
    { rx: 92, ry: 26, tilt: [0.3, 0.2, 0.42], opacity: 0.65, color: 0x6ceaff, spin: 0.08 },
    { rx: 104, ry: 32, tilt: [-0.35, 0.6, -0.28], opacity: 0.38, color: 0x4fb4ff, spin: -0.06 },
    { rx: 82, ry: 22, tilt: [0.7, -0.4, 0.9], opacity: 0.3, color: 0x8ef4ff, spin: 0.05 },
  ]
  configs.forEach((config) => {
    const geometry = track(new THREE.TorusGeometry(1, 0.012, 6, 180))
    const ring = new THREE.Mesh(
      geometry,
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
    ring.scale.set(config.rx, config.ry, 1)
    ring.rotation.set(config.tilt[0], config.tilt[1], config.tilt[2])
    ring.userData.spin = config.spin
    group.add(ring)
  })
}

function createGround(group: THREE.Group) {
  const grid = new THREE.GridHelper(900, 36, 0x2fa8d8, 0x11557c)
  grid.position.y = -R - 52
  const gridMaterials = Array.isArray(grid.material) ? grid.material : [grid.material]
  gridMaterials.forEach((material) => {
    material.transparent = true
    material.opacity = 0.34
  })
  group.add(grid)

  const plane = new THREE.Mesh(
    track(new THREE.PlaneGeometry(900, 900)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        color: 0x0a3a5c,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      }),
    ),
  )
  plane.rotation.x = -Math.PI / 2
  plane.position.y = -R - 52.5
  group.add(plane)
}

function createRipples(group: THREE.Group) {
  for (let i = 0; i < 5; i++) {
    const radius = 50 + i * 30
    const ring = new THREE.Mesh(
      track(new THREE.RingGeometry(radius, radius + 1.6, 96)),
      trackMaterial(
        new THREE.MeshBasicMaterial({
          color: i % 2 === 0 ? 0x6ceaff : 0x3d8bff,
          transparent: true,
          opacity: 0.42 - i * 0.055,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    ring.rotation.x = -Math.PI / 2
    ring.position.y = -R - 51
    group.add(ring)
  }
}

function createBeam(group: THREE.Group) {
  beam = new THREE.Mesh(
    track(new THREE.PlaneGeometry(52, 150)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        map: beamTexture!,
        transparent: true,
        opacity: 0.7,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
    ),
  )
  beam.position.set(0, -R - 78, -4)
  group.add(beam)
}

function createLightTrails(group: THREE.Group) {
  const configs = [
    { points: [[-320, -R - 45, -120], [-160, -R - 47, -60], [0, -R - 48, -30], [180, -R - 50, -60], [340, -R - 52, -140]], color: 0x35dcff, width: 1.4 },
    { points: [[-340, -R - 48, -40], [-180, -R - 50, 10], [-20, -R - 51, 30], [140, -R - 50, 0], [320, -R - 49, -60]], color: 0x4f9dff, width: 1.1 },
    { points: [[-300, -R - 44, 60], [-140, -R - 46, 90], [40, -R - 47, 70], [200, -R - 49, 20], [340, -R - 50, -40]], color: 0x6ceaff, width: 0.9 },
  ]

  configs.forEach((config, i) => {
    const curve = new THREE.CatmullRomCurve3(config.points.map((p) => new THREE.Vector3(p[0], p[1], p[2])))
    const tube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 100, config.width, 6, false)),
      trackMaterial(
        new THREE.MeshBasicMaterial({
          color: config.color,
          transparent: true,
          opacity: 0.7,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    group.add(tube)

    for (let k = 0; k < 3; k++) {
      const sprite = new THREE.Sprite(
        trackMaterial(
          new THREE.SpriteMaterial({
            map: glowTexture!,
            color: k === 1 ? 0xffffff : config.color,
            transparent: true,
            opacity: 0.95,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          }),
        ),
      )
      sprite.scale.setScalar(k === 1 ? 10 : 7)
      group.add(sprite)
      trailPulses.push({ sprite, curve, offset: (k / 3 + i * 0.11) % 1, speed: 0.035 + i * 0.012 })
    }
  })
}

function createHexagons(group: THREE.Group) {
  const configs = [
    { x: 118, y: 70, z: -30, size: 22, opacity: 0.55 },
    { x: 158, y: 20, z: -60, size: 15, opacity: 0.42 },
    { x: 100, y: -30, z: -10, size: 18, opacity: 0.5 },
    { x: 175, y: -70, z: -80, size: 12, opacity: 0.36 },
    { x: 138, y: 105, z: -50, size: 10, opacity: 0.48 },
    { x: 82, y: 40, z: -70, size: 9, opacity: 0.4 },
    { x: 190, y: 55, z: -30, size: 13, opacity: 0.34 },
    { x: 122, y: -95, z: -60, size: 11, opacity: 0.42 },
    { x: 62, y: 92, z: -90, size: 14, opacity: 0.3 },
  ]

  configs.forEach((config, index) => {
    const points: THREE.Vector3[] = []
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2
      points.push(new THREE.Vector3(Math.cos(angle) * config.size, Math.sin(angle) * config.size, 0))
    }
    const hex = new THREE.LineLoop(
      track(new THREE.BufferGeometry().setFromPoints(points)),
      trackMaterial(
        new THREE.LineBasicMaterial({
          color: index % 3 === 0 ? 0x8ef4ff : 0x4fdcff,
          transparent: true,
          opacity: config.opacity,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    hex.position.set(config.x, config.y, config.z)
    hex.rotation.set(Math.random() * 0.6, Math.random() * 0.6, Math.random() * Math.PI)
    hex.userData = { phase: index * 0.8, baseY: config.y, spin: (index % 2 ? 1 : -1) * (0.05 + index * 0.008) }
    group.add(hex)
  })

  const ring = new THREE.Mesh(
    track(new THREE.TorusGeometry(1, 0.02, 6, 96)),
    trackMaterial(
      new THREE.MeshBasicMaterial({
        color: 0x4fdcff,
        transparent: true,
        opacity: 0.3,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )
  ring.scale.set(38, 12, 1)
  ring.position.set(140, 88, -60)
  ring.rotation.set(0.4, 0.2, 0.3)
  group.add(ring)
}

function createBokeh(): THREE.Group {
  const group = new THREE.Group()
  const colors = [0x35dcff, 0x6ceaff, 0x4f9dff, 0x8ef4ff]
  for (let i = 0; i < 18; i++) {
    const sprite = new THREE.Sprite(
      trackMaterial(
        new THREE.SpriteMaterial({
          map: glowTexture!,
          color: colors[i % colors.length],
          transparent: true,
          opacity: 0.04 + Math.random() * 0.05,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    )
    sprite.scale.setScalar(28 + Math.random() * 56)
    sprite.position.set(-240 + Math.random() * 480, -140 + Math.random() * 280, -170 + Math.random() * 240)
    sprite.userData = {
      baseY: sprite.position.y,
      phase: Math.random() * Math.PI * 2,
      speed: 0.3 + Math.random() * 0.5,
    }
    group.add(sprite)
  }
  return group
}

function createParticleNetwork(): ParticleNetwork {
  const count = 110
  const positions: THREE.Vector3[] = []
  const velocities: THREE.Vector3[] = []
  for (let i = 0; i < count; i++) {
    positions.push(
      new THREE.Vector3(
        -190 + Math.random() * 380,
        -120 + Math.random() * 250,
        -130 + Math.random() * 260,
      ),
    )
    velocities.push(
      new THREE.Vector3(
        (Math.random() - 0.5) * 0.16,
        (Math.random() - 0.5) * 0.12,
        (Math.random() - 0.5) * 0.12,
      ),
    )
  }

  const pairs: Array<[number, number]> = []
  const threshold = 56
  for (let i = 0; i < count; i++) {
    for (let j = i + 1; j < count; j++) {
      if (positions[i].distanceTo(positions[j]) < threshold) pairs.push([i, j])
      if (pairs.length >= 420) break
    }
    if (pairs.length >= 420) break
  }

  const lineAttr = new THREE.BufferAttribute(new Float32Array(pairs.length * 6), 3)
  const lineGeometry = track(new THREE.BufferGeometry())
  lineGeometry.setAttribute('position', lineAttr)
  const lines = new THREE.LineSegments(
    lineGeometry,
    trackMaterial(
      new THREE.LineBasicMaterial({
        color: 0x3fc9ff,
        transparent: true,
        opacity: 0.24,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      }),
    ),
  )

  const pointAttr = new THREE.BufferAttribute(new Float32Array(count * 3), 3)
  positions.forEach((p, i) => {
    pointAttr.setXYZ(i, p.x, p.y, p.z)
  })
  const pointGeometry = track(new THREE.BufferGeometry())
  pointGeometry.setAttribute('position', pointAttr)
  const points = new THREE.Points(
    pointGeometry,
    trackMaterial(
      new THREE.PointsMaterial({
        color: 0x9cecff,
        size: 2.4,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        sizeAttenuation: true,
      }),
    ),
  )

  return { points, lines, positions, velocities, pairs, lineAttr, pointAttr }
}

function updateParticleNetwork(net: ParticleNetwork, delta: number) {
  const step = Math.min(delta, 0.05) * 60
  net.positions.forEach((p, i) => {
    const v = net.velocities[i]
    p.addScaledVector(v, step)
    if (p.x < -200 || p.x > 200) v.x *= -1
    if (p.y < -130 || p.y > 130) v.y *= -1
    if (p.z < -140 || p.z > 140) v.z *= -1
    net.pointAttr.setXYZ(i, p.x, p.y, p.z)
  })
  net.pointAttr.needsUpdate = true

  const arr = net.lineAttr.array as Float32Array
  net.pairs.forEach(([i, j], k) => {
    const a = net.positions[i]
    const b = net.positions[j]
    arr[k * 6] = a.x
    arr[k * 6 + 1] = a.y
    arr[k * 6 + 2] = a.z
    arr[k * 6 + 3] = b.x
    arr[k * 6 + 4] = b.y
    arr[k * 6 + 5] = b.z
  })
  net.lineAttr.needsUpdate = true
}

function createStarfield(): THREE.Points {
  const positions: number[] = []
  for (let i = 0; i < 1100; i++) {
    const radius = 160 + Math.random() * 320
    const theta = Math.random() * Math.PI * 2
    const phi = Math.acos(2 * Math.random() - 1)
    positions.push(
      radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi) * 0.75,
      radius * Math.sin(phi) * Math.sin(theta),
    )
  }
  const geometry = track(new THREE.BufferGeometry())
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  return new THREE.Points(
    geometry,
    trackMaterial(
      new THREE.PointsMaterial({
        color: 0xa0e8ff,
        size: 1.9,
        transparent: true,
        opacity: 0.7,
        sizeAttenuation: true,
        depthWrite: false,
      }),
    ),
  )
}

function onPointerDown(event: PointerEvent) {
  dragging = true
  lastPointer = { x: event.clientX, y: event.clientY }
  velocity = { x: 0, y: 0 }
  lastInteract = performance.now()
  container.value?.classList.add('is-dragging')
}

function onPointerMove(event: PointerEvent) {
  const rect = container.value?.getBoundingClientRect()
  if (!rect) return
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
  pointer.y = -(((event.clientY - rect.top) / rect.height) * 2 - 1)

  if (dragging) {
    const dx = event.clientX - lastPointer.x
    const dy = event.clientY - lastPointer.y
    lastPointer = { x: event.clientX, y: event.clientY }
    if (globe) {
      globe.rotation.y += dx * 0.006
      globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + dy * 0.004, -0.7, 0.7)
    }
    velocity = { x: dx * 0.006, y: dy * 0.004 }
    lastInteract = performance.now()
    return
  }

  if (!camera || !globe) return
  globe.updateMatrixWorld(true)
  raycaster.setFromCamera(pointer, camera)
  const hit = raycaster.intersectObjects(hitTargets, false)[0]
  const next = hit ? (hit.object as THREE.Mesh) : null
  if (next !== hovered) {
    hovered = next
    hoverLabel.value = next ? String(next.userData.label) : ''
  }
  if (hovered) {
    tooltip.value = { x: event.clientX - rect.left, y: event.clientY - rect.top }
  }
}

function onPointerUp() {
  dragging = false
  container.value?.classList.remove('is-dragging')
}

function onPointerLeave() {
  onPointerUp()
  hovered = null
  hoverLabel.value = ''
  pointer.set(0, 0)
}

function onWheel(event: WheelEvent) {
  event.preventDefault()
  lastInteract = performance.now()
  if (!camera) return
  camera.position.z = THREE.MathUtils.clamp(camera.position.z + event.deltaY * 0.09, 280, 460)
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
  if (!scene || !camera || !renderer) return

  const delta = Math.min(clock?.getDelta() ?? 0.016, 0.05)
  const elapsed = clock?.getElapsedTime() ?? 0
  const idle = performance.now() - lastInteract > 2500

  if (globe) {
    if (!dragging) {
      if (Math.abs(velocity.x) > 0.0001 || Math.abs(velocity.y) > 0.0001) {
        globe.rotation.y += velocity.x
        globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + velocity.y, -0.7, 0.7)
        velocity.x *= 0.93
        velocity.y *= 0.93
      } else if (idle) {
        globe.rotation.y += delta * 0.1
      }
    }
  }

  orbitGroup?.children.forEach((child) => {
    child.rotation.z += delta * Number(child.userData.spin ?? 0.05)
  })

  hexGroup?.children.forEach((child) => {
    const spin = Number(child.userData.spin ?? 0.05)
    child.rotation.y += delta * spin
    child.rotation.z += delta * spin * 0.4
    child.position.y = Number(child.userData.baseY) + Math.sin(elapsed * 0.7 + Number(child.userData.phase)) * 7
  })

  if (beam) {
    ;(beam.material as THREE.MeshBasicMaterial).opacity = 0.5 + (Math.sin(elapsed * 1.8) + 1) * 0.16
  }

  pulses.forEach((pulse) => {
    pulse.sprite.position.copy(pulse.curve.getPoint((pulse.offset + elapsed * pulse.speed) % 1))
  })

  trailPulses.forEach((pulse) => {
    pulse.sprite.position.copy(pulse.curve.getPoint((pulse.offset + elapsed * pulse.speed) % 1))
  })

  nodeGlows.forEach((node, i) => {
    const wave = Math.sin(elapsed * 2.4 + node.phase)
    let scale = node.base + wave * (node.base * 0.24)
    if (hovered && hitTargets[i] === hovered) scale = node.base * 2 + wave
    node.sprite.scale.setScalar(scale)
  })

  bokehGroup?.children.forEach((child) => {
    child.position.y = Number(child.userData.baseY) + Math.sin(elapsed * Number(child.userData.speed) + Number(child.userData.phase)) * 11
  })

  if (particleNet) updateParticleNetwork(particleNet, delta)

  if (starfield) starfield.rotation.y += delta * 0.006

  camera.position.x += (pointer.x * 8 - camera.position.x) * 0.03
  camera.position.y += (62 + pointer.y * 6 - camera.position.y) * 0.03
  camera.lookAt(-40, -12, 0)

  renderer.render(scene, camera)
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
  const el = container.value
  if (el) {
    el.removeEventListener('pointerdown', onPointerDown)
    el.removeEventListener('pointermove', onPointerMove)
    el.removeEventListener('pointerup', onPointerUp)
    el.removeEventListener('pointerleave', onPointerLeave)
    el.removeEventListener('wheel', onWheel)
  }

  geometries.forEach((geometry) => geometry.dispose())
  materials.forEach((material) => material.dispose())
  glowTexture?.dispose()
  beamTexture?.dispose()
  renderer?.dispose()
  if (renderer?.domElement.parentNode) {
    renderer.domElement.parentNode.removeChild(renderer.domElement)
  }
  renderer = null
  scene = null
  camera = null
  globe = null
  orbitGroup = null
  hexGroup = null
  rippleGroup = null
  lightTrails = null
  bokehGroup = null
  particleNet = null
  starfield = null
  beam = null
}

onMounted(() => {
  if (!container.value) return

  glowTexture = createGlowTexture()
  beamTexture = createBeamTexture()
  clock = new THREE.Clock()
  lastInteract = 0

  scene = new THREE.Scene()
  scene.fog = new THREE.FogExp2(0x082544, 0.0012)

  camera = new THREE.PerspectiveCamera(42, 1, 1, 2200)
  camera.position.set(0, 62, 400)
  camera.lookAt(-40, -12, 0)

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setClearColor(0x000000, 0)
  renderer.domElement.className = 'globe-canvas'
  container.value.appendChild(renderer.domElement)

  const world = new THREE.Group()
  world.position.set(-92, 8, 0)
  scene.add(world)

  globe = createGlobe()
  world.add(globe)
  createNodes(globe)
  createArcs(globe)

  orbitGroup = new THREE.Group()
  createOrbits(orbitGroup)
  globe.add(orbitGroup)

  rippleGroup = new THREE.Group()
  createRipples(rippleGroup)
  world.add(rippleGroup)

  createBeam(world)
  createGround(world)

  lightTrails = new THREE.Group()
  createLightTrails(lightTrails)
  world.add(lightTrails)

  hexGroup = new THREE.Group()
  createHexagons(hexGroup)
  hexGroup.position.set(60, 0, 0)
  scene.add(hexGroup)

  particleNet = createParticleNetwork()
  scene.add(particleNet.lines)
  scene.add(particleNet.points)

  bokehGroup = createBokeh()
  scene.add(bokehGroup)

  starfield = createStarfield()
  scene.add(starfield)

  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(container.value)
  const el = container.value
  el.addEventListener('pointerdown', onPointerDown)
  el.addEventListener('pointermove', onPointerMove, { passive: true })
  el.addEventListener('pointerup', onPointerUp)
  el.addEventListener('pointerleave', onPointerLeave)
  el.addEventListener('wheel', onWheel, { passive: false })
  document.addEventListener('visibilitychange', onVisibilityChange)

  resize()
  animate()
})

onBeforeUnmount(dispose)
</script>

<style scoped lang="scss">
.login-globe {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: grab;
  touch-action: none;

  &.is-dragging {
    cursor: grabbing;
  }

  :deep(.globe-canvas) {
    display: block;
    width: 100%;
    height: 100%;
  }

  .globe-tooltip {
    position: absolute;
    z-index: 5;
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 7px 12px;
    transform: translate(14px, -50%);
    border: 1px solid rgba(53, 220, 255, 0.42);
    border-radius: 4px;
    background: rgba(6, 24, 44, 0.88);
    box-shadow: 0 0 20px rgba(53, 220, 255, 0.2), inset 0 0 12px rgba(53, 220, 255, 0.08);
    color: #dff8ff;
    font-size: 13px;
    white-space: nowrap;
    pointer-events: none;
    backdrop-filter: blur(6px);

    .tip-dot {
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #35dcff;
      box-shadow: 0 0 8px #35dcff;
    }

    .tip-name {
      font-weight: 600;
      letter-spacing: 0.5px;
    }

    .tip-sub {
      padding-left: 8px;
      border-left: 1px solid rgba(53, 220, 255, 0.25);
      color: #6e9dbb;
      font-size: 11px;
    }
  }
}

.globe-tip-enter-active,
.globe-tip-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.globe-tip-enter-from,
.globe-tip-leave-to {
  opacity: 0;
  transform: translate(6px, -50%);
}
</style>
