// Shared interactive behavior across all Mukunda Infraventures pages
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

// Shared Modal (Enquiry wizard & Film player)
const modal = document.getElementById('modal');
const panel = document.getElementById('panel');
if (modal && panel) {
  modal.addEventListener('close', () => panel.replaceChildren());
  modal.addEventListener('click', e => { if (e.target === modal) modal.close(); });
}

function openFilmUrl(title, meta, videoUrl, poster, isYouTube) {
  if (!modal || !panel) return;
  const player = isYouTube
    ? `<iframe src="${videoUrl}" title="${title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`
    : `<video controls playsinline autoplay poster="${poster || ''}" src="${videoUrl}"></video>`;
  panel.innerHTML = `<div class="film-wrap"><div class="eyebrow">${meta}</div><h3>${title}</h3>${player}</div>`;
  modal.showModal();
}

const enquiryProjects = [
  'Ayodhya (Tarodi)',
  'Karmabhoomi (Bhandara Rd)',
  'Keshavam City 9 (Hingna)',
  'Keshavam City 10 (Hingna)',
  'Vraj (Jamtha)',
  'Dwarka (Sumthana)',
  'Govardhan (Khasarmari)',
  'Not sure yet'
];

function openEnquiry(interest, preset) {
  const visit = Boolean(preset) || interest === 'Schedule Site Visit';
  const page = location.pathname.split('/').pop().replace('.html', '');
  const slugs = ['ayodhya', 'karmabhoomi', 'keshavam-city-9', 'keshavam-city-10', 'vraj', 'dwarka', 'govardhan'];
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
    fields.project.add(new Option(project, project, false, index === (selected < 0 ? 7 : selected)));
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
    window.open('https://wa.me/918956944848?text=' + encodeURIComponent(message), '_blank', 'noopener');
  };
  modal.showModal();
  modal.scrollTop = 0;
}

// Inline contact page form -> WhatsApp
function submitContactForm(e) {
  e.preventDefault();
  const f = e.target;
  const msg = `Hello, I'm ${f.name.value} (${f.phone.value}${f.email.value ? ', ' + f.email.value : ''}).\nProject: ${f.project.value}\nMessage: ${f.message.value || 'Please share layout details and visit timings.'}`;
  window.open('https://wa.me/918956944848?text=' + encodeURIComponent(msg), '_blank', 'noopener');
}

// Subtle scroll reveals
if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -4% 0px', threshold: 0.01 });
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));

} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
}
