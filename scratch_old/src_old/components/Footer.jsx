import {
  FaEnvelope,
  FaPhoneAlt,
  FaMapMarkerAlt,
} from "react-icons/fa";

import "../styles/Footer.css";

function Footer() {
  return (
    <footer className="footer" id="contact">

      <div className="footer-container">

        <div className="footer-box">

          <h2>Examination Portal</h2>

          <p>
            Blockchain Integrated Examination &
            Paper Vetting System developed as a
            Final Year Project to improve security,
            transparency and paper management.
          </p>

        </div>

        <div className="footer-box">

          <h3>Quick Links</h3>

          <a href="/">Home</a>
          <a href="#about">About</a>
          <a href="#workflow">Workflow</a>
          <a href="#features">Features</a>

        </div>

        <div className="footer-box">

          <h3>Modules</h3>

          <p>Paper Management</p>
          <p>Paper Vetting</p>
          <p>Blockchain Verification</p>
          <p>Reports</p>

        </div>

        <div className="footer-box">

          <h3>Contact</h3>

          <p>
            <FaEnvelope /> examportal@numl.edu.pk
          </p>

          <p>
            <FaPhoneAlt /> +92-51-111111111
          </p>

          <p>
            <FaMapMarkerAlt /> Rawalpindi, Pakistan
          </p>

        </div>

      </div>

      <div className="footer-bottom">

        © 2026 Blockchain Integrated Examination & Paper Vetting System

      </div>

    </footer>
  );
}

export default Footer;