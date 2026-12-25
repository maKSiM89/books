import { AdminSortMode } from '../types/admin-sort-mode.type';

export const ADMIN_SORT_LABELS: Record<AdminSortMode, string> = {
  newest: 'Нові зверху',
  oldest: 'Старі зверху',
  title: 'За назвою (А–Я)',
  'price-asc': 'Спершу дешевші',
  'price-desc': 'Спершу дорожчі',
};
