import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import { GLView, type ExpoWebGLRenderingContext } from 'expo-gl';
import * as THREE from 'three';
import { approachAngle } from '@/lib/findThem';
import { colors } from '@/lib/theme';

// The 3D arrow on the "Find them" screen: a solid arrow floating over a
// compass dial, seen at an angle. The dial turns with the phone (its notch
// is north); the arrow swings to point at the person, and glows and pulses
// once you're facing them. Angles come in through props but are read from
// refs, so the 60 fps scene never re-renders React.

type Props = {
  /** where they are, degrees from straight ahead (-180..180, + is right) */
  relative: number;
  /** which way the phone points, degrees from north; null if unknown */
  heading: number | null;
  aligned: boolean;
  size: number;
};

function arrowShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 1.0);
  s.lineTo(0.62, -0.55);
  s.lineTo(0, -0.22);
  s.lineTo(-0.62, -0.55);
  s.closePath();
  return s;
}

export function FindArrow({ relative, heading, aligned, size }: Props) {
  const target = useRef({ relative, heading: heading ?? 0, aligned });
  target.current = { relative, heading: heading ?? 0, aligned };
  const frame = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (frame.current != null) cancelAnimationFrame(frame.current);
    },
    [],
  );

  function onContextCreate(gl: ExpoWebGLRenderingContext) {
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    const canvas = { width: w, height: h, style: {}, addEventListener: () => {}, removeEventListener: () => {}, clientHeight: h, getContext: () => gl };
    const renderer = new THREE.WebGLRenderer({ canvas: canvas as unknown as HTMLCanvasElement, context: gl as unknown as WebGL2RenderingContext, antialias: true, alpha: true });
    renderer.setPixelRatio(1);
    renderer.setSize(w, h, false);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 50);
    camera.position.set(0, 3.6, 3.1);
    camera.lookAt(0, -0.1, 0);

    scene.add(new THREE.AmbientLight(0xffffff, 1.4));
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(-2, 5, 3);
    scene.add(sun);

    const accent = new THREE.Color(colors.accent as string);
    const muted = new THREE.Color(colors.muted as string);
    const line = new THREE.Color(colors.inputBorder as string);

    // the dial: a ring of ticks, longer every 30 degrees, and a notch for north
    const dial = new THREE.Group();
    scene.add(dial);
    const flat = (m: THREE.Object3D) => {
      m.rotation.x = -Math.PI / 2;
      return m;
    };
    dial.add(flat(new THREE.Mesh(new THREE.RingGeometry(1.48, 1.52, 128), new THREE.MeshBasicMaterial({ color: line, side: THREE.DoubleSide }))));
    for (let i = 0; i < 72; i++) {
      const major = i % 6 === 0;
      const len = major ? 0.16 : 0.07;
      const tick = new THREE.Mesh(new THREE.BoxGeometry(major ? 0.035 : 0.022, 0.01, len), new THREE.MeshBasicMaterial({ color: major ? muted : line }));
      const a = (i / 72) * Math.PI * 2;
      const r = 1.38 - len / 2;
      tick.position.set(Math.sin(a) * r, 0, -Math.cos(a) * r);
      tick.rotation.y = -a;
      dial.add(tick);
    }
    const north = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 3), new THREE.MeshBasicMaterial({ color: new THREE.Color(colors.danger as string) }));
    north.rotation.x = -Math.PI / 2;
    north.position.set(0, 0, -1.68);
    dial.add(north);

    // a soft shadow under the arrow
    const shadow = flat(new THREE.Mesh(new THREE.CircleGeometry(0.75, 48), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08 })));
    shadow.position.y = -0.01;
    scene.add(shadow);

    // the arrow: an extruded, bevelled chevron lying flat, tip pointing away
    const arrowMat = new THREE.MeshStandardMaterial({ color: accent, roughness: 0.35, metalness: 0.1, emissive: accent, emissiveIntensity: 0 });
    const geo = new THREE.ExtrudeGeometry(arrowShape(), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 3 });
    geo.center();
    const arrowMesh = new THREE.Mesh(geo, arrowMat);
    arrowMesh.rotation.x = -Math.PI / 2;
    const arrow = new THREE.Group();
    arrow.add(arrowMesh);
    scene.add(arrow);

    let shownRel = target.current.relative;
    let shownHeading = target.current.heading;
    const start = Date.now();
    const render = () => {
      frame.current = requestAnimationFrame(render);
      const t = (Date.now() - start) / 1000;
      const goal = target.current;
      shownRel = approachAngle(shownRel, goal.relative, 0.14);
      shownHeading = approachAngle(shownHeading, goal.heading, 0.14);
      dial.rotation.y = (shownHeading * Math.PI) / 180;
      arrow.rotation.y = (-shownRel * Math.PI) / 180;
      arrow.position.y = 0.32 + Math.sin(t * 2.2) * 0.05;
      const pulse = goal.aligned ? 0.86 + Math.sin(t * 6) * 0.035 : 0.8;
      arrow.scale.setScalar(pulse);
      arrowMat.emissiveIntensity += ((goal.aligned ? 0.45 : 0) - arrowMat.emissiveIntensity) * 0.15;
      shadow.scale.setScalar(1 - (arrow.position.y - 0.32) * 0.8);
      renderer.render(scene, camera);
      (gl as unknown as { endFrameEXP?: () => void }).endFrameEXP?.();
    };
    render();
  }

  return (
    <View style={{ width: size, height: size }} pointerEvents="none">
      <GLView style={StyleSheet.absoluteFill} onContextCreate={onContextCreate} />
    </View>
  );
}
