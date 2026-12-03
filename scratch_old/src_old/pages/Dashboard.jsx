import {
  FaFileAlt,
  FaClipboardCheck,
  FaCheckCircle,
  FaLink,
} from "react-icons/fa";

import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import StatCard from "../components/StatCard";

import "../styles/Dashboard.css";

function Dashboard() {

  const stats = [
    { title: "Total Papers", value: 126, icon: <FaFileAlt /> },
    { title: "Pending", value: 18, icon: <FaClipboardCheck /> },
    { title: "Approved", value: 92, icon: <FaCheckCircle /> },
    { title: "Blockchain", value: 92, icon: <FaLink /> },
  ];

  return (
    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="cards">

          {stats.map((item) => (
            <StatCard
              key={item.title}
              {...item}
            />
          ))}

        </div>

        <div className="box">

          <h3>Recent Activity</h3>

          <ul>

            <li>OOP Paper uploaded.</li>

            <li>DBMS Paper approved.</li>

            <li>Blockchain hash generated.</li>

            <li>Monthly report created.</li>

          </ul>

        </div>

      </div>

    </div>
  );
}

export default Dashboard;