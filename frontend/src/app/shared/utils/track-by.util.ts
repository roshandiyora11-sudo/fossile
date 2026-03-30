/**
 * TrackBy utility functions
 * Optimize *ngFor performance by providing stable identity functions
 */

export class TrackByUtil {
  /**
   * Track by ID (for items with _id or id property)
   */
  static byId<T extends { _id?: string; id?: string }>(index: number, item: T): string {
    return item._id || item.id || `item-${index}`;
  }

  /**
   * Track by index (fallback)
   */
  static byIndex(index: number): number {
    return index;
  }

  /**
   * Track by property
   */
  static byProperty<T>(property: keyof T) {
    return (index: number, item: T) => {
      return String(item[property] ?? index);
    };
  }
}


