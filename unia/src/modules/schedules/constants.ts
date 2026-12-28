export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'].map((label, i) => ({ value: String(i), label }));

export const FREQUENCIES = [{ value: 'daily', label: 'Every day' }, { value: 'weekly', label: 'Every week' }] as const;
