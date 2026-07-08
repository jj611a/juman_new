"use client";

import React, { useState } from "react";
import { 
  format, 
  addMonths, 
  subMonths, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  isSameDay, 
  isBefore, 
  isAfter, 
  addDays, 
  differenceInDays,
  startOfToday
} from "date-fns";
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon, Info } from "lucide-react";

interface DateRange {
  start: Date | null;
  end: Date | null;
}

interface BookingCalendarProps {
  dailyRate: number;
  securityDeposit: number;
  // Booked ranges that should be disabled to prevent double bookings
  existingBookings?: { start: Date; end: Date }[];
  onSelectRange?: (range: DateRange) => void;
}

export default function BookingCalendar({
  dailyRate,
  securityDeposit,
  existingBookings = [],
  onSelectRange
}: BookingCalendarProps) {
  const today = startOfToday();
  const [currentMonth, setCurrentMonth] = useState(today);
  const [selectedRange, setSelectedRange] = useState<DateRange>({ start: null, end: null });
  const [hoveredDate, setHoveredDate] = useState<Date | null>(null);

  // Month navigation handlers
  const nextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));
  const prevMonth = () => {
    if (isAfter(startOfMonth(currentMonth), today)) {
      setCurrentMonth(subMonths(currentMonth, 1));
    }
  };

  // Calendar calculations
  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const daysInMonth = eachDayOfInterval({ start: monthStart, end: monthEnd });

  // Get weekday offset (0 = Sunday, 1 = Monday, etc.)
  const startDayOfWeek = monthStart.getDay();
  const emptyDaysPrefix = Array.from({ length: startDayOfWeek });

  // Helper check if a date is booked
  const isDateBooked = (date: Date) => {
    return existingBookings.some((booking) => {
      // Allow start/end day transitions if booking rules allow, 
      // but standard rule is fully blocked during the interval
      return (
        (isAfter(date, booking.start) && isBefore(date, booking.end)) ||
        isSameDay(date, booking.start) ||
        isSameDay(date, booking.end)
      );
    });
  };

  // Helper check if date is in the past
  const isDatePast = (date: Date) => {
    return isBefore(date, today);
  };

  // Helper check if selecting a specific end date would overlap an existing booking
  const wouldRangeOverlapBookings = (start: Date, end: Date) => {
    return existingBookings.some((booking) => {
      return (
        (isBefore(start, booking.end) && isAfter(end, booking.start)) ||
        isSameDay(start, booking.start) ||
        isSameDay(end, booking.end)
      );
    });
  };

  // Day selection logic
  const handleDayClick = (date: Date) => {
    if (isDatePast(date) || isDateBooked(date)) return;

    const { start, end } = selectedRange;

    // Case 1: No selection, or selection is complete -> start new selection
    if (!start || (start && end)) {
      const newRange = { start: date, end: null };
      setSelectedRange(newRange);
      if (onSelectRange) onSelectRange(newRange);
      return;
    }

    // Case 2: Start exists, choosing end date
    if (start && !end) {
      // If clicked date is before start date, treat it as the new start date
      if (isBefore(date, start)) {
        const newRange = { start: date, end: null };
        setSelectedRange(newRange);
        if (onSelectRange) onSelectRange(newRange);
        return;
      }

      // Verify that the chosen range doesn't cross/overlap existing bookings
      if (wouldRangeOverlapBookings(start, date)) {
        // Invalid range, reset start to clicked date
        const newRange = { start: date, end: null };
        setSelectedRange(newRange);
        if (onSelectRange) onSelectRange(newRange);
        return;
      }

      const newRange = { start, end: date };
      setSelectedRange(newRange);
      if (onSelectRange) onSelectRange(newRange);
    }
  };

  // Range styling calculations
  const isDaySelectedStart = (date: Date) => selectedRange.start && isSameDay(date, selectedRange.start);
  const isDaySelectedEnd = (date: Date) => selectedRange.end && isSameDay(date, selectedRange.end);
  
  const isDayInRange = (date: Date) => {
    const { start, end } = selectedRange;
    if (start && end) {
      return isAfter(date, start) && isBefore(date, end);
    }
    // Handle hover preview state when start is chosen but end is not
    if (start && !end && hoveredDate) {
      if (isBefore(hoveredDate, start)) return false;
      // Do not preview overlap ranges
      if (wouldRangeOverlapBookings(start, hoveredDate)) return false;
      return isAfter(date, start) && isBefore(date, hoveredDate);
    }
    return false;
  };

  // Pricing calculations
  const rentalDays = selectedRange.start && selectedRange.end 
    ? differenceInDays(selectedRange.end, selectedRange.start) + 1 
    : 0;
  
  const rentalCost = rentalDays * dailyRate;
  const totalCost = rentalCost + securityDeposit;

  return (
    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 bg-card text-card-foreground p-6 rounded-lg shadow-sm border border-border transition-all">
      {/* Calendar Area */}
      <div className="lg:col-span-8 flex flex-col">
        {/* Month selector header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <CalendarIcon className="h-5 w-5 text-primary" />
            <h3 className="font-semibold text-lg">
              {format(currentMonth, "MMMM yyyy")}
            </h3>
          </div>
          <div className="flex gap-1">
            <button
              onClick={prevMonth}
              disabled={isSameDay(startOfMonth(currentMonth), startOfMonth(today))}
              className="p-2 rounded-md border border-border hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={nextMonth}
              className="p-2 rounded-md border border-border hover:bg-muted transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Weekday headers */}
        <div className="grid grid-cols-7 text-center text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
          <div>Sun</div>
          <div>Mon</div>
          <div>Tue</div>
          <div>Wed</div>
          <div>Thu</div>
          <div>Fri</div>
          <div>Sat</div>
        </div>

        {/* Day Grid */}
        <div className="grid grid-cols-7 gap-1">
          {/* Pad prefix */}
          {emptyDaysPrefix.map((_, i) => (
            <div key={`empty-${i}`} className="aspect-square" />
          ))}

          {/* Days in Month */}
          {daysInMonth.map((date) => {
            const isBooked = isDateBooked(date);
            const isPast = isDatePast(date);
            const isStart = isDaySelectedStart(date);
            const isEnd = isDaySelectedEnd(date);
            const inRange = isDayInRange(date);
            const isHovered = hoveredDate && isSameDay(date, hoveredDate);

            // Conditional CSS classes
            let dayStyles = "aspect-square flex items-center justify-center text-sm font-medium rounded-md cursor-pointer transition-all relative ";

            if (isPast || isBooked) {
              dayStyles += "text-muted-foreground/40 line-through cursor-not-allowed bg-muted/20";
            } else if (isStart || isEnd) {
              dayStyles += "bg-primary text-primary-foreground shadow-sm scale-105 z-10 font-bold";
            } else if (inRange) {
              dayStyles += "bg-primary/10 text-primary hover:bg-primary/20";
            } else {
              dayStyles += "hover:bg-muted text-foreground";
            }

            return (
              <div
                key={date.toString()}
                onClick={() => handleDayClick(date)}
                onMouseEnter={() => !isPast && !isBooked && setHoveredDate(date)}
                onMouseLeave={() => setHoveredDate(null)}
                className={dayStyles}
              >
                <span>{date.getDate()}</span>
                {isBooked && (
                  <span className="absolute bottom-1 w-1.5 h-1.5 bg-destructive rounded-full" title="Booked" />
                )}
              </div>
            );
          })}
        </div>

        {/* Calendar Legend */}
        <div className="flex gap-4 mt-6 text-xs text-muted-foreground flex-wrap">
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-primary rounded-sm" />
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-primary/15 rounded-sm border border-primary/20" />
            <span>Rental Period</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="w-3 h-3 bg-muted border border-border rounded-sm relative flex items-center justify-center">
              <span className="w-1 h-1 bg-destructive rounded-full" />
            </span>
            <span>Booked / Unavailable</span>
          </div>
        </div>
      </div>

      {/* Booking Details Sidebar */}
      <div className="lg:col-span-4 flex flex-col justify-between border-t lg:border-t-0 lg:border-l border-border pt-6 lg:pt-0 lg:pl-6">
        <div>
          <h4 className="font-semibold text-base mb-4 text-foreground">Rental Summary</h4>
          
          <div className="space-y-4 mb-6">
            <div>
              <span className="text-xs text-muted-foreground uppercase tracking-wider block">Duration</span>
              <div className="text-sm font-medium mt-1">
                {selectedRange.start ? (
                  <>
                    {format(selectedRange.start, "MMM dd, yyyy")}
                    {selectedRange.end ? ` — ${format(selectedRange.end, "MMM dd, yyyy")}` : " (Select end date)"}
                  </>
                ) : (
                  <span className="text-muted-foreground italic">Select rental dates</span>
                )}
              </div>
            </div>

            {rentalDays > 0 && (
              <div className="bg-muted/40 p-3 rounded-md border border-border/50 text-xs text-muted-foreground flex gap-2">
                <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                <span>
                  Standard return time is before 12:00 PM on the end date. Dry cleaning is included in your daily rate.
                </span>
              </div>
            )}
          </div>

          {/* Pricing breakdown */}
          <div className="space-y-2.5 border-t border-border pt-4">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Daily rate</span>
              <span className="font-medium">${dailyRate.toFixed(2)}</span>
            </div>
            
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Days selected</span>
              <span className="font-medium">{rentalDays} days</span>
            </div>

            {rentalDays > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Rental fee</span>
                <span className="font-medium">${rentalCost.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Security deposit (refundable)</span>
              <span className="font-medium">${securityDeposit.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Total Cost */}
        <div className="border-t border-border pt-4 mt-6">
          <div className="flex justify-between items-baseline mb-4">
            <span className="font-semibold text-base">Total Due Now</span>
            <span className="font-bold text-2xl text-primary">${totalCost.toFixed(2)}</span>
          </div>

          <button
            disabled={rentalDays === 0}
            className="w-full py-3 px-4 bg-primary text-primary-foreground font-semibold rounded-md shadow hover:bg-primary/95 disabled:opacity-30 disabled:hover:bg-primary disabled:cursor-not-allowed transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <span>Proceed to Reservation</span>
          </button>
        </div>
      </div>
    </div>
  );
}
