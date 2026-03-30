import { PreloadingStrategy, Route } from '@angular/router';
import { Observable, timer } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Custom Preloading Strategy
 * Preloads routes after a delay for better performance
 */
export class CustomPreloadStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<any>): Observable<any> {
    // Preload routes marked with data.preload = true
    if (route.data && route.data['preload']) {
      // Preload immediately
      return load();
    }
    
    // Preload other routes after 2 seconds of inactivity
    return timer(2000).pipe(
      map(() => load())
    );
  }
}

/**
 * Network-aware preloading strategy
 * Only preloads on fast connections
 */
export class NetworkAwarePreloadStrategy implements PreloadingStrategy {
  preload(route: Route, load: () => Observable<any>): Observable<any> {
    // Check network connection
    const connection = (navigator as any).connection || 
                      (navigator as any).mozConnection || 
                      (navigator as any).webkitConnection;
    
    // Only preload on fast connections (4G or better)
    if (connection) {
      const effectiveType = connection.effectiveType;
      if (effectiveType === 'slow-2g' || effectiveType === '2g') {
        return new Observable(observer => observer.complete());
      }
    }
    
    // Preload routes marked with data.preload = true
    if (route.data && route.data['preload']) {
      return load();
    }
    
    // Delay preload for other routes
    return timer(3000).pipe(
      map(() => load())
    );
  }
}


