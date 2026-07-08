"use client";

import React, { useState, useEffect } from "react";
import { 
  ArrowLeft, 
  Plus, 
  QrCode, 
  Search, 
  Check, 
  AlertTriangle, 
  Printer, 
  Barcode, 
  Trash2,
  Layers,
  LayoutGrid,
  Info,
  Globe
} from "lucide-react";
import Link from "next/link";
import { format } from "date-fns";

// Catalog and variants mock structure
interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  baseSalePrice: number | null;
  baseRentalPrice: number | null;
  securityDeposit: number;
  image: string;
}

interface ProductVariant {
  id: string;
  productId: string;
  sku: string;
  size: string;
  color: string;
}

const mockProducts: Product[] = [
  { id: "prod-1", name: "بدلة توكسيدو مخملية سوداء", brand: "كافالي وشركاه", category: "ملابس رسمية", baseSalePrice: 850.00, baseRentalPrice: 85.00, securityDeposit: 250.00, image: "https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&q=80&w=200" },
  { id: "prod-2", name: "فستان سهرة حريري أخضر زمردي", brand: "تصاميم أوريليا", category: "فساتين سهرة", baseSalePrice: 1200.00, baseRentalPrice: 120.00, securityDeposit: 400.00, image: "https://images.unsplash.com/photo-1539008885128-403ba372565c?auto=format&fit=crop&q=80&w=200" },
  { id: "prod-3", name: "معطف خندق كشمير كلاسيكي", brand: "لورو كوتور", category: "ملابس خارجية", baseSalePrice: 650.00, baseRentalPrice: null, securityDeposit: 0, image: "https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&q=80&w=200" },
  { id: "prod-4", name: "فستان زفاف دانتيل بوهيمي", brand: "وايلد فلاور للعرائس", category: "فساتين زفاف", baseSalePrice: null, baseRentalPrice: 280.00, securityDeposit: 600.00, image: "https://images.unsplash.com/photo-1594552072238-b8a33785b261?auto=format&fit=crop&q=80&w=200" }
];

const mockVariants: ProductVariant[] = [
  { id: "var-1", productId: "prod-1", sku: "TUX-BLK-S", size: "S", color: "أسود" },
  { id: "var-2", productId: "prod-1", sku: "TUX-BLK-M", size: "M", color: "أسود" },
  { id: "var-3", productId: "prod-1", sku: "TUX-BLK-L", size: "L", color: "أسود" },
  { id: "var-4", productId: "prod-1", sku: "TUX-BLK-XL", size: "XL", color: "أسود" },
  
  { id: "var-5", productId: "prod-2", sku: "DRS-EMR-XS", size: "XS", color: "أخضر زمردي" },
  { id: "var-6", productId: "prod-2", sku: "DRS-EMR-S", size: "S", color: "أخضر زمردي" },
  { id: "var-7", productId: "prod-2", sku: "DRS-EMR-M", size: "M", color: "أخضر زمردي" },
  { id: "var-8", productId: "prod-2", sku: "DRS-EMR-L", size: "L", color: "أخضر زمردي" },
  
  { id: "var-9", productId: "prod-3", sku: "COA-BEG-M", size: "M", color: "بيج" },
  { id: "var-10", productId: "prod-3", sku: "COA-BEG-L", size: "L", color: "بيج" },
  
  { id: "var-11", productId: "prod-4", sku: "WED-WHT-S", size: "S", color: "أوف وايت" },
  { id: "var-12", productId: "prod-4", sku: "WED-WHT-M", size: "M", color: "أوف وايت" }
];

const existingBarcodes = ["JUM-78401", "JUM-78402", "JUM-90210", "JUM-90211", "JUM-33201"];

interface PendingItem {
  barcode: string;
  size: string;
  color: string;
  sku: string;
  purchaseCost: number;
}

export default function RegisterStock() {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCell, setSelectedCell] = useState<{ size: string; color: string } | null>(null);
  
  // Pricing and registry states (Iraq Custom: Dinar based display)
  const usdRate = 1500;
  const [currencyMode, setCurrencyMode] = useState<"IQD" | "USD">("IQD");
  const [purchaseCostUsd, setPurchaseCostUsd] = useState("200.00"); // Base purchase cost in USD

  const [inputBarcode, setInputBarcode] = useState("");
  const [pendingItems, setPendingItems] = useState<PendingItem[]>([]);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [scanAlert, setScanAlert] = useState<{ message: string; type: "success" | "error" } | null>(null);

  // Grid dimensions
  const [variantsList, setVariantsList] = useState<ProductVariant[]>([]);
  const [colors, setColors] = useState<string[]>([]);
  const [sizes, setSizes] = useState<string[]>([]);

  useEffect(() => {
    if (selectedProduct) {
      const productVariants = mockVariants.filter(v => v.productId === selectedProduct.id);
      setVariantsList(productVariants);
      
      const uniqueColors = Array.from(new Set(productVariants.map(v => v.color)));
      const uniqueSizes = Array.from(new Set(productVariants.map(v => v.size)));
      
      const order = ["XS", "S", "M", "L", "XL", "XXL"];
      uniqueSizes.sort((a, b) => order.indexOf(a) - order.indexOf(b));

      setColors(uniqueColors);
      setSizes(uniqueSizes);
      setSelectedCell(null);
    } else {
      setVariantsList([]);
      setColors([]);
      setSizes([]);
      setSelectedCell(null);
    }
  }, [selectedProduct]);

  // Global scanner listener
  useEffect(() => {
    let lastKeyTime = Date.now();
    let barcodeBuffer = "";

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (activeEl?.id !== "scanner-stock-entry") return;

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
        addBarcodeItem(barcodeBuffer);
        barcodeBuffer = "";
        e.preventDefault();
      }
    };

    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => {
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [selectedCell, pendingItems, variantsList]);

  const playScanBeep = (isSuccess: boolean) => {
    if (typeof window !== "undefined") {
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(isSuccess ? 1200 : 350, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + (isSuccess ? 0.08 : 0.25));
      } catch (e) {
        console.log("Audio contexts blocked");
      }
    }
  };

  const addBarcodeItem = (code: string) => {
    if (!selectedCell || !selectedProduct) return;

    const cleanCode = code.trim().toUpperCase();
    if (!cleanCode) return;

    // Check database duplicates
    if (existingBarcodes.includes(cleanCode)) {
      playScanBeep(false);
      triggerAlert(`الرمز الممسوح [${cleanCode}] مسجل مسبقاً في قاعدة البيانات.`, "error");
      return;
    }

    // Check pending duplicates
    if (pendingItems.some(item => item.barcode === cleanCode)) {
      playScanBeep(false);
      triggerAlert(`الرمز الممسوح [${cleanCode}] موجود في قائمة الإدخال الحالية بالفعل.`, "error");
      return;
    }

    const matchedVariant = variantsList.find(
      v => v.size === selectedCell.size && v.color === selectedCell.color
    );

    if (!matchedVariant) {
      playScanBeep(false);
      triggerAlert("لم يتم العثور على Variant متناسق.", "error");
      return;
    }

    playScanBeep(true);

    const costUsdVal = parseFloat(purchaseCostUsd) || 0;

    const newItem: PendingItem = {
      barcode: cleanCode,
      size: selectedCell.size,
      color: selectedCell.color,
      sku: matchedVariant.sku,
      purchaseCost: costUsdVal
    };

    setPendingItems([...pendingItems, newItem]);
    setInputBarcode("");
    triggerAlert(`تم ربط الكود ${cleanCode} باللون ${selectedCell.color} ومقاس ${selectedCell.size}`, "success");
  };

  const triggerAlert = (message: string, type: "success" | "error") => {
    setScanAlert({ message, type });
    setTimeout(() => setScanAlert(null), 3500);
  };

  const removePendingItem = (barcode: string) => {
    setPendingItems(pendingItems.filter(item => item.barcode !== barcode));
  };

  const getCellPendingCount = (size: string, color: string) => {
    return pendingItems.filter(item => item.size === size && item.color === color).length;
  };

  const handleSaveToDatabase = () => {
    if (pendingItems.length === 0) return;
    
    setSaveSuccess(true);
    setTimeout(() => {
      setSaveSuccess(false);
      setPendingItems([]);
      setSelectedProduct(null);
    }, 2000);
  };

  // Pricing display helper
  const formatMoney = (usdVal: number) => {
    const iqdVal = usdVal * usdRate;
    if (currencyMode === "IQD") {
      return `${iqdVal.toLocaleString()} د.ع`;
    }
    return `$${usdVal.toLocaleString()}`;
  };

  const filteredProducts = mockProducts.filter(p => 
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    p.brand.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="flex-1 bg-background text-foreground flex flex-col font-sans select-none" style={{ direction: "rtl" }}>
      
      {/* Alert Scan Port */}
      {scanAlert && (
        <div className="fixed top-4 right-4 z-50 animate-fade-in no-print">
          <div className={`p-4 rounded-lg shadow-lg border flex items-center gap-3 max-w-sm ${
            scanAlert.type === "success" ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-600 dark:text-emerald-500" :
            "bg-destructive/10 border-destructive/30 text-destructive dark:text-destructive"
          }`}>
            <Barcode className="h-5 w-5 animate-pulse" />
            <div className="text-xs font-semibold">{scanAlert.message}</div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/80 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              href="/"
              className="p-2 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <img 
              src="/logo-gold.png" 
              alt="جُمان" 
              className="h-9 w-auto object-contain hidden sm:block" 
            />
            <div>
              <span className="font-extrabold text-sm tracking-tight uppercase block">تسجيل المشتريات والمخازن</span>
              <span className="text-[9px] block font-semibold text-primary tracking-widest uppercase mt-[-2px]">إدخال المخزون الفعلي بالجملة</span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1">
              <Globe className="h-3.5 w-3.5 text-muted-foreground" />
              <select
                value={currencyMode}
                onChange={(e) => setCurrencyMode(e.target.value as any)}
                className="bg-muted text-xs border border-border rounded px-2 py-1 text-foreground font-bold outline-none cursor-pointer"
              >
                <option value="IQD">IQD (د.ع)</option>
                <option value="USD">USD ($)</option>
              </select>
            </div>
            <div className="text-xs text-muted-foreground bg-muted border border-border px-3 py-1.5 rounded-full font-semibold">
              الحالة: متصل بقاعدة البيانات
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 py-8 no-print space-y-8">
        
        {/* Step 1: Search and Select */}
        {!selectedProduct ? (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="text-center space-y-2 max-w-md mx-auto mb-8">
              <Layers className="h-10 w-10 text-primary mx-auto" />
              <h2 className="font-extrabold text-xl tracking-tight">اختر موديل الملابس الأساسي</h2>
              <p className="text-xs text-muted-foreground">اختر المنتج الأساسي من كتالوج المتجر للبدء بتسجيل الباركودات والتعليقات الخاصة بكل مقاس ولون.</p>
            </div>

            <div className="relative">
              <Search className="absolute right-3.5 top-3.5 h-4.5 w-4.5 text-muted-foreground" />
              <input
                type="text"
                placeholder="ابحث في الكولكشن باسم الفستان، البدلة أو الماركة..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-card border border-border rounded-lg py-3.5 pr-10 pl-4 text-sm focus:outline-none focus:ring-1 focus:ring-primary shadow-sm text-foreground text-right"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredProducts.map(product => (
                <div
                  key={product.id}
                  onClick={() => setSelectedProduct(product)}
                  className="bg-card p-4 rounded-lg border border-border hover:border-primary/40 cursor-pointer shadow-sm hover:shadow transition-all flex gap-4 items-center"
                >
                  <img 
                    src={product.image} 
                    alt={product.name} 
                    className="w-14 h-18 object-cover rounded bg-muted shrink-0" 
                  />
                  <div>
                    <span className="text-[9px] font-bold text-muted-foreground uppercase">{product.brand}</span>
                    <h4 className="font-bold text-sm text-foreground leading-tight mt-0.5">{product.name}</h4>
                    <span className="text-[10px] text-primary font-semibold block mt-1.5 uppercase tracking-wider">
                      {product.category}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Matrix and Scan Port Layout */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            
            {/* Left side: Back to product and Matrix Grid */}
            <div className="lg:col-span-8 space-y-6">
              
              {/* Product Info Banner */}
              <div className="bg-card p-5 rounded-lg border border-border shadow-sm flex items-center justify-between flex-wrap gap-4">
                <div className="flex items-center gap-4">
                  <img 
                    src={selectedProduct.image} 
                    alt={selectedProduct.name} 
                    className="w-12 h-16 object-cover rounded bg-muted shrink-0" 
                  />
                  <div>
                    <span className="text-[9px] font-bold text-muted-foreground uppercase">{selectedProduct.brand}</span>
                    <h3 className="font-bold text-base leading-tight">{selectedProduct.name}</h3>
                    <p className="text-xs text-primary font-semibold mt-0.5 uppercase tracking-wider">{selectedProduct.category}</p>
                  </div>
                </div>

                <button
                  onClick={() => setSelectedProduct(null)}
                  className="py-1.5 px-3 border border-border hover:bg-muted text-xs font-semibold rounded cursor-pointer"
                >
                  تغيير القطعة المختارة
                </button>
              </div>

              {/* Sizing/Color Matrix Grid */}
              <div className="bg-card p-6 rounded-lg border border-border shadow-sm space-y-6">
                <div>
                  <h3 className="font-bold text-base flex items-center gap-2">
                    <LayoutGrid className="h-4.5 w-4.5 text-primary" />
                    <span>مصفوفة القياسات والألوان للقطع</span>
                  </h3>
                  <p className="text-xs text-muted-foreground mt-1">حدد مربع مقاس/لون معين في الجدول أدناه للبدء بمسح كود التعليقة الفيزيائي.</p>
                </div>

                {/* Matrix Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-center text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="py-3 text-right font-bold text-xs uppercase tracking-wider text-muted-foreground pr-2">اللون</th>
                        {sizes.map(size => (
                          <th key={size} className="py-3 font-extrabold text-xs text-foreground uppercase font-mono">
                            {size}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {colors.map(color => (
                        <tr key={color} className="hover:bg-muted/10">
                          <td className="py-4 text-right font-bold text-xs text-foreground pr-2">{color}</td>
                          
                          {sizes.map(size => {
                            const hasVariant = variantsList.some(v => v.size === size && v.color === color);
                            const activeCount = getCellPendingCount(size, color);
                            const isSelected = selectedCell?.size === size && selectedCell?.color === color;

                            if (!hasVariant) {
                              return (
                                <td key={size} className="py-4 text-muted-foreground/20 text-xs italic">
                                  غير متوفر
                                </td>
                              );
                            }

                            return (
                              <td key={size} className="py-2.5">
                                <button
                                  onClick={() => setSelectedCell({ size, color })}
                                  className={`w-14 py-2 text-xs font-black rounded border transition-all cursor-pointer flex flex-col items-center justify-center mx-auto ${
                                    isSelected 
                                      ? "border-primary bg-primary text-primary-foreground shadow" 
                                      : activeCount > 0 
                                      ? "border-accent/40 bg-accent/10 text-accent font-bold"
                                      : "border-border hover:border-primary/50 hover:bg-muted text-muted-foreground"
                                  }`}
                                >
                                  <span className="font-mono">{activeCount > 0 ? `+${activeCount}` : "0"}</span>
                                </button>
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-3.5 bg-muted/40 border border-border text-xs text-muted-foreground flex gap-2.5 rounded">
                  <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    اختيار خلية في الجدول أعلاه يفعل بورت المسح الضوئي المباشر لإضافة رموز الباركود لتلك القطعة بالتحديد.
                  </span>
                </div>
              </div>

            </div>

            {/* Right side: Scanned item registry panel */}
            <div className="lg:col-span-4 space-y-6">
              
              {/* Scan Barcode entry panel */}
              {selectedCell ? (
                <div className="bg-card p-6 rounded-lg border border-border shadow-sm space-y-4 animate-fade-in">
                  <div>
                    <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest block">خلية المخزن المستهدفة</span>
                    <h3 className="font-extrabold text-base text-primary">
                      اللون: {selectedCell.color} &mdash; مقاس: {selectedCell.size}
                    </h3>
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      addBarcodeItem(inputBarcode);
                    }}
                    className="space-y-3.5"
                  >
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">تكلفة الشراء بالدولار ($)</label>
                      <input
                        type="number"
                        value={purchaseCostUsd}
                        onChange={(e) => setPurchaseCostUsd(e.target.value)}
                        className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none font-mono text-left"
                        style={{ direction: "ltr" }}
                      />
                      <span className="text-[10px] text-muted-foreground block mt-0.5">
                        ما يعادل: {formatMoney(parseFloat(purchaseCostUsd) || 0)}
                      </span>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-muted-foreground uppercase">إدخال الباركود (مسح بالليزر)</label>
                      <div className="relative">
                        <Barcode className="absolute right-3 top-3 h-4 w-4 text-muted-foreground" />
                        <input
                          id="scanner-stock-entry"
                          type="text"
                          placeholder="امسح الملصق أو اكتب الكود..."
                          autoFocus
                          value={inputBarcode}
                          onChange={(e) => setInputBarcode(e.target.value)}
                          className="w-full bg-muted border border-border rounded py-2 pr-9 pl-3 text-xs text-foreground focus:outline-none font-mono focus:ring-1 focus:ring-primary focus:border-primary text-left"
                          style={{ direction: "ltr" }}
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-secondary text-secondary-foreground text-xs font-semibold rounded shadow hover:bg-secondary/95 transition-colors cursor-pointer"
                    >
                      إضافة الكود
                    </button>
                  </form>
                </div>
              ) : (
                <div className="bg-card p-8 rounded-lg border border-dashed border-border text-center space-y-2 text-muted-foreground">
                  <QrCode className="h-10 w-10 mx-auto text-muted-foreground/40 animate-pulse" />
                  <h4 className="font-bold text-sm">بورت المسح خامل حالياً</h4>
                  <p className="text-[11px]">اختر أي خلية مقاس/لون متاحة في الجدول للبدء بعملية إدخال الباركود.</p>
                </div>
              )}

              {/* Pending Registry List */}
              <div className="bg-card p-6 rounded-lg border border-border shadow-sm space-y-4">
                <div className="flex items-center justify-between border-b border-border pb-3">
                  <h4 className="font-bold text-sm text-foreground">القطع بانتظار الحفظ</h4>
                  <span className="text-[10px] font-bold bg-muted px-2 py-0.5 rounded border font-mono">
                    {pendingItems.length} قطع
                  </span>
                </div>

                {pendingItems.length === 0 ? (
                  <div className="py-12 text-center text-xs text-muted-foreground">
                    لم يتم مسح أي ملصقات باركود في هذه الجلسة بعد.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pl-1">
                    {pendingItems.map((item, idx) => (
                      <div 
                        key={idx} 
                        className="flex items-center justify-between p-2 rounded bg-muted/50 border border-border text-xs"
                      >
                        <div>
                          <div className="font-semibold font-mono text-primary">{item.barcode}</div>
                          <div className="text-[10px] text-muted-foreground mt-0.5">
                            اللون: {item.color} ({item.size}) | تكلفة: {formatMoney(item.purchaseCost)}
                          </div>
                        </div>
                        <button
                          onClick={() => removePendingItem(item.barcode)}
                          className="p-1 hover:text-destructive text-muted-foreground rounded hover:bg-destructive/10 transition-colors"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {pendingItems.length > 0 && (
                  <div className="space-y-2 border-t border-border pt-4">
                    <button
                      onClick={handleSaveToDatabase}
                      className="w-full py-2.5 bg-primary text-primary-foreground text-xs font-bold rounded shadow hover:bg-primary/95 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Check className="h-4 w-4" />
                      <span>حفظ نهائي في قاعدة البيانات</span>
                    </button>
                    
                    <button
                      onClick={() => window.print()}
                      className="w-full py-2 bg-secondary text-secondary-foreground text-xs font-bold rounded hover:bg-secondary/95 flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <Printer className="h-4 w-4" />
                      <span>طباعة ملصقات الباركود للتعليق</span>
                    </button>
                  </div>
                )}

              </div>

            </div>

          </div>
        )}

      </main>

      {/* Save Success screen */}
      {saveSuccess && (
        <div className="fixed inset-0 z-50 bg-background/95 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center animate-fade-in no-print">
          <div className="p-4 bg-emerald-500/10 text-emerald-600 rounded-full mb-4">
            <Check className="h-10 w-10 stroke-[3px]" />
          </div>
          <h3 className="font-extrabold text-2xl mb-1 text-foreground">تم حفظ المخزون بنجاح</h3>
          <p className="text-muted-foreground text-sm max-w-sm">
            تم تسجيل جميع باركودات القطع المسجلة في المخزن بنظام التتبع الفردي بنجاح.
          </p>
        </div>
      )}

      {/* ========================================================
          PRINTABLE SHEET OVERLAYS (HIDDEN BY DEFAULT)
          ======================================================== */}
      {pendingItems.length > 0 && (
        <div className="hidden print:block font-sans p-6 text-right" style={{ direction: "rtl" }}>
          <h2 className="text-center font-bold text-sm border-b pb-2 mb-6 uppercase tracking-wider">
            ملصقات باركود متجر جُمان للأزياء الفاخرة - تاريخ المشتريات: {format(new Date(), "yyyy-MM-dd")}
          </h2>

          <div className="grid grid-cols-3 gap-6">
            {pendingItems.map((item, idx) => (
              <div 
                key={idx} 
                className="border border-black p-4 rounded flex flex-col items-center justify-between text-center min-h-[1.5in] bg-white text-black"
              >
                <div className="space-y-0.5">
                  <span className="text-[10px] font-black block">جُمان للأزياء الفاخرة</span>
                  <span className="text-[8px] text-black/75 uppercase tracking-wider block">
                    {selectedProduct?.name}
                  </span>
                  <span className="text-[9px] font-bold uppercase tracking-wider block">
                    المقاس: {item.size} | اللون: {item.color}
                  </span>
                </div>

                <div className="flex flex-col items-center justify-center space-y-0.5 my-2">
                  <div className="flex h-8 items-center justify-center gap-[1px]">
                    {[2,1,3,1,2,2,1,3,2,1,1,3,2,2,1,2].map((w, i) => (
                      <span key={i} className="h-full bg-black block" style={{ width: `${w}px` }} />
                    ))}
                  </div>
                  <span className="text-[8px] font-mono tracking-widest">*{item.barcode}*</span>
                </div>

                <span className="text-[8px] font-mono text-black/65">SKU: {item.sku}</span>
              </div>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
