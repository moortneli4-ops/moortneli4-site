// Adapted 2026-12-31 from dsh-superalloy-whale-girl/assets/pet.js. See NOTICE.md and LICENSE.
(function(global){
  function createEngine(canvas, opts) {
    var app = null;
    var model = null;
    var disposed = false;
    var natural = { w: 1, h: 1 };
    var content = { cx: 0.5, cy: 0.5, w: 1, h: 1 };
    var zoom = typeof opts.zoom === 'number' ? opts.zoom : 1;
    var poke = { t: -1, dur: 760, last: 0, blinkUntil: 0 };
    var basin = { v: -1, target: 0, ready: false };
    var basinFrame = 0;
    var gaze = { tx: 0, ty: 0, idleAt: 0 };
    var paused = false;
    var reducedMotion = false;

    try {
      reducedMotion = !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { reducedMotion = false; }

    // PIXI's autoDensity owns the canvas' inline width/height, so the box has to
    // be measured on the canvas' parent — measuring the canvas would feed its own
    // last resize back in and freeze the pet at its first (wrong) size.
    var hostEl = canvas.parentNode || canvas;

    function box() {
      var w = hostEl.clientWidth || 0;
      var h = hostEl.clientHeight || 0;
      if (w < 8 || h < 8) {
        var r = hostEl.getBoundingClientRect();
        w = Math.round(r.width) || 0;
        h = Math.round(r.height) || 0;
      }
      return { w: Math.max(40, Math.round(w)), h: Math.max(40, Math.round(h)) };
    }

    function measureContent() {
      var im = model.internalModel;
      var cm = im.coreModel;
      var ppu = im.pixelsPerUnit || 1;
      var ox = im.originalWidth / 2;
      var oy = im.originalHeight / 2;
      var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      var count = 0;
      try { count = cm.getDrawableCount(); } catch (e) { count = 0; }
      for (var i = 0; i < count; i++) {
        try {
          if (cm.getDrawableDynamicFlagIsVisible && !cm.getDrawableDynamicFlagIsVisible(i)) continue;
          if (cm.getDrawableOpacity(i) <= 0.02) continue;
          var v = cm.getDrawableVertices(i);
          if (!v || v.length < 2) continue;
          for (var k = 0; k < v.length; k += 2) {
            var x = v[k] * ppu + ox;
            var y = -v[k + 1] * ppu + oy;
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        } catch (e) { /* skip drawable */ }
      }
      if (!isFinite(minX) || maxX - minX < 1 || maxY - minY < 1) {
        return { cx: natural.w / 2, cy: natural.h / 2, w: natural.w, h: natural.h };
      }
      var pad = Math.max(10, 0.03 * Math.max(maxX - minX, maxY - minY));
      return {
        cx: (minX + maxX) / 2,
        cy: (minY + maxY) / 2,
        w: (maxX - minX) + pad * 2,
        h: (maxY - minY) + pad * 2
      };
    }

    // Fit the visible content into the box, bottom-centred: the character stands
    // on the box bottom and may grow upward when zoom > 1.
    function layout() {
      if (!app || !model) return;
      var b = box();
      app.renderer.resize(b.w, b.h);
      var s = Math.min(b.w / content.w, b.h / content.h) * zoom;
      model.scale.set(s);
      model.anchor.set(0, 0);
      model.position.set(
        b.w / 2 - content.cx * s,
        b.h - (content.cy + content.h / 2) * s
      );
      if (typeof opts.onLayout === 'function') {
        try { opts.onLayout(); } catch (e) {}
      }
    }

    function onPointerMove(ev) {
      if (!model || disposed || paused) return;
      var r = canvas.getBoundingClientRect();
      if (r.width < 4) return;
      var cx = r.left + r.width * 0.5;
      var cy = r.top + r.height * 0.42;
      var div = Math.max(110, r.width * 1.15);
      var dx = (ev.clientX - cx) / div;
      var dy = (ev.clientY - cy) / div;
      var len = Math.sqrt(dx * dx + dy * dy);
      if (len > 1) { dx /= len; dy /= len; }
      gaze.tx = dx;
      gaze.ty = -dy;
      gaze.idleAt = Date.now();
      model.internalModel.focusController.focus(gaze.tx, gaze.ty);
    }

    function idleGazeLoop() {
      if (disposed) return;
      if (!paused && Date.now() - gaze.idleAt > 4200 && model) {
        gaze.tx = (Math.random() * 2 - 1) * 0.55;
        gaze.ty = (Math.random() * 2 - 1) * 0.45;
        gaze.idleAt = Date.now();
        model.internalModel.focusController.focus(gaze.tx, gaze.ty, false);
      }
      global.setTimeout(idleGazeLoop, 2600 + Math.random() * 2200);
    }

    function hookUpdate() {
      var cm = model.internalModel.coreModel;
      model.internalModel.on('beforeModelUpdate', function () {
        if (poke.blinkUntil && performance.now() < poke.blinkUntil) {
          try {
            cm.setParameterValueById('ParamEyeLOpen', 0, 1);
            cm.setParameterValueById('ParamEyeROpen', 0, 1);
          } catch (e) {}
        }
        if (poke.t >= 0) {
          var now = performance.now();
          var step = poke.last ? Math.min(80, now - poke.last) : 16;
          poke.last = now;
          poke.t += step;
          var p = poke.t / poke.dur;
          if (p >= 1) { poke.t = -1; poke.last = 0; }
          else {
            var env = Math.sin(Math.PI * p);
            try {
              cm.addParameterValueById('ParamAngleZ', Math.sin(p * Math.PI * 2.1) * 15 * env);
              cm.addParameterValueById('ParamAngleY', -9 * env);
              cm.addParameterValueById('ParamBodyAngleX', Math.sin(p * Math.PI * 2.1) * 5 * env);
            } catch (e) {}
          }
        }
        // the framework restores the saved parameter snapshot after every update,
        // so a held parameter must be written on every frame.
        if (basin.v >= 0) {
          var d = basin.target - basin.v;
          if (Math.abs(d) > 0.002) basin.v += d * 0.18;
          else basin.v = basin.target;
        }
      });

    // ...but a write from beforeModelUpdate is discarded: the framework
    // loadParameters() at the top of the next update restores the snapshot
    // taken at the end of the previous one. A plain rAF lands *after* the
    // ticker, so the value becomes part of that snapshot and sticks.
    basinWriter();
  }
    function basinWriter() {
      if (disposed || paused) return;
      if (basin.ready) {
        try { model.internalModel.coreModel.setParameterValueById('Param4', basin.v >= 0 ? basin.v : 0, 1); } catch (e) {}
      }
      basinFrame = global.requestAnimationFrame(basinWriter);
    }

    function pokeNow(cssHost) {
      poke.t = 0;
      poke.last = 0;
      poke.blinkUntil = performance.now() + 130;
      if (!cssHost || !cssHost.animate || reducedMotion) return;
      try {
        cssHost.animate([
          { transform: 'translateY(0) scale(1, 1)' },
          { transform: 'translateY(3px) scale(1.035, 0.965)', offset: 0.18 },
          { transform: 'translateY(-11px) scale(0.985, 1.02)', offset: 0.46 },
          { transform: 'translateY(1px) scale(1.01, 0.99)', offset: 0.76 },
          { transform: 'translateY(0) scale(1, 1)' }
        ], { duration: 620, easing: 'cubic-bezier(.3,1.4,.5,1)' });
      } catch (e) {}
    }

    var engine = {
      get model() { return model; },
      get app() { return app; },
      get content() { return content; },
      poke: pokeNow,
      pokeState: poke,
      basinState: basin,
      layout: layout,
      setBasin: function (on) {
        if (!basin.ready) return;
        basin.target = on ? 1 : 0;
        if (on && basin.v < 0.02) basin.v = 0;
      },
      setPaused: function (v) {
        if (paused === !!v) return;
        paused = !!v;
        if (model) model.autoUpdate = !paused;
        if (!app) return;
        if (paused) { app.stop(); global.cancelAnimationFrame(basinFrame); }
        else { app.start(); basinWriter(); }
      },
      destroy: function () {
        disposed = true;
        try { if (app) app.destroy(false, { children: true }); } catch (e) {}
      }
    };

    var PIXI = global.PIXI;
    var live2d = PIXI && PIXI.live2d;
    if (!live2d || !live2d.Live2DModel) return Promise.reject(new Error('pixi-live2d-display unavailable'));
    if (live2d.config) live2d.config.logLevel = live2d.config.LOG_LEVEL_WARNING;

    var b0 = box();
    app = new PIXI.Application({
      view: canvas,
      width: b0.w,
      height: b0.h,
      backgroundAlpha: 0,
      antialias: true,
      autoDensity: true,
      resolution: Math.min(global.devicePixelRatio || 1, 2),
      powerPreference: 'low-power',
      preserveDrawingBuffer: false
    });
    app.ticker.maxFPS = 30;

    return live2d.Live2DModel.from(opts.modelUrl, {
      autoInteract: false,
      autoUpdate: true
    }).then(function (m) {
      model = m;
      natural.w = m.internalModel.originalWidth || 1024;
      natural.h = m.internalModel.originalHeight || 1024;
      app.stage.addChild(m);
      content = measureContent();
      layout();
      try {
        var cm = m.internalModel.coreModel;
        basin.ready = cm.getParameterIndex('Param4') >= 0;
        basin.v = 0;
        basin.target = 0;
      } catch (e) { basin.ready = false; }
      hookUpdate();
      global.addEventListener('pointermove', onPointerMove, { passive: true });
      idleGazeLoop();
      if (typeof global.ResizeObserver === 'function') {
        try {
          new global.ResizeObserver(function () { layout(); }).observe(hostEl);
        } catch (e) {}
      }
      return engine;
    });
  }

global.createWhaleEngine=createEngine;
})(window);
