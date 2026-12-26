/// <reference types="vite/client" />
import React from "react";
import ReactDOM from "react-dom/client";
import App, {MemberPage} from "./App";
import "./style.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
 <React.StrictMode>{new URLSearchParams(location.search).get("m")?<MemberPage/>:<App/>}</React.StrictMode>
);
