import {
  FaFileAlt,
  FaClipboardCheck,
  FaLink,
  FaChartBar
} from "react-icons/fa";

import "../styles/Features.css";

function Features() {

  const features = [
    {
      icon: <FaFileAlt />,
      title: "Paper Management",
      text: "Upload, organize and manage examination papers securely."
    },
    {
      icon: <FaClipboardCheck />,
      title: "Paper Vetting",
      text: "Review and approve papers through a structured workflow."
    },
    {
      icon: <FaLink />,
      title: "Blockchain Verification",
      text: "Protect paper integrity using blockchain hash verification."
    },
    {
      icon: <FaChartBar />,
      title: "Reports",
      text: "Generate reports for examination records and approvals."
    }
  ];

  return (

    <section className="features" id="features">

      <div className="section-heading">

        <span>FEATURES</span>

        <h2>Core Modules</h2>

        <p>
          The system provides all essential modules required
          for secure examination paper management.
        </p>

      </div>

      <div className="feature-grid">

        {features.map((item) => (

          <div className="feature-card" key={item.title}>

            <div className="feature-icon">

              {item.icon}

            </div>

            <h3>{item.title}</h3>

            <p>{item.text}</p>

          </div>

        ))}

      </div>

    </section>

  );

}

export default Features;