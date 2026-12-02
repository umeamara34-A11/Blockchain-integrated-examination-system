import { useState, useEffect } from "react";
import { FaEye, FaCheck, FaTimes } from "react-icons/fa";

import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import "../styles/PaperVetting.css";

function PaperVetting() {

  const [papers, setPapers] = useState([]);

  useEffect(() => {
    const saved =
      JSON.parse(localStorage.getItem("papers")) || [];

    setPapers(saved);
  }, []);

  function updateStatus(id, status) {

    const updated = papers.map((paper) =>
      paper.id === id ? { ...paper, status } : paper
    );

    setPapers(updated);

    localStorage.setItem(
      "papers",
      JSON.stringify(updated)
    );
  }

  return (

    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="vetting-card">

          <h2>Paper Vetting</h2>

          <table>

            <thead>

              <tr>
                <th>Paper</th>
                <th>Course</th>
                <th>Semester</th>
                <th>Status</th>
                <th>Action</th>
              </tr>

            </thead>

            <tbody>

              {papers.length === 0 ? (

                <tr>

                  <td colSpan="5" style={{ textAlign: "center" }}>
                    No papers available.
                  </td>

                </tr>

              ) : (

                papers.map((paper) => (

                  <tr key={paper.id}>

                    <td>{paper.title}</td>

                    <td>{paper.course}</td>

                    <td>{paper.semester}</td>

                    <td>

                      <span className={paper.status.toLowerCase()}>

                        {paper.status}

                      </span>

                    </td>

                    <td>

                      <div className="action-btns">

                        <button>
                          <FaEye />
                        </button>

                        <button
                          onClick={() =>
                            updateStatus(paper.id, "Approved")
                          }
                        >
                          <FaCheck />
                        </button>

                        <button
                          onClick={() =>
                            updateStatus(paper.id, "Rejected")
                          }
                        >
                          <FaTimes />
                        </button>

                      </div>

                    </td>

                  </tr>

                ))

              )}

            </tbody>

          </table>

        </div>

      </div>

    </div>

  );
}

export default PaperVetting;