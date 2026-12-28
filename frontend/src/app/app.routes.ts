import { Routes } from '@angular/router';

import { authGuard, guestGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  {
    path: 'admin/login',
    canActivate: [guestGuard],
    title: 'ადმინისტრატორის შესვლა',
    loadComponent: () => import('./features/admin/login/login').then((m) => m.LoginPage),
  },
  {
    path: 'admin',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./layout/admin-layout/admin-layout').then((m) => m.AdminLayout),
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
  },
  {
    path: '',
    loadComponent: () =>
      import('./layout/public-layout/public-layout').then((m) => m.PublicLayout),
    children: [
      {
        path: '',
        pathMatch: 'full',
        loadComponent: () => import('./features/home/home').then((m) => m.HomePage),
      },
      {
        path: 'catalog',
        title: 'კატალოგი',
        loadComponent: () => import('./features/catalog/catalog').then((m) => m.CatalogPage),
      },
      {
        path: 'sale',
        title: 'ფასდაკლებები',
        data: {
          description:
            "ფასდაკლებები Naniko's Silver-ში — ვერცხლის ბეჭდები, საყურეები, ყელსაბამები და სამაჯურები შემცირებულ ფასად.",
        },
        loadComponent: () => import('./features/sale/sale').then((m) => m.SalePage),
      },
      {
        path: 'product/:id',
        title: 'სამკაული',
        loadComponent: () =>
          import('./features/product-detail/product-detail').then((m) => m.ProductDetailPage),
      },
      {
        path: 'wishlist',
        title: 'სურვილების სია',
        loadComponent: () => import('./features/wishlist/wishlist').then((m) => m.WishlistPage),
      },
      {
        path: 'about',
        title: 'ჩვენ შესახებ',
        loadComponent: () => import('./features/about/about').then((m) => m.AboutPage),
      },
      {
        path: 'contact',
        title: 'კონტაქტი',
        loadComponent: () => import('./features/contact/contact').then((m) => m.ContactPage),
      },
      {
        path: '**',
        title: 'გვერდი ვერ მოიძებნა',
        loadComponent: () => import('./features/not-found/not-found').then((m) => m.NotFoundPage),
      },
    ],
  },
];
