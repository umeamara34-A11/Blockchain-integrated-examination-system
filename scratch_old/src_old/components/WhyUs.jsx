import {
  FaShieldAlt,
  FaUserLock,
  FaDatabase,
  FaClock,
} from "react-icons/fa";

import "../styles/WhyUs.css";

function WhyUs() {

  const points = [
    {
      icon: <FaShieldAlt />,
      title: "Secure Examination",
      text: "Papers are protected from unauthorized access."
    },
    {
      icon: <FaUserLock />,
      title: "Role-Based Access",
      text: "Faculty, HOD and Exam Cell have separate permissions."
    },
    {
      icon: <FaDatabase />,
      title: "Blockchain Integrity",
      text: "Approved papers can be verified using blockchain records."
    },
    {
      icon: <FaClock />,
      title: "Faster Workflow",
      text: "Reduces manual paperwork and approval delays."
    }
  ];

  return (

    <section className="why-us">

      <div className="section-title">

        <h2>Why Choose Our System?</h2>

        <p>

          Designed to improve security, transparency and efficiency
          in examination paper management.

        </p>

      </div>

      <div className="why-grid">

        {points.map((item) => (

          <div className="why-card" key={item.title}>

            <div className="why-icon">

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

export default WhyUs;