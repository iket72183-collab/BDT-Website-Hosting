const toggle = document.querySelector('.menu-toggle');
const toggleLabel = toggle?.querySelector('.menu-label') || toggle;
const navigation = document.querySelector('#connect-nav');
function closeMenu() {
  navigation?.classList.remove('is-open');
  toggle?.setAttribute('aria-expanded', 'false');
  if (toggleLabel) toggleLabel.textContent = 'Menu';
}
toggle?.addEventListener('click', () => {
  const open = toggle.getAttribute('aria-expanded') !== 'true';
  toggle.setAttribute('aria-expanded', String(open));
  toggleLabel.textContent = open ? 'Close' : 'Menu';
  navigation.classList.toggle('is-open', open);
});
navigation?.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    toggle.focus();
  }
});

const form = document.querySelector('.inquiry-form');
if (form) {
  window.BDTForms.attach(form, {
    report(message) {
      const status = form.querySelector('.form-status');
      status.hidden = false;
      status.textContent = message;
    },
    sending: 'Sending your consultation request…',
    success: 'Your request has been sent. BDT Talent Group will follow up by email to discuss your workflow and next steps.',
  });
}

// Wait for the destination to be in view before sending light down the steps.
const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
if (!motionPreference.matches && typeof IntersectionObserver !== 'undefined') {
  const threshold = 0.6;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio < threshold) continue;
      const target = entry.target;
      const surface = target.closest('.workflow-cards') || target;
      surface.classList.add('is-lit');
      observer.unobserve(target);
    }
  }, { threshold });
  document.querySelectorAll('.workflow-cards .approved, .services .exhibit')
    .forEach(element => observer.observe(element));
  motionPreference.addEventListener('change', () => {
    observer.disconnect();
    document.querySelectorAll('.workflow-cards.is-lit, .services .exhibit.is-lit')
      .forEach(element => element.classList.remove('is-lit'));
  }, { once: true });
}
