import * as THREE from "three";

const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const year = document.getElementById("year");
if (year) year.textContent = String(new Date().getFullYear());

const loader = document.getElementById("loader");
const loaderBar = document.getElementById("loader-bar");
const progressEl = document.getElementById("scroll-progress");

function setLoad(p) {
  if (loaderBar) loaderBar.style.width = `${Math.round(p * 100)}%`;
}

/* ----------------------------- 3D world ----------------------------- */
const canvas = document.getElementById("scene");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  alpha: true,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x040404, 0.035);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  100
);
camera.position.set(0, 0.2, 8.5);

const ambient = new THREE.AmbientLight(0xffffff, 0.35);
scene.add(ambient);
const key = new THREE.DirectionalLight(0xb2db31, 1.35);
key.position.set(4, 6, 5);
scene.add(key);
const fill = new THREE.PointLight(0x6ea8ff, 0.55, 40);
fill.position.set(-6, -2, 4);
scene.add(fill);

const root = new THREE.Group();
scene.add(root);

const lime = new THREE.Color(0xb2db31);
const ink = new THREE.Color(0x111111);

function makeTriangleRing(count, radius, size, y) {
  const group = new THREE.Group();
  const geo = new THREE.ConeGeometry(size, size * 1.6, 3);
  const matSolid = new THREE.MeshStandardMaterial({
    color: ink,
    metalness: 0.55,
    roughness: 0.35,
    flatShading: true,
  });
  const matWire = new THREE.MeshBasicMaterial({
    color: lime,
    wireframe: true,
    transparent: true,
    opacity: 0.85,
  });

  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2;
    const pivot = new THREE.Group();
    const solid = new THREE.Mesh(geo, matSolid.clone());
    const wire = new THREE.Mesh(geo, matWire.clone());
    wire.scale.setScalar(1.04);
    pivot.add(solid, wire);
    pivot.position.set(Math.cos(t) * radius, y, Math.sin(t) * radius);
    pivot.lookAt(0, y, 0);
    pivot.rotateZ(Math.PI);
    group.add(pivot);
  }
  return group;
}

const ringA = makeTriangleRing(10, 2.6, 0.42, 0.1);
const ringB = makeTriangleRing(7, 4.1, 0.55, -0.4);
ringB.rotation.x = 0.4;
root.add(ringA, ringB);

const coreGeo = new THREE.IcosahedronGeometry(1.15, 1);
const core = new THREE.Mesh(
  coreGeo,
  new THREE.MeshStandardMaterial({
    color: 0x0d0d0d,
    metalness: 0.7,
    roughness: 0.25,
    flatShading: true,
  })
);
const coreWire = new THREE.Mesh(
  coreGeo,
  new THREE.MeshBasicMaterial({
    color: lime,
    wireframe: true,
    transparent: true,
    opacity: 0.55,
  })
);
coreWire.scale.setScalar(1.02);
const coreGroup = new THREE.Group();
coreGroup.add(core, coreWire);
root.add(coreGroup);

const torus = new THREE.Mesh(
  new THREE.TorusGeometry(3.2, 0.035, 16, 160),
  new THREE.MeshBasicMaterial({ color: lime, transparent: true, opacity: 0.35 })
);
torus.rotation.x = Math.PI / 2.4;
root.add(torus);

const torus2 = new THREE.Mesh(
  new THREE.TorusGeometry(4.6, 0.02, 12, 180),
  new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.12 })
);
torus2.rotation.x = Math.PI / 3.1;
torus2.rotation.z = 0.4;
root.add(torus2);

/* Particles */
const COUNT = 1400;
const positions = new Float32Array(COUNT * 3);
for (let i = 0; i < COUNT; i++) {
  const r = 6 + Math.random() * 14;
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta) * 0.55;
  positions[i * 3 + 2] = r * Math.cos(phi);
}
const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
const particles = new THREE.Points(
  pGeo,
  new THREE.PointsMaterial({
    color: 0xb2db31,
    size: 0.035,
    transparent: true,
    opacity: 0.65,
    depthWrite: false,
    sizeAttenuation: true,
  })
);
scene.add(particles);

/* Video plane — reuse existing poster/video asset as atmospheric media */
const video = document.createElement("video");
video.src = "videos/production-ID_4990237-transcode.mp4";
video.crossOrigin = "anonymous";
video.loop = true;
video.muted = true;
video.playsInline = true;
video.preload = "auto";

const videoTex = new THREE.VideoTexture(video);
videoTex.colorSpace = THREE.SRGBColorSpace;
const mediaPlane = new THREE.Mesh(
  new THREE.PlaneGeometry(7.2, 4.05),
  new THREE.MeshBasicMaterial({
    map: videoTex,
    transparent: true,
    opacity: 0.18,
  })
);
mediaPlane.position.set(0, 0.2, -6.5);
scene.add(mediaPlane);

const mediaFrame = new THREE.LineSegments(
  new THREE.EdgesGeometry(new THREE.PlaneGeometry(7.35, 4.2)),
  new THREE.LineBasicMaterial({ color: lime, transparent: true, opacity: 0.35 })
);
mediaFrame.position.copy(mediaPlane.position);
scene.add(mediaFrame);

/* Scroll state driving the scene */
const state = {
  progress: 0,
  camX: 0,
  camY: 0.2,
  camZ: 8.5,
  lookY: 0,
  rootRotY: 0,
  rootRotX: 0,
  coreScale: 1,
  ringSpeed: 1,
  mediaOpacity: 0.18,
  particleSpin: 1,
};

function resize() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
}
window.addEventListener("resize", resize);

let mx = 0;
let my = 0;
window.addEventListener(
  "pointermove",
  (e) => {
    mx = (e.clientX / window.innerWidth) * 2 - 1;
    my = (e.clientY / window.innerHeight) * 2 - 1;
  },
  { passive: true }
);

const clock = new THREE.Clock();
function render() {
  const t = clock.getElapsedTime();
  const damp = reduced ? 0 : 1;

  ringA.rotation.y = t * 0.12 * state.ringSpeed * damp;
  ringB.rotation.y = -t * 0.08 * state.ringSpeed * damp;
  coreGroup.rotation.y = t * 0.25 * damp;
  coreGroup.rotation.x = Math.sin(t * 0.4) * 0.15 * damp;
  coreGroup.scale.setScalar(state.coreScale);
  torus.rotation.z = t * 0.15 * damp;
  torus2.rotation.y = -t * 0.05 * damp;
  particles.rotation.y = t * 0.02 * state.particleSpin * damp;

  root.rotation.y = state.rootRotY + mx * 0.12 * damp;
  root.rotation.x = state.rootRotX + my * 0.06 * damp;

  mediaPlane.material.opacity = state.mediaOpacity;
  mediaFrame.material.opacity = state.mediaOpacity * 1.4;

  camera.position.x = THREE.MathUtils.lerp(camera.position.x, state.camX + mx * 0.25, 0.08);
  camera.position.y = THREE.MathUtils.lerp(camera.position.y, state.camY + my * -0.15, 0.08);
  camera.position.z = THREE.MathUtils.lerp(camera.position.z, state.camZ, 0.08);
  camera.lookAt(0, state.lookY, 0);

  renderer.render(scene, camera);
  requestAnimationFrame(render);
}

/* ----------------------------- scroll UX ----------------------------- */
function initScroll() {
  if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    document.querySelectorAll(".reveal").forEach((el) => el.classList.add("is-in"));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  let lenis = null;
  if (!reduced && typeof Lenis !== "undefined") {
    lenis = new Lenis({
      duration: 1.15,
      smoothWheel: true,
      touchMultiplier: 1.1,
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });
    gsap.ticker.lagSmoothing(0);
  }

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: ".scroll",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.1,
      onUpdate: (self) => {
        state.progress = self.progress;
        if (progressEl) progressEl.style.width = `${self.progress * 100}%`;
      },
    },
  });

  tl.to(state, {
    camZ: 6.2,
    camY: 0.5,
    rootRotY: 0.55,
    coreScale: 1.15,
    mediaOpacity: 0.28,
    duration: 1,
    ease: "none",
  })
    .to(state, {
      camX: -1.4,
      camY: 0.15,
      camZ: 5.4,
      lookY: 0.1,
      rootRotX: 0.25,
      rootRotY: 1.1,
      ringSpeed: 1.6,
      mediaOpacity: 0.12,
      duration: 1,
      ease: "none",
    })
    .to(state, {
      camX: 1.6,
      camY: -0.1,
      camZ: 4.8,
      lookY: -0.05,
      rootRotY: 2.0,
      coreScale: 0.85,
      mediaOpacity: 0.08,
      particleSpin: 1.8,
      duration: 1,
      ease: "none",
    })
    .to(state, {
      camX: 0.2,
      camY: 0.8,
      camZ: 7.4,
      lookY: 0.2,
      rootRotX: -0.15,
      rootRotY: 2.8,
      coreScale: 1.35,
      ringSpeed: 0.7,
      mediaOpacity: 0.22,
      duration: 1,
      ease: "none",
    })
    .to(state, {
      camX: 0,
      camY: 0.05,
      camZ: 9.2,
      lookY: 0,
      rootRotY: 3.5,
      coreScale: 1,
      mediaOpacity: 0.1,
      duration: 1,
      ease: "none",
    });

  gsap.utils.toArray(".reveal").forEach((el) => {
    gsap.to(el, {
      scrollTrigger: {
        trigger: el,
        start: "top 82%",
        onEnter: () => el.classList.add("is-in"),
        onEnterBack: () => el.classList.add("is-in"),
      },
    });
  });

  // Chapter emphasis: punch core when work section hits
  ScrollTrigger.create({
    trigger: "#work",
    start: "top 60%",
    end: "bottom 40%",
    onEnter: () => gsap.to(state, { coreScale: 1.45, ringSpeed: 2.1, duration: 0.8 }),
    onLeave: () => gsap.to(state, { coreScale: 1, ringSpeed: 1, duration: 0.8 }),
    onEnterBack: () => gsap.to(state, { coreScale: 1.45, ringSpeed: 2.1, duration: 0.8 }),
    onLeaveBack: () => gsap.to(state, { coreScale: 1, ringSpeed: 1, duration: 0.8 }),
  });
}

async function boot() {
  setLoad(0.15);
  try {
    await video.play();
  } catch {
    // autoplay can fail; texture still shows poster frame once data exists
  }
  setLoad(0.55);

  // Warm first frame
  renderer.compile(scene, camera);
  setLoad(0.85);
  render();
  initScroll();
  setLoad(1);

  requestAnimationFrame(() => {
    loader?.classList.add("is-done");
  });
}

boot();
