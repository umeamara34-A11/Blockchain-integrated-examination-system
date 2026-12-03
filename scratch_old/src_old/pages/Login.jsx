import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaEnvelope,
  FaLock,
  FaEye,
  FaEyeSlash,
  FaUserShield
} from "react-icons/fa";

import { api } from "../api/client";
import "../styles/Login.css";

const ROLE_NAMES = { 1: "Admin", 2: "Faculty", 3: "HOD", 4: "Exam Cell", 5: "Student", 6: "Invigilator" };

function Login() {

  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);

  const [form, setForm] = useState({
    email: "",
    password: "",
    role: "",
    remember: false,
  });

  const handleChange = (e) => {

    const { name, value, type, checked } = e.target;

    setForm({
      ...form,
      [name]: type === "checkbox" ? checked : value,
    });

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (!form.email || !form.password) {
      alert("Please fill all fields.");
      return;
    }

    try {
      const data = await api("/api/users/login", {
        method: "POST",
        auth: false,
        body: { email: form.email, password: form.password },
      });

      localStorage.setItem("token", data.token);
      localStorage.setItem("user", JSON.stringify(data.user));
      localStorage.setItem("userRole", ROLE_NAMES[data.user.role_id] || "");

      if (form.remember) {
        localStorage.setItem("rememberUser", form.email);
      }

      navigate("/dashboard");
    } catch (err) {
      alert(err.message);
    }

  };

  return (

    <div className="login-page">

      <div className="login-container">

        {/* LEFT SIDE */}

        <div className="login-left">

          <span className="login-badge">

            Secure Examination Portal

          </span>

          <h1>

            Welcome Back

          </h1>

          <p>

            Login to access the Blockchain Integrated
            Examination & Paper Vetting System.

          </p>

          <div className="login-info">

            <div>

              <FaUserShield />

              <span>Secure Authentication</span>

            </div>

            <div>

              <FaUserShield />

              <span>Role Based Access</span>

            </div>

            <div>

              <FaUserShield />

              <span>Blockchain Verification</span>

            </div>

          </div>

        </div>

        {/* RIGHT SIDE */}

        <div className="login-right">

          <form
            className="login-form"
            onSubmit={handleSubmit}
          >

            <h2>Login</h2>

            <p>

              Enter your university credentials.

            </p>

            <div className="input-box">

              <FaEnvelope />

              <input
                type="email"
                name="email"
                placeholder="University Email"
                value={form.email}
                onChange={handleChange}
              />

            </div>

            <div className="input-box">

              <FaLock />

              <input
                type={showPassword ? "text" : "password"}
                name="password"
                placeholder="Password"
                value={form.password}
                onChange={handleChange}
              />

              <button
                type="button"
                className="eye-btn"
                onClick={() =>
                  setShowPassword(!showPassword)
                }
              >

                {showPassword ? <FaEyeSlash /> : <FaEye />}

              </button>

            </div>

            <select
              name="role"
              value={form.role}
              onChange={handleChange}
            >

              <option value="">Select Role</option>

              <option value="Faculty">Faculty</option>

              <option value="HOD">Head of Department</option>

              <option value="Exam Cell">Exam Cell</option>

              <option value="Admin">Administrator</option>

            </select>

            <div className="login-options">

              <label>

                <input
                  type="checkbox"
                  name="remember"
                  checked={form.remember}
                  onChange={handleChange}
                />

                Remember Me

              </label>

              <a href="/">

                Forgot Password?

              </a>

            </div>

            <button
              className="login-button"
              type="submit"
            >

              Login

            </button>

          </form>

        </div>

      </div>

    </div>

  );

}

export default Login;