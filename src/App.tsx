import "./App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/layout/Navbar";
import MainScreen from "./components/screens/Main";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" Component={MainScreen} />
      </Routes>
      <Navbar />
    </BrowserRouter>
  );
}

export default App;
