import { Routes } from '@angular/router';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'მთავარი პანელი',
    loadComponent: () => import('./dashboard/dashboard').then((m) => m.DashboardPage),
  },
  {
    path: 'orders',
    title: 'შეკვეთები',
    loadComponent: () => import('./orders/orders').then((m) => m.AdminOrdersPage),
  },
  {
    path: 'orders/:id',
    title: 'შეკვეთის დეტალები',
    loadComponent: () => import('./order-detail/order-detail').then((m) => m.OrderDetailPage),
  },
  {
    path: 'products',
    title: 'პროდუქტები',
    loadComponent: () => import('./products/products').then((m) => m.AdminProductsPage),
  },
  {
    path: 'products/new',
    title: 'ახალი პროდუქტი',
    loadComponent: () => import('./product-form/product-form').then((m) => m.ProductFormPage),
  },
  {
    path: 'products/:id/edit',
    title: 'პროდუქტის რედაქტირება',
    loadComponent: () => import('./product-form/product-form').then((m) => m.ProductFormPage),
  },
  {
    path: 'categories',
    title: 'კატეგორიები',
    loadComponent: () => import('./categories/categories').then((m) => m.CategoriesPage),
  },
  { path: '**', redirectTo: '' },
];
