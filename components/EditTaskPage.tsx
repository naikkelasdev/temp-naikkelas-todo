import React, { useState, useEffect, useRef } from 'react';
import { Icons } from './Icons';
import { Task, Category, Priority } from '../types';

interface EditTaskPageProps {
  task: Task;
  onSave: (updatedTask: Task) => void;
  onCancel: () => void;
  onDelete: (taskId: string) => void;
}

// Helper to generate arrays
const generateNumberArray = (start: number, end: number) => 
  Array.from({ length: end - start + 1 }, (_, i) => (start + i).toString().padStart(2, '0'));

const HOURS = generateNumberArray(1, 12);
const MINUTES = generateNumberArray(0, 59);
const PERIODS = ['AM', 'PM'];

// Scrollable Column Component
const ScrollColumn: React.FC<{
  items: string[];
  value: string;
  onChange: (val: string) => void;
  label?: string;
}> = ({ items, value, onChange, label }) => {
  const itemHeight = 48; // Height of each number item in px
  const containerRef = useRef<HTMLDivElement>(null);
  const isScrolling = useRef(false);

  // Initial scroll positioning
  useEffect(() => {
    if (containerRef.current && !isScrolling.current) {
      const index = items.indexOf(value);
      if (index !== -1) {
        containerRef.current.scrollTop = index * itemHeight;
      }
    }
  }, [value, items]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
    isScrolling.current = true;
    const scrollTop = e.currentTarget.scrollTop;
    const index = Math.round(scrollTop / itemHeight);
    
    // Boundary checks
    if (index >= 0 && index < items.length) {
      const newValue = items[index];
      if (newValue !== value) {
        onChange(newValue);
      }
    }

    // Reset scrolling flag after delay to allow external updates again
    // (Using a simple timeout logic for debouncing the "controlled" state behavior)
    setTimeout(() => {
      isScrolling.current = false;
    }, 150);
  };

  return (
    <div className="relative h-[144px] w-20 sm:w-24 group">
      {/* Selection Highlight / Lens */}
      <div className="absolute top-[48px] left-0 right-0 h-[48px] border-t border-b border-gray-200 dark:border-gray-700 pointer-events-none bg-gray-50/50 dark:bg-white/5"></div>
      
      {/* Scroll Container */}
      <div 
        ref={containerRef}
        onScroll={handleScroll}
        className="h-full overflow-y-auto no-scrollbar snap-y snap-mandatory py-[48px]"
      >
        {items.map((item) => (
          <div 
            key={item} 
            className={`h-[48px] flex items-center justify-center snap-center transition-all duration-200 cursor-pointer
              ${item === value 
                ? 'text-2xl font-bold text-gray-900 dark:text-white scale-110' 
                : 'text-lg text-gray-400 dark:text-gray-600 scale-90'
              }`}
            onClick={() => {
               if (containerRef.current) {
                 const idx = items.indexOf(item);
                 containerRef.current.scrollTo({ top: idx * itemHeight, behavior: 'smooth' });
               }
            }}
          >
            {item}
          </div>
        ))}
      </div>
      {label && <div className="text-center text-[10px] font-bold text-gray-400 uppercase tracking-widest mt-2">{label}</div>}
    </div>
  );
};

export const EditTaskPage: React.FC<EditTaskPageProps> = ({ task, onSave, onCancel, onDelete }) => {
  const [editedTask, setEditedTask] = useState<Task>({ ...task });
  const [weekDates, setWeekDates] = useState<Date[]>([]);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  // Time State (Internal for Picker)
  const [timeState, setTimeState] = useState({
    hour: '12',
    minute: '00',
    period: 'AM'
  });

  // Initialize internal time state from task.startTime (24h)
  useEffect(() => {
    if (editedTask.startTime) {
      const [h, m] = editedTask.startTime.split(':');
      let hourNum = parseInt(h);
      const period = hourNum >= 12 ? 'PM' : 'AM';
      if (hourNum > 12) hourNum -= 12;
      if (hourNum === 0) hourNum = 12;
      
      setTimeState({
        hour: hourNum.toString().padStart(2, '0'),
        minute: m,
        period
      });
    }
  }, []); // Only on mount/initial task load

  // Sync internal time state back to editedTask.startTime
  useEffect(() => {
    let hourNum = parseInt(timeState.hour);
    if (timeState.period === 'PM' && hourNum !== 12) hourNum += 12;
    if (timeState.period === 'AM' && hourNum === 12) hourNum = 0;
    
    const newTime = `${hourNum.toString().padStart(2, '0')}:${timeState.minute}`;
    
    // Only update if different to avoid infinite loops
    if (newTime !== editedTask.startTime) {
      setEditedTask(prev => ({ ...prev, startTime: newTime }));
    }
  }, [timeState]);

  // Date strip generation
  useEffect(() => {
    const dates = [];
    const centerDate = new Date(editedTask.date);
    for (let i = -2; i <= 2; i++) {
      const d = new Date(centerDate);
      d.setDate(centerDate.getDate() + i);
      dates.push(d);
    }
    setWeekDates(dates);
  }, [editedTask.date]);

  const handleDateSelect = (date: Date) => {
    setEditedTask({ ...editedTask, date });
  };

  const handleDateNavigate = (direction: 'prev' | 'next') => {
    const newDate = new Date(editedTask.date);
    newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    setEditedTask({ ...editedTask, date: newDate });
  };

  const handleSaveClick = () => {
    const originalDate = new Date(task.date).toDateString();
    const newDate = new Date(editedTask.date).toDateString();
    const isScheduleChanged = originalDate !== newDate || task.startTime !== editedTask.startTime;

    if (isScheduleChanged) {
      setIsConfirmOpen(true);
    } else {
      onSave(editedTask);
    }
  };

  const formatDate = (date: Date) => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return {
      dayName: days[date.getDay()],
      dayNumber: date.getDate()
    };
  };

  const isSelectedDate = (d1: Date, d2: Date) => 
    d1.getDate() === d2.getDate() && 
    d1.getMonth() === d2.getMonth() && 
    d1.getFullYear() === d2.getFullYear();

  return (
    <div className="flex flex-col h-full bg-background-light dark:bg-background-dark relative">
      <header className="h-16 bg-surface-light dark:bg-surface-dark/90 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 flex items-center justify-between px-6 sticky top-0 z-10 shrink-0">
        <button 
          onClick={onCancel}
          className="text-base font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors flex items-center gap-1"
        >
          <Icons.ChevronLeft size={20} />
          Back
        </button>
        <h1 className="text-lg font-bold text-gray-900 dark:text-white">
          Reschedule Task
        </h1>
        <button 
          onClick={handleSaveClick}
          className="text-base font-bold text-primary hover:text-primary/80 transition-colors bg-primary/10 px-4 py-1.5 rounded-full"
        >
          Save
        </button>
      </header>

      <div className="flex-1 overflow-y-auto no-scrollbar">
        <div className="max-w-xl mx-auto flex flex-col pb-10">
          <div className="bg-surface-light dark:bg-surface-dark rounded-b-3xl shadow-sm border-b border-gray-100 dark:border-gray-800 p-6 pt-2 mb-6">
            
            {/* Calendar Strip */}
            <div className="mb-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                  {editedTask.date.toLocaleString('default', { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleDateNavigate('prev')}
                    className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 transition-colors"
                  >
                    <Icons.ChevronLeft size={16} />
                  </button>
                  <button 
                    onClick={() => handleDateNavigate('next')}
                    className="p-1 rounded-full hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 transition-colors"
                  >
                    <Icons.ChevronRight size={16} />
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center gap-2 overflow-x-auto no-scrollbar pb-2">
                {weekDates.map((date, idx) => {
                  const { dayName, dayNumber } = formatDate(date);
                  const selected = isSelectedDate(date, new Date(editedTask.date));
                  return (
                    <button 
                      key={idx}
                      onClick={() => handleDateSelect(date)}
                      className={`flex flex-col items-center justify-center min-w-[56px] h-20 rounded-2xl transition-all
                        ${selected 
                          ? 'bg-primary text-white shadow-lg shadow-primary/30 scale-105' 
                          : 'hover:bg-gray-50 dark:hover:bg-white/5 text-gray-400'
                        }`}
                    >
                      <span className={`text-xs font-medium mb-1 ${selected ? 'opacity-90' : ''}`}>{dayName}</span>
                      <span className={`text-lg font-bold ${selected ? '' : ''}`}>{dayNumber}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Digital Time Picker */}
            <div className="flex flex-col items-center justify-center relative mb-4">
               {/* Digital Text Display (Visual Confirmation) */}
               <div className="text-center mb-6">
                 <h2 className="text-5xl font-bold text-gray-900 dark:text-white tracking-tight tabular-nums">
                    {timeState.hour}:{timeState.minute} <span className="text-2xl text-gray-400">{timeState.period}</span>
                 </h2>
               </div>

               {/* Scrolling Picker */}
               <div className="flex items-center justify-center gap-2 sm:gap-4 p-4 rounded-3xl bg-gray-50/50 dark:bg-black/20 border border-gray-100 dark:border-gray-800/50 shadow-inner">
                  <ScrollColumn 
                     items={HOURS} 
                     value={timeState.hour} 
                     onChange={(v) => setTimeState(prev => ({...prev, hour: v}))} 
                     label="Hour"
                  />
                  <div className="h-[144px] flex items-center pb-6">
                    <span className="text-2xl font-bold text-gray-300 dark:text-gray-600">:</span>
                  </div>
                  <ScrollColumn 
                     items={MINUTES} 
                     value={timeState.minute} 
                     onChange={(v) => setTimeState(prev => ({...prev, minute: v}))} 
                     label="Minute"
                  />
                  <ScrollColumn 
                     items={PERIODS} 
                     value={timeState.period} 
                     onChange={(v) => setTimeState(prev => ({...prev, period: v}))} 
                  />
               </div>

               <div className="mt-6 flex gap-4">
                <button className="px-6 py-2 rounded-xl bg-card-yellow-light dark:bg-card-yellow-dark text-icon-yellow font-bold text-sm flex items-center gap-2 transition-colors hover:brightness-95">
                  <Icons.Clock size={18} />
                  Remind me
                </button>
              </div>
            </div>

          </div>

          {/* Form Fields */}
          <div className="px-6 md:px-8 space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Task Title</label>
              <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center text-gray-400 shrink-0">
                  <Icons.Edit2 size={16} />
                </div>
                <input 
                  className="w-full bg-transparent border-none p-0 text-base font-bold text-gray-900 dark:text-white focus:ring-0 placeholder-gray-300 dark:placeholder-gray-600" 
                  placeholder="Task Name" 
                  type="text" 
                  value={editedTask.title}
                  onChange={(e) => setEditedTask({...editedTask, title: e.target.value})}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Details</label>
              <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-2xl border border-gray-100 dark:border-gray-800 shadow-sm group focus-within:ring-1 focus-within:ring-primary/20 transition-shadow">
                <textarea 
                  className="w-full bg-transparent border-none p-0 text-sm text-gray-600 dark:text-gray-300 focus:ring-0 placeholder-gray-400 min-h-[80px] resize-none" 
                  placeholder="Add notes..."
                  value={editedTask.description || ''}
                  onChange={(e) => setEditedTask({...editedTask, description: e.target.value})}
                ></textarea>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Priority</label>
                <div className="flex bg-surface-light dark:bg-surface-dark rounded-2xl border border-gray-100 dark:border-gray-800 p-1.5">
                  {[Priority.LOW, Priority.MEDIUM, Priority.HIGH].map(p => {
                    const isSelected = editedTask.priority === p;
                    let activeClass = '';
                    if (isSelected) {
                       if (p === Priority.LOW) activeClass = 'bg-card-mint-light dark:bg-card-mint-dark text-icon-mint shadow-sm';
                       if (p === Priority.MEDIUM) activeClass = 'bg-card-purple-light dark:bg-card-purple-dark text-icon-purple shadow-sm';
                       if (p === Priority.HIGH) activeClass = 'bg-card-peach-light dark:bg-card-peach-dark text-icon-peach shadow-sm';
                    } else {
                       activeClass = 'text-gray-400 hover:bg-gray-50 dark:hover:bg-white/5';
                    }

                    return (
                       <button 
                         key={p}
                         onClick={() => setEditedTask({...editedTask, priority: p})}
                         className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all ${activeClass}`}
                       >
                         {p}
                       </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Category</label>
                <div className="relative group">
                  <select 
                     value={editedTask.category}
                     onChange={(e) => setEditedTask({...editedTask, category: e.target.value as Category})}
                     className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                  >
                     {Object.values(Category).map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <div className="w-full h-[52px] bg-surface-light dark:bg-surface-dark px-3 rounded-2xl border border-gray-100 dark:border-gray-800 flex items-center gap-2 hover:bg-gray-50 dark:hover:bg-white/5 transition-colors text-left">
                    <div className="w-8 h-8 rounded-lg bg-gray-900 dark:bg-white text-white dark:text-gray-900 flex items-center justify-center shrink-0 text-xs">
                      <Icons.Briefcase size={16} />
                    </div>
                    <div className="flex-1 overflow-hidden">
                      <span className="block text-sm font-bold text-gray-900 dark:text-white truncate">{editedTask.category}</span>
                    </div>
                    <Icons.ChevronDown size={20} className="text-gray-400" />
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-6 flex justify-center">
              <button 
                onClick={() => onDelete(editedTask.id)}
                className="text-red-500 hover:text-red-600 text-sm font-medium flex items-center gap-2 px-4 py-2 rounded-xl hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
              >
                <Icons.Trash size={18} />
                Delete Task
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {isConfirmOpen && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="w-full max-w-sm bg-surface-light dark:bg-surface-dark rounded-3xl p-6 shadow-2xl border border-gray-100 dark:border-gray-800 transform transition-all scale-100">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary mb-4 mx-auto">
                 <Icons.Calendar size={24} />
              </div>
              <h3 className="text-lg font-bold text-center text-gray-900 dark:text-white mb-2">Confirm Reschedule</h3>
              <p className="text-sm text-center text-gray-500 dark:text-gray-400 mb-6">
                 You are moving this task to <span className="font-bold text-gray-900 dark:text-white">{editedTask.date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span> at <span className="font-bold text-gray-900 dark:text-white">{editedTask.startTime}</span>.
              </p>
              <div className="flex gap-3">
                 <button 
                   onClick={() => setIsConfirmOpen(false)}
                   className="flex-1 py-2.5 rounded-xl bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-bold text-sm hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
                 >
                   Cancel
                 </button>
                 <button 
                   onClick={() => onSave(editedTask)}
                   className="flex-1 py-2.5 rounded-xl bg-primary text-white font-bold text-sm hover:bg-primary-hover transition-colors shadow-lg shadow-primary/25"
                 >
                   Confirm
                 </button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};