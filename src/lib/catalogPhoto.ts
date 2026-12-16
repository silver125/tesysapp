import type { Course, Event, Product } from '../types';

export function catalogPhoto(item: Course | Event | Product): string {
  if (item.imageUrl?.trim()) return item.imageUrl.trim();
  if ('name' in item) return '/catalogo/produtos.jpg';
  const format = 'modality' in item ? item.modality : item.location;
  const text = [format, item.title, item.category].join(' ');
  if (/online|on-line|webinar|virtual/i.test(text)) return '/catalogo/online.jpg';
  if ('modality' in item || /workshop|curso|oficina/i.test(text)) return '/catalogo/workshop.jpg';
  return '/catalogo/congresso.jpg';
}
