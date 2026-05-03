import { useState } from "react";
import './login.css';

function Login({ setHasToken }) {
   const [username, setUsername] = useState("");
   const [password, setPassword] = useState("");

   const handleSubmit = async (e) => {
      e.preventDefault();

      const credentials = {
         username: username,
         password: password
      };

      let token = await attemptLogin(credentials);
      if(token === null) {
         setUsername("");
         setPassword("");
      }
      else {
         console.log('TOKEN GOOD');
         localStorage.setItem('token', token);
         setHasToken(true);
      }
   };

   return (
      <div className='loginPage'>
         <div className="loginTitle">Login</div>
         <form onSubmit={handleSubmit}>
            <label htmlFor="loginFormUsername">Username:</label>
            <input type="text" id="loginFormUsername" name="loginFormUsername" onChange={(e) => setUsername(e.target.value)}/>
            <label htmlFor="loginFormPassword">Password:</label>
            <input type="password" id="loginFormPassword" name="loginFormPassword" onChange={(e) => setPassword(e.target.value)}/>
            <button className='submitFormButton' type='submit'>Login</button>
         </form>
      </div>
   );
}

async function attemptLogin(credentials) {
  const url = '/api/login'

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
         "Content-Type": "application/json",
      },
      body: JSON.stringify(credentials),
    });

    if(!response.ok) {
      throw new Error("Error logging in");
    }

    let data = await response.json();
    let token = data.token;
    return token === undefined ? null : token;
  } catch (error) {
    console.error(error);
  }

  return null;
}

export default Login;