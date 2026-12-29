import React, { useEffect, useRef } from 'react'
import * as THREE from 'three'

interface ThreeAtmosphereCanvasProps {
  mood: 'cold' | 'warm' | 'dread' | 'sacred'
  /** 0..1 progress of exorcism appeasement — smoothly transitions particles from cold blue to warm gold */
  calmness?: number
  /** Show central rotating 3D seal torus ring inside the Sanctum ritual */
  showSealRing?: boolean
  pointerX: number // -1..1
  pointerY: number // -1..1
}

export const ThreeAtmosphereCanvas: React.FC<ThreeAtmosphereCanvasProps> = ({
  mood,
  calmness = 0,
  showSealRing = false,
  pointerX,
  pointerY,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null)
  const stateRef = useRef({ mood, calmness, showSealRing, pointerX, pointerY })
  stateRef.current = { mood, calmness, showSealRing, pointerX, pointerY }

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
    const camera = new THREE.PerspectiveCamera(52, container.clientWidth / Math.max(1, container.clientHeight), 0.1, 100)
    camera.position.z = 8.5

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setSize(container.clientWidth, container.clientHeight)
    container.appendChild(renderer.domElement)

    // Floating 3D spirit motes / incense embers / dust particles
    const count = 260
    const positions = new Float32Array(count * 3)
    const speeds = new Float32Array(count)
    const phases = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 18
      positions[i * 3 + 1] = (Math.random() - 0.5) * 11
      positions[i * 3 + 2] = (Math.random() - 0.5) * 10
      speeds[i] = 0.004 + Math.random() * 0.011
      phases[i] = Math.random() * Math.PI * 2
    }

    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const mat = new THREE.PointsMaterial({
      color: 0xfcd34d,
      size: 0.095,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const points = new THREE.Points(geo, mat)
    scene.add(points)

    // Optional sacred/seal 3D wireframe torus rings (visible during Sanctum ritual!)
    const ringGroup = new THREE.Group()
    const outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.35, 0.025, 12, 72),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.36 })
    )
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.55, 0.018, 12, 60),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.42 })
    )
    innerRing.rotation.x = Math.PI * 0.25
    const coreOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.16, wireframe: true })
    )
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
    window.addEventListener('resize', handleResize)

    let rafId = 0
    let t = 0
    const animate = () => {
      rafId = requestAnimationFrame(animate)
      t += 0.012
      const st = stateRef.current

      // Smooth 3D camera parallax following pointer
      camera.position.x += (st.pointerX * 0.72 - camera.position.x) * 0.04
      camera.position.y += (-st.pointerY * 0.45 - camera.position.y) * 0.04
      camera.lookAt(0, 0, 0)

      // Update particle rise & gentle swirl
      const posAttr = geo.getAttribute('position') as THREE.BufferAttribute
      const arr = posAttr.array as Float32Array
      for (let i = 0; i < count; i++) {
        const yIdx = i * 3 + 1
        const xIdx = i * 3
        arr[yIdx] += speeds[i] * (st.mood === 'dread' ? 0.55 : 1.0)
        arr[xIdx] += Math.sin(t + phases[i]) * 0.004
        if (arr[yIdx] > 5.8) arr[yIdx] = -5.8
      }
      posAttr.needsUpdate = true

      // Color blend according to room mood & ritual calmness
      if (st.mood === 'sacred') {
        targetColor.copy(coldColor).lerp(sacredColor, Math.max(0, Math.min(1, st.calmness)))
        mat.opacity = 0.55 + st.calmness * 0.25
        mat.size = 0.11 + st.calmness * 0.03
      } else if (st.mood === 'dread') {
        targetColor.copy(dreadColor).lerp(coldColor, 0.35)
        mat.opacity = 0.48
        mat.size = 0.085
      } else if (st.mood === 'warm') {
        targetColor.copy(warmColor)
        mat.opacity = 0.5
        mat.size = 0.09
      } else {
        targetColor.copy(coldColor)
        mat.opacity = 0.45
        mat.size = 0.09
      }
      mat.color.lerp(targetColor, 0.05)

      ringGroup.visible = st.showSealRing
      if (st.showSealRing) {
        outerRing.rotation.z += 0.0045 + (1 - st.calmness) * 0.005
        outerRing.rotation.x = Math.sin(t * 0.4) * 0.2
        innerRing.rotation.y -= 0.008
        innerRing.rotation.z += 0.003
        coreOrb.rotation.y += 0.012
        const s = 0.92 + Math.sin(t * 1.4) * 0.08
        coreOrb.scale.set(s, s, s)
        ;(outerRing.material as THREE.MeshBasicMaterial).color.copy(targetColor)
        ;(coreOrb.material as THREE.MeshBasicMaterial).color.copy(targetColor)
      }

      renderer!.render(scene, camera)
    }
    animate()

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener('resize', handleResize)
      geo.dispose()
      mat.dispose()
      outerRing.geometry.dispose()
      innerRing.geometry.dispose()
      coreOrb.geometry.dispose()
      renderer?.dispose()
      if (renderer?.domElement && container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [])

  return <div ref={mountRef} className="ep3-three-layer" aria-hidden="true" />
}
