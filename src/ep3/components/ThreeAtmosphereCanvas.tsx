import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface ThreeAtmosphereCanvasProps {
  mood: 'cold' | 'warm' | 'dread' | 'sacred'
  /** 0..1 progress of exorcism appeasement — smoothly transitions particles from cold blue to warm gold */
  calmness?: number
  /** Show central rotating 3D seal torus ring inside the Sanctum ritual */
  showSealRing?: boolean
  /** Shared pointer ref (-1..1) so mouse tracking never triggers React re-renders */
  pointerRef: React.MutableRefObject<{ x: number; y: number }>
}

function createSoftParticleTexture(): THREE.CanvasTexture {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')!
  const grad = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  grad.addColorStop(0, 'rgba(255, 255, 255, 1.0)')
  grad.addColorStop(0.28, 'rgba(255, 248, 232, 0.85)')
  grad.addColorStop(0.62, 'rgba(255, 230, 190, 0.28)')
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export const ThreeAtmosphereCanvas: React.FC<ThreeAtmosphereCanvasProps> = ({
  mood,
  calmness = 0,
  showSealRing = false,
  pointerRef,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useRef({ mood, calmness, showSealRing })
  stateRef.current = { mood, calmness, showSealRing }

  useEffect(() => {
    const container = mountRef.current
    if (!container) return

    let renderer: THREE.WebGLRenderer | null = null
    try {
      renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' })
    } catch {
      return // Graceful fallback if WebGL unavailable
    }

    const scene = new THREE.Scene()
    const initW = Math.max(1, container.clientWidth)
    const initH = Math.max(1, container.clientHeight)
    const camera = new THREE.PerspectiveCamera(50, initW / initH, 0.1, 100)
    camera.position.z = 8.8

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(initW, initH)
    container.appendChild(renderer.domElement)

    // Soft circular bokeh/ember texture (eliminates hard square pixels!)
    const spriteTex = createSoftParticleTexture()

    // Two layered particle depths: fine background motes + closer luminous embers
    const count = 240
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const driftAmp = new Float32Array(count)
    const phases = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18
      positions[i * 3 + 1] = (Math.random() - 0.5) * 11
      positions[i * 3 + 2] = (Math.random() - 0.5) * 9
      speeds[i] = 0.28 + Math.random() * 0.55 // units/sec (delta-time safe!)
      driftAmp[i] = 0.16 + Math.random() * 0.34
      phases[i] = Math.random() * Math.PI * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const mat = new THREE.PointsMaterial({
      color: 0xfcd34d,
      map: spriteTex,
      size: 0.26,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geo, mat)
    scene.add(points)

    // Delicate 3D concentric seal rings visible inside the Sanctum ritual
    const ringGroup = new THREE.Group()
    const outerMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.34 })
    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.022, 16, 88), outerMat)

    const innerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42 })
    const innerRing = new THREE.Mesh(new THREE.TorusGeometry(1.56, 0.016, 16, 72), innerMat)
    innerRing.rotation.x = Math.PI * 0.26

    const haloMat = new THREE.MeshBasicMaterial({
      color: 0x60a5fa,
      transparent: true,
      opacity: 0.14,
      wireframe: true,
    })
    const coreOrb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 24), haloMat)
    ringGroup.add(outerRing, innerRing, coreOrb)
    scene.add(ringGroup)

    const coldColor = new THREE.Color(0x93c5fd)
    const dreadColor = new THREE.Color(0x64748b)
    const warmColor = new THREE.Color(0xfbbf24)
    const sacredColor = new THREE.Color(0xfef3c7)
    const targetColor = new THREE.Color()

    const handleResize = () => {
      if (!renderer || !container) return
      const w = Math.max(1, container.clientWidth)
      const h = Math.max(1, container.clientHeight)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      renderer.setSize(w, h)
    }

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null
    ro?.observe(container)
    window.addEventListener('resize', handleResize)

    let rafId = 0
    let lastTime = performance.now()
    let elapsed = 0

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000))
      lastTime = now
      elapsed += dt

      const st = stateRef.current
      const p = pointerRef.current

      // Smooth frame-rate-independent camera damping (silky natural inertia)
      const camLerp = 1 - Math.exp(-dt * 4.2)
      camera.position.x += (p.x * 0.65 - camera.position.x) * camLerp
      camera.position.y += (-p.y * 0.42 - camera.position.y) * camLerp
      camera.lookAt(0, 0, 0)

      // Smooth floating ember / incense rise & gentle horizontal sine drift
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      const speedMult = st.mood === 'dread' ? 0.55 : st.mood === 'sacred' ? 0.85 : 1.0
      for (let i = 0; i < count; i++) {
        const xIdx = i * 3
        const yIdx = xIdx + 1
        arr[yIdx] += speeds[i] * speedMult * dt
        arr[xIdx] += Math.sin(elapsed * 0.65 + phases[i]) * driftAmp[i] * dt
        if (arr[yIdx] > 5.8) arr[yIdx] = -5.8
        if (arr[xIdx] > 9.4) arr[xIdx] = -9.4
        if (arr[xIdx] < -9.4) arr[xIdx] = 9.4
      }
      posAttr.needsUpdate = true

      // Smooth color transition based on room mood & exorcism calmness
      const colorLerp = 1 - Math.exp(-dt * 2.4)
      if (st.mood === 'sacred') {
        targetColor.copy(coldColor).lerp(sacredColor, Math.max(0, Math.min(1, st.calmness)))
        mat.opacity = 0.54 + st.calmness * 0.24
        mat.size = 0.28 + st.calmness * 0.08
      } else if (st.mood === 'dread') {
        targetColor.copy(dreadColor).lerp(coldColor, 0.35)
        mat.opacity = 0.44
        mat.size = 0.22
      } else if (st.mood === 'warm') {
        targetColor.copy(warmColor)
        mat.opacity = 0.52
        mat.size = 0.26
      } else {
        targetColor.copy(coldColor)
        mat.opacity = 0.46
        mat.size = 0.24
      }
      mat.color.lerp(targetColor, colorLerp)

      ringGroup.visible = st.showSealRing
      if (st.showSealRing) {
        const spin = 0.22 + (1 - st.calmness) * 0.32
        outerRing.rotation.z += spin * dt
        outerRing.rotation.x = Math.sin(elapsed * 0.45) * 0.22
        innerRing.rotation.y -= 0.42 * dt
        innerRing.rotation.z += 0.16 * dt
        coreOrb.rotation.y += 0.55 * dt
        const breathe = 0.94 + Math.sin(elapsed * 1.6) * 0.06
        coreOrb.scale.set(breathe, breathe, breathe)
        outerMat.color.lerp(targetColor, colorLerp)
        haloMat.color.lerp(targetColor, colorLerp)
      }

      renderer!.render(scene, camera)
    }
    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      ro?.disconnect()
      window.removeEventListener('resize', handleResize)
      spriteTex.dispose()
      geo.dispose()
      mat.dispose()
      outerRing.geometry.dispose()
      outerMat.dispose()
      innerRing.geometry.dispose()
      innerMat.dispose()
      coreOrb.geometry.dispose()
      haloMat.dispose()
      renderer?.dispose()
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [pointerRef])

  return <div ref={mountRef} className="ep3-three-layer" aria-hidden="true" />
}
