import { createContext, useState } from "react";

export const PaperContext = createContext();

function PaperProvider({ children }) {

  const [papers, setPapers] = useState([
    {
      id: 1,
      title: "Object Oriented Programming",
      course: "CS-301",
      semester: "5",
      exam: "Final",
      faculty: "Dr. Ali",
      status: "Pending",
      hash: "",
    },
  ]);

  function addPaper(paper) {
    setPapers([...papers, paper]);
  }

  function updatePaper(id, status) {
    setPapers(
      papers.map((paper) =>
        paper.id === id
          ? { ...paper, status }
          : paper
      )
    );
  }

  return (
    <PaperContext.Provider
      value={{
        papers,
        addPaper,
        updatePaper,
      }}
    >
      {children}
    </PaperContext.Provider>
  );
}

export default PaperProvider;