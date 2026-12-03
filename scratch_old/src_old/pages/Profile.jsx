import Sidebar from "../layouts/Sidebar";
import Header from "../layouts/Header";
import "../styles/Profile.css";

function Profile() {
  return (
    <div className="dashboard">

      <Sidebar />

      <div className="content">

        <Header />

        <div className="profile-card">

          <h2>Profile</h2>

          <div className="profile-grid">

            <div>
              <label>Name</label>
              <input value="Dr. Muhammad Ali" readOnly />
            </div>

            <div>
              <label>Email</label>
              <input value="ali@numl.edu.pk" readOnly />
            </div>

            <div>
              <label>Role</label>
              <input value="Faculty" readOnly />
            </div>

            <div>
              <label>Department</label>
              <input value="Information Technology" readOnly />
            </div>

          </div>

        </div>

      </div>

    </div>
  );
}

export default Profile;