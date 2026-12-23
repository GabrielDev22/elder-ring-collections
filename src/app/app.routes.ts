import { Routes } from '@angular/router';
import { detailResolver, listResolver, overviewResolver, searchResolver } from './core/resolvers';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./features/home/home-page').then((m) => m.HomePage),
    resolve: { page: overviewResolver },
  },
  {
    path: 'buscar',
    loadComponent: () => import('./features/search/search-page').then((m) => m.SearchPage),
    resolve: { page: searchResolver },
    runGuardsAndResolvers: 'paramsOrQueryParamsChange',
  },
  {
    path: ':category',
    loadComponent: () => import('./features/category/category-page').then((m) => m.CategoryPage),
    resolve: { page: listResolver },
  },
  {
    path: ':category/:id',
    loadComponent: () => import('./features/detail/detail-page').then((m) => m.DetailPage),
    resolve: { page: detailResolver },
  },
  {
    path: '**',
    loadComponent: () => import('./features/not-found/not-found-page').then((m) => m.NotFoundPage),
  },
];
