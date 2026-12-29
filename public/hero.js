// One scroll timeline drives both the video and the service stages.
(() => {
  const hero = document.getElementById('hero');
  const screen = hero.querySelector('.hero__screen');
  const video = hero.querySelector('.hero__video');
  const canvas = hero.querySelector('.hero__frames');
  const compact = matchMedia('(max-width: 700px), (pointer: coarse)');
  const poster = hero.querySelector('.hero__frame');
  const title = hero.querySelector('.hero__title');
  const firstTitle = title.textContent;
  const navigation = hero.querySelector('.hero__stages');
  const stages = Array.from(navigation.querySelectorAll('button'), button => ({
    button,
    title: button.dataset.title || firstTitle,
    start: Number(button.dataset.start),
    cue: Number(button.dataset.cue),
  }));
  const motion = matchMedia('(prefers-reduced-motion: no-preference) and (min-height: 20rem)');
  const duration = 6;
  let activeStage = 0;
  let targetFrame = 0;
  let tick = 0;

  function select(index) {
    if (activeStage === index) return;
    stages[activeStage].button.removeAttribute('aria-current');
    activeStage = index;
    stages[index].button.setAttribute('aria-current', 'step');
    title.textContent = stages[index].title;
  }

  // Each sheet packs up to 31 consecutive frames in six columns.
  const framesPerSheet = 31;
  const lastSheet = 5;
  const sheets = new Map();
  let fallbackSheet;
  let context;
  let drawnFrame = -1;
  let direction = 1;

  function requestSheet(index) {
    if (sheets.has(index)) return sheets.get(index);
    const image = new Image();
    image.decoding = 'async';
    const entry = { image, ready: false };
    sheets.set(index, entry);
    image.src = new URL('scroll-mobile-' + index + '.webp', poster.src).href;
    image.decode().then(() => {
      if (sheets.get(index) !== entry) return;
      entry.ready = true;
      drawFrame();
    }).catch(() => {
      if (sheets.get(index) !== entry) return;
      entry.failed = true;
      drawFrame();
    });
    return entry;
  }

  function drawFrame() {
    if (!context || targetFrame === drawnFrame) return;
    const index = Math.floor(targetFrame / framesPerSheet);
    for (const cached of sheets.keys()) {
      if (Math.abs(cached - index) > 1) sheets.delete(cached);
    }
    const sheet = requestSheet(index);
    let tile = targetFrame % framesPerSheet;
    let columns = 6;
    let image = sheet.image;
    if (sheet.failed) {
      // The previous compact JPEG is also usable when WebP is unavailable.
      if (!fallbackSheet) {
        fallbackSheet = new Image();
        fallbackSheet.onload = drawFrame;
        fallbackSheet.src = new URL('scroll-mobile.jpg', poster.src).href;
      }
      if (!fallbackSheet.complete || !fallbackSheet.naturalWidth) return;
      image = fallbackSheet;
      tile = Math.round(targetFrame / 3);
      columns = 8;
    } else if (!sheet.ready) return;
    const { width, height } = canvas;
    context.drawImage(image, (tile % columns) * width, Math.floor(tile / columns) * height,
      width, height, 0, 0, width, height);
    drawnFrame = targetFrame;
    canvas.hidden = false;
    const next = index + direction;
    if (next >= 0 && next <= lastSheet) requestSheet(next);
  }

  function loadSheet() {
    context = canvas.getContext('2d', { alpha: false });
    drawFrame();
  }

  function seek() {
    if (video.readyState < 2 || video.seeking) return;
    video.hidden = false;
    const time = targetFrame / 30;
    if (Math.abs(video.currentTime - time) > 1 / 60) video.currentTime = time;
  }

  function render(progress) {
    const frame = Math.round(progress * duration * 30);
    if (frame !== targetFrame) direction = Math.sign(frame - targetFrame);
    targetFrame = frame;
    const time = targetFrame / 30;
    let index = stages.length - 1;
    while (index > 0 && stages[index].start > time) index--;
    select(index);
    if (context) drawFrame();
    else seek();
  }

  function progress() {
    const distance = Math.max(1, hero.offsetHeight - screen.offsetHeight);
    return Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / distance));
  }

  function schedule() {
    if (tick) return;
    tick = requestAnimationFrame(() => {
      tick = 0;
      render(progress());
    });
  }

  stages.forEach((stage, index) => {
    stage.button.addEventListener('click', () => {
      if (!motion.matches) {
        select(index);
        return;
      }
      const top = hero.getBoundingClientRect().top + scrollY;
      scrollTo(0, top + (hero.offsetHeight - screen.offsetHeight) * stage.cue / duration);
    });
  });

  function configure(restored) {
    hero.classList.toggle('hero--cinematic', motion.matches);
    if (motion.matches) {
      if (compact.matches) {
        loadSheet();
      } else {
        video.preload = 'auto';
        video.addEventListener('loadeddata', seek);
        video.addEventListener('seeked', seek);
        video.addEventListener('error', loadSheet);
        video.src = new URL('scroll-960.mp4', poster.src).href;
      }
      addEventListener('scroll', schedule, { passive: true });
      addEventListener('resize', schedule);
      render(restored ?? progress());
    } else {
      removeEventListener('scroll', schedule);
      removeEventListener('resize', schedule);
      cancelAnimationFrame(tick);
      tick = 0;
      video.removeEventListener('loadeddata', seek);
      video.removeEventListener('seeked', seek);
      video.removeEventListener('error', loadSheet);
      sheets.clear();
      if (fallbackSheet) fallbackSheet.onload = null;
      fallbackSheet = undefined;
      context = undefined;
      direction = 1;
      drawnFrame = -1;
      canvas.hidden = true;
      video.hidden = true;
      if (video.hasAttribute('src')) {
        video.removeAttribute('src');
        video.load();
      }
      select(0);
    }
    navigation.hidden = false;
  }

  addEventListener('pagehide', () => {
    if (motion.matches) {
      try { history.replaceState({ ...history.state, heroProgress: progress() }, ''); } catch {}
    }
  });
  const saved = history.state?.heroProgress;
  const reload = performance.getEntriesByType('navigation')[0]?.type === 'reload';
  configure(reload && Number.isFinite(saved) ? saved : undefined);
  motion.addEventListener('change', () => configure());
})();
