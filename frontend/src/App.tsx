import "./App.css";

import { Route, BrowserRouter as Router, Routes } from "react-router-dom";

import Home from "./containers/Home";
import NavMenu from "./components/NavMenu";
import NotFound from "./containers/NotFound";
import React from "react";
import UnassignedUsers from "./containers/UnassignedUsers";
import WorkOrderDetails from "./containers/WorkOrderDetails";
import WorkOrderForm from "./containers/WorkOrderForm";
import WorkOrderList from "./containers/WorkOrderList";

export default function App() {
  return (
    <Router>
      <div className="app">
       <NavMenu></NavMenu>
        <div className="app-body glass-dark">
          <Routes>
            <Route path="/" Component={Home} />
            <Route path="/workorders/create" Component={WorkOrderForm} />
            <Route path="/workorders/:id" Component={WorkOrderDetails} />
            <Route path="/workorders" Component={WorkOrderList} />
            <Route path="/unnassigned-users" Component={UnassignedUsers} />
            <Route path="*" Component={NotFound} />
          </Routes>
        </div>
      </div>
    </Router>
  );
}
