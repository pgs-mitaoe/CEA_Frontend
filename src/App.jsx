import React, { useState } from 'react';
import './App.css';

const API_BASE_URL = 'http://localhost:8000';

function App() {
  const [file, setFile] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadedFilename, setUploadedFilename] = useState('');
  
  // Status states
  const [uploading, setUploading] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [searchingJobs, setSearchingJobs] = useState(false);
  
  // Output states
  const [summary, setSummary] = useState('');
  const [jobResults, setJobResults] = useState(null);
  
  // Notification states
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Handle drag events
  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const droppedFile = e.dataTransfer.files[0];
      if (droppedFile.type === 'application/pdf') {
        setFile(droppedFile);
        setError('');
      } else {
        setError('Only PDF resumes are supported.');
      }
    }
  };

  // Handle file select
  const handleFileChange = (e) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      if (selectedFile.type === 'application/pdf') {
        setFile(selectedFile);
        setError('');
      } else {
        setError('Only PDF resumes are supported.');
      }
    }
  };

  // Remove selected file
  const handleRemoveFile = () => {
    setFile(null);
    setUploadedFilename('');
    setSuccess('');
  };

  // Load default sample resume to test immediately
  const handleUseSample = () => {
    setFile({ name: 'Sample-Resume.pdf', size: 326994, isSample: true });
    setUploadedFilename('Sample-Resume.pdf');
    setSuccess('Loaded Sample-Resume.pdf from assets. Ready to analyze.');
    setError('');
  };

  // Upload Resume API Call
  const handleUpload = async () => {
    if (!file) {
      setError('Please select a PDF resume file first.');
      return;
    }

    if (file.isSample) {
      setUploadedFilename('Sample-Resume.pdf');
      setSuccess('Sample resume already loaded. Ready to summarize/find jobs.');
      return;
    }

    setUploading(true);
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/resume/upload`, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Failed to upload resume. Please check backend connection.');
      }

      const data = await response.json();
      if (data.success) {
        setUploadedFilename(data.filename);
        setSuccess(`Resume "${data.filename}" uploaded successfully!`);
      } else {
        throw new Error(data.detail || 'Upload failed');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  // Generate Resume Summary API Call (LangGraph Workflow)
  const handleSummarize = async () => {
    const targetFilename = uploadedFilename || (file && file.name);
    if (!targetFilename) {
      setError('Please upload a resume or load the sample resume first.');
      return;
    }

    setSummarizing(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/resume/summarize`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: targetFilename,
          query: 'Please provide a comprehensive summary of this resume highlighting skills, experience, and certifications.',
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to generate summary.');
      }

      const data = await response.json();
      if (data.success) {
        setSummary(data.summary);
        setSuccess('Resume summary generated successfully using LangGraph agent!');
      } else {
        throw new Error('Failed to parse summary');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSummarizing(false);
    }
  };

  // Find Jobs based on Resume Summary & Keywords API Call
  const handleFindJobs = async () => {
    const targetFilename = uploadedFilename || (file && file.name);
    if (!targetFilename) {
      setError('Please upload a resume or load the sample resume first.');
      return;
    }

    setSearchingJobs(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(`${API_BASE_URL}/api/v1/resume/find-jobs`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          filename: targetFilename,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || 'Failed to fetch jobs.');
      }

      const data = await response.json();
      if (data.success) {
        setJobResults({
          evaluation: data.evaluation,
          listings: data.listings,
        });
        setSuccess('Scraped and matched live jobs successfully!');
      } else {
        throw new Error('Failed to find jobs');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSearchingJobs(false);
    }
  };

  // Utility to format file size
  const formatBytes = (bytes, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <div className="app-container">
      <header>
        <h1 className="title-gradient">Career & Employability Agent</h1>
        <p className="subtitle">
          Optimize your profile, generate AI resume intelligence, and unlock real-time employability matches instantly.
        </p>
      </header>

      {/* Notifications */}
      {error && (
        <div className="alert error">
          <svg className="alert-icon" width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
          <div>{error}</div>
        </div>
      )}
      {success && (
        <div className="alert success">
          <svg className="alert-icon" width="20" height="20" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
          <div>{success}</div>
        </div>
      )}

      {/* Grid Dashboard */}
      <div className="dashboard-grid">
        
        {/* Left Side: Upload & Controls */}
        <div className="glass-card accent-teal">
          <h2 className="card-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" />
              <polyline points="14 2 14 8 20 8" />
            </svg>
            Resume Console
          </h2>
          
          {/* Dropzone */}
          <div 
            className={`upload-zone ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => document.getElementById('resume-file-input').click()}
          >
            <input 
              type="file" 
              id="resume-file-input" 
              style={{ display: 'none' }} 
              accept=".pdf"
              onChange={handleFileChange}
            />
            <svg className="upload-icon" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span className="upload-text">Drag and drop your PDF resume here</span>
            <span className="upload-subtext">or click to browse from files</span>
          </div>

          {/* Quick Start Fallback */}
          <div style={{ textAlign: 'center', marginTop: '1rem' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              No PDF resume?{' '}
              <button 
                onClick={handleUseSample} 
                style={{ 
                  background: 'none', 
                  border: 'none', 
                  color: 'var(--color-teal)', 
                  textDecoration: 'underline', 
                  cursor: 'pointer',
                  fontWeight: '500' 
                }}
              >
                Use sample resume
              </button>
            </span>
          </div>

          {/* Selected File Details */}
          {file && (
            <div className="file-indicator">
              <div className="file-info">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-teal)" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <div>
                  <div className="file-name">{file.name}</div>
                  <div className="file-size">{formatBytes(file.size)}</div>
                </div>
              </div>
              <button className="btn-remove-file" onClick={handleRemoveFile} title="Remove file">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>
          )}

          {/* Operation Buttons */}
          <div className="btn-group">
            <button 
              className="btn-premium primary" 
              onClick={handleUpload}
              disabled={uploading || !file || uploadedFilename}
            >
              {uploading ? (
                <>
                  <span className="spinner"></span> Uploading...
                </>
              ) : (
                'Upload Resume'
              )}
            </button>

            <button 
              className="btn-premium secondary" 
              onClick={handleSummarize}
              disabled={summarizing || (!uploadedFilename && (!file || !file.isSample))}
            >
              {summarizing ? (
                <>
                  <span className="spinner"></span> Analyzing...
                </>
              ) : (
                'Generate Summary'
              )}
            </button>

            <button 
              className="btn-premium secondary" 
              onClick={handleFindJobs}
              disabled={searchingJobs || (!uploadedFilename && (!file || !file.isSample))}
            >
              {searchingJobs ? (
                <>
                  <span className="spinner"></span> Searching Markets...
                </>
              ) : (
                'Find Matching Jobs'
              )}
            </button>
          </div>
        </div>

        {/* Right Side: Outputs & Insights */}
        <div className="glass-card accent-blue">
          <h2 className="card-title">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
              <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
              <line x1="12" y1="22.08" x2="12" y2="12" />
            </svg>
            Employability Insights
          </h2>

          {/* Loader */}
          {(summarizing || searchingJobs) && (
            <div style={{ textAlign: 'center', padding: '3rem 0' }}>
              <div className="spinner-large"></div>
              <p style={{ color: 'var(--text-secondary)', fontWeight: 500 }}>
                {summarizing ? 'LangGraph Agent is reading PDF and synthesizing summary...' : 'Querying job indices for matching developer roles...'}
              </p>
            </div>
          )}

          {/* Empty Placeholder */}
          {!summarizing && !searchingJobs && !summary && !jobResults && (
            <div className="empty-state">
              <svg className="empty-state-icon" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              <h3>No Analysis Loaded</h3>
              <p>Upload your resume and click the action buttons to see LangGraph intelligence and live job market opportunities here.</p>
            </div>
          )}

          {/* Main Results Panel */}
          {!summarizing && !searchingJobs && (summary || jobResults) && (
            <div className="output-area">
              
              {/* Summary Section */}
              {summary && (
                <div>
                  <h3 style={{ marginBottom: '0.75rem', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                    LangGraph Summary
                  </h3>
                  <div className="output-box markdown-content">
                    {summary}
                  </div>
                </div>
              )}

              {/* Job Results Section */}
              {jobResults && (
                <div style={{ marginTop: '1rem' }}>
                  <h3 style={{ marginBottom: '1rem', fontFamily: 'var(--font-display)', color: 'var(--text-primary)' }}>
                    Market Match Analytics
                  </h3>
                  
                  {/* Stats Cards */}
                  <div className="metrics-row">
                    <div className="metric-card">
                      <div className="metric-label">Status</div>
                      <div className="metric-value">{jobResults.evaluation.match_status || 'Strong Match'}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Extracted Keyword</div>
                      <div className="metric-value violet">{jobResults.evaluation.extracted_keyword || 'Developer'}</div>
                    </div>
                    <div className="metric-card">
                      <div className="metric-label">Jobs Matched</div>
                      <div className="metric-value blue">{jobResults.evaluation.total_jobs_found || '0'}</div>
                    </div>
                  </div>

                  {/* Recruiter Advice */}
                  {jobResults.evaluation.resume_advice && (
                    <div style={{ marginBottom: '1.5rem' }}>
                      <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.5rem' }}>Agent Advisory Note</h4>
                      <div className="output-box" style={{ fontSize: '0.9rem', background: 'rgba(59, 130, 246, 0.02)', borderColor: 'rgba(59, 130, 246, 0.15)' }}>
                        {jobResults.evaluation.resume_advice}
                      </div>
                    </div>
                  )}

                  {/* Job Listings */}
                  <div>
                    <h4 style={{ fontSize: '0.95rem', color: 'var(--text-primary)', marginBottom: '0.75rem' }}>Live Vacancies</h4>
                    {jobResults.listings && jobResults.listings.length > 0 ? (
                      <div className="jobs-list">
                        {jobResults.listings.map((job, idx) => (
                          <div className="job-card" key={idx}>
                            <div className="job-main">
                              <span className="job-title">{job.title}</span>
                              <span className="job-company">{job.company}</span>
                              <span className="job-location">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                                  <circle cx="12" cy="10" r="3" />
                                </svg>
                                {job.location}
                              </span>
                            </div>
                            <a 
                              href={job.redirect_url} 
                              target="_blank" 
                              rel="noopener noreferrer" 
                              className="btn-apply"
                            >
                              Apply Now
                            </a>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="output-box" style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                        No jobs currently available for this keyword context.
                      </div>
                    )}
                  </div>

                </div>
              )}

            </div>
          )}

        </div>
      </div>

      <footer>
        <p>&copy; {new Date().getFullYear()} Career & Employability Agent. Built with LangGraph & Vite.</p>
      </footer>
    </div>
  );
}

export default App;
