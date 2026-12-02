import { useState, useEffect } from "react";
import {
  FaFileAlt,
  FaCheckCircle,
  FaClock,
  FaTimesCircle,
  FaFilePdf,
  FaFileExcel,
} from "react-icons/fa";

import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import StatCard from "../components/StatCard";
import "../styles/Reports.css";

function Reports() {

  const [papers, setPapers] = useState([]);

  useEffect(() => {

    const saved =
      JSON.parse(localStorage.getItem("papers")) || [];

    setPapers(saved);

  }, []);

  const total = papers.length;

  const approved = papers.filter(
    (paper) => paper.status === "Approved"
  ).length;

  const pending = papers.filter(
    (paper) => paper.status === "Pending"
  ).length;

  const rejected = papers.filter(
    (paper) => paper.status === "Rejected"
  ).length;

  const stats = [
    {
      title: "Total Papers",
      value: total,
      icon: <FaFileAlt />,
    },
    {
      title: "Approved",
      value: approved,
      icon: <FaCheckCircle />,
    },
    {
      title: "Pending",
      value: pending,
      icon: <FaClock />,
    },
    {
      title: "Rejected",
      value: rejected,
      icon: <FaTimesCircle />,
    },
  ];

  return (

    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <h2 className="page-heading">

          Reports

        </h2>

        <div className="cards">

          {stats.map((item) => (

            <StatCard
              key={item.title}
              {...item}
            />

          ))}

        </div>

        <div className="report-table">

          <h3>System Summary</h3>

          <table>

            <tbody>

              <tr>
                <td>Total Papers</td>
                <td>{total}</td>
              </tr>

              <tr>
                <td>Approved Papers</td>
                <td>{approved}</td>
              </tr>

              <tr>
                <td>Pending Papers</td>
                <td>{pending}</td>
              </tr>

              <tr>
                <td>Rejected Papers</td>
                <td>{rejected}</td>
              </tr>

            </tbody>

          </table>

          <div className="report-btns">

            <button>

              <FaFilePdf />

              Export PDF

            </button>

            <button>

              <FaFileExcel />

              Export Excel

            </button>

          </div>

        </div>

      </div>

    </div>

  );
}

export default Reports;