import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { BaseApiService } from './base-api.service';
import { Category } from '../models/category.model';
import { APP_CONSTANTS } from '../constants/app.constants';

/**
 * Categories Service
 * Handles all category-related API calls
 */
@Injectable({
  providedIn: 'root'
})
export class CategoriesService extends BaseApiService {
  listCategories(): Observable<Category[]> {
    return this.get<Category[]>(APP_CONSTANTS.API_ENDPOINTS.CATEGORIES);
  }

  createCategory(name: string): Observable<Category> {
    return this.post<Category>(APP_CONSTANTS.API_ENDPOINTS.CATEGORIES, { name });
  }

  updateCategory(id: string, name: string): Observable<Category> {
    return this.put<Category>(APP_CONSTANTS.API_ENDPOINTS.CATEGORY_BY_ID(id), { name });
  }

  deleteCategory(id: string): Observable<void> {
    return this.delete<void>(APP_CONSTANTS.API_ENDPOINTS.CATEGORY_BY_ID(id));
  }
}


