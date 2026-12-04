import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
// LES IMPORTS KI DOIT RESTER TJR EN HAUT // 

// LA SCENE //
const scene = new THREE.Scene();

// HDR //
const hdrLoader = new RGBELoader();
const envMap = await hdrLoader.loadAsync("public/ciel.hdr");
envMap.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = envMap;
scene.background = envMap;

// LA CAMERA //
const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 5000);
camera.position.set(150, 200, -210);

// LE RENDERER //
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.body.appendChild(renderer.domElement);

// L'ORBIT CONTROLS //
const controls = new OrbitControls(camera, renderer.domElement);
controls.enablePan = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;
controls.enableDamping = true;
controls.target.set(0, 0, 0);
controls.update();

// LUMIERE //
const dirLight = new THREE.DirectionalLight(0xffffff, 1);
dirLight.position.set(2, 0, -2);
dirLight.castShadow = true;
scene.add(dirLight);

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});


// LOADER GLB  //
const gltfLoader = new GLTFLoader();

function prepare(model) {
  model.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return model;
}

// MON CARTON !!! //
try {
  const carton = prepare((await gltfLoader.loadAsync("public/grass.glb")).scene);
  scene.add(carton);
  console.log("✅ grass.glb");
} catch (e) {
  console.error("❌ ou est mon grass.glb", e);
}
// MES MODELES AVEC HOVER //
// lift  = soulèvement en hover //
// scale = la taille au survol //
// sound = mp3  //
const items = [];

const config = [
  { url: "public/about.glb",   lift: 0.4, scale: 1.15, sound: "public/hover1.mp3", href: "about.html"   },
  { url: "public/work.glb",    lift: 0.8, scale: 1.2,  sound: "public/hover2.mp3", href: "projets.html" },
  { url: "public/art.glb",     lift: 1.2, scale: 1.25, sound: "public/hover3.mp3", href: "arts.html"    },
  { url: "public/contact.glb", lift: 1.6, scale: 1.3,  sound: "public/hover4.mp3", href: "contact.html" },
];

await Promise.all(
  config.map(async ({ url, lift, scale, sound, href }) => {
    try {
      const model = prepare((await gltfLoader.loadAsync(url)).scene);
      scene.add(model);

      const height = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;

      const audio = new Audio(sound);
      audio.preload = "auto";
      audio.volume = 0.5; // 0 à 1

      items.push({
        model,
        audio,
        href,
        baseY: model.position.y,
        hoverY: model.position.y + height * lift,
        baseScale: model.scale.x,
        hoverScale: model.scale.x * scale,
      });

      console.log("✅", url, "hauteur :", height);
    } catch (e) {
      console.error("❌ wsh t ou ??", url, e);
    }
  })
);

// HOVER ENNN RAYCASTER //
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2(-10, -10);

function updateMouse(e) {
  mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
}

window.addEventListener("pointermove", updateMouse);

function findItem(object) {
  while (object) {
    const item = items.find((i) => i.model === object);
    if (item) return item;
    object = object.parent;
  }
  return null;
}

function getHovered() {
  raycaster.setFromCamera(mouse, camera);
  const hits = raycaster.intersectObjects(items.map((i) => i.model), true);
  return hits.length ? findItem(hits[0].object) : null;
}

// SON AU SURVOL //
function playSound(item) {
  item.audio.currentTime = 0;
  item.audio.play().catch(() => {}); 
}

// CLIC = PAGE //
let downX = 0;
let downY = 0;

window.addEventListener("pointerdown", (e) => {
  updateMouse(e);
  downX = e.clientX;
  downY = e.clientY;
});

window.addEventListener("click", (e) => {
  if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return;

  const item = getHovered();
  if (item) window.location.href = item.href;
});

// ANIMATION  //
const SPEED = 0.1;
let currentHover = null;

function animate() {
  requestAnimationFrame(animate);

  const hoveredItem = getHovered();

  if (hoveredItem !== currentHover) {
    currentHover = hoveredItem;
    if (hoveredItem) playSound(hoveredItem);
  }

  document.body.style.cursor = hoveredItem ? "pointer" : "default";
  controls.autoRotate = !hoveredItem; // ici c la scène qui arrête de tourner pendant le hover !! //

  for (const item of items) {
    const isHovered = item === hoveredItem;
    const targetY = isHovered ? item.hoverY : item.baseY;
    const targetScale = isHovered ? item.hoverScale : item.baseScale;

    item.model.position.y = THREE.MathUtils.lerp(item.model.position.y, targetY, SPEED);
    item.model.scale.setScalar(THREE.MathUtils.lerp(item.model.scale.x, targetScale, SPEED));
  }

  controls.update();
  renderer.render(scene, camera);
}
animate();