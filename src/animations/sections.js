const revealGroups = [
  '.section__header > *', '.expertise__service',
  '.legal__step-body', '.repair__content', '.repair__visual', '.repair__item',
  '.faq__item', '.cta-banner__inner',
];

export function initSectionAnimations() {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const steps = [...document.querySelectorAll('.legal__step')];
  let timelineVisible = false;
  let frame = 0;

  const reveals = new IntersectionObserver(entries => {
    const visible = entries.filter(entry => entry.isIntersecting);
    visible.forEach(({ target }, index) => {
      reveals.unobserve(target);
      if (!motion.matches) return;
      target.style.setProperty('--reveal-delay', Math.min(index, 3) * 70 + 'ms');
      target.classList.add('scroll-reveal');
    });
  });
  document.querySelectorAll(revealGroups.join(',')).forEach(el => reveals.observe(el));

  function updateTimeline() {
    frame = 0;
    const markers = steps.map(step => step.querySelector('.legal__step-dot').getBoundingClientRect().top);
    const line = window.innerHeight * 0.65;
    steps.forEach((step, index) => {
      step.classList.toggle('legal__step--active', markers[index] <= line);
      if (index + 1 < markers.length) {
        const progress = (line - markers[index]) / (markers[index + 1] - markers[index]);
        step.style.setProperty('--connector-progress', Math.max(0, Math.min(1, progress)));
      }
    });
  }

  function scheduleTimeline() {
    if (timelineVisible && motion.matches && !frame) frame = requestAnimationFrame(updateTimeline);
  }
  const timeline = new IntersectionObserver(([entry]) => {
    timelineVisible = entry.isIntersecting;
    if (motion.matches) updateTimeline();
  });
  timeline.observe(document.querySelector('.legal__timeline'));
  window.addEventListener('scroll', scheduleTimeline, { passive: true });
  window.addEventListener('resize', scheduleTimeline);
  motion.addEventListener('change', scheduleTimeline);
}

export function initPartners() {
  const track = document.querySelector('.partners__track');
  const row = track.querySelector('.partners__slide-row');
  const toggle = document.querySelector('.partners__toggle');
  const copy = row.cloneNode(true);
  copy.removeAttribute('id');
  copy.setAttribute('aria-hidden', 'true');
  copy.querySelectorAll('a').forEach(link => { link.tabIndex = -1; });
  track.append(copy);
  track.classList.add('partners__track--animated');
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const paused = track.classList.toggle('partners__track--paused');
    toggle.textContent = paused ? 'Продолжить движение' : 'Остановить движение';
  });
}
