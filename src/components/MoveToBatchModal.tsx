import { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';

interface BatchOption {
    id: number;
    name: string;
    code: string;
    status: string;
    instructor?: { id: number; name: string };
}

interface MoveToBatchModalProps {
    isOpen: boolean;
    onClose: () => void;
    learner: { id: number; name: string; isUnpaidIntern?: boolean } | null;
    onSuccess?: (msg: string) => void;
}

export default function MoveToBatchModal({ isOpen, onClose, learner, onSuccess }: MoveToBatchModalProps) {
    const [batches, setBatches] = useState<BatchOption[]>([]);
    const [selectedBatchId, setSelectedBatchId] = useState<number | ''>('');
    const [mode, setMode] = useState<'online' | 'offline'>('online');
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (isOpen) {
            setSelectedBatchId('');
            setError(null);
            fetchBatches();
        }
    }, [isOpen]);

    const fetchBatches = async () => {
        setLoading(true);
        try {
            const res = await apiRequest('/api/batches', { method: 'GET' });
            const list: BatchOption[] = Array.isArray(res) ? res : (res?.data || []);
            const activeOnly = list.filter(b => String(b.status || '').toLowerCase() !== 'completed');
            setBatches(activeOnly);
            if (activeOnly.length > 0) {
                setSelectedBatchId(activeOnly[0].id);
            }
        } catch (err) {
            setError('Failed to load active batches');
        } finally {
            setLoading(false);
        }
    };

    const handleMove = async () => {
        if (!learner || !selectedBatchId) {
            setError('Please select a batch');
            return;
        }
        setSaving(true);
        setError(null);
        try {
            const res = await apiRequest('/api/batches/students/addstudent-tobatch', {
                method: 'POST',
                body: { batchId: Number(selectedBatchId), studentIds: [learner.id], mode },
            });
            if (res?.success) {
                const chosen = batches.find(b => b.id === Number(selectedBatchId));
                const msg = `${learner.name} (${learner.isUnpaidIntern ? 'Unpaid Intern' : 'Student'}) moved to ${chosen?.name || 'batch'}`;
                if (onSuccess) onSuccess(msg);
                onClose();
            } else {
                setError(res?.message || 'Failed to move learner to batch');
            }
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Failed to move learner to batch');
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen || !learner) return null;

    return (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4" onClick={onClose}>
            <div className="bg-white rounded-xl shadow-xl w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
                <div className="flex items-start justify-between">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-800">Move to Batch</h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {learner.name} ·{' '}
                            <span className={learner.isUnpaidIntern ? 'text-amber-700 font-semibold' : 'text-emerald-700 font-semibold'}>
                                {learner.isUnpaidIntern ? 'Unpaid Intern (Unpaid)' : 'Student (Paid)'}
                            </span>
                        </p>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600">✕</button>
                </div>

                {error && (
                    <div className="p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-lg">
                        {error}
                    </div>
                )}

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Select Active Batch</label>
                    {loading ? (
                        <div className="text-xs text-slate-500 py-2">Loading active batches...</div>
                    ) : batches.length === 0 ? (
                        <div className="text-xs text-rose-600 py-2">No active batches available. Create an "In progress" or "yet to start" batch first.</div>
                    ) : (
                        <select
                            value={selectedBatchId}
                            onChange={e => setSelectedBatchId(Number(e.target.value))}
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                        >
                            {batches.map(b => (
                                <option key={b.id} value={b.id}>
                                    {b.name} ({b.code}) · {b.status}{b.instructor?.name ? ` · Trainer: ${b.instructor.name}` : ''}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Attendance Mode</label>
                    <select
                        value={mode}
                        onChange={e => setMode(e.target.value as 'online' | 'offline')}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    >
                        <option value="online">Online</option>
                        <option value="offline">Offline</option>
                    </select>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleMove}
                        disabled={saving || loading || !selectedBatchId}
                        className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg disabled:opacity-50"
                    >
                        {saving ? 'Moving...' : 'Move to Batch'}
                    </button>
                </div>
            </div>
        </div>
    );
}
