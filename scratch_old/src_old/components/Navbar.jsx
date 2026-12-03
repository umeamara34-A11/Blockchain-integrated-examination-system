import { Link } from "react-router-dom";
import "../styles/Navbar.css";

function Navbar() {

  return (

    <nav className="navbar">

      <div className="logo">

        <h2>NUML</h2>

      </div>

      <ul className="nav-links">

        <li><a href="#features">Features</a></li>

        <li><a href="#workflow">Workflow</a></li>

        <li><a href="#about">About</a></li>

        <li><a href="#contact">Contact</a></li>

      </ul>

      <Link to="/login" className="login-btn">

        Login

      </Link>

    </nav>

  );

}

export default Navbar;