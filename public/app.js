const garden = document.getElementById('garden');
const summary = document.getElementById('summary');
const errorBox = document.getElementById('error');
const DAY = 24 * 60 * 60 * 1000;

const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Susuzluk oranı: 0 = yeni sulandı, 1 = sulama günü geldi
const thirstOf = p => (Date.now() - new Date(p.last_watered)) / (p.interval_days * DAY);

function statusText(p, t) {
  const left = Math.ceil(p.interval_days - (Date.now() - new Date(p.last_watered)) / DAY);
  if (t >= 1) {
    const late = Math.floor((t - 1) * p.interval_days);
    return late > 0 ? `Susadı! ${late} gündür bekliyor` : 'Susadı! Bugün sula';
  }
  if (t >= 0.7) return `Yakında su ister (${left} gün)`;
  return `Keyfi yerinde, ${left} gün sonra sula`;
}

const plantSvg = t => `
  <svg viewBox="0 0 120 110" aria-hidden="true" style="--t:${Math.min(t, 1.2).toFixed(2)}">
    <g class="foliage">
      <line class="stem" x1="60" y1="78" x2="60" y2="38" stroke-width="4" stroke-linecap="round"/>
      <path class="leaf-l" d="M60 52 C40 50 26 36 28 22 C44 24 58 36 60 52Z"/>
      <path class="leaf-r" d="M60 46 C80 44 94 30 92 16 C76 18 62 30 60 46Z"/>
      <path d="M60 40 C52 30 54 16 60 8 C66 16 68 30 60 40Z"/>
    </g>
    <path class="pot" d="M36 76 H84 L78 106 H42 Z"/>
  </svg>`;

function render(plants) {
  const list = plants.map(p => ({ ...p, t: thirstOf(p) })).sort((a, b) => b.t - a.t);
  const thirsty = list.filter(p => p.t >= 1).length;
  summary.textContent = !list.length
    ? 'Henüz bitki yok. İlk bitkini yukarıdan ekle.'
    : thirsty ? `${list.length} bitkinden ${thirsty} tanesi su bekliyor.` : `${list.length} bitkinin hepsinin keyfi yerinde.`;

  garden.innerHTML = list.map(p => `
    <article class="plant ${p.t >= 1 ? 'thirsty' : ''}" data-id="${p.id}">
      ${plantSvg(p.t)}
      <h2>${esc(p.name)}</h2>
      <p class="species">${esc(p.species || 'Türü belirtilmemiş')} · ${p.interval_days} günde bir</p>
      <p class="status">${statusText(p, p.t)}</p>
      <div class="bar"><span style="width:${Math.min(p.t, 1) * 100}%"></span></div>
      <div class="actions">
        <button class="water">Suladım</button>
        <button class="remove" aria-label="${esc(p.name)} bitkisini sil">Sil</button>
      </div>
      <p class="species">Toplam ${p.water_count} kez sulandı</p>
    </article>`).join('');
}

async function api(url, options = {}) {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...options });
  if (!res.ok) {
    const data = await res.json().catch(() => ({}));
    throw new Error(data.error || 'Sunucuya ulaşılamadı. Bağlantını kontrol edip tekrar dene.');
  }
  return res.status === 204 ? null : res.json();
}

async function load() {
  try { render(await api('/api/plants')); errorBox.textContent = ''; }
  catch (e) { errorBox.textContent = e.message; }
}

document.getElementById('add-form').addEventListener('submit', async e => {
  e.preventDefault();
  const form = e.target;
  try {
    await api('/api/plants', { method: 'POST', body: JSON.stringify(Object.fromEntries(new FormData(form))) });
    form.reset();
    load();
  } catch (err) { errorBox.textContent = err.message; }
});

garden.addEventListener('click', async e => {
  const card = e.target.closest('.plant');
  if (!card) return;
  const id = card.dataset.id;
  try {
    if (e.target.matches('.water')) {
      await api(`/api/plants/${id}/water`, { method: 'POST' });
      await load();
      garden.querySelector(`[data-id="${id}"]`)?.classList.add('drink');
    } else if (e.target.matches('.remove')) {
      await api(`/api/plants/${id}`, { method: 'DELETE' });
      load();
    }
  } catch (err) { errorBox.textContent = err.message; }
});

load();
setInterval(load, 60 * 1000); // Her dakika durumu güncelle
