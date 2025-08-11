from flask import Flask, request, jsonify, render_template
from flask_cors import CORS
import jenkins
import requests
import urllib.parse
import time
import logging
from requests.auth import HTTPBasicAuth
from config import Config

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = Flask(__name__)
CORS(app)  # Enable CORS for React frontend

# Jenkins connection details from config
JENKINS_URL = Config.JENKINS_URL
JENKINS_USER = Config.JENKINS_USER
JENKINS_TOKEN = Config.JENKINS_TOKEN

# Initialize Jenkins server with error handling
try:
    server = jenkins.Jenkins(JENKINS_URL, username=JENKINS_USER, password=JENKINS_TOKEN)
    # Test connection
    server.get_info()
    logger.info("Successfully connected to Jenkins server")
except Exception as e:
    logger.error(f"Failed to connect to Jenkins: {e}")
    server = None

@app.route('/')
def index():
    try:
        if not server:
            return jsonify({"error": "Jenkins server not accessible"}), 500
            
        top_level_jobs = server.get_jobs()
        all_jobs = []

        for job in top_level_jobs:
            job_name = job['name']
            try:
                job_info_url = f"{JENKINS_URL}/job/{job_name}/api/json"
                job_info = requests.get(
                    job_info_url, 
                    auth=HTTPBasicAuth(JENKINS_USER, JENKINS_TOKEN),
                    timeout=Config.API_TIMEOUT
                ).json()

                # If it's a multibranch pipeline
                if job_info['_class'] == 'org.jenkinsci.plugins.workflow.multibranch.WorkflowMultiBranchProject':
                    all_jobs.append({
                        "name": job_name,
                        "type": "multibranch",
                        "branches": [sub_job['name'] for sub_job in job_info.get('jobs', [])]
                    })
                else:
                    all_jobs.append({
                        "name": job_name,
                        "type": "regular",
                        "branches": []
                    })
            except Exception as e:
                logger.warning(f"Failed to get info for job {job_name}: {e}")
                # Add job with basic info if detailed info fails
                all_jobs.append({
                    "name": job_name,
                    "type": "unknown",
                    "branches": []
                })

        return render_template('index.html', jobs=all_jobs)

    except Exception as e:
        logger.error(f"Error in index route: {e}")
        return jsonify({"error": f"Error fetching jobs: {str(e)}"}), 500

@app.route('/jobs', methods=['GET'])
def list_jobs():
    try:
        if not server:
            return jsonify({"error": "Jenkins server not accessible"}), 500
            
        jobs = server.get_jobs()
        job_list = []
        
        for job in jobs:
            job_info = {"name": job['name'], "url": job['url']}
            
            try:
                # Get the last build info for this job
                job_details = server.get_job_info(job['name'])
                if job_details.get('lastBuild'):
                    last_build = job_details['lastBuild']
                    build_number = last_build['number']
                    
                    # Get the build result
                    build_info = server.get_build_info(job['name'], build_number)
                    result = build_info.get('result')
                    
                    if result:
                        job_info['status'] = result
                        job_info['buildNumber'] = build_number
                        job_info['lastBuildUrl'] = last_build['url']
                    else:
                        job_info['status'] = 'IN_PROGRESS'
                        job_info['buildNumber'] = build_number
                        job_info['lastBuildUrl'] = last_build['url']
                else:
                    job_info['status'] = 'NO_BUILDS'
                    job_info['buildNumber'] = None
                    job_info['lastBuildUrl'] = None
                    
            except Exception as e:
                logger.warning(f"Failed to get build info for job {job['name']}: {e}")
                # If we can't get build info, just continue with basic job info
                job_info['status'] = 'UNKNOWN'
                job_info['buildNumber'] = None
                job_info['lastBuildUrl'] = None
            
            job_list.append(job_info)
            
        return jsonify(job_list)
    except jenkins.JenkinsException as e:
        logger.error(f"Jenkins error in list_jobs: {e}")
        return jsonify({"error": str(e)}), 500
    except Exception as e:
        logger.error(f"Unexpected error in list_jobs: {e}")
        return jsonify({"error": f"Unexpected error: {str(e)}"}), 500

@app.route('/get_branches/<job_name>', methods=['GET'])
def get_branches(job_name):
    try:
        if not server:
            return jsonify({"error": "Jenkins server not accessible"}), 500
            
        url = f'{JENKINS_URL}/job/{job_name}/api/json'
        response = requests.get(
            url, 
            auth=(JENKINS_USER, JENKINS_TOKEN),
            timeout=Config.API_TIMEOUT
        )

        if response.status_code == 200:
            data = response.json()

            # Check if it's a multibranch job
            if data.get('_class') == 'org.jenkinsci.plugins.workflow.multibranch.WorkflowMultiBranchProject':
                branches = [sub_job['name'] for sub_job in data.get('jobs', [])]
                return jsonify(branches)
            else:
                return jsonify([])  # No branches for regular jobs
        else:
            logger.error(f"Failed to fetch branches for {job_name}: {response.status_code}")
            return jsonify({'error': 'Failed to fetch branches'}), 500

    except Exception as e:
        logger.error(f"Error getting branches for {job_name}: {e}")
        return jsonify({'error': str(e)}), 500

@app.route('/trigger/<job_name>', methods=['POST'])
def trigger_job(job_name):
    try:
        if not server:
            return jsonify({"error": "Jenkins server not accessible"}), 500
            
        branch_name = request.args.get('branch')

        # If it's a multibranch job with a specific branch
        if branch_name:
            trigger_url = f"{JENKINS_URL}/job/{job_name}/job/{branch_name}/buildWithParameters"
        else:
            trigger_url = f"{JENKINS_URL}/job/{job_name}/buildWithParameters"

        params = {
            'DockerBuild': 'true',
            'Deploy': 'true'
        }

        response = requests.post(
            trigger_url, 
            auth=HTTPBasicAuth(JENKINS_USER, JENKINS_TOKEN), 
            params=params,
            timeout=Config.API_TIMEOUT
        )

        if response.status_code in [200, 201]:
            build_number = get_next_build_number(job_name, branch_name)
            logger.info(f"Successfully triggered job {job_name} branch {branch_name}")
            return jsonify({
                "message": f"Triggered job '{job_name}'{' - ' + branch_name if branch_name else ''} successfully.",
                "build_number": build_number
            })
        else:
            logger.error(f"Failed to trigger job {job_name}: {response.status_code} - {response.text}")
            return jsonify({
                "error": f"Error triggering job: {response.status_code} - {response.text}"
            }), 400
            
    except Exception as e:
        logger.error(f"Error triggering job {job_name}: {e}")
        return jsonify({"error": f"Unexpected error: {str(e)}"}), 500

@app.route('/status/<job_name>/<int:build_number>', methods=['GET'])
def get_status(job_name, build_number):
    try:
        if not server:
            return jsonify({"error": "Jenkins server not accessible"}), 500
            
        job_info = server.get_build_info(job_name, build_number)
        return jsonify({"status": job_info.get('result')})
    except jenkins.NotFoundException:
        return jsonify({"status": "IN_PROGRESS"})
    except Exception as e:
        logger.error(f"Error getting status for {job_name} build {build_number}: {e}")
        return jsonify({"error": str(e)}), 500

def get_next_build_number(job_name, branch_name=None):
    try:
        if not server:
            return None
            
        if branch_name:
            full_job_name = f"{job_name}/job/{branch_name}"
        else:
            full_job_name = job_name
        info = server.get_job_info(full_job_name)
        return info.get('nextBuildNumber')
    except Exception as e:
        logger.error(f"Error getting next build number for {job_name}: {e}")
        return None

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint to verify Jenkins connectivity"""
    try:
        if not server:
            return jsonify({"status": "unhealthy", "jenkins": "disconnected"}), 503
        
        # Test Jenkins connection
        server.get_info()
        return jsonify({"status": "healthy", "jenkins": "connected"}), 200
    except Exception as e:
        logger.error(f"Health check failed: {e}")
        return jsonify({"status": "unhealthy", "jenkins": "error", "message": str(e)}), 503

if __name__ == '__main__':
    app.run(
        debug=Config.FLASK_DEBUG, 
        host='0.0.0.0', 
        port=Config.FLASK_PORT
    )