import { useEffect, useRef } from 'react';
import { AccessibilityInfo, PanResponder, StyleSheet, View, type ViewStyle } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import { tap } from '@/lib/haptics';
import { t } from '@/lib/i18n';
import { colors } from '@/lib/theme';

// A small 3D globe for the welcome tour: your home pin, the people in your
// circle joined to it by arcs, a pulse travelling along each arc. Drag to
// spin it; let go and it coasts to a stop, then turns slowly by itself
// (not with Reduce Motion on). Drawn with three.js on expo-gl, so it runs
// in Expo Go, on a phone build and on the web.

type Props = { size: number; style?: ViewStyle };

const MEMBERS: { lat: number; lon: number; color: string }[] = [
  { lat: 51.5, lon: -0.1, color: '#e07a5f' },
  { lat: 27.7, lon: 85.3, color: '#d9a404' },
  { lat: -33.9, lon: 151.2, color: '#7b6cd9' },
  { lat: 19.4, lon: -99.1, color: '#3d8bd4' },
];
const HOME = { lat: 35.8, lon: -90.7 };

function onSphere(lat: number, lon: number, r = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

// round dots instead of square points, without a canvas or an image file
function dotTexture() {
  const n = 32;
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const d = Math.hypot(x - n / 2 + 0.5, y - n / 2 + 0.5) / (n / 2);
      const a = Math.max(0, Math.min(1, (1 - d) * 3));
      const i = (y * n + x) * 4;
      data[i] = data[i + 1] = data[i + 2] = 255;
      data[i + 3] = Math.round(a * 255);
    }
  const tex = new THREE.DataTexture(data, n, n);
  tex.needsUpdate = true;
  return tex;
}

export function CircleGlobe({ size, style }: Props) {
  const spin = useRef({ x: 0.35, y: -0.6, vx: 0, vy: 0, dragging: false, lastDx: 0, lastDy: 0 });
  const frame = useRef<number | null>(null);
  const reduceMotion = useRef(false);

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled().then((v) => (reduceMotion.current = v)).catch(() => {});
    return () => {
      if (frame.current != null) cancelAnimationFrame(frame.current);
    };
  }, []);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: () => {
        spin.current.dragging = true;
        spin.current.vx = spin.current.vy = 0;
        tap();
      },
      onPanResponderMove: (_e, g) => {
        const s = spin.current;
        s.vy = (g.dx - s.lastDx) * 0.01;
        s.vx = (g.dy - s.lastDy) * 0.01;
        s.y += s.vy;
        s.x = Math.max(-1.1, Math.min(1.1, s.x + s.vx));
        s.lastDx = g.dx;
        s.lastDy = g.dy;
      },
      onPanResponderRelease: () => {
        const s = spin.current;
        s.dragging = false;
        s.lastDx = s.lastDy = 0;
      },
      onPanResponderTerminate: () => {
        const s = spin.current;
        s.dragging = false;
        s.lastDx = s.lastDy = 0;
      },
    }),
  ).current;

  function onContextCreate(gl: ExpoWebGLRenderingContext) {
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const canvas = { width: w, height: h, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: h, getContext: () => gl };
    const renderer = new THREE.WebGLRenderer({ canvas: canvas as unknown as HTMLCanvasElement, context: gl as unknown as WebGL2RenderingContext, antialias: true, alpha: true });
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, w / h, 0.1, 50);
    camera.position.set(0, 0, 4.4);

    const globe = new THREE.Group();
    scene.add(globe);

    // a thin outline that stays facing you, so the globe reads on any page colour
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.012, 96),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(colors.accent as string), transparent: true, opacity: 0.35 }),
    );
    scene.add(rim);

    // a solid core hides the dots on the far side
    globe.add(new THREE.Mesh(new THREE.SphereGeometry(0.985, 48, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(colors.tint as string) })));

    // evenly spread dots (a Fibonacci sphere)
    const N = 1600;
    const pts = new Float32Array(N * 3);
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < N; i++) {
      const y = 1 - (i / (N - 1)) * 2;
      const r = Math.sqrt(1 - y * y);
      pts[i * 3] = Math.cos(golden * i) * r;
      pts[i * 3 + 1] = y;
      pts[i * 3 + 2] = Math.sin(golden * i) * r;
    }
    const dotGeo = new THREE.BufferGeometry();
    dotGeo.setAttribute('position', new THREE.BufferAttribute(pts, 3));
    const dots = new THREE.Points(
      dotGeo,
      new THREE.PointsMaterial({ color: new THREE.Color(colors.accent as string), size: 0.034, map: dotTexture(), transparent: true, opacity: 0.5, depthWrite: false }),
    );
    globe.add(dots);

    const accent = new THREE.Color(colors.accent as string);
    const home = onSphere(HOME.lat, HOME.lon, 1.0);
    const homeDot = new THREE.Mesh(new THREE.SphereGeometry(0.055, 20, 20), new THREE.MeshBasicMaterial({ color: accent }));
    homeDot.position.copy(home);
    globe.add(homeDot);

    // a ring that keeps rippling out from home
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.075, 40), new THREE.MeshBasicMaterial({ color: accent, transparent: true, side: THREE.DoubleSide }));
    ring.position.copy(home.clone().multiplyScalar(1.002));
    ring.lookAt(home.clone().multiplyScalar(2));
    globe.add(ring);

    const travellers: { curve: THREE.QuadraticBezierCurve3; dot: THREE.Mesh; offset: number }[] = [];
    MEMBERS.forEach((m, i) => {
      const p = onSphere(m.lat, m.lon, 1.0);
      const col = new THREE.Color(m.color);
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 20, 20), new THREE.MeshBasicMaterial({ color: col }));
      dot.position.copy(p);
      globe.add(dot);
      const mid = home.clone().add(p).multiplyScalar(0.5);
      mid.setLength(1 + home.distanceTo(p) * 0.28);
      const curve = new THREE.QuadraticBezierCurve3(home, mid, p);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.006, 6, false), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.7 }));
      globe.add(tube);
      const packet = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), new THREE.MeshBasicMaterial({ color: col }));
      globe.add(packet);
      travellers.push({ curve, dot: packet, offset: i / MEMBERS.length });
    });

    let last = Date.now();
    const render = () => {
      frame.current = requestAnimationFrame(render);
      const now = Date.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const s = spin.current;
      if (!s.dragging) {
        s.y += s.vy;
        s.x = Math.max(-1.1, Math.min(1.1, s.x + s.vx));
        s.vy *= 0.94;
        s.vx *= 0.94;
        if (!reduceMotion.current && Math.abs(s.vy) < 0.001) s.y += dt * 0.18;
        s.x += (0.35 - s.x) * dt * 0.6; // settle back to a gentle tilt
      }
      globe.rotation.set(s.x, s.y, 0);

      const t = reduceMotion.current ? 0.6 : (now / 2600) % 1;
      ring.scale.setScalar(1 + t * 3.2);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - t);
      travellers.forEach((tr) => {
        const u = reduceMotion.current ? 0.5 : ((now / 2200 + tr.offset) % 1);
        tr.dot.position.copy(tr.curve.getPoint(u));
      });

      renderer.render(scene, camera);
      (gl as unknown as { endFrameEXP?: () => void }).endFrameEXP?.();
    };
    render();
  }

  return (
    <View
      style={[{ width: size, height: size }, style]}
      {...pan.panHandlers}
      accessible
      accessibilityRole="image"
      accessibilityLabel={t('A globe with your home and the people in your circle, joined by lines. Drag to spin it.')}
    >
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
    </View>
  );
}
