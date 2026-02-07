import React, { useState, useEffect } from 'react';
import { Icons } from './Icons';
import { Task, Priority } from '../types';

interface CalendarStripProps {
  currentDate: Date;
  onSelectDate: (date: Date) => void;
  tasks: Task[];
}

export const CalendarStrip: React.FC<CalendarStripProps> = ({ currentDate, onSelectDate, tasks }) => {
  // State to track the start of the currently visible week
  const [visibleStartDate, setVisibleStartDate] = useState(new Date(currentDate));

  // Initialize visible start date based on current date
  useEffect(() => {
    const start = new Date(currentDate);
    const day = start.getDay();
    const diff = start.getDate() - day;
    start.setDate(diff);
  }, []);

  // Helper to get the start of the week for any date
  const getStartOfWeek = (date: Date) => {
    const d = new Date(date);
    const day = d.getDay();
    const diff = d.getDate() - day;
    d.setDate(diff);
    return d;
  };

  const currentWeekStart = getStartOfWeek(visibleStartDate);

  // Generate the 7 days for the visible week
  const weekDays = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(currentWeekStart);
    d.setDate(currentWeekStart.getDate() + i);
    return d;
  });

  const isSameDay = (d1: Date, d2: Date) =>
    d1.getDate() === d2.getDate() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getFullYear() === d2.getFullYear();

  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  const navigateWeek = (direction: 'prev' | 'next') => {
    const newStart = new Date(visibleStartDate);
    newStart.setDate(visibleStartDate.getDate() + (direction === 'next' ? 7 : -7));
    setVisibleStartDate(newStart);
  };

  const jumpToToday = () => {
    const today = new Date();
    setVisibleStartDate(today);
    onSelectDate(today);
  };

  const getPriorityColor = (dayTasks: Task[]) => {
    if (dayTasks.length === 0) return null;

    const hasHigh = dayTasks.some(t => t.priority === Priority.HIGH && !t.completed);
    const hasMedium = dayTasks.some(t => t.priority === Priority.MEDIUM && !t.completed);
    const hasLow = dayTasks.some(t => t.priority === Priority.LOW && !t.completed);

    if (hasHigh) return 'bg-red-500';
    if (hasMedium) return 'bg-yellow-500';
    if (hasLow) return 'bg-blue-500';

    return 'bg-gray-300';
  };

  return (
    <div className="bg-white dark:bg-surface-dark rounded-3xl p-6 shadow-sm border border-gray-100 dark:border-gray-800">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
          {currentWeekStart.toLocaleString('default', { month: 'long', year: 'numeric' })}
          {currentWeekStart.getMonth() !== weekDays[6].getMonth() && (
            <span className="text-gray-400"> - {weekDays[6].toLocaleString('default', { month: 'long', year: 'numeric' })}</span>
          )}
        </h2>
        <div className="flex gap-2">
          <button
            onClick={() => navigateWeek('prev')}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-colors"
          >
            <Icons.ChevronLeft size={20} />
          </button>
          <button
            onClick={jumpToToday}
            className="px-3 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-xs font-bold text-primary transition-colors"
          >
            Today
          </button>
          <button
            onClick={() => navigateWeek('next')}
            className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-gray-100 dark:hover:bg-white/10 text-gray-600 dark:text-gray-300 transition-colors"
          >
            <Icons.ChevronRight size={20} />
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-2">
        {weekDays.map((date, index) => {
          const isSelected = isSameDay(date, currentDate);
          const isToday = isSameDay(date, new Date());

          const dayTasks = tasks.filter(t => isSameDay(new Date(t.date), date));
          const dotColor = getPriorityColor(dayTasks);

          return (
            <div
              key={index}
              onClick={() => onSelectDate(date)}
              className={`flex flex-col items-center gap-2 p-3 rounded-2xl cursor-pointer transition-all duration-200 relative overflow-hidden group
                ${isSelected
                  ? 'bg-primary text-white shadow-lg shadow-primary/25 scale-105'
                  : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-400 dark:text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
                }
              `}
            >
              <span className={`text-xs font-medium z-10 ${isSelected ? 'text-white/90' : isToday ? 'text-primary font-bold' : ''}`}>
                {days[date.getDay()]}
              </span>
              <span className={`text-lg font-bold z-10 ${isSelected ? 'text-white' : isToday ? 'text-gray-900 dark:text-white' : 'text-gray-900 dark:text-white'}`}>
                {date.getDate()}
              </span>

              {/* Priority Dot */}
              {!isSelected && dotColor && (
                <div className={`w-1.5 h-1.5 rounded-full ${dotColor} mt-1`} />
              )}
              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white mt-1 z-10"></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
};