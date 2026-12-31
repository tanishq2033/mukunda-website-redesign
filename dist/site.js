// Shared interactive behavior across all Mukunda Infraventures pages
(function initLogoCover() {
  const root = document.documentElement;
  const cover = document.getElementById('logoCover');
  if (!cover || !root.classList.contains('cover-on')) return;
  let dismissed = false;
  function finish() {
    root.classList.remove('cover-on', 'cover-leaving');
  }
  function dismiss() {
    if (dismissed) return;
    dismissed = true;
    root.classList.add('cover-leaving');
    root.classList.remove('cover-on');
    window.setTimeout(finish, 680);
  }
  cover.addEventListener('click', dismiss, { once: true });
  window.setTimeout(dismiss, 1180);
  window.setTimeout(finish, 2300);
  window.addEventListener('pageshow', e => { if (e.persisted) finish(); });
})();

(function initPageTransitions() {
  const root = document.documentElement;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function resetAll() {
    root.classList.remove('page-leave', 'page-leave-go', 'page-enter', 'page-enter-go');
  }
  if (reduced) {
    resetAll();
    return;
  }
  if (root.classList.contains('page-enter')) {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('page-enter-go');
    }));
    window.setTimeout(resetAll, 1320);
  }
  window.addEventListener('pageshow', e => { if (e.persisted) resetAll(); });

  const norm = p => (p || '/').replace(/\/index\.html$/, '/') || '/';
  document.addEventListener('click', e => {
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const link = e.target.closest('a[href]');
    if (!link) return;
    if (link.target && link.target !== '_self') return;
    if (link.hasAttribute('download')) return;
    const href = link.getAttribute('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:') || href.startsWith('javascript:')) return;
    let url;
    try { url = new URL(href, location.href); } catch (_) { return; }
    if (url.origin !== location.origin) return;
    if (norm(url.pathname) === norm(location.pathname) && url.hash) return;
    e.preventDefault();
    try { sessionStorage.setItem('mukunda_enter', '1'); } catch (_) {}
    root.classList.remove('cover-on', 'cover-leaving');
    root.classList.add('page-leave');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      root.classList.add('page-leave-go');
    }));
    window.setTimeout(() => { location.href = url.href; }, 430);
  });
})();

const menuBtn = document.getElementById('menuBtn');
const siteNav = document.querySelector('.site-nav');
if (menuBtn && siteNav) {
  menuBtn.addEventListener('click', () => {
    const open = siteNav.classList.toggle('open');
    menuBtn.setAttribute('aria-expanded', open);
  });
  siteNav.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
    siteNav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  }));
}

// Sticky scrolled header & floating Enquire Now pill
const siteHeader = document.getElementById('siteHeader');
const enquireFab = document.getElementById('enquireFab');
function onScroll() {
  const y = window.scrollY;
  if (siteHeader) siteHeader.classList.toggle('scrolled', y > 20);
  if (enquireFab) enquireFab.classList.toggle('show', y > 360);

}
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Sync red active underline between Locations & Contact on contact.html
(function initContactNavHighlight() {
  if (!/\/contact\.html$/i.test(location.pathname)) return;
  const nav = document.querySelector('.site-nav');
  if (!nav) return;
  const locLink = nav.querySelector('a[href="contact.html#locations"]');
  const contactLink = nav.querySelector('a[href="contact.html"]');
  const locSection = document.getElementById('locations');
  if (!locLink || !contactLink) return;

  function setLocationsActive(isLocations) {
    locLink.classList.toggle('active', isLocations);
    contactLink.classList.toggle('active', !isLocations);
  }

  function syncByPosition() {
    if (location.hash === '#locations') {
      setLocationsActive(true);
      return;
    }
    if (locSection) {
      const rect = locSection.getBoundingClientRect();
      setLocationsActive(rect.top <= 160 && rect.bottom > 160);
    } else {
      setLocationsActive(false);
    }
  }

  locLink.addEventListener('click', () => setLocationsActive(true));
  contactLink.addEventListener('click', () => setLocationsActive(false));
  window.addEventListener('hashchange', syncByPosition);
  window.addEventListener('scroll', () => {
    if (locSection) {
      const rect = locSection.getBoundingClientRect();
      setLocationsActive(rect.top <= 160 && rect.bottom > 160);
    }
  }, { passive: true });
  syncByPosition();
})();

// Shared Modal (Enquiry wizard & Film player)
const modal = document.getElementById('modal');
const panel = document.getElementById('panel');
if (modal && panel) {
  modal.addEventListener('close', () => panel.replaceChildren());
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
  modal.addEventListener('close', () => { if (panel) panel.replaceChildren(); });
}

function makeDriveFrame(title, driveUrl) {
  const frame = document.createElement('iframe');
  frame.src = driveUrl;
  frame.title = title;
  frame.allow = 'autoplay; fullscreen';
  frame.allowFullscreen = true;
  return frame;
}

function openFilmUrl(title, meta, videoUrl, poster, isYouTube, driveFallbackUrl) {
  if (!modal || !panel) return;
  const media = new URL(videoUrl, location.href);
  const allowedOrigins = isYouTube
    ? ['https://www.youtube.com']
    : [location.origin, 'https://mukundainfraventures.in', 'https://drive.google.com'];
  if (!allowedOrigins.includes(media.origin)) return;

  const wrapper = document.createElement('div');
  wrapper.className = 'film-wrap';
  const eyebrow = document.createElement('div');
  eyebrow.className = 'eyebrow';
  eyebrow.textContent = meta;
  const heading = document.createElement('h3');
  heading.textContent = title;
  let player;
  if (isYouTube) {
    player = document.createElement('iframe');
    player.src = media.href;
    player.title = title;
    player.allow = 'autoplay; encrypted-media; picture-in-picture';
    player.allowFullscreen = true;
  } else if (media.origin === 'https://drive.google.com') {
    player = makeDriveFrame(title, media.href);
  } else {
    player = document.createElement('video');
    player.src = media.href;
    player.controls = true;
    player.playsInline = true;
    player.autoplay = true;
    player.preload = 'metadata';
    if (poster) player.poster = poster;
    if (driveFallbackUrl) {
      player.addEventListener('error', () => {
        try {
          const fb = new URL(driveFallbackUrl);
          if (fb.origin === 'https://drive.google.com') {
            player.replaceWith(makeDriveFrame(title, fb.href));
          }
        } catch (_) {}
      }, { once: true });
    }
  }
  wrapper.append(eyebrow, heading, player);
  panel.replaceChildren(wrapper);
  modal.showModal();
}

const enquiryProjects = [
  'Ayodhya (Tarodi)',
  'Karmabhoomi (Bhandara Rd)',
  'Vraj (Jamtha)',
  'Dwarka (Sumthana · Upcoming)',
  'Govardhan (Khasarmari)',
  'Not sure yet'
];

function openEnquiry(interest, preset) {
  const visit = Boolean(preset) || interest === 'Schedule Site Visit';
  const page = location.pathname.split('/').pop().replace('.html', '');
  const slugs = ['ayodhya', 'karmabhoomi', 'vraj', 'dwarka', 'govardhan'];
  const selected = interest === 'Industrial Plots' ? 1 : slugs.indexOf(page);
  panel.innerHTML = `
    <div class="wizard">
      <div class="eyebrow">Mukunda · Nagpur</div>
      <h3>${visit ? 'Request a site visit' : 'Enquire about plots'}</h3>
      <form class="wizard-fields">
        <label>Project<select name="project"></select></label>
        <label>Your name<input name="visitor" autocomplete="name" required maxlength="80" placeholder="Full name"></label>
        ${visit ? '<label>Preferred date (optional)<input name="date" type="date"></label>' : ''}
        <label>Message (optional)<textarea name="note" rows="2" maxlength="450" placeholder="Plot size, budget or questions"></textarea></label>
        <button class="btn-pill solid" type="submit">Continue to WhatsApp ↗</button>
        <small>Review and send your request in WhatsApp. Our team will confirm availability there.</small>
      </form>
    </div>`;
  const form = panel.querySelector('form');
  const fields = form.elements;
  enquiryProjects.forEach((project, index) => {
    if (interest === 'Residential Plots' && index === 1) return;
    fields.project.add(new Option(project, project, false, index === (selected < 0 ? 5 : selected)));
  });
  if (visit) fields.date.min = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Kolkata' });
  fields.visitor.oninput = () => fields.visitor.setCustomValidity('');
  form.onsubmit = event => {
    event.preventDefault();
    const visitor = fields.visitor.value.trim();
    if (!visitor) {
      fields.visitor.setCustomValidity('Please enter your name.');
      fields.visitor.reportValidity();
      return;
    }
    const request = visit ? 'I would like to arrange a site visit.' : 'Please share plot details and availability.';
    const message = [
      'Hello, I’m ' + visitor + '. ' + request,
      'Project: ' + fields.project.value,
      interest?.endsWith('Plots') && interest,
      fields.date?.value && 'Preferred date: ' + fields.date.value,
      fields.note.value.trim()
    ].filter(Boolean).join('\n');
    window.open('https://wa.me/918956944837?text=' + encodeURIComponent(message), '_blank', 'noopener');
  };
  modal.showModal();
  modal.scrollTop = 0;
}

// Inline contact page form -> WhatsApp
function submitContactForm(e) {
  e.preventDefault();
  const f = e.target;
  const msg = `Hello, I'm ${f.name.value} (${f.phone.value}${f.email.value ? ', ' + f.email.value : ''}).\nProject: ${f.project.value}\nMessage: ${f.message.value || 'Please share layout details and visit timings.'}`;
  window.open('https://wa.me/918956944837?text=' + encodeURIComponent(msg), '_blank', 'noopener');
}

// Subtle scroll reveals & Bending Images card choreography
const reducedMotionPref = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (!reducedMotionPref) document.documentElement.classList.add('bend-ready');

let bendObserver = null;
window.observeBends = function observeBends() {
  const targets = document.querySelectorAll('.project-card:not(.bend-in), .blog-card:not(.bend-in), .gallery-frame:not(.bend-in)');
  if (!targets.length) return;
  if (!('IntersectionObserver' in window) || reducedMotionPref) {
    targets.forEach(el => el.classList.add('bend-in'));
    return;
  }
  if (!bendObserver) {
    bendObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('bend-in');
          bendObserver.unobserve(entry.target);
        }
      });
    }, { rootMargin: '0px 0px -4% 0px', threshold: 0.04 });
  }
  const vh = window.innerHeight || document.documentElement.clientHeight;
  targets.forEach(el => {
    const rect = el.getBoundingClientRect();
    if (rect.top < vh * 0.96 && rect.bottom > 0) {
      requestAnimationFrame(() => requestAnimationFrame(() => el.classList.add('bend-in')));
    } else {
      bendObserver.observe(el);
    }
  });
};

if ('IntersectionObserver' in window && !reducedMotionPref) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
  window.observeBends();
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
  window.observeBends();
}

function registerSiteCacheWorker() {
  if (!('serviceWorker' in navigator)) return;
  const isLocal = location.hostname === '127.0.0.1' || location.hostname === 'localhost';
  if (location.protocol !== 'https:' && !isLocal) return;

  const register = () => {
    navigator.serviceWorker.register('./sw.js?v=11', { scope: './' }).catch(() => {});
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', register, { once: true });
  } else {
    register();
  }
}

registerSiteCacheWorker();
