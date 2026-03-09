import { useState, useEffect, useCallback, useRef } from "react";

// ============================================================
// CONSTANTS & HELPERS
// ============================================================
const PRIORITIES = { LOW: "Low", MEDIUM: "Medium", HIGH: "High" };
const STATUSES = { PENDING: "Pending", COMPLETED: "Completed", MISSED: "Missed" };
const VIEWS = { DASHBOARD: "dashboard", CALENDAR: "calendar", LIST: "list" };

const PRIORITY_COLORS = {
  Low: { bg: "bg-sky-500/20", text: "text-sky-300", border: "border-sky-500/40", dot: "bg-sky-400" },
  Medium: { bg: "bg-amber-500/20", text: "text-amber-300", border: "border-amber-500/40", dot: "bg-amber-400" },
  High: { bg: "bg-rose-500/20", text: "text-rose-300", border: "border-rose-500/40", dot: "bg-rose-400" },
};

const STATUS_COLORS = {
  Pending: { bg: "bg-amber-400", light: "bg-amber-400/20", text: "text-amber-300", border: "border-amber-400/50" },
  Completed: { bg: "bg-emerald-400", light: "bg-emerald-400/20", text: "text-emerald-300", border: "border-emerald-400/50" },
  Missed: { bg: "bg-rose-400", light: "bg-rose-400/20", text: "text-rose-300", border: "border-rose-400/50" },
};

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2);

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const formatDate = (dateStr) => {
  if (!dateStr) return "";
  const [y, m, d] = dateStr.split("-");
  const months = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  return `${months[parseInt(m) - 1]} ${parseInt(d)}, ${y}`;
};

const formatTime = (timeStr) => {
  if (!timeStr) return "";
  const [h, m] = timeStr.split(":");
  const hour = parseInt(h);
  return `${hour % 12 || 12}:${m} ${hour < 12 ? "AM" : "PM"}`;
};

const getDaysInMonth = (year, month) => new Date(year, month + 1, 0).getDate();
const getFirstDayOfMonth = (year, month) => new Date(year, month, 1).getDay();

const MONTH_NAMES = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const DAY_NAMES = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

// ============================================================
// LOCAL STORAGE
// ============================================================
const loadTasks = () => {
  try { return JSON.parse(localStorage.getItem("planner_tasks") || "[]"); } catch { return []; }
};
const saveTasks = (tasks) => localStorage.setItem("planner_tasks", JSON.stringify(tasks));
const loadStreak = () => {
  try { return JSON.parse(localStorage.getItem("planner_streak") || '{"count":0,"lastDate":""}'); } catch { return { count: 0, lastDate: "" }; }
};
const saveStreak = (s) => localStorage.setItem("planner_streak", JSON.stringify(s));

// ============================================================
// ICONS
// ============================================================
const Icon = ({ name, size = 18, className = "" }) => {
  const icons = {
    dashboard: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
    calendar: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
    list: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>,
    plus: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
    edit: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>,
    trash: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
    x: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    check: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="20 6 9 17 4 12"/></svg>,
    moon: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>,
    sun: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/></svg>,
    flame: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/></svg>,
    chevLeft: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="15 18 9 12 15 6"/></svg>,
    chevRight: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><polyline points="9 18 15 12 9 6"/></svg>,
    clock: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
    target: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>,
    menu: <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className={className}><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
  };
  return icons[name] || null;
};

// ============================================================
// TASK MODAL
// ============================================================
const TaskModal = ({ task, defaultDate, onSave, onClose, dark }) => {
  const [form, setForm] = useState(task || {
    title: "", description: "", date: defaultDate || today(),
    time: "", priority: PRIORITIES.MEDIUM, status: STATUSES.PENDING,
  });
  const [errors, setErrors] = useState({});

  const validate = () => {
    const e = {};
    if (!form.title.trim()) e.title = "Title is required";
    if (!form.date) e.date = "Date is required";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = () => {
    if (!validate()) return;
    onSave({ ...form, id: task?.id || uid(), createdAt: task?.createdAt || new Date().toISOString() });
  };

  const field = "w-full px-3 py-2.5 rounded-xl text-sm outline-none transition-all duration-200 border " +
    (dark ? "bg-slate-800 border-slate-600 text-slate-100 placeholder-slate-400 focus:border-violet-400 focus:bg-slate-750" 
           : "bg-white border-slate-200 text-slate-800 placeholder-slate-400 focus:border-violet-400");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{backdropFilter:"blur(8px)", background:"rgba(0,0,0,0.6)"}}>
      <div className={`relative w-full max-w-md rounded-2xl shadow-2xl ${dark ? "bg-slate-850 border border-slate-700" : "bg-white border border-slate-200"}`}
        style={{background: dark ? "#1a1f2e" : "white", animation:"modalIn 0.2s ease-out"}}>
        
        {/* Header */}
        <div className={`flex items-center justify-between px-6 pt-6 pb-4 border-b ${dark ? "border-slate-700" : "border-slate-100"}`}>
          <h2 className={`text-lg font-bold tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>
            {task ? "Edit Task" : "New Task"}
          </h2>
          <button onClick={onClose} className={`p-1.5 rounded-lg transition-colors ${dark ? "hover:bg-slate-700 text-slate-400" : "hover:bg-slate-100 text-slate-500"}`}>
            <Icon name="x" size={18} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-4">
          {/* Title */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Title *</label>
            <input className={field + (errors.title ? " border-rose-400" : "")}
              placeholder="What needs to be done?" value={form.title}
              onChange={e => setForm(f => ({...f, title: e.target.value}))} />
            {errors.title && <p className="text-rose-400 text-xs mt-1">{errors.title}</p>}
          </div>

          {/* Description */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Description</label>
            <textarea className={field + " resize-none"} rows={3} placeholder="Add details..."
              value={form.description} onChange={e => setForm(f => ({...f, description: e.target.value}))} />
          </div>

          {/* Date & Time */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Date *</label>
              <input type="date" className={field + (errors.date ? " border-rose-400" : "")}
                value={form.date} onChange={e => setForm(f => ({...f, date: e.target.value}))} />
            </div>
            <div>
              <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Time</label>
              <input type="time" className={field}
                value={form.time} onChange={e => setForm(f => ({...f, time: e.target.value}))} />
            </div>
          </div>

          {/* Priority */}
          <div>
            <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Priority</label>
            <div className="flex gap-2">
              {Object.values(PRIORITIES).map(p => (
                <button key={p} onClick={() => setForm(f => ({...f, priority: p}))}
                  className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${form.priority === p
                    ? PRIORITY_COLORS[p].bg + " " + PRIORITY_COLORS[p].text + " " + PRIORITY_COLORS[p].border
                    : dark ? "border-slate-600 text-slate-400 hover:border-slate-500" : "border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          {/* Status (edit only) */}
          {task && (
            <div>
              <label className={`block text-xs font-semibold mb-1.5 uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>Status</label>
              <div className="flex gap-2">
                {Object.values(STATUSES).map(s => (
                  <button key={s} onClick={() => setForm(f => ({...f, status: s}))}
                    className={`flex-1 py-2 rounded-xl text-xs font-semibold border transition-all ${form.status === s
                      ? STATUS_COLORS[s].light + " " + STATUS_COLORS[s].text + " " + STATUS_COLORS[s].border
                      : dark ? "border-slate-600 text-slate-400 hover:border-slate-500" : "border-slate-200 text-slate-500 hover:border-slate-300"}`}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={`flex gap-3 px-6 pb-6`}>
          <button onClick={onClose} className={`flex-1 py-2.5 rounded-xl text-sm font-semibold transition-colors ${dark ? "bg-slate-700 text-slate-300 hover:bg-slate-600" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
            Cancel
          </button>
          <button onClick={handleSubmit}
            className="flex-1 py-2.5 rounded-xl text-sm font-bold text-white transition-all hover:opacity-90 active:scale-95"
            style={{background:"linear-gradient(135deg, #7c3aed, #a855f7)"}}>
            {task ? "Save Changes" : "Create Task"}
          </button>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// TASK CARD
// ============================================================
const TaskCard = ({ task, onEdit, onDelete, onStatusChange, dark }) => {
  const sc = STATUS_COLORS[task.status];
  const pc = PRIORITY_COLORS[task.priority];
  const nextStatus = task.status === STATUSES.PENDING ? STATUSES.COMPLETED
    : task.status === STATUSES.COMPLETED ? STATUSES.MISSED : STATUSES.PENDING;

  return (
    <div className={`group relative rounded-2xl p-4 border transition-all duration-200 hover:shadow-lg ${dark ? "bg-slate-800/60 border-slate-700 hover:border-slate-500" : "bg-white border-slate-100 hover:border-slate-200 hover:shadow-slate-100"}`}
      style={{animation:"fadeUp 0.3s ease-out"}}>
      
      {/* Left accent */}
      <div className={`absolute left-0 top-4 bottom-4 w-0.5 rounded-full ${sc.bg}`} />
      
      <div className="flex items-start gap-3 pl-2">
        {/* Status toggle button */}
        <button onClick={() => onStatusChange(task.id, nextStatus)}
          className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-all ${
            task.status === STATUSES.COMPLETED ? "bg-emerald-400 border-emerald-400" 
            : task.status === STATUSES.MISSED ? "bg-rose-400 border-rose-400"
            : dark ? "border-slate-500 hover:border-amber-400" : "border-slate-300 hover:border-amber-400"}`}>
          {task.status === STATUSES.COMPLETED && <Icon name="check" size={11} className="text-white" />}
          {task.status === STATUSES.MISSED && <Icon name="x" size={11} className="text-white" />}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h3 className={`text-sm font-semibold leading-tight ${task.status === STATUSES.COMPLETED ? "line-through opacity-50" : dark ? "text-white" : "text-slate-800"}`}>
              {task.title}
            </h3>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
              <button onClick={() => onEdit(task)} className={`p-1.5 rounded-lg transition-colors ${dark ? "hover:bg-slate-700 text-slate-400" : "hover:bg-slate-100 text-slate-400"}`}>
                <Icon name="edit" size={13} />
              </button>
              <button onClick={() => onDelete(task.id)} className={`p-1.5 rounded-lg transition-colors ${dark ? "hover:bg-rose-900/40 text-slate-400 hover:text-rose-400" : "hover:bg-rose-50 text-slate-400 hover:text-rose-500"}`}>
                <Icon name="trash" size={13} />
              </button>
            </div>
          </div>
          
          {task.description && (
            <p className={`text-xs mt-1 leading-relaxed ${dark ? "text-slate-400" : "text-slate-500"}`}>{task.description}</p>
          )}

          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${sc.light} ${sc.text} ${sc.border}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${sc.bg}`} />
              {task.status}
            </span>
            <span className={`inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full border ${pc.bg} ${pc.text} ${pc.border}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${pc.dot}`} />
              {task.priority}
            </span>
            {task.time && (
              <span className={`inline-flex items-center gap-1 text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>
                <Icon name="clock" size={11} />
                {formatTime(task.time)}
              </span>
            )}
            <span className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>{formatDate(task.date)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

// ============================================================
// DASHBOARD VIEW
// ============================================================
const DashboardView = ({ tasks, streak, dark, onNewTask }) => {
  const total = tasks.length;
  const completed = tasks.filter(t => t.status === STATUSES.COMPLETED).length;
  const missed = tasks.filter(t => t.status === STATUSES.MISSED).length;
  const pending = tasks.filter(t => t.status === STATUSES.PENDING).length;
  const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
  const todayTasks = tasks.filter(t => t.date === today());
  const todayDone = todayTasks.filter(t => t.status === STATUSES.COMPLETED).length;

  const StatCard = ({ label, value, color, icon }) => (
    <div className={`rounded-2xl p-5 border transition-all ${dark ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-100"}`}>
      <div className="flex items-center justify-between mb-3">
        <span className={`text-xs font-semibold uppercase tracking-wider ${dark ? "text-slate-400" : "text-slate-500"}`}>{label}</span>
        <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${color}`}>{icon}</div>
      </div>
      <div className={`text-3xl font-black tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>{value}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className={`text-2xl font-black tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>Dashboard</h1>
          <p className={`text-sm mt-0.5 ${dark ? "text-slate-400" : "text-slate-500"}`}>
            {new Date().toLocaleDateString("en-US", {weekday:"long", month:"long", day:"numeric"})}
          </p>
        </div>
        <button onClick={onNewTask}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white shadow-lg hover:opacity-90 active:scale-95 transition-all"
          style={{background:"linear-gradient(135deg, #7c3aed, #a855f7)"}}>
          <Icon name="plus" size={16} />New Task
        </button>
      </div>

      {/* Progress Ring */}
      <div className={`rounded-2xl p-6 border ${dark ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-100"}`}>
        <div className="flex items-center gap-6">
          <div className="relative flex-shrink-0">
            <svg width="100" height="100" style={{transform:"rotate(-90deg)"}}>
              <circle cx="50" cy="50" r="40" fill="none" stroke={dark ? "#1e293b" : "#f1f5f9"} strokeWidth="8"/>
              <circle cx="50" cy="50" r="40" fill="none" stroke="url(#progressGrad)" strokeWidth="8"
                strokeDasharray={`${2 * Math.PI * 40}`}
                strokeDashoffset={`${2 * Math.PI * 40 * (1 - pct / 100)}`}
                strokeLinecap="round" style={{transition:"stroke-dashoffset 1s ease"}} />
              <defs>
                <linearGradient id="progressGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7c3aed"/>
                  <stop offset="100%" stopColor="#a855f7"/>
                </linearGradient>
              </defs>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className={`text-xl font-black ${dark ? "text-white" : "text-slate-800"}`}>{pct}%</span>
            </div>
          </div>
          <div className="flex-1">
            <h3 className={`text-lg font-bold ${dark ? "text-white" : "text-slate-800"}`}>Overall Progress</h3>
            <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>{completed} of {total} tasks completed</p>
            <div className="mt-3 grid grid-cols-3 gap-3">
              {[{l:"Today",v:`${todayDone}/${todayTasks.length}`},{l:"Streak",v:`${streak.count}🔥`},{l:"Missed",v:missed}].map(i => (
                <div key={i.l} className={`text-center p-2 rounded-xl ${dark ? "bg-slate-700" : "bg-slate-50"}`}>
                  <div className={`text-lg font-bold ${dark ? "text-white" : "text-slate-800"}`}>{i.v}</div>
                  <div className={`text-xs ${dark ? "text-slate-400" : "text-slate-500"}`}>{i.l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Total Tasks" value={total} color="bg-violet-500/20 text-violet-400" icon={<Icon name="target" size={16}/>} />
        <StatCard label="Completed" value={completed} color="bg-emerald-500/20 text-emerald-400" icon={<Icon name="check" size={16}/>} />
        <StatCard label="Pending" value={pending} color="bg-amber-500/20 text-amber-400" icon={<Icon name="clock" size={16}/>} />
        <StatCard label="Missed" value={missed} color="bg-rose-500/20 text-rose-400" icon={<Icon name="x" size={16}/>} />
      </div>

      {/* Streak */}
      <div className={`rounded-2xl p-5 border ${dark ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-100"}`}>
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/20 flex items-center justify-center text-orange-400">
            <Icon name="flame" size={22} />
          </div>
          <div>
            <h3 className={`font-bold ${dark ? "text-white" : "text-slate-800"}`}>{streak.count} Day Streak 🔥</h3>
            <p className={`text-sm ${dark ? "text-slate-400" : "text-slate-500"}`}>
              {streak.count === 0 ? "Complete all tasks today to start a streak!" : `Last active: ${formatDate(streak.lastDate)}`}
            </p>
          </div>
        </div>
        {streak.count > 0 && (
          <div className="mt-4 flex gap-1">
            {Array.from({length: Math.min(streak.count, 14)}).map((_,i) => (
              <div key={i} className="flex-1 h-2 rounded-full bg-orange-400/60" style={{opacity: 0.4 + (i/14)*0.6}} />
            ))}
          </div>
        )}
      </div>

      {/* Today's tasks */}
      {todayTasks.length > 0 && (
        <div>
          <h2 className={`text-sm font-bold uppercase tracking-wider mb-3 ${dark ? "text-slate-400" : "text-slate-500"}`}>Today's Tasks</h2>
          <div className="space-y-2">
            {todayTasks.slice(0,5).map(t => (
              <div key={t.id} className={`flex items-center gap-3 p-3 rounded-xl border ${dark ? "bg-slate-800/40 border-slate-700" : "bg-slate-50 border-slate-100"}`}>
                <div className={`w-2 h-2 rounded-full flex-shrink-0 ${STATUS_COLORS[t.status].bg}`} />
                <span className={`flex-1 text-sm ${t.status === STATUSES.COMPLETED ? "line-through opacity-50" : dark ? "text-slate-300" : "text-slate-700"}`}>{t.title}</span>
                {t.time && <span className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>{formatTime(t.time)}</span>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================
// CALENDAR VIEW
// ============================================================
const CalendarView = ({ tasks, onNewTask, onEdit, onDelete, onStatusChange, dark }) => {
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());
  const [selectedDate, setSelectedDate] = useState(today());
  const [dragTask, setDragTask] = useState(null);

  const daysInMonth = getDaysInMonth(calYear, calMonth);
  const firstDay = getFirstDayOfMonth(calYear, calMonth);
  const todayStr = today();

  const getTasksForDate = (dateStr) => tasks.filter(t => t.date === dateStr);

  const prevMonth = () => { if (calMonth === 0) { setCalYear(y => y-1); setCalMonth(11); } else setCalMonth(m => m-1); };
  const nextMonth = () => { if (calMonth === 11) { setCalYear(y => y+1); setCalMonth(0); } else setCalMonth(m => m+1); };

  const handleDrop = (e, dateStr) => {
    e.preventDefault();
    if (dragTask) { onEdit({...dragTask, date: dateStr}); setDragTask(null); }
  };

  const selectedTasks = getTasksForDate(selectedDate);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className={`text-2xl font-black tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>Calendar</h1>
        <button onClick={() => onNewTask(selectedDate)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 active:scale-95 transition-all"
          style={{background:"linear-gradient(135deg, #7c3aed, #a855f7)"}}>
          <Icon name="plus" size={16}/>Add Task
        </button>
      </div>

      {/* Calendar */}
      <div className={`rounded-2xl border overflow-hidden ${dark ? "bg-slate-800/60 border-slate-700" : "bg-white border-slate-100"}`}>
        {/* Month nav */}
        <div className={`flex items-center justify-between px-5 py-4 border-b ${dark ? "border-slate-700" : "border-slate-100"}`}>
          <button onClick={prevMonth} className={`p-2 rounded-xl transition-colors ${dark ? "hover:bg-slate-700 text-slate-400" : "hover:bg-slate-100 text-slate-500"}`}><Icon name="chevLeft" size={16}/></button>
          <h2 className={`text-base font-bold ${dark ? "text-white" : "text-slate-800"}`}>{MONTH_NAMES[calMonth]} {calYear}</h2>
          <button onClick={nextMonth} className={`p-2 rounded-xl transition-colors ${dark ? "hover:bg-slate-700 text-slate-400" : "hover:bg-slate-100 text-slate-500"}`}><Icon name="chevRight" size={16}/></button>
        </div>

        {/* Day names */}
        <div className="grid grid-cols-7 px-2 pt-2">
          {DAY_NAMES.map(d => (
            <div key={d} className={`text-center text-xs font-semibold py-2 ${dark ? "text-slate-500" : "text-slate-400"}`}>{d}</div>
          ))}
        </div>

        {/* Days grid */}
        <div className="grid grid-cols-7 gap-px px-2 pb-3">
          {Array.from({length: firstDay}).map((_, i) => <div key={`e${i}`} />)}
          {Array.from({length: daysInMonth}).map((_, i) => {
            const day = i + 1;
            const dateStr = `${calYear}-${String(calMonth+1).padStart(2,"0")}-${String(day).padStart(2,"0")}`;
            const dayTasks = getTasksForDate(dateStr);
            const isToday = dateStr === todayStr;
            const isSelected = dateStr === selectedDate;

            return (
              <div key={day} className={`relative min-h-[60px] p-1.5 rounded-xl cursor-pointer transition-all
                ${isSelected ? "ring-2 ring-violet-400" : ""}
                ${isToday ? (dark ? "bg-violet-900/30" : "bg-violet-50") : (dark ? "hover:bg-slate-700/60" : "hover:bg-slate-50")}
              `}
                onClick={() => setSelectedDate(dateStr)}
                onDragOver={e => e.preventDefault()}
                onDrop={e => handleDrop(e, dateStr)}>
                <span className={`text-xs font-bold ${isToday ? "text-violet-400" : dark ? "text-slate-400" : "text-slate-600"}`}>{day}</span>
                <div className="mt-1 space-y-0.5">
                  {dayTasks.slice(0,3).map(t => (
                    <div key={t.id} draggable
                      onDragStart={() => setDragTask(t)}
                      className={`text-xs px-1 py-0.5 rounded truncate cursor-grab active:cursor-grabbing font-medium ${
                        t.status === STATUSES.COMPLETED ? "bg-emerald-500/20 text-emerald-400"
                        : t.status === STATUSES.MISSED ? "bg-rose-500/20 text-rose-400"
                        : "bg-amber-500/20 text-amber-400"}`}>
                      {t.title}
                    </div>
                  ))}
                  {dayTasks.length > 3 && (
                    <div className={`text-xs px-1 ${dark ? "text-slate-500" : "text-slate-400"}`}>+{dayTasks.length-3} more</div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected day tasks */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className={`text-sm font-bold ${dark ? "text-white" : "text-slate-800"}`}>
            {selectedDate === todayStr ? "Today" : formatDate(selectedDate)}
            <span className={`ml-2 text-xs font-normal ${dark ? "text-slate-500" : "text-slate-400"}`}>({selectedTasks.length} tasks)</span>
          </h2>
          <button onClick={() => onNewTask(selectedDate)} className={`text-xs font-semibold text-violet-400 hover:text-violet-300`}>+ Add</button>
        </div>
        {selectedTasks.length === 0
          ? <div className={`text-center py-8 rounded-2xl border border-dashed ${dark ? "border-slate-700 text-slate-500" : "border-slate-200 text-slate-400"}`}>No tasks for this day</div>
          : <div className="space-y-2">{selectedTasks.map(t => <TaskCard key={t.id} task={t} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange} dark={dark}/>)}</div>
        }
      </div>
    </div>
  );
};

// ============================================================
// LIST VIEW
// ============================================================
const ListView = ({ tasks, onNewTask, onEdit, onDelete, onStatusChange, dark }) => {
  const [filter, setFilter] = useState("all");
  const todayStr = today();

  const filters = [
    { id: "all", label: "All" },
    { id: "today", label: "Today" },
    { id: "pending", label: "Pending" },
    { id: "completed", label: "Completed" },
    { id: "missed", label: "Missed" },
  ];

  const filtered = tasks.filter(t => {
    if (filter === "all") return true;
    if (filter === "today") return t.date === todayStr;
    if (filter === "pending") return t.status === STATUSES.PENDING;
    if (filter === "completed") return t.status === STATUSES.COMPLETED;
    if (filter === "missed") return t.status === STATUSES.MISSED;
    return true;
  }).sort((a, b) => new Date(b.date) - new Date(a.date) || (b.time || "").localeCompare(a.time || ""));

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className={`text-2xl font-black tracking-tight ${dark ? "text-white" : "text-slate-800"}`}>Tasks</h1>
        <button onClick={() => onNewTask()}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white hover:opacity-90 active:scale-95 transition-all"
          style={{background:"linear-gradient(135deg, #7c3aed, #a855f7)"}}>
          <Icon name="plus" size={16}/>New Task
        </button>
      </div>

      {/* Filter Pills */}
      <div className={`flex gap-1.5 p-1.5 rounded-2xl ${dark ? "bg-slate-800/60" : "bg-slate-100"}`}>
        {filters.map(f => {
          const count = f.id === "all" ? tasks.length
            : f.id === "today" ? tasks.filter(t => t.date === todayStr).length
            : tasks.filter(t => t.status === f.id.charAt(0).toUpperCase() + f.id.slice(1)).length;
          return (
            <button key={f.id} onClick={() => setFilter(f.id)}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold transition-all ${
                filter === f.id
                  ? "bg-white shadow text-violet-600" + (dark ? " bg-slate-700 text-violet-400 shadow-slate-900" : "")
                  : dark ? "text-slate-400 hover:text-slate-300" : "text-slate-500 hover:text-slate-700"
              }`}>
              {f.label}
              <span className={`text-xs ${filter === f.id ? "text-violet-400" : dark ? "text-slate-600" : "text-slate-400"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Task list */}
      {filtered.length === 0
        ? <div className={`text-center py-16 rounded-2xl border border-dashed ${dark ? "border-slate-700 text-slate-500" : "border-slate-200 text-slate-400"}`}>
            <Icon name="target" size={32} className="mx-auto mb-3 opacity-30"/>
            <p className="text-sm">No tasks found</p>
          </div>
        : <div className="space-y-2">
            {filtered.map(t => <TaskCard key={t.id} task={t} onEdit={onEdit} onDelete={onDelete} onStatusChange={onStatusChange} dark={dark}/>)}
          </div>
      }
    </div>
  );
};

// ============================================================
// MAIN APP
// ============================================================
export default function App() {
  const [tasks, setTasks] = useState(loadTasks);
  const [dark, setDark] = useState(() => localStorage.getItem("planner_dark") === "true");
  const [view, setView] = useState(VIEWS.DASHBOARD);
  const [modal, setModal] = useState(null); // null | { task?, defaultDate? }
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [streak, setStreak] = useState(loadStreak);

  // Auto-save tasks
  useEffect(() => { saveTasks(tasks); }, [tasks]);
  useEffect(() => { localStorage.setItem("planner_dark", dark); }, [dark]);
  useEffect(() => { saveStreak(streak); }, [streak]);

  // Auto-mark missed tasks
  useEffect(() => {
    const checkMissed = () => {
      const now = new Date();
      const nowStr = today();
      setTasks(prev => prev.map(t => {
        if (t.status !== STATUSES.PENDING) return t;
        const taskDate = t.date;
        if (taskDate < nowStr) return {...t, status: STATUSES.MISSED};
        if (taskDate === nowStr && t.time) {
          const [h,m] = t.time.split(":").map(Number);
          const taskTime = new Date(); taskTime.setHours(h,m,0,0);
          if (now > taskTime) return {...t, status: STATUSES.MISSED};
        }
        return t;
      }));
    };
    checkMissed();
    const interval = setInterval(checkMissed, 60000);
    return () => clearInterval(interval);
  }, []);

  // Update streak
  useEffect(() => {
    const todayStr = today();
    const todayTasks = tasks.filter(t => t.date === todayStr);
    if (todayTasks.length > 0 && todayTasks.every(t => t.status === STATUSES.COMPLETED)) {
      setStreak(prev => {
        if (prev.lastDate === todayStr) return prev;
        const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
        const yStr = yesterday.toISOString().split("T")[0];
        const newCount = prev.lastDate === yStr ? prev.count + 1 : 1;
        return { count: newCount, lastDate: todayStr };
      });
    }
  }, [tasks]);

  const handleSave = (task) => {
    setTasks(prev => {
      const idx = prev.findIndex(t => t.id === task.id);
      return idx >= 0 ? prev.map(t => t.id === task.id ? task : t) : [...prev, task];
    });
    setModal(null);
  };

  const handleDelete = (id) => setTasks(prev => prev.filter(t => t.id !== id));
  const handleStatusChange = (id, status) => setTasks(prev => prev.map(t => t.id === id ? {...t, status} : t));
  const handleEdit = (task) => setModal({ task });
  const handleNewTask = (defaultDate) => setModal({ defaultDate });

  const navItems = [
    { id: VIEWS.DASHBOARD, label: "Dashboard", icon: "dashboard" },
    { id: VIEWS.CALENDAR, label: "Calendar", icon: "calendar" },
    { id: VIEWS.LIST, label: "Tasks", icon: "list" },
  ];

  const bg = dark ? "bg-slate-900" : "bg-slate-50";
  const sidebarBg = dark ? "bg-slate-900 border-slate-700/50" : "bg-white border-slate-200";

  return (
    <div className={`min-h-screen ${bg} font-sans`} style={{fontFamily:"'DM Sans', system-ui, sans-serif"}}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes modalIn { from { opacity:0; transform:scale(0.95) translateY(10px) } to { opacity:1; transform:scale(1) translateY(0) } }
        @keyframes fadeUp { from { opacity:0; transform:translateY(8px) } to { opacity:1; transform:translateY(0) } }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #4b5563; border-radius: 2px; }
        input[type="date"]::-webkit-calendar-picker-indicator,
        input[type="time"]::-webkit-calendar-picker-indicator { filter: ${dark ? "invert(1)" : "none"}; opacity: 0.5; }
      `}</style>

      <div className="flex h-screen overflow-hidden">
        {/* Sidebar */}
        <aside className={`fixed inset-y-0 left-0 z-30 w-56 border-r flex flex-col transition-transform duration-300 ${sidebarBg} 
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"} lg:translate-x-0 lg:static lg:flex`}>
          {/* Logo */}
          <div className={`px-5 py-5 border-b ${dark ? "border-slate-700/50" : "border-slate-100"}`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{background:"linear-gradient(135deg, #7c3aed, #a855f7)"}}>
                <Icon name="target" size={16} className="text-white"/>
              </div>
              <div>
                <div className={`text-sm font-black tracking-tight leading-none ${dark ? "text-white" : "text-slate-800"}`}>Planify</div>
                <div className={`text-xs ${dark ? "text-slate-500" : "text-slate-400"}`}>Task Planner</div>
              </div>
            </div>
          </div>

          {/* Nav */}
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navItems.map(item => (
              <button key={item.id} onClick={() => { setView(item.id); setSidebarOpen(false); }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                  view === item.id
                    ? "text-white shadow-lg" + (dark ? "" : "")
                    : dark ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
                }`}
                style={view === item.id ? {background:"linear-gradient(135deg, #7c3aed, #a855f7)"} : {}}>
                <Icon name={item.icon} size={16}/>
                {item.label}
              </button>
            ))}
          </nav>

          {/* Bottom */}
          <div className={`px-3 py-4 border-t ${dark ? "border-slate-700/50" : "border-slate-100"}`}>
            {/* Streak badge */}
            <div className={`flex items-center gap-2 px-3 py-2 rounded-xl mb-3 ${dark ? "bg-slate-800" : "bg-orange-50"}`}>
              <Icon name="flame" size={16} className="text-orange-400"/>
              <span className={`text-xs font-semibold ${dark ? "text-slate-300" : "text-slate-600"}`}>{streak.count} day streak</span>
            </div>
            <button onClick={() => setDark(d => !d)}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${dark ? "text-slate-400 hover:bg-slate-800 hover:text-slate-200" : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"}`}>
              <Icon name={dark ? "sun" : "moon"} size={16}/>
              {dark ? "Light Mode" : "Dark Mode"}
            </button>
          </div>
        </aside>

        {/* Overlay (mobile) */}
        {sidebarOpen && <div className="fixed inset-0 z-20 bg-black/50 lg:hidden" onClick={() => setSidebarOpen(false)}/>}

        {/* Main */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Mobile topbar */}
          <div className={`lg:hidden flex items-center justify-between px-4 py-3 border-b ${dark ? "bg-slate-900 border-slate-700/50" : "bg-white border-slate-200"}`}>
            <button onClick={() => setSidebarOpen(true)} className={dark ? "text-slate-400" : "text-slate-500"}><Icon name="menu" size={20}/></button>
            <div className={`text-sm font-bold ${dark ? "text-white" : "text-slate-800"}`}>Planify</div>
            <button onClick={() => setDark(d => !d)} className={dark ? "text-slate-400" : "text-slate-500"}><Icon name={dark ? "sun" : "moon"} size={18}/></button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto">
            <div className="max-w-2xl mx-auto px-4 py-6">
              {view === VIEWS.DASHBOARD && (
                <DashboardView tasks={tasks} streak={streak} dark={dark} onNewTask={handleNewTask}/>
              )}
              {view === VIEWS.CALENDAR && (
                <CalendarView tasks={tasks} onNewTask={handleNewTask} onEdit={handleEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} dark={dark}/>
              )}
              {view === VIEWS.LIST && (
                <ListView tasks={tasks} onNewTask={handleNewTask} onEdit={handleEdit} onDelete={handleDelete} onStatusChange={handleStatusChange} dark={dark}/>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* Modal */}
      {modal && (
        <TaskModal
          task={modal.task}
          defaultDate={modal.defaultDate}
          onSave={handleSave}
          onClose={() => setModal(null)}
          dark={dark}
        />
      )}
    </div>
  );
}
