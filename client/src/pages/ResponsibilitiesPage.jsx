import React, { useEffect, useState } from 'react';
import { CheckCircle2, Clock, CircleDashed, Phone } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { cacheCollection, retreatDb } from '../db/retreatDb';

const STATUS_OPTIONS = ['Pending', 'In Progress', 'Completed'];

export default function ResponsibilitiesPage() {
  const { participant, isOnline, refreshSyncTime, enqueueMutation } = useAuth();
  const [coordinators, setCoordinators] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        if (isOnline) {
          const { data } = await api.get('/responsibilities');
          setCoordinators(data.coordinators || []);
          setTasks(data.tasks || []);
          await cacheCollection('coordinators', data.coordinators || []);
          await cacheCollection('tasks', data.tasks || []);
          await refreshSyncTime();
        } else {
          setCoordinators(await retreatDb.coordinators.toArray());
          setTasks(await retreatDb.tasks.toArray());
        }
      } catch {
        setCoordinators(await retreatDb.coordinators.toArray());
        setTasks(await retreatDb.tasks.toArray());
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isOnline]);

  const updateTaskStatus = async (taskId, status) => {
    // Save locally first
    setTasks((prev) => prev.map((t) => (t._id === taskId ? { ...t, status } : t)));
    await retreatDb.tasks.update(taskId, { status });

    if (!isOnline) {
      await enqueueMutation('TASK_STATUS_UPDATE', { taskId, status });
      return;
    }
    try {
      const { data } = await api.patch(`/responsibilities/tasks/${taskId}/status`, { status });
      setTasks((prev) => prev.map((t) => (t._id === taskId ? data : t)));
      await retreatDb.tasks.put(data);
    } catch {
      await enqueueMutation('TASK_STATUS_UPDATE', { taskId, status });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-slate-900">Trip Coordinators & Responsibilities</h2>
        <p className="text-sm text-slate-500">Assigned retreat leads, responsibilities, and task progress</p>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-28 rounded-2xl bg-slate-200 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {coordinators.map((coord) => {
            const coordTasks = tasks.filter((t) => t.coordinator === coord._id);
            const hasPhone = coord.mobileNumber && coord.mobileNumber !== 'Pending Verification';
            return (
              <div key={coord._id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-slate-900">{coord.name}</h3>
                    <p className="text-xs font-semibold text-mountain-600">{coord.role}</p>
                  </div>
                  {hasPhone ? (
                    <a
                      href={`tel:${coord.mobileNumber}`}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
                    >
                      <Phone className="w-3 h-3" />
                      Call
                    </a>
                  ) : (
                    <span className="text-[11px] px-2 py-0.5 rounded-lg bg-slate-100 text-slate-500">
                      Pending Verification
                    </span>
                  )}
                </div>

                {coord.responsibilities?.length > 0 && (
                  <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
                    {coord.responsibilities.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                )}

                <div className="space-y-2 pt-2 border-t border-slate-100">
                  {coordTasks.map((task) => (
                    <div key={task._id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-800">{task.title}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600">
                          {task.status === 'Completed' ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          ) : task.status === 'In Progress' ? (
                            <Clock className="w-3.5 h-3.5 text-amber-600" />
                          ) : (
                            <CircleDashed className="w-3.5 h-3.5 text-slate-400" />
                          )}
                          {task.status}
                        </span>
                      </div>
                      {participant?.isCoordinator && (
                        <div className="flex gap-1.5">
                          {STATUS_OPTIONS.map((st) => (
                            <button
                              key={st}
                              onClick={() => updateTaskStatus(task._id, st)}
                              className={`px-2 py-1 rounded-lg text-[11px] font-medium transition ${
                                task.status === st
                                  ? 'bg-navy-900 text-white'
                                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {st}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
