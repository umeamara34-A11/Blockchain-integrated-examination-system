import {
  FaUpload,
  FaClipboardCheck,
  FaLink,
  FaUniversity,
  FaArrowRight,
} from "react-icons/fa";

import "../styles/Workflow.css";

function Workflow() {

  const steps = [
    {
      icon: <FaUpload />,
      title: "Faculty",
      text: "Upload examination paper"
    },
    {
      icon: <FaClipboardCheck />,
      title: "HOD Review",
      text: "Paper vetting & approval"
    },
    {
      icon: <FaLink />,
      title: "Blockchain",
      text: "Hash verification"
    },
    {
      icon: <FaUniversity />,
      title: "Exam Cell",
      text: "Paper scheduling"
    }
  ];

  return (

    <section className="workflow" id="workflow">

      <div className="section-heading">

        <span>WORKFLOW</span>

        <h2>How the System Works</h2>

        <p>
          Examination papers move through a secure approval
          process before reaching the Examination Cell.
        </p>

      </div>

      <div className="workflow-row">

        {steps.map((step, index) => (

          <div className="flow-item" key={step.title}>

            <div className="flow-icon">

              {step.icon}

            </div>

            <h3>{step.title}</h3>

            <p>{step.text}</p>

            {index !== steps.length - 1 &&

              <div className="flow-arrow">

                <FaArrowRight />

              </div>

            }

          </div>

        ))}

      </div>

    </section>

  );

}

export default Workflow;