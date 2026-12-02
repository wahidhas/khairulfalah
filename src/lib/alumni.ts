export const ALUMNI_CONSENT_VERSION = '2026-12-03';
export interface AlumniSubmission {
  submissionId: string;
  name: string;
  level: 'MI' | 'MTs';
  graduationYear: number;
  city: string;
  activity: string;
  institution: string;
  story: string;
  whatsapp: string;
  email: string;
  dataConsent: true;
  publishConsent: boolean;
}
export interface AlumniProfile {
  id: string;
  name: string;
  level: 'MI' | 'MTs';
  graduationYear: number;
  city: string;
  activity: string;
  institution: string;
  story: string;
}
export interface AlumniListing {
  ok: true;
  items: AlumniProfile[];
  total: number;
  totalPublic: number;
  page: number;
  pages: number;
  years: number[];
}
export function validateAlumni(input: unknown, currentYear = new Date().getUTCFullYear()): AlumniSubmission {
  if (!input || typeof input !== 'object') throw new Error('Data formulir tidak valid.');
  const value = input as Record<string, unknown>;
  const text = (key: string, max: number) => {
    const raw = value[key] ?? '';
    if (typeof raw !== 'string' || raw.length > max) throw new Error(`Isian ${key} terlalu panjang atau tidak valid.`);
    return raw.replace(/[\u0000-\u001f\u007f]/g, ' ').trim();
  };
  const name = text('name', 100);
  if (name.length < 3) throw new Error('Nama lengkap minimal 3 karakter.');
  if (value.level !== 'MI' && value.level !== 'MTs') throw new Error('Pilih jenjang MI atau MTs.');
  const graduationYear = Number(value.graduationYear);
  if (!Number.isInteger(graduationYear) || graduationYear < 1950 || graduationYear > currentYear) throw new Error('Tahun lulus tidak valid.');
  if (value.dataConsent !== true) throw new Error('Persetujuan penyimpanan data wajib diisi.');
  if (typeof value.publishConsent !== 'boolean') throw new Error('Pilihan publikasi tidak valid.');
  const submissionId = text('submissionId', 36);
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(submissionId)) throw new Error('Silakan muat ulang formulir.');
  const whatsapp = text('whatsapp', 24);
  const email = text('email', 254);
  if (whatsapp && !/^\+?[\d\s()-]{8,24}$/.test(whatsapp)) throw new Error('Nomor WhatsApp tidak valid.');
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('Alamat email tidak valid.');
  return { submissionId, name, level: value.level, graduationYear, city: text('city', 100), activity: text('activity', 100), institution: text('institution', 120), story: text('story', 600), whatsapp, email, dataConsent: true, publishConsent: value.publishConsent };
}
