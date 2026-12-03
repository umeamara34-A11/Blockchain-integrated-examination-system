import { NavLink, useNavigate } from "react-router-dom";
import {
  FaHome,
  FaFileAlt,
  FaUpload,
  FaClipboardCheck,
  FaLink,
  FaChartBar,
  FaUserCircle,
  FaSignOutAlt,
} from "react-icons/fa";

import "../styles/Sidebar.css";

function Sidebar() {
  const navigate = useNavigate();

  const menu = [
    { name: "Dashboard", icon: <FaHome />, path: "/dashboard" },
    { name: "Paper Management", icon: <FaFileAlt />, path: "/papers" },
    { name: "Upload Paper", icon: <FaUpload />, path: "/upload-paper" },
    { name: "Paper Vetting", icon: <FaClipboardCheck />, path: "/vetting" },
    { name: "Blockchain", icon: <FaLink />, path: "/blockchain" },
    { name: "Reports", icon: <FaChartBar />, path: "/reports" },
    { name: "Profile", icon: <FaUserCircle />, path: "/profile" },
  ];

  function handleLogout() {
    navigate("/login");
  }

  return (
    <aside className="sidebar">

      <div className="logo">

        <h2>NUML</h2>

        <span>Examination Portal</span>

      </div>

      <nav>

        {menu.map((item) => (

          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) =>
              isActive ? "menu active" : "menu"
            }
          >
            {item.icon}
            <span>{item.name}</span>
          </NavLink>

        ))}

      </nav>

      <button
        className="logout-btn"
        onClick={handleLogout}
      >
        <FaSignOutAlt />
        Logout
      </button>

    </aside>
  );
}

export default Sidebar;