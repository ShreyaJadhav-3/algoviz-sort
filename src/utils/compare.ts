import type { Hotel } from '../data/mockHotels';
import type { CompareFn } from '../algorithms/types';

export type SortField = 'price' | 'rating' | 'name';
export type SortDirection = 'asc' | 'desc';

const collator = new Intl.Collator('en', { sensitivity: 'base' });

export const getCompareFunction = (field: SortField, direction: SortDirection): CompareFn<Hotel> => {
  const sign = direction === 'asc' ? 1 : -1;
  if (field === 'price') return (a, b) => sign * (a.price - b.price);
  if (field === 'rating') return (a, b) => sign * (a.rating - b.rating);
  return (a, b) => sign * collator.compare(a.name, b.name);
};

export const formatHotelValue = (field: SortField) => (h: Hotel): string => {
  if (field === 'price') return `₹${h.price.toLocaleString('en-IN')}`;
  if (field === 'rating') return `${h.rating}★`;
  return h.name;
};
