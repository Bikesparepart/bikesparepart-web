import type { Metadata } from 'next';
import { CategoriesView } from '@/features/catalog/categories-view';

export const metadata: Metadata = { title: 'Shop by assembly' };

export default function CategoriesPage() {
  return <CategoriesView />;
}
