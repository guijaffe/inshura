export function initNavbar() {
  const navbar = document.getElementById('navbar');
  const burger = document.getElementById('navbar-burger');
  const menu = document.getElementById('navbar-menu');

  const heroObserver = new IntersectionObserver(([entry]) => {
    navbar.classList.toggle('navbar--over-hero', entry.isIntersecting);
  }, { rootMargin: '-64px 0px 0px' });
  heroObserver.observe(document.getElementById('hero'));

  function setOpen(open) {
    burger.setAttribute('aria-expanded', String(open));
    burger.classList.toggle('navbar__menu-toggle--open', open);
    menu.classList.toggle('navbar__menu--open', open);
  }

  burger.addEventListener('click', () => setOpen(burger.getAttribute('aria-expanded') === 'false'));
  navbar.addEventListener('focusout', event => {
    if (!navbar.contains(event.relatedTarget)) setOpen(false);
  });
  document.addEventListener('pointerdown', event => {
    if (!navbar.contains(event.target)) setOpen(false);
  });
  navbar.addEventListener('keydown', event => {
    if (event.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      burger.focus();
    }
  });
  menu.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link) return;
    setOpen(false);
    const target = document.getElementById(link.hash.slice(1));
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  });
  matchMedia('(max-width: 68rem)').addEventListener('change', () => setOpen(false));

  // Apply smooth scrolling only to user-activated anchors so direct links
  // and browser scroll restoration can settle immediately.
  document.addEventListener('click', event => {
    if (!event.target.closest('a[href^="#"]') || event.defaultPrevented) return;
    const root = document.documentElement;
    root.classList.add('anchor-navigation');
    requestAnimationFrame(() => root.classList.remove('anchor-navigation'));
  });

  const links = Array.from(menu.querySelectorAll('a'));
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const link = links.find(link => link.hash === '#' + entry.target.id);
      link.classList.toggle('navbar__link--active', entry.isIntersecting);
      if (entry.isIntersecting) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }, { rootMargin: '-25% 0px -74% 0px' });
  links.forEach(link => observer.observe(document.getElementById(link.hash.slice(1))));
}
