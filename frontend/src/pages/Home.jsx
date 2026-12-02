import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import Users from "../components/Users";
import Statistics from "../components/Statistics";
import About from "../components/About";
import Workflow from "../components/Workflow";
import Features from "../components/Features";
import Footer from "../components/Footer";

function Home() {
  return (
    <>
      <Navbar />
<Hero />
<Users />
<About />
<Workflow />
<Features />
<Statistics />
<Footer />
    </>
  );
}

export default Home;