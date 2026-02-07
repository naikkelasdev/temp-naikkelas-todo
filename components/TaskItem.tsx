import React from 'react';
import { Task, Category, Priority } from '../types';
import { Icons } from './Icons';

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => void;
  onClick?: (task: Task) => void;
  showTime?: boolean;
}

const getCategoryStyles = (category: Category) => {
  switch (category) {
    case Category.WORK:
      return { bg: 'bg-card-peach-light dark:bg-card-peach-dark', icon: 'bg-icon-peach', text: 'text-icon-peach', border: 'border-icon-peach' };
    case Category.PERSONAL:
      return { bg: 'bg-card-purple-light dark:bg-card-purple-dark', icon: 'bg-icon-purple', text: 'text-icon-purple', border: 'border-icon-purple' };
    case Category.WELLNESS:
      return { bg: 'bg-card-mint-light dark:bg-card-mint-dark', icon: 'bg-icon-mint', text: 'text-icon-mint', border: 'border-icon-mint' };
    case Category.PROJECT:
      return { bg: 'bg-card-yellow-light dark:bg-card-yellow-dark', icon: 'bg-icon-yellow', text: 'text-icon-yellow', border: 'border-icon-yellow' };
    default:
      return { bg: 'bg-gray-100 dark:bg-gray-800', icon: 'bg-gray-500', text: 'text-gray-500', border: 'border-gray-500' };
  }
};

const getPriorityColor = (priority: Priority) => {
  switch (priority) {
    case Priority.HIGH: return 'bg-red-500 text-white';
    case Priority.MEDIUM: return 'bg-yellow-500 text-white';
    case Priority.LOW: return 'bg-green-500 text-white';
    default: return 'bg-gray-400 text-white';
  }
};

export const TaskItem: React.FC<TaskItemProps> = ({ task, onToggle, onClick, showTime = false }) => {
  const styles = getCategoryStyles(task.category);

  return (
    <div
      onClick={() => onClick && onClick(task)}
      className={`group relative p-5 rounded-[1.5rem] transition-all duration-300 hover:shadow-md hover:-translate-y-1 cursor-pointer ${task.completed ? 'opacity-60 bg-gray-50 dark:bg-white/5' : styles.bg
        }`}
    >
      <div className="flex items-center gap-4">
        <button
          onClick={(e) => { e.stopPropagation(); onToggle(task.id); }}
          className={`flex-shrink-0 w-8 h-8 rounded-full border-[3px] flex items-center justify-center transition-colors
            ${task.completed ? `${styles.border} ${styles.icon}` : `border-gray-300 dark:border-gray-600 bg-white dark:bg-transparent hover:${styles.border}`}
          `}
        >
          {task.completed && <Icons.CheckCircle className="w-5 h-5 text-white" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex justify-between items-start mb-1">
            <h3 className={`text-lg font-bold truncate transition-colors ${task.completed ? 'line-through text-gray-400' : 'text-text-main dark:text-white'}`}>
              {task.title}
              {task.status === 'draft' && (
                <span className="ml-2 px-1.5 py-0.5 bg-gray-200 dark:bg-white/10 text-[10px] text-gray-500 rounded font-bold align-middle uppercase">Draft</span>
              )}
            </h3>
          </div>

          {showTime && task.startTime && (
            <div className="flex items-center gap-1.5 mb-2 text-sm font-medium text-gray-500 dark:text-gray-400">
              <Icons.Clock size={14} />
              <span>{task.startTime} {task.endTime ? `- ${task.endTime}` : ''}</span>
            </div>
          )}

          <div className="flex items-center gap-3 mt-1">
            <div className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${styles.icon}`}></span>
              <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">{task.category}</span>
            </div>
            <div className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${getPriorityColor(task.priority)} bg-opacity-90`}>
              {task.priority}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};