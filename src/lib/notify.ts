export type NotifyTone = 'success' | 'error' | 'info';

export type Notify = (message: string, tone?: NotifyTone) => void;
