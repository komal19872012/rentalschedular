import {
  Component,
  computed,
  effect,
  signal,
  HostListener,
} from "@angular/core";
import { CommonModule } from "@angular/common";

type Slot = { time: string; disabled?: boolean };
type Day = { date: Date; key: string; slots: Slot[] };

const addDays = (d: Date, i: number): Date => {
  const nd = new Date(d);
  nd.setDate(d.getDate() + i);
  nd.setHours(0, 0, 0, 0);
  return nd;
};

const dateKey = (d: Date): string => {
  return d.toISOString().slice(0, 10);
};

@Component({
  selector: "app-schedule-card",
  standalone: true,
  imports: [CommonModule],
  templateUrl: "./schedule-card.component.html",
  styleUrls: ["./schedule-card.component.scss"],
})
export class ScheduleCardComponent {
  tz = signal<"EDT" | "EST">("EDT");
  today = new Date();

  private availability = new Map<string, Slot[]>(
    Array.from({ length: 30 }).map((_, i) => {
      const d = addDays(this.today, i);
      const isWeekend = [0, 6].includes(d.getDay());
      const slots: Slot[] = isWeekend
        ? [{ time: "11:30 AM" }, { time: "3:00 PM" }]
        : [
            "9:00 AM",
            "10:00 AM",
            "11:00 AM",
            "11:30 AM",
            "2:00 PM",
            "2:30 PM",
            "3:00 PM",
            "5:00 PM",
          ].map((t) => ({ time: t }));
      const none = d.getDate() % 11 === 0;
      return [dateKey(d), none ? [] : slots];
    })
  );

  days = computed<Day[]>(() =>
    Array.from({ length: 30 }).map((_, i) => {
      const d = addDays(this.today, i);
      const key = dateKey(d);
      return { date: d, key, slots: this.availability.get(key) ?? [] };
    })
  );

  // earliestDay = computed<Day | null>(() => {
  //   for (let i = 0; i < 5; i++) {
  //     const d = this.days()[i];
  //     if (d && d.slots.length) return d;
  //   }
  //   return this.days().find((d) => d.slots.length) ?? null;
  // });

  earliestDay = computed<Day | null>(() => {
    const tomorrow = addDays(this.today, 1); // always tomorrow
    const key = dateKey(tomorrow);
    return this.days().find((d) => d.key === key) ?? null;
  });

  currentDayKey = signal<string | null>(null);
  selectedTime = signal<string | null>(null);

  showMore = signal(false);
  moreDates = computed<Day[]>(() => {
    const e = this.earliestDay();
    if (!e) return [];
    return this.days()
      .filter((d) => d.date.getTime() > e.date.getTime())
      .slice(0, 14);
  });

  constructor() {
    effect(() => {
      const e = this.earliestDay();
      if (e && !this.currentDayKey()) this.currentDayKey.set(e.key);
    });
    effect(() => {
      this.currentDayKey();
      this.selectedTime.set(null);
    });
    effect(() => {
      const _key = this.currentDayKey(); // track date changes
      const slots = this.slots;
      const selected = this.selectedTime();

      // If no selection yet OR selection is not in the new day's slots → pick first
      if (!selected || !slots.some((s) => s.time === selected)) {
        this.selectedTime.set(slots.length ? slots[0].time : null);
      }
    });
  }

  ngAfterViewInit() {
    // Place in your main JS file, e.g., app.js
    window.alert = function (message) {
      document.getElementById("custom-alert-message")!.textContent = message;
      document.getElementById("custom-alert")!.style.display = "flex";
    };
  }

  get formattedDate(): string {
    const d =
      this.currentDay()?.date ??
      this.earliestDay()?.date ??
      addDays(this.today, 1); // fallback = tomorrow

    return d.toLocaleDateString("en-US", {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }

  /** Preferred reference day = suggestedDay (if you added it) else earliestDay */
  private get preferredKey(): string | null {
    // If you added `suggestedDay`, prefer that; otherwise use earliestDay
    const suggested = (this as any).suggestedDay?.();
    if (suggested?.key) return suggested.key;
    const e = this.earliestDay();
    return e ? e.key : null;
  }

  /** Reset the calendar back to the preferred day (earliest/suggested) */
  resetToPreferredDay(): void {
    const key = this.preferredKey; // suggested or earliest, per your logic
    if (key) {
      this.currentDayKey.set(key);
      this.selectedTime.set(null); // effect will auto-pick first slot
    }
    document.getElementById('custom-alert')!.style.display='none'
  }

  /** Show green “Earliest Available” pill only when we are on the preferred day */
  isViewingEarliest(): boolean {
    const pk = this.preferredKey;
    return !!(pk && this.currentDayKey() === pk);
  }

  // isViewingEarliest(): boolean {
  //   return !!(
  //     this.earliestDay() && this.currentDayKey() === this.earliestDay()!.key
  //   );
  // }

  currentDay(): Day | null {
    const key = this.currentDayKey();
    return key ? this.days().find((d) => d.key === key) ?? null : null;
  }

  get slots(): Slot[] {
    return this.currentDay()?.slots ?? [];
  }

  selectTime(t: string, disabled?: boolean) {
    if (!disabled) this.selectedTime.set(t);
  }

  chooseDate(key: string) {
    this.currentDayKey.set(key);
    this.showMore.set(false);
    this.selectedTime.set(null); // let the effect pick the first slot
  }

  toggleMore() {
    this.showMore.set(!this.showMore());
  }

  // Close the dates popover when clicking anywhere outside of it or its toggle button
  @HostListener("document:click", ["$event"])
  onDocumentClick(event: MouseEvent) {
    if (!this.showMore()) return;
    const target = event.target as Node | null;
    const popoverEl = document.getElementById("more-dates-popover");
    const toggleBtn = document.querySelector(
      '[aria-controls="more-dates-popover"]'
    );

    const clickedInsidePopover = !!(
      popoverEl &&
      target &&
      popoverEl.contains(target)
    );
    const clickedToggleBtn = !!(
      toggleBtn &&
      target &&
      toggleBtn.contains(target)
    );

    if (!clickedInsidePopover && !clickedToggleBtn) {
      this.showMore.set(false);
    }
  }

  // Also close on Escape key
  @HostListener("document:keydown.escape")
  onEscape() {
    if (this.showMore()) this.showMore.set(false);
  }

  confirm() {
    if (this.selectedTime())
      alert(
        `Scheduled ${
          this.formattedDate
        } at ${this.selectedTime()} (${this.tz()})`
      );
  }
}

// import { Component, computed, effect, signal } from "@angular/core";
// import { CommonModule } from "@angular/common";

// type Slot = { time: string; disabled?: boolean };
// type Day = { date: Date; key: string; slots: Slot[] };

// function addDays(d: Date, i: number): Date {
//   const nd = new Date(d);
//   nd.setDate(d.getDate() + i);
//   nd.setHours(0, 0, 0, 0);
//   return nd;
// }
// function dateKey(d: Date): string {
//   return d.toISOString().slice(0, 10);
// }

// @Component({
//   selector: "app-schedule-card",
//   standalone: true,
//   imports: [CommonModule],
//   templateUrl: "./schedule-card.component.html",
//   styleUrls: ["./schedule-card.component.scss"],
// })
// export class ScheduleCardComponent {
//   tz = signal<"EDT" | "EST">("EDT");
//   today = new Date();

//   /** Mock availability for 30 days. Replace with your API results if needed. */
//   private availability = new Map<string, Slot[]>(
//     Array.from({ length: 30 }).map((_, i) => {
//       const d = addDays(this.today, i);
//       const isWeekend = [0, 6].includes(d.getDay());
//       const slots: Slot[] = isWeekend
//         ? [{ time: "11:30 AM" }, { time: "3:00 PM" }]
//         : [
//             "9:00 AM",
//             "10:00 AM",
//             "11:00 AM",
//             "11:30 AM",
//             "2:00 PM",
//             "2:30 PM",
//             "3:00 PM",
//             "5:00 PM",
//           ].map((t) => ({ time: t }));
//       const none = d.getDate() % 11 === 0; // some days empty for realism
//       return [dateKey(d), none ? [] : slots];
//     })
//   );

//   /** All days we show (today + 29). */
//   days = computed<Day[]>(() =>
//     Array.from({ length: 30 }).map((_, i) => {
//       const d = addDays(this.today, i);
//       const key = dateKey(d);
//       return { date: d, key, slots: this.availability.get(key) ?? [] };
//     })
//   );

//   /** We store the randomly suggested day KEY once so it doesn't change on reactivity. */
//   private suggestedKey = signal<string | null>(null);

//   /** Find a random available day in the next 10 days (tomorrow..+10). */
//   private pickRandomSuggested(): Day | null {
//     const window = this.days()
//       .slice(1, 11) // 1..10 (skip today)
//       .filter((d) => d.slots.length > 0);
//     if (window.length) {
//       const i = Math.floor(Math.random() * window.length);
//       return window[i];
//     }
//     // fallback: any available day after the 10-day window (random)
//     const later = this.days()
//       .slice(11)
//       .filter((d) => d.slots.length > 0);
//     if (later.length) {
//       const j = Math.floor(Math.random() * later.length);
//       return later[j];
//     }
//     return null; // no availability at all
//   }

//   /** The suggested (random) day object derived from suggestedKey. */
//   suggestedDay = computed<Day | null>(() => {
//     const key = this.suggestedKey();
//     if (!key) return null;
//     return this.days().find((d) => d.key === key) ?? null;
//   });

//   /** Current UI-selected day key (defaults to suggested on load). */
//   currentDayKey = signal<string | null>(null);

//   /** Selected time slot for the current day. */
//   selectedTime = signal<string | null>(null);

//   /** Show-More-Dates popover toggle and its list (strictly after suggested). */
//   showMore = signal(false);
//   moreDates = computed<Day[]>(() => {
//     const s = this.suggestedDay();
//     if (!s) return [];
//     return this.days()
//       .filter((d) => d.date.getTime() > s.date.getTime())
//       .slice(0, 14);
//   });

//   constructor() {
//     // Initialize the random suggestion ONCE, then default current day to it.
//     effect(() => {
//       if (!this.suggestedKey()) {
//         const s = this.pickRandomSuggested();
//         if (s) this.suggestedKey.set(s.key);
//       }
//       if (!this.currentDayKey() && this.suggestedKey()) {
//         this.currentDayKey.set(this.suggestedKey()!);
//       }
//     });

//     // Clear selected time when changing the current day.
//     effect(() => {
//       this.currentDayKey();
//       this.selectedTime.set(null);
//     });
//   }

//   /** Formatted date for the header. */
//   get formattedDate(): string {
//     const d =
//       this.currentDay()?.date ?? this.suggestedDay()?.date ?? this.today;
//     return d.toLocaleDateString("en-US", {
//       weekday: "long",
//       month: "long",
//       day: "numeric",
//       year: "numeric",
//     });
//   }

//   /** Helpers for template bindings. */
//   currentDay(): Day | null {
//     const key = this.currentDayKey();
//     return key ? this.days().find((d) => d.key === key) ?? null : null;
//   }
//   get slots(): Slot[] {
//     return this.currentDay()?.slots ?? [];
//   }

//   /** Keep this name if the template shows "Earliest Available" pill. */
//   isViewingEarliest(): boolean {
//     const s = this.suggestedDay();
//     return !!(s && this.currentDayKey() === s.key);
//   }

//   /** UI actions. */
//   selectTime(t: string, disabled?: boolean) {
//     if (!disabled) this.selectedTime.set(t);
//   }
//   chooseDate(key: string) {
//     this.currentDayKey.set(key);
//     this.showMore.set(false);
//   }

//   toggleMore() {
//     this.showMore.set(!this.showMore());
//   }

//   confirm() {
//     if (this.selectedTime()) {
//       alert(
//         `Scheduled ${
//           this.formattedDate
//         } at ${this.selectedTime()} (${this.tz()})`
//       );
//     }
//   }
// }
