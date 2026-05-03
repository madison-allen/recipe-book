import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import MainPage from './mainPage';
import Login from './login';
import reportWebVitals from './reportWebVitals';
import { useState } from 'react';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

function App() {
  // The conditional rendering of this isn't very secure
  // but since you can't actually make any api calls without
  // a real token, I'm not really concerned by it.
  const [hasToken, setHasToken] = useState(localStorage.getItem('token') !== null);

  return (
    <div className='App'>
      {hasToken ? (
        <MainPage 
          setHasToken={setHasToken}
        />
      ) : (
        <Login 
          setHasToken={setHasToken}
        />
      )}
    </div>
  );
}

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
