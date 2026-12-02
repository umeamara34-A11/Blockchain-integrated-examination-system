import { useState } from "react";
import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import "../styles/UploadPaper.css";

function UploadPaper() {

  const [form, setForm] = useState({
    title: "",
    course: "",
    semester: "",
    exam: "",
    file: null,
  });

  function handleChange(e) {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    });
  }

  function handleFile(e) {
    setForm({
      ...form,
      file: e.target.files[0],
    });
  }
function handleSubmit(e) {
  e.preventDefault();

  const newPaper = {
    id: Date.now(),
    title: form.title,
    course: form.course,
    semester: form.semester,
    exam: form.exam,
    status: "Pending",
  };

  const papers =
    JSON.parse(localStorage.getItem("papers")) || [];

  papers.push(newPaper);

  localStorage.setItem(
    "papers",
    JSON.stringify(papers)
  );

  alert("Paper Uploaded Successfully");

  navigate("/papers");
}
  
  return (
    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="upload-card">

          <h2>Upload Examination Paper</h2>

          <form onSubmit={handleSubmit}>

            <input
              type="text"
              name="title"
              placeholder="Paper Title"
              onChange={handleChange}
              required
            />

            <input
              type="text"
              name="course"
              placeholder="Course Code"
              onChange={handleChange}
              required
            />

            <select
              name="semester"
              onChange={handleChange}
              required
            >
              <option value="">Semester</option>
              <option>1</option>
              <option>2</option>
              <option>3</option>
              <option>4</option>
              <option>5</option>
              <option>6</option>
              <option>7</option>
              <option>8</option>
            </select>

            <select
              name="exam"
              onChange={handleChange}
              required
            >
              <option value="">Exam Type</option>
              <option>Mid</option>
              <option>Final</option>
            </select>

            <input
              type="file"
              accept=".pdf"
              onChange={handleFile}
              required
            />

            <button type="submit">
              Upload Paper
            </button>

          </form>

        </div>

      </div>

    </div>
  );
}

export default UploadPaper;