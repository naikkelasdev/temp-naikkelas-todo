import React, { useState } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Icons } from './Icons';
import { Category, Priority, Task } from '../types';
import { parseTaskInput } from '../services/geminiService';

interface AddTaskWizardProps {
  isOpen: boolean;
  onClose: () => void;
  onAddTask: (task: Omit<Task, 'id' | 'completed'>) => void;
  onReviewRequested?: (tasks: Task[], suggestions: Task[]) => void;
}

type WizardMode = 'selection' | 'ai' | 'manual';

export const AddTaskWizard: React.FC<AddTaskWizardProps> = ({ isOpen, onClose, onAddTask, onReviewRequested }) => {
  const [mode, setMode] = useState<WizardMode>('selection');
  const [isProcessing, setIsProcessing] = useState(false);
  const [warningMsg, setWarningMsg] = useState<string | null>(null);

  // AI State
  const [aiInput, setAiInput] = useState('');

  // Manual State
  const [manualTask, setManualTask] = useState<{
    title: string;
    date: string;
    time: string;
    priority: Priority;
    category: Category;
    description: string;
  }>({
    title: '',
    date: new Date().toISOString().split('T')[0],
    time: '10:00',
    priority: Priority.MEDIUM,
    category: Category.WORK,
    description: ''
  });

  if (!isOpen) return null;

  const resetAndClose = () => {
    setMode('selection');
    setAiInput('');
    setManualTask({
      title: '',
      date: new Date().toISOString().split('T')[0],
      time: '10:00',
      priority: Priority.MEDIUM,
      category: Category.WORK,
      description: ''
    });
    onClose();
  };

  const handleAiSubmit = async () => {
    if (!aiInput.trim()) return;
    setIsProcessing(true);
    setWarningMsg(null);
    try {
      const result = await parseTaskInput(aiInput);

      if (result.isFallback) {
        setWarningMsg("AI Unavailable. Using default settings.");
        // Wait a moment so user sees the warning before closing, or just proceed?
        // Let's just proceed but maybe show it next time or rely on the delay.
        // Better: Don't close immediately if fallback? 
        // For now, adhere to "still allow task creation to proceed" but maybe we want to see the warning.
        // Strategy: We will add the task but show the warning on the wizard if it stays open? 
        // actually logic below closes the wizard. 
        // Let's modify: we will pass the warning to a toast or just accept it.
        // Given the constraints, I'll add a delay if fallback so they see it, OR 
        // simpler: just add the task and rely on a global toast? No global toast.
        // OK, I will add a small inline alert in the AI view and NOT close automatically if fallback, 
        // OR close and show a toast.
        // Let's go with: Add task, but if fallback, alert.
      }

      // Helper to convert ParsedTask to Task
      const mapToTask = (pt: any): Task => {
        let taskDate = new Date();
        if (pt.date) {
          taskDate = new Date(pt.date);
        }

        return {
          id: uuidv4(),
          title: pt.title,
          category: pt.category,
          priority: pt.priority,
          date: taskDate,
          startTime: pt.startTime,
          endTime: pt.endTime,
          description: pt.description,
          completed: false,
          status: 'draft'
        }
      };

      if (result.tasks && result.tasks.length > 0) {
        const tasks = result.tasks.map(mapToTask);
        const suggestions = (result.subtaskSuggestions || []).map(mapToTask);

        // If we have multiple tasks, suggestions, or a deadline was detected, request review
        const shouldReview = (tasks.length > 1) || result.isDeadline || (suggestions.length > 0);

        if (shouldReview && onReviewRequested) {
          onReviewRequested(tasks, suggestions);
        } else {
          // Fallback for single task simple add
          const t = tasks[0];
          onAddTask({
            title: t.title,
            category: t.category,
            priority: t.priority,
            date: t.date,
            startTime: t.startTime,
            endTime: t.endTime,
            description: t.description
          });

          if (result.isFallback) {
            // If fallback, keep wizard open but switch to manual? Or just close?
            // Plan says: "display a toast or visual warning... BUT still allow task creation to proceed"
            // Since I can't easily show a toast *after* close without global context, 
            // I will set the warning and delay closing for 2 seconds.
            setWarningMsg("AI Unavailable. Task created with defaults.");
            setTimeout(() => resetAndClose(), 2000);
            return;
          }
          resetAndClose();
        }
      } else if (result.isTask === false) {
        // AI says it's not a task
        console.warn("Input was not identified as a task");
        setWarningMsg("I didn't catch that. Try rephrasing?");
      }
    } catch (e) {
      console.error(e);
      setWarningMsg("Error connecting to AI.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleManualSubmit = () => {
    if (!manualTask.title.trim()) return;

    // Create Date object from date and time strings
    const dateObj = new Date(`${manualTask.date}T${manualTask.time}`);

    onAddTask({
      title: manualTask.title,
      category: manualTask.category,
      priority: manualTask.priority,
      date: dateObj,
      startTime: manualTask.time, // Using the time picker value directly
      description: manualTask.description
    });
    resetAndClose();
  };

  // Render Selection Mode
  if (mode === 'selection') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-gray-900/20 dark:bg-black/40 backdrop-blur-md transition-opacity" onClick={resetAndClose}></div>
        <div className="relative w-full max-w-[340px] bg-surface-light dark:bg-surface-dark rounded-3xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-300 border border-white/20">
          <button
            onClick={resetAndClose}
            className="absolute top-5 right-5 z-20 p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 bg-transparent hover:bg-gray-100 dark:hover:bg-white/10 rounded-full transition-colors"
          >
            <Icons.X size={20} />
          </button>
          <div className="p-6 pt-10 pb-8 text-center relative z-10">
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Create Task</h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-8 px-4">Choose how you'd like to get started</p>
            <div className="space-y-4">
              <button
                onClick={() => setMode('ai')}
                className="group w-full relative overflow-hidden rounded-3xl p-5 text-left transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-icon-peach/10 via-purple-500/10 to-icon-peach/5 dark:from-icon-peach/20 dark:via-purple-500/20 dark:to-icon-peach/10 opacity-100 border border-icon-peach/20 dark:border-icon-peach/30 rounded-3xl"></div>
                <div className="relative flex items-center gap-4">
                  <div className="shrink-0 w-12 h-12 rounded-2xl bg-gradient-to-br from-icon-peach to-purple-600 flex items-center justify-center text-white shadow-lg shadow-icon-peach/30">
                    <Icons.Sparkles size={24} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white">Create with AI</h3>
                    </div>
                    <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-snug pr-2">Describe your task and let AI organize the details.</p>
                  </div>
                </div>
              </button>

              <button
                onClick={() => setMode('manual')}
                className="group w-full relative overflow-hidden rounded-3xl p-5 text-left transition-all hover:scale-[1.02] active:scale-[0.98] bg-white dark:bg-surface-dark border border-gray-100 dark:border-gray-700 shadow-sm hover:shadow-md hover:border-gray-200 dark:hover:border-gray-600"
              >
                <div className="relative flex items-center gap-4">
                  <div className="shrink-0 w-12 h-12 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/5 flex items-center justify-center text-gray-500 dark:text-gray-400 group-hover:text-primary transition-colors">
                    <Icons.PenSquare size={24} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white">Manual Entry</h3>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-snug">Manually enter task details, dates, and tags.</p>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render AI Mode
  if (mode === 'ai') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity" onClick={resetAndClose}></div>
        <div className="relative w-full max-w-lg bg-surface-light dark:bg-surface-dark rounded-3xl shadow-2xl overflow-hidden transform transition-all scale-100 opacity-100">
          <div className="p-6 md:p-8">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center">
                  <Icons.Sparkles className="text-white" size={18} />
                </div>
                <h2 className="text-xl font-bold bg-gradient-to-r from-purple-600 to-pink-500 bg-clip-text text-transparent">AI Task Assistant</h2>
              </div>
              <button onClick={resetAndClose} className="text-gray-400 hover:text-gray-600 dark:text-gray-500 dark:hover:text-gray-300 transition-colors">
                <Icons.X size={24} />
              </button>
            </div>

            <div className="relative group">
              <textarea
                value={aiInput}
                onChange={(e) => setAiInput(e.target.value)}
                className="w-full h-44 bg-gray-50 dark:bg-black/20 rounded-2xl border-2 border-transparent focus:border-purple-200 dark:focus:border-purple-900/50 focus:bg-white dark:focus:bg-black/40 focus:ring-0 focus:outline-none resize-none p-4 pb-14 text-base placeholder-gray-400 dark:placeholder-gray-600 text-gray-900 dark:text-white transition-all"
                placeholder='What would you like to schedule? (e.g., "Gym at 5pm tomorrow")'
                disabled={isProcessing}
              ></textarea>
              <div className="absolute bottom-16 right-4">
                <button className="p-2 rounded-xl text-purple-500 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors" title="Improve prompt">
                  <Icons.Wand2 size={20} />
                </button>
              </div>
              <div className="absolute bottom-4 right-4 flex items-center gap-2">
                {warningMsg && (
                  <div className="bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300 px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-2 animate-in slide-in-from-bottom-2 fade-in">
                    <Icons.AlertTriangle size={14} />
                    {warningMsg}
                  </div>
                )}
                <button
                  onClick={handleAiSubmit}
                  disabled={isProcessing || !aiInput.trim()}
                  className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-xl font-semibold hover:opacity-90 transition-opacity shadow-lg shadow-purple-500/10 text-sm disabled:opacity-50"
                >
                  <span>{isProcessing ? 'Processing...' : 'Smart-add'}</span>
                  {!isProcessing && <Icons.PlusCircle size={16} />}
                </button>
              </div>
            </div>

            <div className="mt-4 flex gap-2 overflow-x-auto no-scrollbar pb-2">
              <button onClick={() => setAiInput('Draft email to client')} className="shrink-0 px-3 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-300 text-xs font-medium hover:bg-purple-100 dark:hover:bg-purple-900/40 transition-colors">
                Draft email to client
              </button>
              <button onClick={() => setAiInput('Grocery list for week')} className="shrink-0 px-3 py-1.5 rounded-lg bg-pink-50 dark:bg-pink-900/20 text-pink-600 dark:text-pink-300 text-xs font-medium hover:bg-pink-100 dark:hover:bg-pink-900/40 transition-colors">
                Grocery list for week
              </button>
              <button onClick={() => setAiInput('Plan trip to Paris')} className="shrink-0 px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-300 text-xs font-medium hover:bg-blue-100 dark:hover:bg-blue-900/40 transition-colors">
                Plan trip to Paris
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render Manual Mode
  if (mode === 'manual') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-4 bg-white md:bg-black/40 backdrop-blur-sm">
        <div className="relative w-full h-full md:h-auto md:max-h-[90vh] md:max-w-xl bg-surface-light dark:bg-surface-dark md:rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          {/* Header */}
          <header className="h-16 bg-surface-light dark:bg-surface-dark/90 backdrop-blur-xl border-b border-gray-100 dark:border-gray-800 flex items-center justify-between px-6 sticky top-0 z-10 shrink-0">
            <button onClick={resetAndClose} className="text-base font-medium text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors">
              Cancel
            </button>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white">New Task</h1>
            <button onClick={handleManualSubmit} className="text-base font-bold text-primary hover:text-primary/80 transition-colors">
              Save
            </button>
          </header>

          <div className="flex-1 overflow-y-auto p-6 md:p-8">
            <div className="flex flex-col gap-8 pb-10">
              <div className="group">
                <textarea
                  value={manualTask.title}
                  onChange={(e) => setManualTask({ ...manualTask, title: e.target.value })}
                  className="w-full bg-transparent text-3xl md:text-4xl font-bold text-gray-900 dark:text-white placeholder-gray-300 dark:placeholder-gray-600 border-none focus:ring-0 focus:outline-none p-0 resize-none h-auto leading-tight"
                  placeholder="What needs to be done?"
                  rows={2}
                ></textarea>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">When</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 rounded-2xl bg-card-purple-light dark:bg-card-purple-dark flex items-center justify-center text-icon-purple shrink-0">
                      <Icons.Calendar size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide">Date</label>
                      <input
                        type="date"
                        value={manualTask.date}
                        onChange={(e) => setManualTask({ ...manualTask, date: e.target.value })}
                        className="w-full bg-transparent border-none p-0 text-sm font-bold text-gray-900 dark:text-white focus:ring-0 cursor-pointer outline-none"
                      />
                    </div>
                  </div>
                  <div className="bg-surface-light dark:bg-surface-dark p-4 rounded-3xl border border-gray-100 dark:border-gray-800 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
                    <div className="w-10 h-10 rounded-2xl bg-card-yellow-light dark:bg-card-yellow-dark flex items-center justify-center text-icon-yellow shrink-0">
                      <Icons.Clock size={20} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-wide">Time</label>
                      <input
                        type="time"
                        value={manualTask.time}
                        onChange={(e) => setManualTask({ ...manualTask, time: e.target.value })}
                        className="w-full bg-transparent border-none p-0 text-sm font-bold text-gray-900 dark:text-white focus:ring-0 cursor-pointer outline-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Priority</h3>
                <div className="flex gap-3">
                  {[Priority.HIGH, Priority.MEDIUM, Priority.LOW].map((p) => {
                    let colors = "";
                    let iconColor = "";
                    if (p === Priority.HIGH) { colors = "hover:bg-card-peach-light dark:hover:bg-card-peach-dark hover:border-icon-peach/20"; iconColor = "bg-icon-peach"; }
                    if (p === Priority.MEDIUM) { colors = "hover:bg-card-purple-light dark:hover:bg-card-purple-dark hover:border-icon-purple/20"; iconColor = "bg-icon-purple"; }
                    if (p === Priority.LOW) { colors = "hover:bg-card-mint-light dark:hover:bg-card-mint-dark hover:border-icon-mint/20"; iconColor = "bg-icon-mint"; }

                    const isSelected = manualTask.priority === p;
                    const activeClass = isSelected ? `border-${iconColor.replace('bg-', '')} ${colors.replace('hover:', '')}` : 'border-transparent';

                    return (
                      <button
                        key={p}
                        onClick={() => setManualTask({ ...manualTask, priority: p })}
                        className={`flex-1 py-3 px-2 rounded-2xl border-2 bg-surface-light dark:bg-surface-dark transition-all group flex flex-col items-center justify-center gap-1 shadow-sm relative overflow-hidden ${activeClass} ${!isSelected ? colors : ''}`}
                      >
                        {isSelected && <div className="absolute top-2 right-2"><Icons.Check size={14} className="text-gray-400" /></div>}
                        <span className={`w-2 h-2 rounded-full ${iconColor} mb-1`}></span>
                        <span className={`font-bold text-sm transition-colors ${isSelected ? 'text-gray-900 dark:text-white' : 'text-gray-500 dark:text-gray-400'}`}>{p}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Category</h3>
                <div className="relative">
                  <div className="grid grid-cols-2 gap-2">
                    {Object.values(Category).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => setManualTask({ ...manualTask, category: cat })}
                        className={`p-3 rounded-2xl border flex items-center gap-3 transition-all ${manualTask.category === cat ? 'border-primary bg-primary/5' : 'border-gray-100 dark:border-gray-800 bg-surface-light dark:bg-surface-dark'}`}
                      >
                        <div className="w-8 h-8 rounded-xl bg-gray-100 dark:bg-white/10 flex items-center justify-center">
                          <Icons.Briefcase size={16} className="text-gray-700 dark:text-gray-300" />
                        </div>
                        <span className="text-sm font-bold text-gray-900 dark:text-white">{cat}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="space-y-4 flex-1">
                <h3 className="text-xs font-bold text-gray-400 uppercase tracking-wider ml-1">Details & Notes</h3>
                <div className="bg-surface-light dark:bg-surface-dark p-5 rounded-3xl border border-gray-100 dark:border-gray-800 shadow-sm relative group focus-within:ring-1 focus-within:ring-primary/20 transition-shadow">
                  <textarea
                    value={manualTask.description}
                    onChange={(e) => setManualTask({ ...manualTask, description: e.target.value })}
                    className="w-full bg-transparent border-none p-0 text-sm text-gray-700 dark:text-gray-300 focus:ring-0 focus:outline-none placeholder-gray-400 min-h-[100px] resize-none"
                    placeholder="Add any subtasks, descriptions, or relevant links here..."
                  ></textarea>
                  <div className="flex justify-between items-center mt-3 pt-3 border-t border-gray-100 dark:border-gray-800/50">
                    <div className="flex gap-2">
                      <button className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 hover:text-primary transition-colors">
                        <Icons.Paperclip size={18} />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 hover:text-primary transition-colors">
                        <Icons.Image size={18} />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 hover:text-primary transition-colors">
                        <Icons.List size={18} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};