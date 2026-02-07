import React, { useState, useEffect } from 'react';
import { Icons } from './Icons';
import { Task, Priority } from '../types';

interface SmartTaskReviewProps {
    tasks: Task[];
    suggestedTasks?: Task[];
    onConfirmTask: (task: Task) => void;
    onDraftTask: (task: Task) => void;
    onConfirmAll: (tasks: Task[]) => void;
    onClose: () => void; // This triggers the "save rest as draft" flow
}

export const SmartTaskReview: React.FC<SmartTaskReviewProps> = ({
    tasks,
    suggestedTasks = [],
    onConfirmTask,
    onDraftTask,
    onConfirmAll,
    onClose
}) => {
    const [activeTasks, setActiveTasks] = useState<Task[]>(tasks);
    const [suggestions, setSuggestions] = useState<Task[]>(suggestedTasks);
    const [showExitModal, setShowExitModal] = useState(false);

    // Edit State
    const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
    const [editForm, setEditForm] = useState<Task | null>(null);

    // Helper to remove task from local list after action
    const removeTask = (taskId: string) => {
        setActiveTasks(prev => prev.filter(t => t.id !== taskId));
    };

    const handleConfirm = (task: Task) => {
        onConfirmTask(task);
        removeTask(task.id);
    };

    const handleDraft = (task: Task) => {
        onDraftTask(task);
        removeTask(task.id);
    };

    const handleAddSuggestion = (task: Task) => {
        // Move from suggestion to active tasks
        setSuggestions(prev => prev.filter(t => t.id !== task.id));
        setActiveTasks(prev => [...prev, task]);
    };

    const handleSkipSuggestion = (taskId: string) => {
        setSuggestions(prev => prev.filter(t => t.id !== taskId));
    };

    const handleConfirmAll = () => {
        onConfirmAll(activeTasks);
        setActiveTasks([]);
    };

    const handleExitClick = () => {
        if (activeTasks.length > 0) {
            setShowExitModal(true);
        } else {
            onClose();
        }
    };

    const handleDiscardAndExit = () => {
        // Just close, active tasks will be lost
        onClose();
    };

    const handleSaveDraftsAndExit = () => {
        // Save all remaining as drafts
        activeTasks.forEach(t => onDraftTask(t));
        onClose();
    };

    // Fix: Move side-effect to useEffect to avoid "setState during render" error
    useEffect(() => {
        if (activeTasks.length === 0 && suggestions.length === 0 && !showExitModal) {
            const timer = setTimeout(() => {
                onClose();
            }, 500); // Small delay for smooth exit
            return () => clearTimeout(timer);
        }
    }, [activeTasks.length, suggestions.length, showExitModal, onClose]);

    // Edit Handlers
    const handleStartEdit = (task: Task) => {
        setEditingTaskId(task.id);
        setEditForm({ ...task });
    };

    const handleSaveEdit = () => {
        if (!editForm) return;
        setActiveTasks(prev => prev.map(t => t.id === editForm.id ? editForm : t));
        setEditingTaskId(null);
        setEditForm(null);
    };

    const handleCancelEdit = () => {
        setEditingTaskId(null);
        setEditForm(null);
    };

    // If we return null immediately it might flicker, but since we rely on useEffect to close,
    // we can keep rendering until the effect fires.
    if (activeTasks.length === 0 && suggestions.length === 0 && !showExitModal) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-0 md:p-6 bg-surface-light dark:bg-black/50 backdrop-blur-sm">
            <div className="w-full h-full md:h-[85vh] md:max-w-2xl bg-surface-light dark:bg-surface-dark md:rounded-3xl shadow-2xl overflow-hidden flex flex-col relative">

                {/* Header */}
                <header className="h-16 px-6 border-b border-gray-100 dark:border-gray-800 flex items-center justify-between shrink-0 bg-white dark:bg-surface-dark z-10">
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
                        <Icons.Sparkles className="text-primary" size={20} />
                        Review Tasks
                    </h2>
                    <button
                        onClick={handleExitClick}
                        className="w-8 h-8 rounded-full bg-gray-100 dark:bg-white/10 flex items-center justify-center text-gray-500 hover:bg-gray-200 dark:hover:bg-white/20 transition-colors"
                    >
                        <Icons.X size={18} />
                    </button>
                </header>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-8">

                    {/* Active Tasks List */}
                    <div className="space-y-4">
                        {activeTasks.length === 0 && (
                            <div className="text-center py-8 text-gray-400 text-sm">
                                No active tasks pending review.
                            </div>
                        )}
                        {activeTasks.map(task => {
                            const isEditing = editingTaskId === task.id;

                            if (isEditing && editForm) {
                                return (
                                    <div key={task.id} className="bg-white dark:bg-white/5 border-2 border-primary/20 rounded-2xl p-4 shadow-lg animate-in fade-in zoom-in duration-200">
                                        <div className="space-y-3 mb-4">
                                            <input
                                                value={editForm.title}
                                                onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                                                className="w-full bg-transparent text-lg font-bold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-700 focus:border-primary focus:outline-none pb-1"
                                                placeholder="Task title"
                                                autoFocus
                                            />
                                            <div className="flex gap-2">
                                                <input
                                                    type="date"
                                                    value={editForm.date instanceof Date ? editForm.date.toISOString().split('T')[0] : ''} // basic handling
                                                    onChange={e => setEditForm({ ...editForm, date: new Date(e.target.value) })}
                                                    className="bg-gray-50 dark:bg-black/20 rounded-lg px-2 py-1 text-sm border-none"
                                                />
                                                <input
                                                    type="time"
                                                    value={editForm.startTime || ''}
                                                    onChange={e => setEditForm({ ...editForm, startTime: e.target.value })}
                                                    className="bg-gray-50 dark:bg-black/20 rounded-lg px-2 py-1 text-sm border-none"
                                                />
                                            </div>
                                        </div>
                                        <div className="flex gap-2 justify-end">
                                            <button
                                                onClick={handleCancelEdit}
                                                className="px-3 py-1.5 text-xs font-bold text-gray-500 hover:bg-gray-100 rounded-lg"
                                            >
                                                Cancel
                                            </button>
                                            <button
                                                onClick={handleSaveEdit}
                                                className="px-3 py-1.5 text-xs font-bold bg-primary text-white rounded-lg hover:opacity-90"
                                            >
                                                Save
                                            </button>
                                        </div>
                                    </div>
                                );
                            }

                            return (
                                <div key={task.id} className="bg-white dark:bg-white/5 border border-gray-100 dark:border-gray-700/50 rounded-2xl p-4 shadow-sm hover:shadow-md transition-all animate-in fade-in slide-in-from-bottom-2 duration-300 group">
                                    <div className="flex items-start justify-between gap-4 mb-4">
                                        <div className="flex-1">
                                            <div className="flex justify-between items-start">
                                                <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight mb-1">{task.title}</h3>
                                                <button
                                                    onClick={() => handleStartEdit(task)}
                                                    className="opacity-0 group-hover:opacity-100 p-1.5 text-gray-400 hover:text-primary hover:bg-primary/5 rounded-lg transition-all"
                                                    title="Edit task"
                                                >
                                                    <Icons.Edit2 size={16} />
                                                </button>
                                            </div>
                                            <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mt-1">
                                                <span className="flex items-center gap-1">
                                                    <Icons.Calendar size={12} />
                                                    {task.date.toLocaleDateString()}
                                                </span>
                                                {task.startTime && (
                                                    <span className="flex items-center gap-1">
                                                        <Icons.Clock size={12} />
                                                        {task.startTime}
                                                    </span>
                                                )}
                                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider border ${task.priority === Priority.HIGH ? 'bg-icon-peach/10 text-icon-peach border-icon-peach/20' :
                                                    task.priority === Priority.MEDIUM ? 'bg-icon-purple/10 text-icon-purple border-icon-purple/20' :
                                                        'bg-icon-mint/10 text-icon-mint border-icon-mint/20'
                                                    }`}>
                                                    {task.priority}
                                                </span>
                                            </div>
                                        </div>
                                        <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${task.category === 'Work' ? 'bg-blue-400' :
                                            task.category === 'Personal' ? 'bg-purple-400' :
                                                task.category === 'Wellness' ? 'bg-green-400' : 'bg-orange-400'
                                            }`} />
                                    </div>

                                    <div className="flex gap-2">
                                        <button
                                            onClick={() => handleConfirm(task)}
                                            className="flex-1 bg-primary text-white py-2 rounded-xl text-sm font-bold shadow-lg shadow-primary/20 hover:opacity-90 flex items-center justify-center gap-2 transition-transform active:scale-95"
                                        >
                                            Confirm <Icons.Check size={16} />
                                        </button>
                                        <button
                                            onClick={() => handleDraft(task)}
                                            className="flex-1 bg-gray-50 dark:bg-white/10 text-gray-600 dark:text-gray-300 py-2 rounded-xl text-sm font-bold hover:bg-gray-100 dark:hover:bg-white/20 flex items-center justify-center gap-2 transition-transform active:scale-95"
                                        >
                                            Draft <Icons.FileText size={16} />
                                        </button>
                                    </div>
                                </div>
                            )
                        })}
                    </div>

                    {/* Suggestions List (if any) */}
                    {suggestions.length > 0 && (
                        <div className="pt-4 border-t border-dashed border-gray-200 dark:border-gray-800">
                            <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center gap-2">
                                <Icons.Lightbulb size={16} /> Suggested Steps
                            </h3>
                            <div className="space-y-3 opacity-80 hover:opacity-100 transition-opacity">
                                {suggestions.map(task => (
                                    <div key={task.id} className="bg-gray-50/50 dark:bg-white/5 border border-dashed border-gray-200 dark:border-gray-700/50 rounded-2xl p-4 flex items-center justify-between gap-4">
                                        <div className="min-w-0">
                                            <p className="font-bold text-gray-700 dark:text-gray-300 truncate">{task.title}</p>
                                            <p className="text-xs text-gray-400 truncate">Suggested for {task.date.toLocaleDateString()}</p>
                                        </div>
                                        <div className="flex gap-2 shrink-0">
                                            <button
                                                onClick={() => handleAddSuggestion(task)}
                                                className="p-2 rounded-full bg-white dark:bg-white/10 text-green-500 shadow-sm border border-gray-100 dark:border-transparent hover:scale-110 transition-transform"
                                                title="Add to tasks"
                                            >
                                                <Icons.Plus size={18} />
                                            </button>
                                            <button
                                                onClick={() => handleSkipSuggestion(task.id)}
                                                className="p-2 rounded-full bg-transparent text-gray-400 hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
                                                title="Dismiss"
                                            >
                                                <Icons.X size={18} />
                                            </button>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer Actions */}
                {activeTasks.length > 0 && (
                    <div className="p-6 border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-surface-dark shrink-0">
                        <button
                            onClick={handleConfirmAll}
                            className="w-full py-4 bg-gray-900 dark:bg-white text-white dark:text-gray-900 rounded-2xl font-bold shadow-xl flex items-center justify-center gap-2 hover:opacity-90 transition-opacity"
                        >
                            Confirm All Tasks
                        </button>
                    </div>
                )}

                {/* Exit Logic Modal */}
                {showExitModal && (
                    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-8 animate-in fade-in duration-200">
                        <div className="bg-surface-light dark:bg-surface-dark p-6 rounded-3xl shadow-2xl max-w-sm w-full text-center border border-white/20">
                            <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center mx-auto mb-4 text-orange-500">
                                <Icons.AlertTriangle size={32} />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Unsaved Tasks</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-300 mb-6">
                                You have unconfirmed tasks. What would you like to do?
                            </p>
                            <div className="flex flex-col gap-3">
                                <button
                                    onClick={handleSaveDraftsAndExit}
                                    className="w-full bg-primary text-white py-3 rounded-xl font-bold shadow-lg shadow-primary/20 hover:opacity-90 transition-opacity"
                                >
                                    Save as Drafts
                                </button>
                                <button
                                    onClick={handleDiscardAndExit}
                                    className="w-full bg-red-50 dark:bg-red-900/10 text-red-600 dark:text-red-400 py-3 rounded-xl font-bold hover:bg-red-100 dark:hover:bg-red-900/20 transition-colors"
                                >
                                    Exit without saving
                                </button>
                                <button
                                    onClick={() => setShowExitModal(false)}
                                    className="w-full bg-transparent text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 py-2 rounded-xl font-medium text-sm transition-colors"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </div>
    );
};
