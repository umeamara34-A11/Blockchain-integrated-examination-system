import { FaBell, FaUserCircle } from "react-icons/fa";
import "../styles/Header.css";

function Header() {

  const today = new Date().toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });

  return (

    <header className="header">

      <div>

        <h2>Blockchain Examination Portal</h2>

        <p>{today}</p>

      </div>

      <div className="header-right">

        <button className="notify">

          <FaBell />

        </button>

        <div className="user-box">

          <FaUserCircle className="user-icon" />

          <div>

            <h4>Faculty User</h4>

            <span>Information Technology</span>

          </div>

        </div>

      </div>

    </header>

  );

}

export default Header;