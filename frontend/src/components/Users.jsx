import {
  FaChalkboardTeacher,
  FaUserTie,
  FaUniversity,
  FaUserShield,
} from "react-icons/fa";

import "../styles/Users.css";

function Users() {

  const users = [
    {
      icon: <FaChalkboardTeacher />,
      title: "Faculty",
      text: "Upload and manage examination papers."
    },
    {
      icon: <FaUserTie />,
      title: "Head of Department",
      text: "Review and approve submitted papers."
    },
    {
      icon: <FaUniversity />,
      title: "Examination Cell",
      text: "Schedule examinations and manage records."
    },
    {
      icon: <FaUserShield />,
      title: "Administrator",
      text: "Manage users, permissions and reports."
    }
  ];

  return (

    <section className="users">

      <div className="section-title">

        <h2>Portal Users</h2>

        <p>

          The system provides secure access according to each user's role.

        </p>

      </div>

      <div className="users-grid">

        {users.map((user) => (

          <div className="user-card" key={user.title}>

            <div className="user-icon">

              {user.icon}

            </div>

            <h3>{user.title}</h3>

            <p>{user.text}</p>

          </div>

        ))}

      </div>

    </section>

  );

}

export default Users;