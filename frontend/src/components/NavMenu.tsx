import './NavMenu.css';

import NavMenuLink from "./library/NavMenuLink";
import logo from "../assets/logo.svg";

export default function NavMenu() {
  return (
    <nav className="app-nav glass-dark">
      <img src={logo} className="app-logo" alt="logo" />
      <ul className="nav-menu">
        <li>
          <NavMenuLink to="/">
            <span className="icon icon-home"></span> Home
          </NavMenuLink>
        </li>
        <li>
          <NavMenuLink to="/workorders">
            <span className="icon icon-task"></span> Work Orders
          </NavMenuLink>
        </li>
          <li>
          <NavMenuLink to="/unnassigned-users">
            <span className="icon icon-person"></span> Open To Work
          </NavMenuLink>
        </li>
      </ul>
    </nav>
  );
}
