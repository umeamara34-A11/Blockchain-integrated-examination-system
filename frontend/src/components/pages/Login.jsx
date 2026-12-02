import "../styles/Login.css";

function Login() {
  return (
    <div className="login-page">
      <div className="login-box">
        <h2>NUML Login</h2>
        <p>Blockchain Integrated Examination & Paper Vetting System</p>

        <form>
          <input type="email" placeholder="University Email" />

          <input type="password" placeholder="Password" />

          <button type="submit">Login</button>
        </form>
      </div>
    </div>
  );
}

export default Login;