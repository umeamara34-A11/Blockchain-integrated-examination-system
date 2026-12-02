function Navbar() {
  return (
    <nav className="navbar">
      <div className="logo">
        <h2>NUML</h2>
        <span>Blockchain Integrated Examination & Paper Vetting System</span>
      </div>

      <ul className="nav-links">
        <li>Home</li>
        <li>Features</li>
        <li>About</li>
        <li>Contact</li>
      </ul>

      <button className="login-btn">Login</button>
    </nav>
  );
}

export default Navbar;