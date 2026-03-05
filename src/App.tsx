import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Moon, 
  Sun, 
  CheckCircle2, 
  Circle, 
  Calendar, 
  Settings, 
  TrendingUp, 
  Plus, 
  Trash2, 
  ChevronRight, 
  ChevronLeft,
  Star,
  Heart
} from 'lucide-react';
import { Task, DailyLog, Quote, DayStat } from './types';

export default function App() {
  const [currentDay, setCurrentDay] = useState(11);
  const [selectedDay, setSelectedDay] = useState(11);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [logs, setLogs] = useState<DailyLog[]>([]);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [stats, setStats] = useState<{ totalTasks: number; dailyStats: DayStat[] }>({ totalTasks: 0, dailyStats: [] });
  const [showSettings, setShowSettings] = useState(false);
  const [newTaskName, setNewTaskName] = useState('');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'today' | 'history' | 'stats'>('today');

  useEffect(() => {
    fetchInitialData();
  }, []);

  useEffect(() => {
    fetchLogs(selectedDay);
  }, [selectedDay]);

  const fetchInitialData = async () => {
    try {
      const [tasksRes, quoteRes, statsRes] = await Promise.all([
        fetch('/api/tasks'),
        fetch('/api/quote'),
        fetch('/api/stats')
      ]);
      
      if (!tasksRes.ok || !quoteRes.ok || !statsRes.ok) {
        throw new Error(`HTTP error! status: ${tasksRes.status} ${quoteRes.status} ${statsRes.status}`);
      }

      const tasksData = await tasksRes.json();
      const quoteData = await quoteRes.json();
      const statsData = await statsRes.json();

      setTasks(tasksData);
      setQuote(quoteData);
      setStats(statsData);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching initial data:", error);
    }
  };

  const fetchLogs = async (day: number) => {
    try {
      const res = await fetch(`/api/logs/${day}`);
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = await res.json();
      setLogs(data);
    } catch (error) {
      console.error("Error fetching logs:", error);
    }
  };

  const toggleTask = async (taskId: number, currentStatus: number) => {
    const newStatus = currentStatus === 1 ? 0 : 1;
    try {
      await fetch('/api/logs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ day: selectedDay, taskId, status: newStatus })
      });
      
      setLogs(logs.map(l => l.task_id === taskId ? { ...l, status: newStatus } : l));
      
      // Update stats locally
      const updatedDailyStats = [...stats.dailyStats];
      const dayIndex = updatedDailyStats.findIndex(s => s.day_number === selectedDay);
      if (dayIndex > -1) {
        updatedDailyStats[dayIndex].completed += (newStatus === 1 ? 1 : -1);
      } else {
        updatedDailyStats.push({ day_number: selectedDay, completed: newStatus === 1 ? 1 : 0 });
      }
      setStats({ ...stats, dailyStats: updatedDailyStats });
    } catch (error) {
      console.error("Error toggling task:", error);
    }
  };

  const addTask = async () => {
    if (!newTaskName.trim()) return;
    try {
      const res = await fetch('/api/tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newTaskName })
      });
      const newTask = await res.json();
      setTasks([...tasks, newTask]);
      setNewTaskName('');
      fetchLogs(selectedDay); // Refresh logs to include new task
    } catch (error) {
      console.error("Error adding task:", error);
    }
  };

  const deleteTask = async (id: number) => {
    try {
      await fetch(`/api/tasks/${id}`, { method: 'DELETE' });
      setTasks(tasks.filter(t => t.id !== id));
      setLogs(logs.filter(l => l.task_id !== id));
    } catch (error) {
      console.error("Error deleting task:", error);
    }
  };

  const calculateDayProgress = (day: number) => {
    const dayStat = stats.dailyStats.find(s => s.day_number === day);
    if (!dayStat || stats.totalTasks === 0) return 0;
    return Math.round((dayStat.completed / stats.totalTasks) * 100);
  };

  const getDayColor = (progress: number) => {
    if (progress >= 90) return 'bg-ramadan-emerald';
    if (progress >= 50) return 'bg-ramadan-gold';
    if (progress > 0) return 'bg-ramadan-crimson';
    return 'bg-white/10';
  };

  const calculateTotalProgress = () => {
    if (stats.totalTasks === 0) return 0;
    const totalCompleted = stats.dailyStats.reduce((acc, curr) => acc + curr.completed, 0);
    const totalPossible = stats.totalTasks * 30;
    return Math.round((totalCompleted / totalPossible) * 100);
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-ramadan-navy">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <Moon className="w-12 h-12 text-ramadan-gold" />
        </motion.div>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto min-h-screen pb-24 px-4 pt-8 relative overflow-hidden">
      {/* Background Elements */}
      <div className="absolute top-[-10%] right-[-10%] opacity-10 pointer-events-none">
        <Moon size={300} className="text-ramadan-gold" />
      </div>
      
      {/* Header */}
      <header className="mb-8 flex justify-between items-end">
        <div>
          <motion.h1 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-3xl font-bold gold-text font-amiri"
          >
            أهلاً يا براء
          </motion.h1>
          <p className="text-white/60 text-sm mt-1">
            {activeTab === 'today' ? 'كيف حال قلبك اليوم؟' : activeTab === 'history' ? 'سجل طاعاتك الرمضانية' : 'إحصائيات رحلتك الروحانية'}
          </p>
        </div>
        <button 
          onClick={() => setShowSettings(!showSettings)}
          className="p-2 rounded-full bg-white/5 hover:bg-white/10 transition-colors"
        >
          <Settings className="w-6 h-6 text-ramadan-gold" />
        </button>
      </header>

      <AnimatePresence mode="wait">
        {activeTab === 'today' && (
          <motion.div
            key="today"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
          >
            {/* Stats Overview */}
            <section className="grid grid-cols-2 gap-4 mb-8">
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="ramadan-card flex flex-col items-center justify-center py-6"
              >
                <TrendingUp className="w-6 h-6 text-ramadan-emerald mb-2" />
                <span className="text-2xl font-bold">{calculateDayProgress(selectedDay)}%</span>
                <span className="text-xs text-white/50">إنجاز اليوم</span>
              </motion.div>
              <motion.div 
                whileHover={{ scale: 1.02 }}
                className="ramadan-card flex flex-col items-center justify-center py-6"
              >
                <Calendar className="w-6 h-6 text-ramadan-gold mb-2" />
                <span className="text-2xl font-bold">{selectedDay} رمضان</span>
                <span className="text-xs text-white/50">اليوم المختار</span>
              </motion.div>
            </section>

            {/* Daily Quote */}
            {quote && (
              <motion.section 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                className="ramadan-card mb-8 border-r-4 border-r-ramadan-gold italic"
              >
                <p className="text-lg leading-relaxed mb-3 font-amiri">"{quote.text}"</p>
                <div className="flex justify-between items-center text-xs text-white/40">
                  <span className="font-bold gold-text">— {quote.author}</span>
                  <span className="bg-white/10 px-2 py-1 rounded-full">{quote.category}</span>
                </div>
              </motion.section>
            )}

            {/* Day Selector (Today View) */}
            <section className="mb-8 overflow-x-auto pb-2">
              <div className="flex gap-3">
                {Array.from({ length: 30 }, (_, i) => i + 1).map(day => {
                  const progress = calculateDayProgress(day);
                  return (
                    <button
                      key={day}
                      onClick={() => setSelectedDay(day)}
                      className={`flex-shrink-0 w-12 h-16 rounded-xl flex flex-col items-center justify-center transition-all ${
                        selectedDay === day ? 'ring-2 ring-ramadan-gold scale-110' : 'opacity-70'
                      } ${getDayColor(progress)}`}
                    >
                      <span className="text-xs opacity-60">{day}</span>
                      <span className="font-bold">رم</span>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Task List */}
            <section className="space-y-4">
              <div className="flex justify-between items-center mb-4">
                <h2 className="text-xl font-bold flex items-center gap-2">
                  <Star className="w-5 h-5 text-ramadan-gold fill-ramadan-gold" />
                  طاعات اليوم
                </h2>
              </div>
              
              {logs.map((log, index) => (
                <motion.div
                  key={log.task_id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  onClick={() => toggleTask(log.task_id, log.status)}
                  className={`ramadan-card flex items-center justify-between cursor-pointer transition-all ${
                    log.status === 1 ? 'bg-ramadan-emerald/10 border-ramadan-emerald/30' : ''
                  }`}
                >
                  <span className={`text-lg transition-all ${log.status === 1 ? 'line-through opacity-50' : ''}`}>
                    {log.name}
                  </span>
                  {log.status === 1 ? (
                    <CheckCircle2 className="w-6 h-6 text-ramadan-emerald" />
                  ) : (
                    <Circle className="w-6 h-6 text-white/20" />
                  )}
                </motion.div>
              ))}

              <div className="ramadan-card bg-ramadan-gold/10 border-ramadan-gold/30 mt-8">
                <h3 className="text-ramadan-gold font-bold mb-2 flex items-center gap-2">
                  <Heart className="w-4 h-4" />
                  تحدي اليوم
                </h3>
                <p className="text-sm">تصدق اليوم ولو بشق تمرة، أو أدخل السرور على قلب زميل في العمل.</p>
              </div>
            </section>
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-6"
          >
            <div className="ramadan-card">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Calendar className="text-ramadan-gold" />
                سجل الشهر الكريم
              </h3>
              <div className="grid grid-cols-5 gap-3">
                {Array.from({ length: 30 }, (_, i) => i + 1).map(day => {
                  const progress = calculateDayProgress(day);
                  return (
                    <motion.button
                      key={day}
                      whileTap={{ scale: 0.9 }}
                      onClick={() => {
                        setSelectedDay(day);
                        setActiveTab('today');
                      }}
                      className={`aspect-square rounded-xl flex flex-col items-center justify-center transition-all ${getDayColor(progress)}`}
                    >
                      <span className="text-xs opacity-60">{day}</span>
                      <span className="text-xs font-bold">{progress}%</span>
                    </motion.button>
                  );
                })}
              </div>
              <div className="mt-6 flex justify-between text-[10px] text-white/40">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-ramadan-emerald"></div>
                  <span>ممتاز (90%+)</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-ramadan-gold"></div>
                  <span>جيد (50%+)</span>
                </div>
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 rounded-full bg-ramadan-crimson"></div>
                  <span>تقصير</span>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {activeTab === 'stats' && (
          <motion.div
            key="stats"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="space-y-6"
          >
            <div className="ramadan-card text-center py-10">
              <div className="relative w-32 h-32 mx-auto mb-6">
                <svg className="w-full h-full transform -rotate-90">
                  <circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    className="text-white/5"
                  />
                  <motion.circle
                    cx="64"
                    cy="64"
                    r="58"
                    stroke="currentColor"
                    strokeWidth="8"
                    fill="transparent"
                    strokeDasharray={364.4}
                    initial={{ strokeDashoffset: 364.4 }}
                    animate={{ strokeDashoffset: 364.4 - (364.4 * calculateTotalProgress()) / 100 }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="text-ramadan-gold"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-3xl font-bold">{calculateTotalProgress()}%</span>
                  <span className="text-[10px] text-white/40">الإنجاز الكلي</span>
                </div>
              </div>
              <h3 className="text-xl font-bold gold-text">مبارك يا براء!</h3>
              <p className="text-sm text-white/60 mt-2">لقد قطعت شوطاً كبيراً في رحلتك الروحانية هذا الشهر.</p>
            </div>

            <div className="ramadan-card">
              <h3 className="font-bold mb-4">ملخص الأداء</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-white/60">أيام الإنجاز الكامل</span>
                  <span className="font-bold text-ramadan-emerald">
                    {stats.dailyStats.filter(s => (s.completed / stats.totalTasks) >= 0.9).length} أيام
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-white/60">أيام الإنجاز الجيد</span>
                  <span className="font-bold text-ramadan-gold">
                    {stats.dailyStats.filter(s => {
                      const p = s.completed / stats.totalTasks;
                      return p >= 0.5 && p < 0.9;
                    }).length} أيام
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-white/60">إجمالي الطاعات المنجزة</span>
                  <span className="font-bold">
                    {stats.dailyStats.reduce((acc, curr) => acc + curr.completed, 0)} طاعة
                  </span>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <AnimatePresence>
        {showSettings && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-ramadan-navy/95 backdrop-blur-md p-6 overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-2xl font-bold gold-text">إدارة المهام</h2>
              <button onClick={() => setShowSettings(false)} className="p-2">
                <ChevronLeft className="w-8 h-8" />
              </button>
            </div>

            <div className="space-y-6">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newTaskName}
                  onChange={(e) => setNewTaskName(e.target.value)}
                  placeholder="أضف طاعة جديدة..."
                  className="flex-1 bg-white/5 border border-white/10 rounded-xl px-4 py-3 focus:outline-none focus:border-ramadan-gold"
                />
                <button 
                  onClick={addTask}
                  className="bg-ramadan-gold text-ramadan-navy p-3 rounded-xl font-bold"
                >
                  <Plus />
                </button>
              </div>

              <div className="space-y-3">
                {tasks.map(task => (
                  <div key={task.id} className="ramadan-card flex items-center justify-between">
                    <span>{task.name}</span>
                    <button 
                      onClick={() => deleteTask(task.id)}
                      className="text-ramadan-crimson p-2 hover:bg-ramadan-crimson/10 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="mt-12 p-4 bg-white/5 rounded-2xl text-center text-sm text-white/40">
              <p>هذا النظام مصمم خصيصاً للأخ البراء شكري</p>
              <p className="mt-1">ثبّتك الله وأعانك على طاعته</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 h-20 bg-ramadan-navy/80 backdrop-blur-xl border-t border-white/5 flex items-center justify-around px-8 z-40">
        <button 
          onClick={() => setActiveTab('today')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'today' ? 'gold-text' : 'text-white/40'}`}
        >
          <Moon className="w-6 h-6" />
          <span className="text-[10px] mt-1">اليوم</span>
        </button>
        <button 
          onClick={() => setActiveTab('history')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'history' ? 'gold-text' : 'text-white/40'}`}
        >
          <Calendar className="w-6 h-6" />
          <span className="text-[10px] mt-1">السجل</span>
        </button>
        <button 
          onClick={() => setActiveTab('stats')}
          className={`flex flex-col items-center transition-colors ${activeTab === 'stats' ? 'gold-text' : 'text-white/40'}`}
        >
          <TrendingUp className="w-6 h-6" />
          <span className="text-[10px] mt-1">إحصائيات</span>
        </button>
      </nav>
    </div>
  );
}
