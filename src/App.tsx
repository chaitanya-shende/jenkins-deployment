import React from 'react';
import JenkinsDashboard from './components/JenkinsDashboard';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';

const App: React.FC = () => {
  return (
    <div className="App">
      <JenkinsDashboard />
    </div>
  );
};

export default App; 