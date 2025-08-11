import os
from dotenv import load_dotenv

# Load environment variables from .env file if it exists
load_dotenv()

class Config:
    # Jenkins Configuration
    JENKINS_URL = os.getenv('JENKINS_URL', 'http://52.5.103.108:8080/')
    JENKINS_USER = os.getenv('JENKINS_USER', 'Chaitanya')
    JENKINS_TOKEN = os.getenv('JENKINS_TOKEN', '11dce65182a080905ad24f451af3a4')
    
    # Flask Configuration
    FLASK_ENV = os.getenv('FLASK_ENV', 'development')
    FLASK_DEBUG = os.getenv('FLASK_DEBUG', 'true').lower() == 'true'
    FLASK_PORT = int(os.getenv('FLASK_PORT', '5000'))
    
    # API Configuration
    API_TIMEOUT = 30  # seconds
    MAX_RETRIES = 3 