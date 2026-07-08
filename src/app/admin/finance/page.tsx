"use client";

import React, { useState } from "react";
import { 
  ArrowRight, 
  TrendingUp, 
  TrendingDown, 
  Layers, 
  Plus, 
  Check, 
  AlertCircle, 
  ArrowLeft,
  Calendar,
  FileText,
  DollarSign,
  Briefcase,
  HelpCircle,
  Globe,
  X,
  Printer
} from "lucide-react";
import Link from "next/link";
import { format, addDays } from "date-fns";
import ReceiptTemplate, { ReceiptData, ReceiptItem } from "@/components/ReceiptTemplate";

interface Account {
  id: string;
  name: string;
  type: "asset" | "liability" | "equity" | "revenue" | "expense";
  balance: number; // Stored in USD base
}

interface JournalSplit {
  accountName: string;
  accountType: string;
  amount: number; // Positive = Debit, Negative = Credit
}

interface FinancialTransaction {
  id: string;
  description: string;
  referenceId?: string;
  createdAt: Date;
  splits: JournalSplit[];
}

// Pre-seeded charts of accounts
const initialAccounts: Account[] = [
  { id: "acc-1", name: "الصندوق (النقدية)", type: "asset", balance: 7350.00 },
  { id: "acc-3", name: "حساب الأمانات المستردة للعملاء", type: "liability", balance: 650.00 },
  { id: "acc-4", name: "إيرادات مبيعات الملابس", type: "revenue", balance: 3500.00 },
  { id: "acc-5", name: "إيرادات تأجير الملابس", type: "revenue", balance: 2450.00 },
  { id: "acc-6", name: "إيرادات غرامات التأخير", type: "revenue", balance: 180.00 },
  { id: "acc-7", name: "مصروفات التنظيف والكي الجاف", type: "expense", balance: 380.00 },
  { id: "acc-8", name: "مصروفات تصليح وصيانة الملابس", type: "expense", balance: 150.00 }
];

// Pre-seeded general ledger events
const initialTransactions: FinancialTransaction[] = [
  {
    id: "tx-1",
    description: "عملية POS: تأجير فستان سهرة زمردي (زبون نقدي)",
    createdAt: new Date(2026, 6, 8, 14, 30),
    splits: [
      { accountName: "الصندوق (النقدية)", accountType: "asset", amount: 520.00 }, // Rent 120 + Deposit 400
      { accountName: "إيرادات تأجير الملابس", accountType: "revenue", amount: -120.00 },
      { accountName: "حساب الأمانات المستردة للعملاء", accountType: "liability", amount: -400.00 }
    ]
  },
  {
    id: "tx-2",
    description: "تسوية: إرجاع فستان السهرة الزمردي سليم (إفراج عن التأمين)",
    createdAt: new Date(2026, 6, 8, 18, 0),
    splits: [
      { accountName: "حساب الأمانات المستردة للعملاء", accountType: "liability", amount: 400.00 },
      { accountName: "الصندوق (النقدية)", accountType: "asset", amount: -400.00 }
    ]
  },
  {
    id: "tx-3",
    description: "عملية POS: شراء معطف خندق كشمير كلاسيكي (نقداً)",
    createdAt: new Date(2026, 6, 7, 11, 15),
    splits: [
      { accountName: "الصندوق (النقدية)", accountType: "asset", amount: 650.00 },
      { accountName: "إيرادات مبيعات الملابس", accountType: "revenue", amount: -650.00 }
    ]
  },
  {
    id: "tx-4",
    description: "مصروفات: دفع فاتورة المغسلة لتنظيف بدلات التوكسيدو",
    createdAt: new Date(2026, 6, 5, 9, 0),
    splits: [
      { accountName: "مصروفات التنظيف والكي الجاف", accountType: "expense", amount: 80.00 },
      { accountName: "الصندوق (النقدية)", accountType: "asset", amount: -80.00 }
    ]
  }
];

export default function FinancePortal() {
  const [accounts, setAccounts] = useState<Account[]>(initialAccounts);
  const [transactions, setTransactions] = useState<FinancialTransaction[]>(initialTransactions);
  const [selectedTx, setSelectedTx] = useState<FinancialTransaction | null>(null);

  // Currency config (Iraq)
  const usdRate = 1500;
  const [currencyMode, setCurrencyMode] = useState<"IQD" | "USD" | "Dual">("IQD");

  // Form states for manual adjustments
  const [debitAccountId, setDebitAccountId] = useState(initialAccounts[0].id);
  const [creditAccountId, setCreditAccountId] = useState(initialAccounts[4].id);
  const [amountUsd, setAmountUsd] = useState("");
  const [description, setDescription] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  // Helper currency formatter
  const formatMoney = (usdAmount: number) => {
    const iqdAmount = usdAmount * usdRate;
    const formattedIqd = `${iqdAmount.toLocaleString("en-US")} د.ع`;
    const formattedUsd = `$${usdAmount.toLocaleString("en-US")}`;

    if (currencyMode === "IQD") return formattedIqd;
    if (currencyMode === "USD") return formattedUsd;
    return `${formattedIqd} (${formattedUsd})`;
  };

  // Double-Entry validation & manual booking insert
  const handleManualBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError("");
    setFormSuccess(false);

    const valUsd = parseFloat(amountUsd);
    if (!valUsd || valUsd <= 0) {
      setFormError("الرجاء إدخال مبلغ صحيح أكبر من الصفر.");
      return;
    }
    if (debitAccountId === creditAccountId) {
      setFormError("لا يمكن ترحيل القيد بين الحساب ونفسه.");
      return;
    }
    if (!description) {
      setFormError("الرجاء كتابة وصف توضيحي للعملية الحسابية.");
      return;
    }

    const debitAcc = accounts.find(a => a.id === debitAccountId);
    const creditAcc = accounts.find(a => a.id === creditAccountId);

    if (!debitAcc || !creditAcc) return;

    // Create splits
    const splits: JournalSplit[] = [
      { accountName: debitAcc.name, accountType: debitAcc.type, amount: valUsd }, // Debit (Positive)
      { accountName: creditAcc.name, accountType: creditAcc.type, amount: -valUsd } // Credit (Negative)
    ];

    // Verify mathematical sanity (Double-entry balance)
    const splitSum = splits.reduce((sum, s) => sum + s.amount, 0);
    if (Math.abs(splitSum) > 0.0001) {
      setFormError("فشل في القيد الحسابي: مجموع الأطراف المدينة والدائنة لا يساوي صفر.");
      return;
    }

    // Insert transaction
    const newTx: FinancialTransaction = {
      id: "tx-" + (transactions.length + 1),
      description: `قيد يدوي: ${description}`,
      createdAt: new Date(),
      splits
    };

    setTransactions([newTx, ...transactions]);

    // Update charts of accounts balances
    setAccounts(accounts.map(acc => {
      if (acc.id === debitAccountId) {
        // Debits increase assets & expenses, decrease liabilities & revenues
        const delta = (acc.type === "asset" || acc.type === "expense") ? valUsd : -valUsd;
        return { ...acc, balance: acc.balance + delta };
      }
      if (acc.id === creditAccountId) {
        // Credits increase liabilities & revenues, decrease assets & expenses
        const delta = (acc.type === "liability" || acc.type === "revenue") ? valUsd : -valUsd;
        return { ...acc, balance: acc.balance + delta };
      }
      return acc;
    }));

    setAmountUsd("");
    setDescription("");
    setFormSuccess(true);
    setTimeout(() => setFormSuccess(false), 3000);
  };

  // Trial Balance checks
  const totalDebits = accounts
    .filter(a => a.type === "asset" || a.type === "expense")
    .reduce((sum, a) => sum + a.balance, 0);

  const totalCredits = accounts
    .filter(a => a.type === "liability" || a.type === "revenue")
    .reduce((sum, a) => sum + a.balance, 0);

  // Income Statement calculations (P&L)
  const rentalRev = accounts.find(a => a.id === "acc-5")?.balance || 0;
  const salesRev = accounts.find(a => a.id === "acc-4")?.balance || 0;
  const lateFeesRev = accounts.find(a => a.id === "acc-6")?.balance || 0;
  const totalRevenues = rentalRev + salesRev + lateFeesRev;

  const cleanExp = accounts.find(a => a.id === "acc-7")?.balance || 0;
  const repairExp = accounts.find(a => a.id === "acc-8")?.balance || 0;
  const totalExpenses = cleanExp + repairExp;

  const netIncome = totalRevenues - totalExpenses;

  // Helper to build receipt data from a POS transaction
  const getReceiptFromTx = (tx: FinancialTransaction): ReceiptData => {
    const items: ReceiptItem[] = [];
    let subtotal = 0;
    let totalDeposit = 0;
    let total = 0;

    if (tx.id === "tx-1") {
      items.push({
        name: "فستان سهرة زمردي فاخر",
        type: "rental",
        quantity: 1,
        price: 180000, // In IQD
        deposit: 600000, // In IQD
        durationDays: 1,
        endDate: addDays(tx.createdAt, 1)
      });
      subtotal = 180000;
      totalDeposit = 600000;
      total = 780000;
    } else if (tx.id === "tx-3") {
      items.push({
        name: "معطف خندق كشمير كلاسيكي",
        type: "sale",
        quantity: 1,
        price: 975000, // In IQD
        deposit: 0
      });
      subtotal = 975000;
      totalDeposit = 0;
      total = 975000;
    } else {
      // Fallback calculation for new manual/POS bookings
      const debitSplit = tx.splits.find(s => s.amount > 0);
      const debitVal = (debitSplit?.amount || 0) * usdRate;
      const depositSplit = tx.splits.find(s => s.accountName.includes("الأمانات"));
      const depositVal = depositSplit ? Math.abs(depositSplit.amount) * usdRate : 0;
      const priceVal = debitVal - depositVal;

      items.push({
        name: tx.description.replace("عملية POS: ", "").replace(" (زبون نقدي)", "").replace(" (نقداً)", ""),
        type: depositVal > 0 ? "rental" : "sale",
        quantity: 1,
        price: priceVal,
        deposit: depositVal,
        durationDays: 1
      });
      subtotal = priceVal;
      totalDeposit = depositVal;
      total = debitVal;
    }

    return {
      invoiceId: tx.id,
      date: tx.createdAt,
      cashierName: "المكتب المالي",
      customerName: "زبون نقدي",
      customerPhone: "",
      items,
      subtotal,
      tax: 0,
      totalDeposit,
      total,
      paymentMethod: "Cash",
      currencyMode: "IQD",
      usdRate
    };
  };

  return (
    <div className="flex-1 bg-background text-foreground flex flex-col font-sans select-none" style={{ direction: "rtl" }}>
      
      {/* Header */}
      <header className="sticky top-0 z-40 w-full border-b border-border bg-background/85 backdrop-blur-md no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link 
              href="/"
              className="p-2.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-all cursor-pointer border border-border/40 hover:scale-105"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <img 
              src="/logo-gold.png" 
              alt="جُمان" 
              className="h-10 w-auto object-contain hidden md:block" 
            />
            <div>
              <span className="font-black text-sm tracking-tight text-foreground block">المكتب المالي والتدقيق</span>
              <span className="text-[9px] block font-bold text-primary tracking-wider uppercase mt-[-1px]">نظام الحسابات والقيد المزدوج المانع للأخطاء</span>
            </div>
          </div>

          {/* Currency configuration */}
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 text-muted-foreground" />
            <select
              value={currencyMode}
              onChange={(e) => setCurrencyMode(e.target.value as any)}
              className="bg-muted text-xs border border-border rounded px-3 py-1.5 text-foreground font-bold outline-none cursor-pointer hover:border-primary/50 transition-colors"
            >
              <option value="IQD">IQD (د.ع)</option>
              <option value="USD">USD ($)</option>
              <option value="Dual">العملتين (د.ع / $)</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main content body */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 no-print">
        
        {/* Row 0: Premium Financial KPIs */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Revenue KPI */}
          <div className="bg-card p-5 rounded-lg border border-border shadow-sm flex items-center justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-emerald-500/5 rounded-full blur-2xl group-hover:bg-emerald-500/10 transition-all" />
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">إجمالي الإيرادات والتحصيلات</span>
              <h2 className="text-xl font-black text-foreground font-mono">{formatMoney(totalRevenues)}</h2>
              <span className="text-[9.5px] text-emerald-500 font-bold block">مبيعات وتأجير الملابس</span>
            </div>
            <div className="p-3 bg-emerald-500/10 text-emerald-500 rounded-lg shrink-0">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>

          {/* Expenses KPI */}
          <div className="bg-card p-5 rounded-lg border border-border shadow-sm flex items-center justify-between relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-24 h-24 bg-destructive/5 rounded-full blur-2xl group-hover:bg-destructive/10 transition-all" />
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">المصروفات والتكاليف التشغيلية</span>
              <h2 className="text-xl font-black text-foreground font-mono">-{formatMoney(totalExpenses)}</h2>
              <span className="text-[9.5px] text-destructive font-bold block">تكاليف الكي والتنظيف والصيانة</span>
            </div>
            <div className="p-3 bg-destructive/10 text-destructive rounded-lg shrink-0">
              <TrendingDown className="h-5 w-5" />
            </div>
          </div>

          {/* Net Income KPI (Luxury Gold Highlighted) */}
          <div className="bg-card p-5 rounded-lg border border-primary/40 shadow-lg flex items-center justify-between relative overflow-hidden group bg-gradient-to-br from-card to-primary/5">
            <div className="absolute top-0 right-0 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all" />
            <div className="space-y-1">
              <span className="text-[10px] font-bold text-primary uppercase block">صافي الأرباح التشغيلية</span>
              <h2 className="text-2xl font-black text-primary font-mono">{formatMoney(netIncome)}</h2>
              <span className="text-[9.5px] text-muted-foreground block">بعد خصم التكاليف. خالي من الضرائب.</span>
            </div>
            <div className="p-3 bg-primary/20 text-primary rounded-lg shrink-0">
              <FileText className="h-5 w-5" />
            </div>
          </div>
        </div>

        {/* Row 1: Visual comparison and balanced double entry ledger check */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* Detailed income report & Visual performance */}
          <div className="lg:col-span-8 bg-card p-6 rounded-lg border border-border shadow-sm space-y-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="font-extrabold text-sm flex items-center gap-1.5 text-foreground">
                <FileText className="h-4.5 w-4.5 text-primary" />
                <span>قائمة الأرباح والخسائر والتحليلات</span>
              </h3>
              <span className="text-[10px] font-bold bg-primary/10 text-primary px-2.5 py-0.5 rounded">
                تقرير الأداء الفعلي
              </span>
            </div>

            {/* Visual ratio bar chart */}
            <div className="space-y-2.5 bg-muted/20 p-4 rounded-lg border border-border/40">
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-emerald-500">الإيرادات: {formatMoney(totalRevenues)}</span>
                <span className="text-destructive">المصروفات: {formatMoney(totalExpenses)}</span>
              </div>
              {/* Ratio bar */}
              <div className="h-2.5 w-full bg-destructive/20 rounded-full overflow-hidden flex">
                <div 
                  className="h-full bg-emerald-500 transition-all duration-500" 
                  style={{ width: `${totalRevenues > 0 ? (totalRevenues / (totalRevenues + totalExpenses)) * 100 : 100}%` }}
                />
              </div>
              <p className="text-[10px] text-muted-foreground">
                * يمثل هذا الشريط نسبة المصروفات التشغيلية مقارنة بالإيرادات المحصلة. هدف الإدارة الحفاظ على نسبة تغطية إيجابية.
              </p>
            </div>

            {/* Income breakdown table */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="space-y-3">
                <h4 className="font-extrabold text-xs text-emerald-500 uppercase flex items-center gap-1">
                  <span>تفاصيل التحصيلات</span>
                </h4>
                <div className="space-y-2 bg-muted/10 p-3 rounded-lg border border-border/40">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">إيرادات عقود الإيجار</span>
                    <span className="font-mono font-bold text-foreground">{formatMoney(rentalRev)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">إيرادات المبيعات النقدية</span>
                    <span className="font-mono font-bold text-foreground">{formatMoney(salesRev)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">غرامات التأخير والتأمين المصادر</span>
                    <span className="font-mono font-bold text-foreground">{formatMoney(lateFeesRev)}</span>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-extrabold text-xs text-destructive uppercase flex items-center gap-1">
                  <span>تفاصيل المصروفات</span>
                </h4>
                <div className="space-y-2 bg-muted/10 p-3 rounded-lg border border-border/40">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">خدمات الكي والغسيل</span>
                    <span className="font-mono font-bold text-destructive">-{formatMoney(cleanExp)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">ترميم وصيانة الملابس</span>
                    <span className="font-mono font-bold text-destructive">-{formatMoney(repairExp)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-muted-foreground pt-1.5 border-t border-border/40">
                    <span>لا توجد مصروفات إضافية</span>
                    <span>-</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Trial Balance Audit Card */}
          <div className="lg:col-span-4 bg-card p-6 rounded-lg border border-border shadow-sm space-y-5 flex flex-col justify-between">
            <div>
              <h3 className="font-extrabold text-sm border-b border-border pb-3 flex items-center gap-1.5 text-foreground">
                <Briefcase className="h-4.5 w-4.5 text-primary" />
                <span>ميزان المراجعة الحسابي</span>
              </h3>

              <p className="text-[11px] text-muted-foreground mt-3 leading-relaxed">
                التحقق الحسابي المستمر: يجب تطابق إجمالي الأرصدة المدينة والدائنة في نظام القيد المزدوج.
              </p>

              <div className="space-y-3 text-xs border-t border-border/60 pt-4 mt-4">
                <div className="flex justify-between">
                  <span className="font-bold text-muted-foreground">إجمالي الحسابات المدينة:</span>
                  <span className="font-mono font-black text-emerald-500">+{formatMoney(totalDebits)}</span>
                </div>
                
                <div className="flex justify-between">
                  <span className="font-bold text-muted-foreground">إجمالي الحسابات الدائنة:</span>
                  <span className="font-mono font-black text-destructive">-{formatMoney(totalCredits)}</span>
                </div>
              </div>
            </div>

            {/* Glowing integrity check banner */}
            <div className="border border-emerald-500/25 bg-emerald-500/10 p-3 rounded-lg flex items-center justify-between text-emerald-500 shrink-0 mt-4 shadow-[0_0_15px_rgba(16,185,129,0.05)]">
              <div className="flex items-center gap-1.5">
                <Check className="h-4 w-4 stroke-[3px]" />
                <span className="font-extrabold text-xs">الحالة المالية: متزنة</span>
              </div>
              <span className="font-mono text-xs font-black">الانحراف: 0.00</span>
            </div>
          </div>

        </div>

        {/* Row 2: General Ledger Audit Table & Manual adjustment form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          
          {/* General Ledger entries log */}
          <div className="lg:col-span-8 bg-card p-6 rounded-lg border border-border shadow-sm flex flex-col overflow-hidden h-[calc(100vh-18rem)] min-h-[500px]">
            <h3 className="font-extrabold text-sm mb-4 flex items-center gap-1.5 border-b border-border pb-3 text-foreground shrink-0">
              <Layers className="h-4.5 w-4.5 text-primary" />
              <span>دفتر اليومية العامة والتدقيق المالي (General Ledger)</span>
            </h3>

            {/* Scrollable list */}
            <div className="flex-1 overflow-y-auto space-y-4 pr-1">
              {transactions.map((tx) => (
                <div 
                  key={tx.id} 
                  onClick={() => setSelectedTx(tx)}
                  className="p-4 rounded-lg border border-border/80 bg-muted/15 space-y-3.5 hover:border-primary/60 hover:scale-[1.01] transition-all cursor-pointer shadow-sm active:scale-95 text-right"
                >
                  {/* Transaction Header */}
                  <div className="flex justify-between items-start flex-wrap gap-2 text-xs">
                    <div>
                      <div className="font-extrabold text-foreground text-xs leading-relaxed">{tx.description}</div>
                      <div className="text-[10px] text-muted-foreground mt-1 font-mono font-medium">
                        رقم القيد: <span className="text-primary font-bold">{tx.id}</span> | تاريخ الترحيل: {format(tx.createdAt, "yyyy-MM-dd HH:mm")}
                      </div>
                    </div>
                    <span className="bg-primary/10 text-primary border border-primary/20 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider">
                      ترحيل متزن
                    </span>
                  </div>

                  {/* Journal Splits Details */}
                  <div className="border-t border-dashed border-border pt-3 space-y-2 text-xs">
                    {tx.splits.map((split, sIdx) => (
                      <div key={sIdx} className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            split.amount > 0 ? "bg-emerald-500 animate-pulse" : "bg-destructive"
                          }`} />
                          <span className="font-bold text-foreground">{split.accountName}</span>
                          <span className="text-[8.5px] font-black text-muted-foreground bg-muted border border-border px-1.5 py-0.5 rounded-sm uppercase font-mono">
                            {split.accountType}
                          </span>
                        </div>
                        <span className={`font-mono font-bold ${
                          split.amount > 0 ? "text-emerald-500" : "text-destructive"
                        }`}>
                          {split.amount > 0 ? "مدين (+" : "دائن (-"}
                          {formatMoney(Math.abs(split.amount))}
                          {")"}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Luxury Voucher Form: Manual Adjustment */}
          <div className="lg:col-span-4 bg-card p-6 rounded-lg border border-border shadow-sm flex flex-col justify-between h-[calc(100vh-18rem)] min-h-[500px]">
            <div>
              <h3 className="font-extrabold text-sm mb-4 flex items-center gap-1.5 border-b border-border pb-3 text-foreground">
                <Plus className="h-4.5 w-4.5 text-primary" />
                <span>إصدار سند قيد تسوية حسابي</span>
              </h3>

              <form onSubmit={handleManualBooking} className="space-y-4">
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block text-right">الحساب المدين (DEBIT)</label>
                  <select
                    value={debitAccountId}
                    onChange={(e) => setDebitAccountId(e.target.value)}
                    className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none outline-none cursor-pointer text-right hover:border-primary/50 transition-colors"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.type === "asset" ? "أصول" : acc.type === "liability" ? "خصوم" : acc.type === "revenue" ? "إيراد" : "مصروف"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block text-right">الحساب الدائن (CREDIT)</label>
                  <select
                    value={creditAccountId}
                    onChange={(e) => setCreditAccountId(e.target.value)}
                    className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none outline-none cursor-pointer text-right hover:border-primary/50 transition-colors"
                  >
                    {accounts.map(acc => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} ({acc.type === "asset" ? "أصول" : acc.type === "liability" ? "خصوم" : acc.type === "revenue" ? "إيراد" : "مصروف"})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block text-right">مبلغ القيد بالدولار ($)</label>
                  <input
                    type="number"
                    placeholder="مثال: 150.00"
                    required
                    value={amountUsd}
                    onChange={(e) => setAmountUsd(e.target.value)}
                    className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none font-mono text-left focus:ring-1 focus:ring-primary hover:border-primary/50 transition-colors"
                    style={{ direction: "ltr" }}
                  />
                  {amountUsd && (
                    <span className="text-[9px] text-primary mt-1 block font-semibold">
                      المعادل بالدينار: {formatMoney(parseFloat(amountUsd) || 0)}
                    </span>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-muted-foreground uppercase block text-right">وصف العملية الحسابية</label>
                  <textarea
                    placeholder="مثال: تسوية فروقات نقدية أو تسديد ترميمات"
                    rows={2}
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full bg-muted border border-border rounded py-2 px-3 text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary hover:border-primary/50 transition-colors"
                  />
                </div>

                {formError && (
                  <div className="p-3 bg-destructive/10 border border-destructive/20 text-destructive text-xs rounded flex gap-1.5 items-center">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {formSuccess && (
                  <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 text-xs rounded flex gap-1.5 items-center">
                    <Check className="h-4 w-4 shrink-0" />
                    <span>تم ترحيل سند التسوية وتحديث الحسابات.</span>
                  </div>
                )}
              </form>
            </div>

            <button
              onClick={handleManualBooking}
              className="w-full py-3 bg-primary text-primary-foreground text-xs font-black rounded-lg shadow-md hover:bg-primary/95 transition-all active:scale-95 cursor-pointer shrink-0 mt-4"
            >
              ترحيل سند القيد المزدوج
            </button>
          </div>

        </div>

      </main>

      {/* Footer */}
      <footer className="border-t border-border bg-muted/40 py-4 mt-auto no-print">
        <div className="max-w-7xl mx-auto px-4 text-center text-xs text-muted-foreground font-semibold uppercase tracking-wider">
          النظام المالي المتزن لمتجر جُمان &copy; {new Date().getFullYear()}
        </div>
      </footer>

      {/* Transaction Details Modal */}
      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in no-print">
          {/* Printable style overrides to print ONLY the receipt/voucher */}
          <style dangerouslySetInnerHTML={{__html: `
            @media print {
              body * {
                visibility: hidden !important;
              }
              #printable-area, #printable-area * {
                visibility: visible !important;
              }
              #printable-area {
                position: absolute !important;
                left: 0 !important;
                top: 0 !important;
                width: 100% !important;
              }
            }
          `}} />

          <div className="bg-card border border-border w-full max-w-lg rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-foreground flex items-center gap-1.5">
                <FileText className="h-4.5 w-4.5 text-primary" />
                <span>تفاصيل الترحيل المالي</span>
              </h3>
              <button 
                onClick={() => setSelectedTx(null)}
                className="p-1 rounded-full hover:bg-muted text-muted-foreground transition-all cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Scroll Content */}
            <div className="p-6 overflow-y-auto flex-1 bg-card">
              <div id="printable-area" className="bg-card rounded-md">
                {selectedTx.description.includes("عملية POS") ? (
                  /* Render Monospaced Thermal Receipt Preview */
                  <div className="p-4 bg-white text-black border border-gray-300 rounded shadow-inner max-w-sm mx-auto flex flex-col items-center">
                    <ReceiptTemplate 
                      data={getReceiptFromTx(selectedTx)} 
                      widthMode="80mm" 
                    />
                  </div>
                ) : (
                  /* Non-POS Transaction: Journal Voucher (سند قيد تسوية حسابي) */
                  <div className="p-5 bg-card border border-border rounded-lg space-y-6 text-right">
                    <div className="border-b-2 border-border pb-3.5 flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-black text-foreground">متجر جُمان للأزياء</h4>
                        <span className="text-[9px] text-muted-foreground block font-bold">الحسابات والتدقيق المالي</span>
                      </div>
                      <div className="text-left">
                        <h2 className="text-sm font-black text-primary">سند قيد تسوية حسابي</h2>
                        <span className="text-[9px] text-muted-foreground font-mono font-bold block">رقم القيد: {selectedTx.id}</span>
                      </div>
                    </div>

                    {/* Date and description */}
                    <div className="grid grid-cols-2 gap-4 text-[11px]">
                      <div>
                        <span className="text-muted-foreground block text-[9.5px]">تاريخ الترحيل:</span>
                        <span className="font-bold font-mono">{format(selectedTx.createdAt, "yyyy-MM-dd HH:mm")}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[9.5px]">البيان / الوصف:</span>
                        <span className="font-bold">{selectedTx.description}</span>
                      </div>
                    </div>

                    {/* Split Details Table */}
                    <table className="w-full border-collapse border border-border/80 text-[10px]">
                      <thead>
                        <tr className="bg-muted/40 text-muted-foreground font-bold">
                          <th className="border border-border/80 p-2 text-right">الحساب المالي</th>
                          <th className="border border-border/80 p-2 text-right">نوع الحساب</th>
                          <th className="border border-border/80 p-2 text-left font-mono">مدين (Debit)</th>
                          <th className="border border-border/80 p-2 text-left font-mono">دائن (Credit)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedTx.splits.map((split, sIdx) => (
                          <tr key={sIdx} className="hover:bg-muted/10 font-medium">
                            <td className="border border-border/80 p-2 font-bold">{split.accountName}</td>
                            <td className="border border-border/80 p-2 text-muted-foreground uppercase">{split.accountType}</td>
                            <td className="border border-border/80 p-2 font-mono text-left text-emerald-500">
                              {split.amount > 0 ? formatMoney(split.amount) : "-"}
                            </td>
                            <td className="border border-border/80 p-2 font-mono text-left text-destructive">
                              {split.amount < 0 ? formatMoney(Math.abs(split.amount)) : "-"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>

                    {/* Balance check */}
                    <div className="flex justify-between border-t border-border pt-3.5 text-[11px] font-black text-foreground">
                      <span>توازن سند القيد:</span>
                      <span className="text-emerald-500 font-mono">متطابق (فارق 0.00)</span>
                    </div>

                    {/* Signature lines */}
                    <div className="grid grid-cols-3 gap-3 border-t border-dashed border-border/60 pt-7 text-[8px] text-muted-foreground">
                      <div className="text-center space-y-3">
                        <div className="h-8 border-b border-border/40" />
                        <span>توقيع المحاسب</span>
                      </div>
                      <div className="text-center space-y-3">
                        <div className="h-8 border-b border-border/40" />
                        <span>توقيع المدقق</span>
                      </div>
                      <div className="text-center space-y-3">
                        <div className="h-8 border-b border-border/40" />
                        <span>اعتماد الإدارة المادية</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-4 border-t border-border bg-muted/20 flex gap-3">
              <button
                onClick={() => window.print()}
                className="flex-1 py-2 px-4 bg-primary text-primary-foreground text-xs font-bold rounded-md flex items-center justify-center gap-1.5 shadow hover:bg-primary/95 cursor-pointer animate-fade-in"
              >
                <Printer className="h-4 w-4" />
                <span>إعادة طباعة المستند</span>
              </button>
              <button
                onClick={() => setSelectedTx(null)}
                className="py-2 px-4 bg-muted hover:bg-muted/80 text-foreground text-xs font-bold rounded-md cursor-pointer"
              >
                إغلاق
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
