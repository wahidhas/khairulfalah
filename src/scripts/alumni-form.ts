import { validateAlumni } from '../lib/alumni';

export function initAlumniForm() {
  const form = document.querySelector<HTMLFormElement>('[data-alumni-form]');
  if (!form) return;
  const submit = form.querySelector<HTMLButtonElement>('[type="submit"]')!;
  const status = form.querySelector<HTMLElement>('[data-alumni-form-status]')!;
  const submissionId = crypto.randomUUID();
  let sending = false;
  submit.disabled = false;
  const protectUnsaved = (event: BeforeUnloadEvent) => { if (sending) event.preventDefault(); };
  window.addEventListener('beforeunload', protectUnsaved);
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (sending || !form.reportValidity()) return;
    const fields = new FormData(form);
    const data = Object.fromEntries(fields);
    let submission;
    try { submission = validateAlumni({ ...data, submissionId, dataConsent: fields.has('dataConsent'), publishConsent: fields.has('publishConsent') }); }
    catch (error) { status.textContent = error instanceof Error ? error.message : 'Periksa kembali isian Anda.'; return; }
    sending = true;
    submit.disabled = true;
    submit.textContent = 'Menyimpan…';
    status.textContent = 'Sedang menyimpan data. Mohon tunggu konfirmasi sebelum menutup halaman.';
    try {
      const response = await fetch('/api/alumni', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...submission, website: data.website || '' }), signal: AbortSignal.timeout(30000) });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.message || 'Data belum tersimpan. Silakan coba kembali.');
      sending = false;
      window.removeEventListener('beforeunload', protectUnsaved);
      form.hidden = true;
      const success = document.querySelector<HTMLElement>('[data-alumni-success]')!;
      success.hidden = false;
      document.querySelector<HTMLElement>('[data-alumni-success-copy]')!.textContent = result.published ? 'Profil Anda sekarang dapat dilihat di Jejak Alumni. Nomor WhatsApp dan email tetap hanya untuk pengelola madrasah.' : 'Data Anda tersimpan untuk pengelola madrasah. Sesuai pilihan Anda, profil tidak ditampilkan ke publik.';
      success.focus();
    } catch (error) {
      status.textContent = error instanceof Error && error.name !== 'TimeoutError' ? error.message : 'Konfirmasi penyimpanan belum diterima. Silakan coba kembali; pengiriman ulang dari formulir ini tidak membuat data ganda.';
    } finally { sending = false; submit.disabled = false; submit.textContent = 'Simpan Data Alumni'; }
  });
}
