import { useState } from "react";
import {
  FaSearch,
  FaEye,
  FaEdit,
  FaTrash,
  FaUpload,
} from "react-icons/fa";

function PaperForm() {
  const [search, setSearch] = useState("");

  const [papers] = useState([
    {
      id: 1,
      title: "OOP Final Paper",
      course: "CS301",
      semester: "5",
      exam: "Final",
      status: "Pending",
      date: "05-Jul-2026",
    },
    {
      id: 2,
      title: "Database Mid",
      course: "CS205",
      semester: "3",
      exam: "Mid",
      status: "Approved",
      date: "02-Jul-2026",
    },
  ]);

  return (
    <div className="paper-layout">

      {/* Upload Card */}

      <div className="card upload-card">

        <h2>Upload Paper</h2>

        <form className="paper-form">

          <input
            type="text"
            placeholder="Paper Title"
          />

          <input
            type="text"
            placeholder="Course Code"
          />

          <select>
            <option>Select Semester</option>
            <option>1</option>
            <option>2</option>
            <option>3</option>
            <option>4</option>
            <option>5</option>
            <option>6</option>
            <option>7</option>
            <option>8</option>
          </select>

          <select>
            <option>Exam Type</option>
            <option>Mid</option>
            <option>Final</option>
          </select>

          <input
            type="file"
            accept=".pdf,.doc,.docx"
          />

          <button className="primary-btn">
            <FaUpload />
            Upload Paper
          </button>

        </form>

      </div>

      {/* Table */}

      <div className="card table-card">

        <div className="table-header">

          <h2>Uploaded Papers</h2>

          <div className="search-box">
            <FaSearch />
            <input
              type="text"
              placeholder="Search Paper..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

        </div>

        <table className="paper-table">

          <thead>

            <tr>
              <th>Title</th>
              <th>Course</th>
              <th>Status</th>
              <th>Date</th>
              <th>Actions</th>
            </tr>

          </thead>

          <tbody>

            {papers
              .filter((paper) =>
                paper.title.toLowerCase().includes(search.toLowerCase())
              )
              .map((paper) => (

                <tr key={paper.id}>

                  <td>{paper.title}</td>

                  <td>{paper.course}</td>

                  <td>
                    <span
                      className={`status ${paper.status.toLowerCase()}`}
                    >
                      {paper.status}
                    </span>
                  </td>

                  <td>{paper.date}</td>

                  <td className="actions">

                    <button>
                      <FaEye />
                    </button>

                    <button>
                      <FaEdit />
                    </button>

                    <button>
                      <FaTrash />
                    </button>

                  </td>

                </tr>

              ))}

          </tbody>

        </table>

      </div>

    </div>
  );
}

export default PaperForm;