import { Link } from "react-router-dom";
import { FaUserLock } from "react-icons/fa";
import "../styles/Navbar.css";

function Navbar() {
  return (
    <header className="navbar">

      <div className="brand">

        <div className="brand-logo">
          EP
        </div>

        <div>

          <h2>Examination Portal</h2>

          <span>Secure Paper Management</span>

        </div>

      </div>

      <nav>

        <a href="/">Home</a>

        <a href="#about">About</a>

        <a href="#workflow">Workflow</a>

        <a href="#features">Features</a>

        <a href="#contact">Contact</a>

      </nav>

      <Link to="/login" className="login-btn">

        <FaUserLock />

        Login

      </Link>

    </header>
  );
}

export default Navbar;