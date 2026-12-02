import { useState, useEffect } from "react";
import { FaCopy, FaCheckCircle } from "react-icons/fa";

import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import "../styles/Blockchain.css";

function Blockchain() {

  const [papers, setPapers] = useState([]);

  useEffect(() => {

    const saved =
      JSON.parse(localStorage.getItem("papers")) || [];

    const approved = saved
      .filter((paper) => paper.status === "Approved")
      .map((paper) => ({
        ...paper,
        hash: "SHA256-" + paper.id,
      }));

    setPapers(approved);

  }, []);

  function copyHash(hash) {

    navigator.clipboard.writeText(hash);

    alert("Hash copied successfully.");

  }

  return (

    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="block-card">

          <h2>Blockchain Verification</h2>

          <table>

            <thead>

              <tr>

                <th>Paper</th>
                <th>Course</th>
                <th>Hash</th>
                <th>Status</th>
                <th>Action</th>

              </tr>

            </thead>

            <tbody>

              {papers.length === 0 ? (

                <tr>

                  <td
                    colSpan="5"
                    style={{ textAlign: "center" }}
                  >
                    No approved papers available.
                  </td>

                </tr>

              ) : (

                papers.map((paper) => (

                  <tr key={paper.id}>

                    <td>{paper.title}</td>

                    <td>{paper.course}</td>

                    <td>{paper.hash}</td>

                    <td>

                      <span className="verified">

                        <FaCheckCircle />

                        Verified

                      </span>

                    </td>

                    <td>

                      <button
                        onClick={() => copyHash(paper.hash)}
                      >

                        <FaCopy />

                        Copy

                      </button>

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

export default Blockchain;