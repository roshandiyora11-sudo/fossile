import { Directive, ElementRef, Input, OnInit, Renderer2, inject } from '@angular/core';
import { FALLBACK_IMG } from '../utils/image.util';

/**
 * Lazy Image Directive
 * Implements lazy loading for images to improve performance
 */
@Directive({
  selector: 'img[appLazyImage]',
  standalone: true
})
export class LazyImageDirective implements OnInit {
  @Input() appLazyImage: string | undefined = '';
  @Input() fallback: string = FALLBACK_IMG;

  private readonly el = inject(ElementRef<HTMLImageElement>);
  private readonly renderer = inject(Renderer2);
  private observer?: IntersectionObserver;

  ngOnInit(): void {
    if ('IntersectionObserver' in window) {
      this.setupIntersectionObserver();
    } else {
      // Fallback for browsers without IntersectionObserver
      this.loadImage();
    }
  }

  private setupIntersectionObserver(): void {
    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            this.loadImage();
            this.observer?.unobserve(this.el.nativeElement);
          }
        });
      },
      {
        rootMargin: '50px' // Start loading 50px before image enters viewport
      }
    );

    this.observer.observe(this.el.nativeElement);
  }

  private loadImage(): void {
    const img = this.el.nativeElement;
    const src = this.appLazyImage || this.fallback;

    if (src) {
      this.renderer.setAttribute(img, 'src', src);
    } else {
      this.renderer.setAttribute(img, 'src', this.fallback);
    }

    // Handle image load error
    img.onerror = () => {
      this.renderer.setAttribute(img, 'src', this.fallback);
    };
  }

  ngOnDestroy(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}


