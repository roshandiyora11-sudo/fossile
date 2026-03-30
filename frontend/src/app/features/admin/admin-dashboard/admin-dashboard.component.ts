import { Component, OnInit, signal, computed, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { Product } from '../../../core/models/product.model';
import { User } from '../../../core/models/user.model';
import { Order } from '../../../core/models/order.model';
import { Category } from '../../../core/models/category.model';
import { SupportTicket } from '../../../core/models/support-ticket.model';
import { ApiService } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { normalizeImage, FALLBACK_IMG } from '../../../shared/utils/image.util';

/**
 * Admin Dashboard Component
 * Comprehensive admin panel for managing products, orders, users, etc.
 * Optimized with OnPush change detection
 */
@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, ReactiveFormsModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class AdminDashboardComponent implements OnInit {
  activeTab = signal<string>('dashboard');
  productViewMode = signal<'add' | 'list'>('add');
  
  // Data
  products = signal<Product[]>([]);
  orders = signal<Order[]>([]);
  admins = signal<User[]>([]);
  customers = signal<User[]>([]);
  categories = signal<Category[]>([]);
  supportTickets = signal<SupportTicket[]>([]);
  counts = signal({ products: 0, admins: 0, customers: 0, categories: 0, orders: 0, support: 0 });
  
  // Loading states
  loading = signal<boolean>(false);
  submitting = signal<boolean>(false);
  
  // Forms
  productForm: FormGroup;
  adminForm: FormGroup;
  categoryForm: FormGroup;
  editProductForm: FormGroup;
  productListFilterForm: FormGroup;

  // Selected image file for new product
  private selectedProductImageFile: File | null = null;
  // Local URL for live image preview in add-product form
  previewImageUrl = signal<string | null>(null);
  // Selected image file when editing an existing product
  private selectedEditImageFile: File | null = null;

  // Selected items
  selectedProduct = signal<Product | null>(null);
  selectedCustomer = signal<User | null>(null);
  
  // Toast
  toast = signal<{ type: 'success' | 'error'; message: string } | null>(null);
  /** Set when user clicks Create product — ensures image error shows on submit */
  productFormSubmitAttempted = signal<boolean>(false);
  
  readonly fallbackImg = FALLBACK_IMG;

  private readonly womenCategoryNames = [
    'View All',
    'Gold Tone Watches',
    'Bracelet Watches',
    'Leather Watches',
    'Watch Rings',
    'Rose Gold Watches',
    'Automatic Watches',
    'Watch Straps'
  ];

  private readonly menCategoryNames = [
    'View All',
    'Automatic Watches',
    'Stainless Steel Watches',
    'Leather Watches',
    'Silicone Watches',
    'Classic Watches'
  ];

  womenCategories = computed(() =>
    {
      const all = this.categories();
      if (!all || all.length === 0) return [];
      const byName = all.filter((c) => this.womenCategoryNames.includes(c.name));
      if (byName.length > 0) return byName;
      const mid = Math.ceil(all.length / 2);
      return all.slice(0, mid);
    }
  );

  menCategories = computed(() =>
    {
      const all = this.categories();
      if (!all || all.length === 0) return [];
      const byName = all.filter((c) => this.menCategoryNames.includes(c.name));
      if (byName.length > 0) return byName;
      const mid = Math.ceil(all.length / 2);
      return all.slice(mid);
    }
  );

  /** Gender selected in add-product form; drives which sub-categories are shown */
  productGender = signal<'male' | 'female' | null>(null);

  /** Sub-categories for add-product form, filtered by selected gender */
  subCategoriesForProduct = computed(() => {
    const gender = this.productGender();
    if (!gender) return [];
    return gender === 'male' ? this.menCategories() : this.womenCategories();
  });

  /** Final category list used in Add Product dropdown (falls back to all categories if filtered list is empty) */
  categoriesForAddProduct = computed(() => {
    const subs = this.subCategoriesForProduct();
    if (subs && subs.length > 0) return subs;
    return this.categories() || [];
  });

  /** Product list filter - signals updated by form */
  productListFilterValues = signal<{ gender: string; category: string }>({ gender: 'all', category: '' });

  /** Categories shown in product list filter dropdown */
  filterCategoriesForList = computed(() => {
    const gender = this.productListFilterValues().gender;
    if (gender === 'all') return this.categories();
    return gender === 'male' ? this.menCategories() : this.womenCategories();
  });

  /** Products filtered by gender (main) and category (secondary) for list view */
  filteredProducts = computed(() => {
    const list = this.products();
    const { gender, category } = this.productListFilterValues();
    if (!list?.length) return [];
    let result = list;
    // Main filter: Male → only male watches, Female → only female watches
    if (gender === 'male') {
      result = result.filter((p) => p.target === 'male');
    } else if (gender === 'female') {
      result = result.filter((p) => p.target === 'female');
    }
    // Secondary filter: by category
    if (category) {
      result = result.filter((p) => p.category === category);
    }
    return result;
  });

  constructor(
    private fb: FormBuilder,
    private apiService: ApiService,
    private authService: AuthService,
    private router: Router
  ) {
    // Product name: letters and spaces only — no numbers, no hyphens or other symbols
    const productNamePattern = /^[a-zA-Z\s]+$/;
    this.productForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.pattern(productNamePattern)]],
      price: ['', [Validators.required, Validators.min(499)]],
      image: ['', Validators.required],
      description: ['', [Validators.required, Validators.minLength(10)]],
      gender: ['', Validators.required],
      category: ['', Validators.required]
    });
    
    this.adminForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      name: [''],
      password: ['']
    });
    
    this.categoryForm = this.fb.group({
      name: ['', Validators.required]
    });

    this.editProductForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3), Validators.pattern(productNamePattern)]],
      price: ['', [Validators.required, Validators.min(499)]],
      image: [''],
      description: ['', [Validators.required, Validators.minLength(10)]],
      target: ['', Validators.required],
      category: ['', Validators.required]
    });

    this.productListFilterForm = this.fb.group({
      gender: ['all'],
      category: ['']
    });
  }

  ngOnInit(): void {
    this.loadDashboard();
    this.productListFilterForm.valueChanges.subscribe((val) => {
      this.productListFilterValues.set({
        gender: val.gender ?? 'all',
        category: val.category ?? ''
      });
    });
    this.productListFilterForm.get('gender')?.valueChanges.subscribe((g) => {
      this.productListFilterForm.patchValue({ category: '' }, { emitEvent: false });
      this.productListFilterValues.update((v) => ({ ...v, category: '' }));
    });
    this.productForm.get('gender')?.valueChanges.subscribe((val) => {
      const g = val === 'male' || val === 'female' ? val : null;
      this.productGender.set(g);
      if (g) this.productForm.patchValue({ category: '' }, { emitEvent: false });
    });
  }

  // Tab navigation
  setActiveTab(tab: string): void {
    this.activeTab.set(tab);
    if (tab === 'products') {
      this.productViewMode.set('add');
    }
    this.loadTabData(tab);
  }

  setProductViewMode(mode: 'add' | 'list'): void {
    this.productViewMode.set(mode);
    if (mode === 'list') {
      this.loadProducts();
    }
  }


  private loadTabData(tab: string): void {
    switch (tab) {
      case 'orders':
        this.loadOrders();
        break;
      case 'products':
        this.loadProducts();
        this.loadCategories();
        break;
      case 'admin':
        this.loadAdmins();
        break;
      case 'customer':
        this.loadCustomers();
        break;
      case 'categories':
        this.loadCategories();
        break;
      case 'support':
        this.loadSupportTickets();
        break;
    }
  }

  // Dashboard
  private loadDashboard(): void {
    this.loading.set(true);
    Promise.all([
      firstValueFrom(this.apiService.fetchProducts(true)).catch(() => []),
      firstValueFrom(this.apiService.listAdmins()).catch(() => []),
      firstValueFrom(this.apiService.listCustomers()).catch(() => []),
      firstValueFrom(this.apiService.listCategories()).catch(() => []),
      firstValueFrom(this.apiService.fetchOrders()).catch(() => []),
      firstValueFrom(this.apiService.listSupportTickets()).catch(() => [])
    ]).then(([prods, admins, customers, cats, orders, tickets]) => {
      this.counts.set({
        products: (prods as Product[])?.length || 0,
        admins: (admins as User[])?.length || 0,
        customers: (customers as User[])?.length || 0,
        categories: (cats as Category[])?.length || 0,
        orders: (orders as Order[])?.length || 0,
        support: (tickets as SupportTicket[])?.length || 0
      });
      this.loading.set(false);
    });
  }

  // Products
  private loadProducts(): void {
    this.loading.set(true);
    this.apiService.fetchProducts(true).subscribe({
      next: (data) => {
        this.products.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  async onSubmitProduct(): Promise<void> {
    this.productFormSubmitAttempted.set(true);
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }
    this.submitting.set(true);
    try {
      const { name, price, image, description, gender, category } = this.productForm.value;
      const target = gender === 'male' || gender === 'female' ? gender : '';

      let finalImage = image as string | undefined;

      // If a file was selected, upload it first and use returned filename
      if (this.selectedProductImageFile) {
        const uploadRes = await firstValueFrom(this.apiService.uploadProductImage(this.selectedProductImageFile));
        finalImage = uploadRes.filename;
      }

      await firstValueFrom(
        this.apiService.createProduct({ name, price, image: finalImage, description, category, target })
      );

      this.toast.set({ type: 'success', message: 'Product created' });
      setTimeout(() => this.toast.set(null), 3000);
      this.productForm.reset();
      this.productFormSubmitAttempted.set(false);
      this.productGender.set(null);
      this.selectedProductImageFile = null;
      this.previewImageUrl.set(null);
      this.loadProducts();
    } catch {
      this.toast.set({ type: 'error', message: 'Failed to create product' });
      setTimeout(() => this.toast.set(null), 3000);
    } finally {
      this.submitting.set(false);
    }
  }

  onProductImageFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.selectedProductImageFile = file;
    if (file) {
      // Local URL for live preview without uploading yet
      const objectUrl = URL.createObjectURL(file);
      this.previewImageUrl.set(objectUrl);
      // Show the file name in the form's image control (for clarity)
      this.productForm.patchValue({ image: file.name });
    } else {
      this.previewImageUrl.set(null);
    }
  }

  toggleProductActive(product: Product): void {
    const nextStatus = this.isProductActive(product) ? false : true;
    this.apiService.toggleProductActive(product._id).subscribe({
      next: () => {
        this.loadProducts();
        this.selectedProduct.update((current) =>
          current && current._id === product._id
            ? { ...current, isActive: nextStatus }
            : current
        );
        this.toast.set({ type: 'success', message: 'Product status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update product' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  openProductDetails(product: Product): void {
    this.selectedProduct.set(product);
    this.editProductForm.patchValue({
      name: product.name,
      price: product.price,
      image: product.image || '',
      description: product.description || '',
      target: product.target || '',
      category: product.category || ''
    });
  }

  closeProductDetails(): void {
    this.selectedProduct.set(null);
  }

  isProductActive(product: Product | null | undefined): boolean {
    // Treat undefined as active (default), only false means inactive
    return !!product && product.isActive !== false;
  }

  async updateSelectedProduct(): Promise<void> {
    const current = this.selectedProduct();
    if (!current) return;
    if (this.editProductForm.invalid) {
      this.editProductForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    try {
      const payload: Partial<Product> = { ...this.editProductForm.value };

      // If a new image file was chosen in the modal, upload it and use returned filename
      if (this.selectedEditImageFile) {
        const uploadRes = await firstValueFrom(this.apiService.uploadProductImage(this.selectedEditImageFile));
        payload.image = uploadRes.filename;
      }

      const updated = await firstValueFrom(this.apiService.updateProduct(current._id, payload));
      this.products.update((list) => list.map((p) => (p._id === updated._id ? updated : p)));
      this.selectedProduct.set(updated);
      this.toast.set({ type: 'success', message: 'Product updated' });
      setTimeout(() => this.toast.set(null), 3000);
      this.selectedEditImageFile = null;
      // After successful update, close the details modal and ensure we are on the products list view
      this.closeProductDetails();
      this.activeTab.set('products');
      this.productViewMode.set('list');
    } catch {
      this.toast.set({ type: 'error', message: 'Failed to update product' });
      setTimeout(() => this.toast.set(null), 3000);
    } finally {
      this.submitting.set(false);
    }
  }

  onEditProductImageFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] || null;
    this.selectedEditImageFile = file;
  }

  deleteSelectedProduct(): void {
    const current = this.selectedProduct();
    if (!current) return;
    if (!confirm('Are you sure you want to delete this product?')) return;

    this.submitting.set(true);
    this.apiService.deleteProduct(current._id).subscribe({
      next: () => {
        this.products.update((list) => list.filter((p) => p._id !== current._id));
        this.closeProductDetails();
        this.toast.set({ type: 'success', message: 'Product deleted' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to delete product' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Orders
  private loadOrders(): void {
    this.loading.set(true);
    this.apiService.fetchOrders().subscribe({
      next: (data) => {
        this.orders.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  updateOrderStatus(order: Order, status: string): void {
    this.apiService.updateOrderStatus(order._id, status).subscribe({
      next: () => {
        this.loadOrders();
        this.toast.set({ type: 'success', message: 'Order status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update order' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  // Admins
  private loadAdmins(): void {
    this.loading.set(true);
    this.apiService.listAdmins().subscribe({
      next: (data) => {
        this.admins.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSubmitAdmin(): void {
    if (this.adminForm.invalid) return;
    this.submitting.set(true);
    this.apiService.createAdmin(this.adminForm.value).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Admin created' });
        setTimeout(() => this.toast.set(null), 3000);
        this.adminForm.reset();
        this.loadAdmins();
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to create admin' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  editAdmin(admin: User): void {
    if (!admin._id) {
      return;
    }
    const newEmail = prompt('Edit admin email', admin.email)?.trim();
    if (!newEmail) {
      return;
    }
    const newName = prompt('Edit admin name', admin.name || '')?.trim() ?? admin.name;
    const newPassword = prompt('Set new password (leave blank to keep current)', '');

    const payload: any = { email: newEmail, name: newName };
    if (newPassword && newPassword.trim().length > 0) {
      payload.password = newPassword.trim();
    }

    this.submitting.set(true);
    this.apiService.updateAdmin(admin._id, payload).subscribe({
      next: () => {
        this.loadAdmins();
        this.toast.set({ type: 'success', message: 'Admin updated' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update admin' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  deleteAdmin(admin: User): void {
    if (!admin._id) {
      return;
    }
    if (!confirm(`Remove admin ${admin.email}?`)) {
      return;
    }
    this.submitting.set(true);
    this.apiService.deleteAdmin(admin._id).subscribe({
      next: () => {
        this.loadAdmins();
        this.toast.set({ type: 'success', message: 'Admin removed' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to remove admin' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Customers
  private loadCustomers(): void {
    this.loading.set(true);
    this.apiService.listCustomers().subscribe({
      next: (data) => {
        this.customers.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  blockCustomer(customer: User): void {
    if (!customer._id) return;
    this.apiService.blockCustomer(customer._id).subscribe({
      next: () => {
        this.loadCustomers();
        this.toast.set({ type: 'success', message: 'Customer blocked' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to block customer' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  unblockCustomer(customer: User): void {
    if (!customer._id) return;
    this.apiService.unblockCustomer(customer._id).subscribe({
      next: () => {
        this.loadCustomers();
        this.toast.set({ type: 'success', message: 'Customer unblocked' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to unblock customer' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  // Categories
  private loadCategories(): void {
    this.loading.set(true);
    this.apiService.listCategories().subscribe({
      next: (data) => {
        this.categories.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  onSubmitCategory(): void {
    if (this.categoryForm.invalid) return;
    this.submitting.set(true);
    this.apiService.createCategory(this.categoryForm.value.name).subscribe({
      next: () => {
        this.toast.set({ type: 'success', message: 'Category created' });
        setTimeout(() => this.toast.set(null), 3000);
        this.categoryForm.reset();
        this.loadCategories();
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to create category' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  resetCategoriesToDefaults(): void {
    if (!confirm('Reset categories to default watch collections? This will replace existing categories.')) {
      return;
    }
    this.submitting.set(true);
    this.apiService.resetCategories().subscribe({
      next: (data) => {
        this.categories.set(data || []);
        this.toast.set({ type: 'success', message: 'Categories reset to defaults' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to reset categories' });
        setTimeout(() => this.toast.set(null), 3000);
        this.submitting.set(false);
      }
    });
  }

  // Support Tickets
  private loadSupportTickets(): void {
    this.loading.set(true);
    this.apiService.listSupportTickets().subscribe({
      next: (data) => {
        this.supportTickets.set(data || []);
        this.loading.set(false);
      },
      error: () => this.loading.set(false)
    });
  }

  updateTicketStatus(ticket: SupportTicket, status: string): void {
    this.apiService.updateSupportTicket(ticket._id, { status }).subscribe({
      next: () => {
        this.loadSupportTickets();
        this.toast.set({ type: 'success', message: 'Ticket status updated' });
        setTimeout(() => this.toast.set(null), 3000);
      },
      error: () => {
        this.toast.set({ type: 'error', message: 'Failed to update ticket' });
        setTimeout(() => this.toast.set(null), 3000);
      }
    });
  }

  // Utilities
  normalizeImage(src: string | undefined): string | undefined {
    return normalizeImage(src);
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    img.onerror = null;
    img.src = this.fallbackImg;
  }

  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 2
    }).format(amount);
  }

  logout(): void {
    this.authService.logout();
  }
}

