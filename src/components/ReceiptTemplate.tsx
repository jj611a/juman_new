"use client";

import React from "react";
import { format } from "date-fns";
import { ar } from "date-fns/locale";

export interface ReceiptItem {
  name: string;
  type: "sale" | "rental";
  quantity: number;
  price: number; // Stored in IQD
  deposit: number; // Stored in IQD
  durationDays?: number;
  endDate?: Date;
}

export interface ReceiptData {
  invoiceId: string;
  date: Date;
  cashierName: string;
  customerName: string;
  customerPhone?: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number; // 0% for Iraq
  totalDeposit: number;
  total: number;
  paymentMethod: "Cash";
  currencyMode: "IQD" | "USD" | "Dual";
  usdRate: number; // e.g. 1500
}

interface ReceiptTemplateProps {
  data: ReceiptData;
  widthMode: "80mm" | "58mm";
}

export default function ReceiptTemplate({ data, widthMode }: ReceiptTemplateProps) {
  const is58 = widthMode === "58mm";
  const totalItemsCount = data.items.reduce((acc, item) => acc + item.quantity, 0);

  // Helper formatting for IQD / USD
  const formatMoney = (iqdAmount: number) => {
    const formattedIqd = `${iqdAmount.toLocaleString("en-US")} د.ع`;
    const usdAmount = iqdAmount / data.usdRate;
    const formattedUsd = `$${usdAmount.toFixed(2)}`;

    if (data.currencyMode === "IQD") {
      return formattedIqd;
    }
    if (data.currencyMode === "USD") {
      return formattedUsd;
    }
    return `${formattedIqd} (${formattedUsd})`;
  };

  return (
    <div className="bg-white text-black p-4 font-mono select-none text-right" style={{ width: widthMode, margin: "0 auto", direction: "rtl" }}>
      
      {/* Stylesheet specifically for printing this element */}
      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            margin: 0;
            size: auto;
          }
          body {
            background-color: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
            direction: rtl !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}} />

      {/* Store Information */}
      <div className="text-center space-y-1 flex flex-col items-center">
        <img 
          src="/logo-receipt.png" 
          alt="جُمان للأزياء" 
          className="h-14 w-auto object-contain mx-auto" 
        />
        <p className="text-[9px] leading-tight mt-1 font-bold">تأجير وبيع الألبسة الفاخرة</p>
        <p className="text-[9px] leading-tight">العراق، بغداد، شارع الأميرات</p>
        <p className="text-[9px] leading-tight font-mono" style={{ direction: "ltr" }}>هاتف: +964 770 123 4567</p>
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Invoice Details */}
      <div className="text-[10px] space-y-1">
        <div className="flex justify-between">
          <span>رقم الفاتورة:</span>
          <span className="font-bold font-mono">{data.invoiceId}</span>
        </div>
        <div className="flex justify-between">
          <span>التاريخ والوقت:</span>
          <span className="font-mono">{format(data.date, "yyyy-MM-dd HH:mm:ss")}</span>
        </div>
        <div className="flex justify-between">
          <span>أمين الصندوق:</span>
          <span>{data.cashierName}</span>
        </div>
        <div className="flex justify-between">
          <span>العميل:</span>
          <span className="font-bold">{data.customerName}</span>
        </div>
        {data.customerPhone && (
          <div className="flex justify-between">
            <span>رقم الهاتف:</span>
            <span className="font-mono">{data.customerPhone}</span>
          </div>
        )}
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Items Table Headers */}
      <div className="text-[10px] font-bold">
        {is58 ? (
          <div className="grid grid-cols-12">
            <div className="col-span-6 text-right">الصنف</div>
            <div className="col-span-2 text-center">الكمية</div>
            <div className="col-span-4 text-left">الإجمالي</div>
          </div>
        ) : (
          <div className="grid grid-cols-12">
            <div className="col-span-6 text-right">وصف الصنف</div>
            <div className="col-span-2 text-center">النوع</div>
            <div className="col-span-1 text-center">الكمية</div>
            <div className="col-span-3 text-left">المبلغ</div>
          </div>
        )}
      </div>

      <div className="my-1.5 border-t border-dashed border-black/40"></div>

      {/* Items list */}
      <div className="text-[10px] space-y-2">
        {data.items.map((item, idx) => (
          <div key={idx} className="space-y-0.5">
            {/* Main Item Row */}
            {is58 ? (
              <div className="grid grid-cols-12 font-medium">
                <div className="col-span-6 text-right truncate">{item.name}</div>
                <div className="col-span-2 text-center font-mono">{item.quantity}</div>
                <div className="col-span-4 text-left font-mono">
                  {formatMoney(item.price * item.quantity)}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-12 font-medium">
                <div className="col-span-6 text-right truncate">{item.name}</div>
                <div className="col-span-2 text-center">
                  <span className="text-[8px] border border-black px-1.5 py-0.5 rounded font-bold">
                    {item.type === "rental" ? "إيجار" : "بيع"}
                  </span>
                </div>
                <div className="col-span-1 text-center font-mono">{item.quantity}</div>
                <div className="col-span-3 text-left font-mono">
                  {formatMoney(item.price * item.quantity)}
                </div>
              </div>
            )}

            {/* Sub-details (For Rental periods) */}
            {item.type === "rental" && item.endDate && (
              <div className="pr-3 text-[9px] text-black/80 space-y-0.5 text-right">
                <div className="flex justify-between">
                  <span>↳ مدة الإيجار ({item.durationDays} أيام):</span>
                  <span>حتى تاريخ {format(item.endDate, "yyyy-MM-dd")}</span>
                </div>
                {item.deposit > 0 && (
                  <div className="flex justify-between font-bold text-[8px]">
                    <span>↳ مبلغ التأمين المسترد:</span>
                    <span className="font-mono">{formatMoney(item.deposit * item.quantity)}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Totals Section */}
      <div className="text-[10px] space-y-1">
        <div className="flex justify-between">
          <span>المجموع الفرعي:</span>
          <span className="font-mono">{formatMoney(data.subtotal)}</span>
        </div>
        {data.totalDeposit > 0 && (
          <div className="flex justify-between">
            <span>مبلغ التأمين المحجوز:</span>
            <span className="font-mono">{formatMoney(data.totalDeposit)}</span>
          </div>
        )}
        <div className="flex justify-between text-xs font-black border-t border-dashed border-black pt-1">
          <span>المبلغ الإجمالي المستحق:</span>
          <span className="font-mono text-sm">{formatMoney(data.total)}</span>
        </div>
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Payment Details */}
      <div className="text-[10px] space-y-0.5">
        <div className="flex justify-between font-bold">
          <span>طريقة الدفع:</span>
          <span>نقداً</span>
        </div>
        <div className="flex justify-between">
          <span>إجمالي المبلغ المدفوع:</span>
          <span className="font-bold font-mono">{formatMoney(data.total)}</span>
        </div>
        <div className="flex justify-between">
          <span>عدد الأصناف:</span>
          <span className="font-mono">{totalItemsCount}</span>
        </div>
        <div className="flex justify-between text-[8px] text-black/60">
          <span>سعر الصرف المعتمد:</span>
          <span className="font-mono">1 دولار = {data.usdRate.toLocaleString()} د.ع</span>
        </div>
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Return Policy Notice */}
      <div className="text-[8px] text-center leading-normal space-y-1 px-1">
        <p className="font-bold uppercase">شروط وإرشادات إرجاع الإيجار</p>
        <p>
          يجب إرجاع الفساتين والملابس المؤجرة قبل الساعة 12:00 ظهراً في تاريخ الإرجاع المحدد. أي تأخير يترتب عليه غرامة تأخير يومية بنسبة 15% من سعر الإيجار اليومي للقطعة. أي تلف أو بقع مستعصية يؤدي إلى مصادرة مبلغ التأمين.
        </p>
      </div>

      <div className="my-3 border-t border-dashed border-black"></div>

      {/* Barcode Render */}
      <div className="flex flex-col items-center justify-center space-y-1">
        <div className="flex items-center justify-center h-10 w-fit gap-[1px]">
          {[2,1,3,1,2,2,1,3,2,1,1,3,2,2,1,2,1,3,2,1,2,2,1,3,2,1,1,3].map((w, idx) => (
            <span 
              key={idx} 
              className="h-full bg-black block" 
              style={{ width: `${w}px` }} 
            />
          ))}
        </div>
        <span className="text-[8px] font-mono tracking-widest">*{data.invoiceId}*</span>
      </div>

      <div className="mt-4 text-center text-[9px] font-bold">
        شكراً لتسوقكم في جُمان!
      </div>
    </div>
  );
}
