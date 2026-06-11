import { BrowserRouter, Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Predictions from "../pages/Predictions";

const AppRoutes = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
                <Route path="/prediction" element={<Predictions />} />

      </Routes>
    </BrowserRouter>
  );
};

export default AppRoutes;