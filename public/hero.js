// One scroll timeline drives both the video and the service stages.
(() => {
  const hero = document.getElementById('hero');
  const screen = hero.querySelector('.hero__screen');
  const video = hero.querySelector('.hero__video');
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

  function seek() {
    if (video.readyState < 2 || video.seeking) return;
    video.hidden = false;
    const time = targetFrame / 30;
    if (Math.abs(video.currentTime - time) > 1 / 60) video.currentTime = time;
  }

  function render(progress) {
    targetFrame = Math.round(progress * duration * 30);
    const time = targetFrame / 30;
    select(stages.findLastIndex(stage => stage.start <= time));
    seek();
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
      const width = matchMedia('(max-width: 700px)').matches ? 640 : 960;
      video.preload = 'auto';
      video.src = new URL('scroll-' + width + '.mp4', poster.src).href;
      video.addEventListener('loadeddata', seek);
      video.addEventListener('seeked', seek);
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
