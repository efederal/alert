document.addEventListener('DOMContentLoaded', async () => {
  const container = document.getElementById('people-container');
  const searchInput = document.getElementById('search');
  const cardTpl = document.getElementById('person-card-template');

  try {
    const manifest = await fetchJSON('manifest.json');

    // Only fetch active entries
    const activeFiles = manifest.filter(m => m.activePost === true);

    const people = await Promise.all(
      activeFiles.map(m => fetchJSON(`people/${m.filename}`))
    );

    const normalized = people.map(p => ({
      name: String(p.name || '').trim(),
      description: (p.description || '').toString(),
      tags: Array.isArray(p.tags) ? p.tags.map(t => String(t).trim()) : [],
      image: (p.image || '').toString(),
      links: Array.isArray(p.links) ? p.links : [],
      date: p.date || ''
    }));

    render(normalized);

    searchInput.addEventListener('input', () => {
      const term = searchInput.value.trim().toLowerCase();
      if (!term) return render(normalized);

      const filtered = normalized.filter(p =>
        p.name.toLowerCase().includes(term) ||
        p.tags.some(t => t.toLowerCase().includes(term))
      );
      render(filtered);
    });

  } catch (err) {
    console.error(err);
    container.innerHTML = `<p>Failed to load data.</p>`;
  }

  function render(list) {
    container.innerHTML = '';
    if (!list.length) {
      container.innerHTML = `<p>No matches.</p>`;
      return;
    }
    for (const p of list) {
      const node = cardTpl.content.cloneNode(true);
      const img = node.querySelector('.person-image');
      const name = node.querySelector('.person-name');
      const desc = node.querySelector('.person-desc');
      const tags = node.querySelector('.tags-list');
      const links = node.querySelector('.person-links');
      const dateEl = node.querySelector('.person-date');

      name.textContent = p.name;
      desc.textContent = p.description || '';
      dateEl.textContent = p.date ? `Date: ${p.date}` : '';

      if (p.image) {
        img.src = p.image;
        img.alt = `${p.name}`;
      } else {
        img.remove();
        node.querySelector('.person-media').remove();
      }

      tags.textContent = (p.tags || []).join(', ');

      if (Array.isArray(p.links) && p.links.length) {
        for (const l of p.links) {
          if (!l || !l.url) continue;
          const a = document.createElement('a');
          a.href = l.url;
          a.target = '_blank';
          a.rel = 'noopener';
          a.textContent = l.label || 'Link';
          links.appendChild(a);
        }
      }

      container.appendChild(node);
    }
  }

  async function fetchJSON(url) {
    const res = await fetch(url, { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return res.json();
  }
});
