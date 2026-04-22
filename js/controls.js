// controls.js — Orbit + walk (pointer-lock) navigation, mode switching
// Depends on: THREE, OrbitControls, PointerLockControls

window.CityControls = (function () {
  const THREE = window.THREE;

  function create(sceneObj, canvas) {
    const { camera, walkCamera, renderer } = sceneObj;

    // Orbit controls
    const orbit = new THREE.OrbitControls(camera, canvas);
    orbit.enableDamping = true;
    orbit.dampingFactor = 0.08;
    orbit.minDistance = 80;
    orbit.maxDistance = 2200;
    orbit.maxPolarAngle = Math.PI * 0.48; // keep above ground
    orbit.target.set(0, 40, 0);
    orbit.update();

    // Walk controls (pointer-lock)
    const walk = new THREE.PointerLockControls(walkCamera, canvas);
    walkCamera.position.set(0, 1.7, 120);
    walkCamera.lookAt(0, 1.7, 0);

    // Walk movement state
    const keys = { w: 0, a: 0, s: 0, d: 0, shift: 0 };
    const onKeyDown = (e) => {
      if (mode !== 'walk') return;
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keys.w = 1;
      if (k === 's' || k === 'arrowdown') keys.s = 1;
      if (k === 'a' || k === 'arrowleft') keys.a = 1;
      if (k === 'd' || k === 'arrowright') keys.d = 1;
      if (e.shiftKey) keys.shift = 1;
    };
    const onKeyUp = (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') keys.w = 0;
      if (k === 's' || k === 'arrowdown') keys.s = 0;
      if (k === 'a' || k === 'arrowleft') keys.a = 0;
      if (k === 'd' || k === 'arrowright') keys.d = 0;
      if (!e.shiftKey) keys.shift = 0;
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    let mode = 'orbit'; // 'orbit' | 'walk'

    function setMode(next) {
      mode = next;
      if (mode === 'orbit') {
        try { walk.unlock(); } catch (_) {}
        orbit.enabled = true;
      } else {
        orbit.enabled = false;
        // Seat walk camera near current orbit target
        const t = orbit.target.clone();
        walkCamera.position.set(t.x + 40, 1.7, t.z + 40);
        walkCamera.lookAt(t.x, 1.7, t.z);
      }
      sceneObj.activeCamera = mode === 'walk' ? walkCamera : camera;
    }

    sceneObj.activeCamera = camera;

    // Focus on a point smoothly
    function focus(pos, distance = 260) {
      if (mode !== 'orbit') setMode('orbit');
      const target = new THREE.Vector3(pos.x, (pos.y || 0) + 20, pos.z);
      // Keep current camera azimuth/elevation, just change distance + target
      const dir = new THREE.Vector3().subVectors(camera.position, orbit.target).normalize();
      const newCamPos = target.clone().addScaledVector(dir, distance);
      animateTo(orbit.target, target, 700);
      animateTo(camera.position, newCamPos, 700, () => orbit.update());
    }

    function animateTo(vec, dest, ms, onEnd) {
      const start = vec.clone();
      const t0 = performance.now();
      function step() {
        const p = Math.min(1, (performance.now() - t0) / ms);
        const e = 1 - Math.pow(1 - p, 3); // easeOutCubic
        vec.lerpVectors(start, dest, e);
        if (p < 1) requestAnimationFrame(step);
        else onEnd && onEnd();
      }
      step();
    }

    function update(dt) {
      if (mode === 'orbit') {
        orbit.update();
      } else {
        const speed = (keys.shift ? 60 : 25) * dt;
        const fwd = (keys.w - keys.s) * speed;
        const right = (keys.d - keys.a) * speed;
        if (fwd) walk.moveForward(fwd);
        if (right) walk.moveRight(right);
        // Clamp Y
        walkCamera.position.y = 1.7;
      }
    }

    return {
      orbit, walk, setMode, focus, update,
      getMode: () => mode,
    };
  }

  return { create };
})();
