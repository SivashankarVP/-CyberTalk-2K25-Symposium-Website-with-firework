/* Fireworks + overlapping cracker blasts (JS-only, no sounds) */
(function () {
  'use strict';

  /* ------------ CONFIG ------------ */
  const AUTO_LAUNCH_INTERVAL = 900; // ms between automatic launches
  const MIN_SIMULTANEOUS_CRACKERS = 2; 
  const MAX_SIMULTANEOUS_CRACKERS = 4; 
  const RESTART_DELAY = 300000; // 5 minutes after disappearance
  /* -------------------------------- */

  // Create canvas and overlay UI
  const canvas = document.createElement('canvas');
  canvas.style.position = 'fixed';
  canvas.style.top = '0';
  canvas.style.left = '0';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.zIndex = '9999';
  canvas.style.pointerEvents = 'auto';
  document.body.appendChild(canvas);
  const ctx = canvas.getContext('2d');

  function resizeCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resizeCanvas();
  window.addEventListener('resize', resizeCanvas);

  // overlay instruction
  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.left = '0';
  overlay.style.top = '0';
  overlay.style.width = '100%';
  overlay.style.height = '100%';
  overlay.style.display = 'flex';
  overlay.style.alignItems = 'center';
  overlay.style.justifyContent = 'center';
  overlay.style.zIndex = '10000';
  overlay.style.pointerEvents = 'auto';
  overlay.style.background = 'rgba(0,0,0,0.25)';
  overlay.innerHTML = `<div style="background:rgba(255,255,255,0.95); color:#111; padding:18px 22px; border-radius:10px; text-align:center; font-family:system-ui,Segoe UI,Arial; box-shadow:0 6px 18px rgba(0,0,0,0.25); cursor:pointer;">
    Click to start fireworks 🎆
  </div>`;
  document.body.appendChild(overlay);

  /* ---------- Fireworks engine ---------- */
  const rand = (mi, ma) => ~~((Math.random() * (ma - mi + 1)) + mi);
  const hitTest = (x1,y1,w1,h1,x2,y2,w2,h2)=>!(x1+w1<x2||x2+w2<x1||y1+h1<y2||y2+h2<y1);

  const engine = {
    cw: window.innerWidth,
    ch: window.innerHeight,
    particles: [],
    fireworks: [],
    partCount: 100,
    partSpeed: 4,
    partSpeedVariance: 10,
    partWind: 50,
    partFriction: 6,
    partGravity: 0.9,
    hueMin: 0,
    hueMax: 360,
    fworkSpeed: 4,
    fworkAccel: 10,
    hueVariance: 30,
    clearAlpha: 20,
    running: false
  };

  function createParticles(x,y,hue, localCount = null) {
    var count = localCount != null ? localCount : engine.partCount;
    var i = count;
    while(i--){
      const p = {
        x, y,
        coordLast: [{x,y},{x,y},{x,y}],
        angle: rand(0,360),
        speed: rand(engine.partSpeed - engine.partSpeedVariance, engine.partSpeed + engine.partSpeedVariance),
        friction: 1 - engine.partFriction/100,
        gravity: engine.partGravity * (0.8 + Math.random()*0.8),
        hue: rand(hue - engine.hueVariance, hue + engine.hueVariance),
        brightness: rand(50,80),
        alpha: rand(40,100)/100,
        decay: rand(8,35)/1000,
        wind: (rand(0,engine.partWind) - (engine.partWind/2))/25,
        lineWidth: 1 + Math.random()*1.5
      };
      engine.particles.push(p);
    }
  }

  function createFirework(sx,sy,tx,ty) {
    engine.fireworks.push({
      x: sx,
      y: sy,
      coordLast: [{x:sx,y:sy},{x:sx,y:sy},{x:sx,y:sy}],
      targetX: tx,
      targetY: ty,
      speed: engine.fworkSpeed * (0.9 + Math.random()*0.4),
      angle: Math.atan2(ty - sy, tx - sx),
      acceleration: engine.fworkAccel/100 * (0.8 + Math.random()*0.6),
      hue: rand(engine.hueMin, engine.hueMax),
      brightness: rand(50,80),
      alpha: 1,
      lineWidth: 1
    });
  }

  function updateParticles() {
    var i = engine.particles.length;
    while(i--){
      var p = engine.particles[i];
      var radians = p.angle * Math.PI / 180;
      var vx = Math.cos(radians) * p.speed;
      var vy = Math.sin(radians) * p.speed;
      p.speed *= p.friction;
      p.coordLast[2] = p.coordLast[1];
      p.coordLast[1] = p.coordLast[0];
      p.coordLast[0] = {x: p.x, y: p.y};
      p.x += vx; p.y += vy; p.y += p.gravity; p.angle += p.wind; p.alpha -= p.decay;
      if (!hitTest(0,0,engine.cw,engine.ch,p.x-1,p.y-1,2,2) || p.alpha < .05) {
        engine.particles.splice(i,1);
      }
    }
  }

  function updateFireworks() {
    var i = engine.fireworks.length;
    while(i--){
      var f = engine.fireworks[i];
      var vx = Math.cos(f.angle) * f.speed;
      var vy = Math.sin(f.angle) * f.speed;
      f.speed *= 1 + f.acceleration;
      f.coordLast[2] = f.coordLast[1];
      f.coordLast[1] = f.coordLast[0];
      f.coordLast[0] = {x: f.x, y: f.y};

      if (Math.abs(f.x - f.targetX) < Math.abs(vx) && Math.abs(f.y - f.targetY) < Math.abs(vy)) {
        const simult = rand(MIN_SIMULTANEOUS_CRACKERS, MAX_SIMULTANEOUS_CRACKERS);
        for (let s = 0; s < simult; s++) {
          const offsetX = (Math.random() - 0.5) * 80;
          const offsetY = (Math.random() - 0.5) * 60;
          createParticles(f.targetX + offsetX, f.targetY + offsetY, f.hue, Math.max(40, ~~(engine.partCount / (1 + simult / 2))));
        }
        engine.fireworks.splice(i,1);
      } else {
        f.x += vx; f.y += vy;
      }
    }
  }

  function drawParticles() {
    var i = engine.particles.length;
    while(i--){
      var p = engine.particles[i];
      var coordRand = (rand(1,3) - 1);
      ctx.beginPath();
      ctx.moveTo(p.coordLast[coordRand].x, p.coordLast[coordRand].y);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'hsla(' + p.hue + ',100%,' + p.brightness + '%,' + p.alpha + ')';
      ctx.lineWidth = p.lineWidth;
      ctx.stroke();
    }
  }

  function drawFireworks() {
    var i = engine.fireworks.length;
    ctx.globalCompositeOperation = 'lighter';
    while(i--){
      var f = engine.fireworks[i];
      var coordRand = (rand(1,3) - 1);
      ctx.beginPath();
      ctx.moveTo(f.coordLast[coordRand].x, f.coordLast[coordRand].y);
      ctx.lineTo(f.x, f.y);
      ctx.strokeStyle = 'hsla(' + f.hue + ',100%,' + f.brightness + '%,' + f.alpha + ')';
      ctx.lineWidth = f.lineWidth;
      ctx.stroke();
    }
  }

  function loop() {
    if (!engine.running) return;
    requestAnimationFrame(loop);
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = 'rgba(255,255,255,' + (engine.clearAlpha/100) + ')';
    ctx.fillRect(0, 0, engine.cw, engine.ch);
    updateFireworks();
    updateParticles();
    drawFireworks();
    drawParticles();

    // check if all fireworks and particles disappeared
    if (engine.particles.length === 0 && engine.fireworks.length === 0) {
      engine.running = false;
      stopAutoLaunch();
      setTimeout(() => {
        engine.running = true;
        startAutoLaunch();
        loop();
      }, RESTART_DELAY);
    }
  }

  /* ---------- Auto-launch ---------- */
  let autoLaunchTimer = null;

  function startAutoLaunch() {
    if (autoLaunchTimer) return;
    autoLaunchTimer = setInterval(() => {
      const x = rand(100, engine.cw - 100);
      const y = rand(60, engine.ch / 2);
      createFirework(engine.cw/2 + (Math.random()*200-100), engine.ch, x, y);
      if (Math.random() < 0.45) {
        const x2 = Math.min(engine.cw-60, Math.max(60, x + (Math.random()*200 - 100)));
        const y2 = Math.max(40, y + (Math.random()*30 - 15));
        createFirework(engine.cw/2 + (Math.random()*200-100), engine.ch, x2, y2);
      }
    }, AUTO_LAUNCH_INTERVAL);
  }

  function stopAutoLaunch() {
    if (autoLaunchTimer) {
      clearInterval(autoLaunchTimer);
      autoLaunchTimer = null;
    }
  }

  /* ---------- Interaction ---------- */
  const startHandler = (e) => {
    overlay.style.display = 'none';
    engine.running = true;
    loop();
    startAutoLaunch();
    overlay.removeEventListener('click', startHandler);
    window.removeEventListener('keydown', startHandler);
  };
  overlay.addEventListener('click', startHandler);
  window.addEventListener('keydown', startHandler);

  canvas.addEventListener('click', (ev) => {
    if (!engine.running) return;
    const rect = canvas.getBoundingClientRect();
    const tx = ev.clientX - rect.left;
    const ty = ev.clientY - rect.top;
    const num = 1 + Math.floor(Math.random()*3);
    for (let i = 0; i < num; i++) {
      const sx = engine.cw/2 + (Math.random()*200 - 100);
      const sy = engine.ch;
      createFirework(sx, sy, tx + (Math.random()*80 - 40), ty + (Math.random()*40 - 20));
    }
  });

  // ensure initial canvas white background
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, engine.cw, engine.ch);
})();
