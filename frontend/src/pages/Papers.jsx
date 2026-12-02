import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaSearch,
  FaEye,
  FaEdit,
  FaTrash,
  FaPlus,
} from "react-icons/fa";

import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import "../styles/Papers.css";

function Papers() {
  const navigate = useNavigate();

  const [papers, setPapers] = useState([]);

  useEffect(() => {
    const savedPapers =
      JSON.parse(localStorage.getItem("papers")) || [];

    setPapers(savedPapers);
  }, []);

  return (
    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="page-header">

          <div>

            <h2>Paper Management</h2>

            <p>Manage uploaded examination papers.</p>

          </div>

          <button
            className="upload-btn"
            onClick={() => navigate("/upload-paper")}
          >
            <FaPlus />
            Upload Paper
          </button>

        </div>

        <div className="toolbar">

          <div className="search">

            <FaSearch />

            <input
              type="text"
              placeholder="Search paper..."
            />

          </div>

        </div>

        <div className="table-box">

          <table>

            <thead>

              <tr>

                <th>Paper</th>
                <th>Course</th>
                <th>Semester</th>
                <th>Exam</th>
                <th>Status</th>
                <th>Action</th>

              </tr>

            </thead>

            <tbody>

              {papers.length === 0 ? (

                <tr>

                  <td
                    colSpan="6"
                    style={{
                      textAlign: "center",
                      padding: "25px",
                    }}
                  >
                    No papers uploaded yet.
                  </td>

                </tr>

              ) : (

                papers.map((paper) => (

                  <tr key={paper.id}>

                    <td>{paper.title}</td>

                    <td>{paper.course}</td>

                    <td>{paper.semester}</td>

                    <td>{paper.exam}</td>

                    <td>

                      <span
                        className={
                          paper.status === "Approved"
                            ? "approved"
                            : "pending"
                        }
                      >
                        {paper.status}
                      </span>

                    </td>

                    <td>

                      <div className="actions">

                        <button>
                          <FaEye />
                        </button>

                        <button>
                          <FaEdit />
                        </button>

                        <button>
                          <FaTrash />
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

export default Papers;