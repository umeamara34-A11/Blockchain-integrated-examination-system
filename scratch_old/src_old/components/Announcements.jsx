import { FaBullhorn, FaCalendarAlt } from "react-icons/fa";
import "../styles/Announcements.css";

function Announcements() {

  const notices = [
    {
      title: "Paper Submission Deadline",
      date: "20 Aug 2026",
    },
    {
      title: "HOD Vetting Schedule",
      date: "25 Aug 2026",
    },
    {
      title: "Final Examination Timetable",
      date: "01 Sep 2026",
    },
  ];

  return (

    <section className="announcements" id="announcements">

      <div className="section-title">

        <h2>Latest Announcements</h2>

        <p>
          Stay updated with important examination activities.
        </p>

      </div>

      <div className="notice-list">

        {notices.map((item) => (

          <div className="notice-card" key={item.title}>

            <div className="notice-left">

              <FaBullhorn className="notice-icon"/>

              <div>

                <h3>{item.title}</h3>

                <p>
                  Examination Cell Notification
                </p>

              </div>

            </div>

            <div className="notice-date">

              <FaCalendarAlt />

              <span>{item.date}</span>

            </div>

          </div>

        ))}

      </div>

    </section>

  );

}

export default Announcements;