// =========================================================================
// Smart Farming Bangladesh - Ultra-Realistic 3D Village & Crop Panorama
// Features: Articulated Animated Bangladeshi Farmers, Detailed Chouchala Tin
// & Brick Rural Houses, Recognizable Multi-Blade Green/Golden Rice Paddies,
// Broad-Leaf Corn with Cobs & Tassels, Coconut/Mango/Banana Trees, GLSL Water,
// Multi-Part Tractor, Agro-Drone & Weather Station (Optimized for Intel HD 620)
// =========================================================================
(function (global) {
  function initHeroFarmScene() {
    const canvas = document.getElementById('hero-3d-canvas');
    const fallbackEl = document.getElementById('hero-2d-fallback');
    if (!canvas) return;

    const perf = global.SmartFarmPerf;
    if (typeof THREE === 'undefined' || !perf.supportsWebGL()) {
      canvas.style.display = 'none';
      if (fallbackEl) fallbackEl.style.display = 'flex';
      return;
    }

    let profile = perf.getProfile();
    let width = canvas.clientWidth || window.innerWidth;
    let height = canvas.clientHeight || 500;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x214a34, 0.015);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 160);
    // Crisp close-to-mid framing so farmers, houses, rice & corn are immediately clear
    camera.position.set(8.2, 3.85, 10.6);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: profile.antialias,
      powerPreference: 'high-performance'
    });
    renderer.setSize(width, height, false);
    renderer.setPixelRatio(profile.pixelRatio);
    renderer.shadowMap.enabled = profile.shadows;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;
    if (THREE.ACESFilmicToneMapping !== undefined) {
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
    }

    let controls = null;
    if (typeof THREE.OrbitControls === 'function') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.055;
      controls.rotateSpeed = 0.72;
      controls.zoomSpeed = 0.85;
      controls.maxPolarAngle = Math.PI * 0.455;
      controls.minDistance = 4.8;
      controls.maxDistance = 22;
      controls.target.set(-0.35, 0.95, 1.0);
      controls.update();
    }

    // --- Rich Procedural PBR Textures ---
    function createMeadowTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#255c2e';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2200; i++) {
        const s = Math.random();
        g.fillStyle = s > 0.65 ? 'rgba(101,163,13,0.32)' : s > 0.3 ? 'rgba(21,128,61,0.36)' : 'rgba(15,48,22,0.38)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(10, 10);
      return tex;
    }

    function createFurrowedSoilTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#4e331f';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 12) {
        g.fillStyle = y % 24 === 0 ? 'rgba(30,17,8,0.48)' : 'rgba(122,84,50,0.25)';
        g.fillRect(0, y, 256, 6);
      }
      for (let i = 0; i < 800; i++) {
        g.fillStyle = 'rgba(0,0,0,0.2)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }

    function createCorrugatedRoofTexture(base = '#991b1b') {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = base;
      g.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 6) {
        g.fillStyle = 'rgba(255,255,255,0.22)';
        g.fillRect(x, 0, 2, 128);
        g.fillStyle = 'rgba(0,0,0,0.25)';
        g.fillRect(x + 3, 0, 2, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 3);
      return tex;
    }

    function createBrickTexture() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#b4532a';
      g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#d6cfc7';
      for (let y = 0; y < 128; y += 16) {
        g.fillRect(0, y, 128, 2);
        const off = (y / 16) % 2 === 0 ? 0 : 16;
        for (let x = off; x < 128; x += 32) {
          g.fillRect(x, y, 2, 16);
        }
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 2);
      return tex;
    }

    function createLungiTexture(c1 = '#1e3a8a', c2 = '#f8fafc') {
      const c = document.createElement('canvas');
      c.width = 64; c.height = 64;
      const g = c.getContext('2d');
      g.fillStyle = c1;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = c2;
      for (let i = 0; i < 64; i += 16) {
        g.fillRect(i, 0, 3, 64);
        g.fillRect(0, i, 64, 3);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function createSoftContactShadowTexture() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(2, 12, 6, 0.6)');
      grad.addColorStop(0.55, 'rgba(2, 12, 6, 0.24)');
      grad.addColorStop(1, 'rgba(2, 12, 6, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    const meadowTex = createMeadowTexture();
    const soilTex = createFurrowedSoilTexture();
    const roofTexRed = createCorrugatedRoofTexture('#991b1b');
    const roofTexSilver = createCorrugatedRoofTexture('#64748b');
    const brickTex = createBrickTexture();
    const bakedShadowMat = new THREE.MeshBasicMaterial({
      map: createSoftContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72
    });
    function addContactShadow(x, z, sx, sz) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), bakedShadowMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.032, z);
      scene.add(s);
      return s;
    }

    // --- Atmospheric Sunrise/Sun/Moon Sky Dome Shader ---
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x134e6f) },
      horizonColor: { value: new THREE.Color(0xfde68a) },
      sunGlowColor: { value: new THREE.Color(0xf97316) },
      sunDir: { value: new THREE.Vector3(0.62, 0.22, -0.74).normalize() },
      nightFactor: { value: 0.0 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(78, 32, 18),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: skyUniforms,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 horizonColor;
          uniform vec3 sunGlowColor;
          uniform vec3 sunDir;
          uniform float nightFactor;
          varying vec3 vPos;
          void main() {
            vec3 d = normalize(vPos);
            float h = clamp(d.y * 1.45, 0.0, 1.0);
            vec3 col = mix(horizonColor, topColor, pow(h, 0.58));
            float s = max(dot(d, sunDir), 0.0);
            col += sunGlowColor * pow(s, 8.0) * (0.5 * (1.0 - nightFactor * 0.8));
            col += vec3(1.0, 0.96, 0.82) * pow(s, 140.0) * (1.15 * (1.0 - nightFactor * 0.65));
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    scene.add(skyDome);

    // Night Stars
    const starCount = 190;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * Math.PI * 0.42;
      const r = 64;
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) + 7;
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.35, transparent: true, opacity: 0.0 })
    );
    scene.add(starPoints);

    // --- Natural Sunlight & Ambient Lighting ---
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x164026, 0.82);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffedd5, 1.5);
    sunLight.position.set(16, 11, -18);
    sunLight.castShadow = profile.shadows;
    sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    scene.add(sunLight);

    const farmLampLight = new THREE.PointLight(0xfbbf24, 0.4, 14);
    farmLampLight.position.set(-5.4, 2.3, -2.0);
    scene.add(farmLampLight);

    const greenhouseGlow = new THREE.PointLight(0xfde68a, 0.3, 7);
    greenhouseGlow.position.set(0.2, 1.2, -3.5);
    scene.add(greenhouseGlow);

    // --- Interactive Pickable Objects ---
    const interactives = [];
    function tagInteractive(obj, meta) {
      obj.userData.interact = meta;
      interactives.push(obj);
    }

    // --- Sculpted Rural Bangladesh Terrain + Distant Village Treeline ---
    const groundGeo = new THREE.PlaneGeometry(72, 72, 34, 34);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i), gz = gPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      if (dist > 11.5) {
        const edge = Math.min(1, (dist - 11.5) / 14);
        gPos.setY(i, (Math.sin(gx * 0.2) * Math.cos(gz * 0.22) + 0.55) * edge * 1.45);
      }
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({
      map: meadowTex,
      bumpMap: meadowTex,
      bumpScale: 0.08,
      roughness: 0.9
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    // Horizon Village Treeline
    const horizonInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x143d22, roughness: 0.92 }),
      36
    );
    const hDummy = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 18.0 + (i % 3) * 2.1;
      hDummy.position.set(Math.cos(a) * r, 0.55 + (i % 2) * 0.3, Math.sin(a) * r);
      hDummy.scale.set(1.5 + (i % 2) * 0.6, 1.0 + (i % 3) * 0.35, 1.4);
      hDummy.updateMatrix();
      horizonInst.setMatrixAt(i, hDummy.matrix);
    }
    scene.add(horizonInst);

    // Village Footpath & Compacted Earth Road
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 2.0),
      new THREE.MeshStandardMaterial({ map: soilTex, color: 0x9c7853, roughness: 0.95 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.024, 2.35);
    road.receiveShadow = true;
    scene.add(road);

    const yardPath = new THREE.Mesh(
      new THREE.PlaneGeometry(1.3, 4.4),
      new THREE.MeshStandardMaterial({ map: soilTex, color: 0xa68460, roughness: 0.95 })
    );
    yardPath.rotation.x = -Math.PI / 2;
    yardPath.position.set(-4.2, 0.026, -0.35);
    scene.add(yardPath);

    // --- Realistic Animated GLSL Water Shader (Canal + Paddy Field) ---
    const waterUniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(0x0369a1) },
      uHighlightColor: { value: new THREE.Color(0xe0f2fe) },
      uFlowSpeed: { value: 1.0 }
    };
    const waterShaderMat = new THREE.ShaderMaterial({
      uniforms: waterUniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          vec3 p = position;
          p.z += sin(uv.x * 18.0 + uTime * 2.5) * 0.012;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uBaseColor;
        uniform vec3 uHighlightColor;
        uniform float uFlowSpeed;
        varying vec2 vUv;
        void main() {
          float wave1 = sin(vUv.x * 36.0 - uTime * 3.2 * uFlowSpeed + vUv.y * 8.0);
          float wave2 = cos(vUv.y * 28.0 + uTime * 2.1 * uFlowSpeed);
          float shimmer = smoothstep(0.55, 1.0, (wave1 + wave2) * 0.5 + 0.5);
          vec3 col = mix(uBaseColor, uHighlightColor, shimmer * 0.52);
          gl_FragColor = vec4(col, 0.84);
        }
      `
    });

    // Concrete Irrigation Channel + Solar Pump Station
    const channelBed = new THREE.Mesh(
      new THREE.BoxGeometry(18.8, 0.14, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 })
    );
    channelBed.position.set(0, 0.02, 0.25);
    const channelWater = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 0.64, 28, 4), waterShaderMat);
    channelWater.rotation.x = -Math.PI / 2;
    channelWater.position.set(0, 0.102, 0.25);
    scene.add(channelBed, channelWater);

    const pumpHouse = new THREE.Group();
    pumpHouse.position.set(-8.5, 0.05, 0.25);
    const pumpBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.85), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    pumpBody.position.y = 0.36;
    pumpBody.castShadow = profile.shadows;
    const pumpPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }));
    pumpPipe.rotation.z = Math.PI / 2;
    pumpPipe.position.set(0.65, 0.22, 0);
    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.6, roughness: 0.2 }));
    solarPanel.position.set(0, 0.92, 0);
    solarPanel.rotation.x = 0.38;
    pumpHouse.add(pumpBody, pumpPipe, solarPanel);
    tagInteractive(pumpHouse, {
      id: 'irrigation',
      title: '💧 স্মার্ট সৌর সেচ ব্যবস্থা',
      subtitle: 'মাটির আর্দ্রতা ৬৪% • সোলার পাম্প ও স্বয়ংক্রিয় স্প্রিংকলার সেচ চালু/বন্ধ করা যাবে',
      actionLabel: '💧 সেচ চালু/বন্ধ টগল করুন',
      onAction: () => { if (global.HeroFarm3D) global.HeroFarm3D.toggleIrrigation(); }
    });
    scene.add(pumpHouse);

    // Sprinkler Droplets
    const sprinklerCount = 135;
    const sprinklerGeo = new THREE.BufferGeometry();
    const sprinklerPos = new Float32Array(sprinklerCount * 3);
    const sprinklerNozzles = [[-4.8, 5.5], [0.2, 5.6], [5.8, -2.9]];
    for (let i = 0; i < sprinklerCount; i++) {
      const noz = sprinklerNozzles[i % sprinklerNozzles.length];
      sprinklerPos[i * 3] = noz[0] + (Math.random() - 0.5) * 2.4;
      sprinklerPos[i * 3 + 1] = 0.1 + Math.random() * 1.15;
      sprinklerPos[i * 3 + 2] = noz[1] + (Math.random() - 0.5) * 2.4;
    }
    sprinklerGeo.setAttribute('position', new THREE.BufferAttribute(sprinklerPos, 3));
    const sprinklerPoints = new THREE.Points(
      sprinklerGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.085, transparent: true, opacity: 0.88 })
    );
    scene.add(sprinklerPoints);

    // --- Helper Geometries for Botanically Recognizable Leaves (Not Sticks!) ---
    // Wide arching flat leaf ribbon for Rice & Corn (built via Extrude/BufferGeometry strip)
    function createRibbonLeafGeometry(length, widthBase, archOut, droopY) {
      const segs = 6;
      const positions = [];
      const indices = [];
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const w = widthBase * Math.sin((1 - t * 0.82) * Math.PI * 0.5);
        const y = t < 0.65 ? length * t * 1.15 : length * (0.75 - (t - 0.65) * droopY);
        const x = archOut * Math.pow(t, 1.45);
        positions.push(x, y, -w * 0.5);
        positions.push(x, y, w * 0.5);
      }
      for (let i = 0; i < segs; i++) {
        const a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
        indices.push(a, b, c, b, d, c);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      g.setIndex(indices);
      g.computeVertexNormals();
      return g;
    }

    // --- Distinct Multi-Stage Crops: Green Rice, Golden Harvest Rice & Broad-Leaf Corn ---
    let cropInstancedMeshes = [];
    const windTargets = [];

    function addFieldBundFrame(cx, cz, w, d) {
      const bundMat = new THREE.MeshStandardMaterial({ map: soilTex, color: 0x5c3e26, roughness: 0.94 });
      const h = 0.2, th = 0.24;
      const n = new THREE.Mesh(new THREE.BoxGeometry(w + th, h, th), bundMat); n.position.set(cx, h / 2, cz - d / 2);
      const s = n.clone(); s.position.z = cz + d / 2;
      const e = new THREE.Mesh(new THREE.BoxGeometry(th, h, d + th), bundMat); e.position.set(cx + w / 2, h / 2, cz);
      const wM = e.clone(); wM.position.x = cx - w / 2;
      [n, s, e, wM].forEach((b) => { b.receiveShadow = true; scene.add(b); cropInstancedMeshes.push(b); });
    }

    function buildCropFields(mult) {
      cropInstancedMeshes.forEach((m) => {
        scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material && m.material !== waterShaderMat) m.material.dispose();
      });
      cropInstancedMeshes = [];
      windTargets.length = 0;

      const dummy = new THREE.Object3D();

      // 1A. Lush Green Growing Rice Paddy (ধানক্ষেত — সবুজ চারা ও বাড়ন্ত) [Front-Left]
      addFieldBundFrame(-5.0, 5.5, 5.4, 4.2);
      const paddyWater1 = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 4.1, 18, 12), waterShaderMat);
      paddyWater1.rotation.x = -Math.PI / 2;
      paddyWater1.position.set(-5.0, 0.065, 5.5);
      tagInteractive(paddyWater1, {
        id: 'rice_green',
        title: '🌾 সবুজ ধানক্ষেত (বাড়ন্ত পর্যায়)',
        subtitle: 'বোরো/আমন প্লাবিত জমি • স্বাস্থ্য স্কোর ৯৫% • কৃষক চারা রোপণ ও পরিচর্যা করছেন',
        actionLabel: '🌾 ধান ৩ডি ভিউ ও পরামর্শ',
        onAction: () => { if (typeof openFeature === 'function') openFeature('অন্যান্য ফসলের তথ্য'); }
      });
      scene.add(paddyWater1);
      cropInstancedMeshes.push(paddyWater1);

      const greenBlades = Math.max(80, Math.floor(240 * mult));
      const riceBladeGeo = createRibbonLeafGeometry(0.82, 0.085, 0.34, 0.48);
      const riceGreenMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.45, side: THREE.DoubleSide });
      const riceGreenInst = new THREE.InstancedMesh(riceBladeGeo, riceGreenMat, greenBlades);
      riceGreenInst.castShadow = profile.shadows;
      for (let i = 0; i < greenBlades; i++) {
        const tuft = Math.floor(i / 4);
        const sub = i % 4;
        const totalTufts = Math.ceil(greenBlades / 4);
        const col = tuft % 8;
        const row = Math.floor(tuft / 8);
        const rx = -7.2 + (col / 7) * 4.4 + (Math.random() - 0.5) * 0.14;
        const rz = 3.8 + (row / Math.max(1, Math.ceil(totalTufts / 8) - 1)) * 3.4 + (Math.random() - 0.5) * 0.14;
        const sy = 0.78 + Math.random() * 0.32;
        const ry = (sub / 4) * Math.PI * 2 + tuft * 0.5;
        dummy.position.set(rx, 0.06, rz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, ry, 0);
        dummy.updateMatrix();
        riceGreenInst.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: riceGreenInst, idx: i, x: rx, y: 0.06, z: rz, s: sy, baseRot: ry });
      }
      scene.add(riceGreenInst);
      cropInstancedMeshes.push(riceGreenInst);

      // 1B. Golden Mature Harvest-Ready Rice Paddy (পাকা সোনালি ধানক্ষেত) [Front-Center]
      addFieldBundFrame(0.8, 5.5, 5.2, 4.2);
      const goldenBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.09, 4.1),
        new THREE.MeshStandardMaterial({ map: soilTex, color: 0x5c4028, roughness: 0.94 })
      );
      goldenBed.position.set(0.8, 0.03, 5.5);
      goldenBed.receiveShadow = true;
      tagInteractive(goldenBed, {
        id: 'rice_golden',
        title: '🌾 পাকা সোনালি ধানক্ষেত (ফসল কাটা)',
        subtitle: 'ব্রি ধান-২৮/২৯ পাকা শীষ • কৃষক কাস্তে দিয়ে ধান কাটছেন',
        actionLabel: '🌾 ধানের নতুন জাত দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('varieties'); }, 150); } }
      });
      scene.add(goldenBed);
      cropInstancedMeshes.push(goldenBed);

      const goldBlades = Math.max(80, Math.floor(220 * mult));
      const goldLeafMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.52, side: THREE.DoubleSide });
      const goldLeafInst = new THREE.InstancedMesh(riceBladeGeo, goldLeafMat, goldBlades);
      const panicleCount = Math.floor(goldBlades * 0.65);
      const panGeo = new THREE.SphereGeometry(0.05, 6, 5);
      panGeo.scale(1.9, 0.75, 0.75);
      const panMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
      const panInst = new THREE.InstancedMesh(panGeo, panMat, panicleCount);
      panInst.castShadow = profile.shadows;

      for (let i = 0; i < goldBlades; i++) {
        const tuft = Math.floor(i / 4);
        const sub = i % 4;
        const totalTufts = Math.ceil(goldBlades / 4);
        const col = tuft % 8;
        const row = Math.floor(tuft / 8);
        const gx = -1.35 + (col / 7) * 4.3 + (Math.random() - 0.5) * 0.14;
        const gz = 3.8 + (row / Math.max(1, Math.ceil(totalTufts / 8) - 1)) * 3.4 + (Math.random() - 0.5) * 0.14;
        const sy = 0.86 + Math.random() * 0.25;
        const ry = (sub / 4) * Math.PI * 2 + tuft * 0.7;
        dummy.position.set(gx, 0.07, gz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, ry, 0);
        dummy.updateMatrix();
        goldLeafInst.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: goldLeafInst, idx: i, x: gx, y: 0.07, z: gz, s: sy, baseRot: ry });

        if (i < panicleCount) {
          dummy.position.set(gx + Math.cos(-ry) * 0.24, 0.72 * sy, gz + Math.sin(-ry) * 0.24);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, ry, -0.52);
          dummy.updateMatrix();
          panInst.setMatrixAt(i, dummy.matrix);
        }
      }
      scene.add(goldLeafInst, panInst);
      cropInstancedMeshes.push(goldLeafInst, panInst);

      // 2. Unmistakable Tall Broad-Leaf Corn Field (ভুট্টাক্ষেত) [Right-Side]
      addFieldBundFrame(6.2, 2.2, 5.2, 7.6);
      const cornBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.1, 7.5),
        new THREE.MeshStandardMaterial({ map: soilTex, color: 0x4b321e, roughness: 0.94 })
      );
      cornBed.position.set(6.2, 0.03, 2.2);
      cornBed.receiveShadow = true;
      tagInteractive(cornBed, {
        id: 'corn',
        title: '🌽 হাইব্রিড ভুট্টাক্ষেত',
        subtitle: 'উচ্চফলনশীল বারি ভুট্টা • চওড়া সবুজ পাতা, সোনালি মোচা ও ট্যাসেল ফুল',
        actionLabel: '🌽 ভুট্টা চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('corn'); }, 150); } }
      });
      scene.add(cornBed);
      cropInstancedMeshes.push(cornBed);

      const cornCount = Math.max(24, Math.floor(45 * mult));
      const cornStalkGeo = new THREE.CylinderGeometry(0.042, 0.068, 1.72, 7);
      cornStalkGeo.translate(0, 0.86, 0);
      const cornStalkMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.55 });
      const cornStalkInst = new THREE.InstancedMesh(cornStalkGeo, cornStalkMat, cornCount);
      cornStalkInst.castShadow = profile.shadows;

      // Broad Maize Leaves (3 leaves per stalk = cornCount * 3)
      const cornLeafGeo = createRibbonLeafGeometry(0.68, 0.18, 0.58, 0.58);
      const cornLeafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.48, side: THREE.DoubleSide });
      const cornLeafInst = new THREE.InstancedMesh(cornLeafGeo, cornLeafMat, cornCount * 4);

      // Golden Corn Cobs + Husk + Top Tassel
      const cobGeo = new THREE.CylinderGeometry(0.055, 0.068, 0.3, 8);
      const cobMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
      const cobInst = new THREE.InstancedMesh(cobGeo, cobMat, cornCount);
      const tasselGeo = new THREE.ConeGeometry(0.075, 0.24, 5);
      const tasselMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
      const tasselInst = new THREE.InstancedMesh(tasselGeo, tasselMat, cornCount);

      let lfIdx = 0;
      for (let i = 0; i < cornCount; i++) {
        const col = i % 5;
        const row = Math.floor(i / 5);
        const cx = 4.2 + (col / 4) * 4.0;
        const cz = -1.0 + (row / Math.max(1, Math.ceil(cornCount / 5) - 1)) * 6.4;
        const sy = 0.88 + Math.random() * 0.24;
        dummy.position.set(cx, 0.07, cz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, (i * 0.9) % Math.PI, 0);
        dummy.updateMatrix();
        cornStalkInst.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: cornStalkInst, idx: i, x: cx, y: 0.07, z: cz, s: sy, baseRot: dummy.rotation.y });

        // 4 Broad Leaves arching outward around each stalk
        for (let l = 0; l < 4; l++) {
          const ly = (0.42 + l * 0.28) * sy;
          const la = (l / 4) * Math.PI * 2 + i * 0.6;
          dummy.position.set(cx, ly, cz);
          dummy.scale.set(1, 0.9, 1);
          dummy.rotation.set(0, la, 0);
          dummy.updateMatrix();
          cornLeafInst.setMatrixAt(lfIdx++, dummy.matrix);
        }

        // Plump Golden Corn Cob sticking out
        dummy.position.set(cx + 0.11, 0.86 * sy, cz + 0.04);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0.15, 0, -0.52);
        dummy.updateMatrix();
        cobInst.setMatrixAt(i, dummy.matrix);

        // Top Male Tassel
        dummy.position.set(cx, 1.78 * sy, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        tasselInst.setMatrixAt(i, dummy.matrix);
      }
      scene.add(cornStalkInst, cornLeafInst, cobInst, tasselInst);
      cropInstancedMeshes.push(cornStalkInst, cornLeafInst, cobInst, tasselInst);
    }
    buildCropFields(profile.cropMultiplier);

    // --- Authentic Bangladeshi Village Homestead (চৌচালা টিনের ঘর + ইটের গোলাঘর + উঠান) ---
    const homestead = new THREE.Group();
    homestead.position.set(-5.6, 0.05, -3.9);

    // Courtyard Raised Plinth (উঠান)
    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(7.2, 0.14, 5.0),
      new THREE.MeshStandardMaterial({ map: soilTex, color: 0x9c7b57, roughness: 0.95 })
    );
    courtyard.position.set(0.8, 0.07, 0.35);
    courtyard.receiveShadow = true;
    homestead.add(courtyard);

    // 1. Main Dochala / Chouchala Tin-Roof Village House (টিনের ঘর)
    const house1 = new THREE.Group();
    house1.position.set(-0.6, 0.14, -0.3);
    const brickPlinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.25, 2.7), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.9 }));
    brickPlinth1.position.y = 0.125;
    const hWall = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.65, 2.35), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.82 }));
    hWall.position.y = 1.05;
    hWall.castShadow = profile.shadows;
    // Chouchala Tin Roof with Overhanging Eaves
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(2.78, 1.18, 4), new THREE.MeshStandardMaterial({ map: roofTexRed, roughness: 0.42, metalness: 0.3 }));
    hRoof.position.y = 2.42;
    hRoof.rotation.y = Math.PI / 4;
    hRoof.castShadow = profile.shadows;
    // Veranda Awning + Bamboo/Wood Pillars + Wooden Bench
    const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 0.95), new THREE.MeshStandardMaterial({ map: roofTexRed, roughness: 0.45 }));
    verandaRoof.position.set(0, 1.66, 1.52);
    verandaRoof.rotation.x = 0.22;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, roughness: 0.8 });
    [-1.55, -0.5, 0.5, 1.55].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.52, 8), woodMat);
      pil.position.set(px, 0.88, 1.85);
      house1.add(pil);
    });
    const doubleDoor = new THREE.Mesh(new THREE.BoxGeometry(0.74, 1.32, 0.08), woodMat);
    doubleDoor.position.set(-0.52, 0.9, 1.18);
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.42 });
    const hWin1 = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.55), winMat);
    hWin1.position.set(0.75, 1.08, 1.19);
    const hWin2 = hWin1.clone(); hWin2.position.set(1.69, 1.08, 0); hWin2.rotation.y = Math.PI / 2;
    const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.95 }));
    lantern.position.set(0, 1.48, 1.82);
    house1.add(brickPlinth1, hWall, hRoof, verandaRoof, doubleDoor, hWin1, hWin2, lantern);
    homestead.add(house1);

    // 2. Small Brick Farmhouse / Agricultural Storage Shed (পাকা ঘর ও গোলাঘর + ধানের বস্তা)
    const house2 = new THREE.Group();
    house2.position.set(2.85, 0.14, -0.4);
    const brickWall2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 2.0), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.85 }));
    brickWall2.position.y = 0.78;
    brickWall2.castShadow = profile.shadows;
    const tinRoof2 = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 2.35), new THREE.MeshStandardMaterial({ map: roofTexSilver, roughness: 0.4, metalness: 0.45 }));
    tinRoof2.position.y = 1.62;
    tinRoof2.rotation.x = 0.12;
    tinRoof2.castShadow = profile.shadows;
    const storeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.18, 0.08), woodMat);
    storeDoor.position.set(0, 0.6, 1.01);
    // Stacked Golden Paddy Sacks outside granary
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xd9a05b, roughness: 0.92 });
    [[-0.65, 0.18, 1.35], [-0.28, 0.18, 1.4], [-0.46, 0.42, 1.36]].forEach(([sx, sy, sz]) => {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sackMat);
      sack.scale.set(1.25, 0.72, 0.95);
      sack.position.set(sx, sy, sz);
      sack.castShadow = profile.shadows;
      house2.add(sack);
    });
    house2.add(brickWall2, tinRoof2, storeDoor);
    homestead.add(house2);

    // Bamboo Homestead Fence & Gourd Trellis (বাঁশের বেড়া ও সবজি মাচা)
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x92683a, roughness: 0.85 });
    for (let fx = -2.4; fx <= 4.0; fx += 0.7) {
      if (fx > 0.6 && fx < 2.2) continue; // courtyard entrance gate
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.62, 6), bambooMat);
      post.position.set(fx, 0.36, 2.78);
      homestead.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 0.04), bambooMat);
    rail.position.set(-0.9, 0.5, 2.78);
    const rail2 = rail.clone(); rail2.scale.x = 0.6; rail2.position.set(3.1, 0.5, 2.78);
    homestead.add(rail, rail2);

    addContactShadow(-5.6, -3.9, 8.2, 6.2);
    tagInteractive(homestead, {
      id: 'homestead',
      title: '🏠 বাংলাদেশের ঐতিহ্যবাহী গ্রামবাংলার খামারবাড়ি',
      subtitle: 'চৌচালা টিনের ঘর, ইটের গোলাঘর, ধানের বস্তা ও উঠান',
      actionLabel: '🌾 উৎপাদন ও মজুদ দেখুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('উৎপাদন ট্র্যাকিং'); }
    });
    scene.add(homestead);

    // --- Glass Greenhouse (সবজি ও চারা গ্রিনহাউস) ---
    const greenhouse = new THREE.Group();
    greenhouse.position.set(0.45, 0.05, -3.8);
    const ghFoundation = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 2.9), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }));
    ghFoundation.position.y = 0.14;
    const ghFrameMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.3 });
    const ghGlassMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.34, roughness: 0.08, metalness: 0.18 });
    const ghBody = new THREE.Mesh(new THREE.BoxGeometry(3.75, 1.4, 2.75), ghGlassMat);
    ghBody.position.y = 0.98;
    const ghRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.38, 3.77, 14, 1, false, 0, Math.PI), ghGlassMat);
    ghRoof.rotation.z = Math.PI / 2; ghRoof.rotation.y = Math.PI / 2; ghRoof.position.y = 1.68;
    for (let r = -1.7; r <= 1.71; r += 0.85) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.038, 6, 18, Math.PI), ghFrameMat);
      rib.position.set(r, 1.68, 0); rib.rotation.y = Math.PI / 2;
      greenhouse.add(rib);
    }
    [-0.55, 0.55].forEach((bz) => {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.28, 0.7), woodMat); tray.position.set(0, 0.42, bz);
      const plants = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 0.54), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 }));
      plants.position.set(0, 0.7, bz);
      greenhouse.add(tray, plants);
    });
    greenhouse.add(ghFoundation, ghBody, ghRoof);
    addContactShadow(0.45, -3.8, 4.9, 3.8);
    tagInteractive(greenhouse, {
      id: 'greenhouse',
      title: '🏡 স্মার্ট গ্লাস গ্রিনহাউস',
      subtitle: 'নিয়ন্ত্রিত তাপমাত্রায় টমেটো, ক্যাপসিকাম ও উচ্চমূল্যের সবজি চাষ',
      actionLabel: '🥬 সবজি চাষ পদ্ধতি দেখুন',
      onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('vegetable'); }, 150); } }
    });
    scene.add(greenhouse);

    // --- Village Trees (Mango, Coconut Palms & Banana Clumps) ---
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.94 });
    const leafRichMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const treeCrowns = [];

    function addMangoTree(x, z, scale = 1.0, idx = 0) {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      tr.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.26, 1.5, 8), trunkMat);
      trunk.position.y = 0.75; trunk.castShadow = profile.shadows;
      const canopy = new THREE.Group();
      canopy.position.y = 1.85;
      [[0, 0.28, 0, 0.86], [-0.55, -0.05, 0.34, 0.65], [0.58, -0.08, -0.24, 0.66], [0.12, 0.0, 0.54, 0.6], [-0.2, 0.1, -0.5, 0.58]].forEach(([cx, cy, cz, cr], k) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), k % 2 === 0 ? leafRichMat : leafLightMat);
        puff.position.set(cx, cy, cz); puff.castShadow = profile.shadows;
        canopy.add(puff);
      });
      tr.add(trunk, canopy);
      scene.add(tr);
      addContactShadow(x, z, 2.6 * scale, 2.6 * scale);
      treeCrowns.push({ mesh: canopy, phase: idx * 1.4 });
    }

    function addCoconutPalm(x, z, idx = 0) {
      const palm = new THREE.Group();
      palm.position.set(x, 0, z);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.2, 1.5, 0.08),
        new THREE.Vector3(0.35, 3.05, 0.15)
      ]);
      const pTrunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.11, 7, false), trunkMat);
      pTrunk.castShadow = profile.shadows;
      const crown = new THREE.Group();
      crown.position.set(0.35, 3.05, 0.15);
      for (let f = 0; f < 7; f++) {
        const ang = (f / 7) * Math.PI * 2;
        const frondCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(ang) * 0.68, 0.3, Math.sin(ang) * 0.68),
          new THREE.Vector3(Math.cos(ang) * 1.42, -0.28, Math.sin(ang) * 1.42)
        ]);
        const frond = new THREE.Mesh(new THREE.TubeGeometry(frondCurve, 6, 0.07, 4, false), leafRichMat);
        crown.add(frond);
      }
      palm.add(pTrunk, crown);
      scene.add(palm);
      addContactShadow(x, z, 2.0, 2.0);
      treeCrowns.push({ mesh: crown, phase: idx * 1.1 });
    }

    function addBananaClump(x, z) {
      const bg = new THREE.Group();
      bg.position.set(x, 0, z);
      const stemMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.7 });
      const bLeafGeo = createRibbonLeafGeometry(0.95, 0.28, 0.65, 0.65);
      [0, 1].forEach((k) => {
        const st = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 1.05 - k * 0.2, 7), stemMat);
        st.position.set(k * 0.24, 0.5, k * 0.12);
        bg.add(st);
        for (let l = 0; l < 4; l++) {
          const lf = new THREE.Mesh(bLeafGeo, leafLightMat);
          lf.position.set(k * 0.24, 0.92 - k * 0.18, k * 0.12);
          lf.rotation.y = (l / 4) * Math.PI * 2 + k;
          bg.add(lf);
        }
      });
      scene.add(bg);
    }

    addMangoTree(-9.6, -5.2, 1.12, 0);
    addCoconutPalm(-8.8, 1.5, 1);
    addMangoTree(9.2, -5.2, 1.08, 2);
    addCoconutPalm(9.3, 4.8, 3);
    addMangoTree(-1.8, -6.9, 0.95, 4);
    addCoconutPalm(4.0, -6.4, 5);
    addBananaClump(-1.8, -1.6); // Right beside rural house courtyard

    // =========================================================================
    // D & E. ULTRA-REALISTIC ARTICULATED HUMAN FARMERS (~1.65m Scale)
    // Full anatomical hierarchy: Pelvis, Torso, Neck, Head+Face, Shoulders,
    // Elbows, Hands, Hips, Knees, Feet + Bangladeshi Attire & Working Poses!
    // =========================================================================
    const animatedHumans = [];

    function createArticulatedFarmer(opts) {
      const {
        shirtColor = 0xfef3c7,
        lungiColor = '#1e3a8a',
        hat = true,
        gamcha = false,
        tool = 'none',
        role = 'idle'
      } = opts || {};

      const root = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.62 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 });
      const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
      const lungiMat = new THREE.MeshStandardMaterial({ map: createLungiTexture(lungiColor, '#e2e8f0'), roughness: 0.82 });

      // Pelvis / Hips (Height = 0.82m above ground)
      const pelvis = new THREE.Group();
      pelvis.position.y = 0.82;
      root.add(pelvis);

      const waistMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.16, 10), lungiMat);
      pelvis.add(waistMesh);

      // Legs (Thigh -> Knee -> Shin -> Foot)
      function buildLeg(sideX) {
        const hip = new THREE.Group();
        hip.position.set(sideX, -0.05, 0);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.38, 8), lungiMat);
        thigh.position.y = -0.19;
        thigh.castShadow = profile.shadows;
        const knee = new THREE.Group();
        knee.position.y = -0.38;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.35, 8), skinMat);
        shin.position.y = -0.175;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.05, 0.19), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
        foot.position.set(0, -0.365, 0.045);
        knee.add(shin, foot);
        hip.add(thigh, knee);
        pelvis.add(hip);
        return { hip, knee };
      }
      const leftLeg = buildLeg(-0.085);
      const rightLeg = buildLeg(0.085);

      // Torso / Spine Pivot (bends forward realistically when planting or harvesting!)
      const spine = new THREE.Group();
      spine.position.y = 0.06;
      pelvis.add(spine);

      const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.14, 0.48, 12), shirtMat);
      chestMesh.position.y = 0.24;
      chestMesh.scale.set(1.12, 1.0, 0.78);
      chestMesh.castShadow = profile.shadows;
      spine.add(chestMesh);

      if (gamcha) {
        const gm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.24), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.85 }));
        gm.position.set(-0.15, 0.28, 0);
        spine.add(gm);
      }

      // Neck & Detailed Head (Face eyes, nose, hair + optional straw Mathal hat)
      const neck = new THREE.Group();
      neck.position.y = 0.5;
      spine.add(neck);
      const neckMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 8), skinMat);
      neckMesh.position.y = 0.03;
      const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
      headMesh.position.y = 0.17;
      headMesh.scale.set(0.92, 1.08, 0.98);
      headMesh.castShadow = profile.shadows;
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
      hairCap.position.y = 0.18;
      // Eyes & Nose for human readability
      [-0.04, 0.04].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), hairMat);
        eye.position.set(ex, 0.18, 0.115);
        neck.add(eye);
      });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.025), skinMat);
      nose.position.set(0, 0.16, 0.125);
      neck.add(neckMesh, headMesh, hairCap, nose);

      if (hat) {
        const mathal = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.15, 14), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }));
        mathal.position.y = 0.29;
        mathal.castShadow = profile.shadows;
        neck.add(mathal);
      }

      // Arms (Shoulder -> UpperArm -> Elbow -> Forearm -> Hand)
      function buildArm(sideX) {
        const shoulder = new THREE.Group();
        shoulder.position.set(sideX, 0.44, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8), shirtMat);
        upper.position.y = -0.14;
        const elbow = new THREE.Group();
        elbow.position.y = -0.28;
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.26, 8), skinMat);
        forearm.position.y = -0.13;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat);
        hand.position.y = -0.27;
        elbow.add(forearm, hand);
        shoulder.add(upper, elbow);
        spine.add(shoulder);
        return { shoulder, elbow, hand };
      }
      const leftArm = buildArm(-0.21);
      const rightArm = buildArm(0.21);

      // Tools & Carried Objects
      if (tool === 'tablet') {
        const tab = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.19, 0.025),
          new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.9 })
        );
        tab.position.set(0, -0.02, 0.08);
        tab.rotation.x = -0.4;
        rightArm.hand.add(tab);
      } else if (tool === 'sickle') {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.16, 6), woodMat);
        handle.rotation.x = Math.PI / 2;
        handle.position.set(0, 0, 0.08);
        const blade = new THREE.Mesh(
          new THREE.TorusGeometry(0.12, 0.015, 5, 12, Math.PI * 1.1),
          new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.8, roughness: 0.25 })
        );
        blade.rotation.y = Math.PI / 2;
        blade.position.set(0, 0.04, 0.19);
        rightArm.hand.add(handle, blade);
      } else if (tool === 'seedling') {
        const bunch = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7), leafLightMat);
        bunch.position.set(0, -0.05, 0.06);
        bunch.rotation.x = Math.PI * 0.7;
        rightArm.hand.add(bunch);
      } else if (tool === 'bundle') {
        // Golden harvested paddy bundle carried on head/shoulder
        const bundle = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.72, 10), new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.72 }));
        bundle.rotation.z = Math.PI / 2;
        bundle.position.set(0, 0.42, 0.03);
        bundle.castShadow = profile.shadows;
        neck.add(bundle);
      } else if (tool === 'spade') {
        const spHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1.05, 6), woodMat);
        spHandle.position.set(0, 0.1, 0.06);
        const spBlade = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.22, 0.02), new THREE.MeshStandardMaterial({ color: 0x64748b, metalness: 0.6 }));
        spBlade.position.set(0, -0.45, 0.06);
        rightArm.hand.add(spHandle, spBlade);
      }

      animatedHumans.push({ root, pelvis, spine, neck, leftArm, rightArm, leftLeg, rightLeg, role });
      return root;
    }

    // Place 6 Realistic Farmers across the Countryside!
    // 1. Farmer with Smart Tablet in Foreground near Rice Paddy
    const farmerTech = createArticulatedFarmer({ shirtColor: 0xfef3c7, lungiColor: '#1d4ed8', hat: true, gamcha: true, tool: 'tablet', role: 'tablet' });
    farmerTech.position.set(-2.35, 0.05, 2.85);
    farmerTech.rotation.y = 0.45;
    addContactShadow(-2.35, 2.85, 1.1, 1.1);
    tagInteractive(farmerTech, {
      id: 'farmer',
      title: '👨‍🌾 স্মার্ট কৃষক (ডিজিটাল ট্যাবলেট সহ)',
      subtitle: 'মাঠের লাইভ সেন্সর ও ফসলের অবস্থা পর্যবেক্ষণ করছেন',
      actionLabel: '👨‍🌾 কৃষক প্রোফাইল খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('কৃষক প্রোফাইল'); }
    });
    scene.add(farmerTech);

    // 2. Farmer Bending & Planting Seedlings inside Green Rice Paddy!
    const farmerPlant1 = createArticulatedFarmer({ shirtColor: 0xbae6fd, lungiColor: '#0f766e', hat: true, gamcha: false, tool: 'seedling', role: 'planting' });
    farmerPlant1.position.set(-4.9, 0.06, 5.1);
    farmerPlant1.rotation.y = 0.2;
    scene.add(farmerPlant1);

    // 3. Farmer Harvesting Golden Rice with a Sickle!
    const farmerHarvest = createArticulatedFarmer({ shirtColor: 0xfde68a, lungiColor: '#7c2d12', hat: true, gamcha: true, tool: 'sickle', role: 'harvesting' });
    farmerHarvest.position.set(0.6, 0.08, 4.9);
    farmerHarvest.rotation.y = -0.35;
    scene.add(farmerHarvest);

    // 4. Farmer Walking Along Road Carrying Harvested Golden Rice Bundle!
    const farmerWalker = createArticulatedFarmer({ shirtColor: 0xf8fafc, lungiColor: '#1e293b', hat: false, gamcha: true, tool: 'bundle', role: 'walking' });
    farmerWalker.position.set(-3.2, 0.05, 2.0);
    scene.add(farmerWalker);

    // 5. Farmer Operating Irrigation Solar Pump System
    const farmerIrrig = createArticulatedFarmer({ shirtColor: 0xdcfce7, lungiColor: '#1d4ed8', hat: true, gamcha: false, tool: 'spade', role: 'pump' });
    farmerIrrig.position.set(-7.4, 0.05, 0.95);
    farmerIrrig.rotation.y = -1.1;
    scene.add(farmerIrrig);

    // 6. Villager Working Near Rural Courtyard & Paddy Sacks
    const villagerYard = createArticulatedFarmer({ shirtColor: 0xfed7aa, lungiColor: '#7e22ce', hat: false, gamcha: true, tool: 'none', role: 'courtyard' });
    villagerYard.position.set(-3.1, 0.19, -2.1);
    villagerYard.rotation.y = 0.65;
    scene.add(villagerYard);

    // --- Weather Station Tower ---
    const weatherStation = new THREE.Group();
    weatherStation.position.set(-2.0, 0.05, -2.9);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.3 }));
    pole.position.y = 1.17;
    const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.22), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
    sensorBox.position.y = 1.45;
    const spinner = new THREE.Group();
    spinner.position.y = 2.38;
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 });
    for (let c = 0; c < 3; c++) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), sensorBox.material);
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = (c / 3) * Math.PI * 2;
      arm.position.set(Math.cos(arm.rotation.y) * 0.17, 0, Math.sin(-arm.rotation.y) * 0.17);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), cupMat);
      cup.position.set(Math.cos(arm.rotation.y) * 0.34, 0, Math.sin(-arm.rotation.y) * 0.34);
      spinner.add(arm, cup);
    }
    weatherStation.add(pole, sensorBox, spinner);
    tagInteractive(weatherStation, {
      id: 'weather_station',
      title: '🌦️ অটোমেটেড অ্যাগ্রো-ওয়েদার স্টেশন',
      subtitle: 'রিয়েল-টাইম তাপমাত্রা, আর্দ্রতা ও বাতাসের গতি পর্যবেক্ষণ',
      actionLabel: '🌤️ ৩ডি আবহাওয়া দেখুন',
      onAction: () => { if (typeof showWeather === 'function') showWeather(); }
    });
    scene.add(weatherStation);

    // --- Flying Quadcopter Agro-Drone ---
    const drone = new THREE.Group();
    drone.position.set(0, 3.25, 2.8);
    const droneBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.44), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.25 }));
    const droneTank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.88 }));
    droneTank.position.y = -0.18;
    const gimbalCam = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7 }));
    gimbalCam.position.set(0, -0.16, 0.24);
    const droneLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e }));
    droneLed.position.set(0, 0.11, 0.18);
    drone.add(droneBody, droneTank, gimbalCam, droneLed);

    const rotors = [];
    [[-0.48, -0.36], [0.48, -0.36], [-0.48, 0.36], [0.48, 0.36]].forEach(([ax, az]) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      arm.rotation.z = Math.PI / 2; arm.rotation.y = Math.atan2(az, ax);
      arm.position.set(ax * 0.5, 0.04, az * 0.5);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.014, 0.055), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      blade.position.set(ax, 0.1, az);
      drone.add(arm, blade);
      rotors.push(blade);
    });

    const sprayCount = profile.sprayCount;
    const sprayGeo = new THREE.BufferGeometry();
    const sprayPos = new Float32Array(sprayCount * 3);
    for (let i = 0; i < sprayCount; i++) {
      sprayPos[i * 3] = (Math.random() - 0.5) * 0.95;
      sprayPos[i * 3 + 1] = -Math.random() * 2.5;
      sprayPos[i * 3 + 2] = (Math.random() - 0.5) * 0.95;
    }
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
    const sprayPoints = new THREE.Points(sprayGeo, new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.065, transparent: true, opacity: 0.72 }));
    drone.add(sprayPoints);
    tagInteractive(drone, {
      id: 'drone',
      title: '🛸 এগ্রো-স্প্রে ও AI স্ক্যানার ড্রোন',
      subtitle: 'ধানের রোগ স্ক্যানিং ও জৈব কীটনাশক স্প্রে চলমান',
      actionLabel: '🔬 AI রোগ স্ক্যানার খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('রোগ-বালাই'); }
    });
    scene.add(drone);

    // --- Realistic Multi-Part Tractor + Plow ---
    const tractor = new THREE.Group();
    tractor.position.set(-7.5, 0.05, 2.4);
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 0.68), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.22 }));
    engineHood.position.set(0.32, 0.54, 0); engineHood.castShadow = profile.shadows;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.58), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
    grille.position.set(0.76, 0.54, 0);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 }));
    exhaust.position.set(0.48, 0.98, 0.2);
    const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.74, 0.78), new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.55 }));
    cabFrame.position.set(-0.32, 1.0, 0);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.88), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 }));
    cabRoof.position.set(-0.32, 1.4, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 }));
    beacon.position.set(-0.32, 1.49, 0);
    const plowBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.9), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 }));
    plowBar.position.set(-1.05, 0.25, 0);

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.4 });
    const tractorWheels = [];
    [[-0.36, 0.4, 0.48, 0.4, 0.24], [-0.36, 0.4, -0.48, 0.4, 0.24], [0.5, 0.26, 0.42, 0.26, 0.17], [0.5, 0.26, -0.42, 0.26, 0.17]].forEach(([wx, wy, wz, rad, wdt]) => {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, wdt, 14), tireMat);
      tire.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.56, rad * 0.56, wdt + 0.02, 12), rimMat);
      rim.rotation.x = Math.PI / 2;
      wg.add(tire, rim);
      tractor.add(wg);
      tractorWheels.push(wg);
    });
    tractor.add(engineHood, grille, exhaust, cabFrame, cabRoof, beacon, plowBar);
    tagInteractive(tractor, {
      id: 'tractor',
      title: '🚜 স্মার্ট ট্রাক্টর ও চাষ যন্ত্রপাতি',
      subtitle: 'হালচাষ ও পরিবহন সক্রিয় • দৈনিক সাশ্রয়ী ভাড়া সুবিধা',
      actionLabel: '🚜 যন্ত্রপাতি ভাড়া খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('যন্ত্রপাতি ভাড়া'); }
    });
    scene.add(tractor);

    // --- Soaring Birds & Soft Clouds & Rain ---
    const birds = [];
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
    for (let b = 0; b < 5; b++) {
      const bg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat); wingL.position.x = -0.14;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat); wingR.position.x = 0.14;
      bg.add(wingL, wingR);
      bg.position.set(-6 + b * 0.95, 5.8 + (b % 2) * 0.35, -7.5 - Math.abs(b - 2) * 0.6);
      scene.add(bg);
      birds.push({ grp: bg, wL: wingL, wR: wingR, phase: b * 0.8 });
    }

    const clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, transparent: true, opacity: 0.88 });
    for (let c = 0; c < 6; c++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 4; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.85 + (p % 2) * 0.35, 10, 8), cloudMat);
        puff.position.set((p - 1.5) * 0.72, (p % 2) * 0.22, ((p * 3) % 2) * 0.2);
        puff.scale.set(1.45, 0.62, 1.0);
        cg.add(puff);
      }
      cg.position.set(-18 + c * 6.5, 9.6 + (c % 2) * 1.4, -17 - (c % 3) * 4);
      scene.add(cg);
      clouds.push({ mesh: cg, speed: 0.014 + c * 0.0025 });
    }

    const rainCount = profile.rainCount;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 24;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.11, transparent: true, opacity: 0.74 }));
    rainPoints.visible = false;
    scene.add(rainPoints);

    // --- Atmosphere State Controls ---
    let timeMode = 'morning';
    let weatherMode = 'sunny';
    let cameraMode = 'overview';
    let irrigationOn = true;
    let windStrength = 1.0;

    function applyAtmosphere() {
      const TIME_CFG = {
        morning: { top: 0x134e6f, hor: 0xfde68a, glow: 0xf97316, sun: [16, 10, -18], int: 1.46, hemi: 0.82, fog: 0x214a34, night: 0, lamp: 0.4, win: 0.4 },
        afternoon: { top: 0x0284c7, hor: 0xbae6fd, glow: 0xfef08a, sun: [5, 22, 8], int: 1.58, hemi: 0.92, fog: 0x164a35, night: 0, lamp: 0.0, win: 0.05 },
        evening: { top: 0x3b0764, hor: 0xf97316, glow: 0xef4444, sun: [-16, 6, -12], int: 1.12, hemi: 0.56, fog: 0x261d2f, night: 0.35, lamp: 1.25, win: 1.15 },
        night: { top: 0x020617, hor: 0x0f172a, glow: 0x38bdf8, sun: [-8, 16, -12], int: 0.45, hemi: 0.34, fog: 0x06140e, night: 1.0, lamp: 2.0, win: 1.6 }
      };
      const tCfg = TIME_CFG[timeMode] || TIME_CFG.morning;
      skyUniforms.topColor.value.setHex(tCfg.top);
      skyUniforms.horizonColor.value.setHex(tCfg.hor);
      skyUniforms.sunGlowColor.value.setHex(tCfg.glow);
      skyUniforms.nightFactor.value = tCfg.night;
      skyUniforms.sunDir.value.set(tCfg.sun[0], tCfg.sun[1], tCfg.sun[2]).normalize();
      sunLight.position.set(tCfg.sun[0], tCfg.sun[1], tCfg.sun[2]);
      sunLight.intensity = tCfg.int;
      hemiLight.intensity = tCfg.hemi;
      scene.fog.color.setHex(tCfg.fog);
      starPoints.material.opacity = tCfg.night * 0.85;
      farmLampLight.intensity = tCfg.lamp;
      winMat.emissiveIntensity = tCfg.win;
      greenhouseGlow.intensity = tCfg.night > 0.2 ? 1.25 : 0.3;

      rainPoints.visible = weatherMode === 'rainy';
      if (weatherMode === 'cloudy') {
        cloudMat.color.setHex(0xcbd5e1); sunLight.intensity *= 0.65; scene.fog.density = 0.022; windStrength = 1.25; groundMat.roughness = 0.86;
      } else if (weatherMode === 'rainy') {
        cloudMat.color.setHex(0x64748b); sunLight.intensity *= 0.48; scene.fog.density = 0.028; windStrength = 1.6; groundMat.roughness = 0.34;
      } else if (weatherMode === 'windy') {
        cloudMat.color.setHex(0xf8fafc); scene.fog.density = 0.015; windStrength = 2.5; groundMat.roughness = 0.9;
      } else {
        cloudMat.color.setHex(0xffffff); scene.fog.density = 0.014; windStrength = 1.0; groundMat.roughness = 0.9;
      }
    }
    applyAtmosphere();

    // --- Raycasting for Interactive Object Popups ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    canvas.addEventListener('pointerdown', (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('pointerup', (e) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactives, true);
      if (hits.length > 0) {
        let obj = hits[0].object;
        while (obj && !obj.userData.interact) obj = obj.parent;
        if (obj && obj.userData.interact && typeof global.showHeroInteractPopup === 'function') {
          global.showHeroInteractPopup(obj.userData.interact);
        }
      }
    });

    function setCameraView(mode) {
      cameraMode = mode;
      const VIEWS = {
        overview: { pos: [8.2, 3.85, 10.6], target: [-0.35, 0.95, 1.0] },
        field: { pos: [-1.8, 2.45, 9.4], target: [-1.5, 0.55, 5.2] },
        greenhouse: { pos: [-2.4, 2.8, 1.8], target: [-3.2, 1.1, -3.5] }
      };
      const v = VIEWS[mode];
      if (!v) return;
      if (typeof gsap !== 'undefined') {
        gsap.to(camera.position, { x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: 1.25, ease: 'power2.out' });
        if (controls) gsap.to(controls.target, { x: v.target[0], y: v.target[1], z: v.target[2], duration: 1.25, ease: 'power2.out' });
      } else {
        camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
        if (controls) controls.target.set(v.target[0], v.target[1], v.target[2]);
      }
    }

    function playGuidedTour() {
      if (typeof gsap === 'undefined') { setCameraView('field'); return; }
      cameraMode = 'tour';
      const tl = gsap.timeline({ onComplete: () => { cameraMode = 'overview'; } });
      tl.to(camera.position, { x: -2.2, y: 2.3, z: 9.2, duration: 1.8, ease: 'power1.inOut' })
        .to(controls.target, { x: -2.5, y: 0.6, z: 5.2, duration: 1.8, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: -1.8, y: 3.1, z: 1.9, duration: 2.0, ease: 'power1.inOut' })
        .to(controls.target, { x: -4.2, y: 1.1, z: -3.5, duration: 2.0, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 8.2, y: 3.85, z: 10.6, duration: 2.0, ease: 'power2.out' })
        .to(controls.target, { x: -0.35, y: 0.95, z: 1.0, duration: 2.0, ease: 'power2.out' }, '<');
    }

    // --- Main Animation Loop ---
    const tempDummy = new THREE.Object3D();

    function animate() {
      requestAnimationFrame(animate);
      if (perf.isPaused()) return;

      const t = performance.now() * 0.001;
      const motionScale = perf.isReducedMotion() ? 0.15 : 1.0;

      waterUniforms.uTime.value = t * motionScale;
      waterUniforms.uFlowSpeed.value = irrigationOn ? 1.15 : 0.15;

      // 1. Crops wind sway via InstancedMesh
      for (let i = 0; i < windTargets.length; i++) {
        const w = windTargets[i];
        tempDummy.position.set(w.x, w.y, w.z);
        tempDummy.scale.set(1, w.s, 1);
        tempDummy.rotation.set(
          Math.cos(t * 1.4 * windStrength + w.x) * 0.045 * windStrength * motionScale,
          w.baseRot,
          Math.sin(t * 1.8 * windStrength + w.z) * 0.075 * windStrength * motionScale
        );
        tempDummy.updateMatrix();
        w.mesh.setMatrixAt(w.idx, tempDummy.matrix);
      }
      cropInstancedMeshes.forEach((m) => { if (m.isInstancedMesh) m.instanceMatrix.needsUpdate = true; });

      // 2. Realistic Articulated Human Animations
      for (let h = 0; h < animatedHumans.length; h++) {
        const hu = animatedHumans[h];
        if (hu.role === 'planting') {
          const bend = 0.68 + Math.sin(t * 2.2) * 0.22 * motionScale;
          hu.spine.rotation.x = bend;
          hu.neck.rotation.x = -bend * 0.45;
          hu.rightArm.shoulder.rotation.x = -1.05 - Math.sin(t * 2.2) * 0.35 * motionScale;
          hu.leftArm.shoulder.rotation.x = -0.85;
          hu.leftLeg.hip.rotation.x = -0.22; hu.leftLeg.knee.rotation.x = 0.28;
          hu.rightLeg.hip.rotation.x = 0.18;
        } else if (hu.role === 'harvesting') {
          hu.spine.rotation.x = 0.42 + Math.sin(t * 2.6) * 0.08 * motionScale;
          hu.rightArm.shoulder.rotation.x = -0.75 + Math.sin(t * 3.8) * 0.48 * motionScale;
          hu.rightArm.elbow.rotation.x = -0.55;
          hu.leftArm.shoulder.rotation.x = -0.6;
        } else if (hu.role === 'walking') {
          // Walk back and forth along pathway carrying harvested paddy bundle
          const walkSpan = Math.sin(t * 0.42 * motionScale);
          const dir = Math.cos(t * 0.42 * motionScale) >= 0 ? 1 : -1;
          hu.root.position.x = -1.2 + walkSpan * 2.5;
          hu.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          const stride = Math.sin(t * 4.5 * motionScale);
          hu.leftLeg.hip.rotation.x = stride * 0.42;
          hu.rightLeg.hip.rotation.x = -stride * 0.42;
          hu.leftLeg.knee.rotation.x = Math.max(0, -stride * 0.5);
          hu.rightLeg.knee.rotation.x = Math.max(0, stride * 0.5);
          hu.leftArm.shoulder.rotation.x = -stride * 0.32;
          hu.rightArm.shoulder.rotation.x = -1.2; // Steady hand holding head bundle
          hu.rightArm.elbow.rotation.x = -1.1;
          hu.pelvis.position.y = 0.82 + Math.abs(stride) * 0.03;
        } else if (hu.role === 'pump') {
          hu.spine.rotation.x = 0.25 + Math.sin(t * 1.8) * 0.1 * motionScale;
          hu.rightArm.shoulder.rotation.x = -0.65 + Math.sin(t * 2.5) * 0.22 * motionScale;
        } else if (hu.role === 'tablet') {
          hu.rightArm.shoulder.rotation.x = -0.78;
          hu.rightArm.elbow.rotation.x = -0.75;
          hu.neck.rotation.y = Math.sin(t * 0.9) * 0.25 * motionScale;
          hu.spine.rotation.y = Math.sin(t * 0.5) * 0.08 * motionScale;
        } else if (hu.role === 'courtyard') {
          hu.spine.rotation.x = 0.18 + Math.sin(t * 1.4) * 0.12 * motionScale;
          hu.leftArm.shoulder.rotation.x = -0.45 + Math.sin(t * 2.0) * 0.22 * motionScale;
        }
      }

      // 3. Drone, Tractor, Weather Station, Birds, Clouds & Rain
      drone.position.x = Math.sin(t * 0.52 * motionScale) * 5.0;
      drone.position.z = 2.2 + Math.cos(t * 0.38 * motionScale) * 3.8;
      drone.position.y = 3.1 + Math.sin(t * 2.4) * 0.14;
      drone.rotation.y = Math.atan2(Math.cos(t * 0.52), -Math.sin(t * 0.38));
      drone.rotation.z = -Math.sin(t * 0.52) * 0.07;
      rotors.forEach((r) => { r.rotation.y += 0.58; });

      const sArr = sprayPoints.geometry.attributes.position.array;
      for (let i = 0; i < sprayCount; i++) {
        sArr[i * 3 + 1] -= 0.055;
        if (sArr[i * 3 + 1] < -2.6) sArr[i * 3 + 1] = 0;
      }
      sprayPoints.geometry.attributes.position.needsUpdate = true;

      if (cameraMode === 'drone' && controls) {
        camera.position.lerp(new THREE.Vector3(drone.position.x + 2.8, drone.position.y + 1.5, drone.position.z + 3.0), 0.08);
        controls.target.lerp(drone.position, 0.12);
      }

      tractor.position.x += 0.017 * motionScale;
      if (tractor.position.x > 8.4) tractor.position.x = -8.4;
      tractorWheels.forEach((w) => { w.rotation.z -= 0.05 * motionScale; });
      beacon.visible = Math.floor(t * 3) % 2 === 0;
      spinner.rotation.y += 0.055 * windStrength * motionScale;

      sprinklerPoints.visible = irrigationOn;
      if (irrigationOn) {
        const spArr = sprinklerPoints.geometry.attributes.position.array;
        for (let i = 0; i < sprinklerCount; i++) {
          spArr[i * 3 + 1] -= 0.032;
          if (spArr[i * 3 + 1] < 0.05) {
            const noz = sprinklerNozzles[i % sprinklerNozzles.length];
            spArr[i * 3] = noz[0] + (Math.random() - 0.5) * 2.3;
            spArr[i * 3 + 1] = 1.15;
            spArr[i * 3 + 2] = noz[1] + (Math.random() - 0.5) * 2.3;
          }
        }
        sprinklerPoints.geometry.attributes.position.needsUpdate = true;
      }

      for (let c = 0; c < clouds.length; c++) {
        clouds[c].mesh.position.x += clouds[c].speed * windStrength * motionScale;
        if (clouds[c].mesh.position.x > 24) clouds[c].mesh.position.x = -24;
      }
      for (let b = 0; b < birds.length; b++) {
        const bd = birds[b];
        bd.grp.position.x += 0.025 * motionScale;
        if (bd.grp.position.x > 16) bd.grp.position.x = -16;
        const flap = Math.sin(t * 7.5 + bd.phase) * 0.45;
        bd.wL.rotation.z = flap; bd.wR.rotation.z = -flap;
      }
      for (let i = 0; i < treeCrowns.length; i++) {
        const tc = treeCrowns[i];
        tc.mesh.rotation.z = Math.sin(t * 0.85 * windStrength + tc.phase) * 0.028 * motionScale;
      }
      if (rainPoints.visible) {
        const rArr = rainPoints.geometry.attributes.position.array;
        for (let i = 0; i < rainCount; i++) {
          rArr[i * 3 + 1] -= 0.28;
          rArr[i * 3] -= 0.03 * windStrength;
          if (rArr[i * 3 + 1] < 0) {
            rArr[i * 3 + 1] = 14;
            rArr[i * 3] = (Math.random() - 0.5) * 24;
          }
        }
        rainPoints.geometry.attributes.position.needsUpdate = true;
      }

      if (controls) controls.update();
      renderer.render(scene, camera);
    }
    animate();

    window.addEventListener('resize', () => {
      width = canvas.clientWidth || window.innerWidth;
      height = canvas.clientHeight || 500;
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
    });

    perf.onQualityChange((level, newProf) => {
      profile = newProf;
      renderer.setPixelRatio(newProf.pixelRatio);
      renderer.shadowMap.enabled = newProf.shadows;
      sunLight.castShadow = newProf.shadows;
      buildCropFields(newProf.cropMultiplier);
    });

    global.HeroFarm3D = {
      setTimeMode(mode) { timeMode = mode; applyAtmosphere(); },
      setWeatherMode(mode) { weatherMode = mode; applyAtmosphere(); },
      setCameraView,
      playGuidedTour,
      toggleIrrigation() {
        irrigationOn = !irrigationOn;
        if (typeof global.updateIrrigationUI === 'function') global.updateIrrigationUI(irrigationOn);
        return irrigationOn;
      },
      isIrrigationOn: () => irrigationOn
    };
  }

  document.addEventListener('DOMContentLoaded', initHeroFarmScene);
})(window);
