/**
 * =====================================================================
 *  THREE.JS INTERACTIVE 3D BACKGROUND SCENE
 *  - Flowing neon magenta-violet 3D ribbon wave (inspired by Vidfolio
 *    & matched to Rafi's glowing neon hero photo)
 *  - Floating 3D wireframe crystals & orbital rings
 *  - Interactive stardust particle field reacting to mouse & scroll
 *  - Graceful 2D Canvas aurora fallback if WebGL/CDN is unavailable
 * =====================================================================
 */
(function () {
  const canvas = document.getElementById('bg3d');
  if (!canvas) return;

  const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isMobile = window.innerWidth < 768;

  // Pointer & scroll state (smoothly damped)
  const target = { x: 0, y: 0, scroll: 0 };
  const current = { x: 0, y: 0, scroll: 0 };

  window.addEventListener('pointermove', (e) => {
    target.x = (e.clientX / window.innerWidth - 0.5) * 2;
    target.y = (e.clientY / window.innerHeight - 0.5) * 2;
  }, { passive: true });

  window.addEventListener('scroll', () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    target.scroll = window.scrollY / maxScroll;
  }, { passive: true });

  function initFallback2D() {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let w = (canvas.width = window.innerWidth);
    let h = (canvas.height = window.innerHeight);

    const dots = Array.from({ length: isMobile ? 38 : 75 }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: Math.random() * 1.8 + 0.5,
      vx: (Math.random() - 0.5) * 0.25,
      vy: (Math.random() - 0.5) * 0.25,
      c: Math.random() > 0.45 ? 'rgba(242,68,216,' : 'rgba(168,85,247,',
      a: Math.random() * 0.45 + 0.2,
    }));

    window.addEventListener('resize', () => {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }, { passive: true });

    let t = 0;
    function draw() {
      t += prefersReduced ? 0 : 0.008;
      ctx.clearRect(0, 0, w, h);

      // Smooth flowing neon ribbon curve
      ctx.save();
      ctx.beginPath();
      for (let x = 0; x <= w; x += 18) {
        const y = h * 0.52 + Math.sin(x * 0.0038 + t) * 78 + Math.cos(x * 0.002 - t * 0.7) * 34;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, 'rgba(168,85,247,0.0)');
      grad.addColorStop(0.5, 'rgba(242,68,216,0.38)');
      grad.addColorStop(1, 'rgba(99,102,241,0.0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.shadowBlur = 24;
      ctx.shadowColor = '#f244d8';
      ctx.stroke();
      ctx.restore();

      dots.forEach((d) => {
        if (!prefersReduced) {
          d.x += d.vx;
          d.y += d.vy;
          if (d.x < 0) d.x = w;
          if (d.x > w) d.x = 0;
          if (d.y < 0) d.y = h;
          if (d.y > h) d.y = 0;
        }
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fillStyle = `${d.c}${d.a})`;
        ctx.fill();
      });

      if (!prefersReduced) requestAnimationFrame(draw);
    }
    draw();
  }

  function initThree() {
    if (typeof window.THREE === 'undefined') {
      initFallback2D();
      return;
    }

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        alpha: true,
        antialias: !isMobile,
        powerPreference: 'high-performance',
      });
    } catch (_err) {
      initFallback2D();
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(0, 0.2, 11);

    // Subtle ambient + colored point lights
    const ambient = new THREE.AmbientLight(0xffffff, 0.35);
    scene.add(ambient);

    const lightMagenta = new THREE.PointLight(0xf244d8, 2.2, 32);
    lightMagenta.position.set(5, 3, 6);
    scene.add(lightMagenta);

    const lightViolet = new THREE.PointLight(0x8b5cf6, 1.8, 30);
    lightViolet.position.set(-6, -3, 5);
    scene.add(lightViolet);

    // 1. Flowing 3D Silk Wave Mesh
    const segX = isMobile ? 42 : 72;
    const segY = isMobile ? 14 : 22;
    const waveGeo = new THREE.PlaneGeometry(28, 7.2, segX, segY);
    const wavePos = waveGeo.attributes.position;
    const baseZ = new Float32Array(wavePos.count);
    const baseY = new Float32Array(wavePos.count);
    for (let i = 0; i < wavePos.count; i++) {
      baseY[i] = wavePos.getY(i);
      baseZ[i] = wavePos.getZ(i);
    }

    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xf244d8,
      wireframe: true,
      transparent: true,
      opacity: 0.11,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const waveMesh = new THREE.Mesh(waveGeo, waveMat);
    waveMesh.rotation.x = -0.58;
    waveMesh.rotation.z = -0.14;
    waveMesh.position.set(0, -1.6, -4.5);
    scene.add(waveMesh);

    // Secondary violet silk wave
    const waveGeo2 = new THREE.PlaneGeometry(26, 6.2, isMobile ? 36 : 58, isMobile ? 10 : 16);
    const waveMat2 = new THREE.MeshBasicMaterial({
      color: 0x8b5cf6,
      wireframe: true,
      transparent: true,
      opacity: 0.08,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const waveMesh2 = new THREE.Mesh(waveGeo2, waveMat2);
    waveMesh2.rotation.x = 0.62;
    waveMesh2.rotation.z = 0.18;
    waveMesh2.position.set(1.5, 2.4, -6.5);
    scene.add(waveMesh2);

    // 2. Floating 3D Geometric Group (rings & crystal)
    const sculptureGroup = new THREE.Group();
    sculptureGroup.position.set(3.8, 0.2, -2.5);
    scene.add(sculptureGroup);

    const torusGeo = new THREE.TorusGeometry(2.35, 0.028, 16, 96);
    const torusMat = new THREE.MeshBasicMaterial({
      color: 0xfa69d6,
      transparent: true,
      opacity: 0.36,
      blending: THREE.AdditiveBlending,
    });
    const ring1 = new THREE.Mesh(torusGeo, torusMat);
    ring1.rotation.x = 1.05;
    ring1.rotation.y = 0.35;
    sculptureGroup.add(ring1);

    const torusGeo2 = new THREE.TorusGeometry(1.75, 0.022, 16, 80);
    const torusMat2 = new THREE.MeshBasicMaterial({
      color: 0xa855f7,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
    });
    const ring2 = new THREE.Mesh(torusGeo2, torusMat2);
    ring2.rotation.x = -0.65;
    ring2.rotation.y = 1.1;
    sculptureGroup.add(ring2);

    const crystalGeo = new THREE.IcosahedronGeometry(0.95, 1);
    const crystalMat = new THREE.MeshBasicMaterial({
      color: 0xf244d8,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
    });
    const crystal = new THREE.Mesh(crystalGeo, crystalMat);
    sculptureGroup.add(crystal);

    // Secondary floating small octahedrons
    const floaters = [];
    const octGeo = new THREE.OctahedronGeometry(0.32, 0);
    const floaterCoords = [
      [-6.2, 2.4, -2.8, 0xa855f7],
      [-5.1, -2.6, -1.8, 0xf244d8],
      [6.4, -2.2, -3.5, 0x6366f1],
      [-2.2, 3.8, -5.2, 0xf5c451],
      [1.8, -3.5, -4.0, 0xfb71d9],
    ];
    floaterCoords.forEach(([x, y, z, col], idx) => {
      const m = new THREE.MeshBasicMaterial({
        color: col,
        wireframe: true,
        transparent: true,
        opacity: idx === 3 ? 0.32 : 0.28,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(octGeo, m);
      mesh.position.set(x, y, z);
      mesh.userData = { baseY: y, phase: idx * 1.3 };
      scene.add(mesh);
      floaters.push(mesh);
    });

    // 3. Glowing Particle Stardust Field
    const particleCount = isMobile ? 260 : 560;
    const pPositions = new Float32Array(particleCount * 3);
    const pColors = new Float32Array(particleCount * 3);
    const palette = [
      new THREE.Color(0xf244d8),
      new THREE.Color(0xa855f7),
      new THREE.Color(0xfb71d9),
      new THREE.Color(0x818cf8),
      new THREE.Color(0xffffff),
    ];

    for (let i = 0; i < particleCount; i++) {
      pPositions[i * 3] = (Math.random() - 0.5) * 30;
      pPositions[i * 3 + 1] = (Math.random() - 0.5) * 18;
      pPositions[i * 3 + 2] = (Math.random() - 0.5) * 16 - 2;
      const c = palette[Math.floor(Math.random() * palette.length)];
      pColors[i * 3] = c.r;
      pColors[i * 3 + 1] = c.g;
      pColors[i * 3 + 2] = c.b;
    }

    const particleGeo = new THREE.BufferGeometry();
    particleGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
    particleGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));

    const particleMat = new THREE.PointsMaterial({
      size: isMobile ? 0.055 : 0.048,
      vertexColors: true,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);

    // Resize handler
    const onResize = () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    };
    window.addEventListener('resize', onResize, { passive: true });

    // Animation loop
    const clock = new THREE.Clock();
    let rafId = null;

    function animate() {
      const t = prefersReduced ? 0 : clock.getElapsedTime();

      // Smoothly ease pointer & scroll
      current.x += (target.x - current.x) * 0.045;
      current.y += (target.y - current.y) * 0.045;
      current.scroll += (target.scroll - current.scroll) * 0.06;

      // Animate primary silk wave
      const pos = waveGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = baseY[i];
        const z =
          Math.sin(x * 0.34 + t * 0.75) * 0.88 +
          Math.cos(y * 0.65 + t * 0.52) * 0.42 +
          Math.sin((x + y) * 0.22 - t * 0.4) * 0.35;
        pos.setZ(i, baseZ[i] + z);
      }
      pos.needsUpdate = true;

      // Animate secondary wave
      const pos2 = waveGeo2.attributes.position;
      for (let i = 0; i < pos2.count; i++) {
        const x = pos2.getX(i);
        const y = pos2.getY(i);
        pos2.setZ(i, Math.cos(x * 0.3 - t * 0.55) * 0.72 + Math.sin(y * 0.5 + t * 0.45) * 0.38);
      }
      pos2.needsUpdate = true;

      // Rotate floating 3D sculpture & drift slightly with scroll
      sculptureGroup.rotation.y = t * 0.16 + current.x * 0.45;
      sculptureGroup.rotation.x = current.y * 0.3 + current.scroll * 1.1;
      sculptureGroup.position.x = (isMobile ? 0 : 3.8) - current.scroll * 6.2;
      sculptureGroup.position.y = 0.2 + Math.sin(t * 0.6) * 0.35 - current.scroll * 1.4;
      crystal.rotation.y = -t * 0.38;
      crystal.rotation.x = t * 0.24;
      ring1.rotation.z = t * 0.14;
      ring2.rotation.z = -t * 0.18;

      // Float small crystals
      floaters.forEach((mesh) => {
        mesh.rotation.x += 0.006;
        mesh.rotation.y += 0.009;
        mesh.position.y = mesh.userData.baseY + Math.sin(t * 0.9 + mesh.userData.phase) * 0.45;
      });

      // Drift particles gently
      particles.rotation.y = t * 0.025 + current.x * 0.12;
      particles.rotation.x = -current.y * 0.08 + current.scroll * 0.45;

      // Subtle camera parallax
      camera.position.x = current.x * 0.55;
      camera.position.y = 0.2 - current.y * 0.35;
      camera.lookAt(0, 0, -2);

      renderer.render(scene, camera);

      if (!prefersReduced) {
        rafId = requestAnimationFrame(animate);
      }
    }

    animate();

    document.addEventListener('visibilitychange', () => {
      if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      } else if (!document.hidden && !prefersReduced && !rafId) {
        animate();
      }
    });
  }

  // Defer slightly so first paint stays snappy
  if (document.readyState === 'complete') {
    initThree();
  } else {
    window.addEventListener('load', initThree, { once: true });
  }
})();
