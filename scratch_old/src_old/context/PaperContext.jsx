import { createContext, useContext, useState } from "react";

const PaperContext = createContext();

export const usePaper = () => useContext(PaperContext);

export function PaperProvider({ children }) {

  const [papers, setPapers] = useState([]);

  function addPaper(newPaper) {

    const paper = {
      id: Date.now(),
      ...newPaper,
      status: "Pending",
      remarks: "",
      blockchain: false,
      hash: "",
      uploadDate: new Date().toLocaleDateString(),
    };

    setPapers(prev => [...prev, paper]);
  }

  function approvePaper(id){

    setPapers(prev =>
      prev.map(p =>
        p.id===id
          ?{
              ...p,
              status:"Approved"
           }
          :p
      )
    );

  }

  function rejectPaper(id,remarks){

    setPapers(prev =>
      prev.map(p =>
        p.id===id
          ?{
              ...p,
              status:"Rejected",
              remarks
            }
          :p
      )
    );

  }

  function verifyBlockchain(id){

    setPapers(prev =>
      prev.map(p =>
        p.id===id
        ?{
            ...p,
            blockchain:true,
            hash:
            "SHA256-"+Math.random().toString(36).substring(2,15)
          }
        :p
      )
    );

  }

  return(

    <PaperContext.Provider
      value={{
        papers,
        addPaper,
        approvePaper,
        rejectPaper,
        verifyBlockchain
      }}
    >

      {children}

    </PaperContext.Provider>

  );

}