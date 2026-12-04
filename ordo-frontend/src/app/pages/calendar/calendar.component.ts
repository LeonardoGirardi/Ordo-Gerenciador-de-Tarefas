import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { isSameDay, toIsoDate } from '../../core/utils/date.util';

export interface CalendarDay {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

const DAYS_IN_GRID = 42; // six weeks, so the grid never changes height

@Component({
  selector: 'app-calendar',
  standalone: true,
  templateUrl: './calendar.component.html',
  styleUrls: ['./calendar.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarComponent {
  private readonly router = inject(Router);

  readonly monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
  ] as const;

  readonly dayNames = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'] as const;

  readonly today = new Date();
  private readonly viewMonth = signal(new Date(this.today.getFullYear(), this.today.getMonth(), 1));

  readonly monthLabel = computed(() => {
    const month = this.viewMonth();
    return `${this.monthNames[month.getMonth()]} ${month.getFullYear()}`;
  });

  /**
   * Grouped into weeks in the component rather than sliced in the template,
   * which keeps the markup a plain nested loop.
   */
  readonly weeks = computed<CalendarDay[][]>(() => {
    const month = this.viewMonth();
    const year = month.getFullYear();
    const monthIndex = month.getMonth();
    const leadingBlanks = new Date(year, monthIndex, 1).getDay();

    const days: CalendarDay[] = [];
    for (let offset = 0; offset < DAYS_IN_GRID; offset += 1) {
      // Day 1 - leadingBlanks lands on the right day of the previous month,
      // and Date normalises any overflow past the end of the month.
      const date = new Date(year, monthIndex, offset - leadingBlanks + 1);
      days.push({
        date,
        dayNumber: date.getDate(),
        isCurrentMonth: date.getMonth() === monthIndex,
        isToday: isSameDay(date, this.today),
      });
    }

    return Array.from({ length: DAYS_IN_GRID / 7 }, (_, week) =>
      days.slice(week * 7, week * 7 + 7),
    );
  });

  previousMonth(): void {
    this.shiftMonth(-1);
  }

  nextMonth(): void {
    this.shiftMonth(1);
  }

  goToToday(): void {
    this.viewMonth.set(new Date(this.today.getFullYear(), this.today.getMonth(), 1));
  }

  dayButtonClass(day: CalendarDay): string {
    if (day.isToday) return 'btn day-btn btn-primary';
    if (day.isCurrentMonth) return 'btn day-btn btn-outline-secondary';
    return 'btn day-btn btn-outline-light text-muted';
  }

  openDay(day: CalendarDay): void {
    void this.router.navigate(['/kanban'], { queryParams: { date: toIsoDate(day.date) } });
  }

  private shiftMonth(delta: number): void {
    const current = this.viewMonth();
    this.viewMonth.set(new Date(current.getFullYear(), current.getMonth() + delta, 1));
  }
}
