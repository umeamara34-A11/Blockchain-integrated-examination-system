import { Link } from "react-router-dom";
import { FaArrowRight, FaShieldAlt, FaFileAlt } from "react-icons/fa";
import "../styles/Hero.css";

function Hero() {
  return (
    <section className="hero">

      <div className="hero-left">

        <span className="hero-tag">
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
          A secure platform for paper submission, vetting,
          approval and blockchain verification. Designed to
          improve transparency and protect examination records.
        </p>

        <div className="hero-buttons">

          <Link to="/login" className="btn-primary">
            Login
            <FaArrowRight />
          </Link>

          <a href="#about" className="btn-secondary">
            Learn More
          </a>

        </div>

      </div>

      <div className="hero-right">

        <div className="hero-card">

          <div className="icon-circle">
            <FaShieldAlt />
          </div>

          <h3>Secure Verification</h3>

          <p>
            Blockchain protects examination papers from
            unauthorized changes.
          </p>

        </div>

        <div className="hero-card small">

          <FaFileAlt className="file-icon"/>

          <div>

            <h4>Paper Approved</h4>

            <span>Ready for Examination</span>

          </div>

        </div>

      </div>

    </section>
  );
}

export default Hero;