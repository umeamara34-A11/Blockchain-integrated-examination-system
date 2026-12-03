import {
  FaShieldAlt,
  FaDatabase,
  FaCheckCircle
} from "react-icons/fa";

import "../styles/About.css";

function About() {

  return (

    <section className="about" id="about">

      <div className="about-left">

        <span className="about-tag">
          ABOUT THE SYSTEM
        </span>

        <h2>
          Secure Examination Paper
          Management Platform
        </h2>

        <p>
          The Blockchain Integrated Examination & Paper Vetting
          System provides a secure environment for paper
          submission, vetting, approval and verification.
          It minimizes manual work while improving
          transparency and data integrity.
        </p>

        <div className="about-list">

          <div className="about-item">

            <FaShieldAlt />

            <span>Blockchain Security</span>

          </div>

          <div className="about-item">

            <FaDatabase />

            <span>Centralized Paper Records</span>

          </div>

          <div className="about-item">

            <FaCheckCircle />

            <span>Role Based Approval Process</span>

          </div>

        </div>

      </div>

      <div className="about-right">

        <div className="about-box">

          <div className="circle">

            <FaShieldAlt />

          </div>

          <h3>Secure & Transparent</h3>

          <p>

            Every approved examination paper
            is verified securely before use.

          </p>

        </div>

      </div>

    </section>

  );

}

export default About;