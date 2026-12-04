// Runs before the first paint so a reload can start on the restored scene.
(() => {
  const cinematic = matchMedia('(min-height: 32rem) and (prefers-reduced-motion: no-preference), (min-width: 40rem) and (min-height: 20rem) and (prefers-reduced-motion: no-preference)');
  const hero = document.getElementById('hero');
  const track = hero.parentElement;
  const frame = document.getElementById('hero-frame');
  const scenes = [...hero.querySelectorAll('.hero__scene')];
  const fills = [...hero.querySelectorAll('.hero__indicator-fill')];
  const hint = document.getElementById('scroll-hint');
  const video = hero.querySelector('.hero__video');
  let stop;

  function start(restored) {
    const animations = [];
    let previous = -1;

    // Pause each effect on a common one-second timeline driven by scroll.
    function transition(element, start, end, from, to) {
      const keys = [{ ...from, offset: 0 }, { ...from, offset: start, easing: 'cubic-bezier(.16,1,.3,1)' },
        { ...to, offset: end }, { ...to, offset: 1 }];
      const effect = element.animate(keys, { duration: 1000, fill: 'both' });
      effect.pause();
      animations.push(effect);
    }

    scenes.forEach((scene, i) => {
      // Combine entry and exit into a single effect for each property.
      const enter = [0, .12, .44, .76][i];
      const exit = [.12, .44, .76, 1][i];
      function reveal(el, enterAt, exitAt, travel) {
        const keys = [];
        const key = (offset, opacity, y) => ({
          offset, opacity, ...(travel ? { transform: 'translateY(' + y + 'px)' } : {}),
          easing: 'cubic-bezier(.16,1,.3,1)',
        });
        if (i) keys.push(key(0, 0, 20), key(enterAt, 0, 20));
        keys.push(key(i ? enterAt + (travel ? .07 : .1) : 0, 1, 0));
        if (i < 3) keys.push(key(exitAt, 1, 0), key(exitAt + .08, 0, -20), key(1, 0, -20));
        else keys.push(key(1, 1, 0));
        const effect = el.animate(keys, { duration: 1000, fill: 'both' });
        effect.pause();
        animations.push(effect);
      }
      reveal(scene, enter, exit, false);
      for (const [selector, delay, lead] of [['label', .08, .04], ['title', .1, .06], ['description', .13, .08]]) {
        reveal(scene.querySelector('.hero__' + selector), enter + delay, exit - lead, true);
      }
    });
    const cta = hero.querySelector('.hero__cta');
    transition(cta, .92, .98, { opacity: 0 }, { opacity: 1 });

    // Keep at most one seek in flight. On completion, jump to the latest scroll position.
    let targetFrame = 0;
    function seek() {
      if (video.readyState < 2 || video.seeking) return;
      const time = targetFrame / 30;
      video.hidden = false;
      if (Math.abs(video.currentTime - time) > 1 / 60) video.currentTime = time;
    }
    video.addEventListener('loadeddata', seek);
    video.addEventListener('seeked', seek);
    const width = matchMedia('(max-width: 700px)').matches ? 640 : 960;
    video.preload = 'auto';
    video.src = new URL('scroll-' + width + '.mp4', frame.src).href;

    function progress() {
      const rect = track.getBoundingClientRect();
      return Math.max(0, Math.min(1, -rect.top / (rect.height - hero.offsetHeight)));
    }

    function render(p) {
      if (p === previous) return;
      previous = p;
      targetFrame = Math.round(180 * p);
      seek();
      for (const effect of animations) effect.currentTime = p * 980;
      const t = p * .98;
      const current = t < .18 ? 0 : t < .50 ? 1 : t < .82 ? 2 : 3;
      scenes.forEach((scene, i) => { scene.inert = i !== current; });
      cta.inert = t < .92;
      fills.forEach((fill, i) => { fill.style.height = Math.min(1, Math.max(0, 4 * p - i)) * 100 + '%'; });
      hint.hidden = p > .02;
    }
    let tick = 0;
    const sync = () => {
      if (tick) return;
      tick = requestAnimationFrame(() => {
        tick = 0;
        render(progress());
      });
    };
    const save = () => {
      try { history.replaceState({ ...history.state, heroProgress: progress() }, ''); } catch {}
    };
    render(restored ?? progress());
    addEventListener('scroll', sync, { passive: true });
    addEventListener('resize', sync);
    addEventListener('pagehide', save);
    return () => {
      video.removeEventListener('loadeddata', seek);
      video.removeEventListener('seeked', seek);
      video.hidden = true;
      video.removeAttribute('src');
      video.load();
      cancelAnimationFrame(tick);
      removeEventListener('scroll', sync);
      removeEventListener('resize', sync);
      removeEventListener('pagehide', save);
      animations.forEach(effect => effect.cancel());
      scenes.forEach(scene => { scene.inert = false; });
      cta.inert = false;
      hint.hidden = false;
    };
  }
  function update(restored) {
    stop?.();
    stop = cinematic.matches ? start(restored) : undefined;
  }
  const saved = history.state?.heroProgress;
  update(performance.getEntriesByType('navigation')[0]?.type === 'reload' && Number.isFinite(saved) ? saved : undefined);
  cinematic.addEventListener('change', () => update());
})();
