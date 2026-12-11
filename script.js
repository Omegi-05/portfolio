      import * as THREE from "three";
      import { OrbitControls } from "three/addons/controls/OrbitControls.js";
      import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
      import { RGBELoader } from "three/addons/loaders/RGBELoader.js";
      // LES IMPORTS KI DOIT RESTER TJR EN HAUT //
  
   // CHARGEMENTTSSS //
  const finalText = "PORTFOLIO";
      const chars = "012345678ABCDEFGHIJKLMNOPQRSTUVWXYZ9@#$%&*";

      const progressFill = document.getElementById("progressFill");
      const glitchText = document.getElementById("glitchText");
      const clickHint = document.getElementById("clickHint");
      const loader = document.getElementById("loader");

      let iteration = 0;
      let intervalId;
      let animDone = false;
      let progress = 0;

      const barInterval = setInterval(() => {
        progress += 10;
        progressFill.style.width = progress + "%";
        if (progress >= 100) {
          clearInterval(barInterval);
          setTimeout(startGlitch, 200);
        }
      }, 100);

      function getRandomChar() {
        return chars[Math.floor(Math.random() * chars.length)];
      }

      function startGlitch() {
        iteration = 0;
        animDone = false;
        glitchText.classList.remove("complete");
        clickHint.classList.remove("show");
        clearInterval(intervalId);

        intervalId = setInterval(() => {
          let current = "";
          for (let i = 0; i < finalText.length; i++) {
            current += i < iteration ? finalText[i] : getRandomChar();
          }
          glitchText.textContent = current;

          if (iteration >= finalText.length) {
            clearInterval(intervalId);
            glitchText.textContent = finalText;
            glitchText.classList.add("complete");
            animDone = true;
            setTimeout(() => clickHint.classList.add("show"), 600);
          }
          iteration += 1 / 3;
        }, 50);
      }

      document.getElementById("glitchWrap").addEventListener("click", () => {
        if (!animDone) return;
        loader.classList.add("fade-out");
        document.body.classList.remove("loading"); 
        setTimeout(() => { loader.style.display = "none"; }, 600);
      });

      glitchText.addEventListener("click", (e) => {
        if (!glitchText.classList.contains("complete")) return;
        e.stopPropagation();
        startGlitch();
      });



       // MON THREE JSSS //
      const container = document.getElementById("home");
      const size = () => ({ w: container.clientWidth, h: container.clientHeight });

      // LA SCENE //
      const scene = new THREE.Scene();
      const BG = 0xfffbf8;
scene.background = new THREE.Color(BG);

     // LA CAMERA //
const { w, h } = size();
const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 5000);
camera.position.set(100, 180, -100);

// LE RENDERER //
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(w, h);
renderer.shadowMap.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
container.appendChild(renderer.domElement);
const canvas = renderer.domElement;

// L'ORBIT CONTROLS //
const controls = new OrbitControls(camera, canvas);
controls.enablePan = false;
controls.enableZoom = false;
controls.autoRotate = true;
controls.autoRotateSpeed = 0.5;
controls.enableDamping = true;
controls.target.set(0, 0, 0);
controls.update();
canvas.style.touchAction = "pan-y";

// LUMIERES //
const LUMIERE = 0xffffff;

const dirLight = new THREE.DirectionalLight(LUMIERE, 7);
dirLight.position.set(6, 3, -2);
dirLight.castShadow = true;
scene.add(dirLight);

const glow = new THREE.PointLight(LUMIERE, 150, 0, 2); 
glow.position.set(3, 2, -3);
scene.add(glow);

scene.add(new THREE.HemisphereLight(0xffb066, 0x331a00, 0.4));

      // RESIZE  //
      function onResize() {
        const { w, h } = size();
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
      new ResizeObserver(onResize).observe(container);

 
      let homeVisible = true;
      new IntersectionObserver(([e]) => { homeVisible = e.isIntersecting; }).observe(container);

      // LOADER GLB //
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

      // ELEMENTS FIXES !!! //
      for (const [url, errMsg] of [
        ["public/assets/carton.glb", "❌ ou est mon carton.glb"],
        ["public/assets/oggy.glb",   "🕊️ ou est mon bb oggy.glb"],
      ]) {
        try {
          scene.add(prepare((await gltfLoader.loadAsync(url)).scene));
          console.log("✅", url);
        } catch (e) {
          console.error(errMsg, e);
        }
      }

      // MES MODELES AVEC HOVER //
      // lift  = soulèvement en hover //
      // scale = la taille au survol //
      // href  = la section vers laquelle on scrolle au clic //
      const items = [];

      const config = [
        { url: "public/assets/about.glb",   lift: 0.4, scale: 1.15, href: "#about"   },
        { url: "public/assets/projet.glb",  lift: 0.8, scale: 1.2,  href: "#projets" },
        { url: "public/assets/art.glb",     lift: 1.2, scale: 1.25, href: "#arts"    },
        { url: "public/assets/contact.glb", lift: 1.6, scale: 1.3,  href: "#contact" },
      ];

      await Promise.all(
        config.map(async ({ url, lift, scale, href }) => {
          try {
            const model = prepare((await gltfLoader.loadAsync(url)).scene);
            scene.add(model);

            const height = new THREE.Box3().setFromObject(model).getSize(new THREE.Vector3()).y;

            items.push({
              model,
              href,
              baseY: model.position.y,
              hoverY: model.position.y + height * lift,
              baseScale: model.scale.x,
              hoverScale: model.scale.x * scale,
            });

            console.log("✅", url, "hauteur :", height);
          } catch (e) {
            console.error("❌ marchhe stp ??", url, e);
          }
        })
      );

      // HOVER ENNN RAYCASTER //
      const raycaster = new THREE.Raycaster();
      const mouse = new THREE.Vector2(-10, -10);

      function updateMouse(e) {
        const r = canvas.getBoundingClientRect();
        mouse.x = ((e.clientX - r.left) / r.width) * 2 - 1;
        mouse.y = -((e.clientY - r.top) / r.height) * 2 + 1;
      }

      canvas.addEventListener("pointermove", updateMouse);
      canvas.addEventListener("pointerleave", () => mouse.set(-10, -10));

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

      // CLIC = SCROLL VERS LA SECTION //
      let downX = 0;
      let downY = 0;

      canvas.addEventListener("pointerdown", (e) => {
        updateMouse(e);
        downX = e.clientX;
        downY = e.clientY;
      });

      canvas.addEventListener("click", (e) => {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) > 5) return; 
        const item = getHovered();
        if (item) location.hash = item.href; 
      });

      // ANIMATION //
      const SPEED = 0.1;

      function animate() {
        requestAnimationFrame(animate);
        if (!homeVisible) return;

        const hoveredItem = getHovered();

        canvas.style.cursor = hoveredItem ? "pointer" : "";
        controls.autoRotate = !hoveredItem; // la scène s'arrête de tourner pendant le hover !! //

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


