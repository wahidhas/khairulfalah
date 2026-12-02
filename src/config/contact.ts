export interface ContactConfig {
  address: string;
  city: string;
  province: string;
  country: string;
  email: string;
  phone: string;
  whatsapp: string;
  mapsLink: string;
  mapsEmbedUrl: string;
  officeHours: string;
}

/**
 * Alamat & jam operasional diisi sesuai Sprint 9 (data nyata dari brief). Email & WhatsApp
 * dibaca dari environment variable (PUBLIC_CONTACT_EMAIL/PUBLIC_WHATSAPP_NUMBER — lihat
 * .env.example) supaya bisa diisi saat deploy tanpa mengubah kode; jatuh ke placeholder
 * bertanda kurung siku bila belum diisi, sehingga guard href (lihat src/lib/contact.ts)
 * tetap tidak membuat tel:/wa.me/mailto: dari data kosong.
 * Pin dan embed Maps diambil dari listing Google Maps Khairul Falah di Pintu Air,
 * Harapan Mulya, Medan Satria. Telepon/provinsi belum diisi dalam konfigurasi ini.
 */
export const contactConfig: ContactConfig = {
  address: 'Kp. Pintu Air, Kec. Medan Satria',
  city: 'Kota Bekasi',
  province: '[Provinsi akan diperbarui]',
  country: 'Indonesia',
  email: import.meta.env.PUBLIC_CONTACT_EMAIL || '[Email akan diperbarui]',
  phone: '[Nomor telepon akan diperbarui]',
  whatsapp: import.meta.env.PUBLIC_WHATSAPP_NUMBER || '[Nomor WhatsApp akan diperbarui]',
  mapsLink: 'https://www.google.com/maps?cid=11248844820354759951',
  mapsEmbedUrl: 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3966.2412448501327!2d106.9968439!3d-6.2318951!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e698c18e9933515%3A0x9c1becc3e2bcfd0f!2sPAUD%2C%20RA%2FTK%20Islam%2C%20MI%2C%20MTs%2C%20PonPes%20Khairul%20Falah!5e0!3m2!1sen!2sid!4v1796246196921!5m2!1sen!2sid',
  officeHours: 'Senin–Jumat 07.00–16.00, Sabtu 07.00–12.00',
};
