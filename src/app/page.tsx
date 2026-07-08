"use client";

import React, { useState, useEffect } from "react";
import { 
  ShoppingBag, 
  Layers, 
  Calendar as CalendarIcon, 
  TrendingUp, 
  ShieldCheck, 
  Sparkles, 
  User, 
  Wrench, 
  Plus, 
  Check, 
  Search, 
  Filter, 
  X,
  QrCode,
  Tag,
  AlertTriangle,
  Monitor,
  Printer,
  Trash2,
  Barcode,
  Globe
} from "lucide-react";
import { format, addDays } from "date-fns";
import Link from "next/link";
import BookingCalendar from "@/components/BookingCalendar";
import ReceiptTemplate, { ReceiptData, ReceiptItem } from "@/components/ReceiptTemplate";

// Core Mock Data Interfaces
interface Product {
  id: string;
  name: string;
  description: string;
  brand: string;
  category: string;
  baseSalePrice: number | null; // Stored in USD base
  baseRentalPrice: number | null; // Stored in USD base
  securityDeposit: number; // Stored in USD base
  images: string[];
  status: "active" | "draft" | "archived";
  rating: number;
}

interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
  conditionRating: string;
}

interface InventoryItem {
  id: string;
  variantId: string;
  productName: string;
  sku: string;
  size: string;
  color: string;
  barcode: string;
  status: "available" | "rented" | "cleaning" | "maintenance" | "sold" | "retired";
  purchaseCost: number;
  notes: string;
}

interface Booking {
  id: string;
  renterName: string;
  renterEmail: string;
  itemName: string;
  barcode: string;
  startDate: Date;
  endDate: Date;
  actualReturnDate: Date | null;
  status: "reserved" | "picked_up" | "returned" | "late" | "cancelled" | "damaged";
  totalCharged: number; // Stored in USD
}

// Initial Mock Datasets
const mockProducts: Product[] = [
  {
    id: "prod-1",
    name: "بدلة توكسيدو مخملية سوداء",
    description: "بدلة توكسيدو مخملية إيطالية فاخرة ذات مقاس ضيق. ياقات من الحرير الخالص مع بنطال متناسق. مثالية لحفلات الزفاف والمناسبات الرسمية.",
    brand: "كافالي وشركاه",
    category: "ملابس رسمية",
    baseSalePrice: 850.00,
    baseRentalPrice: 85.00,
    securityDeposit: 250.00,
    images: ["https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=600"],
    status: "active",
    rating: 4.9
  },
  {
    id: "prod-2",
    name: "فستان سهرة حريري أخضر زمردي",
    description: "فستان سهرة طويل من الحرير التوت العضوي المنسدل. يتميز بياقة درابيه أنيقة وفتحة ساق جانبية جذابة.",
    brand: "تصاميم أوريليا",
    category: "فساتين سهرة",
    baseSalePrice: 1200.00,
    baseRentalPrice: 120.00,
    securityDeposit: 400.00,
    images: ["https://images.unsplash.com/photo-1539008885128-403ba372565c?auto=format&fit=crop&q=80&w=600"],
    status: "active",
    rating: 4.8
  },
  {
    id: "prod-3",
    name: "معطف خندق كشمير كلاسيكي",
    description: "معطف خندق بصفين من الأزرار مصنوع 100% من الكشمير المغولي الفاخر. مبطن بالساتان الناعم وأزرار من القرن الطبيعي.",
    brand: "لورو كوتور",
    category: "ملابس خارجية",
    baseSalePrice: 650.00,
    baseRentalPrice: null,
    securityDeposit: 0,
    images: ["https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&q=80&w=600"],
    status: "active",
    rating: 4.7
  },
  {
    id: "prod-4",
    name: "فستان زفاف دانتيل بوهيمي",
    description: "فستان زفاف دانتيل قطني ناعم بظهر مفتوح، ذيل طويل منسدل وتفاصيل ورود مطرزة يدوياً فائقة الدقة.",
    brand: "وايلد فلاور للعرائس",
    category: "فساتين زفاف",
    baseSalePrice: null,
    baseRentalPrice: 280.00,
    securityDeposit: 600.00,
    images: ["https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&q=80&w=600"],
    status: "active",
    rating: 5.0
  },
  {
    id: "prod-5",
    name: "فستان كوكتيل ساتان قرمزي",
    description: "فستان كوكتيل أحمر قرمزي ناعم. مقاس متناسق يبرز الخصر وتصميم مكشوف الكتفين عصري وجذاب.",
    brand: "أتيليه في",
    category: "فساتين سهرة",
    baseSalePrice: 420.00,
    baseRentalPrice: 48.00,
    securityDeposit: 150.00,
    images: ["https://images.unsplash.com/photo-1595777457583-95e059d581b8?auto=format&fit=crop&q=80&w=600"],
    status: "active",
    rating: 4.6
  }
];

const mockVariants: ProductVariant[] = [
  { id: "var-1", productId: "prod-1", sku: "TUX-BLK-M", size: "M", color: "أسود", conditionRating: "ممتازة" },
  { id: "var-2", productId: "prod-1", sku: "TUX-BLK-L", size: "L", color: "أسود", conditionRating: "جديد" },
  { id: "var-3", productId: "prod-2", sku: "DRS-EMR-S", size: "S", color: "أخضر زمردي", conditionRating: "ممتازة" },
  { id: "var-4", productId: "prod-2", sku: "DRS-EMR-M", size: "M", color: "أخضر زمردي", conditionRating: "جيدة جداً" },
  { id: "var-5", productId: "prod-3", sku: "COA-BEG-M", size: "M", color: "بيج", conditionRating: "جديد" },
  { id: "var-6", productId: "prod-4", sku: "WED-WHT-S", size: "S", color: "أوف وايت", conditionRating: "ممتازة" }
];

const initialInventory: InventoryItem[] = [
  { id: "item-1", variantId: "var-1", productName: "بدلة توكسيدو مخملية سوداء", sku: "TUX-BLK-M", size: "M", color: "أسود", barcode: "JUM-78401", status: "available", purchaseCost: 350.00, notes: "تم التنظيف الجاف. متاحة للمسح الضوئي." },
  { id: "item-2", variantId: "var-2", productName: "بدلة توكسيدو مخملية سوداء", sku: "TUX-BLK-L", size: "L", color: "أسود", barcode: "JUM-78402", status: "rented", purchaseCost: 350.00, notes: "مؤجرة حالياً. الإرجاع الأسبوع المقبل." },
  { id: "item-3", variantId: "var-3", productName: "فستان سهرة حريري أخضر زمردي", sku: "DRS-EMR-S", size: "S", color: "أخضر زمردي", barcode: "JUM-90210", status: "cleaning", purchaseCost: 480.00, notes: "خاضع للتنظيف الجاف الكيميائي." },
  { id: "item-4", variantId: "var-4", productName: "فستان سهرة حريري أخضر زمردي", sku: "DRS-EMR-M", size: "M", color: "أخضر زمردي", barcode: "JUM-90211", status: "available", purchaseCost: 480.00, notes: "حالة ممتازة." },
  { id: "item-5", variantId: "var-6", productName: "فستان زفاف دانتيل بوهيمي", sku: "WED-WHT-S", size: "S", color: "أوف وايت", barcode: "JUM-33201", status: "maintenance", purchaseCost: 550.00, notes: "خياطة تفاصيل دانتيل مقطوعة عند الحاشية." }
];

const initialBookings: Booking[] = [
  {
    id: "bk-1",
    renterName: "صوفيا مارتينيز",
    renterEmail: "sophia@example.com",
    itemName: "بدلة توكسيدو مخملية سوداء (L)",
    barcode: "JUM-78402",
    startDate: new Date(2026, 6, 12),
    endDate: new Date(2026, 6, 15),
    actualReturnDate: null,
    status: "picked_up",
    totalCharged: 335.00
  },
  {
    id: "bk-2",
    renterName: "ديفيد ستيرلينغ",
    renterEmail: "david@sterling.com",
    itemName: "فستان سهرة حريري أخضر زمردي (S)",
    barcode: "JUM-90210",
    startDate: new Date(2026, 6, 1),
    endDate: new Date(2026, 6, 4),
    actualReturnDate: new Date(2026, 6, 4),
    status: "returned",
    totalCharged: 520.00
  }
];

interface CartItem {
  id: string;
  inventoryItemId?: string;
  product: Product;
  variant: ProductVariant;
  barcode: string;
  type: "sale" | "rental";
  price: number; // Stored in USD base
  deposit: number; // Stored in USD base
  durationDays: number;
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<"pos" | "storefront" | "admin">("pos");

  // Core Data States
  const [inventory, setInventory] = useState<InventoryItem[]>(initialInventory);
  const [bookings, setBookings] = useState<Booking[]>(initialBookings);

  // Exchange and Currency settings (Iraq Customization)
  const [currencyMode, setCurrencyMode] = useState<"IQD" | "USD" | "Dual">("IQD");
  const usdRate = 1500; // Configurable exchange rate (1 USD = 1500 IQD)

  // Storefront Filtering States
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [selectedType, setSelectedType] = useState<"all" | "sale" | "rental">("all");
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);

  // Admin Stock Management Filtering States
  const [adminStatusFilter, setAdminStatusFilter] = useState<string>("all");
  const [adminSearchQuery, setAdminSearchQuery] = useState("");
  const [adminSizeFilter, setAdminSizeFilter] = useState("all");
  const [adminColorFilter, setAdminColorFilter] = useState("all");

  // POS Cart & Checkout States
  const [posCart, setPosCart] = useState<CartItem[]>([]);
  const [posCustomerName, setPosCustomerName] = useState("زبون نقدي");
  const [posCustomerPhone, setPosCustomerPhone] = useState("");
  const posPaymentMethod = "Cash";
  const [posManualInput, setPosManualInput] = useState("");
  
  // Notification Toast for Scans
  const [scanAlert, setScanAlert] = useState<{ message: string; type: "success" | "error" | "info" } | null>(null);

  // Touch Screen Mode Toggle
  const [isTouchMode, setIsTouchMode] = useState(false);
  const [touchSelectedProduct, setTouchSelectedProduct] = useState<Product | null>(null);

  // Print Receipt Modal States
  const [printedReceipt, setPrintedReceipt] = useState<ReceiptData | null>(null);
  const [receiptWidth, setReceiptWidth] = useState<"80mm" | "58mm">("80mm");

  // Admin Panel Setup States
  const [newBarcode, setNewBarcode] = useState("");
  const [newVariantId, setNewVariantId] = useState(mockVariants[0].id);
  const [newPurchaseCost, setNewPurchaseCost] = useState("");
  const [newNotes, setNewNotes] = useState("");

  // Product categories list
  const categories = ["الكل", ...Array.from(new Set(mockProducts.map((p) => p.category)))];

  // Helper pricing formatter (IQD/USD/Dual)
  const formatMoney = (usdAmount: number | null) => {
    if (usdAmount === null) return "-";
    const iqdAmount = usdAmount * usdRate;
    
    const formattedIqd = `${iqdAmount.toLocaleString("en-US")} د.ع`;
    const formattedUsd = `$${usdAmount.toLocaleString("en-US")}`;

    if (currencyMode === "IQD") {
      return formattedIqd;
    }
    if (currencyMode === "USD") {
      return formattedUsd;
    }
    return `${formattedIqd} (${formattedUsd})`;
  };

  const playScanBeep = () => {
    if (typeof window !== "undefined") {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(1200, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.08);
      } catch (e) {
        console.log("Audio contexts blocked");
      }
    }
  };

  // Keyboard Barcode Scanner Listener
  useEffect(() => {
    let lastKeyTime = Date.now();
    let barcodeBuffer = "";

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      const isInput = activeEl?.tagName === "INPUT" || activeEl?.tagName === "TEXTAREA";
      
      if (isInput && activeEl?.id !== "barcode-pos-entry") {
        return;
      }

      const currentTime = Date.now();
      
      if (currentTime - lastKeyTime < 35) {
        if (e.key !== "Enter") {
          barcodeBuffer += e.key;
        }
      } else {
        barcodeBuffer = e.key !== "Enter" ? e.key : "";
      }
      
      lastKeyTime = currentTime;

      if (e.key === "Enter" && barcodeBuffer.length > 2) {
        handleBarcodeScanned(barcodeBuffer);
        barcodeBuffer = "";
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [inventory, posCart]);

  // Handle scanned barcodes
  const handleBarcodeScanned = (code: string) => {
    const cleanCode = code.trim().toUpperCase();
    
    const physicalItem = inventory.find(
      (item) => item.barcode.toUpperCase() === cleanCode
    );

    if (physicalItem) {
      if (physicalItem.status !== "available") {
        playScanBeep();
        showToast(`القطعة ذات الباركود [${cleanCode}] ليست متاحة حالياً. الحالة: [${physicalItem.status}]`, "error");
        return;
      }

      const alreadyInCart = posCart.some(c => c.barcode === cleanCode);
      if (alreadyInCart) {
        showToast(`القطعة ذات الباركود [${cleanCode}] موجودة بالفعل في السلة.`, "info");
        return;
      }

      const variant = mockVariants.find((v) => v.id === physicalItem.variantId);
      const product = mockProducts.find((p) => p.id === variant?.productId);

      if (variant && product) {
        playScanBeep();
        
        const isRental = product.baseRentalPrice !== null;
        
        const newCartItem: CartItem = {
          id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          inventoryItemId: physicalItem.id,
          product,
          variant,
          barcode: physicalItem.barcode,
          type: isRental ? "rental" : "sale",
          price: isRental ? (product.baseRentalPrice || 0) : (product.baseSalePrice || 0),
          deposit: isRental ? product.securityDeposit : 0,
          durationDays: 3
        };

        setPosCart([...posCart, newCartItem]);
        showToast(`تمت الإضافة: ${product.name} (مقاس ${variant.size}) إلى السلة!`, "success");
      }
      return;
    }

    const variantBySku = mockVariants.find(v => v.sku.toUpperCase() === cleanCode);
    if (variantBySku) {
      const product = mockProducts.find(p => p.id === variantBySku.productId);
      if (product) {
        if (product.baseSalePrice === null) {
          showToast(`الرمز ${cleanCode} مخصص للإيجار فقط ويجب تتبعه برمز باركود فيزيائي.`, "error");
          return;
        }

        playScanBeep();
        
        const newCartItem: CartItem = {
          id: `cart-${Date.now()}`,
          product,
          variant: variantBySku,
          barcode: variantBySku.sku,
          type: "sale",
          price: product.baseSalePrice,
          deposit: 0,
          durationDays: 0
        };

        setPosCart([...posCart, newCartItem]);
        showToast(`تمت إضافة رمز SKU: ${product.name}!`, "success");
      }
      return;
    }

    showToast(`الرمز الممسوح [${cleanCode}] غير مسجل بالمخزون أو الكتالوج.`, "error");
  };

  const showToast = (message: string, type: "success" | "error" | "info" = "info") => {
    setScanAlert({ message, type });
    setTimeout(() => {
      setScanAlert(null);
    }, 4000);
  };

  const handleManualCodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!posManualInput) return;
    handleBarcodeScanned(posManualInput);
    setPosManualInput("");
  };

  const removeCartItem = (cartRowId: string) => {
    setPosCart(posCart.filter(item => item.id !== cartRowId));
  };

  const toggleCartItemType = (cartRowId: string) => {
    setPosCart(posCart.map(item => {
      if (item.id === cartRowId) {
        const isRent = item.type === "rental";
        const newType = isRent ? "sale" : "rental";
        
        if (newType === "sale" && item.product.baseSalePrice === null) {
          showToast("هذا المنتج متوفر للإيجار فقط.", "error");
          return item;
        }
        if (newType === "rental" && item.product.baseRentalPrice === null) {
          showToast("هذا المنتج متوفر للبيع فقط.", "error");
          return item;
        }

        return {
          ...item,
          type: newType,
          price: newType === "rental" ? (item.product.baseRentalPrice || 0) : (item.product.baseSalePrice || 0),
          deposit: newType === "rental" ? item.product.securityDeposit : 0,
          durationDays: newType === "rental" ? 3 : 0
        };
      }
      return item;
    }));
  };

  const updateCartRentalDays = (cartRowId: string, days: number) => {
    setPosCart(posCart.map(item => {
      if (item.id === cartRowId && item.type === "rental") {
        return {
          ...item,
          durationDays: Math.max(1, days)
        };
      }
      return item;
    }));
  };

  // Pricing calculations (Iraq Custom: No Tax)
  const posSubtotal = posCart.reduce((sum, item) => sum + (item.price * item.durationDays || item.price), 0);
  const posTax = 0; // Iraq: 0% Tax
  const posTotalDeposit = posCart.reduce((sum, item) => sum + item.deposit, 0);
  const posTotalDue = posSubtotal + posTotalDeposit;

  // POS Checkout trigger
  const handlePOSCheckout = () => {
    if (posCart.length === 0) return;

    const invoiceId = "INV-" + Math.floor(100000 + Math.random() * 900000);
    const date = new Date();

    const receiptItems: ReceiptItem[] = posCart.map(item => ({
      name: `${item.product.name} (${item.variant.size})`,
      type: item.type,
      quantity: 1,
      price: item.price * usdRate, // Store in IQD on receipt
      deposit: item.deposit * usdRate, // Store in IQD on receipt
      durationDays: item.type === "rental" ? item.durationDays : undefined,
      endDate: item.type === "rental" ? addDays(date, item.durationDays) : undefined
    }));

    const newBookingsToInsert: Booking[] = [];
    const updatedInventoryList = [...inventory];

    posCart.forEach(cartItem => {
      if (cartItem.type === "rental" && cartItem.inventoryItemId) {
        const newBooking: Booking = {
          id: `bk-${Date.now()}-${Math.floor(Math.random()*1000)}`,
          renterName: posCustomerName,
          renterEmail: "guest@juman-store.iq",
          itemName: `${cartItem.product.name} (${cartItem.variant.size})`,
          barcode: cartItem.barcode,
          startDate: date,
          endDate: addDays(date, cartItem.durationDays),
          actualReturnDate: null,
          status: "picked_up",
          totalCharged: cartItem.price * cartItem.durationDays + cartItem.deposit
        };
        newBookingsToInsert.push(newBooking);

        const idx = updatedInventoryList.findIndex(item => item.id === cartItem.inventoryItemId);
        if (idx !== -1) {
          updatedInventoryList[idx].status = "rented";
        }
      } else if (cartItem.type === "sale" && cartItem.inventoryItemId) {
        const idx = updatedInventoryList.findIndex(item => item.id === cartItem.inventoryItemId);
        if (idx !== -1) {
          updatedInventoryList[idx].status = "sold";
        }
      }
    });

    setBookings([...newBookingsToInsert, ...bookings]);
    setInventory(updatedInventoryList);

    const receiptData: ReceiptData = {
      invoiceId,
      date,
      cashierName: "كاشير محطة POS 1",
      customerName: posCustomerName,
      customerPhone: posCustomerPhone || undefined,
      items: receiptItems,
      subtotal: posSubtotal * usdRate, // Store in IQD
      tax: 0,
      totalDeposit: posTotalDeposit * usdRate, // Store in IQD
      total: posTotalDue * usdRate, // Store in IQD
      paymentMethod: posPaymentMethod,
      currencyMode: currencyMode,
      usdRate: usdRate
    };

    setPrintedReceipt(receiptData);
    setPosCart([]);
    setPosCustomerName("زبون نقدي");
    setPosCustomerPhone("");
  };

  const handlePrintCommand = () => {
    if (typeof window !== "undefined") {
      window.print();
    }
  };

  const handleAddInventoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBarcode || !newVariantId) return;

    const matchedVariant = mockVariants.find(v => v.id === newVariantId);
    const matchedProduct = mockProducts.find(p => p.id === matchedVariant?.productId);

    const newItem: InventoryItem = {
      id: "item-" + (inventory.length + 1),
      variantId: newVariantId,
      productName: matchedProduct?.name || "قطعة ملابس",
      sku: matchedVariant?.sku || "SKU-TEMP",
      size: matchedVariant?.size || "M",
      color: matchedVariant?.color || "N/A",
      barcode: newBarcode,
      status: "available",
      purchaseCost: parseFloat(newPurchaseCost) || 0.00,
      notes: newNotes
    };

    setInventory([...inventory, newItem]);
    setNewBarcode("");
    setNewNotes("");
    setNewPurchaseCost("");
    showToast(`تمت إضافة الباركود: ${newBarcode} للمخازن.`, "success");
  };

  const handleStatusChange = (itemId: string, newStatus: InventoryItem["status"]) => {
    setInventory(inventory.map(item => 
      item.id === itemId ? { ...item, status: newStatus } : item
    ));
  };

  const filteredProducts = mockProducts.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          product.brand.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = selectedCategory === "All" || selectedCategory === "الكل" || product.category === selectedCategory;
    const matchesType = selectedType === "all" ||
      (selectedType === "sale" && product.baseSalePrice !== null) ||
      (selectedType === "rental" && product.baseRentalPrice !== null);
    
    return matchesSearch && matchesCategory && matchesType;
  });

  const filteredInventory = inventory.filter((item) => {
    const matchesStatus = adminStatusFilter === "all" || item.status === adminStatusFilter;
    const matchesSearch = adminSearchQuery === "" || 
      item.barcode.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
      item.productName.toLowerCase().includes(adminSearchQuery.toLowerCase()) ||
      item.sku.toLowerCase().includes(adminSearchQuery.toLowerCase());
    const matchesSize = adminSizeFilter === "all" || item.size === adminSizeFilter;
    const matchesColor = adminColorFilter === "all" || item.color === adminColorFilter;
    
    return matchesStatus && matchesSearch && matchesSize && matchesColor;
  });

  return (
    <div className="flex-1 bg-background text-foreground flex flex-col font-sans select-none" style={{ direction: "rtl" }}>
      
      {/* Toast Alert Scan Barcode */}
      {scanAlert && (
        <div className="fixed top-4 right-4 z-50 animate-fade-in no-print">
          <div className={`p-4 rounded-lg shadow-lg border flex items-center gap-3 max-w-sm ${
            scanAlert.type === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-500" :
            scanAlert.type === "error" ? "bg-destructive/10 border-destructive/30 text-destructive dark:text-destructive" :
            "bg-muted border-border text-foreground"
          }`}>
            <Barcode className="h-5 w-5 animate-pulse" />
            <div className="text-xs font-semibold">{scanAlert.message}</div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img 
              src="/logo-gold.png" 
              alt="جُمان للأزياء" 
              className="h-10 w-auto object-contain" 
            />
            <div className="hidden sm:block">
              <span className="text-[9px] block font-semibold text-primary tracking-widest uppercase mt-0.5">شاشة البيع والخدمات</span>
            </div>
          </div>

          {/* Center Navigation Tabs */}
          <div className="flex p-1 bg-muted rounded-full border border-border">
            <button
              onClick={() => setActiveTab("pos")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "pos" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span>شاشة البيع POS</span>
            </button>
            <button
              onClick={() => setActiveTab("storefront")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "storefront" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>الكتالوج</span>
            </button>
            <button
              onClick={() => setActiveTab("admin")}
              className={`px-4 py-1.5 text-xs font-semibold rounded-full transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === "admin" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              <span>إدارة المخزون</span>
            </button>
          </div>

          {/* Right Header: Controls */}
          <div className="flex items-center gap-3">
            {activeTab === "pos" && (
              <button
                onClick={() => setIsTouchMode(!isTouchMode)}
                className={`py-1.5 px-3 rounded text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer select-none ${
                  isTouchMode 
                    ? "bg-primary text-primary-foreground shadow" 
                    : "bg-muted text-muted-foreground hover:text-foreground border border-border"
                }`}
              >
                {isTouchMode ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5 animate-pulse text-primary-foreground" />
                    <span>وضع اللمس (نشط)</span>
                  </>
                ) : (
                  <>
                    <Barcode className="h-3.5 w-3.5" />
                    <span>وضع الباركود واللوحة</span>
                  </>
                )}
              </button>
            )}

            <div className="flex items-center gap-2">
              <Globe className="h-4 w-4 text-muted-foreground" />
              <select
                value={currencyMode}
                onChange={(e) => setCurrencyMode(e.target.value as any)}
                className="bg-muted text-xs border border-border rounded px-2.5 py-1.5 text-foreground font-bold outline-none cursor-pointer"
              >
                <option value="IQD">IQD (د.ع)</option>
                <option value="USD">USD ($)</option>
                <option value="Dual">العملتين معاً (د.ع / $)</option>
              </select>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 no-print">
        
        {/* ========================================================
            TAB 1: POS REGISTER TERMINAL
            ======================================================== */}
        {activeTab === "pos" && (
          isTouchMode ? (
            /* Touch Screen Layout: Left (40% width) is Cart & Checkout, Right (60% width) is Quick Tap Catalog Grid */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 animate-fade-in no-print">
              
              {/* Left Side: Touch Cart & Checkout (lg:col-span-5) */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-6 h-[calc(100vh-12rem)] min-h-[500px]">
                {/* Touch Cart Container */}
                <div className="bg-card rounded-lg border border-border shadow-sm p-4 flex-1 flex flex-col overflow-hidden">
                  <h3 className="font-extrabold text-sm border-b border-border pb-3 mb-3 flex items-center justify-between text-foreground">
                    <span className="flex items-center gap-1.5">
                      <ShoppingBag className="h-4.5 w-4.5 text-primary animate-pulse" />
                      <span>سلة المبيعات النشطة</span>
                    </span>
                    <span className="text-[10px] font-bold bg-primary/10 text-primary px-2.5 py-0.5 rounded-full">
                      {posCart.length} قطع
                    </span>
                  </h3>

                  {/* Cart scroll area */}
                  <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
                    {posCart.length === 0 ? (
                      <div className="py-20 text-center text-muted-foreground/50 text-xs font-semibold">
                        انقر على أي منتج من الجانب الأيمن لإضافته إلى السلة.
                      </div>
                    ) : (
                      posCart.map((item) => (
                        <div key={item.id} className="p-3.5 bg-muted/20 border border-border rounded-lg flex items-center justify-between gap-3 animate-fade-in">
                          {/* Left: Info */}
                          <div className="flex-1 min-w-0">
                            <h4 className="font-bold text-xs text-foreground truncate">{item.product.name}</h4>
                            <div className="flex items-center gap-2 mt-1.5 text-[10px] text-muted-foreground">
                              <span className="font-mono bg-primary/10 text-primary px-1.5 py-0.5 rounded border border-primary/20 font-bold">
                                {item.barcode}
                              </span>
                              <span>مقاس: {item.variant.size}</span>
                              <span className="text-primary font-bold">| {item.type === "rental" ? "إيجار" : "بيع"}</span>
                            </div>
                          </div>

                          {/* Right: Quantity increment / decrement and Pricing */}
                          <div className="flex items-center gap-3 shrink-0">
                            {/* Days adjustment for rental (Touch style) */}
                            {item.type === "rental" && (
                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => updateCartRentalDays(item.id, Math.max(1, item.durationDays - 1))}
                                  className="w-9 h-9 rounded-full bg-muted border border-border text-xs font-black flex items-center justify-center hover:bg-primary/10 hover:text-primary active:scale-95 cursor-pointer text-foreground"
                                >
                                  -
                                </button>
                                <span className="w-8 text-center text-xs font-mono font-black text-foreground">
                                  {item.durationDays} يوم
                                </span>
                                <button
                                  onClick={() => updateCartRentalDays(item.id, item.durationDays + 1)}
                                  className="w-9 h-9 rounded-full bg-muted border border-border text-xs font-black flex items-center justify-center hover:bg-primary/10 hover:text-primary active:scale-95 cursor-pointer text-foreground"
                                >
                                  +
                                </button>
                              </div>
                            )}

                            {/* Price */}
                            <span className="text-xs font-mono font-bold text-foreground w-20 text-left">
                              {formatMoney(item.price * (item.type === "rental" ? item.durationDays : 1))}
                            </span>

                            {/* Delete */}
                            <button
                              onClick={() => removeCartItem(item.id)}
                              className="p-2.5 bg-destructive/10 text-destructive rounded-lg hover:bg-destructive hover:text-destructive-foreground transition-all cursor-pointer"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Touch Quick Checkout Card */}
                <div className="bg-card p-4 rounded-lg border border-border shadow-sm space-y-4 shrink-0">
                  {/* Customer input fields */}
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">اسم العميل</label>
                      <input
                        type="text"
                        value={posCustomerName}
                        onChange={(e) => setPosCustomerName(e.target.value)}
                        className="w-full bg-muted border border-border rounded-md py-2 px-3 text-xs focus:outline-none text-foreground font-semibold"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">رقم الهاتف</label>
                      <input
                        type="text"
                        placeholder="0770..."
                        value={posCustomerPhone}
                        onChange={(e) => setPosCustomerPhone(e.target.value)}
                        className="w-full bg-muted border border-border rounded-md py-2 px-3 text-xs focus:outline-none text-foreground font-mono text-right"
                      />
                    </div>
                  </div>

                  {/* Pricing and totals */}
                  <div className="flex justify-between items-center text-xs border-t border-border pt-3">
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase">المجموع الفرعي</span>
                      <span className="font-bold font-mono text-foreground">{formatMoney(posSubtotal)}</span>
                    </div>
                    {posTotalDeposit > 0 && (
                      <div>
                        <span className="text-primary block text-[10px] uppercase">تأمين الإيجار</span>
                        <span className="font-bold font-mono text-primary">+{formatMoney(posTotalDeposit)}</span>
                      </div>
                    )}
                    <div className="text-left">
                      <span className="text-muted-foreground block text-[10px] uppercase text-right">المجموع النهائي</span>
                      <span className="text-base font-black text-primary font-mono block text-right">{formatMoney(posTotalDue)}</span>
                    </div>
                  </div>

                  {/* Checkout Action Button */}
                  <button
                    disabled={posCart.length === 0}
                    onClick={handlePOSCheckout}
                    className="w-full py-3 bg-primary text-primary-foreground font-extrabold rounded-md shadow hover:bg-primary/95 transition-all disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 text-sm"
                  >
                    <Check className="h-4.5 w-4.5" />
                    <span>تأكيد الدفع وطباعة الفاتورة</span>
                  </button>
                </div>
              </div>

              {/* Right Side: Quick Tap Product Grid (lg:col-span-7) */}
              <div className="lg:col-span-7 bg-card p-5 rounded-lg border border-border shadow-sm flex flex-col justify-between h-[calc(100vh-12rem)] min-h-[500px] overflow-hidden">
                <div className="flex-1 flex flex-col overflow-hidden">
                  <h3 className="font-extrabold text-sm border-b border-border pb-3 mb-4 flex items-center justify-between text-foreground">
                    <span>كتالوج اللمس السريع</span>
                    <span className="text-[10px] text-muted-foreground font-medium">اضغط على الموديل لاختيار المقاس واللون مباشرة</span>
                  </h3>

                  {/* Products tap list */}
                  <div className="flex-1 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-4 pr-1 pb-4">
                    {mockProducts.map((prod) => (
                      <button
                        key={prod.id}
                        onClick={() => setTouchSelectedProduct(prod)}
                        className="p-3 bg-muted/20 hover:bg-muted/40 border border-border rounded-lg flex flex-col text-right cursor-pointer group transition-all duration-300 relative overflow-hidden"
                      >
                        <img
                          src={prod.images[0]}
                          alt={prod.name}
                          className="w-full aspect-[4/5] object-cover rounded bg-muted mb-2.5"
                        />
                        <span className="text-[9px] font-bold text-muted-foreground uppercase">{prod.brand}</span>
                        <h4 className="font-extrabold text-xs text-foreground line-clamp-1 mt-0.5 group-hover:text-primary transition-colors">
                          {prod.name}
                        </h4>
                        <span className="text-[10px] font-black text-primary font-mono block mt-1">
                          {formatMoney(prod.baseRentalPrice || prod.baseSalePrice)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Touch Variants Selection Overlay Panel */}
                {touchSelectedProduct && (
                  <div className="mt-4 p-4 bg-muted/50 border border-border rounded-lg animate-fade-in space-y-3.5 no-print shrink-0">
                    <div className="flex justify-between items-center border-b border-border/40 pb-2">
                      <div>
                        <span className="text-[9px] font-bold text-muted-foreground">تحديد الصنف المختار</span>
                        <h4 className="font-extrabold text-xs text-foreground">{touchSelectedProduct.name}</h4>
                      </div>
                      <button
                        onClick={() => setTouchSelectedProduct(null)}
                        className="p-1 rounded-full hover:bg-muted text-muted-foreground cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase block text-right">المقاسات والألوان المتاحة بالمخزن</label>
                      <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto">
                        {inventory
                          .filter(item => {
                            const variant = mockVariants.find(v => v.id === item.variantId);
                            return variant?.productId === touchSelectedProduct.id && item.status === "available";
                          })
                          .map(item => {
                            return (
                              <button
                                key={item.id}
                                onClick={() => {
                                  handleBarcodeScanned(item.barcode);
                                  setTouchSelectedProduct(null);
                                }}
                                className="py-2.5 px-3.5 bg-card border border-border rounded-md hover:border-primary text-[11px] font-black flex items-center gap-2 cursor-pointer transition-all active:scale-95 text-foreground shadow-sm"
                              >
                                <span className="text-primary font-mono">{item.barcode}</span>
                                <span>|</span>
                                <span>مقاس: {item.size}</span>
                                <span>|</span>
                                <span>اللون: {item.color}</span>
                              </button>
                            );
                          })}
                        
                        {inventory.filter(item => {
                          const variant = mockVariants.find(v => v.id === item.variantId);
                          return variant?.productId === touchSelectedProduct.id && item.status === "available";
                        }).length === 0 && (
                          <div className="text-xs text-muted-foreground italic py-1">
                            لا توجد قطع فيزيائية متاحة حالياً في المخزن لهذا الموديل.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

            </div>
          ) : (
            /* Keyboard, Mouse, and Barcode Gun Mode */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in no-print">
              
              {/* Left Column: Cart, Scanner Inputs */}
              <div className="lg:col-span-8 space-y-6">
                
                {/* Scan controller */}
                <div className="bg-card p-5 rounded-lg border border-border shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-primary/10 text-primary rounded-md">
                      <Barcode className="h-6 w-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-base text-foreground">قارئ الباركود النشط</h3>
                      <p className="text-xs text-muted-foreground">امسح رمز قطعة الملابس أو اكتب الكود يدوياً. المستمع التلقائي مفعل.</p>
                    </div>
                  </div>

                  <form onSubmit={handleManualCodeSubmit} className="flex gap-2 shrink-0">
                    <input
                      id="barcode-pos-entry"
                      type="text"
                      placeholder="أدخل رمز الباركود (مثال: JUM-78401)"
                      value={posManualInput}
                      onChange={(e) => setPosManualInput(e.target.value)}
                      className="bg-muted border border-border rounded-md py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-primary w-52 text-foreground font-mono text-left"
                      style={{ direction: "ltr" }}
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-secondary text-secondary-foreground text-xs font-semibold rounded-md shadow hover:bg-secondary/95 transition-colors cursor-pointer"
                    >
                      بحث
                    </button>
                  </form>
                </div>

                {/* Cart List */}
                <div className="bg-card rounded-lg border border-border shadow-sm p-6 space-y-4">
                  <div className="flex items-center justify-between border-b border-border pb-3">
                    <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                      <ShoppingBag className="h-4.5 w-4.5 text-primary" />
                      <span>سلة المبيعات والتأجير POS</span>
                    </h3>
                    <span className="text-[10px] uppercase font-bold text-muted-foreground bg-muted px-2.5 py-1 rounded-full">
                      {posCart.length} قطع محملة
                    </span>
                  </div>

                  {posCart.length === 0 ? (
                    <div className="py-20 text-center space-y-3">
                      <QrCode className="h-14 w-14 text-muted-foreground/35 mx-auto animate-pulse" />
                      <h3 className="font-bold text-base text-muted-foreground/90">السلة فارغة</h3>
                      <p className="text-xs text-muted-foreground/60 max-w-xs mx-auto">
                        امسح كود التعليقة (مثل <span className="font-mono text-primary font-bold">JUM-78401</span>) أو اكتبه لإضافة الملابس.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-border overflow-hidden">
                      {posCart.map((item) => (
                        <div key={item.id} className="py-4 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-fade-in">
                          
                          {/* Title details */}
                          <div className="flex items-start gap-3 flex-1">
                            <span className="text-xs font-mono font-bold text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded h-fit">
                              {item.barcode}
                            </span>
                            <div>
                              <h4 className="font-bold text-sm text-foreground">{item.product.name}</h4>
                              <p className="text-[10px] text-muted-foreground mt-0.5">
                                المقاس: {item.variant.size} | اللون: {item.variant.color} | الحالة: {item.variant.conditionRating}
                              </p>
                            </div>
                          </div>

                          {/* Middle Settings: Sell vs Rent, Days picker */}
                          <div className="flex items-center gap-6">
                            
                            {/* Toggle Service type */}
                            <div className="space-y-1">
                              <span className="text-[9px] font-bold text-muted-foreground uppercase block">النوع</span>
                              <button
                                onClick={() => toggleCartItemType(item.id)}
                                className={`px-3 py-1 border text-[10px] font-bold rounded cursor-pointer transition-all ${
                                  item.type === "rental"
                                    ? "border-primary bg-primary/10 text-primary"
                                    : "border-secondary bg-secondary/15 text-foreground"
                                }`}
                              >
                                {item.type === "rental" ? "إيجار" : "بيع"}
                              </button>
                            </div>

                            {/* Rental Duration Days */}
                            {item.type === "rental" && (
                              <div className="space-y-1">
                                <span className="text-[9px] font-bold text-muted-foreground uppercase block">الأيام</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={30}
                                  value={item.durationDays}
                                  onChange={(e) => updateCartRentalDays(item.id, parseInt(e.target.value) || 1)}
                                  className="w-14 bg-muted border border-border rounded text-center py-1 text-xs text-foreground font-bold focus:outline-none font-mono"
                                />
                              </div>
                            )}

                            {/* Item pricing total */}
                            <div className="space-y-1 text-left min-w-[120px]">
                              <span className="text-[9px] font-bold text-muted-foreground uppercase block text-right">المجموع</span>
                              <span className="text-sm font-extrabold text-foreground font-mono block text-right">
                                {formatMoney(item.price * (item.type === "rental" ? item.durationDays : 1))}
                              </span>
                            </div>

                            {/* Delete Item */}
                            <button
                              onClick={() => removeCartItem(item.id)}
                              className="p-1.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-4.5 w-4.5" />
                            </button>

                          </div>

                        </div>
                      ))}
                    </div>
                  )}
                </div>

              </div>

              {/* Right Column: Checkout Card */}
              <div className="lg:col-span-4 space-y-6">
                
                <div className="bg-card p-6 rounded-lg border border-border shadow-sm space-y-6">
                  <h3 className="font-bold text-base text-foreground border-b border-border pb-3">
                    ملخص فاتورة POS
                  </h3>

                  {/* Cashier / Customer Information */}
                  <div className="space-y-3.5">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground uppercase">اسم العميل</label>
                      <div className="relative">
                        <User className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                        <input
                          type="text"
                          value={posCustomerName}
                          onChange={(e) => setPosCustomerName(e.target.value)}
                          className="w-full bg-muted border border-border rounded-md py-2 pr-9 pl-3 text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-muted-foreground uppercase">رقم هاتف العميل</label>
                      <input
                        type="text"
                        placeholder="مثال: +964 770 123 4567"
                        value={posCustomerPhone}
                        onChange={(e) => setPosCustomerPhone(e.target.value)}
                        className="w-full bg-muted border border-border rounded-md py-2 px-3 text-xs focus:outline-none focus:ring-1 focus:ring-primary text-foreground font-mono text-right"
                      />
                    </div>
                  </div>

                  {/* Pricing values (No tax in Iraq) */}
                  <div className="space-y-2.5 border-t border-border pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">المجموع الفرعي</span>
                      <span className="font-semibold font-mono">{formatMoney(posSubtotal)}</span>
                    </div>

                    {posTotalDeposit > 0 && (
                      <div className="flex justify-between text-xs text-primary font-bold bg-primary/5 p-2 rounded">
                        <span>مبلغ تأمين الإيجار (مسترد)</span>
                        <span className="font-mono">+{formatMoney(posTotalDeposit)}</span>
                      </div>
                    )}

                    <div className="flex justify-between text-base font-black border-t border-dashed border-border pt-3">
                      <span>الإجمالي المستحق</span>
                      <span className="text-lg text-primary font-mono">{formatMoney(posTotalDue)}</span>
                    </div>
                  </div>

                  <button
                    disabled={posCart.length === 0}
                    onClick={handlePOSCheckout}
                    className="w-full py-3 bg-primary text-primary-foreground font-bold rounded-md shadow hover:bg-primary/95 transition-all disabled:opacity-35 disabled:hover:bg-primary disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2 text-sm"
                  >
                    <Check className="h-4.5 w-4.5" />
                    <span>إصدار الفاتورة وتأكيد الدفع</span>
                  </button>
                </div>

              </div>

            </div>
          )
        )}

        {/* ========================================================
            TAB 2: STORE CATALOGUE CUSTOMER VIEW
            ======================================================== */}
        {activeTab === "storefront" && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            
            {/* Sidebar Filters */}
            <div className="lg:col-span-1 space-y-6">
              <div className="bg-card p-5 rounded-lg border border-border shadow-sm">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2">
                  <Filter className="h-4 w-4 text-primary" />
                  <span>تصفية التشكيلة</span>
                </h3>

                {/* Search */}
                <div className="space-y-2 mb-6">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">البحث</label>
                  <div className="relative">
                    <Search className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="ابحث عن بدلة، فستان..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-muted border border-border rounded-md py-2.5 pr-9 pl-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary text-foreground"
                    />
                  </div>
                </div>

                {/* Availability Type */}
                <div className="space-y-2 mb-6">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block">نوع الخدمة</label>
                  <div className="grid grid-cols-3 gap-1 bg-muted p-1 rounded-md">
                    <button
                      onClick={() => setSelectedType("all")}
                      className={`py-1.5 text-xs font-medium rounded transition-all cursor-pointer ${selectedType === "all" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground"}`}
                    >
                      الكل
                    </button>
                    <button
                      onClick={() => setSelectedType("sale")}
                      className={`py-1.5 text-xs font-medium rounded transition-all cursor-pointer ${selectedType === "sale" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground"}`}
                    >
                      شراء
                    </button>
                    <button
                      onClick={() => setSelectedType("rental")}
                      className={`py-1.5 text-xs font-medium rounded transition-all cursor-pointer ${selectedType === "rental" ? "bg-card text-foreground shadow-sm font-bold" : "text-muted-foreground"}`}
                    >
                      تأجير
                    </button>
                  </div>
                </div>

                {/* Categories */}
                <div className="space-y-2">
                  <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">الفئات</label>
                  <div className="space-y-1.5">
                    {categories.map((category) => (
                      <button
                        key={category}
                        onClick={() => setSelectedCategory(category)}
                        className={`w-full text-right py-2 px-3 rounded-md text-sm transition-all flex items-center justify-between cursor-pointer ${
                          selectedCategory === category 
                            ? "bg-primary/10 text-primary font-semibold" 
                            : "hover:bg-muted text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <span>{category}</span>
                        {selectedCategory === category && <Check className="h-4 w-4" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Info Box */}
              <div className="bg-primary/5 border border-primary/10 p-5 rounded-lg text-xs space-y-2 text-muted-foreground">
                <div className="flex items-center gap-2 text-primary font-bold">
                  <Sparkles className="h-4 w-4" />
                  <span>ضمان الجودة من جُمان</span>
                </div>
                <p>كل قطعة تخضع للفحص والكي الكيميائي الجاف والتجهيز بالبخار قبل تسليمها للعميل.</p>
              </div>
            </div>

            {/* Product Grid */}
            <div className="lg:col-span-3">
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-extrabold text-2xl tracking-tight">الكتالوج الكامل</h2>
                <span className="text-xs text-muted-foreground font-semibold bg-muted px-2.5 py-1 rounded-full border border-border">
                  تم العثور على {filteredProducts.length} قطعة
                </span>
              </div>

              {filteredProducts.length === 0 ? (
                <div className="bg-card border border-border rounded-lg p-16 text-center shadow-sm">
                  <ShoppingBag className="h-12 w-12 text-muted-foreground/30 mx-auto mb-4" />
                  <h3 className="font-bold text-lg mb-1">لا توجد منتجات</h3>
                  <p className="text-muted-foreground text-sm">حاول تغيير خيارات البحث أو التصفية.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      onClick={() => {
                        setSelectedProduct(product);
                        const matched = mockVariants.filter(v => v.productId === product.id);
                        setSelectedVariant(matched[0] || null);
                      }}
                      className="bg-card rounded-lg border border-border hover:border-primary/40 shadow-sm hover:shadow-md transition-all duration-300 overflow-hidden cursor-pointer group flex flex-col justify-between"
                    >
                      <div className="aspect-[4/5] bg-muted relative overflow-hidden">
                        <img
                          src={product.images[0]}
                          alt={product.name}
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                        <div className="absolute top-3 right-3 flex flex-col gap-1 z-10">
                          {product.baseRentalPrice && (
                            <span className="bg-primary text-primary-foreground text-[10px] font-bold uppercase tracking-wider py-1 px-2.5 rounded-full shadow-sm">
                              تأجير
                            </span>
                          )}
                          {product.baseSalePrice && (
                            <span className="bg-secondary text-secondary-foreground text-[10px] font-bold uppercase tracking-wider py-1 px-2.5 rounded-full shadow-sm border border-border/30">
                              بيع
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col justify-between">
                        <div>
                          <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-widest">{product.brand}</span>
                          <h3 className="font-bold text-base text-foreground mt-0.5 line-clamp-1 group-hover:text-primary transition-colors">{product.name}</h3>
                          <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{product.description}</p>
                        </div>

                        <div className="mt-4 pt-4 border-t border-border flex items-baseline justify-between">
                          {product.baseRentalPrice ? (
                            <div>
                              <span className="text-[9px] font-semibold text-muted-foreground uppercase block">سعر الإيجار اليومي</span>
                              <span className="text-base font-extrabold text-primary font-mono">{formatMoney(product.baseRentalPrice)}</span>
                            </div>
                          ) : (
                            <div>
                              <span className="text-[9px] font-semibold text-muted-foreground uppercase block">سعر الشراء للقطعة</span>
                              <span className="text-base font-extrabold text-foreground font-mono">{formatMoney(product.baseSalePrice)}</span>
                            </div>
                          )}
                          
                          <span className="text-xs font-semibold bg-muted px-2 py-0.5 rounded text-foreground">★ {product.rating.toFixed(1)}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ========================================================
            TAB 3: BACK OFFICE & LEDGER
            ======================================================== */}
        {activeTab === "admin" && (
          <div className="space-y-8 animate-fade-in">
            
            {/* Realtime Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {/* Stat Box 1: Total */}
              <button
                onClick={() => setAdminStatusFilter("all")}
                className={`bg-card p-4.5 rounded-lg border shadow-sm flex items-center gap-3 text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  adminStatusFilter === "all" ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="p-2.5 bg-primary/10 text-primary rounded-lg shrink-0">
                  <Layers className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase block">إجمالي القطع</span>
                  <h3 className="font-bold text-base mt-0.5 font-mono text-foreground">{inventory.length} قطع</h3>
                </div>
              </button>

              {/* Stat Box 2: Available */}
              <button
                onClick={() => setAdminStatusFilter("available")}
                className={`bg-card p-4.5 rounded-lg border shadow-sm flex items-center gap-3 text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  adminStatusFilter === "available" ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="p-2.5 bg-emerald-500/10 text-emerald-500 rounded-lg shrink-0">
                  <Check className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase block">المتاحة للخدمة</span>
                  <h3 className="font-bold text-base mt-0.5 font-mono text-foreground">{inventory.filter(i => i.status === "available").length} قطع</h3>
                </div>
              </button>

              {/* Stat Box 3: Rented */}
              <button
                onClick={() => setAdminStatusFilter("rented")}
                className={`bg-card p-4.5 rounded-lg border shadow-sm flex items-center gap-3 text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  adminStatusFilter === "rented" ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="p-2.5 bg-accent/10 text-accent rounded-lg shrink-0">
                  <CalendarIcon className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase block">المؤجرة بالخارج</span>
                  <h3 className="font-bold text-base mt-0.5 font-mono text-foreground">{inventory.filter(i => i.status === "rented").length} قطع</h3>
                </div>
              </button>

              {/* Stat Box 4: Cleaning */}
              <button
                onClick={() => setAdminStatusFilter("cleaning")}
                className={`bg-card p-4.5 rounded-lg border shadow-sm flex items-center gap-3 text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  adminStatusFilter === "cleaning" ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="p-2.5 bg-blue-500/10 text-blue-500 rounded-lg shrink-0">
                  <Wrench className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase block">التنظيف والكي</span>
                  <h3 className="font-bold text-base mt-0.5 font-mono text-foreground">{inventory.filter(i => i.status === "cleaning").length} قطع</h3>
                </div>
              </button>

              {/* Stat Box 5: Maintenance */}
              <button
                onClick={() => setAdminStatusFilter("maintenance")}
                className={`bg-card p-4.5 rounded-lg border shadow-sm flex items-center gap-3 text-right transition-all hover:scale-[1.02] cursor-pointer ${
                  adminStatusFilter === "maintenance" ? "border-primary ring-1 ring-primary" : "border-border hover:border-primary/40"
                }`}
              >
                <div className="p-2.5 bg-amber-500/10 text-amber-500 rounded-lg shrink-0">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase block">الصيانة والتصليح</span>
                  <h3 className="font-bold text-base mt-0.5 font-mono text-foreground">{inventory.filter(i => i.status === "maintenance").length} قطع</h3>
                </div>
              </button>
            </div>

            {/* Inventory Ledger & Status Machine */}
            <div className="bg-card p-6 rounded-lg border border-border shadow-sm overflow-x-auto">
              <div className="flex items-center justify-between border-b border-border pb-3 mb-4">
                <h3 className="font-bold text-base flex items-center gap-2">
                  <QrCode className="h-4.5 w-4.5 text-primary" />
                  <span>سجل تتبع الباركود والمخزون التفصيلي</span>
                </h3>
                <div className="flex gap-2">
                  <Link
                    href="/admin/inventory/register"
                    className="py-1.5 px-3 bg-primary text-primary-foreground text-xs font-semibold rounded shadow hover:bg-primary/95 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>تسجيل بضائع جديدة</span>
                  </Link>
                  <Link
                    href="/admin/finance"
                    className="py-1.5 px-3 bg-secondary text-secondary-foreground text-xs font-semibold rounded border border-border shadow hover:bg-secondary/90 flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <TrendingUp className="h-3.5 w-3.5" />
                    <span>الحسابات المالية والقيود</span>
                  </Link>
                </div>
              </div>

              {/* Filter Controls Bar */}
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6 p-4 bg-muted/20 border border-border rounded-lg no-print">
                {/* Search query */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">بحث بالاسم أو الباركود</label>
                  <div className="relative">
                    <Search className="absolute right-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="ابحث بالاسم أو الباركود..."
                      value={adminSearchQuery}
                      onChange={(e) => setAdminSearchQuery(e.target.value)}
                      className="w-full bg-background border border-border rounded py-1.5 pr-8 pl-3 text-xs focus:outline-none text-foreground outline-none focus:ring-1 focus:ring-primary/40"
                    />
                  </div>
                </div>

                {/* Status Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">حالة القطعة</label>
                  <select
                    value={adminStatusFilter}
                    onChange={(e) => setAdminStatusFilter(e.target.value)}
                    className="w-full bg-background border border-border rounded py-1.5 px-2 text-xs focus:outline-none text-foreground outline-none cursor-pointer"
                  >
                    <option value="all">كل الحالات</option>
                    <option value="available">متاح</option>
                    <option value="rented">مؤجر بالخارج</option>
                    <option value="cleaning">تحت التنظيف</option>
                    <option value="maintenance">تحت الصيانة</option>
                    <option value="sold">مباع</option>
                  </select>
                </div>

                {/* Size Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">المقاس</label>
                  <select
                    value={adminSizeFilter}
                    onChange={(e) => setAdminSizeFilter(e.target.value)}
                    className="w-full bg-background border border-border rounded py-1.5 px-2 text-xs focus:outline-none text-foreground outline-none cursor-pointer font-mono"
                  >
                    <option value="all">كل المقاسات</option>
                    {Array.from(new Set(inventory.map((i) => i.size))).map(s => (
                      <option key={s} value={s}>{s}</option>
                    ))}
                  </select>
                </div>

                {/* Color Dropdown */}
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase">اللون</label>
                  <select
                    value={adminColorFilter}
                    onChange={(e) => setAdminColorFilter(e.target.value)}
                    className="w-full bg-background border border-border rounded py-1.5 px-2 text-xs focus:outline-none text-foreground outline-none cursor-pointer"
                  >
                    <option value="all">كل الألوان</option>
                    {Array.from(new Set(inventory.map((i) => i.color))).map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <table className="w-full text-sm text-right">
                <thead>
                  <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5">رمز الباركود</th>
                    <th className="py-2.5">اسم الموديل و SKU</th>
                    <th className="py-2.5">المقاس / اللون</th>
                    <th className="py-2.5">حالة القطعة</th>
                    <th className="py-2.5">تحديث الحالة</th>
                    <th className="py-2.5">تكلفة القطعة</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60">
                  {filteredInventory.map((item) => (
                    <tr key={item.id} className="hover:bg-muted/30 transition-colors">
                      <td className="py-3 font-semibold text-primary font-mono">
                        <span className="bg-muted px-2.5 py-1 rounded border border-border flex items-center gap-1 w-fit">
                          <QrCode className="h-3 w-3" />
                          {item.barcode}
                        </span>
                      </td>
                      <td className="py-3">
                        <div className="font-semibold text-foreground">{item.productName}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{item.sku}</div>
                      </td>
                      <td className="py-3 text-xs">
                        <div>مقاس: <span className="font-bold font-mono">{item.size}</span></div>
                        <div className="text-muted-foreground">لون: {item.color}</div>
                      </td>
                      <td className="py-3">
                        <span className={`text-[10px] font-bold uppercase tracking-wider py-0.5 px-2 rounded-full ${
                          item.status === "available" ? "bg-emerald-500/10 text-emerald-600" :
                          item.status === "rented" ? "bg-primary/10 text-primary" :
                          item.status === "cleaning" ? "bg-blue-500/10 text-blue-600" :
                          item.status === "maintenance" ? "bg-amber-500/10 text-amber-600" :
                          "bg-stone-500/10 text-stone-600"
                        }`}>
                          {item.status === "available" ? "متاح" :
                           item.status === "rented" ? "مؤجر" :
                           item.status === "cleaning" ? "غسيل كيميائي" :
                           item.status === "maintenance" ? "صيانة وتصليح" :
                           item.status === "sold" ? "مباع" : "ملغي"}
                        </span>
                      </td>
                      <td className="py-3">
                        <select
                          value={item.status}
                          onChange={(e) => handleStatusChange(item.id, e.target.value as any)}
                          className="bg-muted border border-border text-xs rounded py-1 px-2 focus:outline-none focus:ring-1 focus:ring-primary text-foreground outline-none cursor-pointer"
                        >
                          <option value="available">متاح للإيجار/البيع</option>
                          <option value="rented">تسجيل كمؤجر خارج</option>
                          <option value="cleaning">إرسال للتنظيف الجاف</option>
                          <option value="maintenance">إرسال للصيانة والخياطة</option>
                          <option value="sold">تعليم كمباع نهائي</option>
                        </select>
                      </td>
                      <td className="py-3 font-mono font-semibold">
                        {formatMoney(item.purchaseCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Split layout forms */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              
              {/* Quick register form */}
              <div className="bg-card p-6 rounded-lg border border-border shadow-sm">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2 border-b border-border pb-3">
                  <Plus className="h-4.5 w-4.5 text-primary" />
                  <span>Quick Register New Physical Stock</span>
                </h3>
                <form onSubmit={handleAddInventoryItem} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground uppercase font-bold">Assign Barcode</label>
                      <input
                        type="text"
                        placeholder="JUM-90212"
                        required
                        value={newBarcode}
                        onChange={(e) => setNewBarcode(e.target.value)}
                        className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs text-muted-foreground uppercase font-bold">Apparel Variant</label>
                      <select
                        value={newVariantId}
                        onChange={(e) => setNewVariantId(e.target.value)}
                        className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none text-right outline-none cursor-pointer"
                      >
                        {mockVariants.map(v => (
                          <option key={v.id} value={v.id}>
                            {v.sku} - مقاس {v.size}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <button type="submit" className="px-4 py-2 bg-primary text-primary-foreground text-xs font-semibold rounded shadow hover:bg-primary/90 cursor-pointer">
                    تسجيل القطعة
                  </button>
                </form>
              </div>

              {/* Rental Bookings Ledger */}
              <div className="bg-card p-6 rounded-lg border border-border shadow-sm overflow-x-auto">
                <h3 className="font-bold text-base mb-4 flex items-center gap-2 border-b border-border pb-3">
                  <CalendarIcon className="h-4.5 w-4.5 text-primary" />
                  <span>Rental Bookings Ledger</span>
                </h3>
                <table className="w-full text-sm text-right">
                  <thead>
                    <tr className="border-b border-border text-xs uppercase tracking-wider text-muted-foreground">
                      <th className="py-2.5">المستأجر</th>
                      <th className="py-2.5">الباركود</th>
                      <th className="py-2.5">تاريخ الإرجاع</th>
                      <th className="py-2.5">المبلغ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((booking) => (
                      <tr key={booking.id} className="border-b border-border/60 hover:bg-muted/20">
                        <td className="py-3 font-semibold">{booking.renterName}</td>
                        <td className="py-3 font-mono text-primary font-bold">{booking.barcode}</td>
                        <td className="py-3 text-xs font-mono">{format(booking.endDate, "yyyy-MM-dd")}</td>
                        <td className="py-3 font-mono font-semibold">{formatMoney(booking.totalCharged)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

            </div>

          </div>
        )}
      </main>

      {/* ========================================================
          MODAL: PRODUCT DETAIL (STOREFRONT VIEW ONLY)
          ======================================================== */}
      {selectedProduct && activeTab === "storefront" && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 no-print animate-fade-in">
          <div className="bg-card w-full max-w-5xl rounded-lg border border-border overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
              <span className="text-xs font-bold text-primary">{selectedProduct.brand}</span>
              <button onClick={() => { setSelectedProduct(null); setSelectedVariant(null); }} className="p-1 text-muted-foreground hover:text-foreground">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 grid grid-cols-1 md:grid-cols-12 gap-8">
              <div className="md:col-span-5">
                <img src={selectedProduct.images[0]} alt={selectedProduct.name} className="w-full aspect-[4/5] object-cover rounded-lg border border-border" />
                <h3 className="font-extrabold text-xl mt-4">{selectedProduct.name}</h3>
                <p className="text-xs text-muted-foreground mt-2">{selectedProduct.description}</p>
              </div>
              <div className="md:col-span-7 space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase tracking-wider block text-right">المقاسات المتوفرة</label>
                  <div className="flex gap-2">
                    {mockVariants.filter(v => v.productId === selectedProduct.id).map(variant => (
                      <button
                        key={variant.id}
                        onClick={() => setSelectedVariant(variant)}
                        className={`py-2 px-3 border text-xs font-bold rounded ${selectedVariant?.id === variant.id ? "border-primary bg-primary/10 text-primary" : "border-border text-foreground"}`}
                      >
                        {variant.size}
                      </button>
                    ))}
                  </div>
                </div>
                {selectedProduct.baseRentalPrice && (
                  <BookingCalendar
                    dailyRate={selectedProduct.baseRentalPrice}
                    securityDeposit={selectedProduct.securityDeposit}
                    existingBookings={[]}
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          MODAL: THERMAL RECEIPT PRINT PREVIEW (NO-PRINT HIDDEN WRAPPERS)
          ======================================================== */}
      {printedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto no-print animate-fade-in">
          <div className="bg-card w-full max-w-md rounded-lg border border-border shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Header */}
            <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
              <h3 className="font-bold text-sm text-foreground flex items-center gap-2">
                <Printer className="h-4.5 w-4.5 text-primary" />
                <span>معاينة الفاتورة الحرارية</span>
              </h3>
              <div className="flex items-center gap-2">
                <select
                  value={receiptWidth}
                  onChange={(e) => setReceiptWidth(e.target.value as any)}
                  className="bg-muted text-xs border border-border rounded px-2 py-1 text-foreground cursor-pointer outline-none font-bold"
                >
                  <option value="80mm">شريط 80 مم</option>
                  <option value="58mm">شريط 58 مم</option>
                </select>
                <button 
                  onClick={() => setPrintedReceipt(null)}
                  className="p-1 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Receipt Scroll Area */}
            <div className="flex-1 overflow-y-auto bg-stone-100 p-6 flex justify-center">
              <div id="print-area" className="shadow-md bg-white border border-stone-200">
                <ReceiptTemplate data={printedReceipt} widthMode={receiptWidth} />
              </div>
            </div>

            {/* Modal Footer actions */}
            <div className="p-4 border-t border-border bg-muted/20 flex gap-2">
              <button
                onClick={handlePrintCommand}
                className="flex-1 py-2.5 px-4 bg-primary text-primary-foreground text-xs font-bold rounded shadow hover:bg-primary/95 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="h-4 w-4" />
                <span>إرسال للطابعة الحرارية</span>
              </button>
              <button
                onClick={() => setPrintedReceipt(null)}
                className="py-2.5 px-4 bg-secondary text-secondary-foreground text-xs font-bold rounded hover:bg-secondary/95 cursor-pointer text-center"
              >
                عملية بيع جديدة
              </button>
            </div>

          </div>
        </div>
      )}

      {/* Hidden container specifically for absolute positioning print layout backup */}
      {printedReceipt && (
        <div className="hidden print:block" id="print-area">
          <ReceiptTemplate data={printedReceipt} widthMode={receiptWidth} />
        </div>
      )}

      {/* Footer */}
      <footer className="border-t border-border bg-muted/40 py-4 mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-muted-foreground font-semibold uppercase tracking-wider">
          © {new Date().getFullYear()} نظام جُمان لنقاط البيع وإدارة المخزون. جميع الحقوق محفوظة.
        </div>
      </footer>

    </div>
  );
}
