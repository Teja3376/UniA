import { useSave } from '@/hooks/useSave';
import { api } from '@/lib/http-client';
import type { Schedule } from '@/modules/schedules/types';

// Changes a schedule, or adds one when there is none yet.
export const useSaveSchedule = (schedule: Schedule | undefined, onSuccess: () => void) =>
  useSave((input: object) => (schedule ? api.patch(`/schedules/${schedule.id}`, input) : api.post('/schedules', input)), {
    done: schedule ? 'Schedule saved' : 'Schedule created', inlineError: true, onSuccess,
  });
