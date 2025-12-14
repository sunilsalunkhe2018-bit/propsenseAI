import React from "react";
import "@/App.css";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import Properties from "./pages/Properties";
import PropertyDetail from "./pages/PropertyDetail";
import Valuation from "./pages/Valuation";
import Favorites from "./pages/Favorites";
import ListProperty from "./pages/ListProperty";
import Account from "./pages/Account";
import { Toaster } from "./components/ui/toaster";

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/properties" element={<Properties />} />
          <Route path="/property/:id" element={<PropertyDetail />} />
          <Route path="/valuation" element={<Valuation />} />
          <Route path="/favorites" element={<Favorites />} />
          <Route path="/list-property" element={<ListProperty />} />
          <Route path="/account" element={<Account />} />
        </Routes>
        <Footer />
        <Toaster />
      </BrowserRouter>
    </div>
  );
}

export default App;
