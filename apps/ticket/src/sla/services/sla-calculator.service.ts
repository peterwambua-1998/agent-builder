import { Injectable, Logger } from '@nestjs/common';

@Injectable()
export class SLACalculatorService {
    private readonly logger = new Logger(SLACalculatorService.name);

    /**
     * Calculate due date based on SLA minutes, business hours, and holidays
     */
    async calculateDueDate(
        startDate: Date,
        slaMinutes: number,
        businessHours: {
            enabled: boolean;
            startTime: string; // HH:mm
            endTime: string;
            timezone: string;
        },
        excludeWeekends: boolean,
        excludeHolidays: boolean
    ): Promise<Date> {
        if (!businessHours?.enabled) {
            // Simple calculation: just add minutes
            return new Date(startDate.getTime() + slaMinutes * 60000);
        }

        return this.calculateBusinessHoursDueDate(
            startDate,
            slaMinutes,
            businessHours,
            excludeWeekends,
            excludeHolidays
        );
    }

    /**
     * Calculate due date respecting business hours
     */
    private calculateBusinessHoursDueDate(
        startDate: Date,
        slaMinutes: number,
        businessHours: {
            enabled: boolean;
            startTime: string;
            endTime: string;
            timezone: string;
        },
        excludeWeekends: boolean,
        excludeHolidays: boolean
    ): Date {
        let currentDate = new Date(startDate);
        let remainingMinutes = slaMinutes;
        const [startHour, startMinute] = businessHours.startTime
            .split(':')
            .map(Number);
        const [endHour, endMinute] = businessHours.endTime
            .split(':')
            .map(Number);

        while (remainingMinutes > 0) {
            const dayOfWeek = currentDate.getDay();
            const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

            // Skip weekends if configured
            if (isWeekend && excludeWeekends) {
                currentDate = this.getNextBusinessDay(currentDate);
                continue;
            }

            // Skip holidays if configured (simplified - in production would check holiday calendar)
            if (excludeHolidays && this.isHoliday(currentDate)) {
                currentDate = this.getNextBusinessDay(currentDate);
                continue;
            }

            // Calculate minutes available in current day
            const dayStartTime = new Date(currentDate);
            dayStartTime.setHours(startHour, startMinute, 0, 0);

            const dayEndTime = new Date(currentDate);
            dayEndTime.setHours(endHour, endMinute, 0, 0);

            // If current time is before business hours start, move to start of business hours
            if (currentDate < dayStartTime) {
                currentDate = new Date(dayStartTime);
            }

            // If current time is after business hours end, move to next business day
            if (currentDate >= dayEndTime) {
                currentDate = this.getNextBusinessDay(currentDate);
                continue;
            }

            // Calculate minutes until end of business hours
            const minutesUntilEnd = Math.floor(
                (dayEndTime.getTime() - currentDate.getTime()) / 60000
            );

            if (minutesUntilEnd >= remainingMinutes) {
                // SLA will complete during business hours
                currentDate = new Date(
                    currentDate.getTime() + remainingMinutes * 60000
                );
                remainingMinutes = 0;
            } else {
                // SLA extends beyond today's business hours
                remainingMinutes -= minutesUntilEnd;
                currentDate = this.getNextBusinessDay(new Date(dayEndTime));
            }
        }

        return currentDate;
    }

    /**
     * Get next business day
     */
    private getNextBusinessDay(date: Date): Date {
        const nextDay = new Date(date);
        nextDay.setDate(nextDay.getDate() + 1);
        nextDay.setHours(0, 0, 0, 0);

        // If next day is weekend, skip to Monday
        const dayOfWeek = nextDay.getDay();
        if (dayOfWeek === 0) {
            nextDay.setDate(nextDay.getDate() + 1); // Skip Sunday
        } else if (dayOfWeek === 6) {
            nextDay.setDate(nextDay.getDate() + 2); // Skip Saturday and Sunday
        }

        return nextDay;
    }

    /**
     * Check if date is a holiday (simplified - in production would use holiday calendar)
     */
    private isHoliday(date: Date): boolean {
        // Simplified holiday check - in production would query holiday calendar
        const month = date.getMonth();
        const day = date.getDate();

        // US holidays (simplified)
        const holidays = [
            { month: 0, day: 1 }, // New Year
            { month: 11, day: 25 } // Christmas
        ];

        return holidays.some((h) => h.month === month && h.day === day);
    }

    /**
     * Calculate time remaining until due date
     */
    async calculateTimeRemaining(
        dueDate: Date,
        isPaused: boolean
    ): Promise<number> {
        const now = new Date();
        if (isPaused) {
            // Return 0 time remaining when paused
            return 0;
        }
        return Math.max(
            0,
            Math.floor((dueDate.getTime() - now.getTime()) / 60000)
        );
    }

    /**
     * Calculate percentage of SLA remaining
     */
    async calculatePercentageRemaining(
        startDate: Date,
        dueDate: Date,
        currentDate: Date
    ): Promise<number> {
        const totalDuration = dueDate.getTime() - startDate.getTime();
        const elapsed = currentDate.getTime() - startDate.getTime();
        return Math.max(
            0,
            Math.min(100, 100 - (elapsed / totalDuration) * 100)
        );
    }
}
