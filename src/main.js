import { initNavbar } from './components/navbar.js';

import { initSectionAnimations, initPartners } from './animations/sections.js';

initNavbar();
initSectionAnimations();
initPartners();

const botUsername = import.meta.env.VITE_TELEGRAM_BOT_USERNAME;
if (/^[a-z][a-z0-9_]{1,28}bot$/i.test(botUsername ?? '')) {
  const contact = document.getElementById('telegram-contact');
  contact.querySelector('a').href = 'https://t.me/' + botUsername;
  contact.hidden = false;
}
