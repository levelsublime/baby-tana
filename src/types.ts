export interface CategoryDemography {
  id: string;
  name: string;
  imageUrl: string;
  slug: string;
}

export interface CategoryProductType {
  id: string;
  name: string;
  imageUrl: string;
  slug: string;
}

export interface Product {
  id: string;
  name: string;
  price: number;
  originalPrice: number;
  imageUrl: string;
  categorySlug: string;    // demography: newborn, girl, boy, kids
  productTypeSlug: string; // type: sets, pajamas, shoes, bottles
  isNew?: boolean;
  isOffer?: boolean;
}

export interface Brand {
  id: string;
  name: string;
  imageUrl: string;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
