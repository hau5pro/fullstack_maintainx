import React from "react";
import { BrowserRouter as Router, Route, Link, Routes } from "react-router-dom";
import logo from "./assets/logo.svg";
import "./App.css";
import NavMenuLink from "./components/library/NavMenuLink";
import WorkOrderList from "./containers/WorkOrderList";
import WorkOrderDetails from "./containers/WorkOrderDetails";
import WorkOrderForm from "./containers/WorkOrderForm";

const Home = () => <p>Select a menu item.</p>;

const NotFound = () => <p>Sorry, could not find the page you were looking for.</p>;

export default function App() {
  return (
    <Router>
      <div className="app">
        <img src={logo} className="app-logo" alt="logo" />
        <ul className="nav-menu">
          <li>
            <NavMenuLink to="/">Home</NavMenuLink>
          </li>
          <li>
            <NavMenuLink to="/workorders">Work Orders</NavMenuLink>
          </li>
        </ul>
        <div className="app-body">
          <Routes>
            <Route path="/" Component={Home} />
            <Route path="/workorders/create" Component={WorkOrderForm} />
            <Route path="/workorders/:id" Component={WorkOrderDetails} />
            <Route path="/workorders" Component={WorkOrderList} />
            <Route Component={NotFound} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}
