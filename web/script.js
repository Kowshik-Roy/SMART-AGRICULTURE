// ==========================================
// 1. Three.js 3D Animated Background Scene
// ==========================================
(function init3DBackground() {
  const canvas = document.getElementById('bg-3d-canvas');
  if (!canvas || typeof THREE === 'undefined') return;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
  camera.position.z = 30;

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const particleCount = 140;
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(particleCount * 3);

  for (let i = 0; i < particleCount * 3; i += 3) {
    positions[i] = (Math.random() - 0.5) * 60;
    positions[i + 1] = (Math.random() - 0.5) * 40;
    positions[i + 2] = (Math.random() - 0.5) * 30;
  }

  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0x4ade80,
    size: 0.45,
    transparent: true,
    opacity: 0.75
  });

  const particles = new THREE.Points(geometry, material);
  scene.add(particles);

  const planeGeo = new THREE.PlaneGeometry(70, 50, 24, 18);
  const planeMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    wireframe: true,
    transparent: true,
    opacity: 0.12
  });
  const terrain = new THREE.Mesh(planeGeo, planeMat);
  terrain.rotation.x = -Math.PI / 2.6;
  terrain.position.y = -12;
  scene.add(terrain);

  let mouseX = 0;
  let mouseY = 0;
  document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
  });

  function animate() {
    requestAnimationFrame(animate);
    particles.rotation.y += 0.0012;
    particles.rotation.x += 0.0005;
    terrain.rotation.z += 0.0008;

    camera.position.x += (mouseX * 3 - camera.position.x) * 0.03;
    camera.position.y += (-mouseY * 2 - camera.position.y) * 0.03;
    camera.lookAt(scene.position);

    renderer.render(scene, camera);
  }
  animate();

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });
})();

// ==========================================
// 2. Interactive 3D Visualizers inside Modals
// ==========================================
let miniAnimId = null;
let activeMiniCleanup = null;

function disposeActiveMiniScene() {
  if (miniAnimId) {
    cancelAnimationFrame(miniAnimId);
    miniAnimId = null;
  }
  if (typeof activeMiniCleanup === 'function') {
    activeMiniCleanup();
    activeMiniCleanup = null;
  }
}

let extraMiniCleanup = null;
function registerMiniCleanup(sceneOrFn, renderer, controls) {
  if (typeof sceneOrFn === 'function') {
    const prev = activeMiniCleanup;
    extraMiniCleanup = sceneOrFn;
    activeMiniCleanup = () => {
      try { sceneOrFn(); } catch (_) {}
      if (typeof prev === 'function') try { prev(); } catch (_) {}
    };
    return;
  }
  const scene = sceneOrFn;
  activeMiniCleanup = () => {
    if (typeof extraMiniCleanup === 'function') {
      try { extraMiniCleanup(); } catch (_) {}
      extraMiniCleanup = null;
    }
    if (scene) {
      scene.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            if (m.map) m.map.dispose();
            if (m.bumpMap) m.bumpMap.dispose();
            if (m.emissiveMap) m.emissiveMap.dispose();
            m.dispose();
          });
        }
      });
    }
    if (controls && typeof controls.dispose === 'function') controls.dispose();
    if (renderer && typeof renderer.dispose === 'function') renderer.dispose();
  };
}

function setupMiniScene(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return null;
  if (miniAnimId) cancelAnimationFrame(miniAnimId);

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 220;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.set(0, 6.2, 11.5);
  camera.lookAt(0, 0.8, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  scene.add(new THREE.AmbientLight(0xffffff, 0.75));
  const dirLight = new THREE.DirectionalLight(0xffffff, 1.0);
  dirLight.position.set(6, 12, 8);
  scene.add(dirLight);
  const rimLight = new THREE.PointLight(0x4ade80, 0.8, 25);
  rimLight.position.set(-6, 5, -4);
  scene.add(rimLight);

  const group = new THREE.Group();
  scene.add(group);

  let isDragging = false;
  let prevX = 0;
  canvas.onmousedown = (e) => { isDragging = true; prevX = e.clientX; };
  window.addEventListener('mouseup', () => { isDragging = false; });
  canvas.onmousemove = (e) => {
    if (!isDragging) return;
    group.rotation.y += (e.clientX - prevX) * 0.01;
    prevX = e.clientX;
  };

  return { scene, camera, renderer, group, isDragging: () => isDragging };
}

function makeFloatingLabelSprite(title, subtitle) {
  const labelCanvas = document.createElement('canvas');
  labelCanvas.width = 420;
  labelCanvas.height = 120;
  const ctx2d = labelCanvas.getContext('2d');

  // Glass pill background
  ctx2d.fillStyle = 'rgba(15, 23, 42, 0.85)';
  ctx2d.strokeStyle = 'rgba(74, 222, 128, 0.85)';
  ctx2d.lineWidth = 4;
  ctx2d.beginPath();
  ctx2d.roundRect(10, 10, 400, 100, 22);
  ctx2d.fill();
  ctx2d.stroke();

  ctx2d.fillStyle = '#4ade80';
  ctx2d.font = 'bold 30px Segoe UI, sans-serif';
  ctx2d.textAlign = 'center';
  ctx2d.fillText(title, 210, 52);

  ctx2d.fillStyle = '#e2e8f0';
  ctx2d.font = '24px Segoe UI, sans-serif';
  ctx2d.fillText(subtitle, 210, 90);

  const tex = new THREE.CanvasTexture(labelCanvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(3.4, 0.98, 1);
  return sprite;
}

let triggerPaddyWatering = null;

function createPaddyBladeGeometry(length, curveOut, droop) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(curveOut * 0.35, length * 0.45, 0),
    new THREE.Vector3(curveOut * 0.78, length * 0.85, 0),
    new THREE.Vector3(curveOut, length * droop, 0)
  ]);
  return new THREE.TubeGeometry(curve, 10, 0.022, 4, false);
}

function createPanicleStalkGeometry(height, bend) {
  return new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(bend * 0.15, height * 0.55, 0),
    new THREE.Vector3(bend * 0.55, height * 0.92, 0),
    new THREE.Vector3(bend, height * 0.82, 0)
  ]);
}

let triggerFarmerGreeting = null;
let farmerSoundEnabled = false;

function playGentleWelcomeChime() {
  if (!farmerSoundEnabled) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      const start = ctx.currentTime + idx * 0.11;
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.exponentialRampToValueAtTime(0.06, start + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.35);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  } catch (e) {}
}

function createProceduralBumpTexture(baseGray = 128, spread = 60) {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = Math.max(0, Math.min(255, baseGray + (Math.random() - 0.5) * spread));
    img.data[i] = v;
    img.data[i + 1] = v;
    img.data[i + 2] = v;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

function drawSpeechBubbleTexture(canvasEl, farmerName, typedMsg) {
  const ctx = canvasEl.getContext('2d');
  ctx.clearRect(0, 0, canvasEl.width, canvasEl.height);

  // Bubble body
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(12, 10, 488, 134, 28);
  ctx.fill();
  ctx.stroke();

  // Speech tail pointing down-left toward farmer
  ctx.fillStyle = 'rgba(15, 23, 42, 0.92)';
  ctx.beginPath();
  ctx.moveTo(90, 144);
  ctx.lineTo(65, 174);
  ctx.lineTo(132, 144);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Greeting text
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 31px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(typedMsg, 256, 66);

  // Farmer Name Badge
  ctx.fillStyle = '#4ade80';
  ctx.font = '600 22px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.fillText(`👨‍🌾 ${farmerName}`, 256, 114);
}

function render3DFarmsteadDiorama(canvasId, farmerName = 'কৃষক', triggerPulse = false) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e293b, 0.026);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 140);
  camera.position.set(5.2, 3.6, 6.2);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minPolarAngle = Math.PI / 5;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 4.0;
    controls.maxDistance = 12;
    controls.target.set(0, 0.8, 0);
  }

  // 1. Rich Twilight / Golden-Hour Rural Horizon Skybox (ShaderMaterial Dome)
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      midColor: { value: new THREE.Color(0x312e81) },
      horizonColor: { value: new THREE.Color(0xf59e0b) }
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition).y;
        vec3 col = mix(horizonColor, midColor, smoothstep(-0.08, 0.25, h));
        col = mix(col, topColor, smoothstep(0.25, 0.8, h));
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(55, 28, 20), skyMat));

  // Soft Glowing Twilight Stars
  const starCount = 120;
  const starGeo = new THREE.BufferGeometry();
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const r = 46;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 4;
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  scene.add(new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.28, transparent: true, opacity: 0.85 })));

  // Drifting Volumetric Low-Poly Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xfde68a, roughness: 0.95, transparent: true, opacity: 0.72 });
  for (let c = 0; c < 5; c++) {
    const cl = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 - b * 0.15, 0), cloudMat);
      puff.position.set((b - 1) * 0.85, (b % 2) * 0.25, 0);
      puff.scale.set(1.3, 0.65, 0.9);
      cl.add(puff);
    }
    cl.position.set(-14 + c * 7, 5.5 + (c % 2) * 1.4, -14 - (c % 3) * 3);
    scene.add(cl);
    clouds.push(cl);
  }

  // Distant Rolling Green Hills & Palm/Banana Tree Silhouettes
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.95 });
  for (let h = 0; h < 10; h++) {
    const ang = (h / 10) * Math.PI * 2;
    const dist = 16 + (h % 3) * 3;
    const hill = new THREE.Mesh(new THREE.SphereGeometry(4.5 + (h % 2) * 1.5, 14, 10), hillMat);
    hill.scale.set(1.8, 0.55, 1.2);
    hill.position.set(Math.cos(ang) * dist, -1.6, Math.sin(ang) * dist);
    scene.add(hill);

    // Distant lush palm/banana tree silhouettes
    const dTree = new THREE.Group();
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 1.4, 6), new THREE.MeshStandardMaterial({ color: 0x3f2e18 }));
    tr.position.y = 0.7;
    const crown = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.1, 6), new THREE.MeshStandardMaterial({ color: 0x15803d }));
    crown.position.y = 1.4;
    dTree.add(tr, crown);
    dTree.position.set(Math.cos(ang + 0.18) * (dist - 2), -1.1, Math.sin(ang + 0.18) * (dist - 2));
    scene.add(dTree);
  }

  // Shimmering Water Pond / River Reflection Below Island
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    emissive: 0x0f172a,
    metalness: 0.85,
    roughness: 0.12,
    transparent: true,
    opacity: 0.82
  });
  const river = new THREE.Mesh(new THREE.CircleGeometry(30, 48), waterMat);
  river.rotation.x = -Math.PI / 2;
  river.position.y = -1.65;
  scene.add(river);

  // Golden-hour warm lighting & soft shadows
  scene.add(new THREE.AmbientLight(0xfef3c7, 0.5));
  scene.add(new THREE.HemisphereLight(0xfde68a, 0x1e293b, 0.45));

  const sun = new THREE.DirectionalLight(0xfbbf24, 1.45);
  sun.position.set(6, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -5;
  sun.shadow.camera.right = 5;
  sun.shadow.camera.top = 5;
  sun.shadow.camera.bottom = -5;
  scene.add(sun);

  const rimLight = new THREE.DirectionalLight(0x34d399, 0.75);
  rimLight.position.set(-5, 4, -5);
  scene.add(rimLight);

  const diorama = new THREE.Group();
  scene.add(diorama);

  // Procedural Bump Maps for Realistic PBR Soil & Grass
  const bumpTex = createProceduralBumpTexture(128, 75);

  // 2. Circular Floating Island Base
  const earthBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(2.85, 1.75, 0.78, 32),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.04 })
  );
  earthBottom.position.y = -0.39;
  earthBottom.receiveShadow = true;
  diorama.add(earthBottom);

  const grassTop = new THREE.Mesh(
    new THREE.CylinderGeometry(2.95, 2.85, 0.22, 32),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  grassTop.position.y = 0.06;
  grassTop.receiveShadow = true;
  diorama.add(grassTop);

  // Textured Grass Tufts across the Island
  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.75 });
  const tuftGeo = new THREE.ConeGeometry(0.06, 0.22, 4);
  for (let g = 0; g < 22; g++) {
    const a = Math.random() * Math.PI * 2;
    const r = 1.4 + Math.random() * 1.25;
    const tuft = new THREE.Mesh(tuftGeo, tuftMat);
    tuft.position.set(Math.cos(a) * r, 0.24, Math.sin(a) * r);
    tuft.rotation.z = (Math.random() - 0.5) * 0.3;
    diorama.add(tuft);
  }

  // 3. Detailed Cottage with Wooden Beams, Warm Glowing Windows & Stone Pathway
  const cottage = new THREE.Group();
  cottage.position.set(-0.98, 0.17, -0.68);
  cottage.rotation.y = 0.38;

  const walls = new THREE.Mesh(
    new THREE.BoxGeometry(1.42, 0.92, 1.18),
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.88, bumpMap: bumpTex, bumpScale: 0.015 })
  );
  walls.position.y = 0.46;
  walls.castShadow = true;
  walls.receiveShadow = true;
  cottage.add(walls);

  // Wooden corner beams
  const beamMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  [[-0.68, -0.56], [0.68, -0.56], [-0.68, 0.56], [0.68, 0.56]].forEach(([bx, bz]) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.94, 0.08), beamMat);
    beam.position.set(bx, 0.47, bz);
    cottage.add(beam);
  });

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(1.18, 0.76, 4),
    new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  roof.position.y = 1.28;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  cottage.add(roof);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.55, 0.05), beamMat);
  door.position.set(-0.1, 0.27, 0.59);
  cottage.add(door);

  // Warm glowing yellow window light
  const winGlow = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.26, 0.05),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.1 })
  );
  winGlow.position.set(0.38, 0.54, 0.59);
  cottage.add(winGlow);
  const winLight = new THREE.PointLight(0xfbbf24, 0.85, 3.2);
  winLight.position.set(0.38, 0.54, 0.85);
  cottage.add(winLight);
  diorama.add(cottage);

  // Stone / Mud Pathway leading to cottage door
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.9 });
  for (let p = 0; p < 5; p++) {
    const step = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.05, 7), stoneMat);
    step.position.set(-0.65 + p * 0.24, 0.18, 0.08 + p * 0.34);
    step.receiveShadow = true;
    diorama.add(step);
  }

  // Stack of Golden Hay (খড়ের গাদা)
  const hayGroup = new THREE.Group();
  hayGroup.position.set(-1.95, 0.17, 0.75);
  const hayMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.92, bumpMap: bumpTex, bumpScale: 0.04 });
  const hayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 0.45, 14), hayMat);
  hayBase.position.y = 0.22;
  hayBase.castShadow = true;
  const hayTop = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.45, 14), hayMat);
  hayTop.position.y = 0.65;
  hayTop.castShadow = true;
  hayGroup.add(hayBase, hayTop);
  diorama.add(hayGroup);

  // Small Vegetable Patch
  const patchBed = new THREE.Mesh(
    new THREE.BoxGeometry(1.05, 0.1, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 })
  );
  patchBed.position.set(0.85, 0.2, -1.35);
  patchBed.receiveShadow = true;
  diorama.add(patchBed);
  for (let vx = -0.32; vx <= 0.32; vx += 0.32) {
    for (let vz = -0.18; vz <= 0.18; vz += 0.36) {
      const cab = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), tuftMat);
      cab.position.set(0.85 + vx, 0.3, -1.35 + vz);
      cab.castShadow = true;
      diorama.add(cab);
    }
  }

  // Wooden Fence along front-left arc
  const postGeo = new THREE.CylinderGeometry(0.035, 0.04, 0.42, 6);
  for (let i = 0; i < 6; i++) {
    const ang = 1.0 + i * 0.28;
    const fx = Math.cos(ang) * 2.52;
    const fz = Math.sin(ang) * 2.52;
    const post = new THREE.Mesh(postGeo, beamMat);
    post.position.set(fx, 0.36, fz);
    post.castShadow = true;
    diorama.add(post);
    if (i < 5) {
      const nextAng = 1.0 + (i + 1) * 0.28;
      const nx = Math.cos(nextAng) * 2.52;
      const nz = Math.sin(nextAng) * 2.52;
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.03), beamMat);
      rail.position.set((fx + nx) / 2, 0.43, (fz + nz) / 2);
      rail.lookAt(nx, 0.43, nz);
      rail.rotateY(Math.PI / 2);
      diorama.add(rail);
    }
  }

  // 4. Stylized 3D Farmer with Expressive Face, Articulated Arms & Mathal (মাথাল)
  const farmer = new THREE.Group();
  farmer.position.set(0.85, 0.17, 0.65);
  farmer.rotation.y = -0.25;

  const legGeo = new THREE.CylinderGeometry(0.068, 0.06, 0.44, 8);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
  const leftLeg = new THREE.Mesh(legGeo, legMat);
  leftLeg.position.set(-0.1, 0.22, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, legMat);
  rightLeg.position.set(0.1, 0.22, 0);
  rightLeg.castShadow = true;
  farmer.add(leftLeg, rightLeg);

  const upperBody = new THREE.Group();
  upperBody.position.y = 0.44;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.22, 0.54, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
  );
  torso.position.y = 0.27;
  torso.castShadow = true;
  upperBody.add(torso);

  // Expressive Head + Eyes + Smile + Woven Bamboo Hat (মাথাল)
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.64;
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd97746, roughness: 0.68 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 6), eyeMat);
  eyeL.position.set(-0.05, 0.02, 0.135);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.05;
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.045, 0.008, 6, 12, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x7c2d12 })
  );
  smile.position.set(0, -0.04, 0.135);
  smile.rotation.z = Math.PI;
  headGroup.add(eyeL, eyeR, smile);

  const mathal = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.19, 18),
    new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.85, bumpMap: bumpTex, bumpScale: 0.02 })
  );
  mathal.position.y = 0.16;
  mathal.castShadow = true;
  headGroup.add(mathal);
  upperBody.add(headGroup);

  // Left Arm holding Harvest Basket
  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.22, 0.45, 0);
  const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.04, 0.36, 8), skinMat);
  leftArm.position.set(0, -0.14, 0.12);
  leftArm.rotation.x = -0.75;
  leftShoulder.add(leftArm);
  upperBody.add(leftShoulder);

  const basket = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.13, 0.18, 12),
    beamMat
  );
  basket.position.set(-0.22, 0.25, 0.26);
  basket.castShadow = true;
  upperBody.add(basket);
  [0xfacc15, 0x4ade80, 0xf97316].forEach((c, k) => {
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), new THREE.MeshStandardMaterial({ color: c }));
    ball.position.set(-0.22 + (k - 1) * 0.06, 0.35, 0.26);
    upperBody.add(ball);
  });

  // Articulated Right Arm (Shoulder -> Upper Arm -> Elbow -> Forearm -> Hand) for Waving!
  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.22, 0.46, 0);
  const rUpperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.24, 8), skinMat);
  rUpperArm.position.y = -0.12;
  rUpperArm.castShadow = true;
  rightShoulder.add(rUpperArm);

  const rightElbow = new THREE.Group();
  rightElbow.position.set(0, -0.24, 0);
  const rForearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.036, 0.22, 8), skinMat);
  rForearm.position.y = -0.11;
  rForearm.castShadow = true;
  const rHand = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), skinMat);
  rHand.position.y = -0.23;
  rightElbow.add(rForearm, rHand);
  rightShoulder.add(rightElbow);
  upperBody.add(rightShoulder);

  farmer.add(upperBody);
  diorama.add(farmer);

  // Invisible hit-box around farmer for easy hover/click detection
  const farmerHitBox = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 1.5, 10),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  farmerHitBox.position.set(farmer.position.x, 0.9, farmer.position.z);
  diorama.add(farmerHitBox);

  // 5. Floating 3D Speech Bubble Sprite with Typing Effect
  const bubbleCanvas = document.createElement('canvas');
  bubbleCanvas.width = 512;
  bubbleCanvas.height = 185;
  const fullGreeting = 'ভাইজান, কেমন আছেন? 👋';
  drawSpeechBubbleTexture(bubbleCanvas, farmerName, fullGreeting);
  const bubbleTex = new THREE.CanvasTexture(bubbleCanvas);
  const bubbleSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, transparent: true, depthTest: false }));
  bubbleSprite.position.set(farmer.position.x + 0.65, 2.05, farmer.position.z + 0.15);
  bubbleSprite.scale.set(2.8, 1.02, 1);
  diorama.add(bubbleSprite);

  // 6. Holographic Data Ring + Pollen Motes + Emerald Pulse Rings
  const holoGroup = new THREE.Group();
  const baseRing = new THREE.Mesh(
    new THREE.RingGeometry(3.2, 3.3, 64),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.42 })
  );
  baseRing.rotation.x = -Math.PI / 2;
  holoGroup.add(baseRing);
  holoGroup.position.y = 0.08;
  diorama.add(holoGroup);

  const moteCount = 50;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = (Math.random() - 0.5) * 5.4;
    motePos[i * 3 + 1] = 0.3 + Math.random() * 2.5;
    motePos[i * 3 + 2] = (Math.random() - 0.5) * 5.4;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(moteGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.06, transparent: true, opacity: 0.78 }));
  diorama.add(motes);

  const pulseRings = [];
  for (let p = 0; p < 3; p++) {
    const pRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.025, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0 })
    );
    pRing.rotation.x = Math.PI / 2;
    pRing.position.set(farmer.position.x, 0.25, farmer.position.z);
    diorama.add(pRing);
    pulseRings.push(pRing);
  }

  let waveStart = performance.now(); // Wave on modal open!
  let pulseStart = triggerPulse ? performance.now() : -99999;
  let lastTypedLen = -1;

  triggerFarmerGreeting = (withPulse = false) => {
    waveStart = performance.now();
    lastTypedLen = -1;
    if (withPulse) pulseStart = performance.now();
    playGentleWelcomeChime();
  };

  // Raycaster for Farmer Hover & Click Waving
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let wasHoveringFarmer = false;

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObject(farmerHitBox);
    if (hits.length) {
      canvas.style.cursor = 'pointer';
      if (!wasHoveringFarmer) {
        wasHoveringFarmer = true;
        if (performance.now() - waveStart > 2200) triggerFarmerGreeting(false);
      }
    } else {
      wasHoveringFarmer = false;
      canvas.style.cursor = 'grab';
    }
  };

  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObject(farmerHitBox).length) {
      triggerFarmerGreeting(true);
    }
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.0015;

    // Drifting clouds & shimmering pond
    clouds.forEach((cl, idx) => {
      cl.position.x += 0.006 + idx * 0.001;
      if (cl.position.x > 18) cl.position.x = -18;
    });
    waterMat.roughness = 0.1 + Math.sin(t * 2) * 0.04;

    // Idle breathing, looking around & rotating holo ring
    upperBody.scale.y = 1 + Math.sin(t * 2.2) * 0.025;
    headGroup.rotation.y = Math.sin(t * 0.9) * 0.25;
    holoGroup.rotation.y += 0.004;

    // Articulated Right Arm Waving & Speech Bubble Bounce/Typing
    const waveElapsed = (now - waveStart) / 1000;
    if (waveElapsed >= 0 && waveElapsed < 3.2) {
      const raiseT = Math.min(1, waveElapsed / 0.35);
      const lowerT = waveElapsed > 2.6 ? Math.max(0, 1 - (waveElapsed - 2.6) / 0.6) : 1;
      const envelope = raiseT * lowerT;

      rightShoulder.rotation.z = envelope * 2.25; // raise arm upward
      rightElbow.rotation.z = envelope * (0.45 + Math.sin(waveElapsed * 9.5) * 0.42); // wave side-to-side!

      // Speech bubble pop bounce + typing effect
      const pop = Math.min(1, waveElapsed / 0.4);
      const bounce = 1 - Math.pow(1 - pop, 3) * Math.cos(pop * Math.PI * 2);
      bubbleSprite.scale.set(2.8 * bounce, 1.02 * bounce, 1);

      const charCount = Math.min(fullGreeting.length, Math.max(2, Math.floor(waveElapsed * 18)));
      if (charCount !== lastTypedLen) {
        lastTypedLen = charCount;
        drawSpeechBubbleTexture(bubbleCanvas, farmerName, fullGreeting.slice(0, charCount));
        bubbleTex.needsUpdate = true;
      }
    } else {
      rightShoulder.rotation.z *= 0.9;
      rightElbow.rotation.z *= 0.9;
      bubbleSprite.position.y = 2.05 + Math.sin(t * 1.4) * 0.05;
    }

    // Pollen motes gently drift upward
    const mArr = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      mArr[i * 3 + 1] += 0.003;
      if (mArr[i * 3 + 1] > 2.9) mArr[i * 3 + 1] = 0.3;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Save/Update Emerald Pulse + Gentle Diorama Bounce
    const pulseElapsed = (now - pulseStart) / 1000;
    if (pulseElapsed >= 0 && pulseElapsed < 1.8) {
      diorama.position.y = Math.sin(pulseElapsed * Math.PI * 2.5) * 0.14 * Math.max(0, 1 - pulseElapsed / 1.8);
      pulseRings.forEach((ring, idx) => {
        const rp = Math.max(0, Math.min(1, (pulseElapsed - idx * 0.22) / 1.1));
        ring.position.y = 0.2 + rp * 1.45;
        ring.scale.setScalar(1 + rp * 1.3);
        ring.material.opacity = rp > 0 && rp < 1 ? (1 - rp) * 0.9 : 0;
      });
    } else {
      diorama.position.y = Math.sin(t * 0.8) * 0.04;
      pulseRings.forEach((r) => { r.material.opacity = 0; });
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

function render3DProductionChart(canvasId, records, startWithRain = false) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 100);
  camera.position.set(8.2, 6.8, 9.2);
  camera.lookAt(0, 0.7, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.15;
    controls.minDistance = 4.5;
    controls.maxDistance = 20;
    controls.target.set(0, 0.7, 0);
  }

  registerMiniCleanup(scene, renderer, controls);

  // Warm sunlight + ambient & hemisphere lighting with soft shadows
  scene.add(new THREE.AmbientLight(0xfef9c3, 0.48));
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x3f2e18, 0.5));

  const sunLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
  sunLight.position.set(7, 13, 6);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(1024, 1024);
  sunLight.shadow.camera.near = 1;
  sunLight.shadow.camera.far = 30;
  sunLight.shadow.camera.left = -9;
  sunLight.shadow.camera.right = 9;
  sunLight.shadow.camera.top = 9;
  sunLight.shadow.camera.bottom = -9;
  scene.add(sunLight);

  const items = records.length ? records.slice(0, 4) : [{ crop: 'dhan', field_area: 2, yield_kg: 45, yield_per_acre: 2250 }];
  const plotCount = items.length;
  const plotWidth = 3.8;
  const plotGap = 0.65;
  const totalWidth = plotCount * plotWidth + (plotCount - 1) * plotGap;

  // Lush meadow base platform
  const meadow = new THREE.Mesh(
    new THREE.BoxGeometry(Math.max(totalWidth + 2.6, 8.5), 0.35, 6.4),
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.92 })
  );
  meadow.position.y = -0.18;
  meadow.receiveShadow = true;
  scene.add(meadow);

  // Shared curved blade & grain geometries for crisp 60fps rendering
  const bladeGeos = [
    createPaddyBladeGeometry(0.95, 0.34, 0.88),
    createPaddyBladeGeometry(1.05, 0.42, 0.78),
    createPaddyBladeGeometry(0.85, 0.28, 0.92)
  ];
  const grainBeadGeo = new THREE.SphereGeometry(0.036, 6, 5);
  grainBeadGeo.scale(0.8, 1.45, 0.8);

  const drySoilColor = new THREE.Color(0x6b3e1b);
  const wetSoilColor = new THREE.Color(0x361e0a);
  const dryRidgeColor = new THREE.Color(0x522e12);
  const wetRidgeColor = new THREE.Color(0x281506);

  const seedlingLeafColor = new THREE.Color(0x4ade80);
  const midLeafColor = new THREE.Color(0x22c55e);
  const matureLeafColor = new THREE.Color(0x65a30d);
  const greenPanicleColor = new THREE.Color(0x84cc16);
  const goldenPanicleColor = new THREE.Color(0xfacc15);

  const soilMaterials = [];
  const ridgeMaterials = [];
  const plants = [];

  items.forEach((rec, idx) => {
    const centerX = -totalWidth / 2 + plotWidth / 2 + idx * (plotWidth + plotGap);

    const soilMat = new THREE.MeshStandardMaterial({ color: drySoilColor.clone(), roughness: 0.95 });
    soilMaterials.push(soilMat);
    const soil = new THREE.Mesh(new THREE.BoxGeometry(plotWidth, 0.28, 4.5), soilMat);
    soil.position.set(centerX, 0.14, 0);
    soil.castShadow = true;
    soil.receiveShadow = true;
    scene.add(soil);

    for (let rz = -1.7; rz <= 1.7; rz += 0.68) {
      const rMat = new THREE.MeshStandardMaterial({ color: dryRidgeColor.clone(), roughness: 1.0 });
      ridgeMaterials.push(rMat);
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(plotWidth - 0.22, 0.08, 0.28), rMat);
      ridge.position.set(centerX, 0.3, rz);
      ridge.receiveShadow = true;
      scene.add(ridge);
    }

    const rows = 4;
    const cols = 4;
    const ypa = Number(rec.yield_per_acre || 0);
    const heightFactor = Math.min(1.38, Math.max(0.88, ypa / 2100));

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = centerX - (plotWidth - 0.85) / 2 + (c / (cols - 1)) * (plotWidth - 0.85);
        const pz = -1.55 + (r / (rows - 1)) * 3.1;

        const clump = new THREE.Group();
        clump.position.set(px, 0.3, pz);

        const leafMat = new THREE.MeshStandardMaterial({ color: seedlingLeafColor.clone(), roughness: 0.68 });
        const panicleMat = new THREE.MeshStandardMaterial({ color: greenPanicleColor.clone(), roughness: 0.45 });

        // Cluster of 6 arching green paddy leaves radiating outward
        const leafGroup = new THREE.Group();
        for (let b = 0; b < 6; b++) {
          const blade = new THREE.Mesh(bladeGeos[b % bladeGeos.length], leafMat);
          blade.rotation.y = (b / 6) * Math.PI * 2 + (Math.random() * 0.35);
          blade.scale.setScalar((0.8 + Math.random() * 0.28) * heightFactor);
          blade.castShadow = true;
          leafGroup.add(blade);
        }
        clump.add(leafGroup);

        // 1-2 gracefully bending panicles (ধানের শিষ) with tiny clustered grain beads
        const panicleGroup = new THREE.Group();
        const stalkCount = (r + c) % 2 === 0 ? 2 : 1;
        for (let s = 0; s < stalkCount; s++) {
          const bend = (s === 0 ? 0.32 : -0.28);
          const pCurve = createPanicleStalkGeometry(1.18 * heightFactor, bend);
          const stalkMesh = new THREE.Mesh(
            new THREE.TubeGeometry(pCurve, 10, 0.016, 4, false),
            panicleMat
          );
          stalkMesh.rotation.y = s * 1.9 + Math.random() * 0.5;
          stalkMesh.castShadow = true;

          // Clustered grain beads drooping along upper half of panicle curve
          for (let g = 0; g < 9; g++) {
            const u = 0.55 + (g / 8) * 0.45;
            const pt = pCurve.getPoint(u);
            const bead = new THREE.Mesh(grainBeadGeo, panicleMat);
            bead.position.set(
              pt.x + (Math.random() - 0.5) * 0.05,
              pt.y - 0.02,
              pt.z + (Math.random() - 0.5) * 0.05
            );
            bead.rotation.z = -0.35;
            bead.castShadow = true;
            stalkMesh.add(bead);
          }
          panicleGroup.add(stalkMesh);
        }
        clump.add(panicleGroup);

        scene.add(clump);
        plants.push({
          clump,
          leafGroup,
          panicleGroup,
          leafMat,
          panicleMat,
          phase: Math.random() * Math.PI * 2,
          delay: (idx * 0.15) + (r * 0.05) + (c * 0.04)
        });
      }
    }

    // Floating 3D label showing crop name & yield per acre
    const label = makeFloatingLabelSprite(
      `${rec.crop}`,
      `প্রতি একর: ${ypa.toFixed(1)} কেজি`
    );
    label.position.set(centerX, 2.3 * heightFactor, 0);
    scene.add(label);
  });

  // Watering / Rain Particle System
  const rainCount = 360;
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  const rainSpeeds = new Float32Array(rainCount);
  const spanX = Math.max(totalWidth + 1.2, 5.5);

  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * spanX;
    rainPositions[i * 3 + 1] = 0.5 + Math.random() * 4.5;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 4.6;
    rainSpeeds[i] = 4.2 + Math.random() * 2.5;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.PointsMaterial({
    color: 0x38bdf8,
    size: 0.09,
    transparent: true,
    opacity: 0
  });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  scene.add(rainPoints);

  let cycleStart = performance.now();
  let rainStart = startWithRain ? performance.now() : -99999;
  const rainDuration = 2800; // ms
  const lifecycleDuration = 4.6; // seconds across 4 stages

  triggerPaddyWatering = () => {
    const now = performance.now();
    rainStart = now;
    cycleStart = now;
  };

  function updateStageBadge(progress) {
    const el = document.getElementById('paddyStageBadge');
    if (!el) return;
    if (progress < 0.25) el.textContent = '🌱 ধাপ ১: কচি চারা গজাচ্ছে...';
    else if (progress < 0.55) el.textContent = '🌿 ধাপ ২: সবুজ পাতা ও ঝাড় বৃদ্ধি হচ্ছে...';
    else if (progress < 0.82) el.textContent = '🌾 ধাপ ৩: সবুজ ধানের শিষ বের হচ্ছে...';
    else el.textContent = '✨ ধাপ ৪: সোনালি ধান কাটার উপযোগী!';
  }

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const elapsed = (now - cycleStart) / 1000;
    const rainElapsed = now - rainStart;
    const isRaining = rainElapsed >= 0 && rainElapsed < rainDuration;

    // 1. Rain shower & soil darkening
    if (isRaining) {
      const fade = rainElapsed < 400 ? rainElapsed / 400 : Math.max(0, 1 - (rainElapsed - 2200) / 600);
      rainMat.opacity = 0.85 * fade;
      const posArr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        posArr[i * 3 + 1] -= rainSpeeds[i] * 0.016;
        if (posArr[i * 3 + 1] < 0.25) {
          posArr[i * 3 + 1] = 4.6 + Math.random() * 0.8;
        }
      }
      rainGeo.attributes.position.needsUpdate = true;
    } else {
      rainMat.opacity = 0;
    }

    // Soil wetness (darkens during rain, gradually dries afterward)
    let wetness = 0;
    if (rainElapsed >= 0) {
      if (rainElapsed < 1000) wetness = rainElapsed / 1000;
      else if (rainElapsed < rainDuration + 1500) wetness = 1;
      else wetness = Math.max(0.2, 1 - (rainElapsed - rainDuration - 1500) / 4000);
    }
    soilMaterials.forEach((m) => m.color.copy(drySoilColor).lerp(wetSoilColor, wetness));
    ridgeMaterials.forEach((m) => m.color.copy(dryRidgeColor).lerp(wetRidgeColor, wetness));

    // 2. 4-Stage Growth Lifecycle Animation
    const globalProgress = Math.min(1, elapsed / lifecycleDuration);
    updateStageBadge(globalProgress);

    for (let i = 0; i < plants.length; i++) {
      const p = plants[i];
      const prog = Math.max(0.02, Math.min(1, (elapsed - p.delay) / (lifecycleDuration - 0.8)));

      // Stage 1-2: Leaves grow from seedling (0.2) to full lush leaves (1.0)
      const leafGrow = Math.min(1, prog / 0.65);
      const leafEase = 1 - Math.pow(1 - leafGrow, 3);
      p.leafGroup.scale.set(0.35 + 0.65 * leafEase, 0.2 + 0.8 * leafEase, 0.35 + 0.65 * leafEase);

      // Stage 3: Panicles emerge after 50% progress
      if (prog < 0.48) {
        p.panicleGroup.visible = false;
      } else {
        p.panicleGroup.visible = true;
        const pGrow = Math.min(1, (prog - 0.48) / 0.32);
        const pEase = 1 - Math.pow(1 - pGrow, 3);
        p.panicleGroup.scale.set(0.6 + 0.4 * pEase, Math.max(0.05, pEase), 0.6 + 0.4 * pEase);
      }

      // Stage 4: Color transitions -> seedling -> lush green -> ripening golden-yellow
      if (prog < 0.55) {
        p.leafMat.color.copy(seedlingLeafColor).lerp(midLeafColor, prog / 0.55);
      } else {
        p.leafMat.color.copy(midLeafColor).lerp(matureLeafColor, (prog - 0.55) / 0.45);
      }
      const ripenT = Math.max(0, Math.min(1, (prog - 0.72) / 0.28));
      p.panicleMat.color.copy(greenPanicleColor).lerp(goldenPanicleColor, ripenT);

      // Gentle breeze sway (stronger as plants grow taller)
      const breeze = (0.3 + 0.7 * leafEase) * 0.065;
      p.clump.rotation.z = Math.sin(elapsed * 2.0 + p.phase) * breeze;
      p.clump.rotation.x = Math.cos(elapsed * 1.6 + p.phase) * (breeze * 0.55);
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

function getSoilColor(soilType = '') {
  const s = soilType.toLowerCase();
  if (s.includes('দোআঁশ') || s.includes('loam')) return 0x4e342e; // rich dark brown
  if (s.includes('এঁটেল') || s.includes('clay')) return 0x9a3412; // reddish-clay
  if (s.includes('বেলে') || s.includes('sand')) return 0xd6b47a; // sandy tan
  if (s.includes('পলি') || s.includes('silt')) return 0x5d534a; // fertile silt
  return 0x5c4033;
}

function render3DLandMap(canvasId, plots) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
  camera.position.set(10.5, 8.5, 11.5);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.1;
    controls.minDistance = 4;
    controls.maxDistance = 24;
    controls.target.set(0, 0.3, 0);
  }

  registerMiniCleanup(scene, renderer, controls);

  // Lighting & Soft Shadows
  scene.add(new THREE.AmbientLight(0xdcfce7, 0.55));
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x365314, 0.45));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.15);
  sun.position.set(8, 14, 7);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -11;
  scene.add(sun);

  // 1. 3D Topographic Terrain Base with subtle undulations
  const terrainGeo = new THREE.PlaneGeometry(18, 13, 36, 26);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    // Keep inner farm area relatively flat, raise gentle hills near outer edges
    const edgeFactor = Math.max(0, (Math.abs(x) - 5.5) * 0.14 + (Math.abs(z) - 3.8) * 0.14);
    const hill = Math.sin(x * 0.55) * Math.cos(z * 0.65) * 0.25 + edgeFactor * 0.65;
    posAttr.setY(i, hill - 0.12);
  }
  terrainGeo.computeVertexNormals();

  const terrain = new THREE.Mesh(
    terrainGeo,
    new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.92, flatShading: true })
  );
  terrain.receiveShadow = true;
  scene.add(terrain);

  // Subtle Grid Lines
  const grid = new THREE.GridHelper(18, 24, 0x4ade80, 0x14532d);
  grid.position.y = -0.05;
  grid.material.opacity = 0.25;
  grid.material.transparent = true;
  scene.add(grid);

  // 2. Small Irrigation Canal along Z = 3.8
  const canalBed = new THREE.Mesh(
    new THREE.BoxGeometry(17.6, 0.14, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
  );
  canalBed.position.set(0, 0.02, 3.8);
  canalBed.receiveShadow = true;
  scene.add(canalBed);

  const water = new THREE.Mesh(
    new THREE.BoxGeometry(17.4, 0.1, 0.92),
    new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      emissive: 0x0369a1,
      emissiveIntensity: 0.25,
      roughness: 0.15,
      metalness: 0.4,
      transparent: true,
      opacity: 0.85
    })
  );
  water.position.set(0, 0.08, 3.8);
  scene.add(water);

  // 3. Surrounding Trees & Bushes
  const treePositions = [
    [-7.4, -4.6], [-6.0, -5.0], [-4.2, -4.8], [4.5, -4.9], [6.4, -4.6], [7.5, -3.5],
    [-7.6, 1.8], [7.4, 1.6], [-6.8, 5.1], [6.6, 5.2], [0.5, -5.1]
  ];
  treePositions.forEach(([tx, tz], i) => {
    const tree = new THREE.Group();
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.13, 0.65, 7),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })
    );
    trunk.position.y = 0.32;
    trunk.castShadow = true;
    tree.add(trunk);

    const crownColor = i % 2 === 0 ? 0x15803d : 0x22c55e;
    const crown = new THREE.Mesh(
      new THREE.ConeGeometry(0.48, 1.05, 7),
      new THREE.MeshStandardMaterial({ color: crownColor, roughness: 0.75 })
    );
    crown.position.y = 1.05;
    crown.castShadow = true;
    tree.add(crown);

    // Bush beside some trees
    if (i % 2 === 0) {
      const bush = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.24, 0),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.8 })
      );
      bush.position.set(0.42, 0.2, 0.2);
      bush.castShadow = true;
      tree.add(bush);
    }

    tree.position.set(tx, 0.12, tz);
    scene.add(tree);
  });

  // 4. Dynamic 3D Land Parcels
  const items = plots.length
    ? plots.slice(0, 6)
    : [
        { name: 'নমুনা প্লট ১', area: 35, soil_type: 'দোআঁশ', current_crop: 'ধান' },
        { name: 'নমুনা প্লট ২', area: 50, soil_type: 'এঁটেল', current_crop: 'গম' },
        { name: 'নমুনা প্লট ৩', area: 25, soil_type: 'বেলে', current_crop: 'আলু' }
      ];

  const parcelMeshes = [];
  const pins = [];
  const cols = Math.min(items.length, 3);
  const spacingX = 4.1;
  const spacingZ = 3.2;

  items.forEach((p, idx) => {
    const row = Math.floor(idx / 3);
    const col = idx % 3;
    const px = (col - (cols - 1) / 2) * spacingX;
    const pz = -0.9 + (row - (Math.ceil(items.length / 3) - 1) / 2) * spacingZ;

    // Proportional size based on area (শতক)
    const sizeScale = Math.min(1.38, Math.max(0.72, Math.sqrt((p.area || 25) / 35)));
    const w = 2.7 * sizeScale;
    const d = 2.1 * sizeScale;
    const soilColor = getSoilColor(p.soil_type || '');

    const parcelGroup = new THREE.Group();
    parcelGroup.position.set(px, 0.16, pz);

    const soilMesh = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.24, d),
      new THREE.MeshStandardMaterial({ color: soilColor, roughness: 0.9 })
    );
    soilMesh.castShadow = true;
    soilMesh.receiveShadow = true;
    soilMesh.userData = { targetPos: new THREE.Vector3(px, 0.4, pz), index: idx };
    parcelGroup.add(soilMesh);
    parcelMeshes.push(soilMesh);

    // Glowing boundary border
    const edges = new THREE.EdgesGeometry(new THREE.BoxGeometry(w + 0.06, 0.27, d + 0.06));
    const border = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.9 })
    );
    parcelGroup.add(border);
    soilMesh.userData.border = border;

    // Stylized crops on the parcel
    for (let cx = -w * 0.32; cx <= w * 0.32; cx += 0.48) {
      for (let cz = -d * 0.3; cz <= d * 0.3; cz += 0.48) {
        const plant = new THREE.Mesh(
          new THREE.ConeGeometry(0.11, 0.36, 5),
          new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.65 })
        );
        plant.position.set(cx, 0.28, cz);
        plant.castShadow = true;
        parcelGroup.add(plant);
      }
    }

    // 5. Floating 3D Map Pin & Label
    const pinGroup = new THREE.Group();
    const pinHead = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 0.45 })
    );
    pinHead.position.y = 0.26;
    const pinTip = new THREE.Mesh(
      new THREE.ConeGeometry(0.11, 0.28, 12),
      new THREE.MeshStandardMaterial({ color: 0xf43f5e })
    );
    pinTip.rotation.x = Math.PI;
    pinTip.position.y = 0.08;
    pinGroup.add(pinHead, pinTip);
    pinGroup.position.set(0, 0.72, 0);
    parcelGroup.add(pinGroup);
    pins.push({ pinGroup, baseY: 0.72, phase: idx * 1.1 });

    const label = makeFloatingLabelSprite(
      `${p.name || 'প্লট'}`,
      `ফসল: ${p.current_crop || '-'} • ${p.area || 0} শতক`
    );
    label.position.set(0, 1.55, 0);
    parcelGroup.add(label);

    scene.add(parcelGroup);
  });

  // 6. Raycaster for Hover & Click Camera Focus/Zoom
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let focusTarget = null;
  let focusCamPos = null;
  let hoveredMesh = null;

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(parcelMeshes);

    if (hoveredMesh && (!hits.length || hits[0].object !== hoveredMesh)) {
      hoveredMesh.userData.border.material.color.setHex(0x4ade80);
      hoveredMesh = null;
      canvas.style.cursor = 'grab';
    }
    if (hits.length) {
      hoveredMesh = hits[0].object;
      hoveredMesh.userData.border.material.color.setHex(0xfacc15);
      canvas.style.cursor = 'pointer';
    }
  };

  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(parcelMeshes);
    if (hits.length) {
      const t = hits[0].object.userData.targetPos;
      focusTarget = t.clone();
      focusCamPos = new THREE.Vector3(t.x + 3.6, t.y + 3.8, t.z + 4.4);
    }
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const t = performance.now() * 0.002;

    // Gentle floating map pins & water shimmer
    pins.forEach((p) => {
      p.pinGroup.position.y = p.baseY + Math.sin(t + p.phase) * 0.08;
      p.pinGroup.rotation.y += 0.015;
    });
    water.material.emissiveIntensity = 0.22 + Math.sin(t * 1.5) * 0.08;

    // Smooth camera focus/zoom when a plot is clicked
    if (focusTarget && focusCamPos && controls) {
      controls.target.lerp(focusTarget, 0.08);
      camera.position.lerp(focusCamPos, 0.08);
      if (camera.position.distanceTo(focusCamPos) < 0.08) {
        focusTarget = null;
        focusCamPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

const FERTILIZER_SPECS = {
  urea: {
    key: 'urea',
    title: 'ইউরিয়া',
    sub: 'Urea (N)',
    sackColor: 0x1d4ed8,
    granuleColor: 0xf8fafc,
    bighaMin: 25,
    bighaMax: 30,
    bighaStd: 27.5,
    effect: 'গাছের পাতা দ্রুত গাঢ় ও সতেজ সবুজ হয় এবং গাছ লম্বা ও চওড়া হয়ে বাড়ে।'
  },
  tsp: {
    key: 'tsp',
    title: 'টিএসপি',
    sub: 'TSP (P)',
    sackColor: 0x15803d,
    granuleColor: 0x475569,
    bighaMin: 12,
    bighaMax: 15,
    bighaStd: 13.5,
    effect: 'মাটির নিচের সাদা শিকড় দ্রুত মোটা ও বিস্তৃত হয় এবং গোড়ায় নতুন কুশি (Tiller) গজায়।'
  },
  mop: {
    key: 'mop',
    title: 'এমওপি',
    sub: 'MoP (K)',
    sackColor: 0xb91c1c,
    granuleColor: 0xf43f5e,
    bighaMin: 15,
    bighaMax: 18,
    bighaStd: 16.5,
    effect: 'ধান গাছের কাণ্ড শক্ত ও মজবুত হয় এবং শীর্ষে ভারী সোনালি ধানের শীষ পরিপক্ক হয়।'
  },
  gypsum: {
    key: 'gypsum',
    title: 'জিপসাম',
    sub: 'Gypsum (S)',
    sackColor: 0xca8a04,
    granuleColor: 0xfef9c3,
    bighaMin: 8,
    bighaMax: 10,
    bighaStd: 9,
    effect: 'হলুদ বা ফ্যাকাশে পাতা দ্রুত সুস্থ, চকচকে ও প্রাণবন্ত সবুজ রঙে ফিরে আসে।'
  },
  organic: {
    key: 'organic',
    title: 'জৈব সার',
    sub: 'Organic',
    sackColor: 0x78350f,
    granuleColor: 0x3e220d,
    bighaMin: 300,
    bighaMax: 400,
    bighaStd: 350,
    effect: 'উপরের মাটি উর্বর কালো হিউমাসে পরিণত হয় এবং অণুজীবের সক্রিয়তায় পুরো গাছ সুস্থ থাকে।'
  }
};

function createSackFrontTexture(title, sub, hexColor) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#' + hexColor.toString(16).padStart(6, '0');
  ctx.fillRect(0, 0, 256, 256);

  // Subtle woven lines
  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 256; i += 12) {
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(256, i); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke();
  }

  // White label badge
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.beginPath();
  ctx.roundRect(22, 68, 212, 120, 16);
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 42px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(title, 128, 125);

  ctx.fillStyle = '#334155';
  ctx.font = 'bold 22px Segoe UI, sans-serif';
  ctx.fillText(sub, 128, 166);

  return new THREE.CanvasTexture(c);
}

let applyFertilizerType = null;

function render3DFertilizerScene(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 280;

  const scene = new THREE.Scene();
  const baseCamPos = new THREE.Vector3(0.4, 2.55, 6.4);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.copy(baseCamPos);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 3.6;
    controls.maxDistance = 12;
    controls.target.set(0.2, 0.25, 0);
  }

  // Warm Agricultural Studio Lighting + Sky-Horizon Glow
  scene.add(new THREE.AmbientLight(0xfef3c7, 0.55));
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x3f2e18, 0.5));
  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.3);
  keyLight.position.set(5, 9, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const rimLight = new THREE.DirectionalLight(0x34d399, 0.55);
  rimLight.position.set(-5, 4, -4);
  scene.add(rimLight);

  // Studio floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(7.5, 48),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.82, metalness: 0.2 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -1.35;
  floor.receiveShadow = true;
  scene.add(floor);

  const fabricBump = createProceduralBumpTexture(128, 70);

  // 1. Soil-and-Paddy Cutaway Block (Right Side: x = 1.65)
  const soilX = 1.65;
  const soilGroup = new THREE.Group();
  soilGroup.position.x = soilX;

  const dryTopColor = new THREE.Color(0x4e342e);
  const humusTopColor = new THREE.Color(0x271509);
  const topsoilMat = new THREE.MeshStandardMaterial({
    color: dryTopColor.clone(), roughness: 0.96, bumpMap: fabricBump, bumpScale: 0.03, transparent: true, opacity: 0.9
  });
  const topsoil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.5, 2.0), topsoilMat);
  topsoil.position.set(0, 0.22, -0.05);
  topsoil.receiveShadow = true;
  soilGroup.add(topsoil);

  const subsoil = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.85, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x854d27, roughness: 0.92, transparent: true, opacity: 0.84 })
  );
  subsoil.position.set(0, -0.45, -0.05);
  soilGroup.add(subsoil);

  const bedrock = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.45, 2.0),
    new THREE.MeshStandardMaterial({ color: 0x3f2e18, roughness: 0.98 })
  );
  bedrock.position.set(0, -1.1, -0.05);
  soilGroup.add(bedrock);

  const frameEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.64, 1.82, 2.04));
  soilGroup.add(new THREE.LineSegments(frameEdges, new THREE.LineBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.45 })));
  scene.add(soilGroup);

  // Branching White/Tan Roots inside Cutaway
  const rootMat = new THREE.MeshStandardMaterial({
    color: 0xf5e6cc, roughness: 0.72, emissive: 0x10b981, emissiveIntensity: 0.05
  });
  const rootGroup = new THREE.Group();
  rootGroup.position.set(soilX, 0, 0);
  const primaryRoots = [
    [[0, 0.45, 0.35], [-0.15, -0.05, 0.5], [-0.45, -0.55, 0.6], [-0.68, -0.92, 0.45]],
    [[0, 0.45, 0.35], [0.2, -0.05, 0.45], [0.5, -0.58, 0.62], [0.75, -0.95, 0.5]],
    [[0, 0.45, 0.35], [0.02, -0.15, 0.58], [-0.08, -0.68, 0.72], [0.05, -1.05, 0.65]]
  ];
  const extraRoots = [
    [[-0.15, -0.05, 0.5], [-0.52, -0.25, 0.78], [-0.85, -0.48, 0.82]],
    [[0.2, -0.05, 0.45], [0.58, -0.25, 0.78], [0.88, -0.48, 0.85]],
    [[0.02, -0.15, 0.58], [0.32, -0.48, 0.85], [0.48, -0.82, 0.88]],
    [[-0.08, -0.68, 0.72], [-0.38, -0.95, 0.85]]
  ];
  primaryRoots.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    rootGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 12, 0.032, 6, false), rootMat));
  });
  const extraRootMeshes = [];
  extraRoots.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.02, 5, false), rootMat);
    rootGroup.add(m);
    extraRootMeshes.push(m);
  });
  scene.add(rootGroup);

  // Paddy Plant on Top of Soil
  const plantGroup = new THREE.Group();
  plantGroup.position.set(soilX, 0.46, 0.35);
  const paleGreen = new THREE.Color(0xa3e635);
  const normalGreen = new THREE.Color(0x4ade80);
  const lushEmerald = new THREE.Color(0x16a34a);
  const leafMat = new THREE.MeshStandardMaterial({ color: normalGreen.clone(), roughness: 0.58, metalness: 0.05 });

  const stemMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
  const mainStem = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.055, 0.9, 8), stemMat);
  mainStem.position.y = 0.45;
  mainStem.castShadow = true;
  plantGroup.add(mainStem);

  const leafGroup = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.25 + (i % 2) * 0.16, 0),
      new THREE.Vector3(0.28, 0.68 + (i % 2) * 0.14, 0),
      new THREE.Vector3(0.55, 0.52, 0)
    ]);
    const leaf = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.028, 5, false), leafMat);
    leaf.rotation.y = (i / 6) * Math.PI * 2;
    leaf.castShadow = true;
    leafGroup.add(leaf);
  }
  plantGroup.add(leafGroup);

  // Extra Tillers (কুশি) triggered by TSP
  const tillerGroup = new THREE.Group();
  for (let t = 0; t < 4; t++) {
    const ang = (t / 4) * Math.PI * 2 + 0.4;
    const tCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.02, 0),
      new THREE.Vector3(Math.cos(ang) * 0.18, 0.35, Math.sin(ang) * 0.18),
      new THREE.Vector3(Math.cos(ang) * 0.32, 0.62, Math.sin(ang) * 0.32)
    ]);
    const tiller = new THREE.Mesh(new THREE.TubeGeometry(tCurve, 8, 0.022, 5, false), leafMat);
    tillerGroup.add(tiller);
  }
  tillerGroup.scale.setScalar(0.01);
  tillerGroup.visible = false;
  plantGroup.add(tillerGroup);

  // Heavy Golden Grain Panicles (ধানের শীষ) triggered by MoP
  const panicleGroup = new THREE.Group();
  const panicleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });
  for (let p = 0; p < 2; p++) {
    const bend = p === 0 ? 0.28 : -0.25;
    const pCurve = createPanicleStalkGeometry(1.12, bend);
    const pStalk = new THREE.Mesh(new THREE.TubeGeometry(pCurve, 10, 0.016, 4, false), panicleMat);
    pStalk.rotation.y = p * 2.1;
    for (let g = 0; g < 8; g++) {
      const pt = pCurve.getPoint(0.55 + (g / 7) * 0.45);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 5), panicleMat);
      bead.position.set(pt.x, pt.y - 0.02, pt.z);
      pStalk.add(bead);
    }
    panicleGroup.add(pStalk);
  }
  panicleGroup.scale.setScalar(0.01);
  panicleGroup.visible = false;
  plantGroup.add(panicleGroup);
  scene.add(plantGroup);

  // 2. Five Realistic 3D Fertilizer Sacks Shelf (Left Side)
  const sackKeys = ['urea', 'tsp', 'mop', 'gypsum', 'organic'];
  const sackEntries = [];
  const sackHitMeshes = [];

  // Wooden shelf platform under the 5 sacks
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(3.4, 0.12, 1.9),
    new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.88 })
  );
  shelf.position.set(-1.65, -0.58, 0.05);
  shelf.receiveShadow = true;
  scene.add(shelf);

  sackKeys.forEach((key, idx) => {
    const spec = FERTILIZER_SPECS[key];
    const row = idx < 3 ? 0 : 1;
    const col = idx < 3 ? idx : idx - 3;
    const sx = row === 0 ? (-2.65 + col * 1.0) : (-2.15 + col * 1.05);
    const sz = row === 0 ? -0.35 : 0.45;
    const sy = -0.18;

    const sackGroup = new THREE.Group();
    sackGroup.position.set(sx, sy, sz);

    const tex = createSackFrontTexture(spec.title, spec.sub, spec.sackColor);
    const sackMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.86,
      bumpMap: fabricBump,
      bumpScale: 0.03,
      emissive: 0x10b981,
      emissiveIntensity: 0
    });

    // Plump sack body
    const bodyGeo = new THREE.CylinderGeometry(0.32, 0.37, 0.72, 16);
    bodyGeo.scale(1.0, 1.0, 0.72);
    const body = new THREE.Mesh(bodyGeo, sackMat);
    body.castShadow = true;
    body.userData = { sackKey: key };
    sackGroup.add(body);
    sackHitMeshes.push(body);

    // Rolled open top collar
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.05, 8, 18),
      new THREE.MeshStandardMaterial({ color: spec.sackColor, roughness: 0.85 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.scale.set(1.0, 0.72, 1.0);
    collar.position.y = 0.35;
    sackGroup.add(collar);

    // Mound of visible colored fertilizer granules inside open mouth
    const mound = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 12, 8),
      new THREE.MeshStandardMaterial({ color: spec.granuleColor, roughness: 0.45, bumpMap: fabricBump, bumpScale: 0.05 })
    );
    mound.scale.set(1.0, 0.45, 0.72);
    mound.position.y = 0.34;
    sackGroup.add(mound);

    scene.add(sackGroup);
    sackEntries.push({
      key,
      group: sackGroup,
      mat: sackMat,
      homePos: new THREE.Vector3(sx, sy, sz)
    });
  });

  // 3. Pouring Granules & Nutrient Sparkle Particles
  const pourCount = 75;
  const pourMeshes = [];
  const pourGeo = new THREE.DodecahedronGeometry(0.032, 0);
  const pourMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.4, transparent: true, opacity: 0 });
  for (let i = 0; i < pourCount; i++) {
    const m = new THREE.Mesh(pourGeo, pourMat);
    m.visible = false;
    scene.add(m);
    pourMeshes.push({ mesh: m, ox: (Math.random() - 0.5) * 0.45, oz: (Math.random() - 0.5) * 0.45, delay: Math.random() * 0.65 });
  }

  const microCount = 45;
  const microGeo = new THREE.BufferGeometry();
  const microPos = new Float32Array(microCount * 3);
  for (let i = 0; i < microCount; i++) {
    microPos[i * 3] = soilX + (Math.random() - 0.5) * 1.9;
    microPos[i * 3 + 1] = 0.2 + Math.random() * 1.1;
    microPos[i * 3 + 2] = (Math.random() - 0.5) * 1.3;
  }
  microGeo.setAttribute('position', new THREE.BufferAttribute(microPos, 3));
  const microMat = new THREE.PointsMaterial({ color: 0x34d399, size: 0.065, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(microGeo, microMat));

  // Animation & Biological Effect State
  let activeSack = null;
  let animStart = -99999;
  let activeEffect = 'none';
  let effectStart = -99999;
  let camFocusTarget = null;
  let camFocusPos = null;

  applyFertilizerType = (key) => {
    const spec = FERTILIZER_SPECS[key];
    if (!spec) return;
    activeSack = sackEntries.find(s => s.key === key) || null;
    animStart = performance.now();
    effectStart = performance.now();
    activeEffect = key;
    pourMat.color.setHex(spec.granuleColor);

    // Camera subtle focus on soil cutaway for TSP, otherwise wide view
    if (key === 'tsp') {
      camFocusTarget = new THREE.Vector3(soilX, -0.15, 0.2);
      camFocusPos = new THREE.Vector3(soilX - 0.4, 1.35, 4.6);
    } else {
      camFocusTarget = new THREE.Vector3(0.2, 0.25, 0);
      camFocusPos = baseCamPos.clone();
    }

    // Update UI breakdown card
    if (typeof updateFertilizerCardUI === 'function') {
      updateFertilizerCardUI(key);
    }
  };

  // Hover & Click Detection on 3D Sacks
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let hoveredSack = null;

  canvas.onmousemove = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(sackHitMeshes);
    if (hoveredSack) {
      const entry = sackEntries.find(s => s.key === hoveredSack);
      if (entry) entry.mat.emissiveIntensity = 0;
      hoveredSack = null;
      canvas.style.cursor = 'grab';
    }
    if (hits.length) {
      hoveredSack = hits[0].object.userData.sackKey;
      const entry = sackEntries.find(s => s.key === hoveredSack);
      if (entry) entry.mat.emissiveIntensity = 0.45;
      canvas.style.cursor = 'pointer';
    }
  };

  canvas.onclick = (e) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(sackHitMeshes);
    if (hits.length) {
      applyFertilizerType(hits[0].object.userData.sackKey);
    }
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.0018;
    const elapsed = (now - animStart) / 1000;
    const effElapsed = (now - effectStart) / 1000;

    // 1. Sack Lift, 110° Tilt & Pour Animation (0 - 2.6s)
    sackEntries.forEach((s) => {
      if (s !== activeSack || elapsed >= 2.6 || elapsed < 0) {
        s.group.position.lerp(s.homePos, 0.12);
        s.group.rotation.z *= 0.85;
      }
    });

    if (activeSack && elapsed >= 0 && elapsed < 2.6) {
      const pourPos = new THREE.Vector3(soilX - 0.45, 1.85, 0.35);
      if (elapsed < 0.7) {
        const p = elapsed / 0.7;
        const ease = 1 - Math.pow(1 - p, 3);
        activeSack.group.position.lerpVectors(activeSack.homePos, pourPos, ease);
        activeSack.group.rotation.z = -ease * (110 * Math.PI / 180);
      } else if (elapsed < 1.8) {
        activeSack.group.position.copy(pourPos);
        activeSack.group.rotation.z = -(110 * Math.PI / 180) + Math.sin(elapsed * 16) * 0.06;
        pourMat.opacity = 1;
        pourMeshes.forEach((pm) => {
          const pt = (elapsed - 0.7 - pm.delay);
          if (pt > 0 && pt < 0.85) {
            pm.mesh.visible = true;
            pm.mesh.position.set(soilX + pm.ox, Math.max(0.48, 1.7 - pt * 1.55), 0.35 + pm.oz);
          } else {
            pm.mesh.visible = false;
          }
        });
      } else {
        pourMat.opacity = 0;
        pourMeshes.forEach((pm) => { pm.mesh.visible = false; });
        const p = (elapsed - 1.8) / 0.8;
        const ease = 1 - Math.pow(1 - p, 3);
        activeSack.group.position.lerpVectors(pourPos, activeSack.homePos, ease);
        activeSack.group.rotation.z = -(110 * Math.PI / 180) * (1 - ease);
      }
    } else {
      pourMat.opacity = 0;
      pourMeshes.forEach((pm) => { pm.mesh.visible = false; });
    }

    // 2. Biological Effects on 3D Paddy Plant & Soil Cutaway
    const effProg = Math.min(1, Math.max(0, effElapsed / 1.8));
    let breezeAmp = 0.055;

    if (activeEffect === 'urea') {
      leafMat.color.copy(normalGreen).lerp(lushEmerald, effProg);
      leafGroup.scale.set(1 + effProg * 0.25, 1 + effProg * 0.32, 1 + effProg * 0.25);
    } else if (activeEffect === 'tsp') {
      rootGroup.scale.setScalar(1 + effProg * 0.16);
      rootMat.emissiveIntensity = Math.sin(effProg * Math.PI) * 0.9 + 0.25;
      tillerGroup.visible = true;
      tillerGroup.scale.setScalar(0.05 + effProg * 0.95);
    } else if (activeEffect === 'mop') {
      mainStem.scale.set(1 + effProg * 0.4, 1, 1 + effProg * 0.4);
      breezeAmp = 0.015; // Stands upright/strong against wind
      panicleGroup.visible = true;
      panicleGroup.scale.setScalar(0.05 + effProg * 0.95);
    } else if (activeEffect === 'gypsum') {
      leafMat.color.copy(paleGreen).lerp(lushEmerald, effProg);
      leafMat.roughness = 0.6 - effProg * 0.38; // Glossy green sheen
      microMat.color.setHex(0xfef08a);
      microMat.opacity = Math.sin(effProg * Math.PI) * 0.9;
    } else if (activeEffect === 'organic') {
      topsoilMat.color.copy(dryTopColor).lerp(humusTopColor, effProg);
      microMat.color.setHex(0x34d399);
      microMat.opacity = Math.sin(effProg * Math.PI) * 0.9 + 0.15;
      plantGroup.scale.setScalar(1 + effProg * 0.12);
    }

    plantGroup.rotation.z = Math.sin(t * 1.8) * breezeAmp;

    // Smooth camera focus interpolation
    if (camFocusTarget && camFocusPos && controls) {
      controls.target.lerp(camFocusTarget, 0.06);
      camera.position.lerp(camFocusPos, 0.06);
      if (camera.position.distanceTo(camFocusPos) < 0.06) {
        camFocusTarget = null;
        camFocusPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let switchShowroomMachine = null;
let triggerBookingSuccess3D = null;

function buildTreadedWheel(radius, width, rimColor = 0xfacc15) {
  const axleGroup = new THREE.Group();
  const spinGroup = new THREE.Group();
  axleGroup.add(spinGroup);

  const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.9, metalness: 0.05 });

  // Torus tire naturally lies in X-Y plane with axle along Z (parallel to X-axis tractor body)
  const torusTire = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.78, radius * 0.22, 12, 24), tireMat);
  torusTire.scale.set(1, 1, width / (radius * 0.44));
  torusTire.castShadow = true;
  spinGroup.add(torusTire);

  // Cylinder core rotated around X so its axis aligns with Z-axle
  const core = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.65, radius * 0.65, width * 0.88, 18), tireMat);
  core.rotation.x = Math.PI / 2;
  spinGroup.add(core);

  // Extruded deep lug treads around X-Y circumference
  const lugGeo = new THREE.BoxGeometry(0.055, 0.075, width * 0.92);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const lug = new THREE.Mesh(lugGeo, tireMat);
    lug.position.set(Math.cos(a) * radius * 0.97, Math.sin(a) * radius * 0.97, 0);
    lug.rotation.z = a;
    spinGroup.add(lug);
  }

  // Alloy Rim + Hub aligned along Z-axle
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.52, radius * 0.52, width * 0.94, 16),
    new THREE.MeshPhysicalMaterial({ color: rimColor, metalness: 0.75, roughness: 0.25, clearcoat: 0.8 })
  );
  rim.rotation.x = Math.PI / 2;
  spinGroup.add(rim);

  return { axleGroup, spinGroup, radius };
}

function buildHeadlightCone() {
  const coneGeo = new THREE.ConeGeometry(0.45, 2.3, 16, 1, true);
  coneGeo.translate(0, -1.15, 0);
  coneGeo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(
    coneGeo,
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.16,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
}

function buildMachineryMesh(machineName = 'ট্রাক্টর') {
  const root = new THREE.Group();
  const wheels = [];
  const rotators = [];
  const lightCones = [];
  let exhaustPos = null;
  let mode = 'plow'; // 'plow' | 'harvest' | 'spray'

  const name = machineName || '';
  const isHarvester = name.includes('কাটা') || name.includes('হারভেস্টার') || name.includes('Harvester');
  const isPowerTiller = name.includes('টিলার') || name.includes('Tiller');
  const isPumpOrSprayer = name.includes('পাম্প') || name.includes('স্প্রে') || name.includes('ইঞ্জিন');

  if (isPumpOrSprayer) {
    mode = 'spray';
    const skid = new THREE.Mesh(
      new THREE.BoxGeometry(1.7, 0.14, 1.05),
      new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.85, roughness: 0.3 })
    );
    skid.position.y = 0.08;
    skid.castShadow = true;
    root.add(skid);

    const bodyColor = name.includes('পাম্প') ? 0x0284c7 : 0x16a34a;
    const engineBlock = new THREE.Mesh(
      new THREE.BoxGeometry(0.85, 0.65, 0.65),
      new THREE.MeshPhysicalMaterial({ color: bodyColor, metalness: 0.55, roughness: 0.22, clearcoat: 1.0 })
    );
    engineBlock.position.set(-0.25, 0.46, 0);
    engineBlock.castShadow = true;
    root.add(engineBlock);

    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.55, 16),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.4, roughness: 0.25, clearcoat: 0.9 })
    );
    tank.position.set(0.45, 0.45, 0);
    tank.castShadow = true;
    root.add(tank);

    // Nozzle Boom Spraying Mist/Water Jet
    const boom = new THREE.Mesh(
      new THREE.CylinderGeometry(0.03, 0.03, 1.8, 8),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
    );
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0.75, 0.72, 0);
    root.add(boom);

    const flywheel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.1, 20),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85 })
    );
    flywheel.rotation.x = Math.PI / 2;
    flywheel.position.set(-0.25, 0.42, 0.38);
    root.add(flywheel);
    rotators.push({ mesh: flywheel, axis: 'z', speed: 0.14 });
    exhaustPos = new THREE.Vector3(-0.45, 1.05, -0.15);
    return { root, wheels, rotators, lightCones, exhaustPos, mode };
  }

  if (isPowerTiller) {
    mode = 'plow';
    const paintMat = new THREE.MeshPhysicalMaterial({ color: 0xdc2626, metalness: 0.45, roughness: 0.22, clearcoat: 1.0 });
    const dieselBlock = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.48, 0.52), paintMat);
    dieselBlock.position.set(0.35, 0.62, 0);
    dieselBlock.castShadow = true;
    root.add(dieselBlock);

    // Rapidly Spinning Belt Pulley
    const pulley = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 0.08, 16),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.75 })
    );
    pulley.rotation.x = Math.PI / 2;
    pulley.position.set(0.35, 0.58, 0.32);
    root.add(pulley);
    rotators.push({ mesh: pulley, axis: 'z', speed: 0.22 });

    // Two Large Treaded Wheels (parent axleGroup + upright Z-axle spinGroup)
    const wL = buildTreadedWheel(0.42, 0.24, 0xfacc15);
    wL.axleGroup.position.set(0.25, 0.42 + 0.09, 0.48);
    const wR = buildTreadedWheel(0.42, 0.24, 0xfacc15);
    wR.axleGroup.position.set(0.25, 0.42 + 0.09, -0.48);
    root.add(wL.axleGroup, wR.axleGroup);
    wheels.push(wL, wR);

    // Long Handlebars
    [-0.22, 0.22].forEach((hz) => {
      const bar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.025, 0.025, 1.45, 8),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 })
      );
      bar.rotation.z = Math.PI / 2.4;
      bar.position.set(-0.58, 0.85, hz);
      root.add(bar);
    });

    // Rear Tilling Blades Churning Soil
    const tillerRotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.22, 0.22, 1.0, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, wireframe: true })
    );
    tillerRotor.rotation.x = Math.PI / 2;
    tillerRotor.position.set(-0.55, 0.25, 0);
    root.add(tillerRotor);
    rotators.push({ mesh: tillerRotor, axis: 'z', speed: -0.25 });

    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    lamp.position.set(0.8, 0.74, 0);
    const cone = buildHeadlightCone();
    cone.position.set(0.82, 0.74, 0);
    cone.rotation.y = Math.PI / 2;
    root.add(lamp, cone);
    lightCones.push(cone);

    exhaustPos = new THREE.Vector3(0.45, 1.05, -0.15);
    return { root, wheels, rotators, lightCones, exhaustPos, mode };
  }

  // Tractor or Combine Harvester
  mode = isHarvester ? 'harvest' : 'plow';
  const paintColor = isHarvester ? 0xea580c : 0x16a34a;
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: paintColor, metalness: 0.45, roughness: 0.2, clearcoat: 1.0, clearcoatRoughness: 0.1
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.65, clearcoat: 1.0
  });

  const chassis = new THREE.Mesh(
    new THREE.BoxGeometry(2.15, 0.26, 0.92),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.82, roughness: 0.38 })
  );
  chassis.position.set(0, 0.48, 0);
  chassis.castShadow = true;
  root.add(chassis);

  // Curved Engine Hood
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.8), paintMat);
  hoodBase.position.set(0.55, 0.8, 0);
  hoodBase.castShadow = true;
  const hoodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.4, 1.15, 16, 1, false, 0, Math.PI), paintMat);
  hoodTop.rotation.z = Math.PI / 2;
  hoodTop.rotation.x = -Math.PI / 2;
  hoodTop.position.set(0.55, 1.0, 0);
  hoodTop.castShadow = true;
  root.add(hoodBase, hoodTop);

  // Metallic Front Grille
  const grille = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.46, 0.64),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.25 })
  );
  grille.position.set(1.14, 0.86, 0);
  root.add(grille);

  // Vertical Exhaust Pipe
  const exhaust = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.052, 0.72, 10),
    new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.9, roughness: 0.25 })
  );
  exhaust.position.set(0.68, 1.48, -0.26);
  exhaust.castShadow = true;
  root.add(exhaust);
  exhaustPos = new THREE.Vector3(0.68, 1.88, -0.26);

  // Transparent Glass Cabin with Driver Seat & Steering Wheel
  const cabinRoof = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.1, 0.98), paintMat);
  cabinRoof.position.set(-0.45, 1.84, 0);
  cabinRoof.castShadow = true;
  const cabinGlass = new THREE.Mesh(new THREE.BoxGeometry(0.94, 0.7, 0.88), glassMat);
  cabinGlass.position.set(-0.45, 1.45, 0);
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.35, 0.34), new THREE.MeshStandardMaterial({ color: 0x18181b }));
  seat.position.set(-0.55, 1.24, 0);
  const steer = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 14), new THREE.MeshStandardMaterial({ color: 0x09090b }));
  steer.position.set(-0.22, 1.35, 0);
  steer.rotation.y = Math.PI / 2;
  steer.rotation.x = 0.4;
  root.add(cabinRoof, cabinGlass, seat, steer);

  // Heavy Treaded Wheels (parent axleGroup + upright Z-axle spinGroup resting cleanly on soil)
  const rearL = buildTreadedWheel(0.56, 0.34, 0xfacc15);
  rearL.axleGroup.position.set(-0.55, 0.56 + 0.09, 0.64);
  const rearR = buildTreadedWheel(0.56, 0.34, 0xfacc15);
  rearR.axleGroup.position.set(-0.55, 0.56 + 0.09, -0.64);
  const frontL = buildTreadedWheel(0.36, 0.24, 0xfacc15);
  frontL.axleGroup.position.set(0.78, 0.36 + 0.09, 0.58);
  const frontR = buildTreadedWheel(0.36, 0.24, 0xfacc15);
  frontR.axleGroup.position.set(0.78, 0.36 + 0.09, -0.58);
  root.add(rearL.axleGroup, rearR.axleGroup, frontL.axleGroup, frontR.axleGroup);
  wheels.push(rearL, rearR, frontL, frontR);

  // Bright LED Headlights + Volumetric Light Cones
  [-0.25, 0.25].forEach((hz) => {
    const lamp = new THREE.Mesh(
      new THREE.CylinderGeometry(0.072, 0.072, 0.06, 12),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lamp.rotation.z = Math.PI / 2;
    lamp.position.set(1.15, 0.92, hz);
    const cone = buildHeadlightCone();
    cone.position.set(1.17, 0.92, hz);
    cone.rotation.y = Math.PI / 2;
    root.add(lamp, cone);
    lightCones.push(cone);
  });

  if (isHarvester) {
    // Combine Harvester: Wide Header + Rotating Reel + Grain Tank + Unloading Auger Pipe
    const grainTank = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.45, 0.95),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, clearcoat: 0.9 })
    );
    grainTank.position.set(-0.55, 1.55, 0);
    const auger = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.07, 1.3, 10),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85 })
    );
    auger.position.set(-0.85, 1.78, -0.55);
    auger.rotation.z = 0.7;
    auger.rotation.x = -0.4;
    const header = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 0.42, 1.95),
      new THREE.MeshPhysicalMaterial({ color: 0xf59e0b, metalness: 0.5, roughness: 0.25, clearcoat: 0.8 })
    );
    header.position.set(1.52, 0.36, 0);
    header.castShadow = true;
    const reel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 1.88, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, wireframe: true })
    );
    reel.rotation.x = Math.PI / 2;
    reel.position.set(1.75, 0.5, 0);
    root.add(grainTank, auger, header, reel);
    rotators.push({ mesh: reel, axis: 'y', speed: -0.14 });
  } else {
    // Tractor Rear Rotary Tiller / Plow (লাঙল) with Spinning Blades
    const plowFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 0.35, 1.48),
      new THREE.MeshPhysicalMaterial({ color: 0xdc2626, metalness: 0.5, roughness: 0.3, clearcoat: 0.9 })
    );
    plowFrame.position.set(-1.38, 0.38, 0);
    plowFrame.castShadow = true;
    const bladeRotor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.2, 1.38, 8, 1, true),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, wireframe: true })
    );
    bladeRotor.rotation.x = Math.PI / 2;
    bladeRotor.position.set(-1.42, 0.22, 0);
    root.add(plowFrame, bladeRotor);
    rotators.push({ mesh: bladeRotor, axis: 'z', speed: -0.22 });
  }

  return { root, wheels, rotators, lightCones, exhaustPos, mode };
}

function render3DMachineryShowroom(canvasId, initialMachine = 'ট্রাক্টর', triggerSuccess = false) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 280;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e293b, 0.032);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
  camera.position.set(4.8, 2.75, 5.2);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 3.2;
    controls.maxDistance = 13;
    controls.target.set(0, 0.65, 0);
  }

  // Golden-Hour Farm Horizon Skybox
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0xd97706) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.05,0.55,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  // Warm Golden-Hour Sunlight + Soft Shadows
  scene.add(new THREE.AmbientLight(0xfef3c7, 0.5));
  scene.add(new THREE.HemisphereLight(0xfde68a, 0x3f2e18, 0.45));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.4);
  sun.position.set(5.5, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  // Live Scrolling 3D Agricultural Field Strip Diorama Base
  const fieldStrip = new THREE.Group();
  const fieldBase = new THREE.Mesh(
    new THREE.BoxGeometry(11.5, 0.35, 3.6),
    new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.95 })
  );
  fieldBase.position.y = -0.18;
  fieldBase.receiveShadow = true;
  fieldStrip.add(fieldBase);

  // Scrolling Field Elements (Unplowed/Golden Crops in Front -> Dark Plowed Furrows Behind)
  const scrollChunks = [];
  const dryColor = new THREE.Color(0x854d27);
  const plowedColor = new THREE.Color(0x361e0a);

  for (let i = 0; i < 12; i++) {
    const chunk = new THREE.Group();
    const xPos = -5.2 + i * 0.95;
    chunk.position.set(xPos, 0, 0);

    const soilMat = new THREE.MeshStandardMaterial({ color: dryColor.clone(), roughness: 0.95 });
    const furrow = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.1, 2.2), soilMat);
    furrow.position.y = 0.04;
    furrow.receiveShadow = true;
    chunk.add(furrow);

    // Golden paddy stalks for Harvester mode (in front of x = 1.4)
    const cropGroup = new THREE.Group();
    for (let z = -0.8; z <= 0.8; z += 0.4) {
      const stalk = new THREE.Mesh(
        new THREE.ConeGeometry(0.08, 0.55, 5),
        new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.6 })
      );
      stalk.position.set(0, 0.3, z);
      cropGroup.add(stalk);
    }
    chunk.add(cropGroup);
    fieldStrip.add(chunk);
    scrollChunks.push({ chunk, soilMat, cropGroup });
  }
  scene.add(fieldStrip);

  // Exhaust Smoke + Tire Dust / Spray Mist Particles
  const pCount = 55;
  const pGeo = new THREE.BufferGeometry();
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = 0;
    pPos[i * 3 + 1] = -5;
    pPos[i * 3 + 2] = 0;
  }
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0x94a3b8, size: 0.09, transparent: true, opacity: 0.65 });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  let currentEquip = buildMachineryMesh(initialMachine);
  scene.add(currentEquip.root);

  // 3D Booking Confirmation Sprite ('বুকিং সফল! ✅')
  const confirmSprite = makeFloatingLabelSprite('বুকিং সফল! ✅', 'যন্ত্রপাতি প্রস্তুত হচ্ছে');
  confirmSprite.position.set(0, 2.55, 0);
  confirmSprite.visible = false;
  scene.add(confirmSprite);

  let transitionState = 'idle';
  let transitionStart = 0;
  let pendingMachine = null;
  let bookingAnimStart = triggerSuccess ? performance.now() : -99999;

  switchShowroomMachine = (machineName) => {
    pendingMachine = machineName;
    transitionState = 'out';
    transitionStart = performance.now();
  };

  triggerBookingSuccess3D = () => {
    bookingAnimStart = performance.now();
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const mode = currentEquip ? currentEquip.mode : 'plow';

    // 1. Scroll Field Strip Underneath Moving Machine
    const scrollSpeed = mode === 'spray' ? 0.012 : 0.032;
    scrollChunks.forEach((sc) => {
      sc.chunk.position.x -= scrollSpeed;
      if (sc.chunk.position.x < -5.2) sc.chunk.position.x = 5.25;

      const x = sc.chunk.position.x;
      if (mode === 'plow') {
        sc.cropGroup.visible = false;
        // Transform unplowed front soil into freshly plowed dark-brown behind x = -0.8
        const plowedT = x < -0.8 ? 1 : 0;
        sc.soilMat.color.copy(dryColor).lerp(plowedColor, plowedT);
      } else if (mode === 'harvest') {
        sc.soilMat.color.copy(dryColor);
        sc.cropGroup.visible = x > 1.35; // Cut cleanly by front reel!
      } else {
        sc.soilMat.color.copy(plowedColor);
        sc.cropGroup.visible = true;
        sc.cropGroup.scale.y = 0.65;
      }
    });

    // 2. Wheels (rolling forward in sync with v = ω * r), Rotators & Particles
    if (currentEquip) {
      currentEquip.wheels.forEach((w) => { w.spinGroup.rotation.z -= scrollSpeed / w.radius; });
      currentEquip.rotators.forEach((r) => { r.mesh.rotation[r.axis] += r.speed; });

      const arr = pGeo.attributes.position.array;
      if (mode === 'spray') {
        pMat.color.setHex(0x38bdf8);
        pMat.size = 0.075;
        for (let i = 0; i < pCount; i++) {
          arr[i * 3] = 0.75 + ((t * 1.4 + i * 0.05) % 1) * 1.1;
          arr[i * 3 + 1] = 0.7 - ((t * 1.4 + i * 0.05) % 1) * 0.65;
          arr[i * 3 + 2] = (Math.sin(i * 1.7) * 0.85);
        }
      } else {
        pMat.color.setHex(0xcbd5e1);
        pMat.size = 0.095;
        const ex = currentEquip.exhaustPos || new THREE.Vector3(0.6, 1.8, -0.2);
        for (let i = 0; i < pCount; i++) {
          const prog = (t * 0.8 + i * 0.04) % 1;
          if (i % 2 === 0) {
            // Exhaust smoke puff
            arr[i * 3] = ex.x - prog * 0.7;
            arr[i * 3 + 1] = ex.y + prog * 0.9;
            arr[i * 3 + 2] = ex.z + Math.sin(i) * 0.08;
          } else {
            // Tire / blade dust kick-up
            arr[i * 3] = -1.2 - prog * 0.8;
            arr[i * 3 + 1] = 0.1 + Math.sin(prog * Math.PI) * 0.35;
            arr[i * 3 + 2] = (Math.sin(i * 2.3) * 0.6);
          }
        }
      }
      pGeo.attributes.position.needsUpdate = true;
    }

    // 3. Machine Switch Hydraulic Bounce Animation
    if (transitionState === 'out') {
      const p = Math.min(1, (now - transitionStart) / 260);
      currentEquip.root.position.y = -p * 1.1;
      currentEquip.root.scale.setScalar(Math.max(0.01, 1 - p * 0.5));
      if (p >= 1) {
        scene.remove(currentEquip.root);
        currentEquip = buildMachineryMesh(pendingMachine || 'ট্রাক্টর');
        currentEquip.root.position.y = 1.25;
        currentEquip.root.scale.setScalar(0.6);
        scene.add(currentEquip.root);
        transitionState = 'in';
        transitionStart = now;
      }
    } else if (transitionState === 'in') {
      const p = Math.min(1, (now - transitionStart) / 520);
      const bounce = p < 1 ? 1 - Math.pow(1 - p, 3) * Math.cos(p * Math.PI * 2.5) : 1;
      currentEquip.root.position.y = (1 - bounce) * 0.9;
      currentEquip.root.scale.setScalar(0.6 + 0.4 * Math.min(1, p * 1.3));
      if (p >= 1) {
        currentEquip.root.position.y = 0;
        currentEquip.root.scale.setScalar(1);
        transitionState = 'idle';
      }
    } else if (currentEquip) {
      // Booking Success Flash & Engine Rev Pulse
      const bookElapsed = (now - bookingAnimStart) / 1000;
      if (bookElapsed >= 0 && bookElapsed < 3.0) {
        confirmSprite.visible = true;
        const pop = Math.min(1, bookElapsed / 0.35);
        confirmSprite.scale.set(3.2 * pop, 0.92 * pop, 1);
        const flash = Math.sin(bookElapsed * 18) > 0 ? 0.38 : 0.14;
        currentEquip.lightCones.forEach((c) => { c.material.opacity = flash; });
        currentEquip.root.position.y = Math.sin(t * 28) * 0.02;
      } else {
        confirmSprite.visible = false;
        currentEquip.lightCones.forEach((c) => { c.material.opacity = 0.16; });
        currentEquip.root.position.y = Math.sin(t * 18) * 0.005;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let triggerSeedGermination = null;

function render3DSeedBioDome(canvasId, seedName = 'ধানের বীজ') {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.set(3.6, 2.5, 4.4);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 2.6;
    controls.maxDistance = 9;
    controls.target.set(0, 0.6, 0);
  }

  // Lighting: Warm overhead grow-light + subtle emerald rim
  scene.add(new THREE.AmbientLight(0xdcfce7, 0.45));
  const growSpot = new THREE.SpotLight(0xfef08a, 1.8, 15, Math.PI / 4, 0.5);
  growSpot.position.set(0, 4.2, 0.5);
  growSpot.castShadow = true;
  scene.add(growSpot);

  const rim = new THREE.DirectionalLight(0x10b981, 0.85);
  rim.position.set(-4, 2.5, -3);
  scene.add(rim);

  // 1. Dark-Emerald Metallic Base + Moist Dark Soil Bed
  const baseMetal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.65, 0.36, 40),
    new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.82, roughness: 0.28 })
  );
  baseMetal.position.y = -0.18;
  baseMetal.receiveShadow = true;
  scene.add(baseMetal);

  const rimGlow = new THREE.Mesh(
    new THREE.TorusGeometry(1.56, 0.025, 10, 48),
    new THREE.MeshBasicMaterial({ color: 0x10b981 })
  );
  rimGlow.rotation.x = Math.PI / 2;
  rimGlow.position.y = 0.01;
  scene.add(rimGlow);

  const soilGeo = new THREE.CylinderGeometry(1.38, 1.42, 0.24, 32);
  const soilBed = new THREE.Mesh(
    soilGeo,
    new THREE.MeshStandardMaterial({ color: 0x2a1810, roughness: 0.96, transparent: true, opacity: 0.9 })
  );
  soilBed.position.y = 0.1;
  soilBed.receiveShadow = true;
  scene.add(soilBed);

  // 2. Warm Overhead Grow-Light Ring & Beam
  const lampRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62, 0.03, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  lampRing.rotation.x = Math.PI / 2;
  lampRing.position.y = 2.35;
  scene.add(lampRing);

  const beamCone = new THREE.Mesh(
    new THREE.ConeGeometry(1.25, 2.25, 24, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.09,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    })
  );
  beamCone.position.y = 1.25;
  scene.add(beamCone);

  // 3. High-Detail 3D Organic Seed (Two Hull Halves with Subtle Ridges)
  const seedGroup = new THREE.Group();
  seedGroup.position.set(0, 0.65, 0);

  const hullMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72, metalness: 0.08 });
  const hullGeo = new THREE.SphereGeometry(0.18, 16, 14, 0, Math.PI);
  hullGeo.scale(0.85, 1.45, 0.75);

  const leftHull = new THREE.Mesh(hullGeo, hullMat);
  leftHull.rotation.y = Math.PI / 2;
  leftHull.castShadow = true;
  const rightHull = new THREE.Mesh(hullGeo, hullMat);
  rightHull.rotation.y = -Math.PI / 2;
  rightHull.castShadow = true;

  // Subtle seed ridges
  const ridgeGeo = new THREE.TorusGeometry(0.14, 0.012, 6, 16);
  const ridge = new THREE.Mesh(ridgeGeo, new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
  ridge.rotation.y = Math.PI / 2;
  leftHull.add(ridge);

  seedGroup.add(leftHull, rightHull);
  scene.add(seedGroup);

  // 4. Delicate White Root Tendrils (TubeGeometry) growing downward into soil
  const rootGroup = new THREE.Group();
  rootGroup.position.set(0, 0.16, 0);
  const rootMat = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.65, emissive: 0xd9f99d, emissiveIntensity: 0.15 });
  const rootCurves = [
    [[0, 0, 0], [-0.08, -0.14, 0.06], [-0.22, -0.26, 0.14]],
    [[0, 0, 0], [0.1, -0.12, -0.05], [0.24, -0.24, -0.12]],
    [[0, 0, 0], [0.02, -0.18, 0.08], [-0.04, -0.32, 0.18]]
  ];
  rootCurves.forEach((pts) => {
    const c = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    const m = new THREE.Mesh(new THREE.TubeGeometry(c, 10, 0.016, 5, false), rootMat);
    rootGroup.add(m);
  });
  rootGroup.scale.set(1, 0.01, 1);
  rootGroup.visible = false;
  scene.add(rootGroup);

  // 5. Vibrant Green Double-Leafed Sprout with Subsurface-Like Emerald Glow
  const sproutGroup = new THREE.Group();
  sproutGroup.position.set(0, 0.18, 0);
  const sproutMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 0.35,
    roughness: 0.45
  });

  const stemCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.03, 0.35, 0),
    new THREE.Vector3(0, 0.72, 0)
  ]);
  const stemMesh = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 12, 0.026, 6, false), sproutMat);
  stemMesh.castShadow = true;
  sproutGroup.add(stemMesh);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.18, 0.18, 0.42, 0.08);
  leafShape.quadraticCurveTo(0.18, -0.08, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape);

  const leafA = new THREE.Mesh(leafGeo, new THREE.MeshStandardMaterial({
    color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.38, roughness: 0.4, side: THREE.DoubleSide
  }));
  leafA.position.set(0, 0.68, 0);
  leafA.rotation.z = 0.25;

  const leafB = leafA.clone();
  leafB.rotation.y = Math.PI;
  leafB.rotation.z = -0.25;

  sproutGroup.add(leafA, leafB);
  sproutGroup.scale.set(0.01, 0.01, 0.01);
  sproutGroup.visible = false;
  scene.add(sproutGroup);

  // 6. Floating Golden Spore Particles inside the Dome
  const sporeCount = 65;
  const sporeGeo = new THREE.BufferGeometry();
  const sporePos = new Float32Array(sporeCount * 3);
  for (let i = 0; i < sporeCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 1.1;
    sporePos[i * 3] = Math.cos(ang) * rad;
    sporePos[i * 3 + 1] = 0.25 + Math.random() * 1.9;
    sporePos[i * 3 + 2] = Math.sin(ang) * rad;
  }
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const spores = new THREE.Points(
    sporeGeo,
    new THREE.PointsMaterial({ color: 0xfde047, size: 0.048, transparent: true, opacity: 0.75 })
  );
  scene.add(spores);

  // 7. Cylindrical Glass Bio-Dome (placed last for clean transparency)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.18,
    roughness: 0.08,
    metalness: 0.05,
    clearcoat: 1.0,
    depthWrite: false
  });
  const glassWall = new THREE.Mesh(new THREE.CylinderGeometry(1.48, 1.48, 1.8, 40, 1, true), glassMat);
  glassWall.position.y = 0.9;
  scene.add(glassWall);

  const glassCap = new THREE.Mesh(new THREE.SphereGeometry(1.48, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), glassMat);
  glassCap.position.y = 1.8;
  scene.add(glassCap);

  // Floating Label
  const label = makeFloatingLabelSprite(`🌱 ${seedName}`, 'বায়ো-ডোম অঙ্কুরোদগম');
  label.position.set(0, 2.75, 0);
  scene.add(label);

  let germStart = performance.now();
  triggerSeedGermination = (newName) => {
    germStart = performance.now();
    if (newName) {
      label.material.map.dispose();
      const updated = makeFloatingLabelSprite(`🌱 ${newName}`, 'বায়ো-ডোম অঙ্কুরোদগম');
      label.material.map = updated.material.map;
      label.material.needsUpdate = true;
      updated.geometry.dispose();
      updated.material.dispose();
    }
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const elapsed = (now - germStart) / 1000;

    // Floating golden spores
    const sArr = sporeGeo.attributes.position.array;
    for (let i = 0; i < sporeCount; i++) {
      sArr[i * 3 + 1] += 0.0028;
      if (sArr[i * 3 + 1] > 2.2) sArr[i * 3 + 1] = 0.25;
    }
    sporeGeo.attributes.position.needsUpdate = true;

    // Germination sequence:
    // 0 - 1.0s: Seed lowers into soil
    const dropT = Math.min(1, elapsed / 1.0);
    seedGroup.position.y = 0.65 - dropT * 0.45;
    seedGroup.rotation.y = elapsed * 0.6 * (1 - dropT);

    // 1.0 - 2.0s: Hull cracks open
    const crackT = Math.max(0, Math.min(1, (elapsed - 0.95) / 0.85));
    leftHull.rotation.z = crackT * 0.45;
    leftHull.position.x = -crackT * 0.08;
    rightHull.rotation.z = -crackT * 0.45;
    rightHull.position.x = crackT * 0.08;

    // 1.7 - 3.3s: White root tendrils grow downward
    if (elapsed > 1.65) {
      rootGroup.visible = true;
      const rT = Math.min(1, (elapsed - 1.65) / 1.4);
      rootGroup.scale.set(1, 0.05 + 0.95 * (1 - Math.pow(1 - rT, 3)), 1);
    } else {
      rootGroup.visible = false;
    }

    // 2.4 - 4.8s: Vibrant green double-leafed sprout emerges & unfurls
    if (elapsed > 2.35) {
      sproutGroup.visible = true;
      const spT = Math.min(1, (elapsed - 2.35) / 2.0);
      const spEase = 1 - Math.pow(1 - spT, 3);
      sproutGroup.scale.setScalar(0.05 + 0.95 * spEase);

      const unfurl = Math.max(0, Math.min(1, (elapsed - 3.1) / 1.3));
      leafA.scale.setScalar(0.3 + 0.7 * unfurl);
      leafB.scale.setScalar(0.3 + 0.7 * unfurl);
      sproutGroup.rotation.z = Math.sin(elapsed * 2.0) * 0.05;
    } else {
      sproutGroup.visible = false;
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let triggerLoanScoreAnim = null;

function createBankSignTexture(text) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 120);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 54px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text, 256, 82);
  return new THREE.CanvasTexture(c);
}

function render3DLoanGaugeScene(canvasId) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 280;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e293b, 0.025);

  const baseCamPos = new THREE.Vector3(0.2, 3.1, 7.6);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
  camera.position.copy(baseCamPos);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 3.5;
    controls.maxDistance = 14;
    controls.target.set(0, 0.75, 0);
  }

  // Golden-Hour Skybox Dome
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0xea580c) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.6,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  // Warm Golden-Hour Sunlight & Soft Shadows
  scene.add(new THREE.AmbientLight(0xfef3c7, 0.55));
  scene.add(new THREE.HemisphereLight(0xfde68a, 0x1e293b, 0.45));
  const sun = new THREE.DirectionalLight(0xfffbeb, 1.45);
  sun.position.set(5, 10, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -7;
  sun.shadow.camera.right = 7;
  sun.shadow.camera.top = 7;
  sun.shadow.camera.bottom = -7;
  scene.add(sun);

  const bumpTex = createProceduralBumpTexture(128, 65);

  // 1. Rural-to-Town Diorama Base + Cobblestone Pathway + Trees
  const baseSoil = new THREE.Mesh(
    new THREE.BoxGeometry(8.8, 0.45, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  baseSoil.position.y = -0.22;
  baseSoil.receiveShadow = true;
  scene.add(baseSoil);

  const grassBed = new THREE.Mesh(
    new THREE.BoxGeometry(8.85, 0.14, 4.85),
    new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.88, bumpMap: bumpTex, bumpScale: 0.025 })
  );
  grassBed.position.y = 0.04;
  grassBed.receiveShadow = true;
  scene.add(grassBed);

  // Cobblestone / Brick Pathway from Left Farmer (-2.5) to Bank Counter (+1.45)
  const stoneMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 });
  for (let i = 0; i < 11; i++) {
    const px = -2.4 + i * 0.38;
    const brick = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.04, 0.82), stoneMat);
    brick.position.set(px, 0.12, 0.45);
    brick.receiveShadow = true;
    scene.add(brick);
  }

  // Surrounding Rural Trees
  [[-3.7, -1.6], [-3.5, 1.7], [3.8, -1.7]].forEach(([tx, tz]) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.75, 7), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    tr.position.set(tx, 0.48, tz);
    tr.castShadow = true;
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.15, 7), new THREE.MeshStandardMaterial({ color: 0x15803d }));
    cr.position.set(tx, 1.25, tz);
    cr.castShadow = true;
    scene.add(tr, cr);
  });

  // 2. Small Farmland Plot Beside Farmer (Left: x = -2.9, z = -0.95)
  const farmPlot = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 0.12, 1.35),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95 })
  );
  farmPlot.position.set(-2.9, 0.14, -0.95);
  farmPlot.receiveShadow = true;
  scene.add(farmPlot);

  const plotCrops = new THREE.Group();
  plotCrops.position.set(-2.9, 0.2, -0.95);
  const cropMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.6 });
  for (let r = -0.45; r <= 0.45; r += 0.3) {
    for (let c = -0.6; c <= 0.6; c += 0.3) {
      const stalk = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.48, 5), cropMat);
      stalk.position.set(c, 0.24, r);
      stalk.castShadow = true;
      plotCrops.add(stalk);
    }
  }
  plotCrops.scale.set(1, 0.35, 1); // Small sprouts initially, flourish when approved!
  scene.add(plotCrops);

  // 3. Modern 3D Krishi Bank (কৃষি ব্যাংক) Building on Right (x = 2.35)
  const bankGroup = new THREE.Group();
  bankGroup.position.set(2.35, 0.12, -0.15);

  const bankWallMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9, roughness: 0.35, metalness: 0.1, emissive: 0x10b981, emissiveIntensity: 0
  });
  const bankBack = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.95, 1.85), bankWallMat);
  bankBack.position.set(0.35, 0.98, -0.2);
  bankBack.castShadow = true;
  bankBack.receiveShadow = true;
  bankGroup.add(bankBack);

  // Marble-Textured Columns
  const marbleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.15 });
  [-0.85, 0.85].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 1.95, 14), marbleMat);
    col.position.set(-0.75, 0.98, cz);
    col.castShadow = true;
    bankGroup.add(col);
  });

  // Glowing Glass Windows
  const bankWinMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0xfde047, emissiveIntensity: 0.45 });
  const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.06), bankWinMat);
  sideWin.position.set(0.35, 1.15, 0.74);
  bankGroup.add(sideWin);

  // Open Reception Counter + Bank Officer inside
  const counter = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.72, 1.45),
    new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.4, metalness: 0.3 })
  );
  counter.position.set(-0.72, 0.36, 0.1);
  counter.castShadow = true;
  bankGroup.add(counter);

  const officer = new THREE.Group();
  officer.position.set(-0.32, 0.45, 0.1);
  const offBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.5, 10), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
  offBody.position.y = 0.25;
  const offHead = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  offHead.position.y = 0.62;
  officer.add(offBody, offHead);
  bankGroup.add(officer);

  // Glowing Bengali Signboard '🏦 কৃষি ব্যাংক'
  const signMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.5, 1.95),
    new THREE.MeshStandardMaterial({ map: createBankSignTexture('🏦 কৃষি ব্যাংক'), emissive: 0x10b981, emissiveIntensity: 0.25 })
  );
  signMesh.position.set(-0.68, 2.15, 0);
  bankGroup.add(signMesh);
  scene.add(bankGroup);

  // Holographic Emerald Verification Scan Ring over Counter
  const scanRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.03, 10, 32),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0 })
  );
  scanRing.rotation.x = Math.PI / 2;
  scanRing.position.set(1.58, 0.9, 0.05);
  scene.add(scanRing);

  // Golden Loan Packet & Coins handed across Counter when Approved
  const loanPacket = new THREE.Group();
  const noteBundle = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.1, 0.18),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 0.4 })
  );
  const goldCoin = new THREE.Mesh(
    new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16),
    new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.95, roughness: 0.15, emissive: 0xf59e0b, emissiveIntensity: 0.35 })
  );
  goldCoin.position.set(0.05, 0.09, 0);
  loanPacket.add(noteBundle, goldCoin);
  loanPacket.position.set(1.75, 0.92, 0.05);
  loanPacket.visible = false;
  scene.add(loanPacket);

  // 4. Articulated 3D Farmer with Mathal & Land Documents Folder (Left: x = -2.35)
  const farmer = new THREE.Group();
  const farmerHomeX = -2.35;
  const farmerCounterX = 1.15;
  farmer.position.set(farmerHomeX, 0.12, 0.42);
  farmer.rotation.y = Math.PI / 2; // facing right toward Krishi Bank

  const legGeo = new THREE.CylinderGeometry(0.06, 0.055, 0.42, 8);
  const legMat = new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.8 });
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.09, 0.42, 0);
  const lLeg = new THREE.Mesh(legGeo, legMat);
  lLeg.position.y = -0.21;
  lLeg.castShadow = true;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.09, 0.42, 0);
  const rLeg = new THREE.Mesh(legGeo, legMat);
  rLeg.position.y = -0.21;
  rLeg.castShadow = true;
  rightLegPivot.add(rLeg);
  farmer.add(leftLegPivot, rightLegPivot);

  const upperBody = new THREE.Group();
  upperBody.position.y = 0.42;
  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.17, 0.2, 0.5, 12),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 })
  );
  torso.position.y = 0.25;
  torso.castShadow = true;
  upperBody.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 14), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  head.position.y = 0.62;
  head.castShadow = true;
  const mathal = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.18, 16), new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.85 }));
  mathal.position.y = 0.77;
  mathal.castShadow = true;
  upperBody.add(head, mathal);

  // Articulated Arms + Land Documents Folder (ফাইল)
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd97746 });
  const armGeo = new THREE.CylinderGeometry(0.042, 0.038, 0.34, 8);

  const leftShoulder = new THREE.Group();
  leftShoulder.position.set(-0.2, 0.44, 0);
  const lArm = new THREE.Mesh(armGeo, skinMat);
  lArm.position.y = -0.17;
  leftShoulder.add(lArm);

  const rightShoulder = new THREE.Group();
  rightShoulder.position.set(0.2, 0.44, 0);
  const rArm = new THREE.Mesh(armGeo, skinMat);
  rArm.position.y = -0.17;
  rightShoulder.add(rArm);

  const docFolder = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.26, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.4 })
  );
  docFolder.position.set(0, -0.32, 0.12);
  docFolder.rotation.x = 0.6;
  rightShoulder.add(docFolder);

  upperBody.add(leftShoulder, rightShoulder);
  farmer.add(upperBody);
  scene.add(farmer);

  // 5. Floating Status Badge / Speech Bubble + Celebratory Sparkles
  const statusCanvas = document.createElement('canvas');
  statusCanvas.width = 512;
  statusCanvas.height = 150;
  const statusTex = new THREE.CanvasTexture(statusCanvas);
  const statusSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: statusTex, transparent: true, depthTest: false }));
  statusSprite.position.set(1.15, 2.35, 0.25);
  statusSprite.scale.set(3.4, 1.0, 1);
  statusSprite.visible = false;
  scene.add(statusSprite);

  const sparkCount = 55;
  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(sparkCount * 3);
  const sparkVel = [];
  for (let i = 0; i < sparkCount; i++) {
    sparkPos[i * 3] = 0;
    sparkPos[i * 3 + 1] = -5;
    sparkPos[i * 3 + 2] = 0;
    sparkVel.push({ vx: (Math.random() - 0.5) * 2.5, vy: 1.2 + Math.random() * 2.0, vz: (Math.random() - 0.5) * 2.5 });
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xfde047, size: 0.08, transparent: true, opacity: 0 });
  const sparks = new THREE.Points(sparkGeo, sparkMat);
  scene.add(sparks);

  let animPhase = 'idle'; // 'checking' | 'approved' | 'rejected' | 'idle'
  let phaseStart = performance.now();
  let camFollowTarget = null;
  let camFollowPos = null;

  triggerLoanScoreAnim = (score, isEligible, maxLoan = 0) => {
    animPhase = isEligible ? 'checking_ok' : 'checking_no';
    phaseStart = performance.now();
    statusSprite.visible = false;
    loanPacket.visible = false;
    docFolder.visible = true;
    farmer.position.x = farmerHomeX;
    plotCrops.scale.set(1, 0.35, 1);
    bankWallMat.emissiveIntensity = 0;

    drawSpeechBubbleTexture(
      statusCanvas,
      isEligible ? `সর্বোচ্চ ৳${Math.round(maxLoan).toLocaleString('bn-BD')}` : 'বয়স (১৮-৬৫) ও জমির তথ্য দিন',
      isEligible ? 'ঋণ অনুমোদিত! ✅' : 'শর্ত পূরণ হয়নি ⚠️'
    );
    statusTex.needsUpdate = true;

    camFollowTarget = new THREE.Vector3(0.6, 0.75, 0.2);
    camFollowPos = new THREE.Vector3(0.8, 2.7, 6.2);
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - phaseStart) / 1000;

    if (animPhase === 'idle') {
      upperBody.scale.y = 1 + Math.sin(t * 2) * 0.025;
      leftLegPivot.rotation.x = 0;
      rightLegPivot.rotation.x = 0;
      leftShoulder.rotation.x = 0;
      rightShoulder.rotation.x = -0.35;
      scanRing.material.opacity = 0;
      sparkMat.opacity = 0;
    } else {
      // Phase 1 (0 - 1.5s): Farmer walks smoothly along pathway to Bank Counter
      if (elapsed < 1.5) {
        const walkT = elapsed / 1.5;
        const ease = 1 - Math.pow(1 - walkT, 2);
        farmer.position.x = farmerHomeX + (farmerCounterX - farmerHomeX) * ease;
        const swing = Math.sin(elapsed * 12) * 0.45;
        leftLegPivot.rotation.x = swing;
        rightLegPivot.rotation.x = -swing;
        leftShoulder.rotation.x = -swing * 0.7;
        rightShoulder.rotation.x = -0.45;
        scanRing.material.opacity = 0;
      }
      // Phase 2 (1.5 - 3.0s): Hand over documents + Emerald Holographic Verification Scan
      else if (elapsed < 3.0) {
        farmer.position.x = farmerCounterX;
        leftLegPivot.rotation.x = 0;
        rightLegPivot.rotation.x = 0;
        rightShoulder.rotation.x = -1.15; // extend folder to counter

        const scanT = (elapsed - 1.5) / 1.5;
        scanRing.material.opacity = Math.sin(scanT * Math.PI) * 0.9;
        scanRing.position.y = 0.65 + Math.sin(elapsed * 8) * 0.35;
        scanRing.material.color.setHex(0x10b981);
      }
      // Phase 3 (3.0s+): Approved OR Ineligible Outcome
      else {
        scanRing.material.opacity = 0;
        docFolder.visible = false;
        statusSprite.visible = true;
        const outT = elapsed - 3.0;
        const pop = Math.min(1, outT / 0.4);
        statusSprite.scale.set(3.4 * pop, 1.0 * pop, 1);

        if (animPhase === 'checking_ok') {
          // Bank glows emerald, Officer hands over Loan Packet, Farmer celebrates & Farmland flourishes!
          bankWallMat.emissive.setHex(0x10b981);
          bankWallMat.emissiveIntensity = 0.35 + Math.sin(t * 2) * 0.1;

          loanPacket.visible = true;
          const handT = Math.min(1, outT / 0.7);
          loanPacket.position.x = 1.75 - handT * 0.38;
          loanPacket.position.y = 0.92 + Math.sin(handT * Math.PI) * 0.18;

          // Farmer celebrates with raised arms & joyful bounce
          farmer.position.y = 0.12 + Math.abs(Math.sin(outT * 6)) * 0.14;
          leftShoulder.rotation.z = -2.4;
          rightShoulder.rotation.z = 2.4;
          rightShoulder.rotation.x = 0;

          // Farmland plot flourishes with lush green crops!
          const growT = Math.min(1, outT / 1.4);
          plotCrops.scale.set(1, 0.35 + growT * 1.15, 1);

          // Celebratory golden sparkle burst
          const sp = Math.min(1, outT / 1.8);
          sparkMat.opacity = sp < 1 ? (1 - sp) * 0.95 : 0;
          const arr = sparkGeo.attributes.position.array;
          for (let i = 0; i < sparkCount; i++) {
            arr[i * 3] = farmerCounterX + sparkVel[i].vx * sp;
            arr[i * 3 + 1] = 0.9 + sparkVel[i].vy * sp - sp * sp * 1.2;
            arr[i * 3 + 2] = 0.42 + sparkVel[i].vz * sp;
          }
          sparkGeo.attributes.position.needsUpdate = true;
        } else {
          // Polite amber pulse at counter
          bankWallMat.emissive.setHex(0xf59e0b);
          bankWallMat.emissiveIntensity = 0.25 + Math.sin(t * 4) * 0.15;
          leftShoulder.rotation.z = 0;
          rightShoulder.rotation.z = 0;
          rightShoulder.rotation.x = -0.2;
          sparkMat.opacity = 0;
        }
      }
    }

    if (camFollowTarget && camFollowPos && controls) {
      controls.target.lerp(camFollowTarget, 0.05);
      camera.position.lerp(camFollowPos, 0.05);
      if (camera.position.distanceTo(camFollowPos) < 0.08) {
        camFollowTarget = null;
        camFollowPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let rotateToSeason = null;
let updateRotationPlanLabels = null;

function render3DCropRotationWheel(canvasId, seasonNames = ['ধান', 'সরিষা/ডাল', 'সবজি']) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 280;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x1e293b, 0.025);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
  camera.position.set(0, 4.2, 6.2);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 3.6;
    controls.maxDistance = 13;
    controls.target.set(0, 0.35, 0);
  }

  // 1. Scenic 3D Sky Dome + Drifting Clouds + Distant Rural Tree Silhouettes
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0x0284c7) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.65,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat));

  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.78 });
  for (let c = 0; c < 4; c++) {
    const cl = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.85 - b * 0.14, 0), cloudMat);
      puff.position.set((b - 1) * 0.8, (b % 2) * 0.2, 0);
      puff.scale.set(1.3, 0.65, 0.85);
      cl.add(puff);
    }
    cl.position.set(-12 + c * 8, 5.2 + (c % 2) * 1.1, -13 - (c % 2) * 3);
    scene.add(cl);
    clouds.push(cl);
  }

  // Distant Rural Tree Silhouettes
  for (let t = 0; t < 12; t++) {
    const ang = (t / 12) * Math.PI * 2;
    const dist = 14 + (t % 3) * 2.5;
    const dTree = new THREE.Mesh(
      new THREE.ConeGeometry(0.75, 1.8, 6),
      new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.95 })
    );
    dTree.position.set(Math.cos(ang) * dist, -0.4, Math.sin(ang) * dist);
    scene.add(dTree);
  }

  // Lighting: Warm Sunlight + Spotlight over Active Front Wedge + Soft Shadows
  scene.add(new THREE.AmbientLight(0xdcfce7, 0.52));
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x3f2e18, 0.45));
  const activeSpot = new THREE.SpotLight(0xfffbeb, 1.85, 22, Math.PI / 4, 0.45);
  activeSpot.position.set(2, 7.5, 4.5);
  activeSpot.castShadow = true;
  activeSpot.shadow.mapSize.set(1024, 1024);
  scene.add(activeSpot);

  const bumpTex = createProceduralBumpTexture(128, 70);

  // Island Wheel Group (rotates 120° per season)
  const wheelGroup = new THREE.Group();
  scene.add(wheelGroup);

  // 2. Thick Beveled 3D Circular Farm Island with Cutaway Soil Cross-Section
  const subsoilLayer = new THREE.Mesh(
    new THREE.CylinderGeometry(2.55, 2.32, 0.42, 36),
    new THREE.MeshStandardMaterial({ color: 0x6b3e1b, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  subsoilLayer.position.y = -0.36;
  subsoilLayer.receiveShadow = true;
  wheelGroup.add(subsoilLayer);

  const humusMat = new THREE.MeshStandardMaterial({
    color: 0x3e220d, roughness: 0.92, bumpMap: bumpTex, bumpScale: 0.04, emissive: 0x10b981, emissiveIntensity: 0.05
  });
  const humusLayer = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.55, 0.24, 36), humusMat);
  humusLayer.position.y = -0.04;
  humusLayer.receiveShadow = true;
  wheelGroup.add(humusLayer);

  // Glowing Underground Root & Soil-Health Core along Cutaway Edge
  const fertilityWaveMat = new THREE.MeshStandardMaterial({
    color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.55, transparent: true, opacity: 0.55
  });
  const edgeRootRing = new THREE.Mesh(new THREE.TorusGeometry(2.56, 0.04, 8, 48), fertilityWaveMat);
  edgeRootRing.rotation.x = Math.PI / 2;
  edgeRootRing.position.y = -0.14;
  wheelGroup.add(edgeRootRing);

  // 3. Three Terraced Plots + Mud/Stone Bunds (আইল) + Flowing Irrigation Channel (সেচ নালা)
  const sectorSpan = (Math.PI * 2) / 3 - 0.08;
  const wedgeRadius = 2.48;
  const wedgeMats = [
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.92, bumpMap: bumpTex, bumpScale: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.03 }),
    new THREE.MeshStandardMaterial({ color: 0x3e220d, roughness: 0.94, bumpMap: bumpTex, bumpScale: 0.03 })
  ];

  const seasonGroups = [];
  const wedgeLabels = [];
  const butterflies = [];
  const paddyStalkDummy = new THREE.Object3D();
  let paddyInstanced = null;
  const paddyInstances = [];

  for (let s = 0; s < 3; s++) {
    const startAng = s * ((Math.PI * 2) / 3) + 0.04;
    const wedge = new THREE.Mesh(
      new THREE.CylinderGeometry(wedgeRadius, wedgeRadius, 0.14, 24, 1, false, startAng, sectorSpan),
      wedgeMats[s]
    );
    wedge.position.y = 0.12 + s * 0.025; // Subtle terraced step height
    wedge.receiveShadow = true;
    wheelGroup.add(wedge);

    // Rustic Mud / Stone Bund (আইল)
    const bundAngle = s * ((Math.PI * 2) / 3);
    const bund = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 0.22, wedgeRadius),
      new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.03 })
    );
    bund.position.set(Math.sin(bundAngle) * (wedgeRadius / 2), 0.18, Math.cos(bundAngle) * (wedgeRadius / 2));
    bund.rotation.y = bundAngle;
    bund.castShadow = true;
    bund.receiveShadow = true;
    wheelGroup.add(bund);

    // Small Flowing Irrigation Water Channel (সেচ নালা) along Bund 0
    if (s === 0) {
      const canal = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.05, wedgeRadius * 0.95),
        new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0369a1, emissiveIntensity: 0.35, roughness: 0.15, transparent: true, opacity: 0.85 })
      );
      canal.position.set(Math.sin(bundAngle + 0.08) * (wedgeRadius / 2), 0.21, Math.cos(bundAngle + 0.08) * (wedgeRadius / 2));
      canal.rotation.y = bundAngle + 0.08;
      wheelGroup.add(canal);
    }

    const sGroup = new THREE.Group();
    const midAng = startAng + sectorSpan / 2;

    if (s === 0) {
      // মৌসুম ১: Shallow shimmering water + InstancedMesh arching paddy stalks
      const waterLayer = new THREE.Mesh(
        new THREE.CylinderGeometry(wedgeRadius - 0.12, wedgeRadius - 0.12, 0.04, 20, 1, false, startAng + 0.05, sectorSpan - 0.1),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.12, metalness: 0.4, transparent: true, opacity: 0.65 })
      );
      waterLayer.position.y = 0.2;
      sGroup.add(waterLayer);

      const pGeo = new THREE.CylinderGeometry(0.015, 0.025, 0.68, 5);
      pGeo.translate(0, 0.34, 0);
      const pMat = new THREE.MeshStandardMaterial({ color: 0x84cc15, roughness: 0.65 });
      paddyInstanced = new THREE.InstancedMesh(pGeo, pMat, 36);
      paddyInstanced.castShadow = true;
      let idx = 0;
      for (let ring = 0; ring < 3; ring++) {
        const dist = 0.68 + ring * 0.56;
        for (let sub = -5; sub <= 6; sub++) {
          if (idx >= 36) break;
          const a = midAng + (sub / 12) * (sectorSpan * 0.78);
          paddyInstances.push({ x: Math.sin(a) * dist, y: 0.2, z: Math.cos(a) * dist, phase: Math.random() * 6.28 });
          idx++;
        }
      }
      sGroup.add(paddyInstanced);
    } else if (s === 1) {
      // মৌসুম ২: Lush yellow flowering mustard/legumes + animated butterflies
      for (let ring = 0; ring < 2; ring++) {
        const dist = 0.85 + ring * 0.72;
        for (let sub = -2; sub <= 2; sub++) {
          const a = midAng + sub * 0.2;
          const cx = Math.sin(a) * dist;
          const cz = Math.cos(a) * dist;
          const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.46, 6), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
          stem.position.set(cx, 0.42, cz);
          const blossom = new THREE.Mesh(
            new THREE.SphereGeometry(0.11, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xeab308, emissiveIntensity: 0.28 })
          );
          blossom.position.set(cx, 0.68, cz);
          blossom.castShadow = true;
          sGroup.add(stem, blossom);
        }
      }
      // Tiny animated butterflies/bees above flowers
      for (let b = 0; b < 4; b++) {
        const bf = new THREE.Mesh(
          new THREE.PlaneGeometry(0.12, 0.08),
          new THREE.MeshBasicMaterial({ color: b % 2 === 0 ? 0xfef08a : 0xfb923c, side: THREE.DoubleSide })
        );
        const ba = midAng + (b - 1.5) * 0.22;
        bf.position.set(Math.sin(ba) * 1.25, 0.95 + (b % 2) * 0.15, Math.cos(ba) * 1.25);
        sGroup.add(bf);
        butterflies.push({ mesh: bf, baseY: bf.position.y, phase: b * 1.5 });
      }
    } else {
      // মৌসুম ৩: Raised plowed soil beds (উঁচু বেড) with cabbages & red ripe tomatoes
      for (let ring = 0; ring < 2; ring++) {
        const dist = 0.9 + ring * 0.68;
        const bed = new THREE.Mesh(
          new THREE.BoxGeometry(1.35, 0.12, 0.42),
          new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.95 })
        );
        bed.position.set(Math.sin(midAng) * dist, 0.26, Math.cos(midAng) * dist);
        bed.rotation.y = midAng + Math.PI / 2;
        bed.receiveShadow = true;
        sGroup.add(bed);

        for (let sub = -1; sub <= 1; sub++) {
          const a = midAng + sub * 0.24;
          const cx = Math.sin(a) * dist;
          const cz = Math.cos(a) * dist;
          const cab = new THREE.Mesh(
            new THREE.DodecahedronGeometry(0.16, 0),
            new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 })
          );
          cab.scale.set(1.2, 0.78, 1.2);
          cab.position.set(cx, 0.36, cz);
          cab.castShadow = true;
          sGroup.add(cab);

          // Red ripe tomatoes
          if (ring === 1) {
            const tom = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3 }));
            tom.position.set(cx + 0.12, 0.44, cz + 0.08);
            sGroup.add(tom);
          }
        }
      }
    }

    wheelGroup.add(sGroup);
    seasonGroups.push(sGroup);

    const lbl = makeFloatingLabelSprite(`মৌসুম ${s + 1}`, seasonNames[s] || '');
    lbl.scale.set(2.1, 0.6, 1);
    lbl.position.set(Math.sin(midAng) * 1.45, 1.4, Math.cos(midAng) * 1.45);
    wheelGroup.add(lbl);
    wedgeLabels.push(lbl);
  }

  // 4. Rain Shower for Season 1 (Paddy) & Nitrogen-Fixation Particles for Season 2 (Legumes)
  const rainCount = 120;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPos[i * 3] = (Math.random() - 0.5) * 3.0;
    rainPos[i * 3 + 1] = 0.3 + Math.random() * 2.5;
    rainPos[i * 3 + 2] = 0.3 + Math.random() * 2.0;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.PointsMaterial({ color: 0x38bdf8, size: 0.065, transparent: true, opacity: 0.75 });
  const rainPoints = new THREE.Points(rainGeo, rainMat);
  scene.add(rainPoints);

  const nitroCount = 65;
  const nitroGeo = new THREE.BufferGeometry();
  const nitroPos = new Float32Array(nitroCount * 3);
  const nitroSeeds = [];
  const legumeAngle = ((Math.PI * 2) / 3) + sectorSpan / 2 + 0.04;
  for (let i = 0; i < nitroCount; i++) {
    const lx = Math.sin(legumeAngle) * (0.7 + Math.random() * 1.1);
    const lz = Math.cos(legumeAngle) * (0.7 + Math.random() * 1.1);
    nitroPos[i * 3] = lx;
    nitroPos[i * 3 + 1] = 0.25;
    nitroPos[i * 3 + 2] = lz;
    nitroSeeds.push({ sx: lx, sz: lz, tx: (Math.random() - 0.5) * 4.2, tz: (Math.random() - 0.5) * 4.2, offset: Math.random() });
  }
  nitroGeo.setAttribute('position', new THREE.BufferAttribute(nitroPos, 3));
  const nitroPoints = new THREE.Points(nitroGeo, new THREE.PointsMaterial({ color: 0x34d399, size: 0.085, transparent: true, opacity: 0.9 }));
  wheelGroup.add(nitroPoints);

  // Floating Soil Health Boost Badge
  const healthBadge = makeFloatingLabelSprite('মাটির উর্বরতা +৩৫% বৃদ্ধি', 'নাইট্রোজেন সমৃদ্ধ ও সুস্থ মাটি');
  healthBadge.position.set(0, 2.35, 0);
  healthBadge.scale.set(3.2, 0.92, 1);
  scene.add(healthBadge);

  let activeSeason = 0;
  let targetRotY = -(sectorSpan / 2 + 0.04);
  let currentRotY = targetRotY;
  let rotVel = 0;
  let rechargeStart = performance.now();

  rotateToSeason = (seasonIdx) => {
    activeSeason = seasonIdx;
    const mid = seasonIdx * ((Math.PI * 2) / 3) + sectorSpan / 2 + 0.04;
    targetRotY = -mid;
    rechargeStart = performance.now();
  };

  updateRotationPlanLabels = (names) => {
    names.forEach((n, idx) => {
      if (wedgeLabels[idx]) {
        const updated = makeFloatingLabelSprite(`মৌসুম ${idx + 1}`, n || '');
        wedgeLabels[idx].material.map.dispose();
        wedgeLabels[idx].material.map = updated.material.map;
        wedgeLabels[idx].material.needsUpdate = true;
        updated.geometry.dispose();
        updated.material.dispose();
      }
    });
    rotateToSeason(1); // Rotate to highlight nitrogen-fixing rotation!
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const rechargeElapsed = (now - rechargeStart) / 1000;

    // Drifting clouds
    clouds.forEach((cl, idx) => {
      cl.position.x += 0.005 + idx * 0.001;
      if (cl.position.x > 16) cl.position.x = -16;
    });

    // Spring-eased 120° island rotation
    const force = (targetRotY - currentRotY) * 0.08;
    rotVel = (rotVel + force) * 0.8;
    currentRotY += rotVel;
    wheelGroup.rotation.y = currentRotY;

    // Crops smoothly grow up from soil on switch
    const growEase = Math.min(1, rechargeElapsed / 0.9);
    const gScale = 0.25 + 0.75 * (1 - Math.pow(1 - growEase, 3));
    seasonGroups.forEach((g) => g.scale.set(1, gScale, 1));

    // InstancedMesh paddy wind sway
    if (paddyInstanced) {
      paddyInstances.forEach((pi, i) => {
        paddyStalkDummy.position.set(pi.x, pi.y, pi.z);
        paddyStalkDummy.rotation.set(Math.cos(t + pi.phase) * 0.08, 0, Math.sin(t * 1.4 + pi.phase) * 0.14);
        paddyStalkDummy.updateMatrix();
        paddyInstanced.setMatrixAt(i, paddyStalkDummy.matrix);
      });
      paddyInstanced.instanceMatrix.needsUpdate = true;
    }

    // Butterflies fluttering over Season 2 flowers
    butterflies.forEach((bf) => {
      bf.mesh.position.y = bf.baseY + Math.sin(t * 3.5 + bf.phase) * 0.12;
      bf.mesh.rotation.x = Math.sin(t * 12 + bf.phase) * 0.5;
    });

    // Gentle passing rain shower when Season 1 is active
    rainMat.opacity = activeSeason === 0 ? 0.7 : 0;
    if (activeSeason === 0) {
      const rArr = rainGeo.attributes.position.array;
      for (let i = 0; i < rainCount; i++) {
        rArr[i * 3 + 1] -= 0.055;
        if (rArr[i * 3 + 1] < 0.25) rArr[i * 3 + 1] = 2.7;
      }
      rainGeo.attributes.position.needsUpdate = true;
    }

    // Glowing Green Soil Fertility Recharge Wave & Nitrogen-fixation downward/spread particles
    const wavePulse = rechargeElapsed < 2.5 ? Math.sin((rechargeElapsed / 2.5) * Math.PI) * 0.9 : 0;
    humusMat.emissiveIntensity = 0.05 + wavePulse * 0.45;
    fertilityWaveMat.emissiveIntensity = 0.5 + wavePulse * 0.8 + Math.sin(t * 1.5) * 0.2;

    const burstT = Math.min(1, rechargeElapsed / 3.5);
    const nArr = nitroGeo.attributes.position.array;
    for (let i = 0; i < nitroCount; i++) {
      const ns = nitroSeeds[i];
      const p = ((burstT + ns.offset) % 1);
      nArr[i * 3] = ns.sx + (ns.tx - ns.sx) * p;
      nArr[i * 3 + 1] = 0.35 - p * 0.48; // Travels down into roots & cutaway soil!
      nArr[i * 3 + 2] = ns.sz + (ns.tz - ns.sz) * p;
    }
    nitroGeo.attributes.position.needsUpdate = true;

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let triggerCinemaVideo = null;

function createScreenCanvasTexture(titleText, subText) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');

  const grad = ctx.createLinearGradient(0, 0, 512, 256);
  grad.addColorStop(0, 'rgba(6, 78, 59, 0.88)');
  grad.addColorStop(1, 'rgba(14, 116, 144, 0.88)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  // Play circle icon
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.arc(256, 95, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4ade80';
  ctx.beginPath();
  ctx.moveTo(246, 78);
  ctx.lineTo(276, 95);
  ctx.lineTo(246, 112);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 26px Segoe UI, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(titleText.slice(0, 28), 256, 175);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '20px Segoe UI, sans-serif';
  ctx.fillText(subText, 256, 215);

  return new THREE.CanvasTexture(c);
}

function render3DHolographicCinema(canvasId, initialTitle = 'ধান চাষের সম্পূর্ণ পদ্ধতি') {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  const baseCamPos = new THREE.Vector3(3.2, 2.2, 4.9);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.copy(baseCamPos);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 3.2;
    controls.maxDistance = 10;
    controls.target.set(0, 0.85, 0);
  }

  // Dark-Mode Studio Lighting
  scene.add(new THREE.AmbientLight(0x94a3b8, 0.35));
  const rim = new THREE.DirectionalLight(0x06b6d4, 0.9);
  rim.position.set(-4, 4, -3);
  scene.add(rim);
  const projLight = new THREE.PointLight(0x34d399, 1.5, 9);
  projLight.position.set(-1.3, 1.05, 0.9);
  scene.add(projLight);

  // Studio floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.5, 40),
    new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.75, metalness: 0.25 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // 1. Sleek Field Projector Unit on Dark-Emerald Tripod
  const tripodGroup = new THREE.Group();
  tripodGroup.position.set(-1.55, 0, 0.85);
  tripodGroup.rotation.y = 0.65;

  const legMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, metalness: 0.82, roughness: 0.28 });
  for (let l = 0; l < 3; l++) {
    const ang = (l / 3) * Math.PI * 2;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.05, 8), legMat);
    leg.position.set(Math.cos(ang) * 0.2, 0.48, Math.sin(ang) * 0.2);
    leg.rotation.z = Math.cos(ang) * 0.32;
    leg.rotation.x = Math.sin(ang) * -0.32;
    leg.castShadow = true;
    tripodGroup.add(leg);
  }

  const projBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.45, 0.28, 0.62),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.85, roughness: 0.25 })
  );
  projBody.position.set(0, 1.02, 0);
  projBody.castShadow = true;
  tripodGroup.add(projBody);

  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.13, 0.14, 16),
    new THREE.MeshBasicMaterial({ color: 0x2dd4bf })
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 1.02, 0.34);
  tripodGroup.add(lens);

  // Volumetric Translucent Emerald-Cyan Light Cone
  const beamGeo = new THREE.ConeGeometry(1.18, 2.75, 24, 1, true);
  beamGeo.translate(0, -1.375, 0);
  beamGeo.rotateX(-Math.PI / 2);
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0x14b8a6,
    transparent: true,
    opacity: 0.16,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  });
  const lightCone = new THREE.Mesh(beamGeo, beamMat);
  lightCone.position.set(0, 1.02, 0.38);
  tripodGroup.add(lightCone);

  scene.add(tripodGroup);

  // 2. Curved Floating Glass Display Screen
  const screenTex = createScreenCanvasTexture(initialTitle, 'কৃষি ভিডিও টিউটোরিয়াল');
  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTex,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide
  });
  const screenGeo = new THREE.CylinderGeometry(2.6, 2.6, 1.45, 28, 1, true, -0.52, 1.04);
  const screenMesh = new THREE.Mesh(screenGeo, screenMat);
  screenMesh.position.set(0.35, 1.1, -1.6);
  screenMesh.rotation.y = Math.PI + 0.35;
  scene.add(screenMesh);

  // Gentle pulse wave ring behind screen
  const waveRing = new THREE.Mesh(
    new THREE.RingGeometry(0.85, 0.92, 32),
    new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
  );
  waveRing.position.set(0.45, 1.1, -0.82);
  waveRing.rotation.y = 0.35;
  scene.add(waveRing);

  // 3. Miniature 3D Film Clapperboard beside Tripod
  const clapperGroup = new THREE.Group();
  clapperGroup.position.set(-2.25, 0.25, -0.15);
  clapperGroup.rotation.y = 0.45;

  const board = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.44, 0.05),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 })
  );
  board.castShadow = true;
  clapperGroup.add(board);

  const armPivot = new THREE.Group();
  armPivot.position.set(-0.31, 0.24, 0);
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(0.62, 0.08, 0.055),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
  );
  arm.position.set(0.31, 0.02, 0);
  armPivot.add(arm);
  clapperGroup.add(armPivot);
  scene.add(clapperGroup);

  // 4. Floating Dust Motes inside Light Beam
  const moteCount = 60;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    motePos[i * 3] = -1.5 + Math.random() * 2.8;
    motePos[i * 3 + 1] = 0.45 + Math.random() * 1.4;
    motePos[i * 3 + 2] = -0.9 + Math.random() * 1.8;
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const motes = new THREE.Points(
    moteGeo,
    new THREE.PointsMaterial({ color: 0x5eead4, size: 0.045, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending })
  );
  scene.add(motes);

  let snapStart = performance.now();
  triggerCinemaVideo = (title, duration) => {
    snapStart = performance.now();
    if (screenMat.map) screenMat.map.dispose();
    screenMat.map = createScreenCanvasTexture(title || 'টিউটোরিয়াল', `সময়কাল: ${duration || '১০:০০'}`);
    screenMat.needsUpdate = true;
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.0018;

    // Subtle camera float + screen pulse waves
    screenMesh.position.y = 1.1 + Math.sin(t) * 0.04;
    const waveScale = 1 + ((t * 0.6) % 1) * 0.45;
    waveRing.scale.setScalar(waveScale);
    waveRing.material.opacity = Math.max(0, (1 - ((t * 0.6) % 1)) * 0.55);

    // Dust motes drift
    const mArr = moteGeo.attributes.position.array;
    for (let i = 0; i < moteCount; i++) {
      mArr[i * 3 + 1] += 0.002;
      if (mArr[i * 3 + 1] > 1.85) mArr[i * 3 + 1] = 0.45;
    }
    moteGeo.attributes.position.needsUpdate = true;

    // Clapperboard snap animation when selecting a video
    const snapElapsed = (now - snapStart) / 1000;
    if (snapElapsed < 0.75) {
      if (snapElapsed < 0.35) {
        armPivot.rotation.z = (snapElapsed / 0.35) * 0.55;
      } else {
        const closeT = (snapElapsed - 0.35) / 0.4;
        armPivot.rotation.z = 0.55 * Math.max(0, 1 - closeT * 2.2);
      }
    } else {
      armPivot.rotation.z = 0;
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

let triggerReportExportAnim = null;
let updateReportDocHeader = null;

function createDocHeaderTexture(titleText = 'চাষাবাদ পরিকল্পনা রিপোর্ট') {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#064e3b';
  ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = '#34d399';
  ctx.fillRect(0, 118, 512, 10);
  ctx.fillStyle = '#fef08a';
  ctx.font = 'bold 34px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(titleText.slice(0, 28), 256, 76);
  return new THREE.CanvasTexture(c);
}

function createSealTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.strokeStyle = '#22c55e';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 236, 108);
  ctx.fillStyle = 'rgba(22, 163, 74, 0.22)';
  ctx.fillRect(10, 10, 236, 108);
  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 28px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('অনুমোদিত', 128, 56);
  ctx.font = 'bold 22px Segoe UI, sans-serif';
  ctx.fillText('READY ✅', 128, 94);
  return new THREE.CanvasTexture(c);
}

function render3DReportExportVault(canvasId, initialTitle = 'চাষাবাদ পরিকল্পনা রিপোর্ট') {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 280;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0f172a, 0.032);

  const baseCamPos = new THREE.Vector3(2.8, 3.1, 5.2);
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
  camera.position.copy(baseCamPos);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.08;
    controls.minDistance = 2.8;
    controls.maxDistance = 10;
    controls.target.set(0, 0.75, 0);
  }

  // Soft Volumetric Studio Lighting & Shadows
  scene.add(new THREE.AmbientLight(0xfef3c7, 0.5));
  scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x271509, 0.45));
  const keyLight = new THREE.DirectionalLight(0xfffbeb, 1.4);
  keyLight.position.set(4.5, 8.5, 5.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  scene.add(keyLight);
  const rim = new THREE.DirectionalLight(0x10b981, 0.85);
  rim.position.set(-4.5, 4, -4);
  scene.add(rim);

  const woodBump = createProceduralBumpTexture(110, 55);

  // 1. Rich 3D Executive Agri-Tech Desk (Dark Walnut Wood + Emerald-Trimmed Metal Inlays)
  const desk = new THREE.Mesh(
    new THREE.BoxGeometry(8.5, 0.3, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.55, metalness: 0.15, bumpMap: woodBump, bumpScale: 0.025 })
  );
  desk.position.y = -0.35;
  desk.receiveShadow = true;
  scene.add(desk);

  const deskInlay = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 0.02, 3.1),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.75 })
  );
  deskInlay.position.set(0.2, -0.19, 0);
  deskInlay.receiveShadow = true;
  scene.add(deskInlay);

  const inlayTrim = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(4.44, 0.025, 3.14)),
    new THREE.LineBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.75 })
  );
  inlayTrim.position.copy(deskInlay.position);
  scene.add(inlayTrim);

  // 2. Miniature Glass Terrarium/Planter on Left Corner Holding Lush Paddy Stalks
  const planterGroup = new THREE.Group();
  planterGroup.position.set(-2.55, -0.18, 0.35);

  const planterSoil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.46, 0.42, 0.28, 20),
    new THREE.MeshStandardMaterial({ color: 0x3e220d, roughness: 0.95 })
  );
  planterSoil.position.y = 0.14;
  planterGroup.add(planterSoil);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const stalk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.024, 0.65, 6),
      new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.6 })
    );
    stalk.position.set(Math.cos(a) * 0.18, 0.52, Math.sin(a) * 0.18);
    stalk.rotation.z = Math.cos(a) * -0.18;
    stalk.castShadow = true;
    planterGroup.add(stalk);
  }

  const glassBowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.52, 0.46, 0.75, 24, 1, true),
    new THREE.MeshPhysicalMaterial({ color: 0xe0f2fe, transparent: true, opacity: 0.22, roughness: 0.08, clearcoat: 1.0, depthWrite: false })
  );
  glassBowl.position.y = 0.38;
  planterGroup.add(glassBowl);
  scene.add(planterGroup);

  // 3. Luxury Brushed Aluminum & Dark-Emerald Leather 3D Smart Briefcase / Vault
  const vaultGroup = new THREE.Group();
  vaultGroup.position.set(0.25, 0.02, 0);

  const leatherMat = new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.55, metalness: 0.2, bumpMap: woodBump, bumpScale: 0.015 });
  const alumMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.9, roughness: 0.22 });
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.18 });

  const caseBottom = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.12, 2.55), leatherMat);
  caseBottom.position.y = -0.14;
  caseBottom.receiveShadow = true;
  vaultGroup.add(caseBottom);

  const innerGlow = new THREE.Mesh(
    new THREE.BoxGeometry(2.05, 0.04, 2.3),
    new THREE.MeshBasicMaterial({ color: 0x10b981, transparent: true, opacity: 0.35 })
  );
  innerGlow.position.y = -0.07;
  vaultGroup.add(innerGlow);

  const wallL = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.42, 2.55), alumMat);
  wallL.position.set(-1.1, 0.07, 0);
  const wallR = wallL.clone();
  wallR.position.x = 1.1;
  const wallB = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.42, 0.1), alumMat);
  wallB.position.set(0, 0.07, -1.22);
  const wallF = wallB.clone();
  wallF.position.z = 1.22;
  vaultGroup.add(wallL, wallR, wallB, wallF);

  // Hinged Lid with Golden Clasps & Security Lock Pulse
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.28, -1.22);
  const lidMesh = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.1, 2.55), leatherMat);
  lidMesh.position.set(0, 0, 1.22);
  lidMesh.castShadow = true;
  lidPivot.add(lidMesh);

  const claspL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.12), goldMat);
  claspL.position.set(-0.65, -0.02, 2.48);
  const claspR = claspL.clone();
  claspR.position.x = 0.65;
  lidPivot.add(claspL, claspR);

  const lockGlowMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.3 });
  const lockRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.035, 10, 28), lockGlowMat);
  lockRing.rotation.x = Math.PI / 2;
  lockRing.position.set(0, 0.06, 1.22);
  lidPivot.add(lockRing);

  lidPivot.rotation.x = -1.35;
  vaultGroup.add(lidPivot);
  scene.add(vaultGroup);

  // 4. Multi-Layered Frosted-Glass & Paper 3D Report Document
  const docGroup = new THREE.Group();
  docGroup.position.set(0.25, 1.28, 0);

  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(1.55, 0.045, 1.9),
    new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, transparent: true, opacity: 0.88, roughness: 0.18, clearcoat: 1.0 })
  );
  sheet.castShadow = true;
  docGroup.add(sheet);

  // Glowing Bengali Header Banner synced to dropdown
  const headerMat = new THREE.MeshBasicMaterial({ map: createDocHeaderTexture(initialTitle) });
  const headerStrip = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.32), headerMat);
  headerStrip.rotation.x = -Math.PI / 2;
  headerStrip.position.set(0, 0.026, -0.72);
  docGroup.add(headerStrip);

  // Extruded 3D Bar Charts + Pie Chart Segments
  const chartsGroup = new THREE.Group();
  chartsGroup.position.y = 0.025;
  const barColors = [0x22c55e, 0x38bdf8, 0xf59e0b, 0xa855f7];
  const bars = [];
  [0.24, 0.42, 0.32, 0.5].forEach((h, i) => {
    const geo = new THREE.BoxGeometry(0.15, h, 0.15);
    geo.translate(0, h / 2, 0);
    const bar = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: barColors[i], roughness: 0.3 }));
    bar.position.set(-0.45 + i * 0.22, 0, -0.2);
    bar.castShadow = true;
    chartsGroup.add(bar);
    bars.push(bar);
  });

  const pie1 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.09, 16, 1, false, 0, Math.PI * 1.25),
    new THREE.MeshStandardMaterial({ color: 0x10b981 })
  );
  pie1.position.set(0.35, 0.045, 0.35);
  const pie2 = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.12, 16, 1, false, Math.PI * 1.25, Math.PI * 0.75),
    new THREE.MeshStandardMaterial({ color: 0xfacc15 })
  );
  pie2.position.set(0.35, 0.06, 0.35);
  chartsGroup.add(pie1, pie2);
  docGroup.add(chartsGroup);

  // Official 'অনুমোদিত / READY' Stamp Seal on Corner of Document
  const sealMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.55, 0.28),
    new THREE.MeshBasicMaterial({ map: createSealTexture(), transparent: true, opacity: 0 })
  );
  sealMesh.rotation.x = -Math.PI / 2;
  sealMesh.position.set(-0.35, 0.028, 0.55);
  docGroup.add(sealMesh);

  // Emerald Laser Scanner Bar
  const laserMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const laserBar = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.05), laserMat);
  laserBar.position.set(0, 0.06, -0.9);
  docGroup.add(laserBar);

  scene.add(docGroup);

  // 5. Sleek Metallic 3D Verification Stamp Tool + Floating Confirmation Badge
  const stampTool = new THREE.Group();
  const stampHead = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.12, 16), alumMat);
  const stampHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 0.45, 12), goldMat);
  stampHandle.position.y = 0.26;
  stampTool.add(stampHead, stampHandle);
  stampTool.position.set(-0.1, 2.35, 0.55);
  stampTool.visible = false;
  scene.add(stampTool);

  const confirmBadge = makeFloatingLabelSprite('রিপোর্ট তৈরি সম্পন্ন! ✅', 'সুরক্ষিত ভল্টে সংরক্ষিত');
  confirmBadge.position.set(0.25, 1.9, 0);
  confirmBadge.visible = false;
  scene.add(confirmBadge);

  // 6. Emerald Data Particles Flowing from Paddy Planter onto Document + Dust Motes
  const flowCount = 35;
  const flowGeo = new THREE.BufferGeometry();
  const flowPos = new Float32Array(flowCount * 3);
  for (let i = 0; i < flowCount; i++) {
    flowPos[i * 3] = -2.55;
    flowPos[i * 3 + 1] = 0.5;
    flowPos[i * 3 + 2] = 0.35;
  }
  flowGeo.setAttribute('position', new THREE.BufferAttribute(flowPos, 3));
  const flowPoints = new THREE.Points(flowGeo, new THREE.PointsMaterial({ color: 0x34d399, size: 0.065, transparent: true, opacity: 0.85 }));
  scene.add(flowPoints);

  let exportAnimStart = -99999;

  updateReportDocHeader = (newTitle) => {
    if (headerMat.map) headerMat.map.dispose();
    headerMat.map = createDocHeaderTexture(newTitle);
    headerMat.needsUpdate = true;
  };

  triggerReportExportAnim = () => {
    exportAnimStart = performance.now();
    docGroup.visible = true;
    confirmBadge.visible = false;
    sealMesh.material.opacity = 0;
  };

  registerMiniCleanup(scene, renderer, controls);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - exportAnimStart) / 1000;

    // Flowing emerald data particles from miniature paddy planter to document
    const fArr = flowGeo.attributes.position.array;
    for (let i = 0; i < flowCount; i++) {
      const p = ((t * 0.55 + i / flowCount) % 1);
      fArr[i * 3] = -2.55 + (0.25 - -2.55) * p;
      fArr[i * 3 + 1] = 0.55 + Math.sin(p * Math.PI) * 1.15;
      fArr[i * 3 + 2] = 0.35 * (1 - p);
    }
    flowGeo.attributes.position.needsUpdate = true;

    if (exportAnimStart < 0 || elapsed > 5.5) {
      // Idle State: Document hovers gently, charts pulse softly
      docGroup.visible = true;
      docGroup.position.set(0.25, 1.28 + Math.sin(t) * 0.07, 0);
      docGroup.rotation.y = Math.sin(t * 0.5) * 0.14;
      bars.forEach((b, i) => { b.scale.y = 0.85 + Math.sin(t * 2.5 + i) * 0.18; });
      chartsGroup.scale.y = 1;
      lidPivot.rotation.x = -1.35;
      lockGlowMat.emissiveIntensity = 0.3;
      laserMat.opacity = 0;
      stampTool.visible = false;
      confirmBadge.visible = false;
    } else {
      // 3-Stage Export Packaging Sequence
      // Stage 1 (0.0s - 1.0s): Emerald Laser Scan & Rapid Chart Growth
      if (elapsed < 1.0) {
        const p = elapsed / 1.0;
        docGroup.rotation.y *= (1 - p);
        docGroup.position.set(0.25, 1.28, 0);
        laserMat.opacity = 0.9;
        laserBar.position.z = -0.85 + p * 1.7;
        bars.forEach((b) => { b.scale.y = 0.2 + p * 0.95; });
        chartsGroup.scale.y = 1;
      }
      // Stage 2 (1.0s - 1.6s): Official 3D Stamp Impact leaving 'অনুমোদিত / READY' Seal
      else if (elapsed < 1.6) {
        laserMat.opacity = 0;
        const p = (elapsed - 1.0) / 0.6;
        stampTool.visible = true;
        if (p < 0.5) {
          const down = p / 0.5;
          stampTool.position.y = 2.35 - down * 0.98;
        } else {
          const up = (p - 0.5) / 0.5;
          stampTool.position.y = 1.37 + up * 1.1;
          sealMesh.material.opacity = 1;
        }
      }
      // Stage 3 (1.6s - 2.8s): Charts retract, Doc glides into Briefcase, Lid shuts, Lock glows & Badge pops!
      else {
        stampTool.visible = false;
        sealMesh.material.opacity = 1;
        const p = Math.min(1, (elapsed - 1.6) / 1.0);
        const retractP = Math.min(1, p / 0.35);
        chartsGroup.scale.y = Math.max(0.03, 1 - retractP * 0.97);

        if (p < 0.65) {
          const glideP = p / 0.65;
          docGroup.position.y = 1.28 - glideP * 1.28;
        } else {
          docGroup.visible = false;
          const lidP = Math.min(1, (p - 0.65) / 0.35);
          lidPivot.rotation.x = -1.35 * (1 - lidP);
          lockGlowMat.emissiveIntensity = 0.3 + lidP * 1.3;
          if (lidP > 0.75) {
            confirmBadge.visible = true;
          }
        }
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// ==========================================
// 2B. Quick Actions 3D Studio Helper & 7 Scenes
// ==========================================
function createStudio3DStage(canvasId, camPos = [4.5, 3.2, 5.2], target = [0, 0.6, 0]) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || typeof THREE === 'undefined') return null;
  disposeActiveMiniScene();

  const width = canvas.clientWidth || 760;
  const height = canvas.clientHeight || 265;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2(0x0f172a, 0.028);

  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
  camera.position.set(...camPos);

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  let controls = null;
  if (typeof THREE.OrbitControls === 'function') {
    controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI / 2.05;
    controls.minDistance = 2.8;
    controls.maxDistance = 14;
    controls.target.set(...target);
  }

  scene.add(new THREE.AmbientLight(0xdcfce7, 0.5));
  scene.add(new THREE.HemisphereLight(0xbae6fd, 0x1e293b, 0.45));

  const sun = new THREE.DirectionalLight(0xfffbeb, 1.35);
  sun.position.set(5, 9, 5);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x10b981, 0.75);
  rim.position.set(-5, 4, -4);
  scene.add(rim);

  registerMiniCleanup(scene, renderer, controls);
  return { canvas, scene, camera, renderer, controls, sun };
}

// --- Quick Action 1: Weather 3D Diorama ---
let setWeatherMode3D = null;
function render3DWeatherDiorama(canvasId, weatherData = {}) {
  const ctx = createStudio3DStage(canvasId, [5.0, 3.2, 5.6], [0, 0.75, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls, sun } = ctx;

  // 1. Dynamic ShaderMaterial Sky Dome + Volumetric Fog
  const skyUniforms = {
    topColor: { value: new THREE.Color(0x1e293b) },
    horizonColor: { value: new THREE.Color(0x64748b) }
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: skyUniforms,
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.65,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat));

  const bumpTex = createProceduralBumpTexture(128, 70);

  // 2. Thick Beveled 3D Terrain Island with Soil Cross-Section + Mud Bunds (আইল)
  const soilEdge = new THREE.Mesh(
    new THREE.CylinderGeometry(2.75, 2.25, 0.55, 36),
    new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.035 })
  );
  soilEdge.position.y = -0.28;
  soilEdge.receiveShadow = true;
  scene.add(soilEdge);

  const grassBase = new THREE.Mesh(
    new THREE.CylinderGeometry(2.82, 2.75, 0.16, 36),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.88, bumpMap: bumpTex, bumpScale: 0.025 })
  );
  grassBase.position.y = 0.06;
  grassBase.receiveShadow = true;
  scene.add(grassBase);

  // Terraced paddy plot + rustic mud bunds
  const paddyBed = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.12, 2.3),
    new THREE.MeshStandardMaterial({ color: 0x3e220d, roughness: 0.95 })
  );
  paddyBed.position.set(-0.55, 0.16, 0.25);
  paddyBed.receiveShadow = true;
  scene.add(paddyBed);

  const bundMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 });
  [[-1.8, 0.25, 0.16, 2.4], [0.7, 0.25, 0.16, 2.4], [-0.55, -0.9, 2.6, 0.16], [-0.55, 1.4, 2.6, 0.16]].forEach(([bx, bz, bw, bd]) => {
    const bund = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.18, bd), bundMat);
    bund.position.set(bx, 0.2, bz);
    bund.castShadow = true;
    bund.receiveShadow = true;
    scene.add(bund);
  });

  // 3. Shimmering Reflective Water Pond (পুকুর) + Concentric Rain Ripple Rings
  const pond = new THREE.Mesh(
    new THREE.CylinderGeometry(0.88, 0.88, 0.06, 24),
    new THREE.MeshStandardMaterial({ color: 0x0284c7, metalness: 0.78, roughness: 0.12, transparent: true, opacity: 0.88 })
  );
  pond.position.set(1.55, 0.14, 0.65);
  pond.receiveShadow = true;
  scene.add(pond);

  const ripples = [];
  for (let r = 0; r < 3; r++) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.12, 0.16, 24),
      new THREE.MeshBasicMaterial({ color: 0xbae6fd, side: THREE.DoubleSide, transparent: true, opacity: 0 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(1.55 + (r - 1) * 0.25, 0.18, 0.65 + (r % 2) * 0.2);
    scene.add(ring);
    ripples.push({ mesh: ring, offset: r * 0.33 });
  }

  // 4. Miniature Farmer's Cottage with Warm Glowing Windows
  const cottage = new THREE.Group();
  cottage.position.set(1.35, 0.14, -1.05);
  cottage.rotation.y = -0.4;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.85), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }));
  walls.position.y = 0.32;
  walls.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.82, 0.55, 4), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 }));
  roof.position.y = 0.9;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  const win = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.04), new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.0 }));
  win.position.set(0, 0.38, 0.43);
  cottage.add(walls, roof, win);
  scene.add(cottage);

  // 5. Spinning 3D Farm Windmill / Weather Vane on Corner
  const windmill = new THREE.Group();
  windmill.position.set(-1.95, 0.14, -1.15);
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.16, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7 }));
  tower.position.y = 0.68;
  tower.castShadow = true;
  const rotorPivot = new THREE.Group();
  rotorPivot.position.set(0, 1.32, 0.12);
  for (let b = 0; b < 4; b++) {
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.52, 0.02), new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 }));
    blade.position.set(Math.cos(b * Math.PI / 2) * 0.26, Math.sin(b * Math.PI / 2) * 0.26, 0);
    blade.rotation.z = b * Math.PI / 2 + Math.PI / 2;
    rotorPivot.add(blade);
  }
  windmill.add(tower, rotorPivot);
  scene.add(windmill);

  // 6. Lush 3D Paddy Plants (InstancedMesh) Swaying in Sinusoidal Wind Waves
  const pCount = 64;
  const pGeo = new THREE.CylinderGeometry(0.014, 0.028, 0.72, 5);
  pGeo.translate(0, 0.36, 0);
  const pMat = new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.62 });
  const paddyInstanced = new THREE.InstancedMesh(pGeo, pMat, pCount);
  paddyInstanced.castShadow = true;
  const paddyCoords = [];
  const dummy = new THREE.Object3D();
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const px = -1.55 + c * 0.28;
      const pz = -0.68 + r * 0.26;
      paddyCoords.push({ x: px, y: 0.2, z: pz, phase: px * 1.4 + pz * 0.9 });
    }
  }
  scene.add(paddyInstanced);

  // 7. Glowing Sun Orb + Volumetric God Rays + Golden Pollen Motes
  const sunGroup = new THREE.Group();
  sunGroup.position.set(2.1, 2.75, -1.6);
  const sunOrb = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 20), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  sunGroup.add(sunOrb);

  const godRayMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending
  });
  const godRays = new THREE.Mesh(new THREE.ConeGeometry(1.65, 3.2, 16, 1, true), godRayMat);
  godRays.position.set(-0.6, -1.4, 0.5);
  godRays.rotation.z = -0.4;
  sunGroup.add(godRays);
  scene.add(sunGroup);

  const pollenGeo = new THREE.BufferGeometry();
  const pollenPos = new Float32Array(45 * 3);
  for (let i = 0; i < 45; i++) {
    pollenPos[i * 3] = (Math.random() - 0.5) * 4.5;
    pollenPos[i * 3 + 1] = 0.4 + Math.random() * 1.8;
    pollenPos[i * 3 + 2] = (Math.random() - 0.5) * 4.5;
  }
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenMat = new THREE.PointsMaterial({ color: 0xfde047, size: 0.055, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(pollenGeo, pollenMat));

  // 8. Multi-Layered Fluffy Cumulus Clouds
  const cloudGroup = new THREE.Group();
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92, emissive: 0x000000, emissiveIntensity: 0 });
  [[-1.1, 2.45, 0.1], [0.2, 2.6, -0.4], [1.2, 2.35, 0.5]].forEach(([cx, cy, cz]) => {
    for (let k = 0; k < 4; k++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.42 - k * 0.05, 12, 10), cloudMat);
      puff.position.set(cx + (k - 1.5) * 0.28, cy + (k % 2) * 0.12, cz);
      puff.scale.set(1.25, 0.75, 1.0);
      puff.castShadow = true;
      cloudGroup.add(puff);
    }
  });
  scene.add(cloudGroup);

  // 9. Angled Silver Rain Streaks (InstancedMesh) + Lightning
  const streakCount = 140;
  const streakGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.32, 4);
  const streakMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0 });
  const rainInstanced = new THREE.InstancedMesh(streakGeo, streakMat, streakCount);
  const rainDrops = [];
  for (let i = 0; i < streakCount; i++) {
    rainDrops.push({ x: (Math.random() - 0.5) * 4.8, y: 0.3 + Math.random() * 2.4, z: (Math.random() - 0.5) * 4.8, spd: 0.08 + Math.random() * 0.04 });
  }
  scene.add(rainInstanced);

  const lightning = new THREE.PointLight(0xe0f2fe, 0, 14);
  lightning.position.set(0, 2.6, 0);
  scene.add(lightning);

  // Floating Glassmorphic Telemetry Badge (positioned to side so clouds/sun remain clear)
  const badge = makeFloatingLabelSprite(
    `🌡️ ${weatherData.temp || '২৮°C'} • 💧 ${weatherData.humidity || '৬৫%'}`,
    `${weatherData.condition || 'আংশিক মেঘলা'} • ${weatherData.windSpeed || '১২ কিমি/ঘন্টা'}`
  );
  badge.scale.set(3.0, 0.85, 1);
  badge.position.set(-1.35, 1.75, 0.95);
  scene.add(badge);

  let mode = 'cloudy';
  setWeatherMode3D = (m) => { mode = m; };

  const cTopSunny = new THREE.Color(0x0284c7), cHorSunny = new THREE.Color(0xfde68a);
  const cTopCloudy = new THREE.Color(0x1e293b), cHorCloudy = new THREE.Color(0x64748b);
  const cTopRainy = new THREE.Color(0x020617), cHorRainy = new THREE.Color(0x334155);

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const t = performance.now() * 0.002;

    // Sky & Fog smooth transitions
    const tTop = mode === 'sunny' ? cTopSunny : mode === 'rainy' ? cTopRainy : cTopCloudy;
    const tHor = mode === 'sunny' ? cHorSunny : mode === 'rainy' ? cHorRainy : cHorCloudy;
    skyUniforms.topColor.value.lerp(tTop, 0.06);
    skyUniforms.horizonColor.value.lerp(tHor, 0.06);
    scene.fog.color.copy(skyUniforms.horizonColor.value);

    // Windmill spin & Sinusoidal paddy wind waves
    const windSpeed = mode === 'rainy' ? 0.16 : mode === 'cloudy' ? 0.08 : 0.04;
    const windAmp = mode === 'rainy' ? 0.25 : mode === 'cloudy' ? 0.14 : 0.06;
    rotorPivot.rotation.z -= windSpeed;

    for (let i = 0; i < pCount; i++) {
      const pc = paddyCoords[i];
      dummy.position.set(pc.x, pc.y, pc.z);
      dummy.rotation.set(Math.cos(t * 1.8 + pc.phase) * (windAmp * 0.4), 0, Math.sin(t * 2.5 + pc.phase) * windAmp);
      dummy.updateMatrix();
      paddyInstanced.setMatrixAt(i, dummy.matrix);
    }
    paddyInstanced.instanceMatrix.needsUpdate = true;

    // Clouds & Sun
    cloudGroup.position.x = Math.sin(t * 0.35) * 0.55;
    sunGroup.visible = mode !== 'rainy';
    godRayMat.opacity = mode === 'sunny' ? 0.16 : 0;
    pollenMat.opacity = mode === 'sunny' ? 0.75 : 0;
    sun.intensity = mode === 'sunny' ? 1.8 : mode === 'cloudy' ? 1.1 : 0.65;
    cloudMat.color.setHex(mode === 'rainy' ? 0x334155 : 0xf1f5f9);

    if (mode === 'sunny') {
      const pArr = pollenGeo.attributes.position.array;
      for (let i = 0; i < 45; i++) {
        pArr[i * 3 + 1] += 0.003;
        if (pArr[i * 3 + 1] > 2.2) pArr[i * 3 + 1] = 0.4;
      }
      pollenGeo.attributes.position.needsUpdate = true;
    }

    // Rain streaks, lightning & concentric pond ripples
    if (mode === 'rainy') {
      streakMat.opacity = 0.78;
      for (let i = 0; i < streakCount; i++) {
        const rd = rainDrops[i];
        rd.y -= rd.spd;
        rd.x -= rd.spd * 0.22; // Angled monsoon rain
        if (rd.y < 0.18) { rd.y = 2.5; rd.x = (Math.random() - 0.5) * 4.8; }
        dummy.position.set(rd.x, rd.y, rd.z);
        dummy.rotation.set(0, 0, -0.22);
        dummy.updateMatrix();
        rainInstanced.setMatrixAt(i, dummy.matrix);
      }
      rainInstanced.instanceMatrix.needsUpdate = true;

      const flash = Math.random() > 0.975 ? 5.0 : lightning.intensity * 0.85;
      lightning.intensity = flash;
      cloudMat.emissive.setHex(0xbae6fd);
      cloudMat.emissiveIntensity = flash * 0.15;

      ripples.forEach((rp) => {
        const p = (t * 0.7 + rp.offset) % 1;
        rp.mesh.scale.setScalar(0.5 + p * 2.2);
        rp.mesh.material.opacity = (1 - p) * 0.75;
      });
    } else {
      streakMat.opacity = 0;
      lightning.intensity = 0;
      cloudMat.emissiveIntensity = 0;
      ripples.forEach((rp) => { rp.mesh.material.opacity = 0; });
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 2: Market Price 3D Agri-Stall & Balance Scale ---
let selectMarketCrop3D = null;
function render3DMarketStall(canvasId, crops = []) {
  const ctx = createStudio3DStage(canvasId, [0.5, 2.7, 5.8], [0, 1.05, 0]);
  if (!ctx) return;
  const { canvas, scene, camera, renderer, controls } = ctx;

  // 1. Scenic Twilight Village Market Skybox + Courtyard
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0x7c2d12) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.6,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  const bumpTex = createProceduralBumpTexture(128, 70);

  const courtyard = new THREE.Mesh(
    new THREE.BoxGeometry(8.2, 0.25, 4.8),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.04 })
  );
  courtyard.position.y = -0.12;
  courtyard.receiveShadow = true;
  scene.add(courtyard);

  // 2. Wooden & Bamboo Market Stall + Corrugated Roof + Hanging Lantern + Vendor
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.85, bumpMap: bumpTex, bumpScale: 0.025 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.82 });

  const stallDeck = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.48, 2.2), woodMat);
  stallDeck.position.y = 0.24;
  stallDeck.receiveShadow = true;
  stallDeck.castShadow = true;
  scene.add(stallDeck);

  // Bamboo corner posts & rafters
  [[-2.4, -0.9], [2.4, -0.9], [-2.4, 0.9], [2.4, 0.9]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 2.35, 8), bambooMat);
    post.position.set(px, 1.18, pz);
    post.castShadow = true;
    scene.add(post);
  });

  // Corrugated / Thatched Roof Canopy
  const roof = new THREE.Mesh(
    new THREE.BoxGeometry(5.4, 0.14, 2.5),
    new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.85, bumpMap: bumpTex, bumpScale: 0.035 })
  );
  roof.position.set(0, 2.42, 0);
  roof.rotation.x = 0.16;
  roof.castShadow = true;
  scene.add(roof);

  // Warm Glowing Hanging Market Lantern
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(-0.2, 2.1, 0.85);
  const lanternBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.12, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  const lanternLight = new THREE.PointLight(0xfbbf24, 1.4, 7);
  lanternGroup.add(lanternBulb, lanternLight);
  scene.add(lanternGroup);

  // Friendly 3D Market Vendor behind Counter
  const vendor = new THREE.Group();
  vendor.position.set(-0.6, 0.48, -0.55);
  const vBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
  vBody.position.y = 0.32;
  const vHead = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  vHead.position.y = 0.78;
  vendor.add(vBody, vHead);
  scene.add(vendor);

  // 3. Four Plump Burlap Sacks Overflowing with 3D Paddy, Wheat, Potato, Onion
  const cropPresets = [
    { color: 0xfacc15, size: 0.055, scale: [0.8, 1.3, 0.8], count: 14 }, // Paddy grains
    { color: 0xf59e0b, size: 0.06, scale: [0.9, 1.1, 0.9], count: 14 },  // Wheat
    { color: 0xb45309, size: 0.11, scale: [1.3, 0.85, 1.0], count: 9 },  // Russet Potatoes
    { color: 0xbe185d, size: 0.1, scale: [1.0, 0.9, 1.0], count: 10 }    // Purplish-red Onions
  ];
  const burlapMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.94, bumpMap: bumpTex, bumpScale: 0.045 });
  const sacks = [];
  const sackHitMeshes = [];

  for (let i = 0; i < 4; i++) {
    const sx = -1.95 + i * 0.95;
    const sz = 0.32;
    const sackGroup = new THREE.Group();
    sackGroup.position.set(sx, 0.48, sz);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.37, 0.54, 16), burlapMat);
    body.position.y = 0.27;
    body.castShadow = true;
    body.userData = { cropIdx: i };
    sackGroup.add(body);
    sackHitMeshes.push(body);

    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.055, 8, 18), burlapMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.y = 0.52;
    sackGroup.add(collar);

    // Distinct 3D produce mound inside mouth
    const pSpec = cropPresets[i];
    const prodMat = new THREE.MeshStandardMaterial({ color: pSpec.color, roughness: i === 3 ? 0.28 : 0.65 });
    const mound = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 8), prodMat);
    mound.scale.set(1, 0.45, 1);
    mound.position.y = 0.5;
    sackGroup.add(mound);

    for (let k = 0; k < pSpec.count; k++) {
      const item = new THREE.Mesh(new THREE.SphereGeometry(pSpec.size, 8, 6), prodMat);
      item.scale.set(...pSpec.scale);
      const a = (k / pSpec.count) * Math.PI * 2;
      const r = (k % 3) * 0.08;
      item.position.set(Math.cos(a) * r, 0.58 + (k % 2) * 0.04, Math.sin(a) * r);
      sackGroup.add(item);
    }

    // Glowing emerald-gold highlight ring under active sack
    const ringMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.028, 8, 28), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.02;
    sackGroup.add(ring);

    scene.add(sackGroup);
    sacks.push({ sackGroup, ringMat, homeY: 0.48 });
  }

  // 4. Gleaming Brass 3D Balance Scale (পিতলের দাঁড়িপাল্লা) on Right Counter
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.94, roughness: 0.18 });
  const scaleGroup = new THREE.Group();
  scaleGroup.position.set(1.85, 0.48, 0.28);

  const scaleBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.08, 20), brassMat);
  scaleBase.position.y = 0.04;
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 1.15, 12), brassMat);
  stand.position.y = 0.6;
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 1.16;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.045, 0.045), brassMat);

  const panLGroup = new THREE.Group();
  panLGroup.position.set(-0.52, -0.45, 0);
  const panL = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.06, 16), brassMat);
  panLGroup.add(panL);

  const panRGroup = new THREE.Group();
  panRGroup.position.set(0.52, -0.45, 0);
  const panR = panL.clone();
  const brassWeight = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.14, 12), brassMat);
  brassWeight.position.y = 0.08;
  panRGroup.add(panR, brassWeight);

  beamPivot.add(beam, panLGroup, panRGroup);
  scaleGroup.add(scaleBase, stand, beamPivot);
  scene.add(scaleGroup);

  // Sample Scoop & Coin Sparkles for Weighing Animation
  const sampleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
  const sampleScoop = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), sampleMat);
  sampleScoop.visible = false;
  scene.add(sampleScoop);

  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(30 * 3);
  for (let i = 0; i < 30; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 1.4;
    sparkPos[i * 3 + 1] = 2.6 + Math.random() * 0.8;
    sparkPos[i * 3 + 2] = 0.2;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xfde047, size: 0.065, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  // 5. Price Badge Neatly Positioned Above Stall Canopy (y = 3.05)
  const firstCrop = crops[0] || { name: 'ধান', price: '১৮০০-২০০০ টাকা/মণ' };
  const priceBadge = makeFloatingLabelSprite(`💰 ${firstCrop.name}`, `▲ ${firstCrop.price}`);
  priceBadge.position.set(0, 3.05, 0.15);
  scene.add(priceBadge);

  let tipStart = performance.now();
  let activeIdx = 0;

  selectMarketCrop3D = (idx, name, price) => {
    activeIdx = idx % 4;
    tipStart = performance.now();
    sampleMat.color.setHex(cropPresets[activeIdx].color);
    const updated = makeFloatingLabelSprite(`💰 ${name}`, `▲ ${price}`);
    priceBadge.material.map.dispose();
    priceBadge.material.map = updated.material.map;
    priceBadge.material.needsUpdate = true;
    updated.geometry.dispose();
    updated.material.dispose();
  };

  // Direct click on 3D sacks
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(sackHitMeshes);
    if (hits.length) {
      const idx = hits[0].object.userData.cropIdx;
      const c = crops[idx] || { name: ['ধান', 'গম', 'আলু', 'পেঁয়াজ'][idx], price: 'বাজার দর' };
      selectMarketCrop3D(idx, c.name, c.price);
    }
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const tipElapsed = (now - tipStart) / 1000;

    // Gentle vendor nod & lantern swing
    vHead.rotation.y = Math.sin(t * 0.9) * 0.22;
    lanternGroup.rotation.z = Math.sin(t * 1.4) * 0.05;

    // Elevate & highlight selected sack
    sacks.forEach((s, i) => {
      const sel = i === activeIdx;
      s.ringMat.opacity = sel ? 0.85 : 0;
      const targetY = sel ? s.homeY + 0.14 : s.homeY;
      s.sackGroup.position.y += (targetY - s.sackGroup.position.y) * 0.12;
      s.sackGroup.scale.setScalar(sel ? 1.08 : 1.0);
    });

    // Sample scoop transfer + Damped spring balance scale oscillation
    if (tipElapsed < 2.2) {
      if (tipElapsed < 0.65) {
        const p = tipElapsed / 0.65;
        sampleScoop.visible = true;
        const sx = -1.95 + activeIdx * 0.95;
        sampleScoop.position.set(sx + (1.33 - sx) * p, 1.05 + Math.sin(p * Math.PI) * 0.75, 0.3);
      } else {
        sampleScoop.visible = true;
        sampleScoop.position.set(1.33, 1.18 + Math.sin(beamPivot.rotation.z) * -0.5, 0.28);
      }
      beamPivot.rotation.z = Math.sin(tipElapsed * Math.PI * 3.8) * 0.34 * (1 - tipElapsed / 2.2);
      sparkMat.opacity = Math.sin((tipElapsed / 2.2) * Math.PI) * 0.85;
    } else {
      sampleScoop.visible = false;
      beamPivot.rotation.z = Math.sin(t) * 0.04;
      sparkMat.opacity = 0;
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 3: Agriculture Office 3D Diorama & Route Pulse ---
let triggerOfficeRoute3D = null;

function createOfficeInfoBadgeTexture(officeName, distance, phone) {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 160;
  const ctx = c.getContext('2d');

  ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
  ctx.strokeStyle = '#34d399';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.roundRect(10, 10, 620, 140, 24);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#4ade80';
  ctx.font = 'bold 28px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`🏢 ${officeName}`, 320, 64);

  ctx.fillStyle = '#e2e8f0';
  ctx.font = '600 24px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.fillText(`📍 দূরত্ব: ${distance || '২.৫ কিমি'}   |   📞 ${phone || ''}`, 320, 114);

  return new THREE.CanvasTexture(c);
}

function render3DAgriOffice(canvasId, offices = []) {
  const ctx = createStudio3DStage(canvasId, [4.8, 3.6, 6.2], [0.2, 0.95, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls } = ctx;

  // 1. Scenic Daytime-to-Golden-Hour Sky Dome + Drifting Clouds + Distant Trees
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0284c7) },
      horizonColor: { value: new THREE.Color(0xfde68a) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.65,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat));

  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.95, transparent: true, opacity: 0.8 });
  for (let c = 0; c < 4; c++) {
    const cl = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(0.8 - b * 0.12, 0), cloudMat);
      puff.position.set((b - 1) * 0.75, (b % 2) * 0.18, 0);
      puff.scale.set(1.3, 0.65, 0.9);
      cl.add(puff);
    }
    cl.position.set(-12 + c * 8, 5.4 + (c % 2) * 0.8, -14);
    scene.add(cl);
    clouds.push(cl);
  }

  const bumpTex = createProceduralBumpTexture(128, 65);

  // 2. Campus Terrain, Asphalt Road with Dashed Markings, Sidewalk & Street Lamps
  const campusBase = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.3, 5.0),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  campusBase.position.y = -0.15;
  campusBase.receiveShadow = true;
  scene.add(campusBase);

  const sidewalk = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.06, 0.45),
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 })
  );
  sidewalk.position.set(0, 0.03, 0.72);
  sidewalk.receiveShadow = true;
  scene.add(sidewalk);

  const road = new THREE.Mesh(
    new THREE.BoxGeometry(8.6, 0.05, 1.15),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 })
  );
  road.position.set(0, 0.025, 1.52);
  road.receiveShadow = true;
  scene.add(road);

  // White dashed lane markings
  const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let d = -3.8; d <= 3.8; d += 0.9) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.015, 0.08), dashMat);
    dash.position.set(d, 0.055, 1.52);
    scene.add(dash);
  }

  // Street Lamps
  [-2.6, 0.1, 2.8].forEach((lx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.35, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8 }));
    pole.position.set(lx, 0.68, 0.72);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
    bulb.position.set(lx, 1.38, 0.82);
    scene.add(pole, bulb);
  });

  // Campus Trees
  [[-3.6, -1.6], [3.5, -1.5], [3.6, 0.1]].forEach(([tx, tz]) => {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.75, 7), new THREE.MeshStandardMaterial({ color: 0x78350f }));
    tr.position.set(tx, 0.38, tz);
    tr.castShadow = true;
    const cr = new THREE.Mesh(new THREE.ConeGeometry(0.58, 1.25, 7), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
    cr.position.set(tx, 1.2, tz);
    cr.castShadow = true;
    scene.add(tr, cr);
  });

  // 3. Detailed Multi-Room 3D Government Agriculture Office Building
  const office = new THREE.Group();
  office.position.set(1.25, 0.02, -0.75);

  const mainHall = new THREE.Mesh(
    new THREE.BoxGeometry(2.85, 1.48, 1.75),
    new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.48 })
  );
  mainHall.position.y = 0.74;
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  office.add(mainHall);

  const sideWing = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 1.15, 1.45),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 })
  );
  sideWing.position.set(1.85, 0.58, -0.1);
  sideWing.castShadow = true;
  office.add(sideWing);

  // Rooftop Parapet + Waving Green-and-Red Flag Pole
  const parapet = new THREE.Mesh(
    new THREE.BoxGeometry(2.95, 0.16, 1.85),
    new THREE.MeshStandardMaterial({ color: 0x064e3b, roughness: 0.6 })
  );
  parapet.position.y = 1.54;
  office.add(parapet);

  const flagPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 1.1, 8), new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85 }));
  flagPole.position.set(-1.1, 2.1, 0.6);
  office.add(flagPole);

  const flagGroup = new THREE.Group();
  flagGroup.position.set(-1.1, 2.45, 0.6);
  const flagGreen = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.34, 0.02), new THREE.MeshStandardMaterial({ color: 0x006a4e }));
  flagGreen.position.x = 0.28;
  const flagRed = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.026, 16), new THREE.MeshStandardMaterial({ color: 0xf42a41 }));
  flagRed.rotation.x = Math.PI / 2;
  flagRed.position.x = 0.25;
  flagGroup.add(flagGreen, flagRed);
  office.add(flagGroup);

  // Concrete Pillars, Entrance Steps & Wooden Double Doors
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  [-0.55, 0.55].forEach((px) => {
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 1.45, 12), pillarMat);
    pil.position.set(px, 0.72, 0.94);
    pil.castShadow = true;
    office.add(pil);
  });

  const steps = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.14, 0.45), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
  steps.position.set(0, 0.07, 1.05);
  office.add(steps);

  const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.88, 0.06), new THREE.MeshStandardMaterial({ color: 0x78350f }));
  door.position.set(0, 0.56, 0.88);
  office.add(door);

  // Warm Illuminated Glass Windows
  const winMat = new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0xfde047, emissiveIntensity: 0.5 });
  [-1.05, 1.05].forEach((wx) => {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.52, 0.05), winMat);
    w.position.set(wx, 0.85, 0.88);
    office.add(w);
  });

  // Wide Glowing Bengali Signboard on Front Facade
  const firstOff = offices[0] || { name: 'ঢাকা জেলা কৃষি সম্প্রসারণ অফিস', distance: '২.৫ কিমি', phone: '০২-৫৫০০১২৩' };
  const signMat = new THREE.MeshStandardMaterial({
    map: createBankSignTexture(firstOff.name.slice(0, 26)),
    emissive: 0x10b981,
    emissiveIntensity: 0.25
  });
  const sign = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.42, 0.08), signMat);
  sign.position.set(0, 1.78, 0.92);
  office.add(sign);
  scene.add(office);

  // 4. Fenced Model Demonstration Crop Garden (প্রদর্শনী খামার) on Left
  const gardenBed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 1.85), new THREE.MeshStandardMaterial({ color: 0x3e220d, roughness: 0.95 }));
  gardenBed.position.set(-2.2, 0.06, -0.75);
  gardenBed.receiveShadow = true;
  scene.add(gardenBed);

  for (let r = -0.65; r <= 0.65; r += 0.32) {
    for (let c = -3.1; c <= -1.3; c += 0.35) {
      const plant = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.4, 5), new THREE.MeshStandardMaterial({ color: 0x22c55e }));
      plant.position.set(c, 0.28, r - 0.75);
      plant.castShadow = true;
      scene.add(plant);
    }
  }

  // 5. Agriculture Officer at Entrance & Stylized Farmer Walking Up Steps
  const officer = new THREE.Group();
  officer.position.set(1.55, 0.14, 0.35);
  const offBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.48, 8), new THREE.MeshStandardMaterial({ color: 0x1e3a8a }));
  offBody.position.y = 0.24;
  const offHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  offHead.position.y = 0.56;
  const offArm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.03, 0.28, 6), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  offArm.position.set(-0.18, 0.42, 0.08);
  offArm.rotation.z = 0.9;
  officer.add(offBody, offHead, offArm);
  scene.add(officer);

  const walker = new THREE.Group();
  walker.position.set(-3.2, 0.05, 1.52);
  const wBody = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 0.46, 8), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
  wBody.position.y = 0.38;
  const wHead = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
  wHead.position.y = 0.68;
  const wHat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 14), new THREE.MeshStandardMaterial({ color: 0xd4a373 }));
  wHat.position.y = 0.8;
  walker.add(wBody, wHead, wHat);
  scene.add(walker);

  // 6. Spinning Glowing GPS Map Pin + Unclipped Floating Info Card Well Above Roof
  const pinGroup = new THREE.Group();
  pinGroup.position.set(1.25, 2.38, -0.75);
  const pinHead = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 14, 14),
    new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.8 })
  );
  const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.35, 12), new THREE.MeshStandardMaterial({ color: 0x38bdf8 }));
  pinTip.rotation.x = Math.PI;
  pinTip.position.y = -0.25;
  pinGroup.add(pinHead, pinTip);
  scene.add(pinGroup);

  // Waypoint Dots Racing Along Asphalt Road to Entrance
  const waypointDots = [];
  const dotMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  for (let w = 0; w < 6; w++) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), dotMat);
    dot.position.set(-3.4, 0.12, 1.52);
    scene.add(dot);
    waypointDots.push({ mesh: dot, offset: w * 0.16 });
  }

  const contactCard = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: createOfficeInfoBadgeTexture(firstOff.name, firstOff.distance, firstOff.phone), transparent: true, depthTest: false })
  );
  contactCard.scale.set(4.1, 1.02, 1);
  contactCard.position.set(0.8, 3.25, -0.5);
  scene.add(contactCard);

  let routeStart = performance.now();
  let camFocusTarget = null;
  let camFocusPos = null;

  triggerOfficeRoute3D = (name, phone, distance) => {
    routeStart = performance.now();
    if (signMat.map) signMat.map.dispose();
    signMat.map = createBankSignTexture((name || '').slice(0, 26));
    signMat.needsUpdate = true;

    if (contactCard.material.map) contactCard.material.map.dispose();
    contactCard.material.map = createOfficeInfoBadgeTexture(name, distance, phone);
    contactCard.material.needsUpdate = true;

    camFocusTarget = new THREE.Vector3(1.1, 0.9, 0.1);
    camFocusPos = new THREE.Vector3(2.8, 2.8, 5.0);
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - routeStart) / 1000;

    clouds.forEach((cl, idx) => {
      cl.position.x += 0.005 + idx * 0.001;
      if (cl.position.x > 16) cl.position.x = -16;
    });

    // Waving flag + bouncing GPS map pin
    flagGroup.rotation.y = Math.sin(t * 2.8) * 0.25;
    pinGroup.rotation.y += 0.03;
    const bounce = elapsed < 0.8 ? Math.abs(Math.sin(elapsed * Math.PI * 3)) * 0.28 : 0;
    pinGroup.position.y = 2.38 + Math.sin(t * 2) * 0.08 + bounce;

    // GPS Waypoint Dots racing along road -> turning up entrance steps
    waypointDots.forEach((wd) => {
      const p = ((elapsed * 0.55 + wd.offset) % 1);
      if (p < 0.78) {
        const rp = p / 0.78;
        wd.mesh.position.set(-3.4 + rp * 4.65, 0.12, 1.52);
      } else {
        const ep = (p - 0.78) / 0.22;
        wd.mesh.position.set(1.25, 0.12 + ep * 0.1, 1.52 - ep * 1.15);
      }
    });

    // Farmer walks along road and up entrance steps to meet Officer
    const walkP = Math.min(1, elapsed / 2.2);
    if (walkP < 0.78) {
      const rp = walkP / 0.78;
      walker.position.set(-3.4 + rp * 4.5, 0.05 + Math.abs(Math.sin(elapsed * 10)) * 0.04, 1.52);
      walker.rotation.y = Math.PI / 2;
    } else {
      const ep = (walkP - 0.78) / 0.22;
      walker.position.set(1.1, 0.05 + ep * 0.12, 1.52 - ep * 1.15);
      walker.rotation.y = Math.PI;
    }
    offArm.rotation.z = 0.85 + Math.sin(t * 3) * 0.25;

    if (camFocusTarget && camFocusPos && controls) {
      controls.target.lerp(camFocusTarget, 0.05);
      camera.position.lerp(camFocusPos, 0.05);
      if (camera.position.distanceTo(camFocusPos) < 0.1) {
        camFocusTarget = null;
        camFocusPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 4: Profit Calculator 3D Cost vs Revenue Towers ---
let updateProfitTowers3D = null;
function render3DProfitTowers(canvasId) {
  const ctx = createStudio3DStage(canvasId, [0, 3.0, 5.9], [0, 0.95, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls } = ctx;

  // 1. Rural Horizon Sky Dome + Dark-Walnut & Brushed-Gold Studio Pedestal
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0x1e293b) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.65,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  const bumpTex = createProceduralBumpTexture(110, 55);
  const walnutPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.0, 3.25, 0.34, 48),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.55, metalness: 0.15, bumpMap: bumpTex, bumpScale: 0.025 })
  );
  walnutPedestal.position.y = -0.17;
  walnutPedestal.receiveShadow = true;
  scene.add(walnutPedestal);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.92, roughness: 0.18 });
  const goldTrim = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.04, 10, 48), goldMat);
  goldTrim.rotation.x = Math.PI / 2;
  goldTrim.position.y = 0.01;
  scene.add(goldTrim);

  // 2. Left Cost Zone: Miniature Fertilizer Sack & Farming Spade
  const sack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.45, 14),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.92, bumpMap: bumpTex, bumpScale: 0.04 })
  );
  sack.position.set(-2.25, 0.22, 0.35);
  sack.castShadow = true;
  const spadeHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.85, 6), new THREE.MeshStandardMaterial({ color: 0x78350f }));
  spadeHandle.position.set(-2.45, 0.44, -0.15);
  spadeHandle.rotation.z = -0.25;
  scene.add(sack, spadeHandle);

  // 3. Right Revenue Zone: Lush Bundle of Harvested Golden Paddy Stalks (ধানের আঁটি)
  const bundleGroup = new THREE.Group();
  bundleGroup.position.set(2.25, 0, 0.25);
  const wheatMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.52 });
  for (let w = 0; w < 10; w++) {
    const a = (w / 10) * Math.PI * 2;
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.022, 0.85, 6), wheatMat);
    stalk.position.set(Math.cos(a) * 0.07, 0.42, Math.sin(a) * 0.07);
    stalk.rotation.z = Math.cos(a) * -0.15;
    stalk.castShadow = true;
    bundleGroup.add(stalk);
  }
  const twine = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.02, 6, 16), new THREE.MeshStandardMaterial({ color: 0x991b1b }));
  twine.rotation.x = Math.PI / 2;
  twine.position.y = 0.35;
  bundleGroup.add(twine);
  scene.add(bundleGroup);

  // 4. Translucent Glass-and-Metal Financial Towers + Glowing Inner Cores
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0, transparent: true, opacity: 0.22, roughness: 0.1, clearcoat: 1.0, depthWrite: false
  });

  function buildTower(x, coreColor) {
    const grp = new THREE.Group();
    grp.position.set(x, 0, 0);

    const shell = new THREE.Mesh(new THREE.BoxGeometry(0.88, 2.2, 0.88), glassMat);
    shell.position.y = 1.1;
    grp.add(shell);

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(new THREE.BoxGeometry(0.9, 2.22, 0.9)),
      new THREE.LineBasicMaterial({ color: coreColor, transparent: true, opacity: 0.55 })
    );
    edges.position.y = 1.1;
    grp.add(edges);

    const coreGeo = new THREE.BoxGeometry(0.68, 1, 0.68);
    coreGeo.translate(0, 0.5, 0);
    const core = new THREE.Mesh(
      coreGeo,
      new THREE.MeshStandardMaterial({ color: coreColor, emissive: coreColor, emissiveIntensity: 0.65, roughness: 0.2 })
    );
    core.castShadow = true;
    grp.add(core);
    scene.add(grp);
    return core;
  }

  const costCore = buildTower(-1.35, 0xf97316); // Warm amber-red
  const revCore = buildTower(1.35, 0x10b981);   // Vibrant emerald-green

  // Glowing Laser Comparison Line connecting top of Cost Core to Revenue Core
  const laserGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(-1.35, 0.8, 0),
    new THREE.Vector3(1.35, 1.4, 0)
  ]);
  const laserMat = new THREE.LineBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.85 });
  const laserLine = new THREE.Line(laserGeo, laserMat);
  scene.add(laserLine);

  // 5. Central Ornate Golden Harvest Bowl / Coin Pedestal
  const bowlMat = new THREE.MeshStandardMaterial({
    color: 0xfbbf24, metalness: 0.9, roughness: 0.2, emissive: 0x000000, emissiveIntensity: 0, side: THREE.DoubleSide
  });
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.42, 0.34, 24, 1, true), bowlMat);
  bowl.position.set(0, 0.18, 0.2);
  const bowlFloor = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), goldMat);
  bowlFloor.rotation.x = -Math.PI / 2;
  bowlFloor.position.set(0, 0.02, 0.2);
  scene.add(bowl, bowlFloor);

  // Stacked Coins & Rain Cascade inside Central Bowl
  const coinGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.035, 14);
  const noteGeo = new THREE.BoxGeometry(0.24, 0.015, 0.12);
  const noteMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.4 });
  const fallingMoney = [];
  for (let i = 0; i < 32; i++) {
    const isNote = i % 4 === 0;
    const m = new THREE.Mesh(isNote ? noteGeo : coinGeo, isNote ? noteMat : goldMat);
    m.visible = false;
    scene.add(m);
    fallingMoney.push({
      mesh: m,
      tx: (Math.random() - 0.5) * 0.55,
      tz: 0.2 + (Math.random() - 0.5) * 0.45,
      ty: 0.06 + (i % 6) * 0.04,
      delay: i * 0.04
    });
  }

  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(35 * 3);
  for (let i = 0; i < 35; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 1.2;
    sparkPos[i * 3 + 1] = 0.4 + Math.random() * 1.4;
    sparkPos[i * 3 + 2] = 0.2 + (Math.random() - 0.5) * 0.8;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0x34d399, size: 0.065, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  // 6. Floating Bengali Labels for Cost, Revenue & Net Profit/Loss
  const costLabel = makeFloatingLabelSprite('মোট খরচ', '৳২৮,০০০');
  costLabel.scale.set(2.2, 0.64, 1);
  costLabel.position.set(-1.35, 2.55, 0);
  scene.add(costLabel);

  const revLabel = makeFloatingLabelSprite('মোট আয়', '৳৫০,০০০');
  revLabel.scale.set(2.2, 0.64, 1);
  revLabel.position.set(1.35, 2.55, 0);
  scene.add(revLabel);

  const netLabel = makeFloatingLabelSprite('অভিনন্দন! নিট লাভ', '৳২২,০০০');
  netLabel.scale.set(2.8, 0.8, 1);
  netLabel.position.set(0, 1.35, 0.3);
  scene.add(netLabel);

  let targetCostH = 1.05;
  let targetRevH = 1.9;
  let curCostH = 0.05;
  let curRevH = 0.05;
  let costVel = 0;
  let revVel = 0;
  let animStart = performance.now();
  let isProfitable = true;

  function updateSpriteText(sprite, title, sub) {
    const updated = makeFloatingLabelSprite(title, sub);
    sprite.material.map.dispose();
    sprite.material.map = updated.material.map;
    sprite.material.needsUpdate = true;
    updated.geometry.dispose();
    updated.material.dispose();
  }

  updateProfitTowers3D = (inc, cost) => {
    const maxV = Math.max(inc, cost, 1);
    targetCostH = Math.max(0.25, (cost / maxV) * 2.05);
    targetRevH = Math.max(0.25, (inc / maxV) * 2.05);
    curCostH = 0.05;
    curRevH = 0.05;
    costVel = 0;
    revVel = 0;
    animStart = performance.now();
    const net = inc - cost;
    isProfitable = net >= 0;

    updateSpriteText(costLabel, 'মোট খরচ', `৳${cost.toLocaleString('bn-BD')}`);
    updateSpriteText(revLabel, 'মোট আয়', `৳${inc.toLocaleString('bn-BD')}`);
    updateSpriteText(
      netLabel,
      isProfitable ? 'অভিনন্দন! নিট লাভ' : 'সতর্কতা: নিট ক্ষতি',
      `৳${Math.abs(net).toLocaleString('bn-BD')}`
    );
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - animStart) / 1000;

    // Spring-eased tower height rise from 0
    costVel = (costVel + (targetCostH - curCostH) * 0.085) * 0.8;
    curCostH = Math.max(0.05, curCostH + costVel);
    costCore.scale.y = curCostH;

    revVel = (revVel + (targetRevH - curRevH) * 0.085) * 0.8;
    curRevH = Math.max(0.05, curRevH + revVel);
    revCore.scale.y = curRevH;

    // Update glowing laser comparison line between tops
    const posArr = laserGeo.attributes.position.array;
    posArr[1] = curCostH;
    posArr[4] = curRevH;
    laserGeo.attributes.position.needsUpdate = true;

    if (isProfitable) {
      bowlMat.emissive.setHex(0x10b981);
      bowlMat.emissiveIntensity = 0.15 + Math.sin(t * 2) * 0.1;
      sparkMat.opacity = elapsed < 2.5 ? Math.sin((elapsed / 2.5) * Math.PI) * 0.9 : 0;

      fallingMoney.forEach((fm) => {
        const ft = elapsed - fm.delay;
        if (ft > 0) {
          fm.mesh.visible = true;
          const p = Math.min(1, ft / 0.75);
          const y = fm.ty + (1 - p) * 2.2;
          fm.mesh.position.set(fm.tx, y, fm.tz);
          fm.mesh.rotation.y += p < 1 ? 0.14 : 0.015;
        } else {
          fm.mesh.visible = false;
        }
      });
    } else {
      // Loss warning crimson-amber pulse
      bowlMat.emissive.setHex(0xef4444);
      bowlMat.emissiveIntensity = 0.35 + Math.sin(t * 5) * 0.25;
      sparkMat.opacity = 0;
      fallingMoney.forEach((fm) => { fm.mesh.visible = false; });
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 5: Farmer Forum 3D Village Community Circle ---
let triggerForumChat3D = null;
function render3DFarmerForum(canvasId) {
  const ctx = createStudio3DStage(canvasId, [0.4, 3.1, 6.2], [0, 0.85, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls } = ctx;

  // 1. Golden-Hour Sky Dome + Soft Drifting Clouds
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x0f172a) },
      horizonColor: { value: new THREE.Color(0xd97706) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.6,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat));

  const bumpTex = createProceduralBumpTexture(128, 70);

  // Grassy Village Courtyard + Grass Tufts + Bamboo Bench
  const yard = new THREE.Mesh(
    new THREE.CylinderGeometry(3.6, 3.3, 0.32, 36),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.03 })
  );
  yard.position.y = -0.16;
  yard.receiveShadow = true;
  scene.add(yard);

  const tuftMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.78 });
  for (let g = 0; g < 18; g++) {
    const a = (g / 18) * Math.PI * 2;
    const r = 2.4 + (g % 3) * 0.35;
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), tuftMat);
    tuft.position.set(Math.cos(a) * r, 0.1, Math.sin(a) * r);
    scene.add(tuft);
  }

  // Rustic Bamboo Bench
  const bench = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.1, 0.38), new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 }));
  bench.position.set(-2.25, 0.25, 1.35);
  bench.rotation.y = 0.6;
  bench.castShadow = true;
  scene.add(bench);

  // 2. Majestic 3D Banyan Tree (বটগাছ) + Red-Brick Platform (ইটের চত্বর) + Hanging Aerial Roots (ঝুরি)
  const brickPlatform = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.22, 0.22, 24),
    new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.9, bumpMap: bumpTex, bumpScale: 0.035 })
  );
  brickPlatform.position.y = 0.11;
  brickPlatform.receiveShadow = true;
  brickPlatform.castShadow = true;
  scene.add(brickPlatform);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4e342e, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.04 });
  const mainTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 1.85, 12), trunkMat);
  mainTrunk.position.y = 1.05;
  mainTrunk.castShadow = true;
  scene.add(mainTrunk);

  // Spreading branches & hanging aerial roots (ঝুরি)
  const foliageGroup = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 });
  const branchCoords = [
    [0, 2.35, 0, 1.35], [-0.95, 2.15, 0.45, 0.95], [0.95, 2.2, -0.4, 0.98],
    [0.5, 2.25, 0.85, 0.88], [-0.6, 2.3, -0.8, 0.92]
  ];
  branchCoords.forEach(([bx, by, bz, rad], idx) => {
    const cluster = new THREE.Mesh(new THREE.DodecahedronGeometry(rad, 1), leafMat);
    cluster.scale.set(1.25, 0.72, 1.25);
    cluster.position.set(bx, by, bz);
    cluster.castShadow = true;
    foliageGroup.add(cluster);

    if (idx > 0) {
      // Aerial root (ঝুরি) hanging down
      const root = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.035, 1.6, 6), trunkMat);
      root.position.set(bx * 0.85, 1.15, bz * 0.85);
      foliageGroup.add(root);
    }
  });
  scene.add(foliageGroup);

  // Warm Glowing Hanging Village Lantern
  const lanternBulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 10), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
  lanternBulb.position.set(0.85, 1.58, 0.65);
  const lanternLight = new THREE.PointLight(0xfbbf24, 1.2, 6);
  lanternLight.position.copy(lanternBulb.position);
  scene.add(lanternBulb, lanternLight);

  // 3. Four Articulated Bangladeshi Farmers (Lungi, Panjabi, Gamcha, Mathal)
  const farmers = [];
  const outfitColors = [0xf8fafc, 0x38bdf8, 0xfef08a, 0x4ade80];
  const lungiColors = [0x1e3a8a, 0x991b1b, 0x065f46, 0x334155];

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.6;
    const f = new THREE.Group();
    const homeX = Math.cos(a) * 1.78;
    const homeZ = Math.sin(a) * 1.78;
    f.position.set(homeX, 0, homeZ);
    f.lookAt(0, 0, 0);

    const lungi = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.44, 10), new THREE.MeshStandardMaterial({ color: lungiColors[i], roughness: 0.85 }));
    lungi.position.y = 0.22;
    lungi.castShadow = true;

    const panjabi = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 0.44, 10), new THREE.MeshStandardMaterial({ color: outfitColors[i], roughness: 0.75 }));
    panjabi.position.y = 0.62;
    panjabi.castShadow = true;

    // Gamcha on shoulder
    const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.18), new THREE.MeshStandardMaterial({ color: 0xef4444 }));
    gamcha.position.set(-0.14, 0.68, 0.04);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
    head.position.y = 0.94;
    head.castShadow = true;

    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.14, 14), new THREE.MeshStandardMaterial({ color: 0xd4a373 }));
    hat.position.y = 1.07;

    const rArmPivot = new THREE.Group();
    rArmPivot.position.set(0.19, 0.78, 0);
    const rArm = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.032, 0.32, 6), new THREE.MeshStandardMaterial({ color: 0xd97746 }));
    rArm.position.y = -0.15;
    rArmPivot.add(rArm);

    f.add(lungi, panjabi, gamcha, head, hat, rArmPivot);
    scene.add(f);
    farmers.push({ f, head, rArmPivot, homePos: new THREE.Vector3(homeX, 0, homeZ), angle: a, phase: i * 1.5 });
  }

  // 4. Community Signal Ripple Wave + Floating Speech Bubbles + Sparkles
  const rippleMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const rippleRing = new THREE.Mesh(new THREE.RingGeometry(0.3, 0.42, 32), rippleMat);
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = 0.06;
  scene.add(rippleRing);

  const postBubble = makeFloatingLabelSprite('💬 সক্রিয় ফোরাম', '১২৫+ কৃষক আলোচনায় যুক্ত');
  postBubble.scale.set(2.8, 0.82, 1);
  postBubble.position.set(farmers[0].homePos.x, 1.58, farmers[0].homePos.z);
  scene.add(postBubble);

  const replyBubble = makeFloatingLabelSprite('পরামর্শ আসছে... ✅', 'অন্যান্য কৃষকরা উত্তর দিচ্ছেন');
  replyBubble.scale.set(2.4, 0.7, 1);
  replyBubble.position.set(farmers[2].homePos.x, 1.55, farmers[2].homePos.z);
  replyBubble.visible = false;
  scene.add(replyBubble);

  const sparkGeo = new THREE.BufferGeometry();
  const sparkPos = new Float32Array(30 * 3);
  for (let i = 0; i < 30; i++) {
    sparkPos[i * 3] = (Math.random() - 0.5) * 3.0;
    sparkPos[i * 3 + 1] = 0.5 + Math.random() * 1.4;
    sparkPos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
  }
  sparkGeo.setAttribute('position', new THREE.BufferAttribute(sparkPos, 3));
  const sparkMat = new THREE.PointsMaterial({ color: 0xfde047, size: 0.065, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(sparkGeo, sparkMat));

  let postAnimStart = -99999;
  let camFocusTarget = null;
  let camFocusPos = null;

  triggerForumChat3D = (msg) => {
    postAnimStart = performance.now();
    const updated = makeFloatingLabelSprite('💬 নতুন প্রশ্ন:', (msg || 'নতুন কৃষি প্রশ্ন পোস্ট হয়েছে!').slice(0, 26));
    postBubble.material.map.dispose();
    postBubble.material.map = updated.material.map;
    postBubble.material.needsUpdate = true;
    updated.geometry.dispose();
    updated.material.dispose();

    camFocusTarget = new THREE.Vector3(farmers[0].homePos.x * 0.4, 0.85, farmers[0].homePos.z * 0.4);
    camFocusPos = new THREE.Vector3(farmers[0].homePos.x + 2.4, 2.5, farmers[0].homePos.z + 3.6);
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - postAnimStart) / 1000;

    // Gentle foliage breeze
    foliageGroup.rotation.z = Math.sin(t * 0.8) * 0.025;

    if (postAnimStart < 0 || elapsed > 4.0) {
      // Idle State: Farmers nod & turn gently
      farmers.forEach((fm) => {
        fm.f.position.lerp(fm.homePos, 0.08);
        fm.head.rotation.x = Math.sin(t * 2 + fm.phase) * 0.14;
        fm.head.rotation.y = Math.sin(t * 0.9 + fm.phase) * 0.22;
        fm.rArmPivot.rotation.z *= 0.9;
      });
      rippleMat.opacity = 0;
      replyBubble.visible = false;
      sparkMat.opacity = 0;
      postBubble.position.y = 1.58 + Math.sin(t * 1.5) * 0.05;
    } else {
      // Active Discussion Sequence
      // Speaker (Farmer 0) steps forward & raises hand
      const spPos = farmers[0].homePos.clone().multiplyScalar(0.75);
      farmers[0].f.position.lerp(spPos, 0.1);
      farmers[0].rArmPivot.rotation.z = 2.1 + Math.sin(elapsed * 8) * 0.25;
      postBubble.position.set(farmers[0].f.position.x, 1.65, farmers[0].f.position.z);

      // Emerald-gold signal wave rippling across courtyard
      const rp = Math.min(1, elapsed / 1.4);
      rippleRing.scale.setScalar(0.5 + rp * 5.2);
      rippleMat.opacity = rp < 1 ? (1 - rp) * 0.85 : 0;

      // Other farmers nod & wave back + reply bubbles & sparkles rise
      if (elapsed > 0.7) {
        replyBubble.visible = true;
        replyBubble.position.y = 1.55 + Math.sin(elapsed * 3) * 0.08;
        sparkMat.opacity = Math.sin(Math.min(1, (elapsed - 0.7) / 2.5) * Math.PI) * 0.9;
        for (let i = 1; i < farmers.length; i++) {
          farmers[i].head.rotation.x = Math.sin(elapsed * 9 + i) * 0.24;
          farmers[i].rArmPivot.rotation.z = 1.8 + Math.sin(elapsed * 7 + i) * 0.35;
        }
      }
    }

    if (camFocusTarget && camFocusPos && controls) {
      controls.target.lerp(camFocusTarget, 0.05);
      camera.position.lerp(camFocusPos, 0.05);
      if (camera.position.distanceTo(camFocusPos) < 0.1) {
        camFocusTarget = null;
        camFocusPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 6: Government Benefits 3D Smart Farmer Card & Chest ---
let triggerSubsidyChest3D = null;

function createSmartKrishiCardTexture() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 320;
  const ctx = c.getContext('2d');

  const g = ctx.createLinearGradient(0, 0, 512, 320);
  g.addColorStop(0, '#064e3b');
  g.addColorStop(0.5, '#047857');
  g.addColorStop(1, '#065f46');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 320);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 492, 300);

  ctx.fillStyle = '#fde047';
  ctx.font = 'bold 30px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.fillText('🇧🇩 বাংলাদেশ কৃষি কার্ড', 40, 62);

  ctx.fillStyle = '#a7f3d0';
  ctx.font = '600 22px Segoe UI, Noto Sans Bengali, sans-serif';
  ctx.fillText('স্মার্ট কৃষক ডিজিটাল পরিচিতি', 40, 102);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '600 20px Consolas, monospace';
  ctx.fillText('KRISHI-BD • 2026 • SMART', 40, 268);

  return new THREE.CanvasTexture(c);
}

function render3DGovBenefits(canvasId) {
  const ctx = createStudio3DStage(canvasId, [0.3, 2.55, 5.4], [0.1, 0.75, 0]);
  if (!ctx) return;
  const { canvas, scene, camera, renderer, controls } = ctx;

  // 1. Emerald Horizon Sky + Dark-Marble & Brushed-Gold Studio Pedestal
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x020617) },
      horizonColor: { value: new THREE.Color(0x064e3b) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `uniform vec3 topColor; uniform vec3 horizonColor; varying vec3 vP; void main(){ float h=normalize(vP).y; gl_FragColor=vec4(mix(horizonColor,topColor,smoothstep(-0.08,0.6,h)),1.0); }`
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));

  const marbleBump = createProceduralBumpTexture(110, 45);
  const pedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(3.0, 3.25, 0.34, 48),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.45, bumpMap: marbleBump, bumpScale: 0.015 })
  );
  pedestal.position.y = -0.17;
  pedestal.receiveShadow = true;
  scene.add(pedestal);

  const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.94, roughness: 0.18 });
  const pedTrim = new THREE.Mesh(new THREE.TorusGeometry(3.02, 0.04, 10, 48), goldMat);
  pedTrim.rotation.x = Math.PI / 2;
  pedTrim.position.y = 0.01;
  scene.add(pedTrim);

  // 2. Left: Rounded-Corner Metallic-Emerald Smart Krishi Card + Gold EMV Chip + Laser Beam
  const cardGroup = new THREE.Group();
  cardGroup.position.set(-1.35, 1.05, 0.35);

  const cardBody = new THREE.Mesh(
    new THREE.BoxGeometry(1.75, 1.08, 0.06),
    new THREE.MeshPhysicalMaterial({
      map: createSmartKrishiCardTexture(),
      metalness: 0.55,
      roughness: 0.2,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1
    })
  );
  cardBody.castShadow = true;
  cardGroup.add(cardBody);

  // Gleaming Gold EMV Microchip
  const chip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.072), goldMat);
  chip.position.set(-0.48, -0.04, 0);
  cardGroup.add(chip);

  // Card Verification Scan Laser
  const scanMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, blending: THREE.AdditiveBlending });
  const scanLine = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.05, 0.1), scanMat);
  cardGroup.add(scanLine);
  scene.add(cardGroup);

  // 3. Right: Mahogany-Wood & Brushed-Gold Government Subsidy Vault Chest
  const chestGroup = new THREE.Group();
  chestGroup.position.set(1.2, 0.36, -0.15);

  const mahoganyMat = new THREE.MeshStandardMaterial({ color: 0x5c2018, roughness: 0.55, bumpMap: marbleBump, bumpScale: 0.02 });
  const chestBase = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.72, 1.1), mahoganyMat);
  chestBase.castShadow = true;
  chestBase.receiveShadow = true;
  chestGroup.add(chestBase);

  // Golden Trim Bands + Front Emerald Emblem Lock
  [-0.65, 0.65].forEach((bx) => {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.75, 1.14), goldMat);
    band.position.x = bx;
    chestGroup.add(band);
  });

  const frontLockMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x10b981, emissiveIntensity: 0.4 });
  const frontLock = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 16), frontLockMat);
  frontLock.rotation.x = Math.PI / 2;
  frontLock.position.set(0, 0.15, 0.56);
  chestGroup.add(frontLock);

  const innerGlow = new THREE.PointLight(0xfde047, 0, 4.5);
  innerGlow.position.set(0, 0.35, 0);
  chestGroup.add(innerGlow);

  // Hinged Lid
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, 0.36, -0.55);
  const chestLid = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.24, 1.14), mahoganyMat);
  chestLid.position.set(0, 0.12, 0.55);
  chestLid.castShadow = true;
  const lidBand = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.26, 0.12), goldMat);
  lidBand.position.set(0, 0.12, 0.55);
  lidPivot.add(chestLid, lidBand);
  chestGroup.add(lidPivot);
  scene.add(chestGroup);

  // 4. Three Distinct Levitating 3D Benefit Packages inside Chest
  const pkgIncentive = new THREE.Group();
  const sack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.38, 12), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.8 }));
  sack.position.set(-0.25, 0, 0);
  const seedPkt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.36, 0.08), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
  seedPkt.position.set(0.22, 0.04, 0);
  const sprout = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 0.4 }));
  sprout.position.set(0.22, 0.32, 0);
  pkgIncentive.add(sack, seedPkt, sprout);

  const pkgLoan = new THREE.Group();
  for (let c = 0; c < 5; c++) {
    const coin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.045, 16), goldMat);
    coin.position.set(-0.2, -0.1 + c * 0.05, 0);
    pkgLoan.add(coin);
  }
  const cashBundle = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.24), new THREE.MeshStandardMaterial({ color: 0x16a34a, emissive: 0x10b981, emissiveIntensity: 0.3 }));
  cashBundle.position.set(0.25, 0.02, 0);
  pkgLoan.add(cashBundle);

  const pkgMachinery = new THREE.Group();
  const miniTractor = buildMachineryMesh('ট্রাক্টর').root;
  miniTractor.scale.setScalar(0.36);
  miniTractor.position.set(0, -0.15, 0);
  pkgMachinery.add(miniTractor);

  const packages = { incentive: pkgIncentive, loan: pkgLoan, machinery: pkgMachinery };
  Object.values(packages).forEach((p) => {
    p.position.set(1.2, 0.55, -0.15);
    p.visible = false;
    scene.add(p);
  });

  // Floating Badge & Golden Dust Motes
  const badge = makeFloatingLabelSprite('🏛️ স্মার্ট কৃষক সুবিধা', 'যেকোনো সুবিধা নির্বাচন করুন');
  badge.scale.set(3.4, 0.96, 1);
  badge.position.set(1.1, 2.25, -0.15);
  badge.visible = false;
  scene.add(badge);

  const dustGeo = new THREE.BufferGeometry();
  const dustPos = new Float32Array(40 * 3);
  for (let i = 0; i < 40; i++) {
    dustPos[i * 3] = (Math.random() - 0.5) * 4.5;
    dustPos[i * 3 + 1] = 0.2 + Math.random() * 2.2;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.0;
  }
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  scene.add(new THREE.Points(dustGeo, new THREE.PointsMaterial({ color: 0xfde047, size: 0.05, transparent: true, opacity: 0.65 })));

  let openStart = -99999;
  let activeType = 'incentive';
  let camFocusTarget = null;
  let camFocusPos = null;

  const badgeTexts = {
    incentive: ['বিনামূল্যে বীজ ও সার প্রণোদনা ✅', 'কৃষি প্রণোদনা প্যাকেজ আনলক হয়েছে'],
    loan: ['৪% স্বল্প সুদে কৃষি ঋণ সুবিধা ✅', 'সহজ শর্তে সরকারি ব্যাংক ঋণ'],
    machinery: ['যন্ত্রপাতি ক্রয়ে ৫০-৭০% ভর্তুকি ✅', 'কম্বাইন হারভেস্টার ও ট্রাক্টর']
  };

  triggerSubsidyChest3D = (type = 'incentive') => {
    activeType = packages[type] ? type : 'incentive';
    openStart = performance.now();
    Object.values(packages).forEach((p) => { p.visible = false; });

    const [t1, t2] = badgeTexts[activeType];
    const updated = makeFloatingLabelSprite(t1, t2);
    badge.material.map.dispose();
    badge.material.map = updated.material.map;
    badge.material.needsUpdate = true;
    updated.geometry.dispose();
    updated.material.dispose();
    badge.visible = false;

    camFocusTarget = new THREE.Vector3(0.65, 0.95, -0.1);
    camFocusPos = new THREE.Vector3(1.1, 2.4, 4.9);
  };

  // Allow direct click on 3D card or chest
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const order = ['incentive', 'loan', 'machinery'];
  let clickIdx = 0;
  canvas.onclick = (e) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = ((e.clientX - r.left) / r.width) * 2 - 1;
    pointer.y = -((e.clientY - r.top) / r.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    if (raycaster.intersectObjects([cardBody, chestBase, chestLid]).length) {
      triggerSubsidyChest3D(order[clickIdx % 3]);
      clickIdx++;
    }
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - openStart) / 1000;

    // Gentle floating card
    cardGroup.position.y = 1.05 + Math.sin(t) * 0.07;
    cardGroup.rotation.y = 0.2 + Math.sin(t * 0.6) * 0.16;

    // Floating dust
    const dArr = dustGeo.attributes.position.array;
    for (let i = 0; i < 40; i++) {
      dArr[i * 3 + 1] += 0.0025;
      if (dArr[i * 3 + 1] > 2.4) dArr[i * 3 + 1] = 0.2;
    }
    dustGeo.attributes.position.needsUpdate = true;

    if (elapsed >= 0 && elapsed < 4.5) {
      // Phase 1 (0 - 0.7s): Card Verification Laser Scan
      if (elapsed < 0.7) {
        const sp = elapsed / 0.7;
        scanMat.opacity = 0.9;
        scanLine.position.y = -0.48 + sp * 0.96;
        frontLockMat.emissiveIntensity = 0.4 + sp * 1.1;
      } else {
        scanMat.opacity = 0;
        // Phase 2 (0.7s+): Chest opens + Levitate Reward Package + Badge
        const cp = Math.min(1, (elapsed - 0.7) / 0.65);
        const ease = 1 - Math.pow(1 - cp, 3);
        lidPivot.rotation.x = -ease * 1.35;
        innerGlow.intensity = ease * 2.2;

        const pkg = packages[activeType];
        pkg.visible = true;
        pkg.position.y = 0.45 + ease * 0.72 + Math.sin(t * 2) * 0.05;
        pkg.rotation.y += 0.025;
        badge.visible = cp > 0.6;
      }
    } else {
      scanMat.opacity = 0;
      lidPivot.rotation.x *= 0.9;
      innerGlow.intensity *= 0.9;
      if (lidPivot.rotation.x > -0.1) {
        Object.values(packages).forEach((p) => { p.visible = false; });
        badge.visible = false;
      }
    }

    if (camFocusTarget && camFocusPos && controls) {
      controls.target.lerp(camFocusTarget, 0.05);
      camera.position.lerp(camFocusPos, 0.05);
      if (camera.position.distanceTo(camFocusPos) < 0.1) {
        camFocusTarget = null;
        camFocusPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// --- Quick Action 7: Hyper-Realistic 3D Paddy Disease & Healing Bio-Scanner ---
let triggerHealScan3D = null;
let morphDisease3D = null;
let currentDiseaseName3D = 'পাতার দাগ রোগ';

function render3DDiseaseScanner(canvasId) {
  const ctx = createStudio3DStage(canvasId, [2.35, 2.05, 3.65], [0, 1.35, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls } = ctx;

  // 1. Atmospheric Dark-Emerald & Golden-Hour Agri-Field Sky Dome + FogExp2
  scene.fog = new THREE.FogExp2(0x092419, 0.042);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x041d15) },
      midColor: { value: new THREE.Color(0x0f3b2a) },
      horizonColor: { value: new THREE.Color(0x3a6b48) },
      sunGlow: { value: new THREE.Color(0xfbbf24) }
    },
    vertexShader: `varying vec3 vP; void main(){ vP=(modelMatrix*vec4(position,1.0)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.0); }`,
    fragmentShader: `
      uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 sunGlow;
      varying vec3 vP;
      void main(){
        vec3 d = normalize(vP);
        float h = clamp(d.y * 1.4, 0.0, 1.0);
        vec3 base = mix(horizonColor, midColor, smoothstep(0.0, 0.35, h));
        base = mix(base, topColor, smoothstep(0.35, 0.95, h));
        float glow = pow(max(dot(d, normalize(vec3(0.7, 0.18, -0.7))), 0.0), 10.0);
        base += sunGlow * glow * 0.28;
        gl_FragColor = vec4(base, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(52, 24, 16), skyMat));

  const bumpTex = createProceduralBumpTexture(120, 75);
  bumpTex.repeat.set(3, 3);

  // Extended Paddy Field Floor + Beveled Dark-Loam Soil Bed + Rustic Earthen Bunds (মাটির আইল)
  const outerField = new THREE.Mesh(
    new THREE.CircleGeometry(18, 36),
    new THREE.MeshStandardMaterial({ color: 0x163826, roughness: 0.94, bumpMap: bumpTex, bumpScale: 0.04 })
  );
  outerField.rotation.x = -Math.PI / 2;
  outerField.position.y = -0.14;
  outerField.receiveShadow = true;
  scene.add(outerField);

  const soilBed = new THREE.Mesh(
    new THREE.BoxGeometry(3.6, 0.34, 3.4),
    new THREE.MeshStandardMaterial({ color: 0x3b2314, roughness: 0.95, bumpMap: bumpTex, bumpScale: 0.055 })
  );
  soilBed.position.y = 0.01;
  soilBed.receiveShadow = true;
  scene.add(soilBed);

  // Flooded reflective water layer over paddy loam
  const paddyWaterSheen = new THREE.Mesh(
    new THREE.PlaneGeometry(3.35, 3.15),
    new THREE.MeshStandardMaterial({ color: 0x0e4d5c, roughness: 0.14, metalness: 0.38, transparent: true, opacity: 0.56 })
  );
  paddyWaterSheen.rotation.x = -Math.PI / 2;
  paddyWaterSheen.position.y = 0.185;
  paddyWaterSheen.receiveShadow = true;
  scene.add(paddyWaterSheen);

  // Rustic Earthen Bunds (মাটির আইল — no plastic green!)
  const earthenBundMat = new THREE.MeshStandardMaterial({ color: 0x52341e, roughness: 0.94, bumpMap: bumpTex, bumpScale: 0.06 });
  [[-1.8, 0, 0.28, 3.6], [1.8, 0, 0.28, 3.6], [0, -1.7, 3.88, 0.28], [0, 1.7, 3.88, 0.28]].forEach(([bx, bz, bw, bd]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.26, bd), earthenBundMat);
    b.position.set(bx, 0.22, bz);
    b.receiveShadow = true;
    b.castShadow = true;
    scene.add(b);
  });

  // Surrounding Background Rice Stalks fading smoothly into depth fog
  const bgRiceMat = new THREE.MeshStandardMaterial({ color: 0x1e5c31, roughness: 0.65 });
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    const dist = 3.2 + (i % 3) * 1.4;
    const bgGrp = new THREE.Group();
    bgGrp.position.set(Math.cos(ang) * dist, -0.1, Math.sin(ang) * dist);
    for (let k = 0; k < 3; k++) {
      const c = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.18, 0.75, 0),
        new THREE.Vector3(0.42, 0.95, 0)
      ]);
      const blade = new THREE.Mesh(new THREE.TubeGeometry(c, 6, 0.025, 4, false), bgRiceMat);
      blade.rotation.y = ang + k * 2.1;
      bgGrp.add(blade);
    }
    scene.add(bgGrp);
  }

  // 2. Hero 2.2x Scaled Lush 3D Paddy Plant (ধান গাছ) — Tillers, Broad Leaves & Drooping Panicles
  const healthyGreen = new THREE.Color(0x16a34a);
  const sickYellow = new THREE.Color(0xb8860b);
  const healthyGold = new THREE.Color(0xfacc15);
  const rotDark = new THREE.Color(0x451a03);

  const leafMat = new THREE.MeshStandardMaterial({ color: healthyGreen.clone(), roughness: 0.5, bumpMap: bumpTex, bumpScale: 0.015 });
  const baseStemMat = new THREE.MeshStandardMaterial({ color: healthyGreen.clone(), roughness: 0.58 });
  const panicleMat = new THREE.MeshStandardMaterial({ color: healthyGold.clone(), roughness: 0.36 });

  const plantRoot = new THREE.Group();
  plantRoot.position.y = 0.16;
  plantRoot.scale.setScalar(1.95); // Fills hero frame cleanly (~2.2x visual presence)

  const spots = [];
  const paniclePivots = [];
  const leafClusters = [];

  // 3 Distinct Tillers (কুশি)
  const tillerConfigs = [
    { x: 0, z: 0, tiltX: 0, tiltZ: 0, hScale: 1.0 },
    { x: -0.11, z: 0.07, tiltX: 0.06, tiltZ: 0.1, hScale: 0.9 },
    { x: 0.11, z: -0.06, tiltX: -0.05, tiltZ: -0.09, hScale: 0.88 }
  ];

  tillerConfigs.forEach((tc, tIdx) => {
    const tiller = new THREE.Group();
    tiller.position.set(tc.x, 0, tc.z);
    tiller.rotation.set(tc.tiltX, tIdx * 1.1, tc.tiltZ);
    tiller.scale.y = tc.hScale;

    const lowerStem = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.068, 0.48, 8), baseStemMat);
    lowerStem.position.y = 0.24;
    lowerStem.castShadow = true;
    const upperStem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.048, 0.68, 8), leafMat);
    upperStem.position.y = 0.8;
    upperStem.castShadow = true;
    tiller.add(lowerStem, upperStem);

    // 4 Broad Arching Leaves per Tiller (12 lush leaves total)
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2 + tIdx * 0.7;
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0.22 + i * 0.14, 0),
        new THREE.Vector3(0.28, 0.72 + (i % 2) * 0.14, 0),
        new THREE.Vector3(0.62, 0.48, 0)
      ]);
      const leaf = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.032, 5, false), leafMat);
      leaf.scale.set(1.0, 1.0, 1.65); // Flatten slightly for broad paddy leaf silhouette
      leaf.rotation.y = ang;
      leaf.castShadow = true;
      tiller.add(leaf);
      leafClusters.push(leaf);

      // Necrotic brown leaf lesions (পাতার দাগ রোগ)
      const spot = new THREE.Mesh(
        new THREE.SphereGeometry(0.048, 7, 6),
        new THREE.MeshBasicMaterial({ color: 0x6b2d0a, transparent: true, opacity: 0 })
      );
      spot.scale.set(1.4, 0.7, 1.0);
      spot.position.set(Math.cos(ang) * 0.34, 0.65 + (i % 2) * 0.12, -Math.sin(ang) * 0.34);
      tiller.add(spot);
      spots.push(spot);
    }

    // Drooping Grain Panicle (ধানের শীষ) on top of each tiller
    const pPivot = new THREE.Group();
    pPivot.position.y = 1.12;
    const pCurve = createPanicleStalkGeometry(0.56, 0.28);
    const pStalk = new THREE.Mesh(new THREE.TubeGeometry(pCurve, 10, 0.016, 5, false), panicleMat);
    for (let g = 0; g < 10; g++) {
      const pt = pCurve.getPoint(0.42 + (g / 9) * 0.58);
      const bead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 6, 5), panicleMat);
      bead.scale.set(1.45, 0.8, 0.8);
      bead.position.set(pt.x + ((g % 2) * 0.025 - 0.012), pt.y - 0.015, pt.z);
      bead.castShadow = true;
      pStalk.add(bead);
    }
    pPivot.add(pStalk);
    tiller.add(pPivot);
    paniclePivots.push(pPivot);

    plantRoot.add(tiller);
  });
  scene.add(plantRoot);

  // Fungal Spore Particles
  const sporeGeo = new THREE.BufferGeometry();
  const sporePos = new Float32Array(36 * 3);
  for (let i = 0; i < 36; i++) {
    sporePos[i * 3] = (Math.random() - 0.5) * 1.8;
    sporePos[i * 3 + 1] = 0.7 + Math.random() * 1.5;
    sporePos[i * 3 + 2] = (Math.random() - 0.5) * 1.8;
  }
  sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
  const sporeMat = new THREE.PointsMaterial({ color: 0xf59e0b, size: 0.055, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(sporeGeo, sporeMat));

  // 3. Sleek Idle Orbiting Holographic Scanner Ring + Laser Sweep + 3D Sprayer Nozzle & Mist
  const idleRingMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.52, side: THREE.DoubleSide });
  const idleRing = new THREE.Mesh(new THREE.TorusGeometry(1.18, 0.018, 8, 48), idleRingMat);
  idleRing.rotation.x = Math.PI / 2;
  idleRing.position.y = 1.25;
  scene.add(idleRing);

  const laserMat = new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide });
  const laserRing = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.036, 8, 42), laserMat);
  laserRing.rotation.x = Math.PI / 2;
  scene.add(laserRing);

  // Metallic 3D Agricultural Sprayer Nozzle
  const nozzleGroup = new THREE.Group();
  nozzleGroup.position.set(2.8, 1.85, 0.5);
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.9, roughness: 0.18 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 1.5, 10), metalMat);
  rod.rotation.z = Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.16, 10), new THREE.MeshStandardMaterial({ color: 0x059669, metalness: 0.4 }));
  collar.rotation.z = Math.PI / 2;
  collar.position.x = -0.68;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x38bdf8, metalness: 0.5 }));
  tip.rotation.z = Math.PI / 2;
  tip.position.x = -0.82;
  nozzleGroup.add(rod, collar, tip);
  nozzleGroup.visible = false;
  scene.add(nozzleGroup);

  const mistGeo = new THREE.BufferGeometry();
  const mistPos = new Float32Array(95 * 3);
  for (let i = 0; i < 95; i++) {
    mistPos[i * 3] = (Math.random() - 0.5) * 1.9;
    mistPos[i * 3 + 1] = 0.5 + Math.random() * 1.8;
    mistPos[i * 3 + 2] = (Math.random() - 0.5) * 1.9;
  }
  mistGeo.setAttribute('position', new THREE.BufferAttribute(mistPos, 3));
  const mistMat = new THREE.PointsMaterial({ color: 0x2dd4bf, size: 0.085, transparent: true, opacity: 0 });
  scene.add(new THREE.Points(mistGeo, mistMat));

  // Floating Status Badge
  const statusBadge = makeFloatingLabelSprite('🔬 বায়ো-ডায়াগনস্টিক স্ক্যানার', 'ছবি আপলোড করুন বা রোগ ক্লিক করুন');
  statusBadge.scale.set(3.15, 0.88, 1);
  statusBadge.position.set(0, 3.0, 0);
  scene.add(statusBadge);

  let diseaseMode = 'leaf';
  let scanStart = -99999;
  let healedBadgeShown = false;
  let camFocusTarget = null;
  let camFocusPos = null;

  function setStatusText(t1, t2) {
    const updated = makeFloatingLabelSprite(t1, t2);
    statusBadge.material.map.dispose();
    statusBadge.material.map = updated.material.map;
    statusBadge.material.needsUpdate = true;
    updated.geometry.dispose();
    updated.material.dispose();
  }

  function applyDiseaseVisuals(dName = '') {
    currentDiseaseName3D = dName || 'পাতার দাগ রোগ';
    if (dName.includes('শীষ') || dName.toLowerCase().includes('blast')) diseaseMode = 'panicle';
    else if (dName.includes('গোড়া') || dName.includes('গোড়া') || dName.toLowerCase().includes('tungro') || dName.toLowerCase().includes('blight')) diseaseMode = 'root';
    else if (dName.includes('সুস্থ') || dName.toLowerCase().includes('healthy')) diseaseMode = 'healthy';
    else diseaseMode = 'leaf';

    leafMat.color.copy(diseaseMode === 'leaf' ? sickYellow : healthyGreen);
    baseStemMat.color.copy(diseaseMode === 'root' ? rotDark : healthyGreen);
    panicleMat.color.copy(diseaseMode === 'panicle' ? rotDark : healthyGold);
    paniclePivots.forEach((pp) => { pp.rotation.z = diseaseMode === 'panicle' ? -0.68 : 0; });
    plantRoot.rotation.z = diseaseMode === 'root' ? 0.34 : 0;
    spots.forEach((sp) => { sp.material.opacity = diseaseMode === 'leaf' ? 1 : 0; });
    sporeMat.opacity = diseaseMode === 'leaf' ? 0.85 : 0;
  }

  applyDiseaseVisuals('পাতার দাগ রোগ');

  morphDisease3D = (diseaseName = 'পাতার দাগ রোগ', sub = 'AI দ্বারা রোগের লক্ষণ চিহ্নিত') => {
    scanStart = -99999;
    healedBadgeShown = false;
    nozzleGroup.visible = false;
    mistMat.opacity = 0;
    laserMat.opacity = 0;
    applyDiseaseVisuals(diseaseName);
    setStatusText(`⚠️ শনাক্ত: ${diseaseName}`, sub);
    const focusY = diseaseMode === 'panicle' ? 2.0 : diseaseMode === 'root' ? 0.75 : 1.35;
    camFocusTarget = new THREE.Vector3(0, focusY, 0);
    camFocusPos = new THREE.Vector3(2.15, focusY + 0.7, 3.25);
  };

  triggerHealScan3D = (diseaseName) => {
    const targetDisease = diseaseName || currentDiseaseName3D || 'পাতার দাগ রোগ';
    applyDiseaseVisuals(targetDisease);
    scanStart = performance.now();
    healedBadgeShown = false;
    setStatusText(`🩺 চিকিৎসা: ${targetDisease}`, 'বায়ো-লেজার স্ক্যান ও জৈব স্প্রে চলছে...');

    const focusY = diseaseMode === 'panicle' ? 2.0 : diseaseMode === 'root' ? 0.75 : 1.35;
    camFocusTarget = new THREE.Vector3(0, focusY, 0);
    camFocusPos = new THREE.Vector3(2.15, focusY + 0.7, 3.25);
  };

  registerMiniCleanup(scene, renderer, controls);
  extraMiniCleanup = () => {
    triggerHealScan3D = null;
    morphDisease3D = null;
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const now = performance.now();
    const t = now * 0.002;
    const elapsed = (now - scanStart) / 1000;

    // Gentle idle holographic scanner ring orbit + subtle plant breeze
    idleRing.position.y = 1.3 + Math.sin(t * 1.1) * 0.55;
    idleRing.rotation.z += 0.015;
    idleRingMat.opacity = elapsed >= 0 && elapsed < 4.2 ? 0.18 : 0.45 + Math.sin(t * 2) * 0.12;

    if (elapsed >= 0 && elapsed < 4.2) {
      // Phase 1 (0.0s - 1.2s): Glowing Red-to-Emerald Laser Scan Sweep
      if (elapsed < 1.2) {
        const p = elapsed / 1.2;
        laserMat.color.setHex(p < 0.55 ? 0xef4444 : 0x10b981);
        laserMat.opacity = 0.95;
        laserRing.position.y = 0.25 + Math.sin(p * Math.PI) * 2.15;
        nozzleGroup.visible = false;
        mistMat.opacity = 0;
      }
      // Phase 2 (1.2s - 2.5s): Metallic 3D Sprayer Nozzle Extends + Cyan-Emerald Mist Spray
      else if (elapsed < 2.5) {
        laserMat.opacity = 0;
        const sp = (elapsed - 1.2) / 1.3;
        nozzleGroup.visible = true;
        nozzleGroup.position.x = 2.6 - Math.sin(sp * Math.PI) * 1.05;
        nozzleGroup.position.y = diseaseMode === 'panicle' ? 2.15 : diseaseMode === 'root' ? 0.85 : 1.55;
        mistMat.opacity = Math.sin(sp * Math.PI) * 0.92;
        sporeMat.opacity = (1 - sp) * 0.85;
      }
      // Phase 3 (2.5s+): Plant Heals to Vibrant Emerald Green + Success Badge
      else {
        nozzleGroup.visible = false;
        mistMat.opacity = 0;
        sporeMat.opacity = 0;
        const rp = Math.min(1, (elapsed - 2.5) / 0.9);
        leafMat.color.lerp(healthyGreen, rp * 0.28);
        baseStemMat.color.lerp(healthyGreen, rp * 0.28);
        panicleMat.color.lerp(healthyGold, rp * 0.28);
        paniclePivots.forEach((pp) => { pp.rotation.z *= (1 - rp * 0.22); });
        plantRoot.rotation.z *= (1 - rp * 0.22);
        spots.forEach((sp) => { sp.material.opacity = Math.max(0, 1 - rp); });
        if (rp > 0.72 && !healedBadgeShown) {
          healedBadgeShown = true;
          setStatusText('চিকিৎসা সফল! ফসল সুস্থ ✅', 'গাছ এখন রোগমুক্ত ও সতেজ সবুজ');
        }
      }
    } else if (scanStart < 0) {
      plantRoot.rotation.z = (diseaseMode === 'root' ? 0.34 : 0) + Math.sin(t * 1.4) * 0.025;
    }

    if (camFocusTarget && camFocusPos && controls) {
      controls.target.lerp(camFocusTarget, 0.06);
      camera.position.lerp(camFocusPos, 0.06);
      if (camera.position.distanceTo(camFocusPos) < 0.08) {
        camFocusTarget = null;
        camFocusPos = null;
      }
    }

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

// ==========================================
// 3. 3D Card Tilt Interaction
// ==========================================
document.querySelectorAll('.card-3d').forEach((card) => {
  card.addEventListener('mousemove', (e) => {
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;
    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;
    card.style.transform = `perspective(900px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale(1.03)`;
  });
  card.addEventListener('mouseleave', () => {
    card.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)';
  });
});

// ==========================================
// 4. Modal & Unified Backend Caller
// ==========================================
function openModal(title, htmlContent) {
  disposeActiveMiniScene();
  if (window.SmartFarmPerf) window.SmartFarmPerf.setModalPaused(true);
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalBody').innerHTML = htmlContent;
  document.getElementById('resultModal').classList.add('active');
}

function closeModal() {
  disposeActiveMiniScene();
  document.getElementById('resultModal').classList.remove('active');
  if (window.SmartFarmPerf) window.SmartFarmPerf.setModalPaused(false);
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
}

function hasPyWebView() {
  return window.pywebview && window.pywebview.api;
}

async function callBackend(pyMethod, apiUrl, pyArgs = [], httpPayload = null) {
  if (hasPyWebView()) {
    return await window.pywebview.api[pyMethod](...pyArgs);
  }
  const opts = httpPayload !== null
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(httpPayload) }
    : { method: 'GET' };
  const res = await fetch(apiUrl, opts);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} on ${apiUrl}`);
  }
  return await res.json();
}

// ==========================================
// 5. Core Dashboard Actions
// ==========================================
function detectCropKey(text) {
  const s = (text || '').toLowerCase();
  if (s.includes('আলু') || s.includes('potato')) return 'potato';
  if (s.includes('গম') || s.includes('wheat')) return 'wheat';
  if (s.includes('ভুট্টা') || s.includes('corn') || s.includes('maize')) return 'corn';
  if (
    s.includes('সবজি') || s.includes('vegetable') ||
    s.includes('টমেটো') || s.includes('tomato') ||
    s.includes('বেগুন') || s.includes('eggplant') ||
    s.includes('মরিচ') || s.includes('chili') ||
    s.includes('বাঁধাকপি') || s.includes('cabbage') ||
    s.includes('ফুলকপি') || s.includes('cauliflower') ||
    s.includes('লাউ') || s.includes('শসা') || s.includes('কুমড়া') ||
    s.includes('সরিষা') || s.includes('ডাল')
  ) return 'vegetable';
  if (s.includes('জাত') || s.includes('varieties') || s.includes('ব্রি')) return 'varieties';
  return 'rice';
}

function cropStageControlsHtml(onCropFnName) {
  return `
    <div style="display:flex;justify-content:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
      <button class="btn-3d" style="padding:5px 11px;font-size:0.8rem;background:linear-gradient(135deg,#22c55e,#15803d);" onclick="if(setExplorerStage3D) setExplorerStage3D('seedling')">🌱 চারা অবস্থা</button>
      <button class="btn-3d" style="padding:5px 11px;font-size:0.8rem;background:linear-gradient(135deg,#10b981,#047857);" onclick="if(setExplorerStage3D) setExplorerStage3D('growing')">🌿 বাড়ন্ত অবস্থা</button>
      <button class="btn-3d orange" style="padding:5px 11px;font-size:0.8rem;" onclick="if(setExplorerStage3D) setExplorerStage3D('ripe')">✨ পাকা সোনালি</button>
      ${onCropFnName ? `
        <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;background:rgba(255,255,255,0.12);" onclick="${onCropFnName}('rice')">ধান</button>
        <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;background:rgba(255,255,255,0.12);" onclick="${onCropFnName}('wheat')">গম</button>
        <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;background:rgba(255,255,255,0.12);" onclick="${onCropFnName}('corn')">ভুট্টা</button>
        <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;background:rgba(255,255,255,0.12);" onclick="${onCropFnName}('potato')">আলু</button>
        <button class="btn-3d" style="padding:5px 10px;font-size:0.78rem;background:rgba(255,255,255,0.12);" onclick="${onCropFnName}('vegetable')">সবজি</button>
      ` : ''}
    </div>
  `;
}

async function getCropSuggestions() {
  const division = document.getElementById('division').value || '';
  const district = document.getElementById('district').value || '';
  const soil = document.getElementById('soil').value || '';
  const season = document.getElementById('season').value || '';

  const data = await callBackend(
    'get_suggestions',
    '/api/suggestions',
    [division, district, soil, season],
    { division, district, soil, season }
  );
  const crops = data.crops || [];
  const topKey = detectCropKey(crops.map(c => c.name).join(' ') || season || soil);
  const list = crops.map(c => {
    const ck = detectCropKey(c.name);
    return `<li style="cursor:pointer;margin-bottom:5px;" onclick="if(setExplorerCrop3D) setExplorerCrop3D('${ck}')"><b>${c.name}</b> — ${c.details} (${c.yield}) <span style="color:#4ade80;font-size:0.8rem;">[3D দেখুন]</span></li>`;
  }).join('');
  openModal('🌾 ফসলের পরামর্শ', `
    ${cropStageControlsHtml('if(setExplorerCrop3D) setExplorerCrop3D')}
    <canvas id="suggest-3d-canvas" class="mini-3d-stage"></canvas>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
      <p style="font-size:0.82rem;color:#93c5fd;margin:0;">💡 তালিকার যেকোনো ফসলে ক্লিক করলে 3D প্লটে সেই ফসল দেখা যাবে।</p>
      <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla('প্রস্তাবিত ফসল: ${crops.map(c=>c.name).join(', ')}। সার: ${data.fertilizer}। সেচ: ${data.watering}')">🔊 বাংলায় শুনুন</button>
    </div>
    <ul style="padding-left:18px;">${list}</ul>
    <p style="margin-top:12px;"><b>সার:</b> ${data.fertilizer}</p>
    <p><b>সেচ:</b> ${data.watering}</p>
  `);
  render3DCropExplorer('suggest-3d-canvas', topKey, 'ripe');
}

async function showWeather() {
  const div = document.getElementById('division')?.value || 'ঢাকা';
  const w = await callBackend('get_weather', `/api/weather?division=${encodeURIComponent(div)}`, [div]);
  openModal(`🌤️ আবহাওয়া ও কৃষি সতর্কতা (${w.division || div})`, `
    <div style="display:flex;justify-content:center;gap:8px;margin-bottom:8px;flex-wrap:wrap;">
      <button class="btn-3d orange" style="padding:6px 12px;font-size:0.82rem;" onclick="if(setWeatherMode3D) setWeatherMode3D('sunny')">☀️ রোদ</button>
      <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#0284c7,#0369a1);" onclick="if(setWeatherMode3D) setWeatherMode3D('cloudy')">⛅ মেঘলা</button>
      <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#475569,#334155);" onclick="if(setWeatherMode3D) setWeatherMode3D('rainy')">⛈️ বৃষ্টি</button>
    </div>
    <canvas id="weather-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-stats">
      <div class="stat-box-3d"><div class="val">${w.temp}</div><div class="lbl">তাপমাত্রা (${w.source || 'লাইভ'})</div></div>
      <div class="stat-box-3d"><div class="val">${w.humidity}</div><div class="lbl">আর্দ্রতা • বৃষ্টির ঝুঁকি ${w.rainProb || '২৫%'}</div></div>
      <div class="stat-box-3d"><div class="val">${w.windSpeed}</div><div class="lbl">বাতাসের গতি</div></div>
    </div>
    <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(74,222,128,0.35);border-radius:12px;padding:12px;margin-top:8px;line-height:1.7;">
      <div><b>💊 স্প্রে পরামর্শ:</b> ${w.sprayAdvice || 'বাতাস স্বাভাবিক থাকলে সকাল/বিকেলে স্প্রে করুন'}</div>
      <div><b>💧 সেচ পরামর্শ:</b> ${w.irrigationAdvice || 'মাটির আর্দ্রতা দেখে হালকা সেচ দিন'}</div>
      <div style="font-size:0.85rem;color:#cbd5e1;margin-top:4px;"><b>অবস্থা:</b> ${w.condition} | <b>পূর্বাভাস:</b> ${w.forecast} | <b>বায়ুচাপ:</b> ${w.pressure}</div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;">
      <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla('${w.division || div} অঞ্চলের তাপমাত্রা ${w.temp}, আবহাওয়া ${w.condition}, আর্দ্রতা ${w.humidity}। ${w.sprayAdvice || ''}')">🔊 আবহাওয়া শুনুন</button>
      <button class="ctrl-pill" onclick="if(window.HeroFarm3D && HeroFarm3D.setWeatherMode){HeroFarm3D.setWeatherMode('${w.weatherMode || 'sunny'}');}">🌍 মূল ৩ডি খামারে সিঙ্ক করুন</button>
    </div>
  `);
  render3DWeatherDiorama('weather-3d-canvas', w);
}

async function showMarketPrices() {
  const m = await callBackend('get_market_prices', '/api/market-prices');
  const rows = m.crops.map((c, idx) => `<tr style="cursor:pointer;" onclick="if(selectMarketCrop3D) selectMarketCrop3D(${idx}, '${c.name}', '${c.price}')"><td><b>${c.name}</b></td><td>${c.price}</td></tr>`).join('');
  openModal('💰 আজকের বাজার দর', `
    <canvas id="market-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>পণ্য (ক্লিক করুন)</th><th>দর</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p style="margin-top:10px;font-size:0.85rem;color:#94a3b8;">আপডেট: ${m.lastUpdated}</p>
  `);
  render3DMarketStall('market-3d-canvas', m.crops);
}

async function showOffices() {
  const div = document.getElementById('division')?.value || 'ঢাকা';
  const dist = document.getElementById('district')?.value || '';
  const o = await callBackend('get_nearby_offices', `/api/offices?division=${encodeURIComponent(div)}&district=${encodeURIComponent(dist)}`, [div, dist]);
  const rows = o.offices.map(x => `<tr style="cursor:pointer;" onclick="if(triggerOfficeRoute3D) triggerOfficeRoute3D('${x.name}', '${x.phone}', '${x.distance}')"><td><b>${x.name}</b></td><td>${x.distance}</td><td>📞 ${x.phone}</td></tr>`).join('');
  openModal(`🏢 নিকটস্থ কৃষি অফিস (${o.division || div})`, `
    <canvas id="office-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>অফিস (ক্লিক করুন)</th><th>দূরত্ব</th><th>যোগাযোগ</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);
  render3DAgriOffice('office-3d-canvas', o.offices);
}

function showProfitCalc() {
  const saved = window._lastProfitSummary || { income: 50000, cost: 28000 };
  openModal('📊 ফসলের লাভ, ROI ও ব্রেক-ইভেন বিশ্লেষক', `
    <canvas id="profit-3d-canvas" class="mini-3d-stage"></canvas>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:10px;align-items:center;">
      <button class="ctrl-pill active" id="profTabQuick" onclick="document.getElementById('profQuickBox').style.display='grid';document.getElementById('profDetailBox').style.display='none';document.getElementById('profHintTxt').textContent='💡 সহজ হিসাব: মোট আয় ও মোট খরচ দিয়ে সরাসরি নিট লাভ ও ROI দেখুন।';this.classList.add('active');document.getElementById('profTabDetail').classList.remove('active');">⚡ দ্রুত আয়-ব্যয়</button>
      <button class="ctrl-pill" id="profTabDetail" onclick="document.getElementById('profQuickBox').style.display='none';document.getElementById('profDetailBox').style.display='grid';document.getElementById('profHintTxt').textContent='💡 বিস্তারিত বাজেট: আপনার জমির বিঘা, বীজ-সার-চাষ-শ্রমিক খরচ এবং ফসলের মণ × বাজার দর দিন।';this.classList.add('active');document.getElementById('profTabQuick').classList.remove('active');">🌾 বিঘা-ভিত্তিক বিস্তারিত বাজেট</button>
    </div>
    <div id="profHintTxt" style="font-size:0.83rem;color:#93c5fd;margin-bottom:8px;">💡 সহজ হিসাব: মোট আয় ও মোট খরচ দিয়ে সরাসরি নিট লাভ ও ROI দেখুন।</div>
    <div id="profQuickBox" class="feat-form">
      <div class="field-box">
        <label for="incInput">মোট বিক্রয় আয় (টাকা)</label>
        <input id="incInput" class="feat-input" type="number" placeholder="যেমন: 50000" value="${saved.income || 50000}" />
      </div>
      <div class="field-box">
        <label for="costInput">মোট উৎপাদন খরচ (টাকা)</label>
        <input id="costInput" class="feat-input" type="number" placeholder="যেমন: 28000" value="${saved.cost || 28000}" />
      </div>
      <button class="btn-3d" onclick="calcProfitNow('quick')">📊 হিসাব করুন</button>
    </div>
    <div id="profDetailBox" class="feat-form" style="display:none;">
      <div class="field-box">
        <label for="pBigha">মোট জমি (বিঘা • ১ বিঘা = ৩৩ শতক)</label>
        <input id="pBigha" class="feat-input" type="number" placeholder="যেমন: 1" value="1" step="0.5" />
      </div>
      <div class="field-box">
        <label for="pSeedFert">বীজ ও সার খরচ (টাকা)</label>
        <input id="pSeedFert" class="feat-input" type="number" placeholder="যেমন: 6500" value="6500" />
      </div>
      <div class="field-box">
        <label for="pIrrigPrep">জমি চাষ ও সেচ খরচ (টাকা)</label>
        <input id="pIrrigPrep" class="feat-input" type="number" placeholder="যেমন: 7500" value="7500" />
      </div>
      <div class="field-box">
        <label for="pLaborPest">শ্রমিক, কাটা ও বালাইনাশক (টাকা)</label>
        <input id="pLaborPest" class="feat-input" type="number" placeholder="যেমন: 9000" value="9000" />
      </div>
      <div class="field-box">
        <label for="pYieldMaund">মোট সম্ভাব্য ফলন (মণ • ১ মণ = ৪০ কেজি)</label>
        <input id="pYieldMaund" class="feat-input" type="number" placeholder="যেমন: 24" value="24" />
      </div>
      <div class="field-box">
        <label for="pPriceMaund">ফসলের বাজার দর (টাকা / মণ)</label>
        <input id="pPriceMaund" class="feat-input" type="number" placeholder="যেমন: 1600" value="1600" />
      </div>
      <button class="btn-3d" onclick="calcProfitNow('detail')">🌾 বিস্তারিত হিসাব করুন</button>
    </div>
    <div id="profitResult" style="margin-top:8px;"></div>
  `);
  render3DProfitTowers('profit-3d-canvas');
  calcProfitNow('quick');
}

async function calcProfitNow(mode = 'quick') {
  let payload = {};
  let pyArgs = [];
  if (mode === 'detail') {
    const bigha = parseFloat(document.getElementById('pBigha')?.value) || 1;
    const seedFert = parseFloat(document.getElementById('pSeedFert')?.value) || 0;
    const irrigPrep = parseFloat(document.getElementById('pIrrigPrep')?.value) || 0;
    const laborPest = parseFloat(document.getElementById('pLaborPest')?.value) || 0;
    const yieldMaund = parseFloat(document.getElementById('pYieldMaund')?.value) || 0;
    const priceMaund = parseFloat(document.getElementById('pPriceMaund')?.value) || 0;
    const cost_items = { seedFert, irrigPrep, laborPest };
    const totalCost = seedFert + irrigPrep + laborPest;
    const totalInc = yieldMaund * priceMaund;
    payload = { income: totalInc, cost: totalCost, cost_items, yield_maund: yieldMaund, price_per_maund: priceMaund, area_bigha: bigha };
    pyArgs = [totalInc, totalCost, cost_items, yieldMaund, priceMaund, bigha];
  } else {
    const inc = parseFloat(document.getElementById('incInput')?.value) || 0;
    const cost = parseFloat(document.getElementById('costInput')?.value) || 0;
    payload = { income: inc, cost, area_bigha: 1 };
    pyArgs = [inc, cost];
  }

  let res = null;
  try {
    res = await callBackend('calculate_profit', '/api/profit', pyArgs, payload);
  } catch (_) {}
  const num = res?.numeric || {
    income: payload.income || 0,
    cost: payload.cost || 0,
    profit: (payload.income || 0) - (payload.cost || 0),
    roi_pct: (payload.cost || 0) > 0 ? (((payload.income - payload.cost) / payload.cost) * 100).toFixed(1) : 0,
    breakeven_per_maund: payload.yield_maund > 0 ? (payload.cost / payload.yield_maund).toFixed(0) : 0
  };
  window._lastProfitSummary = { income: num.income, cost: num.cost, profit: num.profit, roi_pct: num.roi_pct };
  const isGain = num.profit >= 0;
  document.getElementById('profitResult').innerHTML = `
    <div class="feat-stats">
      <div class="stat-box-3d" style="border-color:${isGain ? '#4ade80' : '#ef4444'};">
        <div class="val" style="color:${isGain ? '#4ade80' : '#ef4444'};">${isGain ? '✅ নিট লাভ' : '⚠️ নিট ক্ষতি'}: ৳${Math.round(num.profit).toLocaleString('bn-BD')}</div>
        <div class="lbl">মোট আয় ৳${Math.round(num.income).toLocaleString('bn-BD')} • খরচ ৳${Math.round(num.cost).toLocaleString('bn-BD')}</div>
      </div>
      <div class="stat-box-3d">
        <div class="val">${res?.roiPercent || (num.roi_pct + '%')}</div>
        <div class="lbl">বিনিয়োগ রিটার্ন (ROI) • মার্জিন ${res?.profitMargin || '-'}</div>
      </div>
      ${num.breakeven_per_maund > 0 ? `<div class="stat-box-3d"><div class="val">৳${Math.round(num.breakeven_per_maund)} / মণ</div><div class="lbl">ব্রেক-ইভেন দর (লাভ-লোকসান সমান)</div></div>` : ''}
    </div>
  `;
  const kpiProfit = document.getElementById('card-profit-roi');
  if (kpiProfit) kpiProfit.textContent = `${num.roi_pct >= 0 ? '+' : ''}${num.roi_pct}%`;
  if (updateProfitTowers3D) updateProfitTowers3D(num.income, num.cost);
  if (typeof window.updateProfitChartUI === 'function') window.updateProfitChartUI(num.income, num.cost);
}

async function searchCrop() {
  const q = document.getElementById('cropSearchInput').value.trim();
  if (!q) {
    openModal('🔍 ফসল অনুসন্ধান', '<p>অনুগ্রহ করে একটি ফসলের নাম লিখুন (যেমন: ধান, গম, ভুট্টা, আলু, সবজি, টমেটো, বেগুন, মরিচ, বাঁধাকপি, ফুলকপি)।</p>');
    return;
  }
  const res = await callBackend('search_crop', '/api/search-crop', [q], { query: q });
  if (res && res.results && res.results.length > 0) {
    const firstKey = detectCropKey(q + ' ' + res.results.map(r => r.name || r.crop || '').join(' '));
    const items = res.results.map(r => {
      const ck = detectCropKey(r.name || r.crop || q);
      return `<li style="cursor:pointer;margin-bottom:5px;" onclick="if(setExplorerCrop3D) setExplorerCrop3D('${ck}')"><b>${r.name || r.crop || q}</b>: ${r.details || JSON.stringify(r)} <span style="color:#4ade80;font-size:0.8rem;">[3D দেখুন]</span></li>`;
    }).join('');
    openModal(`🔍 "${q}" এর ফলাফল`, `
      ${cropStageControlsHtml('if(setExplorerCrop3D) setExplorerCrop3D')}
      <canvas id="search-3d-canvas" class="mini-3d-stage"></canvas>
      <ul style="padding-left:18px;">${items}</ul>
    `);
    render3DCropExplorer('search-3d-canvas', firstKey, 'ripe');
    return;
  }
  const fallbackKey = detectCropKey(q);
  openModal(`🔍 "${q}" এর তথ্য`, `
    ${cropStageControlsHtml('if(setExplorerCrop3D) setExplorerCrop3D')}
    <canvas id="search-3d-canvas" class="mini-3d-stage"></canvas>
    <p><b>${q}</b> চাষাবাদের জন্য দোআঁশ ও পলি মাটি উপযুক্ত। সঠিক সময়ে সেচ ও সুষম সার প্রয়োগ করলে ভালো ফলন পাওয়া যায়।</p>
  `);
  render3DCropExplorer('search-3d-canvas', fallbackKey, 'ripe');
}

// ==========================================
// 6. All 10 Features - Interactive 3D Modules
// ==========================================
async function openFeature(name) {
  if (name === 'উৎপাদন ট্র্যাকিং') return loadProductionFeature();
  if (name === 'কৃষক প্রোফাইল') return loadFarmerProfileFeature();
  if (name === 'জমির ম্যাপিং') return loadLandMappingFeature();
  if (name === 'সার ক্যালকুলেটর') return loadFertilizerFeature();
  if (name === 'যন্ত্রপাতি ভাড়া') return loadMachineryFeature();
  if (name === 'বীজ ডিরেক্টরি') return loadSeedsFeature();
  if (name === 'ঋণ চেকার') return loadLoanFeature();
  if (name === 'ফসল রোটেশন') return loadRotationFeature();
  if (name === 'ভিডিও লাইব্রেরি') return loadVideoFeature();
  if (name === 'রিপোর্ট এক্সপোর্ট' || name === 'রিপোর্ট') return loadReportFeature();

  if (name === 'রোগ-বালাই') {
    let d = null;
    try {
      d = await callBackend('get_disease_info', '/api/diseases');
    } catch (_) {}
    if (!d || !Array.isArray(d.common_diseases)) {
      d = {
        common_diseases: [
          { name: 'ব্লাস্ট (Rice Blast)', symptoms: 'পাতায় চোখা দাগের মতো ধূসর-সাদা দাগ', cure: 'ট্রাইসাইক্লাজল বা অ্যাজোক্সিস্ট্রোবিন স্প্রে করুন' },
          { name: 'বাদামি দাগ (Brown Spot)', symptoms: 'পাতায় ডিম্বাকৃতি বাদামি দাগ', cure: 'ম্যানকোজেব বা প্রোপিকোনাজল স্প্রে করুন এবং সুষম সার দিন' },
          { name: 'পাতা পোড়া (Bacterial Leaf Blight)', symptoms: 'পাতার কিনারা থেকে শুকিয়ে হলদে-সাদা হয়ে যাওয়া', cure: 'কপার অক্সিক্লোরাইড স্প্রে ও পটাশ সার ব্যবহার করুন' },
          { name: 'টুংরো (Tungro Virus)', symptoms: 'পাতা হলুদ-কমলা হয়ে যাওয়া ও গাছ খাটো হওয়া', cure: 'সবুজ পাতাফড়িং দমনে ইমিডাক্লোপ্রিড স্প্রে করুন' }
        ]
      };
    }
    let histRows = '';
    let engineBadges = '<span class="ai-conf-pill">✅ ONNX মডেল</span>';
    try {
      const [hr, er] = await Promise.all([fetch('/api/disease-history'), fetch('/api/ai-engines/status')]);
      const hd = await hr.json();
      const ed = await er.json();
      histRows = (hd.history || []).slice(0, 5).map(h =>
        `<tr><td>${h.disease_bn}</td><td>${h.confidence}%</td><td>${h.image_path}</td><td>${(h.created_at || '').split(' ')[0]}</td></tr>`
      ).join('');
      const items = [ed.onnx, ed.plantnet, ed.roboflow, ed.ai_advisor].filter(Boolean);
      engineBadges = items.map(it => {
        const ok = it.configured;
        const extra = (it.trained_versions === 0 && it.workspace) ? ' (ওয়ার্কস্পেস যুক্ত)' : '';
        return `<span class="ai-conf-pill" style="${ok ? '' : 'opacity:0.55;'}">${ok ? '✅' : '⚪'} ${it.label}${extra}</span>`;
      }).join('');
    } catch (_) {}
    const rows = d.common_diseases.map(x => `<tr style="cursor:pointer;" onclick="if(triggerHealScan3D) triggerHealScan3D('${x.name}')"><td><b>${x.name}</b></td><td>${x.symptoms}</td><td>${x.cure}</td></tr>`).join('');
    openModal('🐛 রোগ-বালাই, প্রতিকার ও AI পাতা স্ক্যানার', `
      <div class="ai-upload-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
          <div style="font-weight:700;color:#fde047;">📸 মাল্টি-ইঞ্জিন AI পাতা স্ক্যানার — ছবি দিয়ে তাৎক্ষণিক রোগ ও ফসল নির্ণয়</div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">${engineBadges}</div>
        </div>
        <div id="diseaseDropZone" class="ai-dropzone"
             onclick="document.getElementById('diseaseImgInput').click()"
             ondragover="event.preventDefault(); this.classList.add('dragover')"
             ondragleave="this.classList.remove('dragover')"
             ondrop="handleDiseaseDrop(event)">
          <div class="ai-drop-left">
            <div class="ai-drop-icon"><i class="fa-solid fa-leaf"></i></div>
            <div>
              <div style="font-weight:600;color:#f0fdf4;font-size:0.94rem;">ফসল বা ধানের পাতার ছবি এখানে টেনে আনুন বা ক্লিক করে বেছে নিন</div>
              <div style="font-size:0.78rem;color:#94a3b8;">JPG, PNG, WEBP সমর্থিত • ONNX + Pl@ntNet + Roboflow + AI কৃষিবিদ</div>
            </div>
          </div>
          <button type="button" class="btn-3d" onclick="event.stopPropagation(); runAIDiseaseScan()">🔬 AI শনাক্ত করুন</button>
          <input id="diseaseImgInput" type="file" accept="image/*" style="display:none;" onchange="previewDiseaseImg(this)" />
        </div>
        <div id="aiDiseasePreviewWrap" class="ai-preview-row">
          <div id="aiScanFrame" class="ai-scan-frame">
            <img id="aiDiseasePreviewImg" alt="Leaf Preview" />
            <div class="ai-scan-line"></div>
          </div>
          <div id="aiDiseaseResult" style="flex:1;min-width:220px;font-size:0.9rem;"></div>
        </div>
      </div>
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;flex-wrap:wrap;gap:8px;">
        <span style="font-size:0.85rem;color:#86efac;">💡 নিচের রোগের সারিতে ক্লিক করলে ৩ডি গাছে লক্ষণ ও স্প্রে চিকিৎসা দেখা যাবে</span>
        <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;" onclick="if(triggerHealScan3D) triggerHealScan3D()">🩺 স্ক্যান ও চিকিৎসা</button>
      </div>
      <canvas id="disease-3d-canvas" class="mini-3d-stage"></canvas>
      <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>রোগ (ক্লিক করুন)</th><th>লক্ষণ</th><th>প্রতিকার</th></tr></thead><tbody>${rows}</tbody></table></div>
      ${histRows ? `<div style="margin-top:12px;"><div style="font-weight:700;color:#93c5fd;margin-bottom:6px;">🕒 সাম্প্রতিক AI স্ক্যান রেকর্ড (SQLite)</div><div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>শনাক্তকৃত রোগ</th><th>নিশ্চয়তা</th><th>ছবি</th><th>তারিখ</th></tr></thead><tbody>${histRows}</tbody></table></div></div>` : ''}
    `);
    render3DDiseaseScanner('disease-3d-canvas');
    return;
  }

  if (name === 'কৃষক ফোরাম') {
    return loadFarmerProfileFeature();
  }

  if (name === 'সরকারি সুবিধা') {
    openModal('🏛️ সরকারি কৃষি সুবিধা', `
      <canvas id="gov-3d-canvas" class="mini-3d-stage"></canvas>
      <div style="display:flex;justify-content:center;gap:8px;margin-bottom:12px;flex-wrap:wrap;">
        <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;" onclick="if(triggerSubsidyChest3D) triggerSubsidyChest3D('incentive')">🌾 কৃষি প্রণোদনা</button>
        <button class="btn-3d orange" style="padding:7px 14px;font-size:0.84rem;" onclick="if(triggerSubsidyChest3D) triggerSubsidyChest3D('loan')">💳 ৪% কৃষি ঋণ</button>
        <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#0284c7,#0369a1);" onclick="if(triggerSubsidyChest3D) triggerSubsidyChest3D('machinery')">🚜 যন্ত্রপাতি ভর্তুকি</button>
      </div>
      <ul style="padding-left:18px;line-height:1.8;">
        <li><b>কৃষি প্রণোদনা:</b> ক্ষুদ্র ও প্রান্তিক কৃষকদের জন্য বিনামূল্যে বীজ ও সার সহায়তা।</li>
        <li><b>৪% সুদে কৃষি ঋণ:</b> শস্য ও ফসল চাষে সহজ শর্তে ব্যাংক ঋণ।</li>
        <li><b>যন্ত্রপাতি ভর্তুকি:</b> কম্বাইন হারভেস্টার ও রিপার কেনায় ৫০-৭০% ভর্তুকি।</li>
      </ul>
    `);
    render3DGovBenefits('gov-3d-canvas');
    return;
  }

  if (name === 'অন্যান্য ফসলের তথ্য') {
    openModal('🌾 অন্যান্য ফসলের তথ্য ও চাষ পদ্ধতি', `
      ${cropStageControlsHtml(null)}
      <canvas id="guide-3d-canvas" class="mini-3d-stage"></canvas>
      <p style="margin-bottom:10px;color:#cbd5e1;">👉 কোন ফসলের চাষ পদ্ধতি ও 3D ক্ষেত দেখতে চান?</p>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-bottom:16px;">
        <button class="btn-3d" style="padding:10px;" onclick="loadCropGuideView('rice')">🌾 ধান চাষের পদ্ধতি</button>
        <button class="btn-3d orange" style="padding:10px;" onclick="loadCropGuideView('wheat')">🌾 গম চাষের পদ্ধতি</button>
        <button class="btn-3d" style="padding:10px;background:linear-gradient(135deg,#eab308,#ca8a04);" onclick="loadCropGuideView('corn')">🌽 ভুট্টা চাষের পদ্ধতি</button>
        <button class="btn-3d" style="padding:10px;background:linear-gradient(135deg,#65a30d,#4d7c0f);" onclick="loadCropGuideView('vegetable')">🥬 সবজি চাষের পদ্ধতি</button>
        <button class="btn-3d red" style="padding:10px;" onclick="loadCropGuideView('potato')">🥔 আলু চাষের পদ্ধতি</button>
        <button class="btn-3d" style="padding:10px;background:linear-gradient(135deg,#0284c7,#0369a1);" onclick="loadCropGuideView('varieties')">🌾 ধানের নতুন জাত</button>
      </div>
      <div id="cropGuideDisplay" style="margin-bottom:16px;">লোড হচ্ছে...</div>
      <div style="border-top:1px solid rgba(255,255,255,0.12);padding-top:14px;">
        <div style="font-weight:700;color:#fde047;margin-bottom:10px;">⏰ কৃষি কাজের রিমাইন্ডার সেট করুন</div>
        <div class="feat-form">
          <div class="field-box"><label for="remDate">রিমাইন্ডার তারিখ</label><input id="remDate" class="feat-input" type="date" /></div>
          <div class="field-box"><label for="remTime">সময়</label><input id="remTime" class="feat-input" type="time" value="08:00" /></div>
          <div class="field-box"><label for="remMsg">কাজের বিবরণ</label><input id="remMsg" class="feat-input" placeholder="যেমন: বিকেলে জমিতে সেচ দিতে হবে" /></div>
          <button class="btn-3d orange" onclick="saveCropReminder()">⏰ সেট করুন</button>
        </div>
        <div id="remStatus" style="color:#4ade80;font-weight:600;"></div>
      </div>
    `);
    render3DCropExplorer('guide-3d-canvas', 'rice', 'ripe');
    loadCropGuideView('rice');
    return;
  }
}

let selectedDiseaseFile = null;

function handleDiseaseDrop(ev) {
  ev.preventDefault();
  const dz = document.getElementById('diseaseDropZone');
  if (dz) dz.classList.remove('dragover');
  const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
  if (file) {
    selectedDiseaseFile = file;
    previewDiseaseImg({ files: [file] });
  }
}

function previewDiseaseImg(input) {
  const file = input && input.files && input.files[0];
  if (!file) return;
  selectedDiseaseFile = file;
  const wrap = document.getElementById('aiDiseasePreviewWrap');
  const frame = document.getElementById('aiScanFrame');
  const img = document.getElementById('aiDiseasePreviewImg');
  const resEl = document.getElementById('aiDiseaseResult');
  if (wrap) wrap.style.display = 'flex';
  if (frame) frame.classList.remove('scanning');
  if (img) img.src = URL.createObjectURL(file);
  if (resEl) resEl.innerHTML = `<div style="color:#93c5fd;">📷 <b>${file.name}</b> নির্বাচন হয়েছে। এখন <b>"AI শনাক্ত করুন"</b> বাটনে ক্লিক করুন।</div>`;
}

async function runAIDiseaseScan() {
  const input = document.getElementById('diseaseImgInput');
  const file = selectedDiseaseFile || (input && input.files && input.files[0]);
  if (!file) return alert('প্রথমে ধানের পাতার একটি ছবি নির্বাচন বা ড্রপ করুন।');
  const wrap = document.getElementById('aiDiseasePreviewWrap');
  const frame = document.getElementById('aiScanFrame');
  const resEl = document.getElementById('aiDiseaseResult');
  if (wrap) wrap.style.display = 'flex';
  if (frame) frame.classList.add('scanning');
  if (resEl) resEl.innerHTML = '<span style="color:#fde047;">🔬 AI মডেল লেজার স্ক্যান ও রোগ বিশ্লেষণ করছে...</span>';

  try {
    const fd = new FormData();
    fd.append('file', file);
    const farmerName = document.getElementById('top-farmer-name')?.textContent || 'স্মার্ট কৃষক';
    fd.append('farmer_name', farmerName);
    const resp = await fetch('/api/detect-disease', { method: 'POST', body: fd });
    const data = await resp.json();
    if (frame) frame.classList.remove('scanning');
    if (!data.success) {
      if (resEl) resEl.innerHTML = `<div style="color:#f87171;font-weight:700;">⚠️ ${data.error || 'শনাক্ত করা যায়নি'}</div>`;
      return;
    }
    const confPct = ((data.confidence || 0) * 100).toFixed(1);
    const diseaseBn = data.disease_bn || data.disease;
    const pn = data.plantnet || {};
    const rf = data.roboflow || {};
    const enginesTxt = (data.engines_used || ['ONNX']).join(' + ');
    const plantHtml = pn.found
      ? `<div style="margin-bottom:4px;color:#86efac;font-size:0.84rem;">🌿 <b>Pl@ntNet উদ্ভিদ শনাক্ত:</b> ${pn.crop_bn} (${pn.scientific_name}) — <b>${pn.confidence_pct}%</b></div>`
      : '';
    const rfHtml = rf.ready_for_inference && rf.predictions && rf.predictions.length
      ? `<div style="margin-bottom:4px;color:#fde047;font-size:0.84rem;">📦 <b>Roboflow শনাক্ত:</b> ${rf.predictions.map(p => `${p.class} (${p.confidence_pct}%)`).join(', ')}</div>`
      : (rf.used && rf.workspace ? `<div style="margin-bottom:4px;color:#94a3b8;font-size:0.78rem;">📦 Roboflow সংযুক্ত: ${rf.project || rf.workspace} (${rf.trained_versions || 0}টি ভার্সন)</div>` : '');
    const aiAutoHtml = data.ai_vision
      ? `<div style="margin-top:8px;padding:8px 10px;border-radius:10px;background:rgba(56,189,248,0.12);border:1px solid rgba(56,189,248,0.35);"><div style="font-weight:700;color:#38bdf8;margin-bottom:3px;">✨ AI কৃষিবিদ বিস্তারিত বিশ্লেষণ:</div><div style="white-space:pre-wrap;color:#e2e8f0;font-size:0.84rem;">${data.ai_vision}</div></div>`
      : '';
    if (resEl) {
      resEl.innerHTML = `
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:4px;">
          <span style="font-weight:700;color:#4ade80;font-size:1.02rem;">✅ ${diseaseBn}</span>
          <span class="ai-conf-pill">নিশ্চয়তা: ${confPct}%</span>
          <span style="font-size:0.76rem;color:#93c5fd;">ইঞ্জিন: ${enginesTxt}</span>
        </div>
        ${plantHtml}
        ${rfHtml}
        <div style="color:#cbd5e1;font-size:0.83rem;margin-bottom:4px;">সনাক্তকৃত শ্রেণি: <b>${data.disease}</b></div>
        ${data.warning ? `<div style="color:#fbbf24;font-size:0.82rem;margin-bottom:4px;">⚠️ ${data.warning}</div>` : ''}
        <div style="color:#e2e8f0;"><b>প্রতিকার:</b> ${(data.advice && data.advice.bn) || ''}</div>
        ${aiAutoHtml}
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
          <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla('${diseaseBn}। নিশ্চয়তা ${confPct} শতাংশ। প্রতিকার: ${((data.advice && data.advice.bn) || '').replace(/'/g, '')}')">🔊 পরামর্শ শুনুন</button>
          <button class="ctrl-pill" style="border-color:#38bdf8;color:#7dd3fc;" onclick="if(window.runGeminiLeafSecondOpinion) runGeminiLeafSecondOpinion()">✨ AI কৃষিবিদ যাচাই</button>
        </div>
      `;
    }
    if (typeof morphDisease3D === 'function') {
      const ck = (data.class_key || data.disease || '').toLowerCase();
      let mapped = diseaseBn;
      if (ck.includes('blast') || ck.includes('panicle')) mapped = 'শীষ পচা রোগ';
      else if (ck.includes('tungro') || ck.includes('rot') || ck.includes('blight')) mapped = 'গাছের গোড়া পচা';
      else if (ck.includes('brown') || ck.includes('spot')) mapped = 'পাতার দাগ রোগ';
      morphDisease3D(mapped, `AI নিশ্চয়তা: ${confPct}%`);
    }
  } catch (err) {
    if (frame) frame.classList.remove('scanning');
    const isStaticHost = window.location.hostname.includes('github.io') || (err && String(err.message).includes("Unexpected token '<'"));
    if (resEl) {
      resEl.innerHTML = isStaticHost
        ? `<div style="color:#fde047;line-height:1.6;">⚠️ <b>স্ট্যাটিক প্রিভিউ মোড (GitHub Pages):</b><br>আসল ONNX/Gemini AI ইমেজ স্ক্যান চালাতে লোকাল Python সার্ভার (<code>python app.py</code>) চালু করুন অথবা নিচের রোগের তালিকায় ক্লিক করে 3D লক্ষণ ও চিকিৎসা দেখুন।</div>`
        : `<div style="color:#f87171;">❌ সার্ভার সংযোগ ত্রুটি: ${err.message}</div>`;
    }
  }
}

let switchGuideCrop3D = null;
let setExplorerCrop3D = null;
let setExplorerStage3D = null;

function render3DCropExplorer(canvasId, initialKey = 'rice', initialStage = 'ripe') {
  const ctx = createStudio3DStage(canvasId, [0, 2.45, 5.1], [0, 0.55, 0]);
  if (!ctx) return;
  const { scene, camera, renderer, controls } = ctx;

  // Photorealistic Rural Horizon Sky Dome + Volumetric Fog
  scene.fog = new THREE.FogExp2(0xc8dcc2, 0.022);
  const skyGeo = new THREE.SphereGeometry(42, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x1e6091) },
      horizonColor: { value: new THREE.Color(0xdbeafe) },
      sunGlowColor: { value: new THREE.Color(0xfde68a) },
      sunDir: { value: new THREE.Vector3(0.55, 0.42, -0.72).normalize() }
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 horizonColor;
      uniform vec3 sunGlowColor;
      uniform vec3 sunDir;
      varying vec3 vWorldPos;
      void main() {
        vec3 dir = normalize(vWorldPos);
        float h = clamp(dir.y * 1.45, 0.0, 1.0);
        vec3 col = mix(horizonColor, topColor, pow(h, 0.62));
        float sunAmt = max(dot(dir, sunDir), 0.0);
        col += sunGlowColor * pow(sunAmt, 14.0) * 0.45;
        col += vec3(1.0, 0.96, 0.85) * pow(sunAmt, 96.0) * 0.65;
        gl_FragColor = vec4(col, 1.0);
      }
    `
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // Soft Drifting Clouds
  const clouds = [];
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.88 });
  for (let c = 0; c < 5; c++) {
    const cg = new THREE.Group();
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.65 + (p % 2) * 0.25, 12, 10), cloudMat);
      puff.position.set((p - 1.5) * 0.65, (p % 2) * 0.22, ((p * 7) % 3 - 1) * 0.28);
      puff.scale.set(1.25, 0.72, 1.0);
      cg.add(puff);
    }
    cg.position.set(-8 + c * 4.2, 6.2 + (c % 2) * 0.9, -12 - (c % 3) * 3);
    scene.add(cg);
    clouds.push({ mesh: cg, speed: 0.16 + c * 0.03 });
  }

  // Detailed Agricultural Soil & Bund Terrain
  const soilBump = createProceduralBumpTexture(110, 75);
  soilBump.repeat.set(3, 3);
  const soilGeo = new THREE.CylinderGeometry(2.35, 2.15, 0.48, 40, 2);
  const posAttr = soilGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vy = posAttr.getY(i);
    const vz = posAttr.getZ(i);
    if (vy > 0.18) {
      const ripple = Math.sin(vx * 3.1) * Math.cos(vz * 2.8) * 0.035;
      posAttr.setY(i, vy + ripple);
    }
  }
  soilGeo.computeVertexNormals();
  const soilMat = new THREE.MeshStandardMaterial({
    color: 0x5c3d28,
    roughness: 0.94,
    bumpMap: soilBump,
    bumpScale: 0.055
  });
  const soilBase = new THREE.Mesh(soilGeo, soilMat);
  soilBase.position.y = -0.24;
  soilBase.receiveShadow = true;
  scene.add(soilBase);

  // Outer lush rural grass berm ring
  const bermGeo = new THREE.RingGeometry(2.3, 4.4, 48);
  bermGeo.rotateX(-Math.PI / 2);
  const berm = new THREE.Mesh(
    bermGeo,
    new THREE.MeshStandardMaterial({ color: 0x2f6b2c, roughness: 0.92, bumpMap: soilBump, bumpScale: 0.03 })
  );
  berm.position.y = -0.02;
  berm.receiveShadow = true;
  scene.add(berm);

  // Muddy raised field bunds (আইল) for authentic Bangladesh plot feel
  const bundMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.95, bumpMap: soilBump, bumpScale: 0.05 });
  const bundRing = new THREE.Mesh(new THREE.TorusGeometry(2.32, 0.09, 8, 42), bundMat);
  bundRing.rotation.x = Math.PI / 2;
  bundRing.scale.set(1, 1, 0.65);
  bundRing.position.y = 0.03;
  bundRing.receiveShadow = true;
  scene.add(bundRing);

  // Flooded reflective paddy water plane (only visible for Rice/Varieties)
  const paddyWater = new THREE.Mesh(
    new THREE.CircleGeometry(2.26, 40),
    new THREE.MeshStandardMaterial({
      color: 0x3b8296,
      roughness: 0.14,
      metalness: 0.35,
      transparent: true,
      opacity: 0.72
    })
  );
  paddyWater.rotation.x = -Math.PI / 2;
  paddyWater.position.y = 0.032;
  paddyWater.receiveShadow = true;
  scene.add(paddyWater);

  // Cutaway Underground Soil Block (only visible for Potato)
  const cutawaySoil = new THREE.Group();
  const subSoil = new THREE.Mesh(
    new THREE.BoxGeometry(2.7, 0.72, 1.75),
    new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.96, bumpMap: soilBump, bumpScale: 0.06 })
  );
  subSoil.position.set(0, -0.36, -0.35);
  subSoil.receiveShadow = true;
  const cutawayGlass = new THREE.Mesh(
    new THREE.BoxGeometry(2.72, 0.72, 0.65),
    new THREE.MeshStandardMaterial({ color: 0x784b2a, roughness: 0.85, transparent: true, opacity: 0.28 })
  );
  cutawayGlass.position.set(0, -0.36, 0.82);
  cutawaySoil.add(subSoil, cutawayGlass);
  cutawaySoil.visible = false;
  scene.add(cutawaySoil);

  // Floating golden pollen dust motes
  const pollenCount = 45;
  const pollenGeo = new THREE.BufferGeometry();
  const pollenPos = new Float32Array(pollenCount * 3);
  for (let i = 0; i < pollenCount; i++) {
    pollenPos[i * 3] = (Math.random() - 0.5) * 4.2;
    pollenPos[i * 3 + 1] = 0.2 + Math.random() * 1.9;
    pollenPos[i * 3 + 2] = (Math.random() - 0.5) * 4.2;
  }
  pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPos, 3));
  const pollenPoints = new THREE.Points(
    pollenGeo,
    new THREE.PointsMaterial({ color: 0xfef08a, size: 0.045, transparent: true, opacity: 0.78 })
  );
  scene.add(pollenPoints);

  const cropGroup = new THREE.Group();
  scene.add(cropGroup);

  let badgeSprite = null;
  let animatedItems = [];
  let activeKey = initialKey || 'rice';
  let activeStage = initialStage || 'ripe';

  const CROP_LABELS = {
    rice: '🌾 ধান ক্ষেত (প্লাবিত জমি)',
    varieties: '🌾 উচ্চফলনশীল ব্রি ধান',
    wheat: '🌾 গম ক্ষেত (সোনালি শীষ)',
    corn: '🌽 ভুট্টা ক্ষেত (মোচা সহ)',
    potato: '🥔 আলু ক্ষেত (মাটির নিচে কন্দ)',
    vegetable: '🥬 মিশ্র সবজি বাগান (টমেটো-বেগুন-মরিচ-কপি)'
  };
  const STAGE_LABELS = {
    seedling: 'চারা অবস্থা',
    growing: 'বাড়ন্ত অবস্থা',
    ripe: 'পাকা / সংগ্রহযোগ্য'
  };

  function updateBadge() {
    if (badgeSprite) scene.remove(badgeSprite);
    badgeSprite = makeFloatingLabelSprite(
      CROP_LABELS[activeKey] || '🌾 স্মার্ট কৃষি প্লট',
      STAGE_LABELS[activeStage] || 'পাকা অবস্থা'
    );
    badgeSprite.position.set(0, 2.38, 0);
    badgeSprite.scale.set(2.9, 0.82, 1);
    scene.add(badgeSprite);
  }

  function clearGroup(grp) {
    while (grp.children.length) {
      const child = grp.children.pop();
      grp.remove(child);
    }
    animatedItems = [];
  }

  function buildRicePlot() {
    paddyWater.visible = true;
    cutawaySoil.visible = false;
    soilMat.color.setHex(0x473323);

    const sScale = activeStage === 'seedling' ? 0.42 : activeStage === 'growing' ? 0.78 : 1.0;
    const leafCol = activeStage === 'ripe' ? 0x84cc16 : activeStage === 'growing' ? 0x22c55e : 0x4ade80;
    const panicleCol = activeStage === 'ripe' ? 0xfbbf24 : 0xa3e635;

    const bladeMat = new THREE.MeshStandardMaterial({ color: leafCol, roughness: 0.55 });
    const stemMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0xbab948 : 0x4d7c0f, roughness: 0.6 });
    const grainMat = new THREE.MeshStandardMaterial({ color: panicleCol, roughness: 0.35, metalness: 0.1 });

    const rows = 4, cols = 5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = (c - (cols - 1) / 2) * 0.72 + ((r % 2) * 0.14 - 0.07);
        const pz = (r - (rows - 1) / 2) * 0.72 + ((c % 2) * 0.1 - 0.05);
        if (px * px + pz * pz > 3.6) continue;

        const clump = new THREE.Group();
        clump.position.set(px, 0.03, pz);
        clump.scale.setScalar(sScale);

        const tillers = activeStage === 'seedling' ? 4 : 6;
        for (let b = 0; b < tillers; b++) {
          const angle = (b / tillers) * Math.PI * 2 + (r + c) * 0.4;
          const bGeo = createPaddyBladeGeometry(0.95 + (b % 3) * 0.15, 0.36 + (b % 2) * 0.12, 0.42);
          const blade = new THREE.Mesh(bGeo, bladeMat);
          blade.rotation.y = angle;
          blade.castShadow = true;
          clump.add(blade);
        }

        if (activeStage !== 'seedling') {
          const panCount = activeKey === 'varieties' ? 3 : 2;
          for (let p = 0; p < panCount; p++) {
            const pAngle = (p / panCount) * Math.PI * 2 + c * 0.8;
            const curve = createPanicleStalkGeometry(1.12, activeStage === 'ripe' ? 0.42 : 0.24);
            const stalkMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.014, 5, false), stemMat);
            stalkMesh.rotation.y = pAngle;
            stalkMesh.castShadow = true;
            clump.add(stalkMesh);

            const grainCount = activeKey === 'varieties' ? 14 : 10;
            for (let g = 0; g < grainCount; g++) {
              const t = 0.56 + (g / grainCount) * 0.44;
              const pt = curve.getPoint(Math.min(t, 1));
              const grain = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 5), grainMat);
              grain.scale.set(1.5, 0.8, 0.8);
              const cosA = Math.cos(-pAngle), sinA = Math.sin(-pAngle);
              const jx = pt.x + ((g % 2) * 0.03 - 0.015);
              grain.position.set(
                jx * cosA - pt.z * sinA,
                pt.y - 0.01,
                jx * sinA + pt.z * cosA
              );
              grain.rotation.z = -0.5;
              clump.add(grain);
            }
          }
        }
        cropGroup.add(clump);
        animatedItems.push({ mesh: clump, baseZ: 0, phase: px * 0.9 + pz * 0.7, amp: 0.045 });
      }
    }
  }

  function buildWheatPlot() {
    paddyWater.visible = false;
    cutawaySoil.visible = false;
    soilMat.color.setHex(0x6e4e32);

    const sScale = activeStage === 'seedling' ? 0.38 : activeStage === 'growing' ? 0.76 : 1.0;
    const stalkCol = activeStage === 'ripe' ? 0xca8a04 : 0x4d7c0f;
    const earCol = activeStage === 'ripe' ? 0xf59e0b : 0x84cc15;
    const stalkMat = new THREE.MeshStandardMaterial({ color: stalkCol, roughness: 0.65 });
    const leafMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0xd97706 : 0x22c55e, roughness: 0.6 });
    const earMat = new THREE.MeshStandardMaterial({ color: earCol, roughness: 0.42 });

    for (let i = 0; i < 32; i++) {
      const angle = (i / 32) * Math.PI * 6.5;
      const rad = 0.25 + (i / 32) * 1.55;
      const px = Math.cos(angle) * rad;
      const pz = Math.sin(angle) * rad;

      const plant = new THREE.Group();
      plant.position.set(px, 0.02, pz);
      plant.scale.setScalar(sScale * (0.9 + (i % 3) * 0.08));

      const stalkH = 1.05;
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.02, stalkH, 6), stalkMat);
      stalk.position.y = stalkH / 2;
      stalk.castShadow = true;
      plant.add(stalk);

      // Two narrow wheat leaves
      for (let l = 0; l < 2; l++) {
        const leaf = new THREE.Mesh(createPaddyBladeGeometry(0.42, 0.22, 0.55), leafMat);
        leaf.position.y = 0.22 + l * 0.24;
        leaf.rotation.y = l * 2.2 + i;
        plant.add(leaf);
      }

      // Segmented Wheat Ear Spikelets
      if (activeStage !== 'seedling') {
        const ear = new THREE.Group();
        ear.position.y = stalkH;
        ear.rotation.z = activeStage === 'ripe' ? 0.24 : 0.08;
        const kernCount = 10;
        for (let k = 0; k < kernCount; k++) {
          const side = k % 2 === 0 ? 1 : -1;
          const kern = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 5), earMat);
          kern.scale.set(0.85, 1.45, 0.85);
          kern.position.set(side * 0.024, k * 0.032, (k % 3 - 1) * 0.01);
          kern.rotation.z = side * -0.35;
          kern.castShadow = true;
          ear.add(kern);
        }
        plant.add(ear);
      }
      cropGroup.add(plant);
      animatedItems.push({ mesh: plant, baseZ: 0, phase: px * 1.1 + pz * 0.8, amp: 0.05 });
    }
  }

  function buildCornPlot() {
    paddyWater.visible = false;
    cutawaySoil.visible = false;
    soilMat.color.setHex(0x4b3322);

    const sScale = activeStage === 'seedling' ? 0.36 : activeStage === 'growing' ? 0.78 : 1.0;
    const stalkMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0x65a30d : 0x16a34a, roughness: 0.6 });
    const leafMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0x84cc16 : 0x22c55e, roughness: 0.52, side: THREE.DoubleSide });
    const cobMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0xfacc15 : 0xfef08a, roughness: 0.35 });
    const huskMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.65 });
    const tasselMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });

    const coords = [
      [-1.05, -0.65], [0.0, -0.7], [1.05, -0.65],
      [-0.85, 0.15], [0.25, 0.2], [1.15, 0.25],
      [-0.55, 0.92], [0.6, 0.9]
    ];

    coords.forEach(([px, pz], idx) => {
      const stalk = new THREE.Group();
      stalk.position.set(px, 0.02, pz);
      stalk.scale.setScalar(sScale);

      const h = 1.65;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, h, 8), stalkMat);
      stem.position.y = h / 2;
      stem.castShadow = true;
      stalk.add(stem);

      // Broad alternating arching corn leaves
      for (let l = 0; l < 6; l++) {
        const leaf = new THREE.Mesh(
          createPaddyBladeGeometry(0.68, 0.52, 0.42),
          leafMat
        );
        leaf.scale.set(1.2, 1.0, 2.6);
        leaf.position.y = 0.28 + l * 0.22;
        leaf.rotation.y = idx + l * Math.PI * 0.78;
        leaf.castShadow = true;
        stalk.add(leaf);
      }

      // Developing / Golden Corn Cobs + Tassels
      if (activeStage !== 'seedling') {
        const cobs = activeStage === 'ripe' ? 2 : 1;
        for (let c = 0; c < cobs; c++) {
          const cobGrp = new THREE.Group();
          cobGrp.position.set(c === 0 ? 0.12 : -0.12, 0.72 + c * 0.28, 0.05);
          cobGrp.rotation.z = c === 0 ? -0.45 : 0.45;

          const cobBody = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.072, 0.34, 10), cobMat);
          cobBody.castShadow = true;
          const husk = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.24, 7), huskMat);
          husk.position.y = -0.09;
          husk.rotation.x = Math.PI;
          cobGrp.add(cobBody, husk);
          stalk.add(cobGrp);
        }

        // Top Male Tassel
        for (let tIdx = 0; tIdx < 4; tIdx++) {
          const tas = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.28, 5), tasselMat);
          tas.position.set(Math.cos(tIdx * 1.5) * 0.05, h + 0.12, Math.sin(tIdx * 1.5) * 0.05);
          tas.rotation.z = (tIdx - 1.5) * 0.25;
          stalk.add(tas);
        }
      }

      cropGroup.add(stalk);
      animatedItems.push({ mesh: stalk, baseZ: 0, phase: idx * 0.7, amp: 0.032 });
    });
  }

  function buildPotatoPlot() {
    paddyWater.visible = false;
    cutawaySoil.visible = true;
    soilMat.color.setHex(0x523624);

    const sScale = activeStage === 'seedling' ? 0.45 : activeStage === 'growing' ? 0.8 : 1.0;
    const tuberScale = activeStage === 'seedling' ? 0.32 : activeStage === 'growing' ? 0.72 : 1.08;

    const stemMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.7 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
    const tuberMat = new THREE.MeshStandardMaterial({
      color: 0xc2853c,
      roughness: 0.86,
      bumpMap: soilBump,
      bumpScale: 0.035
    });
    const rootMat = new THREE.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.8 });

    const mounds = [-0.85, 0.0, 0.85];
    mounds.forEach((mx, idx) => {
      const moundGrp = new THREE.Group();
      moundGrp.position.set(mx, 0.02, 0.22);

      // Raised furrow ridge mound
      const ridge = new THREE.Mesh(new THREE.SphereGeometry(0.38, 14, 10), soilMat);
      ridge.scale.set(1.15, 0.42, 0.95);
      ridge.receiveShadow = true;
      moundGrp.add(ridge);

      // Above-ground compound leafy potato bush
      const bush = new THREE.Group();
      bush.position.y = 0.1;
      bush.scale.setScalar(sScale);
      for (let b = 0; b < 5; b++) {
        const ang = (b / 5) * Math.PI * 2 + idx;
        const br = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.024, 0.48, 6), stemMat);
        br.position.set(Math.cos(ang) * 0.09, 0.22, Math.sin(ang) * 0.09);
        br.rotation.z = -Math.cos(ang) * 0.35;
        br.rotation.x = Math.sin(ang) * 0.35;
        br.castShadow = true;
        bush.add(br);

        for (let lf = 0; lf < 3; lf++) {
          const leaf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), leafMat);
          leaf.scale.set(1.3, 0.45, 0.9);
          leaf.position.set(
            Math.cos(ang) * (0.14 + lf * 0.05),
            0.34 + lf * 0.06,
            Math.sin(ang) * (0.14 + lf * 0.05)
          );
          leaf.castShadow = true;
          bush.add(leaf);
        }
      }
      if (activeStage !== 'seedling') {
        const flower = new THREE.Mesh(
          new THREE.SphereGeometry(0.036, 8, 6),
          new THREE.MeshStandardMaterial({ color: 0xf5f3ff, emissive: 0xa78bfa, emissiveIntensity: 0.2 })
        );
        flower.position.set(0.04, 0.52, 0.02);
        bush.add(flower);
      }
      moundGrp.add(bush);
      animatedItems.push({ mesh: bush, baseZ: 0, phase: idx * 1.1, amp: 0.035 });

      // Underground Roots & Russet Potato Tubers (visible in front cutaway!)
      const rootCount = 4;
      for (let rt = 0; rt < rootCount; rt++) {
        const rx = (rt - 1.5) * 0.14;
        const rz = 0.24 + (rt % 2) * 0.16;
        const ry = -0.22 - (rt % 2) * 0.18;

        const rootCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.008, Math.abs(ry), 5), rootMat);
        rootCord.position.set(rx * 0.7, ry / 2, rz * 0.5);
        rootCord.rotation.z = rx * 0.5;
        moundGrp.add(rootCord);

        const tuber = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), tuberMat);
        tuber.scale.set(1.38 * tuberScale, 0.88 * tuberScale, 1.05 * tuberScale);
        tuber.position.set(rx, ry, rz);
        tuber.rotation.set(rt * 0.4, rt * 0.9, 0.2);
        tuber.castShadow = true;
        moundGrp.add(tuber);
      }

      cropGroup.add(moundGrp);
    });
  }

  function buildVegetablePlot() {
    paddyWater.visible = false;
    cutawaySoil.visible = false;
    soilMat.color.setHex(0x4a3222);

    const sScale = activeStage === 'seedling' ? 0.44 : activeStage === 'growing' ? 0.82 : 1.0;

    // Raised wooden garden bed planks
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c4a26, roughness: 0.88 });
    const bedWallF = new THREE.Mesh(new THREE.BoxGeometry(2.95, 0.2, 0.08), woodMat);
    bedWallF.position.set(0, 0.09, 1.1);
    const bedWallB = bedWallF.clone();
    bedWallB.position.z = -1.1;
    cropGroup.add(bedWallF, bedWallB);

    const leafDark = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.65 });
    const leafBright = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
    const stemMat = new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.7 });

    // 1. টমেটো (Tomato) bush with bamboo stake & red tomatoes
    const tomGrp = new THREE.Group();
    tomGrp.position.set(-0.95, 0.04, -0.32);
    tomGrp.scale.setScalar(sScale);
    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 1.15, 6), woodMat);
    stake.position.y = 0.57;
    tomGrp.add(stake);
    for (let i = 0; i < 6; i++) {
      const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.14, 0), leafBright);
      lf.scale.set(1.2, 0.6, 1.1);
      lf.position.set(Math.cos(i * 1.1) * 0.16, 0.35 + i * 0.11, Math.sin(i * 1.1) * 0.16);
      lf.castShadow = true;
      tomGrp.add(lf);
    }
    if (activeStage !== 'seedling') {
      const tomColor = activeStage === 'ripe' ? 0xef4444 : 0x84cc15;
      const tomMat = new THREE.MeshStandardMaterial({ color: tomColor, roughness: 0.22 });
      for (let t = 0; t < 5; t++) {
        const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), tomMat);
        fruit.position.set(Math.cos(t * 1.4) * 0.18, 0.42 + t * 0.1, Math.sin(t * 1.4) * 0.18);
        fruit.castShadow = true;
        tomGrp.add(fruit);
      }
    }
    cropGroup.add(tomGrp);
    animatedItems.push({ mesh: tomGrp, baseZ: 0, phase: 0.4, amp: 0.028 });

    // 2. বেগুন (Eggplant) bush with glossy purple eggplants
    const eggGrp = new THREE.Group();
    eggGrp.position.set(0.0, 0.04, -0.35);
    eggGrp.scale.setScalar(sScale);
    const eggStem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.032, 0.65, 6), stemMat);
    eggStem.position.y = 0.32;
    eggGrp.add(eggStem);
    for (let i = 0; i < 5; i++) {
      const lf = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), leafDark);
      lf.scale.set(1.4, 0.35, 1.0);
      lf.position.set(Math.cos(i * 1.3) * 0.19, 0.45 + (i % 2) * 0.14, Math.sin(i * 1.3) * 0.19);
      lf.castShadow = true;
      eggGrp.add(lf);
    }
    if (activeStage !== 'seedling') {
      const eggMat = new THREE.MeshStandardMaterial({ color: activeStage === 'ripe' ? 0x581c87 : 0x9333ea, roughness: 0.18 });
      for (let e = 0; e < 3; e++) {
        const eg = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), eggMat);
        eg.scale.set(0.85, 1.75, 0.85);
        eg.position.set(Math.cos(e * 2.1) * 0.18, 0.34, Math.sin(e * 2.1) * 0.18);
        eg.castShadow = true;
        eggGrp.add(eg);
      }
    }
    cropGroup.add(eggGrp);
    animatedItems.push({ mesh: eggGrp, baseZ: 0, phase: 1.2, amp: 0.025 });

    // 3. মরিচ (Chili) plant with red & green chilies
    const chGrp = new THREE.Group();
    chGrp.position.set(0.98, 0.04, -0.28);
    chGrp.scale.setScalar(sScale);
    const chStem = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.025, 0.6, 6), stemMat);
    chStem.position.y = 0.3;
    chGrp.add(chStem);
    for (let i = 0; i < 5; i++) {
      const lf = new THREE.Mesh(new THREE.DodecahedronGeometry(0.12, 0), leafBright);
      lf.scale.set(1.1, 0.55, 1.1);
      lf.position.set(Math.cos(i * 1.2) * 0.14, 0.38 + (i % 2) * 0.12, Math.sin(i * 1.2) * 0.14);
      chGrp.add(lf);
    }
    if (activeStage !== 'seedling') {
      for (let ch = 0; ch < 6; ch++) {
        const isRed = activeStage === 'ripe' && ch % 2 === 0;
        const pod = new THREE.Mesh(
          new THREE.ConeGeometry(0.022, 0.13, 6),
          new THREE.MeshStandardMaterial({ color: isRed ? 0xdc2626 : 0x16a34a, roughness: 0.25 })
        );
        pod.rotation.x = Math.PI;
        pod.position.set(Math.cos(ch * 1.1) * 0.16, 0.33 + (ch % 2) * 0.08, Math.sin(ch * 1.1) * 0.16);
        chGrp.add(pod);
      }
    }
    cropGroup.add(chGrp);
    animatedItems.push({ mesh: chGrp, baseZ: 0, phase: 2.0, amp: 0.03 });

    // 4. বাঁধাকপি (Cabbage) layered rosette heads (front left)
    [-0.65, -0.15].forEach((cx, ci) => {
      const cab = new THREE.Group();
      cab.position.set(cx, 0.12, 0.45);
      cab.scale.setScalar(sScale);
      const head = new THREE.Mesh(
        new THREE.SphereGeometry(0.17, 14, 12),
        new THREE.MeshStandardMaterial({ color: 0x4ade80, roughness: 0.48 })
      );
      head.scale.set(1.15, 0.85, 1.15);
      head.castShadow = true;
      cab.add(head);
      for (let ol = 0; ol < 5; ol++) {
        const outer = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), leafDark);
        outer.scale.set(1.2, 0.3, 0.85);
        outer.position.set(Math.cos((ol / 5) * Math.PI * 2) * 0.19, -0.02, Math.sin((ol / 5) * Math.PI * 2) * 0.19);
        outer.rotation.y = (ol / 5) * Math.PI * 2;
        cab.add(outer);
      }
      cropGroup.add(cab);
    });

    // 5. ফুলকপি (Cauliflower) cream-white floret heads (front right)
    [0.45, 0.98].forEach((fx, fi) => {
      const cauli = new THREE.Group();
      cauli.position.set(fx, 0.12, 0.45);
      cauli.scale.setScalar(sScale);
      const curdMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.72 });
      if (activeStage !== 'seedling') {
        for (let fl = 0; fl < 7; fl++) {
          const flAng = (fl / 7) * Math.PI * 2;
          const r = fl === 0 ? 0 : 0.08;
          const floret = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), curdMat);
          floret.position.set(Math.cos(flAng) * r, fl === 0 ? 0.06 : 0.02, Math.sin(flAng) * r);
          floret.castShadow = true;
          cauli.add(floret);
        }
      }
      for (let ol = 0; ol < 6; ol++) {
        const outer = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.6 }));
        outer.scale.set(1.3, 0.3, 0.8);
        outer.position.set(Math.cos((ol / 6) * Math.PI * 2) * 0.2, -0.01, Math.sin((ol / 6) * Math.PI * 2) * 0.2);
        outer.rotation.y = (ol / 6) * Math.PI * 2;
        cauli.add(outer);
      }
      cropGroup.add(cauli);
    });
  }

  function rebuildCrop() {
    clearGroup(cropGroup);
    if (activeKey === 'wheat') buildWheatPlot();
    else if (activeKey === 'corn') buildCornPlot();
    else if (activeKey === 'potato') buildPotatoPlot();
    else if (activeKey === 'vegetable') buildVegetablePlot();
    else buildRicePlot();
    updateBadge();
  }

  rebuildCrop();

  setExplorerCrop3D = (key) => {
    activeKey = key || 'rice';
    rebuildCrop();
  };
  setExplorerStage3D = (stage) => {
    activeStage = stage || 'ripe';
    rebuildCrop();
  };
  switchGuideCrop3D = setExplorerCrop3D;

  registerMiniCleanup(scene, renderer, controls);
  extraMiniCleanup = () => {
    setExplorerCrop3D = null;
    setExplorerStage3D = null;
    switchGuideCrop3D = null;
  };

  function animate() {
    miniAnimId = requestAnimationFrame(animate);
    const t = performance.now() * 0.0015;

    // Gentle wind wave across plants
    for (let i = 0; i < animatedItems.length; i++) {
      const it = animatedItems[i];
      it.mesh.rotation.z = it.baseZ + Math.sin(t * 1.9 + it.phase) * it.amp;
      it.mesh.rotation.x = Math.cos(t * 1.4 + it.phase) * (it.amp * 0.55);
    }

    // Flooded paddy water shimmer
    if (paddyWater.visible) {
      paddyWater.position.y = 0.032 + Math.sin(t * 2.2) * 0.004;
    }

    // Drifting sky clouds
    for (let c = 0; c < clouds.length; c++) {
      clouds[c].mesh.position.x += clouds[c].speed * 0.012;
      if (clouds[c].mesh.position.x > 14) clouds[c].mesh.position.x = -14;
    }

    // Floating golden pollen motes
    const pArr = pollenPoints.geometry.attributes.position.array;
    for (let i = 0; i < pollenCount; i++) {
      pArr[i * 3 + 1] += Math.sin(t * 1.3 + i) * 0.0025;
      pArr[i * 3] += Math.cos(t * 0.8 + i) * 0.002;
    }
    pollenPoints.geometry.attributes.position.needsUpdate = true;
    pollenPoints.visible = activeStage === 'ripe';

    if (controls) controls.update();
    renderer.render(scene, camera);
  }
  animate();
}

async function loadCropGuideView(guideKey) {
  if (setExplorerCrop3D) setExplorerCrop3D(guideKey);
  else if (switchGuideCrop3D) switchGuideCrop3D(guideKey);
  const el = document.getElementById('cropGuideDisplay');
  try {
    const res = await callBackend('get_crop_guide', '/api/crop-guide', [guideKey], { guide_key: guideKey });
    const steps = res.steps || {};
    const rows = Object.entries(steps).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${v}</td></tr>`).join('') || '<tr><td colspan="2">তথ্য পাওয়া যায়নি</td></tr>';
    if (el) {
      el.innerHTML = `
        <div style="font-weight:700;color:#4ade80;margin-bottom:8px;">${res.title || 'চাষ পদ্ধতি'}</div>
        <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>ধাপ / বিষয়</th><th>বিস্তারিত নির্দেশনা</th></tr></thead><tbody>${rows}</tbody></table></div>
      `;
    }
  } catch (err) {
    if (el) {
      el.innerHTML = `<p style="color:#fbbf24;">⚠️ তথ্য লোড করা যায়নি (${err.message})। অনুগ্রহ করে সার্ভারটি রিস্টার্ট করুন।</p>`;
    }
  }
}

async function saveCropReminder() {
  const d = document.getElementById('remDate')?.value || 'আজ';
  const t = document.getElementById('remTime')?.value || '08:00';
  const m = document.getElementById('remMsg')?.value.trim() || 'স্মার্ট ফার্মিং টাস্ক রিমাইন্ডার!';
  const el = document.getElementById('remStatus');
  try {
    await callBackend('add_reminder', '/api/reminders', [m, d, t], { title: m, date: d, time: t });
    if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
    if (el) el.textContent = `✅ SQLite ডেটাবেসে সংরক্ষিত হয়েছে: ${d} (${t}) — "${m}"`;
  } catch (_) {
    if (el) el.textContent = `✅ রিমাইন্ডার সেট হয়েছে: ${d} (${t}) — "${m}"`;
  }
}

// --- Feature 1: Production Tracking ---
async function loadProductionFeature() {
  const data = await callBackend('get_production', '/api/production');
  renderProductionModal(data);
}

function renderProductionModal(data, startWithRain = false) {
  const records = data.records || [];
  const totalYield = records.reduce((s, r) => s + (r.yield_kg || 0), 0);
  const totalMaund = (totalYield / 40).toFixed(1);
  const totalArea = records.reduce((s, r) => s + (r.field_area || 0), 0);
  const avgAcre = totalArea > 0 ? (totalYield / (totalArea / 100)).toFixed(1) : '0';
  const rows = records.map(r => {
    const maund = r.yield_maund !== undefined ? r.yield_maund : ((r.yield_kg || 0) / 40).toFixed(2);
    return `
    <tr>
      <td><b>${r.crop}</b></td>
      <td>${r.field_area} শতক (${((r.field_area || 0) / 33).toFixed(2)} বিঘা)</td>
      <td>${r.yield_kg} কেজি (${maund} মণ)</td>
      <td>${Number(r.yield_per_acre || 0).toFixed(1)} কেজি/একর</td>
      <td>${(r.date || '').split(' ')[0]}</td>
      <td><button class="btn-3d red" style="padding:4px 8px;font-size:0.75rem;" onclick="deleteProductionRow(${r.id})">✕</button></td>
    </tr>
  `;}).join('') || '<tr><td colspan="6">কোনো রেকর্ড পাওয়া যায়নি</td></tr>';

  openModal('🌱 উৎপাদন ট্র্যাকিং (কেজি ও মণ হিসাব)', `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;gap:10px;flex-wrap:wrap;">
      <span id="paddyStageBadge" style="font-size:0.9rem;font-weight:600;color:#86efac;background:rgba(34,197,94,0.16);padding:6px 14px;border-radius:999px;border:1px solid rgba(74,222,128,0.35);">🌱 ধাপ ১: কচি চারা গজাচ্ছে...</span>
      <button class="btn-3d" style="padding:8px 16px;font-size:0.86rem;background:linear-gradient(135deg,#0ea5e9,#0284c7);box-shadow:0 4px 0 #0369a1;" onclick="if(triggerPaddyWatering) triggerPaddyWatering()">💧 পানি দিন / Replay Growth</button>
    </div>
    <canvas id="prod-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-stats">
      <div class="stat-box-3d"><div class="val">${records.length} টি</div><div class="lbl">গড় ফলন ${avgAcre} কেজি/একর</div></div>
      <div class="stat-box-3d"><div class="val">${totalArea} শতক</div><div class="lbl">${(totalArea / 33).toFixed(2)} বিঘা মোট জমি</div></div>
      <div class="stat-box-3d"><div class="val">${totalYield} কেজি</div><div class="lbl">${totalMaund} মণ মোট ফলন</div></div>
    </div>
    <div class="feat-form">
      <input id="prodCrop" class="feat-input" placeholder="ফসলের নাম (যেমন: ধান)" />
      <input id="prodArea" class="feat-input" type="number" placeholder="জমি (শতক)" />
      <input id="prodYield" class="feat-input" type="number" placeholder="ফলন (কেজি)" />
      <button class="btn-3d" onclick="saveProduction()">+ রেকর্ড যোগ করুন</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>ফসল</th><th>জমি</th><th>ফলন (কেজি/মণ)</th><th>প্রতি একর</th><th>তারিখ</th><th>মুছুন</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DProductionChart('prod-3d-canvas', records, startWithRain);
}

async function deleteProductionRow(id) {
  const resp = await fetch(`/api/production/${id}`, { method: 'DELETE' });
  const data = await resp.json();
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
  renderProductionModal(data);
}

async function saveProduction() {
  const crop = document.getElementById('prodCrop').value.trim();
  const area = parseFloat(document.getElementById('prodArea').value);
  const yld = parseFloat(document.getElementById('prodYield').value);
  if (!crop || isNaN(area) || isNaN(yld)) return alert('সব তথ্য সঠিকভাবে দিন');
  const data = await callBackend('add_production', '/api/production', [crop, area, yld, ''], { crop, field_area: area, yield_kg: yld, notes: '' });
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
  renderProductionModal(data, true);
}

// --- Feature 2: Farmer Profile ---
async function loadFarmerProfileFeature() {
  const data = await callBackend('get_farmers', '/api/farmers');
  renderFarmerModal(data);
}

function renderFarmerModal(data, triggerPulse = false) {
  const farmers = data.farmers || [];
  const latestName = farmers.length ? farmers[farmers.length - 1].name : 'কৃষক';
  const rows = farmers.map(f => `
    <tr><td><b>${f.name}</b></td><td>${f.phone}</td><td>${f.division}, ${f.district}</td><td>${f.land_area} শতাংশ</td></tr>
  `).join('') || '<tr><td colspan="4">কোনো কৃষক নিবন্ধিত নেই</td></tr>';

  openModal('👨‍🌾 কৃষক প্রোফাইল', `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
      <button class="btn-3d" style="padding:7px 14px;font-size:0.85rem;" onclick="if(triggerFarmerGreeting) triggerFarmerGreeting(false)">👋 কৃষককে সালাম দিন</button>
      <button class="btn-3d orange" style="padding:7px 14px;font-size:0.85rem;" onclick="farmerSoundEnabled=!farmerSoundEnabled; this.textContent=farmerSoundEnabled ? '🔊 সাউন্ড চালু' : '🔇 সাউন্ড বন্ধ'; if(farmerSoundEnabled) playGentleWelcomeChime();">${farmerSoundEnabled ? '🔊 সাউন্ড চালু' : '🔇 সাউন্ড বন্ধ'}</button>
    </div>
    <canvas id="farmer-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-stats">
      <div class="stat-box-3d"><div class="val">${data.total_farmers || 0}</div><div class="lbl">মোট কৃষক</div></div>
      <div class="stat-box-3d"><div class="val">${data.total_land || 0} শতাংশ</div><div class="lbl">মোট জমি</div></div>
    </div>
    <div class="feat-form">
      <input id="fName" class="feat-input" placeholder="নাম" />
      <input id="fPhone" class="feat-input" placeholder="ফোন নম্বর" />
      <input id="fDiv" class="feat-input" placeholder="বিভাগ" />
      <input id="fDist" class="feat-input" placeholder="জেলা" />
      <input id="fLand" class="feat-input" type="number" placeholder="জমি (শতাংশ)" />
      <button class="btn-3d" onclick="saveFarmer()">+ প্রোফাইল সেভ</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>নাম</th><th>ফোন</th><th>এলাকা</th><th>জমি</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DFarmsteadDiorama('farmer-3d-canvas', latestName, triggerPulse);
}

async function saveFarmer() {
  const name = document.getElementById('fName').value.trim();
  const phone = document.getElementById('fPhone').value.trim();
  const division = document.getElementById('fDiv').value.trim() || 'ঢাকা';
  const district = document.getElementById('fDist').value.trim() || 'ঢাকা';
  const land_area = parseFloat(document.getElementById('fLand').value) || 0;
  if (!name || !phone) return alert('নাম ও ফোন নম্বর দিন');
  const data = await callBackend('add_farmer', '/api/farmers', [name, phone, division, district, land_area, 1], { name, phone, division, district, land_area, experience: 1 });
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
  renderFarmerModal(data, true);
}

// --- Feature 3: Land Mapping ---
async function loadLandMappingFeature() {
  const data = await callBackend('get_land_plots', '/api/land-plots');
  renderLandModal(data);
}

function renderLandModal(data) {
  const plots = data.plots || [];
  const summary = data.summary || { total_plots: 0, total_area: 0 };
  const totalDec = summary.total_area || 0;
  const totalBigha = summary.total_bigha !== undefined ? summary.total_bigha : (totalDec / 33).toFixed(2);
  const totalAcre = summary.total_acre !== undefined ? summary.total_acre : (totalDec / 100).toFixed(2);
  const rows = plots.map(p => `
    <tr>
      <td><b>${p.name}</b></td>
      <td>${p.area} শতক (${((p.area || 0) / 33).toFixed(2)} বিঘা)</td>
      <td>${p.location}</td>
      <td>${p.soil_type}</td>
      <td>${p.current_crop}</td>
      <td><button class="btn-3d red" style="padding:4px 8px;font-size:0.75rem;" onclick="deleteLandRow(${p.id})">✕</button></td>
    </tr>
  `).join('') || '<tr><td colspan="6">কোনো প্লট যোগ করা হয়নি</td></tr>';

  openModal('🗺️ জমির ম্যাপিং ও এলাকা হিসাব', `
    <canvas id="land-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-stats">
      <div class="stat-box-3d"><div class="val">${summary.total_plots}</div><div class="lbl">মোট প্লট</div></div>
      <div class="stat-box-3d"><div class="val">${totalDec} শতক</div><div class="lbl">${totalBigha} বিঘা • ${totalAcre} একর</div></div>
    </div>
    <div class="feat-form">
      <input id="lName" class="feat-input" placeholder="প্লটের নাম" />
      <input id="lArea" class="feat-input" type="number" placeholder="এলাকা (শতক)" />
      <input id="lLoc" class="feat-input" placeholder="অবস্থান" />
      <input id="lSoil" class="feat-input" placeholder="মাটির ধরন" />
      <input id="lCrop" class="feat-input" placeholder="বর্তমান ফসল" />
      <button class="btn-3d" onclick="saveLandPlot()">+ প্লট যোগ করুন</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>প্লট</th><th>এলাকা</th><th>অবস্থান</th><th>মাটি</th><th>ফসল</th><th>মুছুন</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DLandMap('land-3d-canvas', plots);
}

async function deleteLandRow(id) {
  const resp = await fetch(`/api/land-plots/${id}`, { method: 'DELETE' });
  const data = await resp.json();
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
  renderLandModal(data);
}

async function saveLandPlot() {
  const name = document.getElementById('lName').value.trim();
  const area = parseFloat(document.getElementById('lArea').value);
  const location = document.getElementById('lLoc').value.trim() || 'বাংলাদেশ';
  const soil_type = document.getElementById('lSoil').value.trim() || 'দোআঁশ';
  const current_crop = document.getElementById('lCrop').value.trim() || 'ধান';
  if (!name || isNaN(area)) return alert('প্লটের নাম ও এলাকা দিন');
  const data = await callBackend('add_land_plot', '/api/land-plots', [name, area, location, soil_type, current_crop], { name, area, location, soil_type, current_crop });
  if (typeof window.refreshDashboardSummary === 'function') window.refreshDashboardSummary();
  renderLandModal(data);
}

// --- Feature 4: Fertilizer Calculator ---
function getSelectedLandInBigha() {
  const area = parseFloat(document.getElementById('fertArea')?.value) || 33;
  const unit = document.getElementById('fertUnit')?.value || 'decimal';
  if (unit === 'bigha') return area;
  if (unit === 'acre') return (area * 100) / 33;
  if (unit === 'katha') return (area * 1.65) / 33;
  if (unit === 'hectare') return (area * 247.105) / 33;
  return area / 33; // decimal (শতক)
}

function updateFertilizerCardUI(selectedKey = 'urea') {
  const spec = FERTILIZER_SPECS[selectedKey] || FERTILIZER_SPECS.urea;
  const bighaCount = getSelectedLandInBigha();
  const neededKg = (spec.bighaStd * bighaCount).toFixed(1);
  const el = document.getElementById('fertBighaCard');
  if (!el) return;
  el.innerHTML = `
    <div style="background:rgba(16,185,129,0.12);border:1px solid rgba(74,222,128,0.35);border-radius:14px;padding:14px;margin-bottom:14px;">
      <div style="font-size:1.05rem;font-weight:700;color:#4ade80;margin-bottom:8px;">🌾 ${spec.title} (${spec.sub}) — সারের হিসাব ও প্রভাব</div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px;margin-bottom:10px;">
        <div style="background:rgba(15,23,42,0.7);padding:10px;border-radius:10px;">
          <div style="font-size:0.8rem;color:#94a3b8;">১ বিঘা (৩৩ শতক) জমির আদর্শ মাত্রা:</div>
          <div style="font-size:1.15rem;font-weight:700;color:#fde047;">${spec.bighaMin}–${spec.bighaMax} কেজি / বিঘা</div>
        </div>
        <div style="background:rgba(15,23,42,0.7);padding:10px;border-radius:10px;">
          <div style="font-size:0.8rem;color:#94a3b8;">আপনার নির্বাচিত জমির জন্য (${bighaCount.toFixed(2)} বিঘা):</div>
          <div style="font-size:1.15rem;font-weight:700;color:#38bdf8;">প্রায় ${neededKg} কেজি প্রয়োজন</div>
        </div>
      </div>
      <div style="font-size:0.92rem;color:#e2e8f0;"><b>🌱 ফসলে প্রভাব:</b> ${spec.effect}</div>
    </div>
  `;
}

function loadFertilizerFeature() {
  const defaultSoil = document.getElementById('soil')?.value || 'দোআঁশ';
  openModal('🧪 স্মার্ট সার, খরচ ও কিস্তি ক্যালকুলেটর', `
    <div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
      <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#2563eb,#1d4ed8);" onclick="if(applyFertilizerType) applyFertilizerType('urea')">🔵 ইউরিয়া</button>
      <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#16a34a,#15803d);" onclick="if(applyFertilizerType) applyFertilizerType('tsp')">🟢 টিএসপি</button>
      <button class="btn-3d red" style="padding:6px 12px;font-size:0.82rem;" onclick="if(applyFertilizerType) applyFertilizerType('mop')">🔴 এমওপি (পটাশ)</button>
      <button class="btn-3d orange" style="padding:6px 12px;font-size:0.82rem;" onclick="if(applyFertilizerType) applyFertilizerType('gypsum')">🟡 জিপসাম</button>
      <button class="btn-3d" style="padding:6px 12px;font-size:0.82rem;background:linear-gradient(135deg,#92400e,#78350f);" onclick="if(applyFertilizerType) applyFertilizerType('organic')">🟤 জৈব সার</button>
    </div>
    <canvas id="fert-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-form">
      <select id="fertCrop" class="feat-select">
        <option value="ধান">ধান</option>
        <option value="গম">গম</option>
        <option value="ভুট্টা">ভুট্টা</option>
        <option value="আলু">আলু</option>
        <option value="সরিষা">সরিষা</option>
        <option value="পেঁয়াজ">পেঁয়াজ</option>
        <option value="টমেটো">টমেটো</option>
        <option value="সবজি">সবজি</option>
      </select>
      <select id="fertSoil" class="feat-select">
        <option value="দোআঁশ" ${defaultSoil==='দোআঁশ'?'selected':''}>দোআঁশ মাটি</option>
        <option value="বেলে দোআঁশ" ${defaultSoil==='বেলে দোআঁশ'?'selected':''}>বেলে দোআঁশ</option>
        <option value="বেলে" ${defaultSoil==='বেলে'?'selected':''}>বেলে মাটি</option>
        <option value="এঁটেল" ${defaultSoil==='এঁটেল'?'selected':''}>এঁটেল মাটি</option>
        <option value="পলি" ${defaultSoil==='পলি'?'selected':''}>পলি মাটি</option>
      </select>
      <input id="fertArea" class="feat-input" type="number" placeholder="জমির পরিমাণ" value="33" step="0.5" />
      <select id="fertUnit" class="feat-select">
        <option value="decimal">শতক (৩৩ শতক = ১ বিঘা)</option>
        <option value="bigha">বিঘা</option>
        <option value="acre">একর (১০০ শতক)</option>
        <option value="katha">কাঠা (১.৬৫ শতক)</option>
        <option value="hectare">হেক্টর (২৪৭.১ শতক)</option>
      </select>
      <button class="btn-3d" onclick="calcFertilizerNow()">হিসাব করুন</button>
    </div>
    <div id="fertBighaCard"></div>
    <div id="fertResult"></div>
  `);
  render3DFertilizerScene('fert-3d-canvas');
  updateFertilizerCardUI('urea');
  calcFertilizerNow();
}

async function calcFertilizerNow() {
  const crop = document.getElementById('fertCrop').value;
  const soil_type = document.getElementById('fertSoil')?.value || 'দোআঁশ';
  const areaVal = parseFloat(document.getElementById('fertArea').value);
  const unit = document.getElementById('fertUnit').value;
  if (isNaN(areaVal) || areaVal <= 0) return alert('সঠিক জমির পরিমাণ দিন');

  const decimalArea = unit === 'bigha' ? areaVal * 33 : unit === 'acre' ? areaVal * 100 : unit === 'katha' ? areaVal * 1.65 : unit === 'hectare' ? areaVal * 247.105 : areaVal;
  const res = await callBackend('calculate_fertilizer', '/api/fertilizer', [crop, decimalArea, 'decimal', soil_type], { crop, area: decimalArea, unit: 'decimal', soil_type });
  const costs = res.cost_breakdown || {};
  const entries = Object.entries(res.breakdown || {});
  const rows = entries.map(([k, v]) => `<tr><td><b>${k}</b></td><td>${v} কেজি</td><td>৳${Math.round(costs[k] || 0).toLocaleString('bn-BD')}</td></tr>`).join('');
  const schedHtml = (res.application_schedule || []).map(s => `<div style="margin-bottom:4px;">✅ <b>${s.stage}:</b> ${s.detail}</div>`).join('');
  const remTitle = `${res.crop} ফসলে ২য় কিস্তি ইউরিয়া (${res.area_bigha || ''} বিঘা)`;

  document.getElementById('fertResult').innerHTML = `
    <div class="feat-stats" style="margin-bottom:10px;">
      <div class="stat-box-3d"><div class="val">${res.area_decimal} শতক</div><div class="lbl">${res.area_bigha} বিঘা • ${res.area_hectare} হেক্টর</div></div>
      <div class="stat-box-3d"><div class="val">৳${Math.round(res.total_cost_bdt || 0).toLocaleString('bn-BD')}</div><div class="lbl">সরকারি ভর্তুকি আনুমানিক খরচ (${res.soil_type || soil_type})</div></div>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>সারের নাম</th><th>প্রয়োজনীয় পরিমাণ</th><th>আনুমানিক দাম (৳)</th></tr></thead><tbody>${rows}</tbody></table></div>
    <div style="margin-top:12px;background:rgba(15,23,42,0.65);border:1px solid rgba(56,189,248,0.3);border-radius:12px;padding:12px;font-size:0.88rem;line-height:1.65;">
      <div style="font-weight:700;color:#38bdf8;margin-bottom:6px;">📅 ৩ ধাপে সার প্রয়োগ রুটিন:</div>
      ${schedHtml}
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">
        <button class="ctrl-pill active" onclick="if(window.addCalendarReminder) addCalendarReminder('${remTitle}')">⏰ ইউরিয়া কিস্তি রিমাইন্ডারে সেভ</button>
        <button class="ctrl-pill" onclick="if(window.speakBangla) speakBangla('${res.crop} ফসলের ${res.area_bigha} বিঘা জমির সারের মোট খরচ প্রায় ${Math.round(res.total_cost_bdt || 0)} টাকা।')">🔊 হিসাব শুনুন</button>
      </div>
    </div>
  `;
  if (applyFertilizerType) {
    applyFertilizerType('urea');
  }
}

// --- Feature 5: Machinery Rental ---
async function loadMachineryFeature() {
  const data = await callBackend('get_machinery', '/api/machinery');
  renderMachineryModal(data);
}

function updateMachineryQuotePreview() {
  const m = document.getElementById('mMachine')?.value;
  const d = Math.max(1, parseInt(document.getElementById('mDays')?.value, 10) || 1);
  const spec = (window._machineryCatalog || {})[m];
  const el = document.getElementById('machQuoteBox');
  if (!spec || !el) return;
  const weeks = Math.floor(d / 7);
  const rem = d % 7;
  const reg = spec.daily_rate * d;
  const total = weeks * (spec.weekly_rate || spec.daily_rate * 7) + rem * spec.daily_rate;
  const saved = Math.max(0, reg - total);
  el.innerHTML = `💡 আনুমানিক ভাড়া: <b>৳${total.toLocaleString('bn-BD')}</b> (${d} দিন • ক্ষমতা: ${spec.capacity})${saved > 0 ? ` <span style="color:#4ade80;font-weight:700;">— সাপ্তাহিক ডিসকাউন্টে সাশ্রয় ৳${saved.toLocaleString('bn-BD')}!</span>` : ' — ৭ দিন বা তার বেশি নিলে সাপ্তাহিক ছাড় পাবেন'}`;
}

function renderMachineryModal(data, selectedMachine = null, triggerSuccess = false) {
  const machines = data.machines || {};
  window._machineryCatalog = machines;
  const rentals = data.rentals || [];
  const machineKeys = Object.keys(machines);
  const activeMachine = selectedMachine || machineKeys[0] || 'ট্রাক্টর';
  const opts = machineKeys.map(m => `<option value="${m}" ${m === activeMachine ? 'selected' : ''}>${m} (৳${machines[m].daily_rate}/দিন • সপ্তাহ ৳${machines[m].weekly_rate || '-'})</option>`).join('');
  const rows = rentals.map(r => `<tr><td><b>${r.machine}</b></td><td>${r.renter}</td><td>${r.days} দিন</td><td>৳${r.total_cost}${r.discount_saved ? ` <span style="color:#4ade80;font-size:0.76rem;">(সাশ্রয় ৳${r.discount_saved})</span>` : ''}</td><td>${r.date}</td></tr>`).join('') || '<tr><td colspan="5">কোনো ভাড়া রেকর্ড নেই</td></tr>';

  openModal('🚜 যন্ত্রপাতি ভাড়া ও সাপ্তাহিক প্যাকেজ', `
    <canvas id="machinery-3d-canvas" class="mini-3d-stage"></canvas>
    <div id="machQuoteBox" style="font-size:0.86rem;color:#fde047;margin-bottom:8px;"></div>
    <div class="feat-form">
      <select id="mMachine" class="feat-select" onchange="updateMachineryQuotePreview();if(switchShowroomMachine) switchShowroomMachine(this.value)">${opts}</select>
      <input id="mDays" class="feat-input" type="number" min="1" placeholder="কত দিন" value="1" oninput="updateMachineryQuotePreview()" />
      <input id="mRenter" class="feat-input" placeholder="রেন্টারের নাম" />
      <input id="mContact" class="feat-input" placeholder="মোবাইল নম্বর" />
      <input id="mLoc" class="feat-input" placeholder="এলাকা" />
      <button class="btn-3d" onclick="saveMachineryRental()">+ ভাড়া বুক করুন</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>যন্ত্রপাতি</th><th>গ্রাহক</th><th>সময়</th><th>মোট খরচ</th><th>তারিখ</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  updateMachineryQuotePreview();
  render3DMachineryShowroom('machinery-3d-canvas', activeMachine, triggerSuccess);
}

async function saveMachineryRental() {
  const machine = document.getElementById('mMachine').value;
  const days = parseInt(document.getElementById('mDays').value) || 1;
  const renter = document.getElementById('mRenter').value.trim();
  const contact = document.getElementById('mContact').value.trim();
  const location = document.getElementById('mLoc').value.trim();
  if (!renter || !contact) return alert('নাম ও মোবাইল নম্বর দিন');
  const data = await callBackend('add_machinery_rental', '/api/machinery', [machine, days, renter, contact, location], { machine, days, renter, contact, location });
  renderMachineryModal(data, machine, true);
}

// --- Feature 6: Seeds & Equipment Directory ---
async function loadSeedsFeature(query = '') {
  const data = await callBackend('get_seeds_directory', '/api/seeds/search', [query, 'all'], { query, search_by: 'all' });
  const stores = data.stores || [];
  const firstSeed = stores.length && stores[0].products && stores[0].products.length ? stores[0].products[0] : 'ধানের বীজ';
  const rows = stores.map(s => {
    const seedLabel = (s.products && s.products[0]) ? s.products[0] : s.name;
    return `<tr style="cursor:pointer;" onclick="if(triggerSeedGermination) triggerSeedGermination('${seedLabel}')"><td><b>${s.name}</b></td><td>${s.type}</td><td>${(s.products || []).join(', ')}</td><td>${s.division}, ${s.location}</td><td>📞 ${s.phone}</td></tr>`;
  }).join('') || '<tr><td colspan="5">কোনো দোকান পাওয়া যায়নি</td></tr>';

  openModal('🌾 বীজ ও সরঞ্জাম ডিরেক্টরি', `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:8px;flex-wrap:wrap;">
      <span style="font-size:0.85rem;color:#86efac;">💡 যেকোনো দোকানে বা বীজে ক্লিক করে অঙ্কুরোদগম দেখুন</span>
      <button class="btn-3d" style="padding:7px 14px;font-size:0.85rem;" onclick="if(triggerSeedGermination) triggerSeedGermination()">🌱 অঙ্কুরোদগম রিপ্লে</button>
    </div>
    <canvas id="seed-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-form">
      <input id="seedSearchQ" class="feat-input" placeholder="বীজ বা দোকানের নাম..." value="${query}" />
      <button class="btn-3d" onclick="loadSeedsFeature(document.getElementById('seedSearchQ').value)">🔍 খুঁজুন</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>দোকান</th><th>ধরন</th><th>পণ্য</th><th>অবস্থান</th><th>ফোন</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DSeedBioDome('seed-3d-canvas', firstSeed);
}

// --- Feature 7: Loan Eligibility Checker ---
function loadLoanFeature() {
  openModal('💳 কৃষি ঋণ যোগ্যতা ও মাসিক কিস্তি (EMI) চেকার', `
    <canvas id="loan-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-form">
      <div class="field-box">
        <label for="loanAge">কৃষকের বয়স (১৮–৬৫ বছর)</label>
        <input id="loanAge" class="feat-input" type="number" placeholder="যেমন: 32" value="32" />
      </div>
      <div class="field-box">
        <label for="loanLand">নিজ/চাষের জমি (শতক • ১ বিঘা = ৩৩)</label>
        <input id="loanLand" class="feat-input" type="number" placeholder="যেমন: 66" value="66" />
      </div>
      <div class="field-box">
        <label for="loanExp">কৃষি অভিজ্ঞতা (বছর)</label>
        <input id="loanExp" class="feat-input" type="number" placeholder="যেমন: 5" value="5" />
      </div>
      <div class="field-box">
        <label for="loanPrev">আগের বকেয়া কৃষি ঋণ (টাকা)</label>
        <input id="loanPrev" class="feat-input" type="number" placeholder="না থাকলে 0" value="0" />
      </div>
      <div class="field-box">
        <label for="loanRate">ঋণের ধরন ও সুদের হার</label>
        <select id="loanRate" class="feat-select">
          <option value="4">৪% সুদ (বিশেষ কৃষি ঋণ — ডাল/মসলা/তেলবীজ)</option>
          <option value="8">৮% সুদ (সাধারণ শস্য ও কৃষি ঋণ)</option>
        </select>
      </div>
      <div class="field-box">
        <label for="loanTenure">পরিশোধের মেয়াদ (মাস)</label>
        <select id="loanTenure" class="feat-select">
          <option value="12">১২ মাস (১ বছর)</option>
          <option value="24">২৪ মাস (২ বছর)</option>
        </select>
      </div>
      <button class="btn-3d" onclick="checkLoanNow()">💳 যাচাই ও কিস্তি হিসাব</button>
    </div>
    <div id="loanResult"></div>
  `);
  render3DLoanGaugeScene('loan-3d-canvas');
  checkLoanNow();
}

async function checkLoanNow() {
  const age = parseInt(document.getElementById('loanAge').value) || 0;
  const land_area = parseFloat(document.getElementById('loanLand').value) || 0;
  const experience = parseInt(document.getElementById('loanExp').value) || 0;
  const previous_loans = parseFloat(document.getElementById('loanPrev').value) || 0;
  const interest_rate = parseFloat(document.getElementById('loanRate')?.value) || 4.0;
  const tenure_months = parseInt(document.getElementById('loanTenure')?.value) || 12;

  const res = await callBackend(
    'check_loan',
    '/api/loan-check',
    [age, land_area, experience, previous_loans, interest_rate, tenure_months],
    { age, land_area, experience, previous_loans, interest_rate, tenure_months }
  );
  const emi = res.emi_selected || {};
  const badge = res.is_eligible
    ? `<div class="feat-stats">
         <div class="stat-box-3d"><div class="val">✅ ৳${Math.round(res.max_loan).toLocaleString('bn-BD')}</div><div class="lbl">নিট প্রাপ্য ঋণ (মোট সীমা ৳${Math.round(res.gross_max_loan || res.max_loan).toLocaleString('bn-BD')})</div></div>
         <div class="stat-box-3d"><div class="val">৳${Math.round(emi.monthly_emi || 0).toLocaleString('bn-BD')} / মাস</div><div class="lbl">${interest_rate}% সুদে ${tenure_months} মাসের কিস্তি (মোট সুদ ৳${Math.round(emi.total_interest || 0).toLocaleString('bn-BD')})</div></div>
       </div>`
    : `<div class="stat-box-3d" style="border-color:#ef4444;"><div class="val" style="color:#ef4444;">❌ অযোগ্য</div><div class="lbl">নিচের শর্তাবলী দেখুন</div></div>`;
  const reasons = (res.reasons || []).map(r => `<li>${r}</li>`).join('');
  document.getElementById('loanResult').innerHTML = `${badge}<ul style="padding-left:18px;margin-top:10px;line-height:1.7;">${reasons}</ul>`;

  if (triggerLoanScoreAnim) {
    const score = res.is_eligible ? Math.min(1, 0.72 + (res.max_loan / 120000) * 0.28) : 0.22;
    triggerLoanScoreAnim(score, res.is_eligible, res.max_loan || 0);
  }
}

// --- Feature 8: Crop Rotation Planner ---
async function loadRotationFeature() {
  const data = await callBackend('get_rotations', '/api/rotations');
  renderRotationModal(data);
}

window._rotTemplates = {};
window._rotBenefits = {};
function onRotationPlanSelectChange(planKey) {
  const crops = window._rotTemplates[planKey];
  const ben = window._rotBenefits[planKey] || '';
  const bEl = document.getElementById('rotBenefitTip');
  if (bEl) bEl.textContent = ben ? `🌱 মাটির উপকারিতা: ${ben}` : '';
  if (crops && updateRotationPlanLabels) {
    updateRotationPlanLabels(crops);
  } else if (rotateToSeason) {
    rotateToSeason(1);
  }
}

function renderRotationModal(data) {
  const templates = (data.templates && Object.keys(data.templates).length) ? data.templates : (window._rotTemplates || {});
  window._rotTemplates = templates;
  window._rotBenefits = (data.benefits && Object.keys(data.benefits).length) ? data.benefits : (window._rotBenefits || {});
  const plans = data.plans || [];
  const keys = Object.keys(templates);
  const selectedKey = (data.selected_plan && templates[data.selected_plan]) ? data.selected_plan : (keys[0] || '');
  const initialSeasons = selectedKey ? templates[selectedKey] : ['ধান', 'সরিষা/ডাল', 'সবজি'];
  const firstBen = selectedKey ? (window._rotBenefits[selectedKey] || '') : '';
  const opts = keys.map(k => `<option value="${k}" ${k === selectedKey ? 'selected' : ''}>${k} (${templates[k].join(' → ')})</option>`).join('');
  const curYr = new Date().getFullYear();
  const rows = plans.map(p => {
    const rot = p.rotation || [];
    const idx = rot.length ? (((curYr - (Number(p.start_year) || curYr)) % rot.length) + rot.length) % rot.length : 0;
    const activeCrop = rot[idx] || '-';
    return `
      <tr>
        <td><b>${p.field}</b></td>
        <td>${rot.join(' → ')}</td>
        <td>${p.start_year} <span style="color:#4ade80;font-size:0.78rem;">(${curYr}: ${activeCrop})</span></td>
        <td><button class="btn-3d red" style="padding:4px 8px;font-size:0.75rem;" onclick="deleteRotationRow(${p.id})">✕</button></td>
      </tr>
    `;
  }).join('') || '<tr><td colspan="4">কোনো পরিকল্পনা সেভ করা নেই</td></tr>';

  openModal('🔄 ফসল রোটেশন পরিকল্পনা ও AI শস্য-বিন্যাস', `
    <div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px;flex-wrap:wrap;">
      <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;" onclick="if(rotateToSeason) rotateToSeason(0)">🌾 মৌসুম ১ (${initialSeasons[0] || 'ধান'})</button>
      <button class="btn-3d orange" style="padding:7px 14px;font-size:0.84rem;" onclick="if(rotateToSeason) rotateToSeason(1)">🌼 মৌসুম ২ (${initialSeasons[1] || 'ডাল/আলু'})</button>
      <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#10b981,#059669);" onclick="if(rotateToSeason) rotateToSeason(2)">🥬 মৌসুম ৩ (${initialSeasons[2] || 'সবজি'})</button>
      <button class="btn-3d" style="padding:7px 14px;font-size:0.84rem;background:linear-gradient(135deg,#2563eb,#7c3aed);" onclick="askRotationAI()">🤖 AI ফসল-চক্র পরামর্শ</button>
    </div>
    <canvas id="rotation-3d-canvas" class="mini-3d-stage"></canvas>
    <div id="rotBenefitTip" style="font-size:0.86rem;color:#86efac;margin-bottom:8px;">${firstBen ? '🌱 মাটির উপকারিতা: ' + firstBen : ''}</div>
    <div id="rotAIAdviceBox" class="ai-insight-box" style="display:none;margin-bottom:10px;"></div>
    <div class="feat-form">
      <div class="field-box">
        <label for="rotField">জমির / প্লটের নাম</label>
        <input id="rotField" class="feat-input" placeholder="যেমন: উত্তর মাঠ (১ বিঘা)" />
      </div>
      <div class="field-box">
        <label for="rotPlan">ফসলের রোটেশন চক্র নির্বাচন</label>
        <select id="rotPlan" class="feat-select" onchange="onRotationPlanSelectChange(this.value)">${opts}</select>
      </div>
      <div class="field-box">
        <label for="rotYear">শুরুর বছর</label>
        <input id="rotYear" class="feat-input" type="number" placeholder="যেমন: 2026" value="2026" />
      </div>
      <button class="btn-3d" onclick="saveRotationPlan()">+ পরিকল্পনা যোগ করুন</button>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>জমি</th><th>৩-মৌসুমের ফসল চক্র</th><th>শুরু বছর ও চলতি ফসল</th><th>মুছুন</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DCropRotationWheel('rotation-3d-canvas', initialSeasons);
}

async function saveRotationPlan() {
  const field_name = document.getElementById('rotField')?.value.trim();
  const plan_name = document.getElementById('rotPlan')?.value || Object.keys(window._rotTemplates || {})[0] || 'ধান-আলু';
  const start_year = parseInt(document.getElementById('rotYear')?.value, 10) || 2026;
  if (!field_name) {
    alert('অনুগ্রহ করে জমির নাম লিখুন (যেমন: দক্ষিণ ক্ষেত)');
    document.getElementById('rotField')?.focus();
    return;
  }
  const data = await callBackend('add_rotation_plan', '/api/rotations', [field_name, plan_name, start_year], { field_name, plan_name, start_year });
  renderRotationModal(data);
}

async function deleteRotationRow(id) {
  const r = await fetch(`/api/rotations/${id}`, { method: 'DELETE' });
  const data = await r.json();
  renderRotationModal(data);
}

async function askRotationAI() {
  const box = document.getElementById('rotAIAdviceBox');
  if (!box) return;
  box.style.display = 'block';
  box.innerHTML = '🤖 AI কৃষিবিদ আপনার জমি ও মাটি অনুযায়ী সেরা ফসল রোটেশন চক্র তৈরি করছে...';
  const field_name = document.getElementById('rotField')?.value.trim() || '';
  const soil = document.getElementById('soil')?.value || 'দোআঁশ';
  const division = document.getElementById('division')?.value || 'ঢাকা';
  try {
    const r = await fetch('/api/rotations/ai-advice', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field_name, soil, division })
    });
    const res = await r.json();
    if (!res.success) {
      box.innerHTML = `<span style="color:#f87171;">⚠️ ${res.error}</span>`;
      return;
    }
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
        <b style="color:#4ade80;">✨ AI কৃষিবিদের ৩-মৌসুম রোটেশন পরামর্শ:</b>
        <button class="ctrl-pill active" onclick="if(window.speakBangla) speakBangla(document.getElementById('rotAIText').innerText)">🔊 শুনুন</button>
      </div>
      <div id="rotAIText" style="white-space:pre-wrap;line-height:1.7;">${res.analysis}</div>
    `;
  } catch (e) {
    box.innerHTML = `<span style="color:#f87171;">❌ ত্রুটি: ${e.message}</span>`;
  }
}

// --- Feature 9: Video Library ---
async function loadVideoFeature(category = 'সব') {
  const data = await callBackend('get_videos', '/api/videos', [category], { category });
  const videos = data.videos || [];
  const firstVid = videos[0] ? videos[0].title : 'ধান চাষের সম্পূর্ণ পদ্ধতি';
  const cats = (data.categories || ['সব']).map(c => `<option value="${c}" ${c === category ? 'selected' : ''}>${c}</option>`).join('');
  const rows = videos.map(v => `
    <tr style="cursor:pointer;" onclick="if(triggerCinemaVideo) triggerCinemaVideo('${v.title}', '${v.duration}')">
      <td><b>${v.title}</b></td>
      <td>${v.category}</td>
      <td>${v.duration}</td>
      <td><a href="${v.url}" target="_blank" style="color:#4ade80;font-weight:600;">▶ দেখুন</a></td>
    </tr>
  `).join('') || '<tr><td colspan="4">কোনো ভিডিও নেই</td></tr>';

  openModal('🎬 ভিডিও টিউটোরিয়াল লাইব্রেরি', `
    <canvas id="video-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-form">
      <select id="vidCat" class="feat-select" onchange="loadVideoFeature(this.value)">${cats}</select>
    </div>
    <div class="feat-table-wrap"><table class="feat-table"><thead><tr><th>শিরোনাম</th><th>ক্যাটাগরি</th><th>সময়</th><th>লিঙ্ক</th></tr></thead><tbody>${rows}</tbody></table></div>
  `);

  render3DHolographicCinema('video-3d-canvas', firstVid);
}

// --- Feature 10: Report Export ---
function loadReportFeature() {
  const saved = window._lastProfitSummary || { cost: 28000, income: 50000 };
  openModal('📤 রিপোর্ট এক্সপোর্ট ও প্রিন্ট', `
    <canvas id="report-3d-canvas" class="mini-3d-stage"></canvas>
    <div class="feat-form">
      <div class="field-box">
        <label for="repType">রিপোর্টের ধরন নির্বাচন</label>
        <select id="repType" class="feat-select" onchange="if(updateReportDocHeader) updateReportDocHeader(this.options[this.selectedIndex].text)">
          <option value="farming">চাষাবাদ পরিকল্পনা রিপোর্ট</option>
          <option value="production">উৎপাদন রেকর্ড রিপোর্ট</option>
          <option value="financial">আর্থিক সারসংক্ষেপ রিপোর্ট</option>
        </select>
      </div>
      <div class="field-box">
        <label for="repCost">মোট উৎপাদন খরচ (টাকা)</label>
        <input id="repCost" class="feat-input" type="number" placeholder="যেমন: 28000" value="${Math.round(saved.cost || 28000)}" />
      </div>
      <div class="field-box">
        <label for="repRev">মোট বিক্রয় আয় (টাকা)</label>
        <input id="repRev" class="feat-input" type="number" placeholder="যেমন: 50000" value="${Math.round(saved.income || 50000)}" />
      </div>
      <button class="btn-3d" onclick="generateReportNow()">📄 রিপোর্ট তৈরি করুন</button>
    </div>
    <div id="repOutput"></div>
  `);
  render3DReportExportVault('report-3d-canvas', 'চাষাবাদ পরিকল্পনা রিপোর্ট');
}

async function generateReportNow() {
  if (triggerReportExportAnim) triggerReportExportAnim();
  const report_type = document.getElementById('repType').value;
  const params = {
    division: document.getElementById('division')?.value || 'ঢাকা',
    district: document.getElementById('district')?.value || 'ঢাকা',
    soil: document.getElementById('soil')?.value || 'দোআঁশ',
    season: document.getElementById('season')?.value || 'রবি',
    crop: document.getElementById('cropSearchInput')?.value.trim() || 'ধান',
    cost: parseFloat(document.getElementById('repCost')?.value) || 0,
    revenue: parseFloat(document.getElementById('repRev')?.value) || 0
  };
  const res = await callBackend('generate_report', '/api/report', [report_type, params], { report_type, params });
  const text = res.report || '';
  document.getElementById('repOutput').innerHTML = `
    <div class="report-preview" id="repText">${text}</div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px;">
      <button class="btn-3d" onclick="downloadReportText()">⬇️ .txt ফাইল ডাউনলোড</button>
      <button class="btn-3d orange" onclick="window.print()">🖨️ প্রিন্ট / PDF সেভ</button>
    </div>
  `;
}

function downloadReportText() {
  if (triggerReportExportAnim) triggerReportExportAnim();
  const text = document.getElementById('repText').textContent;
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'smart_farming_report.txt';
  a.click();
}

function clearAll() {
  ['division', 'district', 'soil', 'season', 'cropSearchInput'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = '';
  });
  closeModal();
}
