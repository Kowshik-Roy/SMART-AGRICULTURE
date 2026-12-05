// =========================================================================
// Smart Farming Bangladesh - Realistic Photoreal-Feel 3D Farm Panorama
// High-detail procedural models + GLSL Water/Sky Shaders + ACESFilmicToneMapping
// Engineered with InstancedMesh & baked contact shadows for Intel HD 620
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
    scene.fog = new THREE.FogExp2(0x214a34, 0.017);

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    // Closer, richer cinematic framing so the entire farm fills the hero canvas
    camera.position.set(9.8, 4.9, 13.4);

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
      renderer.toneMappingExposure = 1.08;
    }

    let controls = null;
    if (typeof THREE.OrbitControls === 'function') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.055;
      controls.rotateSpeed = 0.72;
      controls.zoomSpeed = 0.85;
      controls.maxPolarAngle = Math.PI * 0.455;
      controls.minDistance = 5.5;
      controls.maxDistance = 24;
      controls.target.set(-0.2, 0.85, 0.8);
      controls.update();
    }

    // --- Procedural Canvas Textures (Zero External File Overhead) ---
    function createMeadowTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#255c2e';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1800; i++) {
        const x = Math.random() * 256;
        const y = Math.random() * 256;
        const shade = Math.random();
        g.fillStyle = shade > 0.65 ? 'rgba(101,163,13,0.28)' : shade > 0.3 ? 'rgba(21,128,61,0.34)' : 'rgba(20,52,28,0.35)';
        g.fillRect(x, y, 2 + Math.random() * 4, 2 + Math.random() * 4);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(9, 9);
      return tex;
    }

    function createFurrowedSoilTexture() {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#4e331f';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 10) {
        g.fillStyle = y % 20 === 0 ? 'rgba(34,20,10,0.45)' : 'rgba(118,80,48,0.22)';
        g.fillRect(0, y, 256, 5);
      }
      for (let i = 0; i < 700; i++) {
        g.fillStyle = 'rgba(0,0,0,0.18)';
        g.fillRect(Math.random() * 256, Math.random() * 256, 3, 2);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(3, 3);
      return tex;
    }

    function createCorrugatedRoofTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      g.fillStyle = '#991b1b';
      g.fillRect(0, 0, 128, 128);
      for (let x = 0; x < 128; x += 6) {
        g.fillStyle = 'rgba(255,255,255,0.16)';
        g.fillRect(x, 0, 2, 128);
        g.fillStyle = 'rgba(0,0,0,0.22)';
        g.fillRect(x + 3, 0, 2, 128);
      }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(4, 2);
      return tex;
    }

    function createSoftContactShadowTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(2, 12, 6, 0.56)');
      grad.addColorStop(0.55, 'rgba(2, 12, 6, 0.22)');
      grad.addColorStop(1, 'rgba(2, 12, 6, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    const meadowTex = createMeadowTexture();
    const soilTex = createFurrowedSoilTexture();
    const roofTex = createCorrugatedRoofTexture();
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

    // --- Lights ---
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x164026, 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffedd5, 1.45);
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

    const farmLampLight = new THREE.PointLight(0xfbbf24, 0.3, 14);
    farmLampLight.position.set(-5.6, 2.2, -2.5);
    scene.add(farmLampLight);

    const greenhouseGlow = new THREE.PointLight(0xfde68a, 0.25, 7);
    greenhouseGlow.position.set(0.2, 1.2, -3.5);
    scene.add(greenhouseGlow);

    // --- Interactive Pickable Objects ---
    const interactives = [];
    function tagInteractive(obj, meta) {
      obj.userData.interact = meta;
      interactives.push(obj);
    }

    // --- Sculpted Rural Bangladesh Terrain + Distant Rolling Hills ---
    const groundGeo = new THREE.PlaneGeometry(72, 72, 34, 34);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i), gz = gPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      if (dist > 11.2) {
        const edge = Math.min(1, (dist - 11.2) / 14);
        const hill = (Math.sin(gx * 0.2) * Math.cos(gz * 0.22) + 0.6) * edge * 1.45;
        gPos.setY(i, hill);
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

    // Distant Horizon Treeline Silhouette Bushes (Gives rich village depth!)
    const horizonRingGeo = new THREE.DodecahedronGeometry(1.4, 0);
    const horizonRingMat = new THREE.MeshStandardMaterial({ color: 0x164226, roughness: 0.92 });
    const horizonInst = new THREE.InstancedMesh(horizonRingGeo, horizonRingMat, 36);
    const hDummy = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 17.5 + (i % 3) * 2.2;
      hDummy.position.set(Math.cos(a) * r, 0.55 + (i % 2) * 0.25, Math.sin(a) * r);
      hDummy.scale.set(1.5 + (i % 2) * 0.6, 1.0 + (i % 3) * 0.35, 1.4);
      hDummy.updateMatrix();
      horizonInst.setMatrixAt(i, hDummy.matrix);
    }
    scene.add(horizonInst);

    // Compacted Earth Farm Road with Border Curbs for Tractor
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 2.05),
      new THREE.MeshStandardMaterial({ map: soilTex, color: 0xa17c56, roughness: 0.95 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.024, 2.45);
    road.receiveShadow = true;
    scene.add(road);

    // --- Realistic Animated Water Shader (Irrigation Canal & Rice Paddy Water) ---
    const waterUniforms = {
      uTime: { value: 0 },
      uBaseColor: { value: new THREE.Color(0x0369a1) },
      uHighlightColor: { value: new THREE.Color(0xbae6fd) },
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
          vec3 col = mix(uBaseColor, uHighlightColor, shimmer * 0.48);
          gl_FragColor = vec4(col, 0.84);
        }
      `
    });

    // Concrete Irrigation Channel + Solar Pump Station
    const channelBed = new THREE.Mesh(
      new THREE.BoxGeometry(18.8, 0.14, 0.92),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 })
    );
    channelBed.position.set(0, 0.02, 0.25);
    const channelWater = new THREE.Mesh(new THREE.PlaneGeometry(18.4, 0.66, 28, 4), waterShaderMat);
    channelWater.rotation.x = -Math.PI / 2;
    channelWater.position.set(0, 0.102, 0.25);
    scene.add(channelBed, channelWater);

    const pumpHouse = new THREE.Group();
    pumpHouse.position.set(-8.6, 0.05, 0.25);
    const pumpBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.85), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    pumpBody.position.y = 0.36;
    pumpBody.castShadow = profile.shadows;
    const pumpPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }));
    pumpPipe.rotation.z = Math.PI / 2;
    pumpPipe.position.set(0.65, 0.22, 0);
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.2, 0.05, 0.9),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.6, roughness: 0.2 })
    );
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
    const sprinklerNozzles = [[-4.0, 5.4], [1.6, 5.4], [5.8, -2.8]];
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

    // --- Realistic Multi-Blade Crops Built with InstancedMesh + Raised Field Bunds (আইল) ---
    let cropInstancedMeshes = [];
    const windTargets = [];

    function addFieldBundFrame(cx, cz, w, d) {
      const bundMat = new THREE.MeshStandardMaterial({ map: soilTex, color: 0x5c3e26, roughness: 0.94 });
      const h = 0.18, th = 0.22;
      const n = new THREE.Mesh(new THREE.BoxGeometry(w + th, h, th), bundMat);
      n.position.set(cx, h / 2, cz - d / 2);
      const s = n.clone(); s.position.z = cz + d / 2;
      const e = new THREE.Mesh(new THREE.BoxGeometry(th, h, d + th), bundMat);
      e.position.set(cx + w / 2, h / 2, cz);
      const wMesh = e.clone(); wMesh.position.x = cx - w / 2;
      [n, s, e, wMesh].forEach((b) => { b.receiveShadow = true; scene.add(b); cropInstancedMeshes.push(b); });
    }

    function createCurvedBladeGeometry() {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.06, 0.35, 0),
        new THREE.Vector3(0.18, 0.68, 0),
        new THREE.Vector3(0.32, 0.52, 0)
      ]);
      return new THREE.TubeGeometry(curve, 6, 0.022, 4, false);
    }

    function buildCropFields(mult) {
      cropInstancedMeshes.forEach((m) => {
        scene.remove(m);
        if (m.geometry) m.geometry.dispose();
        if (m.material && m.material !== waterShaderMat) m.material.dispose();
      });
      cropInstancedMeshes = [];
      windTargets.length = 0;

      // 1. Flooded Rice Paddy Plot (Left-Front) with Bunds & Water Shader + Clustered Curved Blades
      addFieldBundFrame(-4.5, 6.0, 6.8, 4.6);
      const paddyWaterPlane = new THREE.Mesh(new THREE.PlaneGeometry(6.7, 4.5, 20, 12), waterShaderMat);
      paddyWaterPlane.rotation.x = -Math.PI / 2;
      paddyWaterPlane.position.set(-4.5, 0.065, 6.0);
      tagInteractive(paddyWaterPlane, {
        id: 'rice',
        title: '🌾 বোরো/আমন ধান ক্ষেত',
        subtitle: 'প্লাবিত জমি • স্বাস্থ্য স্কোর ৯৪% • সবুজ কুশি ও সোনালি ধানের শীষ',
        actionLabel: '🌾 ধান ৩ডি ভিউ ও পরামর্শ',
        onAction: () => { if (typeof openFeature === 'function') openFeature('অন্যান্য ফসলের তথ্য'); }
      });
      scene.add(paddyWaterPlane);
      cropInstancedMeshes.push(paddyWaterPlane);

      const paddyClumpCount = Math.max(40, Math.floor(170 * mult));
      const bladeGeo = createCurvedBladeGeometry();
      const riceLeafMat = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.48 });
      const riceMesh = new THREE.InstancedMesh(bladeGeo, riceLeafMat, paddyClumpCount);
      riceMesh.castShadow = profile.shadows;
      const panicleGeo = new THREE.SphereGeometry(0.045, 6, 5);
      panicleGeo.scale(1.6, 0.7, 0.7);
      const panicleMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
      const panicleMesh = new THREE.InstancedMesh(panicleGeo, panicleMat, Math.floor(paddyClumpCount * 0.55));
      const dummy = new THREE.Object3D();

      for (let i = 0; i < paddyClumpCount; i++) {
        const tuft = Math.floor(i / 3);
        const sub = i % 3;
        const totalTufts = Math.ceil(paddyClumpCount / 3);
        const col = tuft % 9;
        const row = Math.floor(tuft / 9);
        const rx = -7.3 + (col / 8) * 5.6 + (Math.random() - 0.5) * 0.18;
        const rz = 4.1 + (row / Math.max(1, Math.ceil(totalTufts / 9) - 1)) * 3.8 + (Math.random() - 0.5) * 0.16;
        const sy = 0.8 + Math.random() * 0.32;
        const ry = (sub / 3) * Math.PI * 2 + tuft * 0.6;
        dummy.position.set(rx, 0.06, rz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, ry, 0);
        dummy.updateMatrix();
        riceMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: riceMesh, idx: i, x: rx, y: 0.06, z: rz, s: sy, baseRot: ry });

        if (i < panicleMesh.count) {
          dummy.position.set(rx + Math.cos(-ry) * 0.2, 0.62 * sy, rz + Math.sin(-ry) * 0.2);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, ry, -0.45);
          dummy.updateMatrix();
          panicleMesh.setMatrixAt(i, dummy.matrix);
        }
      }
      scene.add(riceMesh, panicleMesh);
      cropInstancedMeshes.push(riceMesh, panicleMesh);

      // 2. Golden Wheat Plot (Center-Front) with Furrowed Soil + Golden Spikelets
      addFieldBundFrame(2.4, 6.0, 5.8, 4.6);
      const wheatBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.7, 0.1, 4.5),
        new THREE.MeshStandardMaterial({ map: soilTex, color: 0x6b4b30, roughness: 0.94 })
      );
      wheatBed.position.set(2.4, 0.03, 6.0);
      wheatBed.receiveShadow = true;
      tagInteractive(wheatBed, {
        id: 'wheat',
        title: '🌾 সোনালি গম ক্ষেত',
        subtitle: 'দোআঁশ মাটি • রবি মৌসুম • গমের সোনালি শীষ পরিপক্ক পর্যায়ে',
        actionLabel: '🌾 গম চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('wheat'); }, 150); } }
      });
      scene.add(wheatBed);
      cropInstancedMeshes.push(wheatBed);

      const wheatCount = Math.max(36, Math.floor(140 * mult));
      const wStalkGeo = new THREE.CylinderGeometry(0.016, 0.026, 0.85, 5);
      wStalkGeo.translate(0, 0.42, 0);
      const wStalkMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55 });
      const wStalkMesh = new THREE.InstancedMesh(wStalkGeo, wStalkMat, wheatCount);
      wStalkMesh.castShadow = profile.shadows;
      const wEarGeo = new THREE.ConeGeometry(0.052, 0.26, 6);
      const wEarMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35 });
      const wEarMesh = new THREE.InstancedMesh(wEarGeo, wEarMat, wheatCount);

      for (let i = 0; i < wheatCount; i++) {
        const wx = -0.15 + ((i % 14) / 13) * 5.1 + (Math.random() - 0.5) * 0.14;
        const wz = 4.1 + (Math.floor(i / 14) / Math.max(1, Math.ceil(wheatCount / 14) - 1)) * 3.8;
        const sy = 0.85 + Math.random() * 0.25;
        dummy.position.set(wx, 0.07, wz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, Math.random() * Math.PI, 0);
        dummy.updateMatrix();
        wStalkMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: wStalkMesh, idx: i, x: wx, y: 0.07, z: wz, s: sy, baseRot: dummy.rotation.y });

        dummy.position.set(wx, 0.88 * sy, wz);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, dummy.rotation.y, 0.18);
        dummy.updateMatrix();
        wEarMesh.setMatrixAt(i, dummy.matrix);
      }
      scene.add(wStalkMesh, wEarMesh);
      cropInstancedMeshes.push(wStalkMesh, wEarMesh);

      // 3. Tall Leafy Corn Field (Right-Back) with Broad Leaves & Golden Cobs
      addFieldBundFrame(5.6, -3.2, 6.0, 4.8);
      const cornBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.9, 0.1, 4.7),
        new THREE.MeshStandardMaterial({ map: soilTex, color: 0x4b321e, roughness: 0.94 })
      );
      cornBed.position.set(5.6, 0.03, -3.2);
      cornBed.receiveShadow = true;
      tagInteractive(cornBed, {
        id: 'corn',
        title: '🌽 হাইব্রিড ভুট্টা ক্ষেত',
        subtitle: 'উচ্চফলনশীল বারি ভুট্টা • ফলন ৮-১০ টন/হেক্টর',
        actionLabel: '🌽 ভুট্টা চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('corn'); }, 150); } }
      });
      scene.add(cornBed);
      cropInstancedMeshes.push(cornBed);

      const cornCount = Math.max(20, Math.floor(48 * mult));
      const cornStalkGeo = new THREE.CylinderGeometry(0.038, 0.06, 1.55, 6);
      cornStalkGeo.translate(0, 0.77, 0);
      const cornMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.55 });
      const cornMesh = new THREE.InstancedMesh(cornStalkGeo, cornMat, cornCount);
      cornMesh.castShadow = profile.shadows;
      const cobGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.24, 7);
      const cobMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 });
      const cobMesh = new THREE.InstancedMesh(cobGeo, cobMat, cornCount);

      for (let i = 0; i < cornCount; i++) {
        const cx = 3.1 + (i % 8) * 0.72;
        const cz = -5.1 + Math.floor(i / 8) * 0.74;
        const sy = 0.88 + Math.random() * 0.24;
        dummy.position.set(cx, 0.07, cz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, (i * 0.9) % Math.PI, 0);
        dummy.updateMatrix();
        cornMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: cornMesh, idx: i, x: cx, y: 0.07, z: cz, s: sy, baseRot: dummy.rotation.y });

        dummy.position.set(cx + 0.09, 0.82 * sy, cz);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, 0, -0.42);
        dummy.updateMatrix();
        cobMesh.setMatrixAt(i, dummy.matrix);
      }
      scene.add(cornMesh, cobMesh);
      cropInstancedMeshes.push(cornMesh, cobMesh);
    }
    buildCropFields(profile.cropMultiplier);

    // --- Detailed Glass Greenhouse with Internal Raised Planters & Grow Lighting ---
    const greenhouse = new THREE.Group();
    greenhouse.position.set(0.1, 0.05, -3.7);
    const ghFoundation = new THREE.Mesh(
      new THREE.BoxGeometry(4.1, 0.28, 3.1),
      new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88 })
    );
    ghFoundation.position.y = 0.14;
    const ghFrameMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.45, roughness: 0.3 });
    const ghGlassMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.32,
      roughness: 0.08,
      metalness: 0.18
    });
    const ghBody = new THREE.Mesh(new THREE.BoxGeometry(3.9, 1.45, 2.9), ghGlassMat);
    ghBody.position.y = 0.98;
    const ghRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 3.92, 14, 1, false, 0, Math.PI), ghGlassMat);
    ghRoof.rotation.z = Math.PI / 2;
    ghRoof.rotation.y = Math.PI / 2;
    ghRoof.position.y = 1.7;
    for (let r = -1.8; r <= 1.81; r += 0.9) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.038, 6, 18, Math.PI), ghFrameMat);
      rib.position.set(r, 1.7, 0);
      rib.rotation.y = Math.PI / 2;
      greenhouse.add(rib);
    }
    // Internal leafy planter benches + tomatoes inside greenhouse
    [-0.58, 0.58].forEach((bz) => {
      const tray = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.28, 0.72), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 }));
      tray.position.set(0, 0.42, bz);
      const plants = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.34, 0.56), new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 }));
      plants.position.set(0, 0.7, bz);
      greenhouse.add(tray, plants);
    });
    greenhouse.add(ghFoundation, ghBody, ghRoof);
    addContactShadow(0.1, -3.7, 5.2, 4.0);
    tagInteractive(greenhouse, {
      id: 'greenhouse',
      title: '🏡 স্মার্ট গ্লাস গ্রিনহাউস',
      subtitle: 'স্বয়ংক্রিয় তাপমাত্রা ও আর্দ্রতা নিয়ন্ত্রণ • উচ্চমূল্যের সবজি ও চারা উৎপাদন',
      actionLabel: '🥬 সবজি চাষ পদ্ধতি দেখুন',
      onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('vegetable'); }, 150); } }
    });
    scene.add(greenhouse);

    // --- Detailed Bangladeshi Khamarbari (Farmhouse with Veranda, Tin Roof, Warm Windows & Fence) ---
    const farmhouse = new THREE.Group();
    farmhouse.position.set(-5.8, 0.05, -4.0);
    const brickPlinth = new THREE.Mesh(
      new THREE.BoxGeometry(3.8, 0.24, 3.3),
      new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.9 })
    );
    brickPlinth.position.set(0, 0.12, 0.25);
    const houseWall = new THREE.Mesh(
      new THREE.BoxGeometry(3.3, 1.65, 2.35),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.84 })
    );
    houseWall.position.y = 1.04;
    houseWall.castShadow = profile.shadows;
    const tinRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.65, 1.12, 4),
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.45, metalness: 0.28 })
    );
    tinRoof.position.y = 2.4;
    tinRoof.rotation.y = Math.PI / 4;
    tinRoof.castShadow = profile.shadows;
    // Veranda Pillars & Wood Door
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.7 });
    [-1.4, 0, 1.4].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.08, 1.6, 8), pillarMat);
      pil.position.set(px, 1.0, 1.68);
      farmhouse.add(pil);
    });
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.25, 0.08), new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.78 }));
    door.position.set(-0.55, 0.86, 1.18);
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.35 });
    const houseWin = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.56), winMat);
    houseWin.position.set(0.65, 1.05, 1.19);
    // Warm Veranda Hanging Lantern
    const lantern = new THREE.Mesh(
      new THREE.SphereGeometry(0.11, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xfde047, emissive: 0xf59e0b, emissiveIntensity: 0.9 })
    );
    lantern.position.set(0, 1.68, 1.55);
    farmhouse.add(brickPlinth, houseWall, tinRoof, door, houseWin, lantern);
    addContactShadow(-5.8, -4.0, 4.9, 4.2);
    scene.add(farmhouse);

    // --- Lush Realistic Bangladeshi Village Trees (Coconut Palms + Multi-Cluster Mango Trees) ---
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.94 });
    const leafRichMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.68 });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.65 });
    const treeCrowns = [];

    function addMangoTree(x, z, scale = 1.0, idx = 0) {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      tr.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.25, 1.45, 8), trunkMat);
      trunk.position.y = 0.72;
      trunk.castShadow = profile.shadows;
      const canopy = new THREE.Group();
      canopy.position.y = 1.8;
      [[0, 0.25, 0, 0.82], [-0.52, -0.05, 0.32, 0.62], [0.55, -0.08, -0.22, 0.64], [0.1, 0.0, 0.52, 0.58], [-0.18, 0.1, -0.48, 0.56]].forEach(([cx, cy, cz, cr], k) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), k % 2 === 0 ? leafRichMat : leafLightMat);
        puff.position.set(cx, cy, cz);
        puff.castShadow = profile.shadows;
        canopy.add(puff);
      });
      tr.add(trunk, canopy);
      scene.add(tr);
      addContactShadow(x, z, 2.5 * scale, 2.5 * scale);
      treeCrowns.push({ mesh: canopy, phase: idx * 1.4 });
    }

    function addCoconutPalm(x, z, idx = 0) {
      const palm = new THREE.Group();
      palm.position.set(x, 0, z);
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0, 0, 0),
        new THREE.Vector3(0.18, 1.4, 0.08),
        new THREE.Vector3(0.32, 2.9, 0.14)
      ]);
      const pTrunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.11, 7, false), trunkMat);
      pTrunk.castShadow = profile.shadows;
      const crown = new THREE.Group();
      crown.position.set(0.32, 2.9, 0.14);
      for (let f = 0; f < 7; f++) {
        const ang = (f / 7) * Math.PI * 2;
        const frondCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0, 0),
          new THREE.Vector3(Math.cos(ang) * 0.65, 0.28, Math.sin(ang) * 0.65),
          new THREE.Vector3(Math.cos(ang) * 1.35, -0.25, Math.sin(ang) * 1.35)
        ]);
        const frond = new THREE.Mesh(new THREE.TubeGeometry(frondCurve, 6, 0.065, 4, false), leafRichMat);
        crown.add(frond);
      }
      palm.add(pTrunk, crown);
      scene.add(palm);
      addContactShadow(x, z, 1.9, 1.9);
      treeCrowns.push({ mesh: crown, phase: idx * 1.1 });
    }

    addMangoTree(-9.0, -5.8, 1.1, 0);
    addCoconutPalm(-8.6, 1.6, 1);
    addMangoTree(9.1, -5.5, 1.05, 2);
    addCoconutPalm(9.0, 4.4, 3);
    addMangoTree(-2.7, -7.2, 0.95, 4);
    addCoconutPalm(3.8, -6.9, 5);
    addMangoTree(-8.8, 7.6, 0.9, 6);

    // --- Automated Weather Station Tower (Spinning Anemometer Cups) ---
    const weatherStation = new THREE.Group();
    weatherStation.position.set(-2.5, 0.05, -2.5);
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

    // --- Smart Farmer with Traditional Hat (মাথাল) + Glowing Tablet ---
    const farmer = new THREE.Group();
    farmer.position.set(-1.55, 0.05, 1.15);
    const lungi = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.76, 10), new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.8 }));
    lungi.position.y = 0.38;
    const panjabi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 }));
    panjabi.position.y = 1.06;
    panjabi.castShadow = profile.shadows;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.185, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc68b59, roughness: 0.65 }));
    head.position.y = 1.54;
    const mathalHat = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.18, 14), new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.85 }));
    mathalHat.position.y = 1.7;
    const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.26), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    gamcha.position.set(-0.2, 1.12, 0);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.85 })
    );
    tablet.position.set(0.18, 1.12, 0.32);
    tablet.rotation.x = -0.55;
    farmer.add(lungi, panjabi, head, mathalHat, gamcha, tablet);
    addContactShadow(-1.55, 1.15, 1.4, 1.4);
    tagInteractive(farmer, {
      id: 'farmer',
      title: '👨‍🌾 স্মার্ট কৃষক (ডিজিটাল ট্যাবলেট সহ)',
      subtitle: 'মাঠের লাইভ সেন্সর ও আবহাওয়া মনিটরিং',
      actionLabel: '👨‍🌾 কৃষক প্রোফাইল খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('কৃষক প্রোফাইল'); }
    });
    scene.add(farmer);

    // --- Detailed Quadcopter Agricultural Spray & Monitoring Drone ---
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
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = Math.atan2(az, ax);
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
    const sprayPoints = new THREE.Points(
      sprayGeo,
      new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.065, transparent: true, opacity: 0.72 })
    );
    drone.add(sprayPoints);

    tagInteractive(drone, {
      id: 'drone',
      title: '🛸 এগ্রো-স্প্রে ও AI স্ক্যানার ড্রোন',
      subtitle: 'ধানের রোগ স্ক্যানিং ও স্বয়ংক্রিয় জৈব কীটনাশক স্প্রে চলমান',
      actionLabel: '🔬 AI রোগ স্ক্যানার খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('রোগ-বালাই'); }
    });
    scene.add(drone);

    // --- Realistic Multi-Part Agricultural Tractor + Exhaust + Harrow Plow ---
    const tractor = new THREE.Group();
    tractor.position.set(-7.5, 0.05, 2.45);
    const engineHood = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 0.52, 0.68),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.22 })
    );
    engineHood.position.set(0.32, 0.54, 0);
    engineHood.castShadow = profile.shadows;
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
    // Plow Attachment behind tractor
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

    // --- Soaring Village Birds (Gentle Glide Across Horizon) ---
    const birds = [];
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
    for (let b = 0; b < 5; b++) {
      const bg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat);
      wingL.position.x = -0.14;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat);
      wingR.position.x = 0.14;
      bg.add(wingL, wingR);
      bg.position.set(-6 + b * 0.95, 6.2 + (b % 2) * 0.35, -8 - Math.abs(b - 2) * 0.6);
      scene.add(bg);
      birds.push({ grp: bg, wL: wingL, wR: wingR, phase: b * 0.8 });
    }

    // --- Multi-Puff Soft Clouds ---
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

    // --- Rain Particle System ---
    const rainCount = profile.rainCount;
    const rainGeo = new THREE.BufferGeometry();
    const rainPos = new Float32Array(rainCount * 3);
    for (let i = 0; i < rainCount; i++) {
      rainPos[i * 3] = (Math.random() - 0.5) * 24;
      rainPos[i * 3 + 1] = Math.random() * 14;
      rainPos[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    const rainPoints = new THREE.Points(
      rainGeo,
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.11, transparent: true, opacity: 0.74 })
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    // --- Atmosphere Controls (4 Time Modes + 4 Weather Modes) ---
    let timeMode = 'morning';
    let weatherMode = 'sunny';
    let cameraMode = 'overview';
    let irrigationOn = true;
    let windStrength = 1.0;

    function applyAtmosphere() {
      const TIME_CFG = {
        morning: { top: 0x134e6f, hor: 0xfde68a, glow: 0xf97316, sun: [16, 10, -18], int: 1.42, hemi: 0.78, fog: 0x214a34, night: 0, lamp: 0.35, win: 0.35 },
        afternoon: { top: 0x0284c7, hor: 0xbae6fd, glow: 0xfef08a, sun: [5, 22, 8], int: 1.55, hemi: 0.9, fog: 0x164a35, night: 0, lamp: 0.0, win: 0.05 },
        evening: { top: 0x3b0764, hor: 0xf97316, glow: 0xef4444, sun: [-16, 6, -12], int: 1.08, hemi: 0.55, fog: 0x261d2f, night: 0.35, lamp: 1.1, win: 1.1 },
        night: { top: 0x020617, hor: 0x0f172a, glow: 0x38bdf8, sun: [-8, 16, -12], int: 0.42, hemi: 0.32, fog: 0x06140e, night: 1.0, lamp: 1.9, win: 1.5 }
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
      greenhouseGlow.intensity = tCfg.night > 0.2 ? 1.2 : 0.25;

      rainPoints.visible = weatherMode === 'rainy';
      if (weatherMode === 'cloudy') {
        cloudMat.color.setHex(0xcbd5e1);
        sunLight.intensity *= 0.65;
        scene.fog.density = 0.022;
        windStrength = 1.25;
        groundMat.roughness = 0.86;
      } else if (weatherMode === 'rainy') {
        cloudMat.color.setHex(0x64748b);
        sunLight.intensity *= 0.48;
        scene.fog.density = 0.028;
        windStrength = 1.6;
        groundMat.roughness = 0.34;
      } else if (weatherMode === 'windy') {
        cloudMat.color.setHex(0xf8fafc);
        scene.fog.density = 0.016;
        windStrength = 2.5;
        groundMat.roughness = 0.9;
      } else {
        cloudMat.color.setHex(0xffffff);
        scene.fog.density = 0.015;
        windStrength = 1.0;
        groundMat.roughness = 0.9;
      }
    }
    applyAtmosphere();

    // --- Raycasting for Object Clicks ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    canvas.addEventListener('pointerdown', (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    });

    canvas.addEventListener('pointerup', (e) => {
      const moveDist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (moveDist > 6) return;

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

    // --- Camera Presets & GSAP Guided Farm Tour ---
    function setCameraView(mode) {
      cameraMode = mode;
      const VIEWS = {
        overview: { pos: [9.8, 4.9, 13.4], target: [-0.2, 0.85, 0.8] },
        field: { pos: [-1.2, 2.7, 10.1], target: [-1.0, 0.45, 5.6] },
        greenhouse: { pos: [3.3, 3.3, 1.8], target: [-0.2, 1.0, -3.6] }
      };
      const v = VIEWS[mode];
      if (!v) return;
      if (typeof gsap !== 'undefined') {
        gsap.to(camera.position, { x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: 1.25, ease: 'power2.out' });
        if (controls) {
          gsap.to(controls.target, { x: v.target[0], y: v.target[1], z: v.target[2], duration: 1.25, ease: 'power2.out' });
        }
      } else {
        camera.position.set(v.pos[0], v.pos[1], v.pos[2]);
        if (controls) controls.target.set(v.target[0], v.target[1], v.target[2]);
      }
    }

    function playGuidedTour() {
      if (typeof gsap === 'undefined') {
        setCameraView('field');
        return;
      }
      cameraMode = 'tour';
      const tl = gsap.timeline({ onComplete: () => { cameraMode = 'overview'; } });
      tl.to(camera.position, { x: -1.8, y: 2.8, z: 10.2, duration: 1.8, ease: 'power1.inOut' })
        .to(controls.target, { x: -2.2, y: 0.5, z: 5.8, duration: 1.8, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 4.4, y: 3.4, z: 2.1, duration: 2.0, ease: 'power1.inOut' })
        .to(controls.target, { x: 0.0, y: 1.1, z: -3.5, duration: 2.0, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 9.8, y: 4.9, z: 13.4, duration: 2.0, ease: 'power2.out' })
        .to(controls.target, { x: -0.2, y: 0.85, z: 0.8, duration: 2.0, ease: 'power2.out' }, '<');
    }

    // --- Smooth 60fps Animation Loop ---
    const tempDummy = new THREE.Object3D();

    function animate() {
      requestAnimationFrame(animate);
      if (perf.isPaused()) return;

      const t = performance.now() * 0.001;
      const motionScale = perf.isReducedMotion() ? 0.15 : 1.0;

      // Update Water Shader Time
      waterUniforms.uTime.value = t * motionScale;
      waterUniforms.uFlowSpeed.value = irrigationOn ? 1.1 : 0.15;

      // Crops wind sway via InstancedMesh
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

      // Drone flight + spinning rotors + spray particles
      drone.position.x = Math.sin(t * 0.52 * motionScale) * 5.1;
      drone.position.z = 2.4 + Math.cos(t * 0.38 * motionScale) * 4.1;
      drone.position.y = 3.15 + Math.sin(t * 2.4) * 0.15;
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
        camera.position.lerp(new THREE.Vector3(drone.position.x + 2.8, drone.position.y + 1.6, drone.position.z + 3.2), 0.08);
        controls.target.lerp(drone.position, 0.12);
      }

      // Tractor movement + spinning wheels + flashing amber beacon
      tractor.position.x += 0.017 * motionScale;
      if (tractor.position.x > 8.6) tractor.position.x = -8.6;
      tractorWheels.forEach((w) => { w.rotation.z -= 0.05 * motionScale; });
      beacon.visible = Math.floor(t * 3) % 2 === 0;

      // Weather Station Spinning Anemometer
      spinner.rotation.y += 0.055 * windStrength * motionScale;

      // Animated Irrigation Sprinklers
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

      // Drifting Clouds & Gliding Birds
      for (let c = 0; c < clouds.length; c++) {
        clouds[c].mesh.position.x += clouds[c].speed * windStrength * motionScale;
        if (clouds[c].mesh.position.x > 24) clouds[c].mesh.position.x = -24;
      }
      for (let b = 0; b < birds.length; b++) {
        const bd = birds[b];
        bd.grp.position.x += 0.025 * motionScale;
        if (bd.grp.position.x > 16) bd.grp.position.x = -16;
        const flap = Math.sin(t * 7.5 + bd.phase) * 0.45;
        bd.wL.rotation.z = flap;
        bd.wR.rotation.z = -flap;
      }

      // Subtle Tree Canopy Breeze
      for (let i = 0; i < treeCrowns.length; i++) {
        const tc = treeCrowns[i];
        tc.mesh.rotation.z = Math.sin(t * 0.85 * windStrength + tc.phase) * 0.028 * motionScale;
      }

      // Rain Particles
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
      setTimeMode(mode) {
        timeMode = mode;
        applyAtmosphere();
      },
      setWeatherMode(mode) {
        weatherMode = mode;
        applyAtmosphere();
      },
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
