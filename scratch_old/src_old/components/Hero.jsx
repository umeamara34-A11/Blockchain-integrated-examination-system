import { Link } from "react-router-dom";
import "../styles/Hero.css";

function Hero() {
  return (
    <section className="hero">

      <div className="hero-left">

        <span className="hero-badge">
          Secure Examination Management
        </span>

        <h1>
          Blockchain Integrated
          <br />
          Examination &
          <br />
          Paper Vetting System
        </h1>

        <p>
          A secure web-based platform for managing examination
          papers through role-based access, paper vetting and
          blockchain verification.
        </p>

        <div className="hero-buttons">

          <Link to="/login" className="primary-btn">
            Login Portal
          </Link>

          <a href="#about" className="secondary-btn">
            Explore System
          </a>

        </div>

      </div>

      <div className="hero-right">

        <img
          src="/hero.png"
          alt="Examination System"
        />

      </div>

    </section>
  );
}

export default Hero;