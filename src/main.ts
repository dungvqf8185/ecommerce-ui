import "./styles.css";
import { startRouter } from "./app/router";

const root = document.getElementById("app");

if (!root) {
  throw new Error("Missing #app root element");
}

startRouter(root);
