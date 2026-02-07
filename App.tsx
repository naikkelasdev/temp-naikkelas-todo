import React, { useState, useEffect } from 'react';
import { Toast } from './components/Toast';
import { supabaseService } from './services/supabaseService';
import { authService, UserProfile } from './services/authService';
import { Icons } from './components/Icons';
import { v4 as uuidv4 } from 'uuid';
import { TaskItem } from './components/TaskItem';
import { CalendarStrip } from './components/CalendarStrip';
import { AddTaskWizard } from './components/AddTaskWizard';
import { MonthCalendar } from './components/MonthCalendar';
import { ProfileView } from './components/ProfileView';
import { EditTaskPage } from './components/EditTaskPage';
import { LoginPage } from './components/LoginPage';
import { SmartTaskReview } from './components/SmartTaskReview';
import { Task, Category, Priority, ViewMode } from './types';
import { Session } from '@supabase/supabase-js';

export default function App() {
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
    setToast({ message, type });
  };

  const [session, setSession] = useState<Session | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTakingLong, setIsTakingLong] = useState(false);

  const [tasks, setTasks] = useState<Task[]>([]);
  const [viewMode, setViewMode] = useState<ViewMode>('schedule');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeFilter, setActiveFilter] = useState<string>('All');

  // Advanced Sort & Filter State
  const [sortMode, setSortMode] = useState<'Date' | 'Priority' | 'Duration'>('Date');
  const [completionFilter, setCompletionFilter] = useState<'All' | 'Pending' | 'Completed'>('All');
  const [showDrafts, setShowDrafts] = useState(false);

  // Edit State
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  // Smart Review State
  const [pendingReviewTasks, setPendingReviewTasks] = useState<Task[]>([]);
  const [reviewSuggestions, setReviewSuggestions] = useState<Task[]>([]);

  // Modal State
  const [isAddTaskOpen, setIsAddTaskOpen] = useState(false);

  // 1. Auth & Data Loading
  useEffect(() => {
    let isInitialLoad = true;

    // Safety timeout to prevent endless loading (5 seconds)
    // Safety timeout to warn user if loading takes too long (5 seconds)
    // We do NOT force logout anymore, just show a "Taking long" message
    const safetyTimeout = setTimeout(() => {
      setIsLoading(prev => {
        if (prev) {
          console.warn('Startup: Connection taking longer than expected.');
          setIsTakingLong(true);
          return true; // Keep loading, don't force false
        }
        return prev;
      });
    }, 5000);

    const initializeAuth = async () => {
      try {
        console.log('App: Initializing Auth Check...');
        const authData = await authService.getCurrentSession();

        if (authData) {
          console.log('App: Valid session found on start');
          setSession(authData.session);
          setUserProfile(authData.profile);
          // Load tasks since we have a valid session+profile
          try {
            const fetchedTasks = await supabaseService.fetchTasks();
            setTasks(fetchedTasks);
          } catch (err) {
            console.error('Initial task load failed:', err);
          }
        } else {
          console.log('App: No valid session found on start');
          setSession(null);
          setUserProfile(null);
          setTasks([]);
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        if (isInitialLoad) {
          isInitialLoad = false;
          setIsLoading(false);
          clearTimeout(safetyTimeout);
        }
      }
    };

    // Run initial check
    initializeAuth();

    // Listen for future auth changes (login/logout/token changes)
    const { data: authListener } = authService.onAuthStateChange(async (event, currentSession) => {
      if (isInitialLoad && (event === 'INITIAL_SESSION' || event === 'SIGNED_IN')) {
        console.log('App: Ignoring listener event during initial load:', event);
        return;
      }

      console.log('Auth Event Listener:', event, !!currentSession);

      if (event === 'SIGNED_OUT') {
        setSession(null);
        setUserProfile(null);
        setTasks([]);
        setIsLoading(false);
      } else if (event === 'SIGNED_IN' && currentSession) {
        // Handle new sign in (e.g. from LoginPage)
        try {
          const profile = await authService.getProfile(currentSession.user.id);
          if (profile && profile.membership_status === 'member') {
            setSession(currentSession);
            setUserProfile(profile);
            const fetchedTasks = await supabaseService.fetchTasks();
            setTasks(fetchedTasks);
          } else {
            console.warn('Post-login check failed: Unauthorized member');
            await authService.signOut();
          }
        } catch (e) {
          console.error('Error handling SIGNED_IN event:', e);
        }
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
      clearTimeout(safetyTimeout);
    };
  }, []);

  // These are now handled within the main listener for the initial load,
  // but keeping loadTasks as a utility for manual refreshes if needed.
  const loadTasks = async () => {
    try {
      const fetchedTasks = await supabaseService.fetchTasks();
      setTasks(fetchedTasks);
    } catch (error) {
      console.error('Failed to fetch tasks:', error);
    }
  };

  // 2. Task Actions (Direct DB Calls)
  const toggleTask = async (id: string) => {
    const task = tasks.find(t => t.id === id);
    if (!task) return;

    const updatedTask = { ...task, completed: !task.completed };

    // Optimistic UI update
    setTasks(prev => prev.map(t => t.id === id ? updatedTask : t));

    try {
      console.log('App: Toggling task status...', id, updatedTask.completed);
      await supabaseService.updateTask(updatedTask);
      console.log('App: Task status toggled successfully');
    } catch (error) {
      console.error('Failed to toggle task:', error);
      // Revert on error
      setTasks(prev => prev.map(t => t.id === id ? task : t));
    }
  };

  const addTask = async (newTaskData: Omit<Task, 'id' | 'completed'>) => {
    const tempId = uuidv4();
    const optimisticTask: Task = { ...newTaskData, id: tempId, completed: false };

    // Optimistic UI
    setTasks(prev => [...prev, optimisticTask]);

    try {
      console.log('App: Creating task...', newTaskData);
      const createdTask = await supabaseService.addTask({ ...newTaskData, completed: false, status: (newTaskData as any).status || 'confirmed' });
      console.log('App: Task created successfully:', createdTask);
      // Replace temp task with real one from DB
      setTasks(prev => prev.map(t => t.id === tempId ? createdTask : t));
    } catch (error) {
      console.error('Failed to create task:', error);
      setTasks(prev => prev.filter(t => t.id !== tempId));
    }
  };

  // Edit Handlers
  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setViewMode('edit-task');
  };

  const handleSaveTask = async (updatedTask: Task) => {
    // Optimistic
    setTasks(prev => prev.map(t => t.id === updatedTask.id ? updatedTask : t));
    setEditingTask(null);
    setViewMode('schedule');

    try {
      console.log('App: Saving updated task...', updatedTask);
      await supabaseService.updateTask(updatedTask);
      console.log('App: Task updated successfully');
    } catch (error) {
      console.error('Failed to update task:', error);
      // Revert or show toast (simplified here)
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    const previousTasks = [...tasks];
    setTasks(prev => prev.filter(t => t.id !== taskId));
    setEditingTask(null);
    setViewMode('schedule');

    try {
      await supabaseService.deleteTask(taskId);
    } catch (error) {
      console.error('Failed to delete task:', error);
      setTasks(previousTasks);
    }
  };

  const handleCancelEdit = () => {
    setEditingTask(null);
    setViewMode('schedule');
  };

  // Smart Review Handlers
  const handleReviewRequested = (newTasks: Task[], suggestions: Task[]) => {
    setPendingReviewTasks(newTasks);
    setReviewSuggestions(suggestions);
    setIsAddTaskOpen(false);
    setViewMode('smart-review');
  };

  const handleConfirmReviewTask = (task: Task) => {
    addTask({ ...task, status: 'confirmed' });
  };

  const handleDraftReviewTask = (task: Task) => {
    addTask({ ...task, status: 'draft' });
  };

  const handleConfirmAllReview = (tasksToConfirm: Task[]) => {
    tasksToConfirm.forEach(t => addTask({ ...t, status: 'confirmed' }));
    setViewMode('schedule');
  };

  const handleCloseReview = () => {
    setViewMode('schedule');
    setPendingReviewTasks([]);
    setReviewSuggestions([]);
  };

  const handleLogout = async () => {
    console.log('App: Initiating logout...');
    try {
      await authService.signOut();

      // Manually clear all states to ensure immediate UI transition
      setSession(null);
      setUserProfile(null);
      setTasks([]);
      setViewMode('schedule'); // Reset view for next login

      console.log('App: States cleared, logout sequence complete');
    } catch (error) {
      console.error('App: Logout failed:', error);
      // Even if signOut fails (e.g. network), we should probably clear local state
      // to allow the user to try logging in again with a fresh session.
      setSession(null);
      setUserProfile(null);
    }
  };

  const filteredTasks = tasks.filter(task => {
    // 0. Filter out drafts unless in Draft view (we'll implement draft view logic inside List view)
    // If showDrafts is true, we ONLY show drafts. If false, we hide all drafts.
    if (showDrafts) {
      return task.status === 'draft';
    }
    if (task.status === 'draft') return false;

    // 1. Completion Status
    if (completionFilter === 'Pending' && task.completed) return false;
    if (completionFilter === 'Completed' && !task.completed) return false;

    // 2. Category / Text Filter
    if (activeFilter === 'All') return true;
    if (activeFilter === 'High Urgency') return task.priority === Priority.HIGH;
    return task.category === activeFilter;
  });

  // Calculate duration helper
  const getDurationMinutes = (task: Task) => {
    if (!task.startTime || !task.endTime) return 0;
    const [startH, startM] = task.startTime.split(':').map(Number);
    const [endH, endM] = task.endTime.split(':').map(Number);
    return (endH * 60 + endM) - (startH * 60 + startM);
  };

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    // Always put completed items at bottom if viewing 'All'
    if (completionFilter === 'All' && a.completed !== b.completed) {
      return a.completed ? 1 : -1;
    }

    if (sortMode === 'Priority') {
      const pMap = { [Priority.HIGH]: 3, [Priority.MEDIUM]: 2, [Priority.LOW]: 1 };
      return pMap[b.priority] - pMap[a.priority];
    }

    if (sortMode === 'Duration') {
      return getDurationMinutes(b) - getDurationMinutes(a);
    }

    // Default: Sort by Date/Time
    const dateA = new Date(a.date).getTime();
    const dateB = new Date(b.date).getTime();
    if (dateA !== dateB) return dateA - dateB;

    if (a.startTime && b.startTime) return a.startTime.localeCompare(b.startTime);
    return 0;
  });

  // Specific filter for Schedule View (Single Day)
  const scheduleViewTasks = sortedTasks.filter(task => {
    const tDate = new Date(task.date);
    return (
      tDate.getDate() === currentDate.getDate() &&
      tDate.getMonth() === currentDate.getMonth() &&
      tDate.getFullYear() === currentDate.getFullYear()
    );
  });

  const getPageTitle = () => {
    switch (viewMode) {
      case 'schedule': return 'User Schedule';
      case 'calendar': return 'Monthly Calendar';
      case 'list': return 'Master List';
      case 'profile': return 'Profile';
      case 'edit-task': return 'Edit Task';
      case 'smart-review': return 'Smart Review';
      default: return 'Naikkelas';
    }
  };

  // Sidebar Component
  const Sidebar = () => (
    <aside className="w-64 bg-surface-light dark:bg-surface-dark border-r border-gray-100 flex-col z-20 hidden md:flex h-full fixed left-0 top-0">
      <div className="h-24 flex items-center px-8">
        <div className="flex items-center gap-2 text-primary">
          <Icons.CheckCircle className="w-8 h-8 fill-current" />
          <span className="text-2xl font-bold text-gray-900 tracking-tight">Naikkelas</span>
        </div>
      </div>
      <nav className="flex-1 px-4 space-y-2">
        <button
          onClick={() => setViewMode('schedule')}
          className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all
            ${viewMode === 'schedule' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Icons.Dashboard size={20} />
          <span>Dashboard</span>
        </button>
        <button
          onClick={() => setViewMode('calendar')}
          className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all
            ${viewMode === 'calendar' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Icons.Calendar size={20} />
          <span>Calendar</span>
        </button>
        <button
          onClick={() => setViewMode('list')}
          className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all
            ${viewMode === 'list' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Icons.CheckCircle size={20} />
          <span>Tasks</span>
        </button>
        <button
          onClick={() => setViewMode('profile')}
          className={`w-full flex items-center gap-4 px-4 py-3.5 rounded-2xl font-bold transition-all
            ${viewMode === 'profile' ? 'bg-primary/10 text-primary' : 'text-gray-500 hover:bg-gray-50'}`}
        >
          <Icons.Settings size={20} />
          <span>Settings</span>
        </button>
      </nav>
      <div className="p-6">
        <div className="mb-2 px-2">
          <p className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Logged in as:</p>
          <p className="text-xs text-gray-500 truncate font-medium">{session?.user?.email || 'No email found'}</p>
        </div>
        <div className="bg-orange-50 rounded-2xl p-4 flex items-center gap-3 border border-orange-100 hover:bg-orange-100 cursor-pointer transition-colors" onClick={handleLogout}>
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm shadow-md shadow-primary/20">
            {userProfile?.full_name ? userProfile.full_name.charAt(0) : session?.user?.email?.charAt(0) || 'U'}
          </div>
          <div className="overflow-hidden flex-1">
            <p className="text-sm font-bold text-gray-900 truncate">{userProfile?.full_name || 'User'}</p>
            <p className="text-xs text-primary font-medium truncate">Log Out</p>
          </div>
          <Icons.LogOut size={16} className="text-primary" />
        </div>
      </div>
    </aside>
  );

  // --- RENDERING ---

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface-light dark:bg-surface-dark p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary mb-4"></div>
        {isTakingLong && (
          <div className="flex flex-col items-center animate-in fade-in slide-in-from-bottom-4 duration-500">
            <p className="text-gray-500 dark:text-gray-400 font-medium mb-6 text-center max-w-md">
              Connecting is taking longer than usual...
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary/90 transition-all shadow-lg shadow-primary/20 active:scale-95"
            >
              Retry Connection
            </button>
          </div>
        )}
      </div>
    );
  }

  if (!session) {
    return <LoginPage />;
  }

  // If in Edit mode, render only the Edit component
  if (viewMode === 'edit-task' && editingTask) {
    return (
      <div className="bg-background-light dark:bg-background-dark text-text-main antialiased h-screen overflow-hidden">
        <EditTaskPage
          task={editingTask}
          onSave={handleSaveTask}
          onCancel={handleCancelEdit}
          onDelete={handleDeleteTask}
        />
      </div>
    );
  }

  // Smart Review Mode
  if (viewMode === 'smart-review') {
    return (
      <div className="bg-background-light dark:bg-background-dark text-text-main antialiased h-screen overflow-hidden">
        <SmartTaskReview
          tasks={pendingReviewTasks}
          suggestedTasks={reviewSuggestions}
          onConfirmTask={handleConfirmReviewTask}
          onDraftTask={handleDraftReviewTask}
          onConfirmAll={handleConfirmAllReview}
          onClose={handleCloseReview}
        />
      </div>
    );
  }

  return (
    <div className="bg-background-light dark:bg-background-dark text-text-main antialiased min-h-screen flex flex-col md:flex-row">
      <Sidebar />

      <main className="flex-1 flex flex-col min-h-screen relative md:ml-64">
        {/* Header */}
        <header className="h-20 bg-surface-light/80 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-6 lg:px-10 sticky top-0 z-30">
          <h1 className="text-xl font-bold text-gray-900 flex items-center gap-3">
            {getPageTitle()}
          </h1>
          <div className="flex items-center gap-4">
            {viewMode === 'list' && (
              <div className="hidden md:flex relative">
                <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search tasks..."
                  className="pl-10 pr-4 py-2 rounded-full bg-gray-100 border-none text-sm focus:ring-2 focus:ring-primary/20 w-64 transition-all"
                />
              </div>
            )}
            <button className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
              <Icons.Bell size={22} />
              <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border border-surface-light"></span>
            </button>
          </div>
        </header>

        {/* Content Area - Conditional layout based on viewMode */}
        <div className={`flex-1 ${viewMode === 'calendar' ? 'overflow-hidden flex flex-col' : 'p-4 lg:p-8 pb-32 md:pb-8 overflow-y-auto'}`}>
          {/* Schedule / Dashboard View */}
          {viewMode === 'schedule' && (
            <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Left Column */}
              <div className="lg:col-span-8 flex flex-col gap-8">
                <CalendarStrip currentDate={currentDate} onSelectDate={setCurrentDate} tasks={tasks} />

                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-6 flex items-center gap-2">
                    {currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' })}
                  </h2>
                  <div className="space-y-4">
                    {scheduleViewTasks.length === 0 && (
                      <div className="text-center py-12 text-gray-400 bg-white rounded-3xl border border-dashed border-gray-200">
                        <p>No scheduled tasks for today.</p>
                      </div>
                    )}
                    {scheduleViewTasks.map(task => (
                      <TaskItem
                        key={task.id}
                        task={task}
                        onToggle={toggleTask}
                        onClick={handleEditTask}
                        showTime={true}
                      />
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column Stats */}
              <div className="lg:col-span-4 flex flex-col gap-8">
                <div className="bg-primary rounded-[2rem] p-8 text-white relative overflow-hidden shadow-xl shadow-primary/20">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-10 -mt-10 blur-2xl"></div>
                  <div className="absolute bottom-0 left-0 w-24 h-24 bg-black/10 rounded-full -ml-8 -mb-8 blur-xl"></div>
                  <h3 className="text-2xl font-bold mb-1">Your Focus</h3>
                  <p className="text-white/80 text-sm mb-6">Weekly completion rate</p>
                  <div className="flex items-end gap-2 mb-2">
                    <span className="text-5xl font-bold">85</span>
                    <span className="text-xl font-medium mb-1">%</span>
                  </div>
                  <p className="text-sm text-white/70 mb-6">You completed {tasks.filter(t => t.completed).length} tasks!</p>
                  <div className="w-full bg-black/20 h-2 rounded-full overflow-hidden">
                    <div className="w-[85%] bg-white h-full rounded-full"></div>
                  </div>
                </div>

                <div className="bg-surface-light dark:bg-surface-dark rounded-3xl p-6 border border-gray-100 dark:border-gray-800 shadow-sm flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-card-purple-light dark:bg-card-purple-dark flex items-center justify-center text-icon-purple">
                    <Icons.Trophy size={24} />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 dark:text-gray-400">Achievement</p>
                    <p className="font-bold text-gray-900 dark:text-white">Early Bird</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Calendar View */}
          {viewMode === 'calendar' && (
            <MonthCalendar
              currentDate={currentDate}
              tasks={tasks}
              onNavigate={setCurrentDate}
              onToggle={toggleTask}
              onClick={handleEditTask}
            />
          )}

          {/* Master List View */}
          {viewMode === 'list' && (
            <div className="max-w-2xl mx-auto flex flex-col gap-6">
              <div className="flex flex-col gap-4">

                {/* Draft Toggle */}
                <div className="flex justify-end">
                  <button
                    onClick={() => {
                      setShowDrafts(!showDrafts);
                      // Reset other filters when entering/exiting draft mode for clarity
                      if (!showDrafts) {
                        setActiveFilter('All');
                      }
                    }}
                    className={`px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-all ${showDrafts
                      ? 'bg-gray-800 text-white shadow-lg'
                      : 'bg-white border border-gray-200 text-gray-500 hover:bg-gray-50'
                      }`}
                  >
                    <Icons.FileText size={16} />
                    {showDrafts ? 'Hide Drafts' : 'Show Drafts'}
                    {!showDrafts && (
                      <span className="bg-gray-100 text-gray-600 px-1.5 rounded-md text-xs">
                        {tasks.filter(t => t.status === 'draft').length}
                      </span>
                    )}
                  </button>
                </div>

                {/* Filters Row (Hidden if showing drafts) */}
                {!showDrafts && (
                  <>
                    {/* Tags Filter */}
                    <div className="flex items-center gap-3 overflow-x-auto pb-2 no-scrollbar -mx-4 px-4 md:mx-0 md:px-0">
                      {['All', 'High Urgency', 'Work', 'Personal', 'Wellness'].map(filter => (
                        <button
                          key={filter}
                          onClick={() => setActiveFilter(filter)}
                          className={`shrink-0 px-6 py-2.5 rounded-full text-sm font-semibold transition-all duration-300
                        ${activeFilter === filter
                              ? 'bg-text-main text-white shadow-lg shadow-gray-200 scale-105'
                              : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-50'
                            }`}
                        >
                          {filter}
                        </button>
                      ))}
                    </div>

                    {/* Sort & Completion Controls */}
                    <div className="flex items-center justify-end gap-3">
                      <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-1.5 border border-gray-200 shadow-sm">
                        <span className="text-xs font-bold text-gray-400 uppercase">Status:</span>
                        <select
                          value={completionFilter}
                          onChange={(e) => setCompletionFilter(e.target.value as any)}
                          className="text-xs font-bold bg-transparent border-none focus:ring-0 text-gray-700 p-0 cursor-pointer"
                        >
                          <option value="All">All</option>
                          <option value="Pending">Pending</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-2 bg-white rounded-xl px-3 py-1.5 border border-gray-200 shadow-sm">
                        <span className="text-xs font-bold text-gray-400 uppercase">Sort:</span>
                        <select
                          value={sortMode}
                          onChange={(e) => setSortMode(e.target.value as any)}
                          className="text-xs font-bold bg-transparent border-none focus:ring-0 text-gray-700 p-0 cursor-pointer"
                        >
                          <option value="Date">Date</option>
                          <option value="Priority">Priority</option>
                          <option value="Duration">Duration</option>
                        </select>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="space-y-4">
                {sortedTasks.map(task => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    onToggle={toggleTask}
                    onClick={handleEditTask}
                    showTime={!!task.startTime}
                  />
                ))}
                {sortedTasks.length === 0 && (
                  <div className="text-center py-20 text-gray-400">
                    <Icons.CheckCircle className="w-12 h-12 mx-auto mb-4 text-gray-200" />
                    <p>{showDrafts ? 'No drafts found.' : 'No tasks found in this category.'}</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Profile View */}
          {viewMode === 'profile' && (
            <ProfileView userProfile={userProfile} onLogout={handleLogout} />
          )}

        </div>

        {/* Wizard Modal */}
        <AddTaskWizard
          isOpen={isAddTaskOpen}
          onClose={() => setIsAddTaskOpen(false)}
          onAddTask={addTask}
          onReviewRequested={handleReviewRequested}
        />

        {/* Desktop FAB */}
        <button
          onClick={() => setIsAddTaskOpen(true)}
          className="hidden md:flex fixed bottom-8 right-8 w-14 h-14 bg-primary text-white rounded-full items-center justify-center shadow-lg shadow-primary/30 hover:scale-110 transition-transform z-40"
        >
          <Icons.Plus size={28} />
        </button>

      </main>

      {/* Fixed Mobile Navigation */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 bg-surface-light dark:bg-surface-dark border-t border-gray-100 dark:border-gray-800 px-6 py-2 pb-5 z-50 flex justify-between items-center shadow-[0_-5px_20px_rgba(0,0,0,0.03)]">
        <button
          onClick={() => setViewMode('schedule')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${viewMode === 'schedule' ? 'text-primary' : 'text-gray-400'}`}
        >
          <Icons.Home size={24} className={viewMode === 'schedule' ? 'fill-current opacity-20' : ''} />
          <span className="text-[10px] font-bold">Today</span>
        </button>

        <button
          onClick={() => setViewMode('calendar')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${viewMode === 'calendar' ? 'text-primary' : 'text-gray-400'}`}
        >
          <Icons.Calendar size={24} className={viewMode === 'calendar' ? 'fill-current opacity-20' : ''} />
          <span className="text-[10px] font-bold">Calendar</span>
        </button>

        {/* Central Add Button for Mobile */}
        <button
          onClick={() => setIsAddTaskOpen(true)}
          className="flex flex-col items-center justify-center w-14 h-14 bg-primary rounded-full text-white shadow-lg shadow-primary/30 -mt-8 hover:scale-105 transition-transform"
        >
          <Icons.Plus size={28} />
        </button>

        <button
          onClick={() => setViewMode('list')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${viewMode === 'list' ? 'text-primary' : 'text-gray-400'}`}
        >
          <Icons.CheckCircle size={24} className={viewMode === 'list' ? 'fill-current opacity-20' : ''} />
          <span className="text-[10px] font-bold">Tasks</span>
        </button>

        <button
          onClick={() => setViewMode('profile')}
          className={`flex flex-col items-center gap-1 p-2 transition-colors ${viewMode === 'profile' ? 'text-primary' : 'text-gray-400'}`}
        >
          {/* Simple avatar placeholder or icon */}
          <div className={`w-6 h-6 rounded-full overflow-hidden border ${viewMode === 'profile' ? 'border-primary' : 'border-gray-300'}`}>
            <div className="w-full h-full bg-gray-200 flex items-center justify-center text-[10px] font-bold text-gray-500">
              {userProfile?.full_name ? userProfile.full_name.charAt(0) : userProfile?.email?.charAt(0) || 'U'}
            </div>
          </div>
          <span className="text-[10px] font-bold">Profile</span>
        </button>
      </div>
      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}