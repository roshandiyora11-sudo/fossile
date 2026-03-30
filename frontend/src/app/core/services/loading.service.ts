import { Injectable, signal } from '@angular/core';

/**
 * Loading Service
 * Manages global loading state
 */
@Injectable({
  providedIn: 'root'
})
export class LoadingService {
  private readonly loadingSignal = signal<boolean>(false);
  
  readonly isLoading = this.loadingSignal.asReadonly();

  setLoading(loading: boolean): void {
    this.loadingSignal.set(loading);
  }
}


