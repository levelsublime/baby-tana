import { useState, useMemo, useEffect, useRef, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  User,
  ShoppingBag,
  Plus,
  Check,
  X,
  ChevronRight,
  Truck,
  CreditCard,
  MessageCircle,
  ShieldCheck,
  Trash2,
  MapPin,
  Heart,
  Info,
  ChevronDown,
  CheckCircle2,
  Sparkles
} from 'lucide-react';
import { demographyCategories, productTypeCategories, products, brands } from './data';
import { Product, CartItem } from './types';

const demoTheme: Record<string, { ring: string; hoverRing: string; text: string; activeBg: string; textActive: string }> = {
  newborn: { ring: 'ring-pink-400', hoverRing: 'group-hover:ring-pink-100', text: 'text-pink-600', activeBg: 'bg-pink-50/70 border border-pink-100', textActive: 'text-pink-600 font-bold' },
  girl: { ring: 'ring-sky-400', hoverRing: 'group-hover:ring-sky-100', text: 'text-sky-600', activeBg: 'bg-sky-50/70 border border-sky-100', textActive: 'text-sky-600 font-bold' },
  boy: { ring: 'ring-emerald-400', hoverRing: 'group-hover:ring-emerald-100', text: 'text-emerald-600', activeBg: 'bg-emerald-50/70 border border-emerald-100', textActive: 'text-emerald-600 font-bold' },
  kids: { ring: 'ring-amber-400', hoverRing: 'group-hover:ring-amber-200', text: 'text-amber-600', activeBg: 'bg-amber-50/70 border border-amber-100', textActive: 'text-amber-600 font-bold' },
};

export default function App() {
  // Shopping Cart & Wishlist States
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  
  // Filtering & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDemo, setSelectedDemo] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [selectedBrand, setSelectedBrand] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'default' | 'price-asc' | 'price-desc'>('default');

  // Modals & Interactive States
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [quickViewSize, setQuickViewSize] = useState<string>('3M');
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isOrderPlaced, setIsOrderPlaced] = useState(false);
  const [orderId, setOrderId] = useState('');
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  // Form States
  const [shippingForm, setShippingForm] = useState({
    name: '',
    phone: '',
    department: 'Bogotá D.C.',
    city: '',
    address: '',
    paymentMethod: 'contraentrega' // or 'sistecredito'
  });

  // Toasts Notifications State
  interface Toast {
    id: number;
    message: string;
    type: 'success' | 'info';
  }
  const [toasts, setToasts] = useState<Toast[]>([]);

  // Ref to catalog for smooth scroll on CTA click
  const catalogRef = useRef<HTMLDivElement>(null);

  // Simulated Colombian municipalities list
  const colombianCities: Record<string, string[]> = {
    'Bogotá D.C.': ['Bogotá D.C.'],
    'Antioquia': ['Medellín', 'Envigado', 'Bello', 'Itagüí', 'Rionegro', 'Sabaneta'],
    'Valle del Cauca': ['Cali', 'Palmira', 'Tuluá', 'Yumbo', 'Buga', 'Jamundí'],
    'Atlántico': ['Barranquilla', 'Soledad', 'Puerto Colombia', 'Malambo'],
    'Santander': ['Bucaramanga', 'Floridablanca', 'Girón', 'Piedecuesta', 'Barrancabermeja'],
    'Cundinamarca': ['Chía', 'Soacha', 'Zipaquirá', 'Facatativá', 'Fusagasugá'],
    'Bolívar': ['Cartagena', 'Turbaco', 'Magangué'],
  };

  // Trigger Toast Notification Helper
  const showToast = (message: string, type: 'success' | 'info' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  // Add Item to Cart
  const addToCart = (product: Product, sizeSelected?: string) => {
    setCart((prevCart) => {
      const existingIndex = prevCart.findIndex((item) => item.product.id === product.id);
      if (existingIndex > -1) {
        const newCart = [...prevCart];
        newCart[existingIndex].quantity += 1;
        return newCart;
      }
      return [...prevCart, { product, quantity: 1 }];
    });
    
    const sizeMsg = sizeSelected ? ` (Talla ${sizeSelected})` : '';
    showToast(`¡${product.name}${sizeMsg} agregado al carrito!`, 'success');
  };

  // Update Cart Quantity
  const updateCartQuantity = (productId: string, amount: number) => {
    setCart((prevCart) => {
      return prevCart
        .map((item) => {
          if (item.product.id === productId) {
            const nextQty = item.quantity + amount;
            return { ...item, quantity: nextQty };
          }
          return item;
        })
        .filter((item) => item.quantity > 0);
    });
  };

  // Remove Item completely
  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    showToast('Producto eliminado del carrito', 'info');
  };

  // Toggle Wishlist
  const toggleWishlist = (productId: string) => {
    setWishlist((prev) => {
      const exists = prev.includes(productId);
      if (exists) {
        showToast('Eliminado de tus favoritos', 'info');
        return prev.filter((id) => id !== productId);
      } else {
        showToast('¡Guardado en favoritos!', 'success');
        return [...prev, productId];
      }
    });
  };

  // Reset all filters
  const clearFilters = () => {
    setSelectedDemo(null);
    setSelectedType(null);
    setSelectedBrand(null);
    setSearchQuery('');
    showToast('Filtros restablecidos', 'info');
  };

  // Total calculation
  const cartSubtotal = useMemo(() => {
    return cart.reduce((total, item) => total + item.product.price * item.quantity, 0);
  }, [cart]);

  const shippingCost = cartSubtotal > 120000 ? 0 : 12500; // Free shipping over 120,000 COP

  const totalItems = useMemo(() => {
    return cart.reduce((total, item) => total + item.quantity, 0);
  }, [cart]);

  // Filtered Products Logic
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Search filter
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || p.productTypeSlug.toLowerCase().includes(q)
      );
    }

    // Demography category filter
    if (selectedDemo) {
      result = result.filter((p) => p.categorySlug === selectedDemo);
    }

    // Product Type filter
    if (selectedType) {
      result = result.filter((p) => p.productTypeSlug === selectedType);
    }

    // Brand filter (mapped brand matching baby brands)
    if (selectedBrand) {
      // For visual matching, filter products related to specific slugs/keywords
      if (selectedBrand === 'Chicco') {
        result = result.filter((p) => p.productTypeSlug === 'bottles' || p.categorySlug === 'newborn');
      } else if (selectedBrand === 'Johnson\'s' || selectedBrand === 'Arrurú' || selectedBrand === 'Lander') {
        result = result.filter((p) => p.productTypeSlug === 'bottles');
      } else if (selectedBrand === 'Winny') {
        result = result.filter((p) => p.categorySlug === 'newborn' || p.categorySlug === 'girl');
      }
    }

    // Sort sorting
    if (sortBy === 'price-asc') {
      result.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price-desc') {
      result.sort((a, b) => b.price - a.price);
    }

    return result;
  }, [searchQuery, selectedDemo, selectedType, selectedBrand, sortBy]);

  // Handle Colombia Checkout Submission
  const handlePlaceOrder = (e: FormEvent) => {
    e.preventDefault();
    if (!shippingForm.name || !shippingForm.phone || !shippingForm.city || !shippingForm.address) {
      showToast('Por favor completa todos los campos del envío', 'info');
      return;
    }
    
    // Generate simulated order confirmation code
    const generatedId = `BT-${Math.floor(100000 + Math.random() * 900000)}`;
    setOrderId(generatedId);
    setIsOrderPlaced(true);
    setCart([]); // Reset cart
    showToast('🎉 ¡Tu pedido ha sido registrado con éxito!', 'success');
  };

  // Scroll to catalog helper
  const scrollToCatalog = () => {
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  // Watch department update to reset city
  useEffect(() => {
    const cities = colombianCities[shippingForm.department] || [];
    setShippingForm((prev) => ({ ...prev, city: cities[0] || '' }));
  }, [shippingForm.department]);

  return (
    <div className="min-h-screen bg-white font-sans text-slate-800 antialiased selection:bg-sky-100 selection:text-sky-850">
      
      {/* SECTION 1: Promo Banner (Top) */}
      <div id="promo-banner" className="flex h-10 w-full items-center justify-center bg-sky-50 px-4 text-center border-b border-sky-100">
        <p className="text-xs font-semibold tracking-wide text-sky-800 uppercase sm:text-xs">
          🇨🇴 ENVÍOS A TODA COLOMBIA | Paga al recibir o financia con Sistecrédito
        </p>
      </div>

      {/* SECTION 2: Main Header (Navegación) */}
      <header id="main-header" className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-100">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 md:px-8">
          
          {/* Left: Navigation Text Links */}
          <nav className="hidden lg:flex items-center gap-6" id="header-nav">
            <button
              id="nav-link-tendencias"
              onClick={() => {
                clearFilters();
                setSortBy('default');
                scrollToCatalog();
                showToast('Mostrando Tendencias', 'info');
              }}
              className="text-sm font-medium text-slate-650 hover:text-sky-600 transition duration-150"
            >
              Tendencias
            </button>
            <button
              id="nav-link-infantil"
              onClick={() => {
                setSelectedDemo('kids');
                scrollToCatalog();
              }}
              className={`text-sm font-medium transition duration-150 ${selectedDemo === 'kids' ? 'text-sky-600 font-semibold' : 'text-slate-655 hover:text-sky-600'}`}
            >
              Ropa Infantil
            </button>
            <button
              id="nav-link-calzado"
              onClick={() => {
                setSelectedType('shoes');
                scrollToCatalog();
              }}
              className={`text-sm font-medium transition duration-150 ${selectedType === 'shoes' ? 'text-sky-600 font-semibold' : 'text-slate-655 hover:text-sky-600'}`}
            >
              Calzado
            </button>
            <button
              id="nav-link-articulos"
              onClick={() => {
                setSelectedType('bottles');
                scrollToCatalog();
              }}
              className={`text-sm font-medium transition duration-150 ${selectedType === 'bottles' ? 'text-sky-600 font-semibold' : 'text-slate-655 hover:text-sky-600'}`}
            >
              Artículos de Bebé
            </button>
            <button
              id="nav-link-ofertas"
              onClick={() => {
                clearFilters();
                setSelectedDemo(null);
                setSortBy('price-asc');
                scrollToCatalog();
                showToast('Mostrando Grandes Ofertas', 'info');
              }}
              className="text-sm font-bold text-red-500 hover:text-red-600 transition duration-150 uppercase tracking-tight flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" /> Ofertas
            </button>
          </nav>

          {/* Center: Stylized Logo per Vibrant Palette Guidelines */}
          <div className="flex items-center gap-2 cursor-pointer" id="logo-container" onClick={clearFilters}>
            <div className="w-8 h-8 bg-sky-100 rounded-full flex items-center justify-center text-sky-500 shadow-xs">
              <Heart className="w-4.5 h-4.5 fill-sky-500" strokeWidth={1} />
            </div>
            <div className="flex flex-col">
              <h1 className="text-xl font-black tracking-tight text-slate-900 leading-none uppercase">
                Baby <span className="text-sky-500">Tana</span>
              </h1>
              <span className="text-[8px] uppercase tracking-[0.15em] text-slate-400 font-bold leading-none mt-0.5">
                babytanashop.com
              </span>
            </div>
          </div>

          {/* Right: Search, Profile & Shopping Cart */}
          <div className="flex items-center gap-3 md:gap-5" id="header-controls">
            
            {/* Search Input Pill */}
            <div className="relative hidden sm:block w-48 md:w-64" id="search-input-wrapper">
              <input
                id="search-input"
                type="text"
                placeholder="Buscar mameluco, tetero..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (e.target.value !== '') {
                    catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                  }
                }}
                className="w-full rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-4 pr-10 text-xs text-slate-800 transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-300"
              />
              <Search className="absolute right-3 top-1/2 w-4 h-4 -translate-y-1/2 text-slate-400" strokeWidth={1.5} />
            </div>

            {/* Profile Dropdown Trigger */}
            <div className="relative">
              <button
                id="profile-btn"
                aria-label="Perfil de usuario"
                onClick={() => setIsProfileOpen(!isProfileOpen)}
                className="flex items-center justify-center rounded-full p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                <User className="w-5.5 h-5.5" strokeWidth={1.5} />
              </button>

              {/* Profile Card Overlay */}
              <AnimatePresence>
                {isProfileOpen && (
                  <motion.div
                    id="profile-dropdown-card"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-72 rounded-2xl bg-white p-5 shadow-xl border border-slate-100 ring-1 ring-slate-900/5 z-50"
                  >
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-3">
                      <h4 className="font-bold text-slate-900">Mi Cuenta Baby Tana</h4>
                      <button onClick={() => setIsProfileOpen(false)} className="text-slate-400 hover:text-slate-600">
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="space-y-3">
                      <p className="text-xs text-slate-500 leading-relaxed">
                        Inicia sesión para acumular puntos, recibir cupones de descuento exclusivos y gestionar tus créditos con <strong>Sistecrédito</strong>.
                      </p>
                      <button
                        id="login-placeholder-btn"
                        onClick={() => {
                          setIsProfileOpen(false);
                          showToast('Simulación de inicio de sesión habilitada', 'info');
                        }}
                        className="w-full rounded-xl bg-sky-550 py-2 text-center text-xs font-semibold text-white hover:bg-sky-600 bg-sky-500 transition shadow-sm"
                      >
                        Iniciar Sesión / Registrarse
                      </button>
                      <div className="border-t border-slate-50 pt-3">
                        <p className="text-[10px] uppercase font-bold text-slate-400 tracking-wider mb-1">Tu Crédito Disponible</p>
                        <div className="flex items-center justify-between text-xs text-slate-700 bg-sky-50/50 p-2 rounded-lg">
                          <span>Sistecrédito Pre-aprobado:</span>
                          <span className="font-bold text-sky-700">$250.000 COP</span>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Shopping Bag Button with Numeric Badge */}
            <button
              id="cart-trigger-btn"
              aria-label="Abrir Carrito"
              onClick={() => setIsCartOpen(true)}
              className="relative flex items-center justify-center rounded-full p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <ShoppingBag className="w-5.5 h-5.5" strokeWidth={1.5} />
              {totalItems > 0 && (
                <span
                  id="cart-badge-count"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-sky-550 bg-sky-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white"
                >
                  {totalItems}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* SECTION 3: Hero Banner */}
      <section id="hero-banner" className="mx-auto max-w-7xl px-4 py-6 md:px-8">
        <div className="relative overflow-hidden rounded-2xl bg-amber-50">
          
          {/* Hero Background Image */}
          <div className="absolute inset-0">
            <img
              src="https://images.unsplash.com/photo-1440288736878-766fa32d63cc?w=1600&auto=format&fit=crop&q=80"
              alt="Bebé tierno durmiendo en sábanas orgánicas"
              className="h-full w-full object-cover object-center brightness-[0.9] contrast-[1.02]"
            />
            {/* Elegant Left-to-Right Subtle Overlay for clear text reading */}
            <div className="absolute inset-0 bg-gradient-to-r from-slate-950/40 via-slate-900/20 to-transparent"></div>
          </div>

          {/* Hero Content Panel */}
          <div className="relative flex min-h-[300px] flex-col justify-center px-6 py-12 sm:px-12 md:min-h-[460px] lg:px-20">
            <div className="max-w-md md:max-w-lg">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/90 backdrop-blur px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-600 shadow-xs">
                ✨ Temporada de Mimo
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl lg:text-5xl leading-tight">
                Lo mejor para su crecimiento
              </h2>
              <p className="mt-2 text-sm text-slate-100 md:text-base leading-relaxed">
                Prendas infantiles tiernas, de la más alta suavidad y diseñadas meticulosamente para acompañarlo en cada hito de su hermosa vida.
              </p>
              
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  id="hero-cta-buy"
                  onClick={scrollToCatalog}
                  className="inline-flex items-center justify-center rounded-full bg-white px-6 py-3 text-sm font-bold text-slate-900 shadow-md hover:bg-slate-50 transition duration-150 transform active:scale-95 cursor-pointer"
                >
                  Comprar Ahora
                </button>
                <button
                  id="hero-cta-discount"
                  onClick={() => {
                    clearFilters();
                    setSortBy('price-asc');
                    scrollToCatalog();
                  }}
                  className="inline-flex items-center justify-center rounded-full bg-sky-500/90 backdrop-blur px-6 py-3 text-sm font-bold text-white shadow-md hover:bg-sky-600 transition duration-150 transform active:scale-95 cursor-pointer"
                >
                  Ver Liquidación
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 4: Shop by Category (Navegación Visual) */}
      <section id="shop-by-category" className="mx-auto max-w-7xl px-4 py-10 md:px-8">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
            Comprar por Categoría
          </h3>
          {(selectedDemo || selectedType) && (
            <button
              id="clear-filters-btn-top"
              onClick={clearFilters}
              className="text-xs font-semibold text-slate-400 hover:text-sky-500 transition flex items-center gap-1 border-b border-dashed border-slate-300"
            >
              Mostrar todo
            </button>
          )}
        </div>

        {/* Dynamic Category Navigation Wrapper */}
        <div className="space-y-8">
          
          {/* Fila 1: Demografía (Circular Avatars with customized multicolored Vibrant borders) */}
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              ¿Para quién buscas?
            </p>
            <div className="flex items-center gap-6 overflow-x-auto pb-4 scrollbar-hide snap-x">
              {demographyCategories.map((cat) => {
                const isActive = selectedDemo === cat.slug;
                const theme = demoTheme[cat.slug] || demoTheme.newborn;
                return (
                  <button
                    key={cat.id}
                    id={`demo-category-${cat.slug}`}
                    onClick={() => {
                      setSelectedDemo(cat.slug === selectedDemo ? null : cat.slug);
                      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className="flex flex-col items-center flex-shrink-0 snap-start group"
                  >
                    <div className={`relative rounded-full p-1 transition duration-300 ${isActive ? `ring-4 ${theme.ring} scale-105` : `ring-2 ring-slate-100 ${theme.hoverRing}`}`}>
                      <img
                        src={cat.imageUrl}
                        alt={cat.name}
                        className="h-20 w-20 rounded-full object-cover md:h-24 md:w-24 bg-slate-50"
                      />
                    </div>
                    <span className={`mt-2.5 text-xs font-medium tracking-tight text-center ${isActive ? theme.textActive : 'text-slate-600 group-hover:text-slate-900'}`}>
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Fila 2: Tipo de producto (Silhouette/Clean crop design) */}
          <div className="border-t border-slate-100 pt-6">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-3">
              ¿Qué tipo de prenda necesitas?
            </p>
            <div className="flex items-center gap-4 overflow-x-auto pb-4 scrollbar-hide snap-x">
              {productTypeCategories.map((type) => {
                const isActive = selectedType === type.slug;
                return (
                  <button
                    key={type.id}
                    id={`type-category-${type.slug}`}
                    onClick={() => {
                      setSelectedType(type.slug === selectedType ? null : type.slug);
                      catalogRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }}
                    className="flex flex-col items-center flex-shrink-0 snap-start group"
                  >
                    <div className={`relative h-16 w-28 md:w-36 md:h-20 rounded-2xl bg-slate-50 flex items-center justify-center p-2 overflow-hidden transition ${isActive ? 'bg-sky-50 border-2 border-sky-450 border-sky-400' : 'group-hover:bg-slate-100 border border-slate-200/50'}`}>
                      <img
                        src={type.imageUrl}
                        alt={type.name}
                        className="h-full w-full object-cover rounded-xl brightness-[1.02]"
                      />
                      <div className="absolute inset-0 bg-slate-900/10 rounded-xl"></div>
                    </div>
                    <span className={`mt-2 text-xs font-medium tracking-tight ${isActive ? 'text-sky-600 font-semibold' : 'text-slate-600 group-hover:text-slate-900'}`}>
                      {type.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

        </div>
      </section>

      {/* SECTION 5: Nuevos y Tendencias (Product Grid) */}
      <section id="catalog-section" ref={catalogRef} className="mx-auto max-w-7xl px-4 py-8 md:px-8 border-t border-slate-100">
        
        {/* Catalog Control Header */}
        <div className="flex flex-col gap-4 border-b border-slate-50 pb-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-xl font-bold text-slate-900 md:text-2xl" id="grid-title">
              Ofertas para Ti
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {filteredProducts.length} {filteredProducts.length === 1 ? 'producto encontrado' : 'productos encontrados'}
              {(selectedDemo || selectedType || selectedBrand || searchQuery) && ' con filtros activos'}
            </p>
          </div>

          {/* Filtering Tools & Sort */}
          <div className="flex flex-wrap items-center gap-3">
            
            {/* Sort Selector */}
            <div className="relative">
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
                className="appearance-none rounded-full border border-slate-200 bg-slate-50 py-1.5 pl-4 pr-10 text-xs font-medium text-slate-600 transition placeholder:text-slate-400 focus:border-sky-300 focus:bg-white focus:outline-none focus:ring-1 focus:ring-sky-300"
              >
                <option value="default">Recomendados</option>
                <option value="price-asc">Precio: Menor a Mayor</option>
                <option value="price-desc">Precio: Mayor a Menor</option>
              </select>
              <ChevronDown className="absolute right-3.5 top-1/2 w-3.5 h-3.5 -translate-y-1/2 pointer-events-none text-slate-400" />
            </div>

            {/* Clear filters badge */}
            {(selectedDemo || selectedType || selectedBrand || searchQuery) && (
              <button
                id="clear-filters-badge"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 hover:bg-sky-100 hover:text-sky-600 px-3 py-1.5 text-xs font-semibold text-slate-500 transition"
              >
                Limpiar filtros <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Selected Quick Badges Indicators */}
        {(selectedDemo || selectedType || selectedBrand || searchQuery) && (
          <div className="flex flex-wrap items-center gap-2 mt-4" id="active-filters-list">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mr-2">Filtros:</span>
            {searchQuery && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700">
                Búsqueda: &ldquo;{searchQuery}&rdquo;
                <X className="w-3 h-3 cursor-pointer hover:text-sky-900" onClick={() => setSearchQuery('')} />
              </span>
            )}
            {selectedDemo && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-2 py-1 text-xs font-medium text-sky-700">
                {demographyCategories.find(c => c.slug === selectedDemo)?.name}
                <X className="w-3 h-3 cursor-pointer hover:text-sky-900" onClick={() => setSelectedDemo(null)} />
              </span>
            )}
            {selectedType && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2 py-1 text-xs font-medium text-amber-700">
                {productTypeCategories.find(c => c.slug === selectedType)?.name}
                <X className="w-3 h-3 cursor-pointer hover:text-amber-900" onClick={() => setSelectedType(null)} />
              </span>
            )}
            {selectedBrand && (
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2 py-1 text-xs font-medium text-indigo-700">
                Marca: {selectedBrand}
                <X className="w-3 h-3 cursor-pointer hover:text-indigo-900" onClick={() => setSelectedBrand(null)} />
              </span>
            )}
          </div>
        )}

        {/* Product Grid Content */}
        {filteredProducts.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center" id="empty-catalog-state">
            <div className="rounded-full bg-slate-50 p-4 mb-4">
              <ShoppingBag className="w-12 h-12 text-slate-300" strokeWidth={1} />
            </div>
            <h4 className="text-base font-bold text-slate-800">No encontramos coincidencias</h4>
            <p className="text-xs text-slate-400 mt-1 max-w-sm">
              Prueba quitando algunos filtros o buscando ropa de otra categoría.
            </p>
            <button
              onClick={clearFilters}
              className="mt-4 rounded-full bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition"
            >
              Ver todos los productos
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 mt-8" id="product-grid">
            {filteredProducts.map((p) => {
              const inWishlist = wishlist.includes(p.id);
              return (
                <div
                  key={p.id}
                  id={`product-card-${p.id}`}
                  className="group relative flex flex-col justify-between"
                >
                  {/* Image Container with floating buttons */}
                  <div className="relative aspect-square w-full items-center overflow-hidden rounded-xl bg-slate-50/50">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      onClick={() => setQuickViewProduct(p)}
                      className="h-full w-full object-cover object-center transition duration-500 ease-out group-hover:scale-105 cursor-pointer"
                    />

                    {/* Quick Badges inside image (Optional like NEW/OFFER) */}
                    <div className="absolute top-2 left-2 flex flex-col gap-1">
                      {p.isNew && (
                        <span className="inline-block rounded-md bg-sky-500 px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                          Nuevo
                        </span>
                      )}
                      {p.isOffer && (
                        <span className="inline-block rounded-md bg-sky-400 bg-sky-500 px-2 py-0.5 text-[9px] font-bold text-white uppercase tracking-wider">
                          Oferta
                        </span>
                      )}
                    </div>

                    {/* Top Right Wishlist Heart */}
                    <button
                      aria-label="Añadir a Favoritos"
                      onClick={() => toggleWishlist(p.id)}
                      className="absolute top-2 right-2 flex h-8 w-8 items-center justify-center rounded-full bg-white/80 backdrop-blur-xs text-slate-500 hover:bg-white hover:text-red-500 shadow-xs transition"
                    >
                      <Heart
                        className={`w-4 h-4 ${inWishlist ? 'fill-red-500 text-red-500' : ''}`}
                        strokeWidth={1.5}
                      />
                    </button>

                    {/* SECTION 5 MANDATE: Floating Circle Plus Button in Bottom Left */}
                    <button
                      id={`quick-add-${p.id}`}
                      aria-label={`Agregar ${p.name}`}
                      onClick={() => addToCart(p)}
                      className="absolute bottom-3 left-3 flex h-10 w-10 items-center justify-center rounded-full bg-white text-slate-900 shadow-md transition-all duration-200 hover:bg-sky-50 hover:text-sky-600 hover:scale-110 active:scale-95"
                    >
                      <Plus className="w-5 h-5 text-slate-800" strokeWidth={2} />
                    </button>

                    {/* Quick View Button overlaid on hover */}
                    <div className="absolute inset-x-0 bottom-3 hidden group-hover:flex justify-center transition-opacity">
                      <button
                        onClick={() => setQuickViewProduct(p)}
                        className="rounded-full bg-slate-900/90 backdrop-blur-xs text-[10px] uppercase font-bold tracking-wider text-white px-3 py-1.5 shadow-sm hover:bg-slate-900"
                      >
                        Vista Rápida
                      </button>
                    </div>
                  </div>

                  {/* Underneath Description Details (Minimalist as requested) */}
                  <div className="mt-3 flex flex-col px-0.5">
                    {/* Tiny demography category tag */}
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-tight">
                      {demographyCategories.find((c) => c.slug === p.categorySlug)?.name || 'Bebé'}
                    </span>
                    
                    {/* Product Name (Keep it neat and tidy) */}
                    <h4
                      onClick={() => setQuickViewProduct(p)}
                      className="mt-0.5 text-xs font-medium text-slate-700 hover:text-sky-600 transition truncate cursor-pointer"
                    >
                      {p.name}
                    </h4>

                    {/* Prices layout (Strict Pricing Specs) */}
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="text-sm font-extrabold text-slate-950">
                        ${p.price.toLocaleString('es-CO')}
                      </span>
                      <span className="text-[11px] text-slate-400 line-through">
                        ${p.originalPrice.toLocaleString('es-CO')}
                      </span>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* SECTION 6: Nuestras Marcas */}
      <section id="our-brands" className="mx-auto max-w-7xl px-4 py-12 md:px-8 bg-slate-50/50 border-t border-slate-100 mt-12 rounded-3xl">
        <div className="mb-6">
          <h3 className="text-xl font-bold tracking-tight text-slate-800 md:text-2xl">
            Marcas en las que Confías
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            Solo lo mejor y más seguro para la delicada piel y el confort de tu bebé.
          </p>
        </div>

        {/* Brands Grid (aspect-[3/4] cards) */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-5" id="brands-grid">
          {brands.map((brand) => {
            const isFilterActive = selectedBrand === brand.name;
            return (
              <div
                key={brand.id}
                id={`brand-card-${brand.name.toLowerCase()}`}
                onClick={() => {
                  setSelectedBrand(brand.name === selectedBrand ? null : brand.name);
                  scrollToCatalog();
                }}
                className={`group relative overflow-hidden rounded-2xl aspect-[3/4] cursor-pointer shadow-xs border transition duration-300 ${isFilterActive ? 'ring-4 ring-sky-400 scale-98 border-sky-400' : 'border-slate-100 hover:scale-[1.02] hover:shadow-md'}`}
              >
                {/* Background Lifestyle Image */}
                <img
                  src={brand.imageUrl}
                  alt={brand.name}
                  className="h-full w-full object-cover object-center transition duration-300 group-hover:scale-105"
                />
                
                {/* Elegant overlay panel */}
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-900/20 to-transparent flex flex-col justify-end p-4">
                  <h4 className="text-lg font-black text-white tracking-tight">
                    {brand.name}
                  </h4>
                  <span className="text-[9px] text-sky-200 uppercase font-bold tracking-wider opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center gap-0.5">
                    Ver productos <ChevronRight className="w-2.5 h-2.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* SECTION 7: Footer Técnico e Iconográfico */}
      <footer id="footer-technical" className="border-t border-slate-100 mt-16 bg-slate-50">
        
        {/* Upper Part: 4 Columns containing minimalist icons */}
        <div className="mx-auto max-w-7xl px-4 py-8 md:px-8 border-b border-slate-200/50" id="trust-banner">
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            
            {/* Trust item 1 */}
            <div className="flex items-start gap-3.5" id="trust-delivery">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-sky-500 border border-slate-150 shadow-2xs flex-shrink-0">
                <Truck className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-800">Envíos Rápidos</h5>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Entregas en toda Colombia. Recibe en tu puerta en tiempo récord. Gratis para compras mayores a $120.000.
                </p>
              </div>
            </div>

            {/* Trust item 2 */}
            <div className="flex items-start gap-3.5" id="trust-payment">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-sky-500 border border-slate-150 shadow-2xs flex-shrink-0">
                <CreditCard className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-800">Múltiples Pagos</h5>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Paga al recibir en tu hogar (Contraentrega) o financia fácil al instante con nuestro aliado <strong>Sistecrédito</strong>.
                </p>
              </div>
            </div>

            {/* Trust item 3 */}
            <div className="flex items-start gap-3.5" id="trust-support">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-sky-500 border border-slate-150 shadow-2xs flex-shrink-0">
                <MessageCircle className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-800">Atención al Cliente</h5>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  ¿Tienes dudas con la talla? Nuestro equipo estará feliz de ayudarte vía WhatsApp 24/7.
                </p>
              </div>
            </div>

            {/* Trust item 4 */}
            <div className="flex items-start gap-3.5" id="trust-secure">
              <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-sky-500 border border-slate-150 shadow-2xs flex-shrink-0">
                <ShieldCheck className="w-5 h-5" strokeWidth={1.5} />
              </div>
              <div>
                <h5 className="text-sm font-bold text-slate-800">Compra Segura</h5>
                <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                  Pasarela encriptada SSL. Tu seguridad es nuestro compromiso al 100%.
                </p>
              </div>
            </div>

          </div>
        </div>

        {/* Lower Part: Elegant organized columns of links without numbers/bullets */}
        <div className="mx-auto max-w-7xl px-4 py-12 md:px-8" id="footer-links-grid">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-4">
            
            {/* Col 1 */}
            <div>
              <h6 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-4">
                Colección Bebé
              </h6>
              <ul className="space-y-2.5 text-xs text-slate-500">
                <li>
                  <button onClick={() => setSelectedDemo('newborn')} className="hover:text-sky-600 transition">
                    Recién Nacido
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedDemo('girl')} className="hover:text-sky-600 transition">
                    Bebé Niña
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedDemo('boy')} className="hover:text-sky-600 transition">
                    Bebé Niño
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedDemo('kids')} className="hover:text-sky-600 transition">
                    Niños (2-10 años)
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 2 */}
            <div>
              <h6 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-4">
                Categorías
              </h6>
              <ul className="space-y-2.5 text-xs text-slate-500">
                <li>
                  <button onClick={() => setSelectedType('sets')} className="hover:text-sky-600 transition">
                    Conjuntos
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedType('pajamas')} className="hover:text-sky-600 transition">
                    Pijamas
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedType('shoes')} className="hover:text-sky-600 transition">
                    Calzado Especial
                  </button>
                </li>
                <li>
                  <button onClick={() => setSelectedType('bottles')} className="hover:text-sky-600 transition">
                    Teteros y Chupos
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3 */}
            <div>
              <h6 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-4">
                Soporte y Ayuda
              </h6>
              <ul className="space-y-2.5 text-xs text-slate-500">
                <li>
                  <a href="#shipping" onClick={(e) => { e.preventDefault(); showToast('Abriendo info de envíos', 'info'); }} className="hover:text-sky-600 transition">Guía de Tallas</a>
                </li>
                <li>
                  <a href="#tracking" onClick={(e) => { e.preventDefault(); showToast('Abriendo rastreador', 'info'); }} className="hover:text-sky-600 transition">Rastrear mi Pedido</a>
                </li>
                <li>
                  <a href="#faq" onClick={(e) => { e.preventDefault(); showToast('Preguntas Frecuentes', 'info'); }} className="hover:text-sky-600 transition">Preguntas Frecuentes (FAQ)</a>
                </li>
                <li>
                  <a href="#credits" onClick={(e) => { e.preventDefault(); showToast('Ayuda Sistecrédito', 'info'); }} className="hover:text-sky-600 transition">Alianza Sistecrédito</a>
                </li>
              </ul>
            </div>

            {/* Col 4 */}
            <div>
              <h6 className="text-[11px] font-extrabold uppercase tracking-widest text-slate-400 mb-4">
                Baby Tana Oficial
              </h6>
              <p className="text-xs text-slate-500 leading-relaxed max-w-xs mb-3">
                Creamos experiencias inolvidables cuidando cada etapa del desarrollo infantil con productos de alta costura al precio justo.
              </p>
              <p className="text-[10px] text-slate-450 border-t border-slate-200/50 pt-2 font-mono">
                WhatsApp: +57 321 000 0000<br />
                Soporte: info@babytanashop.com
              </p>
            </div>

          </div>

          <div className="mt-12 border-t border-slate-200 pt-6 flex flex-col items-center justify-between gap-4 sm:flex-row" id="footer-bottom">
            <p className="text-xs text-slate-400">
              &copy; {new Date().getFullYear()} Baby Tana SAS. Todos los derechos reservados. Diseñado para la seguridad de tu bebé.
            </p>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sello de Confianza:</span>
              <span className="rounded bg-sky-100 text-sky-800 px-2 py-0.5 text-[9px] font-bold uppercase">SSL secure</span>
              <span className="rounded bg-indigo-100 text-indigo-800 px-2 py-0.5 text-[9px] font-bold uppercase">Sistecrédito Aliado</span>
            </div>
          </div>
        </div>
      </footer>

      {/* TOAST SYSTEM POPUPS */}
      <div id="toast-container" className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 pointer-events-none">
        <AnimatePresence>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              initial={{ opacity: 0, x: 20, y: 0 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className={`flex items-center gap-2 rounded-xl px-4 py-3 shadow-lg pointer-events-auto border text-xs font-semibold ${toast.type === 'success' ? 'bg-emerald-500 border-emerald-600 text-white' : 'bg-slate-900 border-slate-950 text-white'}`}
            >
              {toast.type === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <Info className="w-4 h-4" />}
              <span>{toast.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* CART DRAWER (Slide-over side drawer) */}
      <AnimatePresence>
        {isCartOpen && (
          <>
            {/* Backdrop cover over content */}
            <motion.div
              id="cart-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsCartOpen(false)}
              className="fixed inset-0 z-50 bg-slate-900 bg-opacity-40"
            ></motion.div>

            {/* Main Cart slide over container */}
            <motion.dialog
              open={isCartOpen}
              id="cart-dialog-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'tween', duration: 0.3 }}
              className="fixed inset-y-0 right-0 z-50 flex h-full w-full max-w-md flex-col bg-white p-0 shadow-2xl focus:outline-none"
            >
              {/* Header inside drawer */}
              <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 text-slate-800" />
                  <h4 className="text-base font-bold text-slate-900">Tu Bolsa de Compras</h4>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600 font-bold">{totalItems}</span>
                </div>
                <button
                  id="close-cart-btn"
                  onClick={() => setIsCartOpen(false)}
                  className="rounded-full p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Cart Items List */}
              <div className="flex-1 overflow-y-auto px-6 py-4" id="cart-items-scroller">
                {cart.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-full text-center">
                    <div className="rounded-full bg-slate-50 p-6 mb-3">
                      <ShoppingBag className="w-10 h-10 text-slate-300" strokeWidth={1} />
                    </div>
                    <p className="text-sm font-semibold text-slate-700">Tu bolsa está vacía</p>
                    <p className="text-xs text-slate-400 mt-1">Busca pijamas, conjuntos y calzado de la mejor calidad para iniciar.</p>
                    <button
                      onClick={() => {
                        setIsCartOpen(false);
                        scrollToCatalog();
                      }}
                      className="mt-4 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-2 px-5 text-xs transition shadow-sm"
                    >
                      Empezar a Comprar
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {cart.map((item) => (
                      <div
                        key={item.product.id}
                        id={`cart-item-${item.product.id}`}
                        className="flex items-center gap-4 border-b border-slate-50 pb-4"
                      >
                        <img
                          src={item.product.imageUrl}
                          alt={item.product.name}
                          className="h-16 w-16 rounded-xl object-cover bg-slate-55"
                        />
                        <div className="flex-1 min-w-0">
                          <h5 className="text-xs font-semibold text-slate-800 truncate">{item.product.name}</h5>
                          <span className="text-[10px] text-slate-400 font-medium">Talla Recomendada: 3M</span>
                          <div className="text-xs font-bold text-slate-900 mt-1">
                            ${item.product.price.toLocaleString('es-CO')} COP
                          </div>
                        </div>

                        {/* Quantity Counter Control */}
                        <div className="flex flex-col items-end gap-2">
                          <div className="flex items-center border border-slate-200 rounded-full bg-slate-50 p-1">
                            <button
                              onClick={() => updateCartQuantity(item.product.id, -1)}
                              className="w-5 h-5 flex items-center justify-center text-xs text-slate-500 hover:text-slate-900"
                            >
                              -
                            </button>
                            <span className="w-6 text-center text-xs font-bold text-slate-800">{item.quantity}</span>
                            <button
                              onClick={() => updateCartQuantity(item.product.id, 1)}
                              className="w-5 h-5 flex items-center justify-center text-xs text-slate-500 hover:text-slate-900"
                            >
                              +
                            </button>
                          </div>
                          
                          {/* Trash button */}
                          <button
                            onClick={() => removeFromCart(item.product.id)}
                            className="text-slate-350 hover:text-red-500 text-xs transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Drawer Footer Actions (Totals & checkout triggers) */}
              {cart.length > 0 && (
                <div className="border-t border-slate-100 bg-slate-50/50 px-6 py-6" id="cart-footer-actions">
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Subtotal de artículos:</span>
                      <span className="font-semibold text-slate-800">${cartSubtotal.toLocaleString('es-CO')} COP</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-600">
                      <span>Envío a domicilio:</span>
                      <span className="font-semibold text-slate-800">
                        {shippingCost === 0 ? (
                          <span className="text-emerald-600 font-bold uppercase">Gratis</span>
                        ) : (
                          `$${shippingCost.toLocaleString('es-CO')} COP`
                        )}
                      </span>
                    </div>
                    {shippingCost > 0 && (
                      <p className="text-[10px] text-sky-600 font-medium">
                        💡 ¡Agrega ${(120000 - cartSubtotal).toLocaleString('es-CO')} COP más para Envío Gratis!
                      </p>
                    )}
                    <div className="border-t border-slate-200 pt-3 flex justify-between text-sm font-extrabold text-slate-900">
                      <span>Precio Total Evaluado:</span>
                      <span>${(cartSubtotal + shippingCost).toLocaleString('es-CO')} COP</span>
                    </div>
                  </div>

                  {/* Payment security or credit anchors */}
                  <div className="mt-5 p-3 rounded-xl bg-sky-50 border border-sky-100 flex items-center gap-2">
                    <div className="text-sky-500 flex-shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </div>
                    <p className="text-[11px] text-sky-800 leading-tight">
                      <strong>Financiación con Sistecrédito:</strong> Escoge Sistecrédito al checkout para pagar en cómodas cuotas quincenales.
                    </p>
                  </div>

                  <div className="mt-5 space-y-2">
                    <button
                      id="proceed-checkout-btn"
                      onClick={() => {
                        setIsCartOpen(false);
                        setIsCheckoutOpen(true);
                      }}
                      className="w-full rounded-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 text-xs leading-none transition shadow-sm cursor-pointer"
                    >
                      Proceder al Pago Seguro
                    </button>
                    <button
                      id="continue-shopping-btn"
                      onClick={() => setIsCartOpen(false)}
                      className="w-full text-center text-xs font-semibold text-slate-500 hover:text-slate-800 py-2"
                    >
                      Continuar comprando
                    </button>
                  </div>
                </div>
              )}
            </motion.dialog>
          </>
        )}
      </AnimatePresence>

      {/* QUICK VIEW DETAILS MODAL */}
      <AnimatePresence>
        {quickViewProduct && (
          <>
            <motion.div
              id="quickview-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => setQuickViewProduct(null)}
              className="fixed inset-0 z-50 bg-slate-900 bg-opacity-40"
            ></motion.div>

            <motion.div
              id="quickview-modal"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-4 top-[10%] md:top-[15%] mx-auto z-50 max-w-2xl rounded-3xl bg-white overflow-hidden p-0 shadow-2xl border border-slate-100"
            >
              <div className="grid grid-cols-1 md:grid-cols-2">
                
                {/* Visual section */}
                <div className="relative aspect-square bg-slate-50 md:h-full">
                  <img
                    src={quickViewProduct.imageUrl}
                    alt={quickViewProduct.name}
                    className="h-full w-full object-cover object-center"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="rounded bg-sky-500 text-white px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider">
                      Recomendado
                    </span>
                  </div>
                </div>

                {/* Details Section */}
                <div className="p-6 flex flex-col justify-between">
                  <div>
                    <div className="flex justify-between items-start">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
                        {demographyCategories.find((c) => c.slug === quickViewProduct.categorySlug)?.name || 'Bebé'}
                      </span>
                      <button
                        onClick={() => setQuickViewProduct(null)}
                        className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>

                    <h4 className="text-lg font-extrabold text-slate-900 mt-1 leading-snug">
                      {quickViewProduct.name}
                    </h4>

                    {/* Prices */}
                    <div className="mt-3 flex items-baseline gap-2.5 bg-slate-50 p-2.5 rounded-xl">
                      <span className="text-xl font-extrabold text-slate-950">
                        ${quickViewProduct.price.toLocaleString('es-CO')} COP
                      </span>
                      <span className="text-xs text-slate-400 line-through">
                        ${quickViewProduct.originalPrice.toLocaleString('es-CO')} COP
                      </span>
                      <span className="ml-auto rounded-md bg-emerald-50 text-emerald-700 px-2 py-0.5 text-[10px] font-extrabold uppercase">
                        Ahorra {Math.round((1 - quickViewProduct.price / quickViewProduct.originalPrice) * 100)}%
                      </span>
                    </div>

                    {/* Diaper & Age Size Selector (Interactive Carter's detail) */}
                    <div className="mt-5">
                      <label className="text-xs font-bold text-slate-500 uppercase tracking-wide">
                        Selecciona Talla Recomendada:
                      </label>
                      <div className="grid grid-cols-5 gap-2 mt-2">
                        {['RN', '3M', '6M', '12M', '18M'].map((sz) => (
                          <button
                            key={sz}
                            id={`quickview-size-${sz}`}
                            onClick={() => setQuickViewSize(sz)}
                            className={`rounded-xl py-2 text-xs font-bold transition ${quickViewSize === sz ? 'bg-sky-500 text-white shadow-sm font-semibold' : 'bg-slate-50 text-slate-600 hover:bg-slate-100'}`}
                          >
                            {sz}
                          </button>
                        ))}
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1.5 flex items-center gap-1">
                        <Info className="w-3.5 h-3.5 text-sky-500 flex-shrink-0" />
                        Talla <strong>{quickViewSize}</strong> se adapta mejor para bebés de {quickViewSize === 'RN' ? 'hasta 4' : quickViewSize === '3M' ? '4 a 6' : '6 a 9'} kilos.
                      </p>
                    </div>

                    <div className="mt-4 space-y-1.5">
                      <p className="text-xs text-slate-500 leading-relaxed font-semibold">Detalles del Cuidado:</p>
                      <ul className="list-disc pl-4 text-slate-400 text-[11px] leading-relaxed space-y-0.5">
                        <li>Tejido: Hipoalergénico, 100% Algodón de alta transpiración.</li>
                        <li>Broches de seguridad reforzados, libres de níquel.</li>
                        <li>Apto para lavadora, colores altamente estables.</li>
                      </ul>
                    </div>
                  </div>

                  {/* Add action buttons */}
                  <div className="mt-6 flex gap-2">
                    <button
                      id="dialog-add-to-cart-btn"
                      onClick={() => {
                        addToCart(quickViewProduct, quickViewSize);
                        setQuickViewProduct(null);
                      }}
                      className="flex-1 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 text-xs leading-none transition shadow-sm cursor-pointer"
                    >
                      Añadir a la bolsa
                    </button>
                    <button
                      id="dialog-fav-btn"
                      onClick={() => {
                        toggleWishlist(quickViewProduct.id);
                      }}
                      className="rounded-full border border-slate-200 p-3 hover:bg-slate-50 transition"
                    >
                      <Heart
                        className={`w-4 h-4 ${wishlist.includes(quickViewProduct.id) ? 'fill-red-500 text-red-500' : 'text-slate-500'}`}
                      />
                    </button>
                  </div>
                </div>

              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* FULL COLOMBIAN CHECKOUT SIMULATOR */}
      <AnimatePresence>
        {isCheckoutOpen && (
          <>
            <motion.div
              id="checkout-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.4 }}
              exit={{ opacity: 0 }}
              onClick={() => {
                if (!isOrderPlaced) setIsCheckoutOpen(false);
              }}
              className="fixed inset-0 z-50 bg-slate-900 bg-opacity-40"
            ></motion.div>

            <motion.div
              id="checkout-modal"
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="fixed inset-x-4 top-[8%] max-h-[85vh] md:max-h-[90vh] overflow-y-auto mx-auto z-50 max-w-xl rounded-3xl bg-white p-6 shadow-2xl border border-slate-100"
            >
              
              {/* Order Placed Success View */}
              {isOrderPlaced ? (
                <div className="text-center py-8" id="checkout-success-view">
                  <div className="mx-auto bg-emerald-100 text-emerald-600 rounded-full w-14 h-14 flex items-center justify-center mb-4">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>
                  <h4 className="text-xl font-extrabold text-slate-900">¡Pedido registrado con éxito!</h4>
                  <p className="text-xs text-slate-400 mt-1.5 px-4">
                    Estamos preparando las prendas más hermosas de <strong>Baby Tana</strong> para el crecimiento de tu ser querido.
                  </p>

                  <div className="my-6 p-4 rounded-2xl bg-slate-50 text-left border border-slate-100 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-400">Código del Pedido:</span>
                      <strong className="text-slate-800 font-mono text-xs">{orderId}</strong>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Cliente:</span>
                      <span className="font-semibold text-slate-800">{shippingForm.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Destino:</span>
                      <span className="font-semibold text-slate-800">{shippingForm.city} ({shippingForm.department})</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Dirección:</span>
                      <span className="font-semibold text-slate-800">{shippingForm.address}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">Método de Pago:</span>
                      <span className="font-bold text-sky-600 capitalize">
                        {shippingForm.paymentMethod === 'contraentrega' ? 'Pago Contraentrega' : 'Crédito Sistecrédito'}
                      </span>
                    </div>
                  </div>

                  <div className="bg-sky-50 p-4 rounded-xl text-xs text-slate-700 leading-relaxed max-w-md mx-auto mb-6">
                    🚨 <strong>¿Qué sigue?</strong> Te contactaremos de inmediato por WhatsApp en el número <strong>{shippingForm.phone}</strong> para coordinar la entrega y habilitar el rastreo de tu despacho.
                  </div>

                  <button
                    id="finish-order-btn"
                    onClick={() => {
                      setIsCheckoutOpen(false);
                      setIsOrderPlaced(false);
                      setOrderId('');
                    }}
                    className="w-full max-w-sm rounded-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 text-xs transition shadow-sm cursor-pointer"
                  >
                    Salir y Regresar a la Tienda
                  </button>
                </div>
              ) : (
                /* Primary Checkout Form View */
                <form onSubmit={handlePlaceOrder} id="checkout-form">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
                    <span className="text-xs font-bold text-sky-500 uppercase tracking-widest">Finalizar Compra</span>
                    <button
                      type="button"
                      onClick={() => setIsCheckoutOpen(false)}
                      className="rounded-full p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  <h4 className="text-base font-extrabold text-slate-900 mb-4 flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-sky-500" /> Información para Despacho en Colombia
                  </h4>

                  {/* Input form fields */}
                  <div className="space-y-4">
                    <div>
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Nombre Completo del Receptor</label>
                      <input
                        type="text"
                        required
                        value={shippingForm.name}
                        onChange={(e) => setShippingForm({ ...shippingForm, name: e.target.value })}
                        placeholder="Ej. Paula Andrea Restrepo"
                        className="w-full rounded-xl border border-slate-200 mt-1 p-2.5 text-xs text-slate-800 placeholder:text-slate-300 focus:border-sky-300 focus:outline-none focus:ring-1 focus:ring-sky-300"
                      />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Departamento</label>
                        <select
                          value={shippingForm.department}
                          onChange={(e) => setShippingForm({ ...shippingForm, department: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 mt-1 p-2.5 text-xs text-slate-850 focus:border-sky-300 focus:outline-none"
                        >
                          {Object.keys(colombianCities).map((dept) => (
                            <option key={dept} value={dept}>{dept}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Ciudad / Municipio</label>
                        <select
                          value={shippingForm.city}
                          onChange={(e) => setShippingForm({ ...shippingForm, city: e.target.value })}
                          className="w-full rounded-xl border border-slate-200 mt-1 p-2.5 text-xs text-slate-850 focus:border-sky-300 focus:outline-none"
                        >
                          {(colombianCities[shippingForm.department] || []).map((city) => (
                            <option key={city} value={city}>{city}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Número de Teléfono / WhatsApp</label>
                        <input
                          type="tel"
                          required
                          value={shippingForm.phone}
                          onChange={(e) => setShippingForm({ ...shippingForm, phone: e.target.value })}
                          placeholder="Ej. 320 123 4567"
                          className="w-full rounded-xl border border-slate-200 mt-1 p-2.5 text-xs text-slate-800 placeholder:text-slate-300 focus:border-sky-300 focus:outline-none focus:ring-1 focus:ring-sky-300"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Dirección Residencial</label>
                        <input
                          type="text"
                          required
                          value={shippingForm.address}
                          onChange={(e) => setShippingForm({ ...shippingForm, address: e.target.value })}
                          placeholder="Ej. Calle 10 # 45 - 20 Apto 402"
                          className="w-full rounded-xl border border-slate-200 mt-1 p-2.5 text-xs text-slate-800 placeholder:text-slate-300 focus:border-sky-300 focus:outline-none focus:ring-1 focus:ring-sky-300"
                        />
                      </div>
                    </div>

                    {/* SECTION: Payment Method Selection */}
                    <div className="border-t border-slate-100 pt-4">
                      <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wide">Forma de Pago del Pedido:</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-2">
                        
                        {/* Contraentrega */}
                        <div
                          onClick={() => setShippingForm({ ...shippingForm, paymentMethod: 'contraentrega' })}
                          className={`rounded-2xl p-4 border-2 cursor-pointer transition flex items-start gap-3 ${shippingForm.paymentMethod === 'contraentrega' ? 'border-sky-500 bg-sky-50/20' : 'border-slate-200 hover:bg-slate-50'}`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            className="mt-0.5 accent-sky-500"
                            checked={shippingForm.paymentMethod === 'contraentrega'}
                            readOnly
                          />
                          <div>
                            <p className="text-xs font-bold text-slate-800">Cobro Contraentrega</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Recibes en tu casa y pagas en efectivo. 100% libre de riesgos.</p>
                          </div>
                        </div>

                        {/* Sistecrédito */}
                        <div
                          onClick={() => setShippingForm({ ...shippingForm, paymentMethod: 'sistecredito' })}
                          className={`rounded-2xl p-4 border-2 cursor-pointer transition flex items-start gap-3 ${shippingForm.paymentMethod === 'sistecredito' ? 'border-sky-500 bg-sky-50/20' : 'border-slate-200 hover:bg-slate-50'}`}
                        >
                          <input
                            type="radio"
                            name="payment"
                            className="mt-0.5 accent-sky-500"
                            checked={shippingForm.paymentMethod === 'sistecredito'}
                            readOnly
                          />
                          <div>
                            <p className="text-xs font-bold text-sky-800">Alianza Sistecrédito</p>
                            <p className="text-[10px] text-slate-400 mt-0.5">Financia tus compras quincenalmente sin filas y al instante.</p>
                          </div>
                        </div>

                      </div>
                    </div>
                  </div>

                  {/* Summary row */}
                  <div className="mt-6 bg-slate-50 p-4 rounded-2xl border border-slate-100 text-xs text-slate-650 space-y-1.5">
                    <div className="flex justify-between">
                      <span>Valor de productos:</span>
                      <span>${cartSubtotal.toLocaleString('es-CO')} COP</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Gastos de Transporte:</span>
                      <span>{shippingCost === 0 ? '¡Gratis!' : `$${shippingCost.toLocaleString('es-CO')} COP`}</span>
                    </div>
                    <div className="border-t border-slate-200 pt-2 flex justify-between font-extrabold text-sm text-slate-900">
                      <span>Monto del Pedido:</span>
                      <span className="text-sky-600">${(cartSubtotal + shippingCost).toLocaleString('es-CO')} COP</span>
                    </div>
                  </div>

                  {/* Action buttons */}
                  <button
                    type="submit"
                    className="w-full mt-6 rounded-full bg-sky-500 hover:bg-sky-600 text-white font-bold py-3 text-xs transition shadow-sm cursor-pointer"
                  >
                    Confirmar Mi Compra (${(cartSubtotal + shippingCost).toLocaleString('es-CO')} COP)
                  </button>
                </form>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

    </div>
  );
}
