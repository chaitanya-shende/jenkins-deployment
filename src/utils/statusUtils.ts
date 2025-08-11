import { BuildStatus, STATUS_COLORS, STATUS_TEXT } from '../types';

export const getStatusInfo = (status: string | null): { text: string; color: string } => {
  if (!status || status === BuildStatus.IN_PROGRESS) {
    return {
      text: 'Running...',
      color: STATUS_COLORS['Running...']
    };
  }

  return {
    text: STATUS_TEXT[status] || status || 'Unknown',
    color: STATUS_COLORS[status] || STATUS_COLORS['Unknown']
  };
};

export const isBuildInProgress = (status: string | null): boolean => {
  return status === BuildStatus.IN_PROGRESS || status === null;
};

export const shouldContinuePolling = (status: string | null): boolean => {
  return isBuildInProgress(status);
};

export const getPollingInterval = (): number => {
  return 5000; // 5 seconds
}; 