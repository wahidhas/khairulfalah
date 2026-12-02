import type { AlumniListing, AlumniProfile } from '../lib/alumni';

export function initAlumniDirectory() {
  const form = document.querySelector<HTMLFormElement>('[data-alumni-search]');
  if (!form) return;
  const results = document.querySelector<HTMLElement>('[data-alumni-results]')!;
  const status = document.querySelector<HTMLElement>('[data-alumni-status]')!;
  const error = document.querySelector<HTMLElement>('[data-alumni-error]')!;
  const empty = document.querySelector<HTMLElement>('[data-alumni-empty]')!;
  const pagination = document.querySelector<HTMLElement>('[data-alumni-pagination]')!;
  const previous = document.querySelector<HTMLButtonElement>('[data-alumni-prev]')!;
  const next = document.querySelector<HTMLButtonElement>('[data-alumni-next]')!;
  let page = 1;
  let activeRequest: AbortController | undefined;

  function element(tag: string, text: string, classes: string) {
    const node = document.createElement(tag);
    node.textContent = text;
    node.className = classes;
    return node;
  }
  function card(person: AlumniProfile) {
    const item = document.createElement('li');
    item.className = 'rounded-2xl border border-line bg-white p-6';
    item.append(element('span', person.name.split(/\s+/).slice(0, 2).map(part => part[0]).join('').toLocaleUpperCase(), 'flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-soft text-xl font-bold text-brand'));
    item.append(element('h3', person.name, 'mt-5 text-lg font-bold text-ink'));
    item.append(element('p', `${person.level} Khairul Falah · Angkatan ${person.graduationYear}`, 'mt-2 text-sm font-semibold text-brand'));
    if (person.city) item.append(element('p', person.city, 'mt-3 text-sm text-muted'));
    if (person.activity || person.institution) item.append(element('p', [person.activity, person.institution].filter(Boolean).join(' · '), 'mt-3 text-sm leading-relaxed text-ink'));
    if (person.story) item.append(element('p', person.story, 'mt-4 border-t border-line pt-4 text-sm leading-relaxed text-muted'));
    return item;
  }
  async function load() {
    activeRequest?.abort();
    activeRequest = new AbortController();
    const signal = activeRequest.signal;
    status.textContent = 'Sedang memuat data alumni…';
    results.setAttribute('aria-busy', 'true');
    error.hidden = true;
    empty.hidden = true;
    pagination.hidden = true;
    const fields = new FormData(form!);
    const query = new URLSearchParams({ search: String(fields.get('search') || ''), level: String(fields.get('level') || ''), year: String(fields.get('year') || ''), page: String(page) });
    try {
      const response = await fetch(`/api/alumni?${query}`, { signal, headers: { Accept: 'application/json' } });
      if (!response.ok) throw new Error('unavailable');
      const data = await response.json() as AlumniListing;
      if (!data.ok || !Array.isArray(data.items)) throw new Error('invalid');
      results.replaceChildren(...data.items.map(card));
      document.querySelector<HTMLElement>('[data-alumni-total]')!.textContent = `${data.totalPublic} profil alumni publik`;
      const yearSelect = form!.elements.namedItem('year') as HTMLSelectElement;
      const selectedYear = yearSelect.value;
      yearSelect.replaceChildren(new Option('Semua angkatan', ''), ...data.years.map(year => new Option(String(year), String(year))));
      yearSelect.value = selectedYear;
      page = data.page;
      status.textContent = `Menampilkan ${data.items.length} dari ${data.total} alumni${fields.get('level') ? ` jenjang ${fields.get('level')}` : ''}${fields.get('year') ? ` angkatan ${fields.get('year')}` : ''}.`;
      empty.hidden = data.items.length > 0;
      document.querySelector<HTMLElement>('[data-alumni-empty-title]')!.textContent = data.totalPublic === 0 ? 'Belum ada profil alumni yang dipublikasikan.' : 'Belum ada alumni yang sesuai pencarian.';
      document.querySelector<HTMLElement>('[data-alumni-empty-copy]')!.textContent = data.totalPublic === 0 ? 'Jadilah bagian dari awal silaturahmi ini. Lengkapi data Anda dan pilih apakah profil boleh ditampilkan.' : 'Coba nama, jenjang, atau tahun lulus yang berbeda.';
      pagination.hidden = data.pages <= 1;
      previous.disabled = data.page <= 1;
      next.disabled = data.page >= data.pages;
      document.querySelector<HTMLElement>('[data-alumni-page]')!.textContent = `Halaman ${data.page} dari ${data.pages}`;
    } catch {
      if (signal.aborted) return;
      results.replaceChildren();
      error.hidden = false;
      status.textContent = 'Data alumni belum dapat dimuat.';
      document.querySelector<HTMLElement>('[data-alumni-total]')!.textContent = 'Direktori alumni';
    } finally { if (!signal.aborted) results.removeAttribute('aria-busy'); }
  }
  form.addEventListener('submit', event => { event.preventDefault(); page = 1; void load(); });
  previous.addEventListener('click', () => { page--; void load(); });
  next.addEventListener('click', () => { page++; void load(); });
  document.querySelector('[data-alumni-retry]')?.addEventListener('click', () => { void load(); });
  void load();
}
