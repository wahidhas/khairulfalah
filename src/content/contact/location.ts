import type { SectionHeader } from '../../types';
import { contactConfig } from '../../config';
import { isPlaceholder, mapsSearchUrl } from '../../lib/contact';

export const locationHeader: SectionHeader = {
  badge: 'Lokasi',
  title: 'Lokasi Madrasah',
  description: 'Kunjungi langsung lokasi kami untuk survei sekolah.',
};

export const addressLines: string[] = [contactConfig.address, contactConfig.city];

/**
 * Pin resmi diprioritaskan. Pencarian berdasarkan alamat menjadi fallback bila pin
 * belum dikonfigurasi; jangan membuat tautan dari alamat placeholder.
 */
export const mapsHref: string | undefined = isPlaceholder(contactConfig.address)
  ? undefined
  : contactConfig.mapsLink || mapsSearchUrl(addressLines.join(', '));

export const mapsEmbedSrc = contactConfig.mapsEmbedUrl || undefined;
