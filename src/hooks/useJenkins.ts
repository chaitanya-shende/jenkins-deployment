import { useState, useCallback } from 'react';
import axios, { AxiosResponse, AxiosError } from 'axios';
import { 
  JenkinsJob, 
  JobsResponse, 
  BranchesResponse, 
  TriggerResponse, 
  StatusResponse 
} from '../types';

export const useJenkins = () => {
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const loadJobs = useCallback(async (): Promise<JenkinsJob[]> => {
    try {
      setLoading(true);
      setError(null);
      const response: AxiosResponse<JobsResponse> = await axios.get('/jobs');
      return response.data;
    } catch (err) {
      const axiosError = err as AxiosError<{ error: string }>;
      const errorMessage = 'Failed to load jobs: ' + (axiosError.response?.data?.error || axiosError.message);
      setError(errorMessage);
      throw new Error(errorMessage);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchBranches = useCallback(async (jobName: string): Promise<string[]> => {
    try {
      const response: AxiosResponse<BranchesResponse> = await axios.get(`/get_branches/${jobName}`);
      return response.data;
    } catch (err) {
      console.error(`Error fetching branches for ${jobName}:`, err);
      return [];
    }
  }, []);

  const triggerBuild = useCallback(async (jobName: string, branch: string): Promise<number> => {
    try {
      const encodedBranch = encodeURIComponent(branch);
      const response: AxiosResponse<TriggerResponse> = await axios.post(`/trigger/${jobName}?branch=${encodedBranch}`);
      return response.data.build_number;
    } catch (err) {
      const axiosError = err as AxiosError<{ error: string }>;
      const errorMessage = axiosError.response?.data?.error || 'Unknown error';
      throw new Error(errorMessage);
    }
  }, []);

  const checkStatus = useCallback(async (jobName: string, buildNumber: number): Promise<string> => {
    try {
      const response: AxiosResponse<StatusResponse> = await axios.get(`/status/${jobName}/${buildNumber}`);
      return response.data.status;
    } catch (err) {
      console.error(`Error checking status for ${jobName} build ${buildNumber}:`, err);
      throw new Error('Error checking status');
    }
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    loading,
    error,
    loadJobs,
    fetchBranches,
    triggerBuild,
    checkStatus,
    clearError
  };
}; 