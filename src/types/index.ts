// Jenkins Job types
export interface JenkinsJob {
  name: string;
  url: string;
  status?: string;
  statusColor?: string;
  selectedBranch?: string;
  buildNumber?: number | null;
  lastBuildUrl?: string | null;
}

// Jenkins Build types
export interface BuildInfo {
  build_number: number;
  status: string;
  url?: string;
}

// API Response types
export interface JobsResponse extends Array<JenkinsJob> {}

export interface BranchesResponse extends Array<string> {}

export interface TriggerResponse {
  message: string;
  build_number: number;
}

export interface StatusResponse {
  status: string;
}

export interface ErrorResponse {
  error: string;
}

// Build status enum
export enum BuildStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  ABORTED = 'ABORTED',
  UNSTABLE = 'UNSTABLE'
}

// Status color mapping
export const STATUS_COLORS: Record<string, string> = {
  [BuildStatus.SUCCESS]: 'green',
  [BuildStatus.FAILURE]: 'red',
  [BuildStatus.ABORTED]: 'gray',
  [BuildStatus.UNSTABLE]: 'orange',
  'Running...': 'orange',
  'Idle': 'gray',
  'Unknown': 'gray'
};

// Status text mapping
export const STATUS_TEXT: Record<string, string> = {
  [BuildStatus.SUCCESS]: 'Success',
  [BuildStatus.FAILURE]: 'Failure',
  [BuildStatus.ABORTED]: 'Aborted',
  [BuildStatus.UNSTABLE]: 'Unstable',
  'Running...': 'Running...',
  'Idle': 'Idle',
  'Unknown': 'Unknown'
}; 