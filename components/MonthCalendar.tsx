import React, { useState, useEffect } from 'react';
import { Icons } from './Icons';
import { Task, Category, Priority } from '../types';
import { TaskItem } from './TaskItem';

interface MonthCalendarProps {
  currentDate: Date;
  tasks: Task[];
  onNavigate: (date: Date) => void;
  onToggle: (id: string) => void;
  onClick: (task: Task) => void;
}

export const MonthCalendar: React.FC<MonthCalendarProps> = ({
  currentDate,
  tasks,
  onNavigate,
  onToggle,
  onClick
}) => {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [isMobileModalOpen, setIsMobileModalOpen] = useState(false);

  // Sync selected date with prop when it changes significantly (e.g. month change from outside)
  useEffect(() => {
    // Optional: if we want to reset selected date when month changes
  }, [currentDate]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Get days in month
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstDayOfMonth = new Date(year, month, 1).getDay(); // 0 is Sunday

  // Generate calendar grid
  const days = [];
  // Empty slots for previous month
  for (let i = 0; i < firstDayOfMonth; i++) {
    days.push(null);
  }
  // Days of current month
  for (let i = 1; i <= daysInMonth; i++) {
    days.push(i);
  }

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  // Helper to filter tasks for a specific day
  const getTasksForDay = (day: number) => {
    return tasks.filter(task => {
      const taskDate = new Date(task.date);
      return (
        taskDate.getDate() === day &&
        taskDate.getMonth() === month &&
        taskDate.getFullYear() === year
      );
    });
  };

  const getPriorityColor = (dayTasks: Task[]) => {
    if (dayTasks.length === 0) return null;

    const hasHigh = dayTasks.some(t => t.priority === Priority.HIGH && !t.completed);
    const hasMedium = dayTasks.some(t => t.priority === Priority.MEDIUM && !t.completed);
    const hasLow = dayTasks.some(t => t.priority === Priority.LOW && !t.completed);

    if (hasHigh) return 'bg-red-500';
    if (hasMedium) return 'bg-yellow-500';
    if (hasLow) return 'bg-blue-500';

    // Fallback if all are completed or no priority found
    return 'bg-gray-300';
  };

  const selectedDateTasks = tasks.filter(task => {
    const d = new Date(task.date);
    return (
      d.getDate() === selectedDate.getDate() &&
      d.getMonth() === selectedDate.getMonth() &&
      d.getFullYear() === selectedDate.getFullYear()
    );
  });

  const handleDateClick = (day: number) => {
    const newDate = new Date(year, month, day);
    setSelectedDate(newDate);

    // Check if mobile view (primitive check, real app might use useMediaQuery)
    if (window.innerWidth < 1024) {
      setIsMobileModalOpen(true);
    }
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    newDate.setMonth(currentDate.getMonth() + (direction === 'next' ? 1 : -1));
    onNavigate(newDate);
  };

  const isSelected = (day: number) => {
    return selectedDate.getDate() === day && selectedDate.getMonth() === month && selectedDate.getFullYear() === year;
  };

  // --- Components ---

  const CalendarGridMobile = () => (
    <div className="bg-surface-light dark:bg-surface-dark rounded-3xl p-4 shadow-sm border border-gray-50 dark:border-gray-800">
      <div className="grid grid-cols-7 mb-2">
        {weekDays.map(day => (
          <div key={day} className="text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest py-2">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-2">
        {days.map((day, index) => {
          const dayTasks = day ? getTasksForDay(day) : [];
          const priorityColor = getPriorityColor(dayTasks);

          return (
            <div key={index} className="h-12 flex flex-col items-center justify-center relative group">
              {day ? (
                <>
                  <button
                    onClick={() => handleDateClick(day)}
                    className={`w-8 h-8 flex items-center justify-center rounded-full text-sm font-medium transition-colors
                    ${day === currentDate.getDate()
                        ? 'bg-primary text-white font-bold shadow-md shadow-primary/30'
                        : 'text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-white/10'}`
                    }>
                    {day}
                  </button>
                  {priorityColor && day !== currentDate.getDate() && (
                    <div className={`w-1 h-1 rounded-full ${priorityColor} mt-1`}></div>
                  )}
                  {day === currentDate.getDate() && <div className="w-1 h-1 bg-white rounded-full mt-1"></div>}
                </>
              ) : (
                <span className="text-gray-300 dark:text-gray-600 text-sm"></span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );

  const CalendarGridDesktop = () => (
    <div className="flex-1 flex flex-col h-full bg-surface-light dark:bg-surface-dark rounded-3xl lg:rounded-none lg:bg-transparent shadow-sm lg:shadow-none border border-gray-50 dark:border-gray-800 lg:border-none p-6 lg:p-0">
      <div className="grid grid-cols-7 mb-4 border-b border-gray-50 dark:border-gray-800 pb-2">
        {weekDays.map(day => (
          <div key={day} className="text-center text-xs font-bold text-gray-400 uppercase tracking-widest py-2">
            {day}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-2 flex-1 auto-rows-fr">
        {days.map((day, index) => {
          const dayTasks = day ? getTasksForDay(day) : [];
          const isToday = day === new Date().getDate() && month === new Date().getMonth() && year === new Date().getFullYear();
          const selected = day ? isSelected(day) : false;
          const priorityColor = getPriorityColor(dayTasks);

          return (
            <div key={index} className="min-h-[80px] p-2 flex flex-col items-center lg:items-start relative group rounded-xl transition-colors hover:bg-gray-50 dark:hover:bg-white/5">
              {day ? (
                <>
                  <button
                    onClick={() => handleDateClick(day)}
                    className={`text-sm font-medium w-8 h-8 flex items-center justify-center rounded-full mb-1
                        ${isToday ? 'bg-primary text-white font-bold shadow-md shadow-primary/30' :
                        selected ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : 'text-gray-900 dark:text-white group-hover:bg-gray-100 dark:group-hover:bg-white/10'}
                        `}
                  >
                    {day}
                  </button>
                  {priorityColor && !isToday && !selected && (
                    <div className={`w-1.5 h-1.5 rounded-full ${priorityColor} mt-1 lg:ml-3`}></div>
                  )}
                  {(isToday || selected) && (
                    <div className={`w-1.5 h-1.5 rounded-full ${isToday ? 'bg-white' : 'bg-gray-900 dark:bg-white'} mt-1 lg:ml-3`}></div>
                  )}
                </>
              ) : (
                <span className="text-gray-300 dark:text-gray-700 p-2">{/* Empty */}</span>
              )}
            </div>
          )
        })}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row h-full">
      {/* Left / Main Area */}
      <div className="flex-1 overflow-y-auto no-scrollbar p-4 pb-24 lg:p-8 lg:pb-8 lg:border-r border-gray-100 dark:border-gray-800 flex flex-col">
        {/* Mobile Header (retained from original design) */}
        <div className="flex lg:hidden items-center justify-between mb-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-2">
            <button onClick={() => navigateMonth('prev')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-600 dark:text-gray-400 transition-colors">
              <Icons.ChevronLeft size={20} />
            </button>
            <button onClick={() => navigateMonth('next')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-600 dark:text-gray-400 transition-colors">
              <Icons.ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Desktop Header */}
        <div className="hidden lg:flex items-center justify-between mb-4 shrink-0">
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
          </h2>
          <div className="flex items-center gap-2 bg-surface-light dark:bg-surface-dark rounded-full p-1 border border-gray-100 dark:border-gray-800">
            <button onClick={() => navigateMonth('prev')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-600 dark:text-gray-400 transition-colors">
              <Icons.ChevronLeft size={20} />
            </button>
            <button
              onClick={() => onNavigate(new Date())}
              className="px-4 py-1 text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-primary transition-colors"
            >
              Today
            </button>
            <button onClick={() => navigateMonth('next')} className="p-2 hover:bg-gray-100 dark:hover:bg-white/5 rounded-full text-gray-600 dark:text-gray-400 transition-colors">
              <Icons.ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Grid Container - Switches based on viewport */}
        <div className="lg:hidden">
          <CalendarGridMobile />
          {/* Mobile Task List Preview below grid */}
          <div className="space-y-4 pt-6">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest">
                Tasks for {currentDate.getDate()}
              </h3>
              <button className="text-xs font-semibold text-primary">View All</button>
            </div>
            <div className="space-y-3">
              {getTasksForDay(currentDate.getDate()).length === 0 && <p className="text-sm text-gray-400 text-center">No tasks.</p>}
              {getTasksForDay(currentDate.getDate()).slice(0, 3).map(task => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onToggle={onToggle}
                  onClick={onClick}
                  showTime={true}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="hidden lg:flex flex-1 flex-col overflow-hidden bg-surface-light dark:bg-surface-dark rounded-3xl p-6 shadow-sm border border-gray-50 dark:border-gray-800">
          <CalendarGridDesktop />
        </div>
      </div>

      {/* Right Sidebar - Desktop Only */}
      <div className="hidden lg:flex w-[400px] bg-surface-light dark:bg-surface-dark/50 border-l border-gray-100 dark:border-gray-800 p-6 flex-col overflow-y-auto">
        <div className="shrink-0 mb-8">
          <h3 className="text-sm font-bold text-gray-400 uppercase tracking-widest mb-1">
            Selected Date
          </h3>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
            {selectedDate.toLocaleDateString('en-US', { day: 'numeric', month: 'long' })}
          </h2>
        </div>

        <div className="flex-1 space-y-6">
          <div>
            <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-4">Scheduled Tasks</h4>
            <div className="space-y-4">
              {selectedDateTasks.length === 0 ? (
                <div className="text-center py-12 bg-gray-50 dark:bg-white/5 rounded-3xl border border-dashed border-gray-100 dark:border-gray-800">
                  <Icons.Calendar className="w-10 h-10 mx-auto mb-3 text-gray-300 opacity-50" />
                  <p className="text-sm text-gray-400">No tasks for this day.</p>
                </div>
              ) : (
                selectedDateTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={onToggle}
                    onClick={onClick}
                    showTime={true}
                  />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};