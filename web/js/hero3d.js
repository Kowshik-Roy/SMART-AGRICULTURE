// =========================================================================
// Smart Farming Bangladesh - Immersive 3D Agricultural Landscape (Hero)
// Features: Multi-crop InstancedMesh fields, Greenhouse, Farmhouse, Farmer
// with Smart Tablet, Flying Spray Drone, Moving Tractor, Animated Irrigation,
// Dynamic Time-of-Day (4 modes) & Weather (4 modes), Interactive Raycasting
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
    scene.fog = new THREE.FogExp2(0x133825, 0.016);

    const camera = new THREE.PerspectiveCamera(46, width / height, 0.1, 140);
    camera.position.set(13.5, 8.2, 16.5);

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

    let controls = null;
    if (typeof THREE.OrbitControls === 'function') {
      controls = new THREE.OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.maxPolarAngle = Math.PI * 0.46;
      controls.minDistance = 6;
      controls.maxDistance = 30;
      controls.target.set(0, 0.8, 0);
      controls.update();
    }

    // --- Dynamic Sky Shader Dome ---
    const skyUniforms = {
      topColor: { value: new THREE.Color(0x0f4c75) },
      horizonColor: { value: new THREE.Color(0xfcd34d) },
      sunGlowColor: { value: new THREE.Color(0xf59e0b) },
      sunDir: { value: new THREE.Vector3(0.6, 0.25, -0.7).normalize() },
      nightFactor: { value: 0.0 }
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(68, 28, 16),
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
            float h = clamp(d.y * 1.4, 0.0, 1.0);
            vec3 col = mix(horizonColor, topColor, pow(h, 0.62));
            float s = max(dot(d, sunDir), 0.0);
            col += sunGlowColor * pow(s, 10.0) * (0.45 * (1.0 - nightFactor * 0.8));
            col += vec3(1.0, 0.95, 0.8) * pow(s, 72.0) * (0.75 * (1.0 - nightFactor * 0.7));
            gl_FragColor = vec4(col, 1.0);
          }
        `
      })
    );
    scene.add(skyDome);

    // Night Stars (only visible at night)
    const starCount = 180;
    const starGeo = new THREE.BufferGeometry();
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 56;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = Math.abs(r * Math.cos(phi)) + 6;
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starPoints = new THREE.Points(
      starGeo,
      new THREE.PointsMaterial({ color: 0xfef9c3, size: 0.35, transparent: true, opacity: 0.0 })
    );
    scene.add(starPoints);

    // --- Lights ---
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1b4332, 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xffe7b3, 1.35);
    sunLight.position.set(16, 12, -16);
    sunLight.castShadow = profile.shadows;
    sunLight.shadow.mapSize.set(profile.shadowMapSize, profile.shadowMapSize);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 55;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    scene.add(sunLight);

    const farmLampLight = new THREE.PointLight(0xfbbf24, 0.0, 14);
    farmLampLight.position.set(-5.8, 2.4, -3.5);
    scene.add(farmLampLight);

    // --- Interactive Pickable Objects List ---
    const interactives = [];
    function tagInteractive(obj, meta) {
      obj.userData.interact = meta;
      interactives.push(obj);
    }

    // --- Farmland Terrain & Soil ---
    const groundGeo = new THREE.PlaneGeometry(58, 58, 24, 24);
    groundGeo.rotateX(-Math.PI / 2);
    const gPos = groundGeo.attributes.position;
    for (let i = 0; i < gPos.count; i++) {
      const gx = gPos.getX(i), gz = gPos.getZ(i);
      const dist = Math.hypot(gx, gz);
      if (dist > 11.5) {
        gPos.setY(i, Math.sin(gx * 0.25) * Math.cos(gz * 0.25) * 0.45);
      }
    }
    groundGeo.computeVertexNormals();
    const groundMat = new THREE.MeshStandardMaterial({ color: 0x1f4d2b, roughness: 0.92 });
    const ground = new THREE.Mesh(groundGeo, groundMat);
    ground.receiveShadow = true;
    scene.add(ground);

    // Dirt Farm Road Track for Tractor
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 2.1),
      new THREE.MeshStandardMaterial({ color: 0x6b4f35, roughness: 0.95 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, 2.6);
    road.receiveShadow = true;
    scene.add(road);

    // --- Irrigation Water Channel + Animated Water Flow + Sprinklers ---
    const channelGroup = new THREE.Group();
    const channelBed = new THREE.Mesh(
      new THREE.BoxGeometry(19, 0.14, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
    );
    channelBed.position.set(0, 0.02, 0.2);
    const channelWaterMat = new THREE.MeshStandardMaterial({
      color: 0x0ea5e9,
      roughness: 0.12,
      metalness: 0.35,
      transparent: true,
      opacity: 0.84
    });
    const channelWater = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.1, 0.62), channelWaterMat);
    channelWater.position.set(0, 0.08, 0.2);
    channelGroup.add(channelBed, channelWater);

    // Solar Pump House
    const pumpHouse = new THREE.Group();
    pumpHouse.position.set(-8.6, 0.05, 0.2);
    const pumpBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.75, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.45 })
    );
    pumpBody.position.y = 0.38;
    pumpBody.castShadow = true;
    const solarPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 0.06, 0.85),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.55, roughness: 0.25 })
    );
    solarPanel.position.set(0, 0.96, 0);
    solarPanel.rotation.x = 0.35;
    pumpHouse.add(pumpBody, solarPanel);
    tagInteractive(pumpHouse, {
      id: 'irrigation',
      title: '💧 স্মার্ট সৌর সেচ ব্যবস্থা',
      subtitle: 'মাটির আর্দ্রতা ৬৪% • স্বয়ংক্রিয় ড্রিপ ও স্প্রিংকলার সেচ চালু/বন্ধ করা যাবে',
      actionLabel: '💧 সেচ চালু/বন্ধ টগল করুন',
      onAction: () => { if (global.HeroFarm3D) global.HeroFarm3D.toggleIrrigation(); }
    });
    scene.add(pumpHouse, channelGroup);

    // Sprinkler Droplet Particles
    const sprinklerCount = 120;
    const sprinklerGeo = new THREE.BufferGeometry();
    const sprinklerPos = new Float32Array(sprinklerCount * 3);
    const sprinklerNozzles = [[-3.5, 4.8], [1.5, 4.8], [5.5, 4.8]];
    for (let i = 0; i < sprinklerCount; i++) {
      const noz = sprinklerNozzles[i % sprinklerNozzles.length];
      sprinklerPos[i * 3] = noz[0] + (Math.random() - 0.5) * 2.2;
      sprinklerPos[i * 3 + 1] = 0.1 + Math.random() * 1.1;
      sprinklerPos[i * 3 + 2] = noz[1] + (Math.random() - 0.5) * 2.2;
    }
    sprinklerGeo.setAttribute('position', new THREE.BufferAttribute(sprinklerPos, 3));
    const sprinklerPoints = new THREE.Points(
      sprinklerGeo,
      new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.09, transparent: true, opacity: 0.85 })
    );
    scene.add(sprinklerPoints);

    // --- Dynamic Multi-Crop Fields (InstancedMesh for high Intel HD 620 FPS) ---
    let cropInstancedMeshes = [];
    const windTargets = [];

    function buildCropFields(mult) {
      cropInstancedMeshes.forEach((m) => {
        scene.remove(m);
        m.geometry.dispose();
        m.material.dispose();
      });
      cropInstancedMeshes = [];
      windTargets.length = 0;

      // 1. Flooded Rice Paddy Plot (Left-Front)
      const paddyBed = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.1, 4.4),
        new THREE.MeshStandardMaterial({ color: 0x0e7490, roughness: 0.18, metalness: 0.25, transparent: true, opacity: 0.78 })
      );
      paddyBed.position.set(-4.5, 0.04, 6.2);
      tagInteractive(paddyBed, {
        id: 'rice',
        title: '🌾 বোরো/আমন ধান ক্ষেত',
        subtitle: 'প্লাবিত জমি • স্বাস্থ্য স্কোর ৯৪% • পাকা সোনালি ও সবুজ ধানের কুশি',
        actionLabel: '🌾 ধান ৩ডি ভিউ ও পরামর্শ',
        onAction: () => { if (typeof loadCropGuideView === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); } }
      });
      scene.add(paddyBed);
      cropInstancedMeshes.push(paddyBed);

      const riceCount = Math.max(24, Math.floor(96 * mult));
      const riceGeo = new THREE.ConeGeometry(0.11, 0.85, 5);
      riceGeo.translate(0, 0.42, 0);
      const riceMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.55 });
      const riceMesh = new THREE.InstancedMesh(riceGeo, riceMat, riceCount);
      riceMesh.castShadow = profile.shadows;
      const dummy = new THREE.Object3D();
      for (let i = 0; i < riceCount; i++) {
        const col = i % 12;
        const row = Math.floor(i / 12);
        const rx = -7.4 + (col / 11) * 5.8 + (Math.random() - 0.5) * 0.22;
        const rz = 4.3 + (row / Math.max(1, Math.ceil(riceCount / 12) - 1)) * 3.8 + (Math.random() - 0.5) * 0.2;
        dummy.position.set(rx, 0.05, rz);
        dummy.scale.set(1, 0.85 + Math.random() * 0.35, 1);
        dummy.rotation.y = Math.random() * Math.PI;
        dummy.updateMatrix();
        riceMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: riceMesh, idx: i, x: rx, y: 0.05, z: rz, s: dummy.scale.y, baseRot: dummy.rotation.y });
      }
      scene.add(riceMesh);
      cropInstancedMeshes.push(riceMesh);

      // 2. Golden Wheat Field (Center-Front)
      const wheatBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.12, 4.4),
        new THREE.MeshStandardMaterial({ color: 0x5c4028, roughness: 0.92 })
      );
      wheatBed.position.set(2.4, 0.04, 6.2);
      tagInteractive(wheatBed, {
        id: 'wheat',
        title: '🌾 সোনালি গম ক্ষেত',
        subtitle: 'দোআঁশ মাটি • রবি মৌসুম • গমের শীষ পরিপক্ক পর্যায়ে',
        actionLabel: '🌾 গম চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('wheat'); }, 150); } }
      });
      scene.add(wheatBed);
      cropInstancedMeshes.push(wheatBed);

      const wheatCount = Math.max(24, Math.floor(84 * mult));
      const wheatGeo = new THREE.CylinderGeometry(0.03, 0.045, 0.95, 5);
      wheatGeo.translate(0, 0.47, 0);
      const wheatMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.45 });
      const wheatMesh = new THREE.InstancedMesh(wheatGeo, wheatMat, wheatCount);
      wheatMesh.castShadow = profile.shadows;
      for (let i = 0; i < wheatCount; i++) {
        const wx = -0.1 + ((i % 12) / 11) * 5.0 + (Math.random() - 0.5) * 0.18;
        const wz = 4.3 + (Math.floor(i / 12) / Math.max(1, Math.ceil(wheatCount / 12) - 1)) * 3.8;
        dummy.position.set(wx, 0.08, wz);
        dummy.scale.set(1, 0.8 + Math.random() * 0.3, 1);
        dummy.rotation.set(0, Math.random() * Math.PI, 0);
        dummy.updateMatrix();
        wheatMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: wheatMesh, idx: i, x: wx, y: 0.08, z: wz, s: dummy.scale.y, baseRot: dummy.rotation.y });
      }
      scene.add(wheatMesh);
      cropInstancedMeshes.push(wheatMesh);

      // 3. Tall Corn Field (Right-Back)
      const cornBed = new THREE.Mesh(
        new THREE.BoxGeometry(5.8, 0.12, 4.6),
        new THREE.MeshStandardMaterial({ color: 0x4b3320, roughness: 0.94 })
      );
      cornBed.position.set(5.4, 0.04, -3.4);
      tagInteractive(cornBed, {
        id: 'corn',
        title: '🌽 হাইব্রিড ভুট্টা ক্ষেত',
        subtitle: 'উচ্চফলনশীল বারি ভুট্টা • ফলন ৮-১০ টন/হেক্টর',
        actionLabel: '🌽 ভুট্টা চাষ পদ্ধতি দেখুন',
        onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('corn'); }, 150); } }
      });
      scene.add(cornBed);
      cropInstancedMeshes.push(cornBed);

      const cornCount = Math.max(15, Math.floor(42 * mult));
      const cornGeo = new THREE.CylinderGeometry(0.05, 0.08, 1.55, 6);
      cornGeo.translate(0, 0.77, 0);
      const cornMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.55 });
      const cornMesh = new THREE.InstancedMesh(cornGeo, cornMat, cornCount);
      cornMesh.castShadow = profile.shadows;
      for (let i = 0; i < cornCount; i++) {
        const cx = 2.9 + (i % 7) * 0.82;
        const cz = -5.2 + Math.floor(i / 7) * 0.75;
        dummy.position.set(cx, 0.08, cz);
        dummy.scale.set(1, 0.9 + Math.random() * 0.25, 1);
        dummy.rotation.set(0, Math.random() * Math.PI, 0);
        dummy.updateMatrix();
        cornMesh.setMatrixAt(i, dummy.matrix);
        windTargets.push({ mesh: cornMesh, idx: i, x: cx, y: 0.08, z: cz, s: dummy.scale.y, baseRot: dummy.rotation.y });
      }
      scene.add(cornMesh);
      cropInstancedMeshes.push(cornMesh);
    }

    buildCropFields(profile.cropMultiplier);

    // --- Glass Greenhouse (গ্রিনহাউস - Center-Back) ---
    const greenhouse = new THREE.Group();
    greenhouse.position.set(0.0, 0.05, -3.8);
    const ghFrameMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.4, roughness: 0.35 });
    const ghGlassMat = new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      transparent: true,
      opacity: 0.36,
      roughness: 0.1,
      metalness: 0.15
    });
    const ghBody = new THREE.Mesh(new THREE.BoxGeometry(3.8, 1.55, 2.8), ghGlassMat);
    ghBody.position.y = 0.78;
    const ghRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 3.82, 12, 1, false, 0, Math.PI), ghGlassMat);
    ghRoof.rotation.z = Math.PI / 2;
    ghRoof.rotation.y = Math.PI / 2;
    ghRoof.position.y = 1.55;
    // Steel ribs
    for (let r = -1.7; r <= 1.71; r += 0.85) {
      const rib = new THREE.Mesh(new THREE.TorusGeometry(1.42, 0.04, 6, 16, Math.PI), ghFrameMat);
      rib.position.set(r, 1.55, 0);
      rib.rotation.y = Math.PI / 2;
      greenhouse.add(rib);
    }
    // Interior vegetable beds
    const innerVeg = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.35, 0.9), new THREE.MeshStandardMaterial({ color: 0x16a34a }));
    innerVeg.position.set(0, 0.25, -0.5);
    const innerVeg2 = innerVeg.clone();
    innerVeg2.position.z = 0.5;
    greenhouse.add(ghBody, ghRoof, innerVeg, innerVeg2);
    tagInteractive(greenhouse, {
      id: 'greenhouse',
      title: '🏡 স্মার্ট পলি/গ্রিনহাউস',
      subtitle: 'নিয়ন্ত্রিত তাপমাত্রা ২৬°C • টমেটো, ক্যাপসিকাম ও চারা উৎপাদন',
      actionLabel: '🥬 সবজি চাষ পদ্ধতি দেখুন',
      onAction: () => { if (typeof openFeature === 'function') { openFeature('অন্যান্য ফসলের তথ্য'); setTimeout(() => { if (typeof loadCropGuideView === 'function') loadCropGuideView('vegetable'); }, 150); } }
    });
    scene.add(greenhouse);

    // --- Bangladeshi Farmhouse (কৃষি ঘর - Left-Back) ---
    const farmhouse = new THREE.Group();
    farmhouse.position.set(-5.8, 0.05, -4.2);
    const houseWall = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 1.65, 2.4),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.82 })
    );
    houseWall.position.y = 0.82;
    houseWall.castShadow = true;
    const tinRoof = new THREE.Mesh(
      new THREE.ConeGeometry(2.5, 1.1, 4),
      new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.5, metalness: 0.2 })
    );
    tinRoof.position.y = 2.15;
    tinRoof.rotation.y = Math.PI / 4;
    tinRoof.castShadow = true;
    const winMat = new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.15 });
    const houseWin = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.55), winMat);
    houseWin.position.set(0, 0.95, 1.21);
    farmhouse.add(houseWall, tinRoof, houseWin);
    scene.add(farmhouse);

    // --- Zero-Cost Baked Ground Contact Shadows (High FPS on Intel HD 620 even when real-time shadows are off) ---
    function createSoftContactShadowTexture() {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const g = c.getContext('2d');
      const grad = g.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(2, 10, 5, 0.58)');
      grad.addColorStop(0.55, 'rgba(2, 10, 5, 0.24)');
      grad.addColorStop(1, 'rgba(2, 10, 5, 0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, 128, 128);
      return new THREE.CanvasTexture(c);
    }
    const bakedShadowMat = new THREE.MeshBasicMaterial({
      map: createSoftContactShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72
    });
    function addContactShadow(x, z, sx, sz) {
      const s = new THREE.Mesh(new THREE.PlaneGeometry(sx, sz), bakedShadowMat);
      s.rotation.x = -Math.PI / 2;
      s.position.set(x, 0.03, z);
      scene.add(s);
      return s;
    }
    addContactShadow(-5.8, -4.2, 4.6, 3.6); // Farmhouse
    addContactShadow(0.0, -3.8, 4.9, 3.8);  // Greenhouse
    addContactShadow(-1.6, 1.15, 1.35, 1.35); // Farmer

    // --- Surrounding Village Trees (Low-poly grouped + baked shadows + subtle breeze sway) ---
    const treePositions = [[-9.5, -6.5], [-8.8, 1.8], [9.2, -6.2], [9.5, 4.8], [-2.5, -7.8], [3.5, -7.5], [-9.2, 8.2]];
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.92 });
    const foliageMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.72 });
    const treeCrowns = [];
    treePositions.forEach(([tx, tz], i) => {
      const tr = new THREE.Group();
      tr.position.set(tx, 0, tz);
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 1.5, 7), trunkMat);
      trunk.position.y = 0.75;
      trunk.castShadow = profile.shadows;
      const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95 + (i % 2) * 0.2, 1), foliageMat);
      crown.position.y = 1.95;
      crown.castShadow = profile.shadows;
      tr.add(trunk, crown);
      scene.add(tr);
      addContactShadow(tx, tz, 2.3, 2.3);
      treeCrowns.push({ mesh: crown, phase: i * 1.3 });
    });

    // --- Smart Farmer Character with Glowing Tablet ---
    const farmer = new THREE.Group();
    farmer.position.set(-1.6, 0.05, 1.15);
    const lungi = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.75, 10), new THREE.MeshStandardMaterial({ color: 0x1e40af }));
    lungi.position.y = 0.38;
    const panjabi = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.65, 10), new THREE.MeshStandardMaterial({ color: 0xfef3c7 }));
    panjabi.position.y = 1.05;
    panjabi.castShadow = true;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.19, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc68b59 }));
    head.position.y = 1.54;
    const gamcha = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.55, 0.26), new THREE.MeshStandardMaterial({ color: 0xdc2626 }));
    gamcha.position.set(-0.2, 1.12, 0);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.22, 0.03),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x38bdf8, emissiveIntensity: 0.75 })
    );
    tablet.position.set(0.18, 1.12, 0.32);
    tablet.rotation.x = -0.55;
    farmer.add(lungi, panjabi, head, gamcha, tablet);
    tagInteractive(farmer, {
      id: 'farmer',
      title: '👨‍🌾 স্মার্ট কৃষক (ট্যাবলেট সহ)',
      subtitle: 'লাইভ সেন্সর ও আবহাওয়া মনিটরিং • কৃষক প্রোফাইল ও পরামর্শ যুক্ত',
      actionLabel: '👨‍🌾 কৃষক প্রোফাইল খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('কৃষক প্রোফাইল'); }
    });
    scene.add(farmer);

    // --- Flying Agricultural Drone + Rotating Propellers + Spray Particles ---
    const drone = new THREE.Group();
    drone.position.set(0, 3.4, 3.0);
    const droneBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.16, 0.42),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.45, roughness: 0.3 })
    );
    const droneTank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.16, 0.28, 10),
      new THREE.MeshStandardMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.85 })
    );
    droneTank.position.y = -0.18;
    const droneLed = new THREE.Mesh(
      new THREE.SphereGeometry(0.06, 8, 6),
      new THREE.MeshBasicMaterial({ color: 0x22c55e })
    );
    droneLed.position.set(0, 0.11, 0.18);
    drone.add(droneBody, droneTank, droneLed);

    const rotors = [];
    [[-0.45, -0.35], [0.45, -0.35], [-0.45, 0.35], [0.45, 0.35]].forEach(([ax, az]) => {
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      arm.rotation.z = Math.PI / 2;
      arm.rotation.y = Math.atan2(az, ax);
      arm.position.set(ax * 0.5, 0.04, az * 0.5);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.015, 0.05), new THREE.MeshStandardMaterial({ color: 0xfacc15 }));
      blade.position.set(ax, 0.09, az);
      drone.add(arm, blade);
      rotors.push(blade);
    });

    // Drone Mist Spray Particles
    const sprayCount = profile.sprayCount;
    const sprayGeo = new THREE.BufferGeometry();
    const sprayPos = new Float32Array(sprayCount * 3);
    for (let i = 0; i < sprayCount; i++) {
      sprayPos[i * 3] = (Math.random() - 0.5) * 0.9;
      sprayPos[i * 3 + 1] = -Math.random() * 2.4;
      sprayPos[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }
    sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
    const sprayPoints = new THREE.Points(
      sprayGeo,
      new THREE.PointsMaterial({ color: 0x67e8f9, size: 0.065, transparent: true, opacity: 0.72 })
    );
    drone.add(sprayPoints);

    tagInteractive(drone, {
      id: 'drone',
      title: '🛸 এগ্রো-স্প্রে ও মনিটরিং ড্রোন',
      subtitle: 'ফসলের স্বাস্থ্য স্ক্যানিং ও জৈব কীটনাশক স্প্রে চলমান',
      actionLabel: '🐛 রোগ-বালাই স্ক্যানার খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('রোগ-বালাই'); }
    });
    scene.add(drone);

    // --- Animated Agricultural Tractor ---
    const tractor = new THREE.Group();
    tractor.position.set(-7.5, 0.06, 2.6);
    const trChassis = new THREE.Mesh(
      new THREE.BoxGeometry(1.35, 0.55, 0.85),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35 })
    );
    trChassis.position.y = 0.52;
    trChassis.castShadow = profile.shadows;
    const trCabin = new THREE.Mesh(
      new THREE.BoxGeometry(0.68, 0.65, 0.78),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    trCabin.position.set(-0.25, 1.05, 0);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const rearW1 = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.22, 14), wheelMat);
    rearW1.rotation.x = Math.PI / 2;
    rearW1.position.set(-0.38, 0.38, 0.48);
    const rearW2 = rearW1.clone();
    rearW2.position.z = -0.48;
    const frontW1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.16, 12), wheelMat);
    frontW1.rotation.x = Math.PI / 2;
    frontW1.position.set(0.45, 0.24, 0.44);
    const frontW2 = frontW1.clone();
    frontW2.position.z = -0.44;
    tractor.add(trChassis, trCabin, rearW1, rearW2, frontW1, frontW2);
    tagInteractive(tractor, {
      id: 'tractor',
      title: '🚜 ডিজিটাল ট্রাক্টর ও চাষ যন্ত্রপাতি',
      subtitle: 'মাঠ প্রস্তুতি ও পরিবহন সক্রিয় • দৈনিক ভাড়ায় বুকিং সুবিধা',
      actionLabel: '🚜 যন্ত্রপাতি ভাড়া মডিউল খুলুন',
      onAction: () => { if (typeof openFeature === 'function') openFeature('যন্ত্রপাতি ভাড়া'); }
    });
    scene.add(tractor);

    // --- Drifting 3D Clouds ---
    const clouds = [];
    const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.96, transparent: true, opacity: 0.88 });
    for (let c = 0; c < 7; c++) {
      const cg = new THREE.Group();
      for (let p = 0; p < 3; p++) {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(0.95 + (p % 2) * 0.35, 10, 8), cloudMat);
        puff.position.set((p - 1) * 0.9, (p % 2) * 0.25, 0);
        puff.scale.set(1.4, 0.65, 1.0);
        cg.add(puff);
      }
      cg.position.set(-18 + c * 6, 9.2 + (c % 2) * 1.4, -14 - (c % 3) * 4);
      scene.add(cg);
      clouds.push({ mesh: cg, speed: 0.015 + c * 0.003 });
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
      new THREE.PointsMaterial({ color: 0xbae6fd, size: 0.11, transparent: true, opacity: 0.72 })
    );
    rainPoints.visible = false;
    scene.add(rainPoints);

    // --- State Management: Time of Day + Weather + Camera Views ---
    let timeMode = 'morning';
    let weatherMode = 'sunny';
    let cameraMode = 'overview';
    let irrigationOn = true;
    let windStrength = 1.0;

    function applyAtmosphere() {
      const TIME_CFG = {
        morning: { top: 0x1e6091, hor: 0xfde68a, glow: 0xf59e0b, sun: [16, 8, -16], int: 1.25, hemi: 0.78, fog: 0x1b4332, night: 0, lamp: 0, win: 0.15 },
        afternoon: { top: 0x0284c7, hor: 0xbae6fd, glow: 0xfef08a, sun: [6, 20, 8], int: 1.5, hemi: 0.9, fog: 0x154734, night: 0, lamp: 0, win: 0.05 },
        evening: { top: 0x311042, hor: 0xf97316, glow: 0xef4444, sun: [-16, 6, -12], int: 1.0, hemi: 0.55, fog: 0x261d2f, night: 0.35, lamp: 0.9, win: 0.85 },
        night: { top: 0x020617, hor: 0x0f172a, glow: 0x38bdf8, sun: [-8, 16, -12], int: 0.38, hemi: 0.32, fog: 0x06140e, night: 1.0, lamp: 1.8, win: 1.35 }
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

      // Weather modifiers
      rainPoints.visible = weatherMode === 'rainy';
      if (weatherMode === 'cloudy') {
        cloudMat.color.setHex(0xcbd5e1);
        sunLight.intensity *= 0.65;
        scene.fog.density = 0.022;
        windStrength = 1.25;
        groundMat.roughness = 0.88;
      } else if (weatherMode === 'rainy') {
        cloudMat.color.setHex(0x64748b);
        sunLight.intensity *= 0.45;
        scene.fog.density = 0.028;
        windStrength = 1.6;
        groundMat.roughness = 0.35; // wet glossy soil look!
      } else if (weatherMode === 'windy') {
        cloudMat.color.setHex(0xf8fafc);
        scene.fog.density = 0.015;
        windStrength = 2.6;
        groundMat.roughness = 0.92;
      } else {
        cloudMat.color.setHex(0xffffff);
        scene.fog.density = 0.014;
        windStrength = 1.0;
        groundMat.roughness = 0.92;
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
      if (moveDist > 6) return; // Was dragging OrbitControls, not clicking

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

    // --- Smooth Camera Presets & GSAP Guided Tour ---
    function setCameraView(mode) {
      cameraMode = mode;
      const VIEWS = {
        overview: { pos: [13.5, 8.2, 16.5], target: [0, 0.8, 0] },
        field: { pos: [-1.2, 3.2, 10.6], target: [-1.0, 0.5, 5.8] },
        greenhouse: { pos: [3.2, 3.8, 2.2], target: [-0.2, 1.0, -3.6] }
      };
      const v = VIEWS[mode];
      if (!v) return;
      if (typeof gsap !== 'undefined') {
        gsap.to(camera.position, { x: v.pos[0], y: v.pos[1], z: v.pos[2], duration: 1.2, ease: 'power2.out' });
        if (controls) {
          gsap.to(controls.target, { x: v.target[0], y: v.target[1], z: v.target[2], duration: 1.2, ease: 'power2.out' });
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
      tl.to(camera.position, { x: -2.0, y: 3.4, z: 10.8, duration: 1.8, ease: 'power1.inOut' })
        .to(controls.target, { x: -2.5, y: 0.6, z: 5.8, duration: 1.8, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 4.5, y: 4.2, z: 2.8, duration: 2.0, ease: 'power1.inOut' })
        .to(controls.target, { x: 0.0, y: 1.2, z: -3.5, duration: 2.0, ease: 'power1.inOut' }, '<')
        .to(camera.position, { x: 13.5, y: 8.2, z: 16.5, duration: 2.0, ease: 'power2.out' })
        .to(controls.target, { x: 0, y: 0.8, z: 0, duration: 2.0, ease: 'power2.out' }, '<');
    }

    // --- Animation Loop (Pauses cleanly on tab hidden / modal open / reduced motion) ---
    let animId = null;
    const tempDummy = new THREE.Object3D();

    function animate() {
      animId = requestAnimationFrame(animate);
      if (perf.isPaused()) return;

      const t = performance.now() * 0.001;
      const motionScale = perf.isReducedMotion() ? 0.15 : 1.0;

      // 1. Animate Crops (Wind sway via InstancedMesh updates)
      for (let i = 0; i < windTargets.length; i++) {
        const w = windTargets[i];
        tempDummy.position.set(w.x, w.y, w.z);
        tempDummy.scale.set(1, w.s, 1);
        tempDummy.rotation.set(
          Math.cos(t * 1.4 * windStrength + w.x) * 0.05 * windStrength * motionScale,
          w.baseRot,
          Math.sin(t * 1.8 * windStrength + w.z) * 0.08 * windStrength * motionScale
        );
        tempDummy.updateMatrix();
        w.mesh.setMatrixAt(w.idx, tempDummy.matrix);
      }
      cropInstancedMeshes.forEach((m) => { if (m.isInstancedMesh) m.instanceMatrix.needsUpdate = true; });

      // 2. Drone patrol + spinning rotors + spray particles
      drone.position.x = Math.sin(t * 0.52 * motionScale) * 5.2;
      drone.position.z = 2.5 + Math.cos(t * 0.38 * motionScale) * 4.2;
      drone.position.y = 3.3 + Math.sin(t * 2.4) * 0.16;
      drone.rotation.y = Math.atan2(Math.cos(t * 0.52), -Math.sin(t * 0.38));
      drone.rotation.z = -Math.sin(t * 0.52) * 0.08;
      rotors.forEach((r) => { r.rotation.y += 0.55; });

      const sArr = sprayPoints.geometry.attributes.position.array;
      for (let i = 0; i < sprayCount; i++) {
        sArr[i * 3 + 1] -= 0.055;
        if (sArr[i * 3 + 1] < -2.6) sArr[i * 3 + 1] = 0;
      }
      sprayPoints.geometry.attributes.position.needsUpdate = true;

      if (cameraMode === 'drone' && controls) {
        camera.position.lerp(new THREE.Vector3(drone.position.x + 2.8, drone.position.y + 1.8, drone.position.z + 3.4), 0.08);
        controls.target.lerp(drone.position, 0.12);
      }

      // 3. Tractor driving slowly along farm track
      tractor.position.x += 0.016 * motionScale;
      if (tractor.position.x > 8.5) tractor.position.x = -8.5;

      // 4. Animated Irrigation channel + Sprinklers
      sprinklerPoints.visible = irrigationOn;
      if (irrigationOn) {
        channelWaterMat.color.setHex(0x0ea5e9);
        channelWater.position.y = 0.08 + Math.sin(t * 4.0) * 0.006;
        const spArr = sprinklerPoints.geometry.attributes.position.array;
        for (let i = 0; i < sprinklerCount; i++) {
          spArr[i * 3 + 1] -= 0.032;
          if (spArr[i * 3 + 1] < 0.05) {
            const noz = sprinklerNozzles[i % sprinklerNozzles.length];
            spArr[i * 3] = noz[0] + (Math.random() - 0.5) * 2.2;
            spArr[i * 3 + 1] = 1.15;
            spArr[i * 3 + 2] = noz[1] + (Math.random() - 0.5) * 2.2;
          }
        }
        sprinklerPoints.geometry.attributes.position.needsUpdate = true;
      } else {
        channelWaterMat.color.setHex(0x334155);
      }

      // 5. Clouds drifting
      for (let c = 0; c < clouds.length; c++) {
        clouds[c].mesh.position.x += clouds[c].speed * windStrength * motionScale;
        if (clouds[c].mesh.position.x > 24) clouds[c].mesh.position.x = -24;
      }

      // 6. Rain particles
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

      // 7. Gentle non-cartoon tree canopy breeze
      for (let i = 0; i < treeCrowns.length; i++) {
        const tc = treeCrowns[i];
        tc.mesh.rotation.z = Math.sin(t * 0.85 * windStrength + tc.phase) * 0.028 * motionScale;
      }

      if (controls) controls.update();
      renderer.render(scene, camera);
    }
    animate();

    // --- Handle Resize & Graphics Quality Switch ---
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
