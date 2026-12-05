// =========================================================================
// Smart Farming Bangladesh - Master Realism 3D Village & Crop Panorama
// Features:
// 1. Dynamic Sun & Moon Celestial Arc + Fireflies (night) + Pathway Lanterns
// 2. Unmistakable Rice (water+panicles), Wheat (amber spikes), & Corn (broad leaves+cobs+tassels)
// 3. Detailed Rural Homestead (tin roof, front steps, haystack, clay pots) + Banyan aerial roots + serrated Palms
// 4. Articulated Farmers (planting rice, walking with grain basket, inspecting greenhouse with tablet)
// 5. Toggleable Sleek Floating 3D Badges + Hover Tooltip + Procedural PBR Bump Textures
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
    scene.fog = new THREE.FogExp2(0x214a34, 0.0145);

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 175);
    camera.position.set(8.6, 4.15, 11.2);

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
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.minDistance = 4.6;
      controls.maxDistance = 24;
      controls.target.set(-0.2, 0.9, 1.1);
      controls.update();
    }

    // --- Procedural PBR Diffuse & Bump Textures ---
    function createNoiseBumpTexture(base = 128, spread = 70, repX = 4, repY = 4) {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const img = g.createImageData(128, 128);
      for (let i = 0; i < img.data.length; i += 4) {
        const v = Math.max(0, Math.min(255, base + (Math.random() - 0.5) * spread));
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repX, repY);
      return tex;
    }

    function createMeadowTexture() {
      const c = document.createElement('canvas');
      c.width = 256; c.height = 256;
      const g = c.getContext('2d');
      g.fillStyle = '#255c2e';
      g.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 2400; i++) {
        const s = Math.random();
        g.fillStyle = s > 0.65 ? 'rgba(101,163,13,0.34)' : s > 0.3 ? 'rgba(21,128,61,0.36)' : 'rgba(15,48,22,0.4)';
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
      g.fillStyle = '#573921';
      g.fillRect(0, 0, 256, 256);
      for (let y = 0; y < 256; y += 12) {
        g.fillStyle = y % 24 === 0 ? 'rgba(30,17,8,0.52)' : 'rgba(132,90,52,0.28)';
        g.fillRect(0, y, 256, 6);
      }
      for (let i = 0; i < 850; i++) {
        g.fillStyle = 'rgba(0,0,0,0.22)';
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
        g.fillStyle = 'rgba(255,255,255,0.24)';
        g.fillRect(x, 0, 2, 128);
        g.fillStyle = 'rgba(0,0,0,0.28)';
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
        for (let x = off; x < 128; x += 32) g.fillRect(x, y, 2, 16);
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
      g.fillStyle = c1; g.fillRect(0, 0, 64, 64);
      g.fillStyle = c2;
      for (let i = 0; i < 64; i += 16) { g.fillRect(i, 0, 3, 64); g.fillRect(0, i, 64, 3); }
      const tex = new THREE.CanvasTexture(c);
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      return tex;
    }

    function createSoftContactShadowTexture() {
      const c = document.createElement('canvas');
      c.width = 128; c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(2, 12, 6, 0.62)');
      grad.addColorStop(0.55, 'rgba(2, 12, 6, 0.25)');
      grad.addColorStop(1, 'rgba(2, 12, 6, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }

    const meadowTex = createMeadowTexture();
    const soilTex = createFurrowedSoilTexture();
    const barkBump = createNoiseBumpTexture(110, 95, 2, 4);
    const leafBump = createNoiseBumpTexture(135, 65, 2, 2);
    const fabricBump = createNoiseBumpTexture(130, 45, 3, 3);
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

    // --- Sleek Minimalist Floating 3D Plot & Role Badges (Toggleable) ---
    const sceneBadges = [];
    let labelsVisible = true;
    function createFloatingTag(title, sub, x, y, z, scaleW = 2.25) {
      const c = document.createElement('canvas');
      c.width = 360; c.height = 96;
      const g = c.getContext('2d');
      g.fillStyle = 'rgba(4, 20, 13, 0.84)';
      g.strokeStyle = 'rgba(74, 222, 128, 0.88)';
      g.lineWidth = 3.5;
      g.beginPath();
      g.roundRect(8, 8, 344, 80, 18);
      g.fill();
      g.stroke();

      g.fillStyle = '#4ade80';
      g.font = 'bold 28px Hind Siliguri, Segoe UI, sans-serif';
      g.textAlign = 'center';
      g.fillText(title, 180, 44);

      g.fillStyle = '#fef08a';
      g.font = '20px Hind Siliguri, Segoe UI, sans-serif';
      g.fillText(sub, 180, 74);

      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthTest: false })
      );
      sp.position.set(x, y, z);
      sp.scale.set(scaleW, scaleW * 0.27, 1);
      scene.add(sp);
      sceneBadges.push(sp);
      return sp;
    }

    // --- 1. Atmospheric Sky Dome + Visible 3D Sun & Moon Celestial Arc + Fireflies ---
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x1e4e6e) },
      horizonColor: { value: new THREE.Color(0xfdba74) },
      sunGlowColor: { value: new THREE.Color(0xf97316) },
      sunDir: { value: new THREE.Vector3(0.65, 0.25, -0.7).normalize() },
      nightFactor: { value: 0.0 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(84, 32, 18),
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
            vec3 col = mix(horizonColor, topColor, pow(h, 0.56));
            float s = max(dot(d, sunDir), 0.0);
            col += sunGlowColor * pow(s, 7.0) * (0.55 * (1.0 - nightFactor * 0.85));
            col += vec3(1.0, 0.96, 0.82) * pow(s, 110.0) * (1.0 * (1.0 - nightFactor * 0.75));
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    scene.add(skyDome);

    // Visible Glowing 3D Sun Orb + Soft Corona
    const sunOrbGroup = new THREE.Group();
    const sunOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.75, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.SphereGeometry(2.7, 20, 16),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.28 })
    );
    sunOrbGroup.add(sunOrb, sunHalo);
    scene.add(sunOrbGroup);

    // Visible Glowing Silver Moon Orb
    const moonOrbGroup = new THREE.Group();
    const moonOrb = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0xe2e8f0 })
    );
    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(1.9, 18, 14),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.2 })
    );
    moonOrbGroup.add(moonOrb, moonHalo);
    scene.add(moonOrbGroup);

    // Night Stars
    const starCount = 210;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const th = Math.random() * Math.PI * 2;
      const ph = Math.random() * Math.PI * 0.42;
      const r = 68;
      starPos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) + 7;
      starPos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.36, transparent: true, opacity: 0.0 })
    );
    scene.add(starPoints);

    // Glowing Night Fireflies over Fields (জোনাকি পোকা)
    const fireflyCount = 46;
    const fireflyGeo = new THREE.BufferGeometry();
    const fireflyPos = new Float32Array(fireflyCount * 3);
    for (let i = 0; i < fireflyCount; i++) {
      fireflyPos[i * 3] = (Math.random() - 0.5) * 16;
      fireflyPos[i * 3 + 1] = 0.45 + Math.random() * 1.4;
      fireflyPos[i * 3 + 2] = (Math.random() - 0.5) * 13;
    }
    fireflyGeo.setAttribute('position', new THREE.BufferAttribute(fireflyPos, 3));
    const fireflyMat = new THREE.PointsMaterial({ color: 0xd9f99d, size: 0.14, transparent: true, opacity: 0.0 });
    const fireflies = new THREE.Points(fireflyGeo, fireflyMat);
    fireflies.visible = false;
    scene.add(fireflies);

    // --- Lights ---
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x164026, 0.82);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffedd5, 1.5);
    sunLight.position.set(16, 10, -18);
    sunLight.castShadow = profile.shadows;
    sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 58;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    scene.add(sunLight);

    const farmLampLight = new THREE.PointLight(0xfbbf24, 0.35, 15);
    farmLampLight.position.set(-5.4, 2.3, -2.0);
    scene.add(farmLampLight);

    const greenhouseGlow = new THREE.PointLight(0xfde68a, 0.25, 7.5);
    greenhouseGlow.position.set(0.45, 1.2, -3.8);
    scene.add(greenhouseGlow);

    // Pathway Lantern Posts (auto-glow at evening & night!)
    const pathLampMats = [];
    const pathLampLights = [];
    [[-3.4, 2.0], [1.2, 2.0]].forEach(([lx, lz]) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.45, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      post.position.set(lx, 0.72, lz);
      const bulbMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.15 });
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 6), bulbMat);
      bulb.position.set(lx, 1.48, lz);
      const pLight = new THREE.PointLight(0xfbbf24, 0.0, 6.5);
      pLight.position.set(lx, 1.45, lz);
      scene.add(post, bulb, pLight);
      pathLampMats.push(bulbMat);
      pathLampLights.push(pLight);
    });

    // --- Interactive Pickable Objects ---
    const interactives = [];
    function tagInteractive(obj, meta) {
      obj.userData.interact = meta;
      interactives.push(obj);
    }

    // --- Sculpted Rural Bangladesh Terrain + Distant Village Treeline ---
    const groundGeo = new THREE.PlaneGeometry(76, 76, 36, 36);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i), gz = gPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      if (dist > 12.2) {
        const edge = Math.min(1, (dist - 12.2) / 14);
        gPos.setY(i, (Math.sin(gx * 0.2) * Math.cos(gz * 0.22) + 0.55) * edge * 1.45);
      }
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({
      map: meadowTex,
      bumpMap: meadowTex,
      bumpScale: 0.09,
      roughness: 0.9
    });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    const horizonInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1.45, 0),
      new THREE.MeshStandardMaterial({ color: 0x143d22, roughness: 0.92, bumpMap: leafBump, bumpScale: 0.06 }),
      36
    );
    const hDummy = new THREE.Object3D();
    for (let i = 0; i < 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const r = 18.8 + (i % 3) * 2.1;
      hDummy.position.set(Math.cos(a) * r, 0.55 + (i % 2) * 0.3, Math.sin(a) * r);
      hDummy.scale.set(1.5 + (i % 2) * 0.6, 1.0 + (i % 3) * 0.35, 1.4);
      hDummy.updateMatrix();
      horizonInst.setMatrixAt(i, hDummy.matrix);
    }
    scene.add(horizonInst);

    // Village Footpath & Farm Bund Road
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 1.85),
      new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 0.04, color: 0x9c7853, roughness: 0.95 })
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

    // --- Realistic Animated GLSL Water Shader (Canal & Flooded Rice Paddy) ---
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

    // Irrigation Canal & Solar Pump Station
    const channelBed = new THREE.Mesh(new THREE.BoxGeometry(19.2, 0.14, 0.85), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 }));
    channelBed.position.set(0, 0.02, 0.35);
    const channelWater = new THREE.Mesh(new THREE.PlaneGeometry(18.8, 0.6, 28, 4), waterShaderMat);
    channelWater.rotation.x = -Math.PI / 2;
    channelWater.position.set(0, 0.102, 0.35);
    scene.add(channelBed, channelWater);

    const pumpHouse = new THREE.Group();
    pumpHouse.position.set(-8.6, 0.05, 0.35);
    const pumpBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.72, 0.85), new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.4 }));
    pumpBody.position.y = 0.36; pumpBody.castShadow = profile.shadows;
    const pumpPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.7, roughness: 0.25 }));
    pumpPipe.rotation.z = Math.PI / 2; pumpPipe.position.set(0.65, 0.22, 0);
    const solarPanel = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.05, 0.9), new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.6, roughness: 0.2 }));
    solarPanel.position.set(0, 0.92, 0); solarPanel.rotation.x = 0.38;
    pumpHouse.add(pumpBody, pumpPipe, solarPanel);
    tagInteractive(pumpHouse, {
      id: 'irrigation',
      title: '💧 স্মার্ট সৌর সেচ ব্যবস্থা',
      subtitle: 'মাটির আর্দ্রতা ৬৪% • সোলার পাম্প ও স্বয়ংক্রিয় স্প্রিংকলার সেচ চালু/বন্ধ করা যাবে',
      actionLabel: '💧 সেচ চালু/বন্ধ টগল করুন',
      onAction: () => { if (global.HeroFarm3D) global.HeroFarm3D.toggleIrrigation(); }
    });
    scene.add(pumpHouse);

    const sprinklerCount = 125;
    const sprinklerGeo = new THREE.BufferGeometry();
    const sprinklerPos = new Float32Array(sprinklerCount * 3);
    const sprinklerNozzles = [[-5.0, 5.4], [0.6, 5.4], [6.2, 2.8]];
    for (let i = 0; i < sprinklerCount; i++) {
      const noz = sprinklerNozzles[i % sprinklerNozzles.length];
      sprinklerPos[i * 3] = noz[0] + (Math.random() - 0.5) * 2.4;
      sprinklerPos[i * 3 + 1] = 0.1 + Math.random() * 1.15;
      sprinklerPos[i * 3 + 2] = noz[1] + (Math.random() - 0.5) * 2.4;
    }
    sprinklerGeo.setAttribute('position', new THREE.BufferAttribute(sprinklerPos, 3));
    const sprinklerPoints = new THREE.Points(sprinklerGeo, new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.085, transparent: true, opacity: 0.88 }));
    scene.add(sprinklerPoints);

    // --- Helper Leaf Ribbon Builder ---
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

    // --- 2. THREE UNMISTAKABLE CROP PLOTS: ধান (Rice), গম (Wheat), ভুট্টা (Corn) ---
    let cropInstancedMeshes = [];
    const windTargets = [];

    function addFieldBundFrame(cx, cz, w, d) {
      const bundMat = new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 0.05, color: 0x5c3e26, roughness: 0.94 });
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

      // === PLOT 1: ধান ক্ষেত (Paddy Plot) [Front-Left] ===
      // Flooded water bed + slender bright-green arching leaves + drooping golden-yellow rice panicles
      addFieldBundFrame(-5.0, 5.4, 5.4, 4.2);
      const paddyWater = new THREE.Mesh(new THREE.PlaneGeometry(5.3, 4.1, 18, 12), waterShaderMat);
      paddyWater.rotation.x = -Math.PI / 2;
      paddyWater.position.set(-5.0, 0.068, 5.4);
      tagInteractive(paddyWater, {
        id: 'rice',
        title: '🌾 ধান ক্ষেত (বোরো / আমন)',
        subtitle: 'প্লাবিত পানির জমি • চিকন সবুজ পাতা ও ঝুঁকে থাকা সোনালি ধানের শিষ',
        actionLabel: '🌾 ধান ৩ডি ভিউ ও পরামর্শ',
        onAction: () => { if (typeof openFeature === 'function') openFeature('অন্যান্য ফসলের তথ্য'); }
      });
      scene.add(paddyWater);
      cropInstancedMeshes.push(paddyWater);

      const riceBlades = Math.max(84, Math.floor(240 * mult));
      const riceBladeGeo = createRibbonLeafGeometry(0.82, 0.085, 0.34, 0.48);
      const riceMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, bumpMap: leafBump, bumpScale: 0.02, roughness: 0.45, side: THREE.DoubleSide });
      const riceInst = new THREE.InstancedMesh(riceBladeGeo, riceMat, riceBlades);
      riceInst.castShadow = profile.shadows;
      const panGeo = new THREE.SphereGeometry(0.048, 6, 5);
      panGeo.scale(1.9, 0.72, 0.72);
      const panMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
      const panInst = new THREE.InstancedMesh(panGeo, panMat, Math.floor(riceBlades * 0.5));

      for (let i = 0; i < riceBlades; i++) {
        const tuft = Math.floor(i / 4);
        const sub = i % 4;
        const totalTufts = Math.ceil(riceBlades / 4);
        const col = tuft % 8;
        const row = Math.floor(tuft / 8);
        const rx = -7.2 + (col / 7) * 4.4 + (Math.random() - 0.5) * 0.14;
        const rz = 3.7 + (row / Math.max(1, Math.ceil(totalTufts / 8) - 1)) * 3.4 + (Math.random() - 0.5) * 0.14;
        const sy = 0.78 + Math.random() * 0.32;
        const ry = (sub / 4) * Math.PI * 2 + tuft * 0.5;
        dummy.position.set(rx, 0.06, rz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, ry, 0);
        dummy.updateMatrix();
        riceInst.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: riceInst, idx: i, x: rx, y: 0.06, z: rz, s: sy, baseRot: ry });

        if (i < panInst.count) {
          dummy.position.set(rx + Math.cos(-ry) * 0.24, 0.68 * sy, rz + Math.sin(-ry) * 0.24);
          dummy.scale.set(1, 1, 1);
          dummy.rotation.set(0, ry, -0.5);
          dummy.updateMatrix();
          panInst.setMatrixAt(i, dummy.matrix);
        }
      }
      scene.add(riceInst, panInst);
      cropInstancedMeshes.push(riceInst, panInst);

      // === PLOT 2: গম ক্ষেত (Wheat Plot) [Front-Center] ===
      // Dry furrowed golden-brown soil + upright densely packed amber-gold bearded wheat stalks
      addFieldBundFrame(0.8, 5.4, 5.2, 4.2);
      const wheatBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.1, 4.1),
        new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 0.055, color: 0x785032, roughness: 0.94 })
      );
      wheatBed.position.set(0.8, 0.03, 5.4);
      wheatBed.receiveShadow = true;
      tagInteractive(wheatBed, {
        id: 'wheat',
        title: '🌾 গম ক্ষেত (সোনালি শীষ)',
        subtitle: 'দোআঁশ মাটির সারি • ঘন সোনালি-বাদামি গমের শীষ বাতাসে দুলছে',
        actionLabel: '🌾 গম চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('wheat'); }, 150); } }
      });
      scene.add(wheatBed);
      cropInstancedMeshes.push(wheatBed);

      const wheatCount = Math.max(48, Math.floor(165 * mult));
      const wStalkGeo = new THREE.CylinderGeometry(0.015, 0.024, 0.92, 5);
      wStalkGeo.translate(0, 0.46, 0);
      const wStalkMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.55 });
      const wStalkInst = new THREE.InstancedMesh(wStalkGeo, wStalkMat, wheatCount);
      wStalkInst.castShadow = profile.shadows;
      const wEarGeo = new THREE.ConeGeometry(0.056, 0.3, 6);
      const wEarMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.35 });
      const wEarInst = new THREE.InstancedMesh(wEarGeo, wEarMat, wheatCount);

      for (let i = 0; i < wheatCount; i++) {
        const col = i % 15;
        const row = Math.floor(i / 15);
        const wx = -1.4 + (col / 14) * 4.4 + (Math.random() - 0.5) * 0.12;
        const wz = 3.7 + (row / Math.max(1, Math.ceil(wheatCount / 15) - 1)) * 3.4;
        const sy = 0.88 + Math.random() * 0.22;
        dummy.position.set(wx, 0.07, wz);
        dummy.scale.set(1, sy, 1);
        dummy.rotation.set(0, Math.random() * Math.PI, 0);
        dummy.updateMatrix();
        wStalkInst.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: wStalkInst, idx: i, x: wx, y: 0.07, z: wz, s: sy, baseRot: dummy.rotation.y });

        dummy.position.set(wx, 0.95 * sy, wz);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0, dummy.rotation.y, 0.14);
        dummy.updateMatrix();
        wEarInst.setMatrixAt(i, dummy.matrix);
      }
      scene.add(wStalkInst, wEarInst);
      cropInstancedMeshes.push(wStalkInst, wEarInst);

      // === PLOT 3: ভুট্টা ক্ষেত (Maize / Corn Plot) [Right Side] ===
      // Tall thick green stalks + broad alternating leaves + yellow-husked corn cobs + feathery top tassels
      addFieldBundFrame(6.2, 2.2, 5.2, 7.6);
      const cornBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.1, 0.1, 7.5),
        new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 0.06, color: 0x4b321e, roughness: 0.94 })
      );
      cornBed.position.set(6.2, 0.03, 2.2);
      cornBed.receiveShadow = true;
      tagInteractive(cornBed, {
        id: 'corn',
        title: '🌽 ভুট্টা ক্ষেত (মোচা ও ট্যাসেল সহ)',
        subtitle: 'লম্বা শক্ত কাণ্ড, চওড়া পাতা, হলুদ ভুট্টার মোচা ও শীর্ষে ফুল',
        actionLabel: '🌽 ভুট্টা চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('corn'); }, 150); } }
      });
      scene.add(cornBed);
      cropInstancedMeshes.push(cornBed);

      const cornCount = Math.max(24, Math.floor(45 * mult));
      const cornStalkGeo = new THREE.CylinderGeometry(0.044, 0.07, 1.75, 7);
      cornStalkGeo.translate(0, 0.87, 0);
      const cornStalkMat = new THREE.MeshStandardMaterial({ color: 0x15803d, bumpMap: leafBump, bumpScale: 0.02, roughness: 0.55 });
      const cornStalkInst = new THREE.InstancedMesh(cornStalkGeo, cornStalkMat, cornCount);
      cornStalkInst.castShadow = profile.shadows;

      const cornLeafGeo = createRibbonLeafGeometry(0.7, 0.19, 0.6, 0.58);
      const cornLeafMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, bumpMap: leafBump, bumpScale: 0.02, roughness: 0.48, side: THREE.DoubleSide });
      const cornLeafInst = new THREE.InstancedMesh(cornLeafGeo, cornLeafMat, cornCount * 4);

      const cobGeo = new THREE.CylinderGeometry(0.058, 0.07, 0.32, 8);
      const cobMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
      const cobInst = new THREE.InstancedMesh(cobGeo, cobMat, cornCount);
      const tasselGeo = new THREE.ConeGeometry(0.085, 0.26, 5);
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

        for (let l = 0; l < 4; l++) {
          const ly = (0.42 + l * 0.28) * sy;
          const la = (l / 4) * Math.PI * 2 + i * 0.6;
          dummy.position.set(cx, ly, cz);
          dummy.scale.set(1, 0.9, 1);
          dummy.rotation.set(0, la, 0);
          dummy.updateMatrix();
          cornLeafInst.setMatrixAt(lfIdx++, dummy.matrix);
        }

        dummy.position.set(cx + 0.12, 0.86 * sy, cz + 0.04);
        dummy.scale.set(1, 1, 1);
        dummy.rotation.set(0.15, 0, -0.52);
        dummy.updateMatrix();
        cobInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(cx, 1.82 * sy, cz);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        tasselInst.setMatrixAt(i, dummy.matrix);
      }
      scene.add(cornStalkInst, cornLeafInst, cobInst, tasselInst);
      cropInstancedMeshes.push(cornStalkInst, cornLeafInst, cobInst, tasselInst);
    }
    buildCropFields(profile.cropMultiplier);

    // --- 4. Detailed Rural Homestead (বাড়িঘর + সিঁড়ি + খড়ের গাদা + কলসি + বাঁশের বেড়া) ---
    const homestead = new THREE.Group();
    homestead.position.set(-5.6, 0.05, -3.9);

    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(7.3, 0.14, 5.2),
      new THREE.MeshStandardMaterial({ map: soilTex, bumpMap: soilTex, bumpScale: 0.04, color: 0x9c7b57, roughness: 0.95 })
    );
    courtyard.position.set(0.8, 0.07, 0.35);
    courtyard.receiveShadow = true;
    homestead.add(courtyard);

    // Main Chouchala Tin-Roof Village House
    const house1 = new THREE.Group();
    house1.position.set(-0.6, 0.14, -0.3);
    const brickPlinth1 = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.25, 2.75), new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 0.03, roughness: 0.9 }));
    brickPlinth1.position.y = 0.125;
    const hWall = new THREE.Mesh(new THREE.BoxGeometry(3.35, 1.65, 2.35), new THREE.MeshStandardMaterial({ map: fabricBump, bumpMap: fabricBump, bumpScale: 0.02, color: 0xfef3c7, roughness: 0.85 }));
    hWall.position.y = 1.05; hWall.castShadow = profile.shadows;
    const hRoof = new THREE.Mesh(new THREE.ConeGeometry(2.78, 1.18, 4), new THREE.MeshStandardMaterial({ map: roofTexRed, bumpMap: roofTexRed, bumpScale: 0.04, roughness: 0.42, metalness: 0.3 }));
    hRoof.position.y = 2.42; hRoof.rotation.y = Math.PI / 4; hRoof.castShadow = profile.shadows;
    const verandaRoof = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.08, 0.95), new THREE.MeshStandardMaterial({ map: roofTexRed, bumpMap: roofTexRed, bumpScale: 0.03, roughness: 0.45 }));
    verandaRoof.position.set(0, 1.66, 1.52); verandaRoof.rotation.x = 0.22;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b3a1e, bumpMap: barkBump, bumpScale: 0.02, roughness: 0.8 });
    [-1.55, -0.5, 0.5, 1.55].forEach((px) => {
      const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.52, 8), woodMat);
      pil.position.set(px, 0.88, 1.85);
      house1.add(pil);
    });
    // Front Porch Stairs
    [0, 1].forEach((st) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.12, 0.32), brickPlinth1.material);
      step.position.set(-0.52, 0.06 + st * 0.1, 2.15 - st * 0.24);
      house1.add(step);
    });
    // Terracotta Clay Water Pots (মাটির কলসি) beside steps
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.78 });
    [0.55, 0.85].forEach((px, pi) => {
      const pot = new THREE.Mesh(new THREE.SphereGeometry(0.15 - pi * 0.025, 10, 8), clayMat);
      pot.position.set(px, 0.16, 2.02);
      const neckP = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.08, 8), clayMat);
      neckP.position.set(px, 0.3, 2.02);
      house1.add(pot, neckP);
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

    // Brick Granary / Store + Stacked Sacks + Conical Haystack (খড়ের গাদা)
    const house2 = new THREE.Group();
    house2.position.set(2.85, 0.14, -0.4);
    const brickWall2 = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.55, 2.0), new THREE.MeshStandardMaterial({ map: brickTex, bumpMap: brickTex, bumpScale: 0.03, roughness: 0.85 }));
    brickWall2.position.y = 0.78; brickWall2.castShadow = profile.shadows;
    const tinRoof2 = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.1, 2.35), new THREE.MeshStandardMaterial({ map: roofTexSilver, bumpMap: roofTexSilver, bumpScale: 0.03, roughness: 0.4, metalness: 0.45 }));
    tinRoof2.position.y = 1.62; tinRoof2.rotation.x = 0.12; tinRoof2.castShadow = profile.shadows;
    const storeDoor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.18, 0.08), woodMat);
    storeDoor.position.set(0, 0.6, 1.01);
    const sackMat = new THREE.MeshStandardMaterial({ color: 0xd9a05b, bumpMap: fabricBump, bumpScale: 0.03, roughness: 0.92 });
    [[-0.65, 0.18, 1.35], [-0.28, 0.18, 1.4], [-0.46, 0.42, 1.36]].forEach(([sx, sy, sz]) => {
      const sack = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 8), sackMat);
      sack.scale.set(1.25, 0.72, 0.95); sack.position.set(sx, sy, sz);
      sack.castShadow = profile.shadows;
      house2.add(sack);
    });
    // Traditional Bangladeshi Conical Haystack (খড়ের গাদা)
    const hayMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, bumpMap: leafBump, bumpScale: 0.06, roughness: 0.92 });
    const hayBase = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.85, 14), hayMat);
    hayBase.position.set(-1.3, 0.42, 1.6);
    const hayTop = new THREE.Mesh(new THREE.ConeGeometry(0.76, 0.95, 14), hayMat);
    hayTop.position.set(-1.3, 1.25, 1.6);
    hayTop.castShadow = profile.shadows;
    house2.add(brickWall2, tinRoof2, storeDoor, hayBase, hayTop);
    homestead.add(house2);

    // Bamboo Homestead Fence
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x92683a, roughness: 0.85 });
    for (let fx = -2.4; fx <= 4.0; fx += 0.7) {
      if (fx > 0.6 && fx < 2.2) continue;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.62, 6), bambooMat);
      post.position.set(fx, 0.36, 2.86);
      homestead.add(post);
    }
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.04, 0.04), bambooMat);
    rail.position.set(-0.9, 0.5, 2.86);
    const rail2 = rail.clone(); rail2.scale.x = 0.6; rail2.position.set(3.1, 0.5, 2.86);
    homestead.add(rail, rail2);

    addContactShadow(-5.6, -3.9, 8.2, 6.2);
    tagInteractive(homestead, {
      id: 'homestead',
      title: '🏠 বাংলাদেশের গ্রামীণ কৃষক বাড়ি',
      subtitle: 'চৌচালা টিনের ঘর, সিঁড়ি, কলসি, খড়ের গাদা ও ইটের গোলাঘর',
      actionLabel: '🌾 উৎপাদন ও মজুদ দেখুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('উৎপাদন ট্র্যাকিং'); }
    });
    scene.add(homestead);

    // --- Transparent Steel & Glass Greenhouse ---
    const greenhouse = new THREE.Group();
    greenhouse.position.set(0.45, 0.05, -3.8);
    const ghFoundation = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.28, 2.9), new THREE.MeshStandardMaterial({ map: brickTex, roughness: 0.88 }));
    ghFoundation.position.y = 0.14;
    const ghFrameMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.5, roughness: 0.3 });
    const ghGlassMat = new THREE.MeshStandardMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.32, roughness: 0.08, metalness: 0.2 });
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
      const plants = new THREE.Mesh(new THREE.BoxGeometry(2.85, 0.34, 0.54), new THREE.MeshStandardMaterial({ color: 0x22c55e, bumpMap: leafBump, bumpScale: 0.03, roughness: 0.55 }));
      plants.position.set(0, 0.7, bz);
      greenhouse.add(tray, plants);
    });
    greenhouse.add(ghFoundation, ghBody, ghRoof);
    addContactShadow(0.45, -3.8, 4.9, 3.8);
    tagInteractive(greenhouse, {
      id: 'greenhouse',
      title: '🏡 আধুনিক গ্লাস গ্রিনহাউস',
      subtitle: 'নিয়ন্ত্রিত তাপমাত্রায় সবজি ও চারা উৎপাদন',
      actionLabel: '🥬 সবজি চাষ পদ্ধতি দেখুন',
      onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('vegetable'); }, 150); } }
    });
    scene.add(greenhouse);

    // --- 4B. Detailed Banyan Tree (বটগাছ ও ঝুরি), Textured Mango Trees & Serrated Coconut Palms ---
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, bumpMap: barkBump, bumpScale: 0.055, roughness: 0.94 });
    const leafRichMat = new THREE.MeshStandardMaterial({ color: 0x15803d, bumpMap: leafBump, bumpScale: 0.04, roughness: 0.68 });
    const leafLightMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, bumpMap: leafBump, bumpScale: 0.035, roughness: 0.65 });
    const treeCrowns = [];

    function addBanyanOrMangoTree(x, z, scale = 1.0, isBanyan = false, idx = 0) {
      const tr = new THREE.Group();
      tr.position.set(x, 0, z);
      tr.scale.setScalar(scale);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, isBanyan ? 0.38 : 0.26, 1.55, 8), trunkMat);
      trunk.position.y = 0.77; trunk.castShadow = profile.shadows;
      const canopy = new THREE.Group();
      canopy.position.y = 1.9;
      [[0, 0.28, 0, 0.9], [-0.58, -0.05, 0.35, 0.68], [0.6, -0.08, -0.25, 0.68], [0.14, 0.02, 0.56, 0.62], [-0.22, 0.1, -0.52, 0.6]].forEach(([cx, cy, cz, cr], k) => {
        const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 1), k % 2 === 0 ? leafRichMat : leafLightMat);
        puff.position.set(cx, cy, cz); puff.castShadow = profile.shadows;
        canopy.add(puff);
      });
      if (isBanyan) {
        // Hanging Banyan Aerial Roots (বটগাছের ঝুরি)
        [[-0.55, 0.32], [0.58, -0.2], [0.22, 0.52], [-0.35, -0.45]].forEach(([rx, rz]) => {
          const root = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 1.55, 5), trunkMat);
          root.position.set(rx, -0.82, rz);
          canopy.add(root);
        });
      }
      tr.add(trunk, canopy);
      scene.add(tr);
      addContactShadow(x, z, 2.8 * scale, 2.8 * scale);
      treeCrowns.push({ mesh: canopy, phase: idx * 1.4 });
    }

    function addCoconutPalm(x, z, idx = 0) {
      const palm = new THREE.Group();
      palm.position.set(x, 0, z);
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.2, 1.5, 0.08), new THREE.Vector3(0.35, 3.05, 0.15)]);
      const pTrunk = new THREE.Mesh(new THREE.TubeGeometry(curve, 10, 0.11, 7, false), trunkMat);
      pTrunk.castShadow = profile.shadows;
      const crown = new THREE.Group();
      crown.position.set(0.35, 3.05, 0.15);
      const frondGeo = createRibbonLeafGeometry(1.45, 0.24, 1.15, 0.72);
      for (let f = 0; f < 7; f++) {
        const frond = new THREE.Mesh(frondGeo, leafRichMat);
        frond.rotation.y = (f / 7) * Math.PI * 2;
        crown.add(frond);
      }
      palm.add(pTrunk, crown);
      scene.add(palm);
      addContactShadow(x, z, 2.0, 2.0);
      treeCrowns.push({ mesh: crown, phase: idx * 1.1 });
    }

    addBanyanOrMangoTree(-9.6, -5.0, 1.22, true, 0);  // Banyan Tree with hanging roots
    addCoconutPalm(-8.8, 1.5, 1);
    addBanyanOrMangoTree(9.2, -5.2, 1.08, false, 2);
    addCoconutPalm(9.3, 4.8, 3);
    addBanyanOrMangoTree(-1.8, -6.9, 0.96, false, 4);
    addCoconutPalm(4.0, -6.4, 5);

    // --- 3. Detailed Recognizable Bangladeshi Farmers ---
    const animatedHumans = [];
    function createArticulatedFarmer(opts) {
      const { shirtColor = 0xfef3c7, lungiColor = '#1e3a8a', hat = true, gamcha = false, tool = 'none', role = 'idle' } = opts || {};
      const root = new THREE.Group();
      const skinMat = new THREE.MeshStandardMaterial({ color: 0xc68652, roughness: 0.6 });
      const hairMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.85 });
      const shirtMat = new THREE.MeshStandardMaterial({ map: fabricBump, bumpMap: fabricBump, bumpScale: 0.02, color: shirtColor, roughness: 0.8 });
      const lungiMat = new THREE.MeshStandardMaterial({ map: createLungiTexture(lungiColor, '#e2e8f0'), bumpMap: fabricBump, bumpScale: 0.02, roughness: 0.85 });

      const pelvis = new THREE.Group(); pelvis.position.y = 0.82; root.add(pelvis);
      pelvis.add(new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.16, 10), lungiMat));

      function buildLeg(sideX) {
        const hip = new THREE.Group(); hip.position.set(sideX, -0.05, 0);
        const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.38, 8), lungiMat);
        thigh.position.y = -0.19; thigh.castShadow = profile.shadows;
        const knee = new THREE.Group(); knee.position.y = -0.38;
        const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.042, 0.35, 8), skinMat); shin.position.y = -0.175;
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.05, 0.19), new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 }));
        foot.position.set(0, -0.365, 0.045);
        knee.add(shin, foot); hip.add(thigh, knee); pelvis.add(hip);
        return { hip, knee };
      }
      const leftLeg = buildLeg(-0.085);
      const rightLeg = buildLeg(0.085);

      const spine = new THREE.Group(); spine.position.y = 0.06; pelvis.add(spine);
      const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.14, 0.48, 12), shirtMat);
      chest.position.y = 0.24; chest.scale.set(1.12, 1.0, 0.78); chest.castShadow = profile.shadows;
      spine.add(chest);

      if (gamcha) {
        const gm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.46, 0.25), new THREE.MeshStandardMaterial({ map: createLungiTexture('#dc2626', '#fef08a'), roughness: 0.85 }));
        gm.position.set(-0.15, 0.28, 0);
        spine.add(gm);
      }

      const neck = new THREE.Group(); neck.position.y = 0.5; spine.add(neck);
      const neckM = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.09, 8), skinMat); neckM.position.y = 0.03;
      const headM = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat); headM.position.y = 0.17; headM.scale.set(0.92, 1.08, 0.98); headM.castShadow = profile.shadows;
      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.128, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat); hairCap.position.y = 0.18;
      [-0.04, 0.04].forEach((ex) => {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), hairMat);
        eye.position.set(ex, 0.18, 0.115); neck.add(eye);
      });
      const nose = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.035, 0.025), skinMat); nose.position.set(0, 0.16, 0.125);
      neck.add(neckM, headM, hairCap, nose);

      if (hat) {
        const mathal = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.16, 14), new THREE.MeshStandardMaterial({ color: 0xd97706, bumpMap: leafBump, bumpScale: 0.04, roughness: 0.88 }));
        mathal.position.y = 0.29; mathal.castShadow = profile.shadows;
        neck.add(mathal);
      }

      function buildArm(sideX) {
        const shoulder = new THREE.Group(); shoulder.position.set(sideX, 0.44, 0);
        const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.28, 8), shirtMat); upper.position.y = -0.14;
        const elbow = new THREE.Group(); elbow.position.y = -0.28;
        const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.26, 8), skinMat); forearm.position.y = -0.13;
        const hand = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), skinMat); hand.position.y = -0.27;
        elbow.add(forearm, hand); shoulder.add(upper, elbow); spine.add(shoulder);
        return { shoulder, elbow, hand };
      }
      const leftArm = buildArm(-0.21);
      const rightArm = buildArm(0.21);

      if (tool === 'tablet') {
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.19, 0.025), new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.9 }));
        tab.position.set(0, -0.02, 0.08); tab.rotation.x = -0.4;
        rightArm.hand.add(tab);
      } else if (tool === 'seedling') {
        const bunch = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 7), leafLightMat);
        bunch.position.set(0, -0.05, 0.06); bunch.rotation.x = Math.PI * 0.7;
        rightArm.hand.add(bunch);
      } else if (tool === 'basket') {
        // Woven bamboo basket overflowing with harvested golden corn & grains on head!
        const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.2, 0.22, 12), bambooMat);
        basket.position.set(0, 0.42, 0);
        const heap = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, bumpMap: leafBump, bumpScale: 0.05, roughness: 0.5 }));
        heap.scale.set(1.0, 0.55, 1.0);
        heap.position.set(0, 0.5, 0);
        basket.castShadow = profile.shadows;
        neck.add(basket, heap);
      }

      animatedHumans.push({ root, pelvis, spine, neck, leftArm, rightArm, leftLeg, rightLeg, role });
      return root;
    }

    // Farmer 1: Bending smoothly in flooded Rice Paddy planting seedlings
    const farmerPlant = createArticulatedFarmer({ shirtColor: 0xbae6fd, lungiColor: '#0f766e', hat: true, gamcha: true, tool: 'seedling', role: 'planting' });
    farmerPlant.position.set(-4.8, 0.06, 5.1);
    farmerPlant.rotation.y = 0.2;
    scene.add(farmerPlant);

    // Farmer 2: Walking along farm bund carrying woven basket overflowing with golden corn/grain
    const farmerWalker = createArticulatedFarmer({ shirtColor: 0xfef3c7, lungiColor: '#1e3a8a', hat: false, gamcha: true, tool: 'basket', role: 'walking' });
    farmerWalker.position.set(-1.5, 0.05, 2.2);
    scene.add(farmerWalker);

    // Farmer 3: Inspecting plants inside/by Glass Greenhouse with Smart Tablet
    const farmerGreenhouse = createArticulatedFarmer({ shirtColor: 0xdcfce7, lungiColor: '#7c2d12', hat: true, gamcha: true, tool: 'tablet', role: 'tablet' });
    farmerGreenhouse.position.set(0.45, 0.14, -2.5);
    farmerGreenhouse.rotation.y = Math.PI;
    addContactShadow(0.45, -2.5, 1.1, 1.1);
    tagInteractive(farmerGreenhouse, {
      id: 'farmer',
      title: '👨‍🌾 স্মার্ট কৃষক (গ্রিনহাউস পর্যবেক্ষণ)',
      subtitle: 'ট্যাবলেটে গ্রিনহাউস ও ফসলের স্বাস্থ্য পর্যবেক্ষণ করছেন',
      actionLabel: '👨‍🌾 কৃষক প্রোফাইল খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('কৃষক প্রোফাইল'); }
    });
    scene.add(farmerGreenhouse);

    // --- 5. Sleek Floating 3D Plot Badges (Toggleable) ---
    createFloatingTag('🌾 ধান ক্ষেত', 'প্লাবিত জমি ও চারা রোপণ', -5.0, 2.05, 5.4, 2.25);
    createFloatingTag('🌾 গম ক্ষেত', 'সোনালি শীষ (দোআঁশ মাটি)', 0.8, 2.05, 5.4, 2.25);
    createFloatingTag('🌽 ভুট্টা ক্ষেত', 'মোচা ও ট্যাসেল ফুল', 6.2, 2.65, 2.2, 2.25);
    createFloatingTag('🏡 আধুনিক গ্রিনহাউস', 'নিয়ন্ত্রিত সবজি চাষ', 0.45, 3.25, -3.8, 2.4);
    createFloatingTag('🏠 কৃষক বাড়ি', 'উঠান, গোলাঘর ও খড়ের গাদা', -5.6, 3.55, -3.9, 2.45);

    // --- Weather Station, Agro-Drone, Multi-Part Tractor, Birds, Clouds & Rain ---
    const weatherStation = new THREE.Group();
    weatherStation.position.set(-2.0, 0.05, -2.9);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.06, 2.35, 8), new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6 })); pole.position.y = 1.17;
    const sensorBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.32, 0.22), new THREE.MeshStandardMaterial({ color: 0xf8fafc })); sensorBox.position.y = 1.45;
    const spinner = new THREE.Group(); spinner.position.y = 2.38;
    const cupMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.4 });
    for (let c = 0; c < 3; c++) {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 5), sensorBox.material);
      arm.rotation.z = Math.PI / 2; arm.rotation.y = (c / 3) * Math.PI * 2;
      arm.position.set(Math.cos(arm.rotation.y) * 0.17, 0, Math.sin(-arm.rotation.y) * 0.17);
      const cup = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), cupMat);
      cup.position.set(Math.cos(arm.rotation.y) * 0.34, 0, Math.sin(-arm.rotation.y) * 0.34);
      spinner.add(arm, cup);
    }
    weatherStation.add(pole, sensorBox, spinner);
    scene.add(weatherStation);

    const drone = new THREE.Group(); drone.position.set(0, 3.35, 2.8);
    const droneBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.16, 0.44), new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.5, roughness: 0.25 }));
    const droneTank = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7, transparent: true, opacity: 0.88 })); droneTank.position.y = -0.18;
    const droneLed = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), new THREE.MeshBasicMaterial({ color: 0x22c55e })); droneLed.position.set(0, 0.11, 0.18);
    drone.add(droneBody, droneTank, droneLed);
    const rotors = [];
    [[-0.48, -0.36], [0.48, -0.36], [-0.48, 0.36], [0.48, 0.36]].forEach(([ax, az]) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.58, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      arm.rotation.z = Math.PI / 2; arm.rotation.y = Math.atan2(az, ax); arm.position.set(ax * 0.5, 0.04, az * 0.5);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.014, 0.055), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      blade.position.set(ax, 0.1, az);
      drone.add(arm, blade); rotors.push(blade);
    });
    const sprayCount = profile.sprayCount;
    const sprayGeo = new THREE.BufferGeometry();
    const sprayPos = new Float32Array(sprayCount * 3);
    for (let i = 0; i < sprayCount; i++) {
      sprayPos[i * 3] = (Math.random() - 0.5) * 0.95; sprayPos[i * 3 + 1] = -Math.random() * 2.5; sprayPos[i * 3 + 2] = (Math.random() - 0.5) * 0.95;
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

    const tractor = new THREE.Group(); tractor.position.set(-7.5, 0.05, 2.35);
    const engineHood = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.52, 0.68), new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.32, metalness: 0.22 }));
    engineHood.position.set(0.32, 0.54, 0); engineHood.castShadow = profile.shadows;
    const grille = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.58), new THREE.MeshStandardMaterial({ color: 0x1e293b })); grille.position.set(0.76, 0.54, 0);
    const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.04, 0.55, 8), new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7 })); exhaust.position.set(0.48, 0.98, 0.2);
    const cabFrame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.74, 0.78), new THREE.MeshStandardMaterial({ color: 0x0f172a, transparent: true, opacity: 0.55 })); cabFrame.position.set(-0.32, 1.0, 0);
    const cabRoof = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.09, 0.88), new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })); cabRoof.position.set(-0.32, 1.4, 0);
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: 0xf97316 })); beacon.position.set(-0.32, 1.49, 0);
    const plowBar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.14, 0.9), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5 })); plowBar.position.set(-1.05, 0.25, 0);
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.35, roughness: 0.4 });
    const tractorWheels = [];
    [[-0.36, 0.4, 0.48, 0.4, 0.24], [-0.36, 0.4, -0.48, 0.4, 0.24], [0.5, 0.26, 0.42, 0.26, 0.17], [0.5, 0.26, -0.42, 0.26, 0.17]].forEach(([wx, wy, wz, rad, wdt]) => {
      const wg = new THREE.Group(); wg.position.set(wx, wy, wz);
      const tire = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, wdt, 14), tireMat); tire.rotation.x = Math.PI / 2;
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.56, rad * 0.56, wdt + 0.02, 12), rimMat); rim.rotation.x = Math.PI / 2;
      wg.add(tire, rim); tractor.add(wg); tractorWheels.push(wg);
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

    const birds = [];
    const birdMat = new THREE.MeshBasicMaterial({ color: 0x1e293b, side: THREE.DoubleSide });
    for (let b = 0; b < 5; b++) {
      const bg = new THREE.Group();
      const wingL = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat); wingL.position.x = -0.14;
      const wingR = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.08), birdMat); wingR.position.x = 0.14;
      bg.add(wingL, wingR);
      bg.position.set(-6 + b * 0.95, 6.2 + (b % 2) * 0.35, -7.8 - Math.abs(b - 2) * 0.6);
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
      cg.position.set(-18 + c * 6.5, 10.2 + (c % 2) * 1.4, -18 - (c % 3) * 4);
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

    // --- Celestial Sun/Moon Cycle Synced to সকাল • দুপুর • সন্ধ্যা • রাত ---
    let timeMode = 'morning';
    let weatherMode = 'sunny';
    let cameraMode = 'overview';
    let irrigationOn = true;
    let windStrength = 1.0;

    function applyAtmosphere() {
      const TIME_CFG = {
        morning: {
          top: 0x1e567a, hor: 0xfdba74, glow: 0xf97316,
          sun: [22, 9.5, -24], moon: [-26, -12, -20],
          int: 1.48, hemi: 0.82, fog: 0x214a34, night: 0, lamp: 0.35, win: 0.4, pathLamp: 0.15
        },
        afternoon: {
          top: 0x0284c7, hor: 0xbae6fd, glow: 0xfef08a,
          sun: [5, 27, -14], moon: [-26, -12, -20],
          int: 1.62, hemi: 0.95, fog: 0x164a35, night: 0, lamp: 0.0, win: 0.05, pathLamp: 0.0
        },
        evening: {
          top: 0x3b0764, hor: 0xf97316, glow: 0xdc2626,
          sun: [-24, 6.2, -18], moon: [24, 7.5, -20],
          int: 1.15, hemi: 0.55, fog: 0x2b1d2f, night: 0.32, lamp: 1.35, win: 1.25, pathLamp: 1.15
        },
        night: {
          top: 0x020617, hor: 0x0f172a, glow: 0x38bdf8,
          sun: [-26, -16, -20], moon: [-14, 17, -26],
          int: 0.46, hemi: 0.36, fog: 0x06140e, night: 1.0, lamp: 2.1, win: 1.75, pathLamp: 1.65
        }
      };
      const tCfg = TIME_CFG[timeMode] || TIME_CFG.morning;

      skyUniforms.topColor.value.setHex(tCfg.top);
      skyUniforms.horizonColor.value.setHex(tCfg.hor);
      skyUniforms.sunGlowColor.value.setHex(tCfg.glow);
      skyUniforms.nightFactor.value = tCfg.night;
      skyUniforms.sunDir.value.set(tCfg.sun[0], tCfg.sun[1], tCfg.sun[2]).normalize();

      sunOrbGroup.position.set(tCfg.sun[0] * 1.45, tCfg.sun[1] * 1.45, tCfg.sun[2] * 1.45);
      sunOrbGroup.visible = tCfg.sun[1] > -2;
      moonOrbGroup.position.set(tCfg.moon[0] * 1.45, tCfg.moon[1] * 1.45, tCfg.moon[2] * 1.45);
      moonOrbGroup.visible = tCfg.moon[1] > 0;

      const lightSource = timeMode === 'night' ? tCfg.moon : tCfg.sun;
      sunLight.position.set(lightSource[0], lightSource[1], lightSource[2]);
      sunLight.color.setHex(timeMode === 'night' ? 0xbfdbfe : timeMode === 'evening' ? 0xfdba74 : 0xffedd5);
      sunLight.intensity = tCfg.int;
      hemiLight.intensity = tCfg.hemi;
      scene.fog.color.setHex(tCfg.fog);
      starPoints.material.opacity = tCfg.night * 0.9;
      fireflies.visible = timeMode === 'night';
      fireflyMat.opacity = timeMode === 'night' ? 0.9 : 0.0;

      farmLampLight.intensity = tCfg.lamp;
      winMat.emissiveIntensity = tCfg.win;
      greenhouseGlow.intensity = tCfg.night > 0.2 ? 1.3 : 0.25;
      pathLampMats.forEach((m) => { m.emissiveIntensity = tCfg.pathLamp; });
      pathLampLights.forEach((l) => { l.intensity = tCfg.pathLamp; });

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

    // --- Raycasting ---
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    canvas.addEventListener('pointerdown', (e) => { pointerDownPos = { x: e.clientX, y: e.clientY }; });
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
        overview: { pos: [8.6, 4.15, 11.2], target: [-0.2, 0.9, 1.1] },
        field: { pos: [-1.4, 2.55, 10.2], target: [-1.2, 0.65, 5.2] },
        greenhouse: { pos: [-2.2, 2.9, 1.8], target: [-2.5, 1.15, -3.5] }
      };
      const v = VIEWS[mode];
      if (!v) return;
      if (mode === 'field' || mode === 'greenhouse') {
        labelsVisible = true;
        sceneBadges.forEach((sp) => { sp.visible = true; });
      }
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
      tl.to(camera.position, { x: -2.0, y: 2.35, z: 9.6, duration: 1.8, ease: 'power1.inOut' })
        .to(controls.target, { x: -2.2, y: 0.6, z: 5.2, duration: 1.8, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: -1.8, y: 3.1, z: 1.9, duration: 2.0, ease: 'power1.inOut' })
        .to(controls.target, { x: -3.5, y: 1.15, z: -3.6, duration: 2.0, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 8.6, y: 4.15, z: 11.2, duration: 2.0, ease: 'power2.out' })
        .to(controls.target, { x: -0.2, y: 0.9, z: 1.1, duration: 2.0, ease: 'power2.out' }, '<');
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

      // 2. Articulated Farmers Animation Loops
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
        } else if (hu.role === 'walking') {
          const walkSpan = Math.sin(t * 0.42 * motionScale);
          const dir = Math.cos(t * 0.42 * motionScale) >= 0 ? 1 : -1;
          hu.root.position.x = -1.5 + walkSpan * 2.7;
          hu.root.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          const stride = Math.sin(t * 4.5 * motionScale);
          hu.leftLeg.hip.rotation.x = stride * 0.42;
          hu.rightLeg.hip.rotation.x = -stride * 0.42;
          hu.leftLeg.knee.rotation.x = Math.max(0, -stride * 0.5);
          hu.rightLeg.knee.rotation.x = Math.max(0, stride * 0.5);
          hu.leftArm.shoulder.rotation.x = -stride * 0.32;
          hu.rightArm.shoulder.rotation.x = -1.35;
          hu.rightArm.elbow.rotation.x = -1.05;
          hu.pelvis.position.y = 0.82 + Math.abs(stride) * 0.03;
        } else if (hu.role === 'tablet') {
          hu.rightArm.shoulder.rotation.x = -0.78;
          hu.rightArm.elbow.rotation.x = -0.75;
          hu.neck.rotation.y = Math.sin(t * 0.9) * 0.25 * motionScale;
          hu.spine.rotation.y = Math.sin(t * 0.5) * 0.08 * motionScale;
        }
      }

      // 3. Drone, Tractor, Weather Station, Birds, Clouds, Fireflies & Rain
      drone.position.x = Math.sin(t * 0.52 * motionScale) * 5.0;
      drone.position.z = 2.2 + Math.cos(t * 0.38 * motionScale) * 3.8;
      drone.position.y = 3.3 + Math.sin(t * 2.4) * 0.14;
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
      if (fireflies.visible) {
        const fArr = fireflyGeo.attributes.position.array;
        for (let i = 0; i < fireflyCount; i++) {
          fArr[i * 3 + 1] += Math.sin(t * 2.4 + i) * 0.004;
          fArr[i * 3] += Math.cos(t * 1.5 + i) * 0.004;
        }
        fireflyGeo.attributes.position.needsUpdate = true;
        fireflyMat.opacity = 0.55 + Math.sin(t * 3.5) * 0.35;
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
      toggleLabels() {
        labelsVisible = !labelsVisible;
        sceneBadges.forEach((sp) => { sp.visible = labelsVisible; });
        return labelsVisible;
      },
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
