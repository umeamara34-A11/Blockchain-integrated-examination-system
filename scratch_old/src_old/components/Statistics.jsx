import {
  FaFileAlt,
  FaUsers,
  FaBuilding,
  FaShieldAlt
} from "react-icons/fa";

import "../styles/Statistics.css";

function Statistics() {

  const stats = [
    {
      icon: <FaFileAlt />,
      number: "150+",
      title: "Papers Uploaded"
    },
    {
      icon: <FaUsers />,
      number: "40+",
      title: "Faculty Members"
    },
    {
      icon: <FaBuilding />,
      number: "08",
      title: "Departments"
    },
    {
      icon: <FaShieldAlt />,
      number: "100%",
      title: "Secure Records"
    }
  ];

  return (

    <section className="statistics">

      <div className="section-heading">

        <span>STATISTICS</span>

        <h2>System Overview</h2>

        <p>
          A quick overview of the examination management system.
        </p>

      </div>

      <div className="stats-grid">

        {stats.map((item) => (

          <div className="stat-card" key={item.title}>

            <div className="stat-icon">

              {item.icon}

            </div>

            <h3>{item.number}</h3>

            <p>{item.title}</p>

          </div>

        ))}

      </div>

    </section>

  );

}

export default Statistics;