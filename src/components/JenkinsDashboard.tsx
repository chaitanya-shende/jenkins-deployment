import React, { useState, useEffect, useCallback } from "react";
import axios, { AxiosResponse, AxiosError } from "axios";
import {
  JenkinsJob,
  JobsResponse,
  BranchesResponse,
  TriggerResponse,
  StatusResponse,
  BuildStatus,
  STATUS_COLORS,
  STATUS_TEXT,
} from "../types";
import "./JenkinsDashboard.css";

const JenkinsDashboard: React.FC = () => {
  const [jobs, setJobs] = useState<JenkinsJob[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [backendHealth, setBackendHealth] = useState<boolean>(true);

  const loadJobs = useCallback(async (): Promise<void> => {
    try {
      setLoading(true);
      setError(null);

      // Check backend health first
      if (!backendHealth) {
        setError(
          "Backend server is not accessible. Please check if the Flask server is running."
        );
        setLoading(false);
        return;
      }

      const response: AxiosResponse<JobsResponse> = await axios.get("/jobs");

      // Process jobs to add status colors and handle initial status
      const processedJobs = response.data.map((job) => {
        let statusColor = "gray";
        let displayStatus = job.status || "Idle";

        if (job.status) {
          switch (job.status) {
            case "SUCCESS":
              statusColor = "green";
              displayStatus = "Success";
              break;
            case "FAILURE":
              statusColor = "red";
              displayStatus = "Failure";
              break;
            case "ABORTED":
              statusColor = "gray";
              displayStatus = "Aborted";
              break;
            case "UNSTABLE":
              statusColor = "orange";
              displayStatus = "Unstable";
              break;
            case "IN_PROGRESS":
              statusColor = "orange";
              displayStatus = "Running...";
              break;
            case "NO_BUILDS":
              statusColor = "gray";
              displayStatus = "No Builds";
              break;
            case "UNKNOWN":
              statusColor = "gray";
              displayStatus = "Unknown";
              break;
            default:
              statusColor = "gray";
              displayStatus = job.status;
          }
        }

        return {
          ...job,
          status: displayStatus,
          statusColor,
        };
      });

      setJobs(processedJobs);
      setError(null);
    } catch (err) {
      const axiosError = err as AxiosError<{ error: string }>;
      const errorMessage =
        axiosError.response?.data?.error || axiosError.message;
      setError("Failed to load jobs: " + errorMessage);

      // If it's a connection error, mark backend as unhealthy
      if (
        axiosError.code === "ERR_NETWORK" ||
        axiosError.code === "ECONNREFUSED"
      ) {
        setBackendHealth(false);
      }
    } finally {
      setLoading(false);
    }
  }, [backendHealth]);

  useEffect(() => {
    checkBackendHealth();
    loadJobs();
  }, [loadJobs]);

  const checkBackendHealth = async (): Promise<void> => {
    try {
      const response = await axios.get("/health");
      setBackendHealth(response.data.status === "healthy");
    } catch (err) {
      setBackendHealth(false);
      console.error("Backend health check failed:", err);
    }
  };

  const fetchBranches = async (jobName: string): Promise<string[]> => {
    try {
      const response: AxiosResponse<BranchesResponse> = await axios.get(
        `/get_branches/${jobName}`
      );
      return response.data;
    } catch (err) {
      console.error(`Error fetching branches for ${jobName}:`, err);
      return [];
    }
  };

  const triggerBuild = async (
    jobName: string,
    branch: string
  ): Promise<void> => {
    if (!branch) {
      alert(`Please select a branch for job "${jobName}"`);
      return;
    }

    try {
      // Update status to running immediately
      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.name === jobName
            ? {
                ...job,
                status: "Running...",
                statusColor: STATUS_COLORS["Running..."],
              }
            : job
        )
      );

      const encodedBranch = encodeURIComponent(branch);
      const response: AxiosResponse<TriggerResponse> = await axios.post(
        `/trigger/${jobName}?branch=${encodedBranch}`
      );

      if (response.data.build_number) {
        checkStatus(jobName, response.data.build_number);
      }
    } catch (err) {
      const axiosError = err as AxiosError<{ error: string }>;
      const errorMsg = axiosError.response?.data?.error || "Unknown error";
      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.name === jobName
            ? { ...job, status: `Error: ${errorMsg}`, statusColor: "red" }
            : job
        )
      );
    }
  };

  const checkStatus = async (
    jobName: string,
    buildNumber: number
  ): Promise<void> => {
    try {
      const response: AxiosResponse<StatusResponse> = await axios.get(
        `/status/${jobName}/${buildNumber}`
      );
      const status = response.data.status;

      let statusText: string = "";
      let statusColor: string = "";

      if (status === BuildStatus.IN_PROGRESS || status === null) {
        statusText = "Running...";
        statusColor = STATUS_COLORS["Running..."];

        // Continue polling
        setTimeout(() => checkStatus(jobName, buildNumber), 5000);
      } else {
        statusText = STATUS_TEXT[status] || status || "Unknown";
        statusColor = STATUS_COLORS[status] || STATUS_COLORS["Unknown"];
      }

      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.name === jobName
            ? { ...job, status: statusText, statusColor }
            : job
        )
      );
    } catch (err) {
      console.error(
        `Error checking status for ${jobName} build ${buildNumber}:`,
        err
      );
      setJobs((prevJobs) =>
        prevJobs.map((job) =>
          job.name === jobName
            ? { ...job, status: "Error checking status", statusColor: "red" }
            : job
        )
      );
    }
  };

  const handleBranchChange = (
    jobName: string,
    event: React.ChangeEvent<HTMLSelectElement>
  ): void => {
    const branch = event.target.value;
    setJobs((prevJobs) =>
      prevJobs.map((job) =>
        job.name === jobName ? { ...job, selectedBranch: branch } : job
      )
    );
  };

  const handleRetry = (): void => {
    checkBackendHealth();
    loadJobs();
  };

  if (loading) {
    return (
      <div className="container mt-4">
        <div className="text-center">
          <div className="spinner-border" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-2">Loading Jenkins jobs...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mt-4">
        <div className="alert alert-danger" role="alert">
          <h4 className="alert-heading">Error Loading Jobs</h4>
          <p>{error}</p>
          {!backendHealth && (
            <div className="mt-3">
              <p className="mb-2">
                <strong>Backend Status:</strong> ❌ Unhealthy
              </p>
              <p className="small text-muted">
                Make sure the Flask backend server is running on port 5000.
              </p>
            </div>
          )}
          <hr />
          <button className="btn btn-primary" onClick={handleRetry}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <h1>Jenkins Deployment Dashboard</h1>
            <div className="d-flex align-items-center">
              <span
                className={`badge ${
                  backendHealth ? "bg-success" : "bg-danger"
                } me-2`}
              >
                {backendHealth
                  ? "🟢 Backend Connected"
                  : "🔴 Backend Disconnected"}
              </span>
              <button
                className="btn btn-outline-secondary btn-sm"
                onClick={handleRetry}
                title="Refresh status"
              >
                🔄
              </button>
            </div>
          </div>

          {jobs.length === 0 ? (
            <div className="alert alert-info" role="alert">
              No Jenkins jobs found. Please check your Jenkins configuration.
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-striped table-hover">
                <thead className="table-dark">
                  <tr>
                    <th>Job Name</th>
                    <th>Status</th>
                    <th>Branch</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {jobs.map((job) => (
                    <JobRow
                      key={job.name}
                      job={job}
                      onBranchChange={handleBranchChange}
                      onTriggerBuild={triggerBuild}
                      fetchBranches={fetchBranches}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

interface JobRowProps {
  job: JenkinsJob;
  onBranchChange: (
    jobName: string,
    event: React.ChangeEvent<HTMLSelectElement>
  ) => void;
  onTriggerBuild: (jobName: string, branch: string) => Promise<void>;
  fetchBranches: (jobName: string) => Promise<string[]>;
}

const JobRow: React.FC<JobRowProps> = ({
  job,
  onBranchChange,
  onTriggerBuild,
  fetchBranches,
}) => {
  const [branches, setBranches] = useState<string[]>([]);
  const [branchesLoading, setBranchesLoading] = useState<boolean>(true);

  const loadBranches = useCallback(async (): Promise<void> => {
    setBranchesLoading(true);
    const branchList = await fetchBranches(job.name);
    setBranches(branchList);
    setBranchesLoading(false);
  }, [job.name, fetchBranches]);

  useEffect(() => {
    loadBranches();
  }, [job.name, loadBranches]);

  const handleDeploy = (): void => {
    if (job.selectedBranch) {
      onTriggerBuild(job.name, job.selectedBranch);
    }
  };

  return (
    <tr>
      <td>
        <strong>{job.name}</strong>
      </td>
      <td>
        <select
          className="form-select form-select-sm"
          value={job.selectedBranch || ""}
          onChange={(e) => onBranchChange(job.name, e)}
          disabled={branchesLoading}
          aria-label={`Select branch for ${job.name}`}
        >
          {branchesLoading ? (
            <option>Loading branches...</option>
          ) : branches.length === 0 ? (
            <option value="">No branches found</option>
          ) : (
            <>
              <option value="">-- Select Branch --</option>
              {branches.map((branch) => (
                <option key={branch} value={branch}>
                  {branch}
                </option>
              ))}
            </>
          )}
        </select>
      </td>
      <td>
        <button
          className="btn btn-primary btn-sm"
          onClick={handleDeploy}
          disabled={!job.selectedBranch || job.status === "Running..."}
        >
          {job.status === "Running..." ? "Deploying..." : "Deploy"}
        </button>
      </td>
      <td>
        <span
          className="badge"
          style={{
            backgroundColor: job.statusColor || "gray",
            color: "white",
            fontSize: "0.9em",
          }}
        >
          {job.status || "Idle"}
        </span>
      </td>
    </tr>
  );
};

export default JenkinsDashboard;
